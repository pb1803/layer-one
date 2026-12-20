## First-time guide (Alpha 4)

**Start with [the complete user guide](docs/USER_GUIDE.md).** It explains every engineering tool, gives example requests and SQL queries, describes OS simulations, and shows how to use the new Help & Tour panel.

Alpha 4 introduces an immediately visible **Network request drawer** (Overview, allowlisted Request/Response headers, Timing); one-time step-by-step help cards and definitions in every tool; a dedicated in-app Help & Tour; sample database schema tips; optional hiding of the engineering sidebar; and an honestly labeled, opt-in site protection switch inspired by Brave's site controls. The tracker switch uses a small local known-domain list and is **not** a replacement for Brave Shields or a security-reviewed browser. Per-site settings are saved locally. The native Electron smoke suite exercises clicking a network request and seeing its drawer before moving to other experiments.

---

# Layer One

A Chromium-based engineering browser with a polished desktop UI, integrated Network X-Ray diagnostics, an Operating Systems Explorer, an SQL Laboratory, and a local-first reporting workspace.

## Development status

| Phase | Status | Delivered |
|---|---|---|
| 1 — Foundation | Implemented | Electron, React, TypeScript, Vite, IPC bridge, CI |
| 2 — Browser core | Implemented | Chromium WebContentsView, tab controls, navigation, shortcuts, URL lexer/parser |
| 3 — Persistent browser | Implemented | Local SQLite, bookmarks, history, session restoration, download records |
| 4 — Network X-Ray | Implemented | Real CDP request/response events, status, protocol, bytes, latency, filtering, selected request details |
| 5 — Networking experiments | Implemented | Real two-pass cache/throttling comparisons, saved measurements, reset logic |
| 6 — OS Explorer | Implemented | Electron process telemetry; five CPU scheduling and three page-replacement algorithms |
| 7 — SQL Laboratory | Implemented | Isolated SQLite/Wasm demo database, handwritten lexer, SELECT queries, query plans and indexed benchmark |
| 8 — Engineering workspace | Implemented | Saved local snapshots, report notes, browsing, deletion and Markdown export |
| 9 — Hardening | Implemented, Windows QA pending | Sandboxed web views, denied permissions, URL guards, CSP, crash handling, worker-isolated SQL with query timeout, bounded tabs |
| 10 — Release | Installer pipeline implemented | Windows NSIS and portable x64 packaging, GitHub Actions artifact publication, tagged releases; Windows installation QA pending |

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

## Phase 5 — Network Experiment Lab

Open a website, choose the **flask icon** in the toolbar, and run either a **Cache comparison** or a **Network profile comparison**.

- Cache: forced reload bypassing cache vs subsequent regular reload (cache enabled). The first condition does **not** explicitly erase the shared cache, and caching is controlled by server headers, so results depend on the site.
- Profiles: unthrottled vs emulated Fast 3G (150 ms latency, 1.6 Mbps download) or Slow 3G (400 ms latency, 400 Kbps download). Chromium emulates network conditions on the inspected page only.
- Results include wall-clock page load time, observed CDP requests, completed requests, errors, encoded transferred bytes, mean per-request time and cache/service-worker hits.
- The experiment runs two sequential reloads; the main-frame load completion event ends each timed pass. It samples request events for 250 ms afterward. The samples are **not** claims about Lighthouse metrics or real mobile radio performance.
- Results are stored locally in SQLite (up to 20). Conditions are restored on completion or failure; the experiment has a timeout.

The measurement collection is deliberately bounded. The app does not store request or response bodies. Repeating runs and comparing medians provides more confidence than interpreting one sample.

## Phase 6 — OS Explorer

Click the **CPU icon** in the toolbar. Three views are available:

1. **Processes:** actual Electron/Chromium process ID, type, CPU interval percentage and working-set memory refreshed every 1.5 seconds. Metrics are local and may vary by operating system; a total memory sum may double-count shared memory pages.
2. **Scheduling:** handwritten FCFS, SJF, preemptive SRTF, Round Robin and non-preemptive Priority scheduling. Input arrival time, burst length and optional priority; inspect the Gantt chart, waiting time, turnaround time and utilization. All units are simulated.
3. **Memory:** handwritten FIFO, LRU and Optimal page replacement, with frame-by-frame visualization of page faults, hits and evictions. Optimal requires future knowledge and is only a theoretical benchmark.

Pure algorithm modules are in `src/main/os-lab.cjs`, network experiment logic in `src/main/experiments.cjs`, metric normalization in `src/main/os-metrics.cjs`, and corresponding UI panels in `src/renderer/OsPanel.tsx` and `src/renderer/ExperimentsPanel.tsx`.

