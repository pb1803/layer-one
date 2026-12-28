<p align="center">
  <img src="docs/images/brand.svg" alt="Layer One — A browser that makes computer science visible" width="100%">
</p>

<p align="center">
  <a href="https://github.com/pb1803/layer-one/actions/workflows/ci.yml"><img alt="Quality checks" src="https://github.com/pb1803/layer-one/actions/workflows/ci.yml/badge.svg"></a>
  <a href="https://github.com/pb1803/layer-one/actions/workflows/windows-release.yml"><img alt="Windows packaging" src="https://github.com/pb1803/layer-one/actions/workflows/windows-release.yml/badge.svg"></a>
  <a href="LICENSE"><img alt="MIT License" src="https://img.shields.io/badge/license-MIT-blue"></a>
  <img alt="Platform" src="https://img.shields.io/badge/platform-Windows%20x64-638ce5">
  <img alt="Status" src="https://img.shields.io/badge/status-public%20alpha-f0ad4e">
</p>

<p align="center">
  <b>A desktop browser for engineers:</b> Chromium-powered browsing with an original C++ HTTP engine, request dependency graph, resource-aware tab manager, SQL AST parser, OS algorithms and local reports.
</p>

<p align="center">
  <a href="https://github.com/pb1803/layer-one/releases"><b>Download Windows build</b></a> ·
  <a href="https://layer-one-showcase.vercel.app"><b>Live project showcase</b></a> ·
  <a href="https://github.com/pb1803/layer-one/actions/workflows/windows-release.yml">CI build artifacts</a> ·
  <a href="docs/USER_GUIDE.md">First-time user guide</a> ·
  <a href="docs/DEMO.md">3-minute demo</a> ·
  <a href="docs/ARCHITECTURE.md">Technical architecture</a>
</p>

> **Project status:** Feature-complete **educational desktop alpha**, not a security-audited Chrome/Brave replacement. The Chromium rendering engine is reused; Layer One implements the browser shell, engineering tools, algorithm simulations, network diagnostics and local persistence. Automated checks run in GitHub Actions. Windows website compatibility and performance still need manual validation.

---

## Why Layer One?

Browser DevTools, CPU-scheduling visualizers and SQL query-plan utilities usually live in separate tools. Layer One combines them inside an actual desktop browser so an engineer can **observe, experiment, explain and document** the mechanisms behind everyday browsing.

| Everyday browser | Networking & performance | CS laboratories |
|:--|:--|:--|
| Real Chromium tabs, navigation and search | Live CDP request inspection | Live Chromium process telemetry |
| Bookmarks, history and downloads | Headers, status codes, errors, timings | FCFS, SJF, SRTF, RR, Priority scheduling |
| Restore closed tabs, command palette | CORS explanations and request filters | FIFO, LRU and Optimal page replacement |
| Light/dark theme, private local profile | Cache and throttled-network A/B experiments | SQLite SELECT, EXPLAIN and index benchmarking |
| Per-site **basic** tracker filter | Page timing: TTFB, first paint, DOM ready | Save experiments as Markdown reports |

## Original low-level engineering — Alpha 6

Layer One now contains **four integrated original systems components** while Chromium remains responsible for normal browsing, rendering, JavaScript and HTTPS:

| Component | Implementation | In-app demonstration |
|---|---|---|
| **Native C++17 HTTP/1.1 engine** | Winsock/POSIX raw TCP sockets; handwritten status/header/chunked/Content-Length response framing, timeouts, bounded streaming and TTFB measurements | Network Lab → Native C++ HTTP engine → local self-test |
| **Request dependency graph** | CDP initiator metadata → bounded graph → ranked longest-duration *hypothesis* and slow resources | Network X-Ray → expand Request dependency analyzer |
| **Resource-aware tab manager** | Real inactive Chromium view suspension, idle tracking, safety guards and reload-on-selection restoration | OS Explorer → Real tab resource manager (opt-in) |
| **Recursive-descent SQL AST parser** | Original SELECT expression grammar, joins/filters/grouping/ordering, allowlists and AST explanations; SQLite still executes/optimizes | SQL Laboratory → Execute SELECT and review AST + SQLite plan |

**Boundaries:** The native C++ engine deliberately accepts only loopback HTTP requests, **not remote sites or TLS**. A request initiator chain is not a proven browser rendering critical path. Tab suspension is off by default and can lose webpage in-memory state. SQL support is an intentionally restricted isolated SELECT subset, not a general SQL firewall.

[Detailed original systems design, code locations, tests and caveats](docs/LOW_LEVEL_ENGINEERING.md).

## Verified engineering evaluations

The [23 December 2026 CI evaluation](evals/VERIFIED_RESULTS.md) ran **68 automated tests (68 passed, 0 failed)**, a production TypeScript/Vite build, and an actual Chromium/Electron smoke test on Linux/Xvfb. A reproducible benchmark script evaluated **24 OS algorithm/workload cases** and **three independent SQL trials** using deterministic synthetic data.

