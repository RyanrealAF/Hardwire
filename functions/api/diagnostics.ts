interface Env {
  FIREBASE_API_KEY: string;
  GITHUB_TOKEN: string;
  DIAGNOSTICS_REPO: string;
  DIAGNOSTICS_BRANCH?: string;
}

interface DiagnosticReport {
  schemaVersion: number;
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

function isBoundedString(value: unknown, maxLength: number): value is string {
  return typeof value === 'string' && value.length > 0 && value.length <= maxLength;
}

function isValidReport(value: unknown): value is DiagnosticReport {
  if (!value || typeof value !== 'object') return false;
  const report = value as Partial<DiagnosticReport>;
  return report.schemaVersion === 1
    && isBoundedString(report.reportId, 80)
    && /^[a-zA-Z0-9-]+$/.test(report.reportId)
    && isBoundedString(report.installId, 80)
    && /^[a-zA-Z0-9-]+$/.test(report.installId)
    && isBoundedString(report.capturedAt, 40)
    && isBoundedString(report.appVersion, 30)
    && !!report.runtime
    && isBoundedString(report.runtime.userAgent, 500)
    && isBoundedString(report.runtime.platform, 100)
    && isBoundedString(report.runtime.language, 35)
    && !!report.runtime.viewport
    && Number.isFinite(report.runtime.viewport.width)
    && Number.isFinite(report.runtime.viewport.height)
    && !!report.runtime.screen
    && Number.isFinite(report.runtime.screen.width)
    && Number.isFinite(report.runtime.screen.height)
    && Number.isFinite(report.runtime.screen.pixelRatio)
    && typeof report.runtime.online === 'boolean'
    && !!report.startup
    && isBoundedString(report.startup.documentReadyState, 20)
    && isBoundedString(report.startup.visibilityState, 20)
    && typeof report.startup.serviceWorkerSupported === 'boolean'
    && typeof report.startup.localStorageAvailable === 'boolean';
}

async function verifyFirebaseToken(idToken: string, apiKey: string): Promise<boolean> {
  const response = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken })
    }
  );
  if (!response.ok) return false;
  const result = await response.json() as { users?: Array<{ localId?: string }> };
  return !!result.users?.[0]?.localId;
}

function encodeBase64Utf8(value: string): string {
  const bytes = new TextEncoder().encode(value);
  let binary = '';
  for (let index = 0; index < bytes.length; index += 1) {
    binary += String.fromCharCode(bytes[index]);
  }
  return btoa(binary);
}

export const onRequestPost = async ({
  request,
  env
}: {
  request: Request;
  env: Env;
}): Promise<Response> => {
  if (!env.FIREBASE_API_KEY || !env.GITHUB_TOKEN || !env.DIAGNOSTICS_REPO) {
    return Response.json({ error: 'Diagnostic service is not configured.' }, { status: 503 });
  }

  const authorization = request.headers.get('Authorization') || '';
  const tokenMatch = authorization.match(/^Bearer\s+(.+)$/i);
  if (!tokenMatch || tokenMatch[1].length > 5000) {
    return Response.json({ error: 'Authentication required.' }, { status: 401 });
  }

  const authenticated = await verifyFirebaseToken(tokenMatch[1], env.FIREBASE_API_KEY)
    .catch(() => false);
  if (!authenticated) {
    return Response.json({ error: 'Invalid authentication token.' }, { status: 401 });
  }

  const declaredLength = Number(request.headers.get('Content-Length') || 0);
  if (declaredLength > 16_384) {
    return Response.json({ error: 'Report is too large.' }, { status: 413 });
  }

  let report: unknown;
  try {
    const rawBody = await request.text();
    if (new TextEncoder().encode(rawBody).length > 16_384) {
      return Response.json({ error: 'Report is too large.' }, { status: 413 });
    }
    report = JSON.parse(rawBody);
  } catch {
    return Response.json({ error: 'Invalid JSON.' }, { status: 400 });
  }

  if (!isValidReport(report)) {
    return Response.json({ error: 'Invalid diagnostic report.' }, { status: 400 });
  }

  const timestamp = new Date(report.capturedAt);
  if (!Number.isFinite(timestamp.getTime())) {
    return Response.json({ error: 'Invalid report timestamp.' }, { status: 400 });
  }

  const repository = env.DIAGNOSTICS_REPO;
  if (!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repository)) {
    return Response.json({ error: 'Invalid diagnostics repository configuration.' }, { status: 500 });
  }

  const branch = env.DIAGNOSTICS_BRANCH || 'main';
  const datePath = timestamp.toISOString().slice(0, 10).replace(/-/g, '/');
  const path = `reports/${datePath}/${report.reportId}.json`;
  const githubResponse = await fetch(
    `https://api.github.com/repos/${repository}/contents/${path.split('/').map(encodeURIComponent).join('/')}`,
    {
      method: 'PUT',
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${env.GITHUB_TOKEN}`,
        'X-GitHub-Api-Version': '2022-11-28',
        'Content-Type': 'application/json',
        'User-Agent': 'Hardwire-Diagnostics'
      },
      body: JSON.stringify({
        message: `Add first-run diagnostic report ${report.reportId}`,
        content: encodeBase64Utf8(JSON.stringify(report, null, 2)),
        branch
      })
    }
  );

  if (!githubResponse.ok) {
    return Response.json({ error: 'Could not save diagnostic report.' }, { status: 502 });
  }

  return Response.json({ saved: true }, { status: 201 });
};