Unit tests cover correctness, invalid inputs, experiment driver cleanup and metrics normalization. GitHub Actions checks tests, TypeScript and frontend build. **A native desktop manual smoke test still remains necessary**, including real-world website and performance compatibility checks.

**Controlled throttling:** Both throttling passes disable Chromium HTTP cache through CDP to reduce cache-warming bias. Cache comparison instead uses a cache-bypassing forced reload followed by an ordinary cache-enabled reload. Background page activity and network fluctuations remain possible confounders.

## Phase 7 — SQL Laboratory

Open the **database icon**. SQL Laboratory uses a separate SQL.js in-memory SQLite database seeded with 12,000 deterministic employees and five departments. It never exposes internal browsing data. The handwritten lexer/token classifier in src/main/sql-parser.cjs restricts the UI to single read-only SELECT or EXPLAIN QUERY PLAN SELECT statements. SQLite is still the execution and optimization engine; this is not a custom database implementation. The result table is capped at 200 rows, and the query plan is produced by SQLite itself. The indexing experiment compares separate identical databases with and without a salary index, timing eight iterations after a warmup and displaying both execution plans. Exact timing figures vary by machine.

## Phase 8 — Engineering Workspace

Open the **file/report icon**. Save snapshots of network experiments, CPU/memory simulations, or SQL indexing benchmarks with your own title and explanatory notes. The local SQLite reports table retains up to 100 items. Select a report to review, delete or export through the native Save dialog as Markdown. No mandatory cloud account, external API or hosting service is required. Note that this early snapshot format includes structured measurements, not every chart and step in the underlying module. Phase 9 will include further hardening and performance QA.

## Phase 9 — Security and performance

The security boundary is documented in [docs/SECURITY.md](docs/SECURITY.md). Important changes:

- Updated to Electron 45.8.1, a maintained stable security-update version at the time of implementation.
- Blocked non-HTTP(S) main-frame redirects, unsafe popups and embedded URL credentials.
- Denied website permission requests and device permissions by default, rather than silently granting camera or geolocation.
- Restricted browser-shell script/content sources using a Content Security Policy.
- Added safe renderer-crash messages and chrome reload recovery.
- Limited the number of simultaneous tabs to 30 and retained limits for network capture and SQL results.
- Moved SQL queries and indexing benchmarks off the main process into a bounded worker thread, with a 15-second timeout and automatic worker recovery. Browser navigation remains responsive even if a query is slow.

**Important:** This remains an alpha browser. Some websites requiring device permissions or external login protocols cannot function until explicit consent interfaces are implemented. Saved browsing history/profile data are **not encrypted**.

## Phase 10 — Windows installer and release

A dedicated GitHub Actions Windows workflow builds two unsigned x64 Windows executables through electron-builder:

- **NSIS installer** for installing Layer One and adding Start Menu/Desktop shortcuts.
- **Portable EXE** that runs without a formal installer.

