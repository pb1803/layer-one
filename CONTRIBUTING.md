# Contributing to Layer One

Layer One is a computer-science desktop-browser portfolio project. Prioritize correctness, explainability, performance and clear security boundaries over adding decorative features.

## Setup

```bash
git clone https://github.com/pb1803/layer-one.git
cd layer-one
npm install
npm run dev
npm run check
```

On Linux, run `xvfb-run -a npm run smoke:desktop` to exercise a native Electron window and localhost test site. On Windows, use `npm run dist:win` to package executables.

## Pull request standards

- Include a reproducible problem statement, changed behavior and tests.
- When changing request collection, test status codes, redirects, redaction, cancellations and DevTools cleanup.
- Keep remote pages sandboxed with Node integration disabled; the chrome preload remains an explicit command allowlist.
- Separate **live telemetry** from **algorithm simulations**.
- Explain what Chromium/SQLite does versus project code; do not claim a custom web renderer.
- Preserve the existing cream/blue design tokens and accessibility labels.
- When changing UI, provide screenshots with **no private account or authentication information**.
- Run `npm run check` and verify native desktop smoke test if possible.

## Security

See [docs/SECURITY.md](docs/SECURITY.md). Never post passwords, cookies, bearer tokens, private API payloads or sensitive browsing history in public issues. This project is an unsigned, non-audited alpha.
