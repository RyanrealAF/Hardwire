import type { User } from 'firebase/auth';

const STORAGE_KEY = 'hardwire:first-run-diagnostic:v1';

interface FirstRunReport {
  schemaVersion: 1;
  reportId: string;
  capturedAt: string;
  appVersion: string;
  installId: string;
  runtime: {
    userAgent: string;
    platform: string;
    language: string;
    viewport: { width: number; height: number };
    screen: { width: number; height: number; pixelRatio: number };
    online: boolean;
  };
  startup: {
    documentReadyState: string;
    visibilityState: string;
    serviceWorkerSupported: boolean;
    localStorageAvailable: boolean;
  };
}

interface StoredDiagnostic {
  status: 'pending' | 'sent';
  report: FirstRunReport;
}

let uploadInProgress = false;

function createId(): string {
  if (typeof window.crypto.randomUUID === 'function') return window.crypto.randomUUID();
  const bytes = new Uint8Array(16);
  window.crypto.getRandomValues(bytes);
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

function readStoredDiagnostic(): StoredDiagnostic | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as StoredDiagnostic) : null;
  } catch {
    return null;
  }
}

function writeStoredDiagnostic(value: StoredDiagnostic): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(value));
  } catch {
    // Diagnostics must never prevent the app from starting.
  }
}

function createFirstRunReport(): FirstRunReport {
  let storageAvailable = false;
  try {
    const testKey = '__hardwire_storage_test__';
    window.localStorage.setItem(testKey, '1');
    window.localStorage.removeItem(testKey);
    storageAvailable = true;
  } catch {
    storageAvailable = false;
  }

  const installKey = 'hardwire:install-id';
  let installId = '';
  try {
    installId = window.localStorage.getItem(installKey) || '';
    if (!installId) {
      installId = createId();
      window.localStorage.setItem(installKey, installId);
    }
  } catch {
    installId = createId();
  }

  return {
    schemaVersion: 1,
    reportId: createId(),
    capturedAt: new Date().toISOString(),
    appVersion: '0.0.0',
    installId,
    runtime: {
      userAgent: navigator.userAgent.slice(0, 500),
      platform: navigator.platform.slice(0, 100),
      language: navigator.language.slice(0, 35),
      viewport: { width: window.innerWidth, height: window.innerHeight },
      screen: {
        width: window.screen.width,
        height: window.screen.height,
        pixelRatio: window.devicePixelRatio || 1
      },
      online: navigator.onLine
    },
    startup: {
      documentReadyState: document.readyState,
      visibilityState: document.visibilityState,
      serviceWorkerSupported: 'serviceWorker' in navigator,
      localStorageAvailable: storageAvailable
    }
  };
}

/**
 * Captures one report per installation. If the learner is not signed in or
 * offline, the report remains in local storage and is retried on a later launch
 * after authentication becomes available.
 */
export async function initializeFirstRunDiagnostics(user: User | null): Promise<void> {
  if (typeof window === 'undefined') return;

  let stored = readStoredDiagnostic();
  if (!stored) {
    stored = { status: 'pending', report: createFirstRunReport() };
    writeStoredDiagnostic(stored);
  }

  if (!user || stored.status === 'sent' || uploadInProgress) return;

  uploadInProgress = true;
  try {
    const idToken = await user.getIdToken();
    const response = await fetch('/api/diagnostics', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`
      },
      body: JSON.stringify(stored.report)
    });

    if (!response.ok) {
      throw new Error(`Diagnostic upload failed: HTTP ${response.status}`);
    }

    writeStoredDiagnostic({ ...stored, status: 'sent' });
  } catch {
    // Keep the pending report. The next authenticated launch retries it.
  } finally {
    uploadInProgress = false;
  }
}
