# Layer One — Final MVP audit (23 December 2026)

**Repository:** https://github.com/pb1803/layer-one  
**Shipped Windows prerelease:** [v1.0.0-alpha.4](https://github.com/pb1803/layer-one/releases/tag/v1.0.0-alpha.4)  
**Public static showcase:** https://layer-one-showcase.vercel.app  
**Status:** Functional educational desktop alpha. Original real-world Windows performance concerns remain open.

This is an audit of the existing project, **not a new implementation**. "Implemented" describes source code; "verified" means a specific automated test was run. Desktop smoke checks run on Linux/Xvfb; Windows builds are compiled/packaged but real website compatibility on Windows is still manual.

## A. Implemented and previously verified by CI

- [x] Electron + Chromium remote web views, React/TypeScript renderer, browser navigation, keyboard controls.
- [x] Local SQLite/WASM profile for bookmarks, history, session, downloads, saved experiments/reports.
- [x] Network X-Ray per-tab CDP request collector and clickable request-details drawer. Safe header subset, URL query redaction and bounded capture.
- [x] Performance navigation milestones and cache/throttling network experiments using controlled reloads with reset logic.
- [x] Actual Electron process telemetry and handwritten five CPU scheduling / three page replacement simulations.
- [x] Separate SQL.js demo database with 12,000 deterministic rows, SELECT/read-only gate, query plans and indexed comparisons; worker-based execution timeout.
- [x] Local report save/read/export, contextual Help & Tour, optional limited per-site tracker filter.
- [x] Unit/TypeScript/Vite checks and native Linux Electron desktop smoke suite.
- [x] Windows NSIS and portable x64 executables and SHA-256 checksum artifacts (alpha.4 release).
- [x] Genuine desktop smoke screenshots, accurate architecture diagram, static public showcase, demonstration and resume documentation.

## B. Defect found in finalization audit

- [x] **Fixed redirect-chain counter:** CDP reuses request IDs across HTTP redirects; the previous implementation reset `redirectCount` when replacing the request entry. The fix preserves the count, with a specific regression test.
- [x] **Improved SQL benchmark evidence:** The original index benchmark returned only rounded summary medians, preventing independent analysis. It now returns the eight timed samples per condition, without changing the query workload or the existing results UI.
- [x] **Expanded algorithm correctness:** Independent FCFS/FIFO references and multi-seed property checks, rather than relying only on a handful of handpicked examples.
- [x] **Reproducible evaluation scripts:** `evals/run.cjs` writes raw JSON and Markdown with workload seed, hardware/Node details, repetitions, median/p95 and limitations. CI uploads raw evidence.

## Alpha 6 systems engineering audit

- [x] Added independently compiled C++17 HTTP/1.1 TCP client with bounded response parser (loopback-only).
- [x] Added CDP request-initiator dependency graph with cycle safety and ranked diagnostic hypotheses.
- [x] Added opt-in inactive Chromium tab view suspension and URL restoration, with audio/download/loading/form guards.
- [x] Added original recursive-descent SQL SELECT AST parser with limited grammar and UI explanations.
- [x] Added Linux/Windows CMake build workflow and Windows-native executable packaging.
- [x] Added unit and desktop smoke integration tests; see [LOW_LEVEL_ENGINEERING.md](LOW_LEVEL_ENGINEERING.md).
- [ ] Windows manual review of memory savings, tab suspension with complex sites, input preservation and performance.

## C. Evaluation verification (run 51303663638)\n\n- [x] 68 automated tests passed, 0 failed.\n- [x] TypeScript/Vite production build passed.\n- [x] Native Linux/Xvfb Electron smoke passed.\n- [x] 24 deterministic OS benchmark cases and 3 independent SQLite indexed/unindexed trials completed; full raw data available in [CI artifact](https://github.com/pb1803/layer-one/actions/runs/51303663638/artifacts/17649257850).\n- [x] Results and limitations documented in [evals/VERIFIED_RESULTS.md](../evals/VERIFIED_RESULTS.md).\n\n## D. Remaining validation gaps (not hidden)

- [ ] Manual Windows website/DPI/navigation/installer checks on varied hardware. An earlier user test showed substantial latency on complex sites compared with Chrome.
- [ ] Controlled Layer One vs Chrome navigation comparison on the **same Windows machine** with matched network/cache conditions. No browser-speed parity or improvement claim is justified.
- [ ] Full security review, signed executables and compatibility with camera, media/DRM, extensions, SSO and password sync. Not part of the intended educational MVP.
- [ ] Long-duration many-tab resource/leak testing and accessibility checks with real assistive technologies.

## E. Scope deliberately postponed

- Password vault/sync, Chrome extension compatibility, full Brave Shields/ad blocking, anti-fingerprinting, custom HTML engine, full Chromium DevTools replacement, GPU-specific acceleration and cloud sync.
- These are not needed to demonstrate the completed computer-network, operating-system and database learning workflows.

## F. Quality gates and reproduction

```bash
npm ci
npm run check
npm run eval
# Native Linux GUI test under Xvfb:
xvfb-run -a npm run smoke:desktop
# Windows executable build:
npm run dist:win
```

See [TESTING.md](TESTING.md) for manual acceptance and [../evals/README.md](../evals/README.md) for exact benchmark methods and limitations. Automated evaluation runs are accessible under the latest [Verify Layer One workflow](https://github.com/pb1803/layer-one/actions/workflows/ci.yml) as `layer-one-evaluation` artifacts.

## G. Audit conclusion

The project has a coherent end-to-end **browse → inspect → run lab → save/export** workflow and is suitable for interview demonstration as an educational alpha. Its production-grade browser security, speed parity, site compatibility and signing remain unverified; those are documented rather than represented as complete.
