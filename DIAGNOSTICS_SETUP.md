# Hardwire first-run diagnostics

Hardwire captures one small startup report per installation. The report is stored locally first. Once the learner is signed in with Google and online, the app posts it to the same-origin Cloudflare Pages Function at `/api/diagnostics`. Failed uploads remain queued in local storage and retry on a later authenticated launch.

## What the report contains

- Capture timestamp, app version, and a random installation/report identifier
- Browser/WebView user-agent and platform strings
- Screen and viewport dimensions, pixel ratio, language, and online state
- Document visibility/readiness and local-storage/service-worker capability checks

It does **not** collect names, email addresses, lesson content, typed text, audio, files, precise location, or authentication tokens in the report. The Firebase ID token is sent only in the HTTPS Authorization header and is validated by the server before GitHub is called. The authenticated user's UID is not written to the report.

## Private repository

Create a separate **private** GitHub repository named `RyanrealAF/Hardwire-Diagnostics`. Do not use the public Hardwire source repository for diagnostic reports.

Create a fine-grained GitHub personal access token scoped only to that private repository, with **Contents: Read and write** permission. Do not add this token to app source, Git history, or Android assets.

## Cloudflare Pages environment

The existing Pages project is named `the-hardwire-method`. Add these environment variables for both Production and Preview as appropriate:

- `FIREBASE_API_KEY`: the Firebase Web API key for the existing Hardwire Firebase project (this is already a public client configuration value, but configure it server-side for the verifier).
- `GITHUB_TOKEN`: the fine-grained token for the private diagnostics repository. Store as an encrypted secret.
- `DIAGNOSTICS_REPO`: `RyanrealAF/Hardwire-Diagnostics`.
- `DIAGNOSTICS_BRANCH`: `main`.

Redeploy the Pages project after adding the variables. The Function writes one uniquely named JSON file under `reports/YYYY/MM/DD/` for each installation.

## First-run behavior

- The first launch creates a local pending report immediately.
- If the learner is signed in, the report uploads automatically.
- If not signed in or offline, the report remains on the device and retries on the next launch after sign-in.
- A successful upload is marked sent locally and is not uploaded again.
- Diagnostic failures never block app startup.

## Operational notes

The endpoint requires a valid Firebase ID token and validates the report schema and payload size before writing to GitHub. The GitHub token exists only as a Cloudflare secret. Do not make the diagnostics repository public: reports include device/browser characteristics that should remain private.

The source change does not create the private repository, configure Cloudflare secrets, deploy the Pages Function, or validate a live upload. Those account-side setup steps must be completed before remote logging is active.