Download the workflow artifact named `Layer-One-Windows-x64` from the latest passing [Windows Installer action](https://github.com/pb1803/layer-one/actions/workflows/windows-release.yml). GitHub Actions artifacts have a retention period, require GitHub authentication to download and are not a permanent public software distribution endpoint. A `v*` Git tag triggers creation of a GitHub Release with attached EXEs. Installer files are **unsigned**; do not ignore Windows security warnings for an unverified binary.

Commands for local maintainers:

```powershell
npm install
npm run check
npm run dist:win
```

Build output goes into `release/`. See [docs/RELEASING.md](docs/RELEASING.md) for release workflow details. The native Linux smoke suite checks browser chrome, live network capture, SQL reports and OS lab algorithms; full Windows manual compatibility testing follows installation.


## Browser experience — Alpha 2

The complete browser shell uses **React**, **Radix UI primitives** (the accessible foundation used by shadcn-style component systems), **Lucide icons**, a custom CSS token system, and Chromium's WebContentsView. The layout draws on familiar elements from Chrome/Edge and the tool-oriented navigation patterns of Arc while retaining its own Layer One identity. It defaults to cream-white and blue, with a dark-mode option.

### Core features

- Chrome-style draggable browser tabs, active-tab highlighting and keyboard switching; duplicate, mute, reopen closed, close tabs.
- Search and address bar with autocomplete from local bookmarks and history, security indicator, and a selectable search provider (Google, Bing, DuckDuckGo).
- Integrated engineer rail for Network X-Ray, experiments, OS Explorer, SQL Lab, and saved workspace.
- Command palette with fuzzy command and visited-site filtering (Ctrl+K); dialogs and menus implemented with accessible Radix primitives.
- Find in page, zoom, session restoration, bookmark bar, bookmarks JSON backup/import, PNG capture of visible websites, save-file dialogs and download progress.
- Reusable shimmer skeletons for app initialization, home-page tiles, network collection, SQL query execution, and OS process metrics.
- Settings for light/dark/system color scheme, search engine, compact tabs, bookmarks bar, startup restoration, zoom and selective browsing-data cleanup.
- Integrated safety constraints: sandboxed remote pages, blocked unsafe schemes, optional permissions denied by default, worker-limited SQL execution.

### Keyboard shortcuts

| Shortcut | Action |
|---|---|
| Ctrl+L | Focus address bar |
| Ctrl+T | New tab |
| Ctrl+Shift+T | Restore most recently closed site |
| Ctrl+Tab / Ctrl+Shift+Tab | Next / previous tab |
| Ctrl+W | Close tab |
| Ctrl+R | Reload |
| Ctrl+K | Command palette |
| Ctrl+F | Find text on page |
| Ctrl+D | Add/remove bookmark |
| Ctrl+H | History panel |
| Ctrl+J | Downloads panel |
| Ctrl++ / Ctrl+- / Ctrl+0 | Increase/decrease/reset zoom |
| Alt+Left / Alt+Right | Go backward / forward (from website view) |

**Important:** The web rendering engine is Chromium, not an original browser engine. Layer One's original CS components include its URL lexer, SQL lexer/read-only gate, OS scheduling/paging algorithms, network event handling and experiment runner. SQL execution and optimization come from SQLite.

### UI framework and accessibility

Reusable framework-backed components live in `src/renderer/ui/Primitives.tsx` and use Radix Tooltip, Dialog and Dropdown Menu, with custom styling in `src/renderer/polish.css`. The new tab view, settings, command palette and lab panels are separate React components. Inputs and dialogs use descriptive labels, focus handling and keyboard navigation. The interface honors reduced-motion preferences for skeleton animations.

### Preview and validation

Each Linux CI run executes the desktop smoke test with checks of the start page, engineer rail, settings panel, Chromium navigation, network experiments, SQL and OS modules. When supported by the virtual compositor, a screenshot preview is uploaded as `layer-one-ui-preview` to the action run. On some Xvfb installations Electron's capture API reports UnknownVizError; this is a nonfatal screenshot limitation, not a failed browser functional assertion.

The Windows installer and portable EXE are produced by the `Windows Installer` workflow and uploaded as the `Layer-One-Windows-x64` artifact. Both are unsigned testing builds.

## Remaining real-world acceptance

Source-level feature completion does not mean production/browser parity. Before everyday use, run a manual Windows compatibility pass with varied websites and services, tabs, downloads, scaling, settings, export dialogs, memory usage, and the consent/security flow. Extensions, password vault, sync, DRM, browser autofill, and a complete privacy model are outside the current alpha's verified scope.

## Windows chrome and release discipline

The Windows build integrates Electron's hidden titlebar overlay with the top tab strip, keeping native window controls intact. The layout leaves room for Windows system controls and uses a drag region only on noninteractive background space. On other platforms the standard window frame is retained. Manual Windows DPI/high-contrast testing is still necessary.

The Windows installer workflow uses GitHub Actions concurrency to cancel superseded main-branch packaging jobs so users download the latest verified commit rather than an intermediate build. The latest artifacts are in the [Windows Installer workflow](https://github.com/pb1803/layer-one/actions/workflows/windows-release.yml).

### Performance and UI diagnostics (December 2026)

For fast Chrome vs slower Layer One loading, open **Page Performance** using the speed chip or engineering rail. It measures navigation elapsed, first response byte, first contentful paint, DOM ready and the load event without requiring the DevTools network inspector. Connection-stage timing is displayed when available; reused sockets may not report DNS/TCP/TLS durations. Network X-Ray now separates CORS OPTIONS checks from application tooling, labels domains, and filters requests by type and status. The browser uses cached SQLite read models, reduced state payloads, and nonblocking navigation to avoid tying the UI to site load completion. **These improvements have not yet been measured on the user's Windows laptop.**

## Alpha 3 — Navigation responsiveness and network clarity

This testing update addresses user-reported slow-feeling page navigation and confusing CORS request names. The browser now processes navigation without waiting for full remote page completion, reduces repeated SQLite reads and session writes, and limits heavyweight historical data in frequent UI snapshots. A **Page Performance** inspector displays navigation elapsed, TTFB, first paint, DOM ready, load event and available connection timings without attaching Chrome's debugger. Network X-Ray adds resource-type filters, sorting, domain-aware request labels, explicit CORS preflight descriptions, and compact/wide modes. These changes are verified through automated Linux desktop tests but require a user comparison on Windows before any claim of parity with Chrome.
