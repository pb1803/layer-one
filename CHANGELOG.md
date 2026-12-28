# Changelog

## 1.0.0-alpha.6 — Original low-level systems engineering

- Compiled C++17 raw-socket HTTP/1.1 local probe with POSIX and Winsock builds, bounded manual response framing, and an actual HTTP fixture integrated into Network Lab.
- CDP request dependency reconstruction with bounded graph, cycle guards, ranked slow-resource chain and careful attribution limits.
- Opt-in real inactive-tab resource manager with idle, audio, download, loading and edit-field safeguards; URL reload on restore.
- Recursive-descent read-only SQL SELECT AST with expression precedence, JOINS, predicates, GROUP BY, ORDER BY and diagnostics. SQLite/WASM still executes queries.
- New native transport and policy regression tests, Linux/Windows CMake compilation, bundled Windows native EXE, and desktop smoke coverage for suspension/restoration.
- Detailed architecture, honest limitations, updated README, resume material and public showcase.

**Honest scope:** This is not a Chromium fork, full TLS/HTTP client or a validated RAM-speedup. Native socket probing is loopback-only; tab suspension is off by default.


## 1.0.0-alpha.5 — Verified engineering evaluation and reliability

- Fixed Network X-Ray's redirect-chain counter when CDP reuses a request ID across redirects, with an explicit regression test.
- Expanded cross-seed correctness testing: independent FCFS and FIFO references, 50 seed workloads and scheduler/page invariants.
- Added `npm run eval`: deterministic 24-case OS algorithm benchmark and three repeated SQLite index-vs-no-index trials with raw measurements.
- Updated SQLite benchmark to return all eight timed samples per condition rather than summary values only.
- CI now publishes a raw JSON + Markdown evaluation artifact and preserves exact timing methodology and machine metadata.
- **Verified** 68 automated tests passed, production build passed, native Linux Electron smoke passed (GitHub Actions run 51303663638).
- Added [verified evaluation report](evals/VERIFIED_RESULTS.md), a source audit checklist, clearer limitations and evidence-backed resume bullets.
- Public portfolio showcase and architecture/screenshot assets remain available.

**Benchmark caveat:** SQLite observations are synthetic 12,000-row SQL.js microbenchmarks, not Chrome/Brave load-time or production throughput measurements. Earlier Windows performance issues on some sites still need manual investigation.


## 1.0.0-alpha.4 — Learnability and browser comfort

- Fixed the invisible Network X-Ray request details: clicking a row opens an on-screen drawer with Back, Overview, Request/Response headers (safe subset), and Timing.
- Added plain-language explanations for HTTP methods/statuses, CORS preflights, request types, transferred bytes, safe headers, and caching.
- Added three-step guided checklists and terms for every module: Network, Page Performance, Network Lab, OS Explorer, SQL Lab, Workspace, History, Bookmarks, Downloads, Settings and Privacy.
- Added central Help & Tour page accessible from browser menu, sidebar and new-tab page.
- SQL Lab now shows sample database schema and a beginner SELECT example.
- Added a Brave-inspired shield/site controls panel with HTTPS status and **optional, limited** per-site known tracker blocking (real cancelled requests, not fake counters).
- Added a hideable engineering rail for a calmer browser experience and wider webpage.
- Fixed a real attach/detach race when switching from Network X-Ray to Network experiments by serializing debugger configuration.
- Expanded automated tests including headless click-to-open request drawer and persisted site rules.
- Added full documentation in docs/USER_GUIDE.md.

**Limitations:** This is an unsigned educational Chromium/Electron alpha. The tracker list is limited; it does not implement full Brave Shields or ad blocking, fingerprinting protection or native extension compatibility. Header payloads and secret authorization data are intentionally not collected. Manual Windows UI and website compatibility testing remains necessary.

## 1.0.0-alpha.3 — Performance and UX

- New Page Performance panel with browser-native timing diagnostics for real websites.
- Nonblocking navigation so the browser UI returns control before site load completion.
- Reduced repeated SQL.js reads, redundant session writes, and large per-frame IPC state payloads.
- Network X-Ray displays clear resource names and domains and identifies CORS OPTIONS preflights as HTTP behavior (not the separate Preflight project).
- Network inspector filtering by type and errors, sorting, and site-domain filtering.
- Network and workspace inspector panels can switch between compact and wide layouts.
- Toolbar speed indicator and shortcuts from command palette/new-tab engineering cards.
- Expanded unit tests and desktop smoke test assertions for the new performance panel.

**Testing note:** Optimizations are implemented and checked in CI; the exact 10–15 second Windows delay has not been replicated or quantified yet. Users should compare first load and reload using the new timing panel with the inspector closed.

## 1.0.0-alpha.2 — Browser UX

- Browser-inspired tab strip, start page, Radix menus/dialogs, skeleton UI and keyboard commands.
- Local-first preferences, advanced browsing interactions, bookmarks and downloads.
- Windows installer and portable application.