For the salary-range query on two identically seeded 12,000-row SQLite/WASM databases, the measured median execution times were:

| Trial | No index (median) | Salary index (median) |
|---:|---:|---:|
| 1 | 1.189 ms | 0.063 ms |
| 2 | 0.758 ms | 0.061 ms |
| 3 | 0.749 ms | 0.052 ms |

These values are real [GitHub Actions measurements](https://github.com/pb1803/layer-one/actions/runs/51303663638), **not universal performance improvement claims**. The local synthetic data, tiny query timings, fixed test order, JIT/cache effects and runner variability limit generalization. This evaluation does **not** measure browser loading speed or Windows website compatibility.

**Reproduce the evaluation:**

```bash
npm ci
npm run check
npm run eval
```

The suite uses seed `20261223`, 80 timing repetitions per OS case, independent FCFS/FIFO reference implementations, invariants for all OS algorithms, and raw SQLite timings with query plans. Read [methodology](evals/README.md), [verified summary](evals/VERIFIED_RESULTS.md), or download the [raw JSON + Markdown results](https://github.com/pb1803/layer-one/actions/runs/51303663638/artifacts/17649257850) (CI artifact retention: 90 days).

### Interface & screenshots

The app uses a browsing-first design with an optional engineering rail, quick-command palette, readable panels, skeleton loading states, and contextual first-use guides.

<table>
<tr>
  <td width="50%"><a href="docs/images/start-page.png"><img src="docs/images/start-page.png" alt="Actual Electron desktop: browser start page and engineer workspace" width="100%"></a></td>
  <td width="50%"><a href="docs/images/request-inspector.png"><img src="docs/images/request-inspector.png" alt="Actual Electron desktop: Network X-Ray request details drawer" width="100%"></a></td>
</tr>
<tr><td align="center"><b>Browser start page</b></td><td align="center"><b>Request inspection drawer</b></td></tr>
</table>

<sub>Authentic screenshots captured by the Linux/Xvfb Electron smoke test (the request example uses a local test page, not a live external site). No personal accounts or fabricated benchmark results.</sub>

### Architecture at a glance

<p align="center"><img src="docs/images/architecture.svg" alt="Layer One system architecture" width="100%"></p>

## Download & run

**Windows 10/11, x64**

1. Open [GitHub Releases](https://github.com/pb1803/layer-one/releases).
2. Choose **Portable EXE** (no installer) or **Setup EXE** (NSIS installer).
3. Launch Layer One, open a website, and select a tool in the left rail.
4. Use **Help & Tour** (question-mark icon) for a guided walkthrough.

The desktop binaries are built by GitHub Actions. The release workflow publishes versioned executables and SHA-256 checksums. Builds are currently **unsigned**; validate the download source and checksums, and do not disregard unexpected security warnings. If a release asset is unavailable, download the most recent successful artifact from [Windows Installer workflow](https://github.com/pb1803/layer-one/actions/workflows/windows-release.yml) (GitHub login may be required; artifacts expire).

**No cloud server, API key, database account or web hosting is required** for the desktop application. This is an Electron program, **not** a browser that runs inside a Vercel web page. The public [project showcase](https://layer-one-showcase.vercel.app) is an informational static website; it presents actual desktop screenshots, documentation and release links but does not run the native browser. Its source lives in [showcase/](showcase/).

### Run from source

Requirements: Node.js 22+, Git; Windows/macOS/Linux for development (Windows x64 packaging is the automated distribution target).

```bash
git clone https://github.com/pb1803/layer-one.git
cd layer-one
npm install
npm run dev
```

For a production renderer build and desktop launch:

```bash
npm run check
npm start
```

For Linux CI's actual Chromium/Electron smoke test:

```bash
xvfb-run -a npm run smoke:desktop
```

For Windows installer and portable executables:

```powershell
npm run dist:win
```

The binaries are written to `release/`. See [release instructions](docs/RELEASING.md).

## See it in action

| Module | Quick demo | What to inspect |
|---|---|---|
| **Network X-Ray** | Open [IMDb](https://www.imdb.com), open Network X-Ray, reload, click a request | URL/domain, method, status, type, allowlisted headers, transfer size, duration; CORS preflights |
| **Page Performance** | Open [Wikipedia](https://en.wikipedia.org), select Page Performance, reload | Main-document TTFB, first contentful paint, DOM readiness and load event |
| **Network Lab** | Use [MDN HTTP](https://developer.mozilla.org/en-US/docs/Web/HTTP), run Cache comparison | Bytes transferred, request count, load duration and cache hits across two passes |
| **OS Explorer** | Processes → Scheduling → Memory | Real process CPU/memory vs deliberately simulated scheduling/paging |
| **SQL Laboratory** | Choose the beginner SELECT example, run it; then run the index benchmark | Row results, query plan, index-assisted lookup vs table scan |
| **Workspace** | Save a SQL or network result, add notes, export | Local experiment snapshot and Markdown report |

A short rehearsed walkthrough is in **[docs/DEMO.md](docs/DEMO.md)**. Detailed definitions and step-by-step tests live in **[docs/USER_GUIDE.md](docs/USER_GUIDE.md)**.

**Adding Layer One to a resume?** Use the grounded three-bullet entry and interview talking points in **[docs/RESUME.md](docs/RESUME.md)**.

## Engineering architecture

**Desktop shell:** Electron main process manages `BrowserWindow` and separate sandboxed `WebContentsView` pages. The React/TypeScript UI talks to the main process through a restrictive preload/IPC bridge; it never hosts arbitrary remote content in the privileged browser chrome.

**Networking:** Chrome DevTools Protocol (CDP) provides real per-tab request/response events, request types, status codes, timing and transfer metadata. A custom bounded event assembler powers Network X-Ray. A controlled two-pass driver compares cache and network conditions; DevTools settings are reset after each experiment.

**Operating systems:** Electron `app.getAppMetrics()` exposes live process telemetry. The CPU scheduler and page-replacement algorithms are **original JavaScript simulations** with input validation, Gantt / frame-by-frame results and tests. They do not replace the host OS scheduler.

**Databases:** SQL.js (SQLite/WASM) stores local bookmarks, visits, downloads, sessions and reports. An **independent in-memory** sample database powers SQL Laboratory. A custom SQL lexer/read-only gate validates supported statements; SQLite itself executes and optimizes them. Worker threads bound SQL query execution so a lengthy query does not freeze browser controls.

**Privacy boundaries:** Remote sites run sandboxed with Node integration disabled; privileged URL schemes are rejected. Diagnostics redact query strings and only retain a small header allowlist. Site controls optionally block a **small built-in set** of known third-party tracker domains: **not a full Brave Shields, adblock or fingerprinting-defense implementation**.

Read the illustrated [architecture deep dive](docs/ARCHITECTURE.md) and [security scope](docs/SECURITY.md).

## Tech stack

| Layer | Technologies |
|---|---|
| Desktop + web engine | Electron, Chromium, `WebContentsView` |
| Frontend | React 19, TypeScript, Vite 6, Radix UI, Lucide, custom CSS design tokens |
| Networking | Chrome DevTools Protocol, Electron sessions, real request traces |
| Data | SQL.js / SQLite compiled to WASM; JSON/Markdown export |
| Concurrency | Node.js worker threads with timeout/recovery |
| Algorithms | Custom URL scanner, SQL lexer, CPU scheduling and page replacement |
| Quality/release | Node test runner, TypeScript checks, native Linux Electron smoke test, GitHub Actions, electron-builder (Windows NSIS/portable) |

## Repository layout

```text
src/
  main/
    browser.cjs           # Tabs, navigation, IPC routing, CDP and browser lifecycle
    network.cjs           # Bounded HTTP request recorder + privacy filtering
    experiments.cjs       # Cache / network A-B measurements
    address.cjs           # Handwritten URL/search scanner
    os-lab.cjs            # CPU and page replacement algorithms
    sql-parser.cjs        # SQL lexical validation
    sql-lab.cjs           # Isolated sample SQLite database
    sql-runner.cjs        # Background worker and timeouts
    store.cjs             # SQLite-backed local profile
    security.cjs          # URL / navigation / permission boundaries
    preload.cjs           # Restricted renderer API
  renderer/
    App.tsx               # Browser chrome and routed side panels
    NetworkRequestDrawer.tsx
    PerformancePanel.tsx
    OsPanel.tsx
    SqlPanel.tsx
    ExperimentsPanel.tsx
    WorkspacePanel.tsx
    GuideCard.tsx         # In-app hints / checklists
tests/                    # Unit / integration tests
scripts/electron-smoke.cjs # Real local HTTP + Electron desktop smoke
docs/                     # Architecture, screenshots, guides, release and test plans
.github/workflows/         # Quality and Windows packaging pipelines
```

## Quality and scope

- **Automated:** `npm run check` (Node tests + TypeScript/Vite build); `npm run smoke:desktop` exercises a local page, page diagnostics, a click-open request drawer, OS algorithms, the SQL worker, and report persistence using a native Electron window under Xvfb.
- **Windows packaging:** Both unsigned x64 portable and setup binaries and checksum file are verified during GitHub Actions packaging.
- **Manual still important:** Site compatibility (login, media/DRM, SSO), high-DPI layout, real-world performance, download/open-file behavior and Windows-specific security prompts. The user's earlier tests found some complex sites substantially slower than Chrome; **no parity claim** is made.
- **Intentionally out of scope:** Chrome extensions, password syncing/vault, ad-blocking parity, anti-fingerprinting parity, incognito security guarantees, fully custom HTML rendering engine, DRM and a complete enterprise security audit.

See [test matrix](docs/TESTING.md), [changelog](CHANGELOG.md) and [security boundaries](docs/SECURITY.md).

## License

MIT — see [LICENSE](LICENSE). Developed as a computer-science and systems-engineering portfolio project.

---

<p align="center"><b>Layer One</b> · Browse it. Inspect it. Understand it.</p>
