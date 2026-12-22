# System architecture

![Layer One architecture](images/architecture.svg)

**Layer One reuses Chromium as its web engine.** Original project code implements the Electron browser shell, local persistence, CDP request aggregation and experiments, SQL lexer/read-only gate, OS algorithm simulations, and reporting workflow.

| Component | Technology | Engineering role |
|---|---|---|
| Browser chrome | Electron BrowserWindow, React/TypeScript, Radix UI | Tabs, navigation, URL/search parsing, responsive panels |
| Remote sites | Sandboxed Chromium WebContentsView | Real HTML/CSS/JS loading, without Node privileges |
| Restricted bridge | context-isolated preload + IPC command allowlist | Renderer-to-main commands, privilege boundary |
| Request analysis | Chrome DevTools Protocol (Network domain) | Per-tab request/response capture, errors, timing and redaction |
| Network experiments | CDP cache & network-emulation controls | Two-pass comparisons with cleanup after failure |
| Real process telemetry | Electron app.getAppMetrics | CPU and working-set samples from Chromium processes |
| OS simulations | Custom JS FCFS, SJF, SRTF, RR, Priority, FIFO, LRU and OPT | Gantt and memory-frame visualizations |
| SQL Lab | SQL.js SQLite/WASM, custom lexical gate, worker thread | Isolated sample data, query plans, indexed benchmarks, 15-second timeout |
| Local profile | SQL.js persisted in userData | History, bookmarks, downloads, preferences, reports |

## Network X-Ray lifecycle

```mermaid
sequenceDiagram
  participant User
  participant UI as React panel
  participant Main as Electron main
  participant CDP as Chromium DevTools Protocol
  User->>UI: Open Network X-Ray
  UI->>Main: Whitelisted command
  Main->>CDP: Attach Network domain (active tab)
  CDP-->>Main: Request/response events
  Main->>Main: Correlate IDs, redact, cap trace
  Main-->>UI: Summarized request data
  User->>UI: Click a row
  UI-->>User: Overview, safe headers, timing
  User->>UI: Close inspector
  UI->>Main: Close panel
  Main->>CDP: Detach when safe
```

The inspector observes **only the active Chromium tab**, not the laptop's full network or other running terminal processes. An `OPTIONS / Preflight` row means a CORS permission check, not a call into a separate CLI project.

## Storage and execution

The browser profile is local and unencrypted. The SQL Laboratory's separate, deterministic **12,000-row** demo database cannot query bookmarks or browsing history. A worker thread isolates SQL execution to prevent expensive queries from blocking tab controls. SQLite performs query planning and execution; the project does **not** implement a new relational database engine.

Scheduling/page-replacement algorithms are **simulations**. Process CPU/memory metrics are live Electron observations, but memory sums can double-count shared pages.

## Security scope

Remote website views are sandboxed with Node integration disabled; URL schemes and popups are checked and website permissions are denied by default. Network diagnostics do not retain raw request/response bodies or auth/cookie secrets. The optional per-site tracker blocker is limited to a small static domain list and is **not Brave Shields**, full ad blocking, or anti-fingerprinting technology.

Complex Windows sites were previously observed loading slower than Chrome. Manual website, performance, DRM and security compatibility testing remain open items. See [SECURITY.md](SECURITY.md) and [TESTING.md](TESTING.md).
