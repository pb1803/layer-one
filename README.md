# Layer One

A Chromium-based desktop browser with first-class **Network X-Ray** diagnostics and local-first browsing tools.

## Development status

| Phase | Status | Delivered |
|---|---|---|
| 1 — Foundation | Implemented | Electron, React, TypeScript, Vite, IPC bridge, CI |
| 2 — Browser core | Implemented | Chromium WebContentsView, tab controls, navigation, shortcuts, URL lexer/parser |
| 3 — Persistent browser | Implemented | Local SQLite, bookmarks, history, session restoration, download records |
| 4 — Network X-Ray | Implemented | Real CDP request/response events, status, protocol, bytes, latency, filtering, selected request details |
| 5 — Networking experiments | Pending | Repeatable cache/throttling/network experiments |
| 6 — OS Explorer | Pending | Process and resource metrics, scheduling labs |
| 7 — SQL Laboratory | Pending | Local SQL engine, explain plans |
| 8 — Engineering workspace | Pending | Experiment/report storage and export |
| 9 — Hardening | Pending | Browser security testing, permission controls, performance |
| 10 — Release | Pending | Native installer, release CI |

**Important:** Phases 1–4 are implemented in source. Automated tests and static builds run via GitHub Actions. Native desktop end-to-end verification is still required; do not rely on this alpha for everyday sensitive browsing.

## Getting started (Windows / macOS / Linux)

Requires Node.js 22+.

\`\`\`bash
git clone https://github.com/pb1803/layer-one.git
cd layer-one
npm install
npm run dev
\`\`\`

For the optimized frontend:

\`\`\`bash
npm run build
npm start
\`\`\`

Checks:

\`\`\`bash
npm run check
\`\`\`

## Features

**Browser:** Tabs, address bar, forward/back, reload/stop, Ctrl+L/T/W/R, Google search fallback, URL parser written in-house, sandboxed Chromium website views.

**Local library:** Star button adds/removes a bookmark; sidebar gives bookmarks, recently visited URLs and recorded downloads. SQLite is powered by \`sql.js\` (SQLite compiled to WebAssembly, no native module builds). The browser's website session uses a persistent Chromium partition. The app restores recent open URLs on startup. The database resides in Electron's userData directory.

**Network X-Ray:** Open *Engineer* in the toolbar and reload a website. The browser attaches to the active website's Chrome DevTools Protocol Network domain. It displays live resource requests, HTTP statuses, protocol (when available), transferred bytes, request duration, request type and selected response headers. Click any request for an explanation based on observed properties. The inspection data is temporary/in-memory, capped at 250 entries per tab and cleared on app restart.

**Privacy of diagnostics:** Query strings and fragments are stripped before presentation; cookies, authentication headers and response bodies are never collected. Only an allowlist of non-sensitive response headers is retained. The network observer attaches only while the network panel is open; it is not a packet sniffer and cannot reveal remote server database operations.

**Downloads:** Chromium supplies the system save dialog. After completion/cancellation, metadata is recorded locally; the browser does not silently choose an arbitrary output path.

## Architecture

\`\`\`text
src/main/
  browser.cjs      Electron windows, tabs, IPC routing, downloads, session restoration
  address.cjs      Handwritten scanner and URL/search parser
  store.cjs        SQLite persistence using WASM
  network.cjs      Handwritten deterministic CDP event assembler and privacy filters
  preload.cjs      Restricted, whitelisted renderer API
src/renderer/
  App.tsx          React browser UI, bookmarks, history, network inspection panel
  styles.css       Light browser styling and network panel
tests/
  address.test.cjs
  network.test.cjs
  store.test.cjs
\`\`\`

## Known alpha limitations

- No packaged installer yet.
- Electron security audit and permission management remain Phase 9 work.
- HTTPS certificate and external-protocol handling require additional QA.
- Network inspection starts after the panel opens; reload for full page load tracing.
- A downloaded file can only be located via the operating system save dialog; the downloads sidebar shows metadata, not a full file manager.
- Browser extension compatibility, password management and full Chrome feature parity are not goals of the initial alpha.
- No native desktop interactive smoke test has been run from GitHub Actions.

## Developer commands

\`npm run dev\` starts Vite and Electron. \`npm test\` checks the URL lexer, network assembler and SQLite persistence. \`npm run build\` checks TypeScript and produces the frontend bundle.
