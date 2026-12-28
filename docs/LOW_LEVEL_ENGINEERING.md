# Layer One — Original low-level engineering subsystems

This document describes the four new integrated systems components introduced after the original Alpha 5 desktop MVP. **Chromium continues to handle actual webpage rendering, JavaScript, TLS and browsing traffic.** These implementations are Layer One-owned educational and diagnostic components, not rewrites of Chromium's engines.

## 1. C++17 HTTP/1.1 engine (real raw sockets, bounded)

**Source:** `native/src/http_probe.cpp`, `native/CMakeLists.txt`, `src/main/native-http.cjs`

The binary opens a **real POSIX/Winsock TCP socket** and creates an HTTP/1.1 GET request on the wire. It implements:
- URL validation and connection setup to the IPv4 loopback interface;
- length-bounded request construction and partial-write handling;
- streaming HTTP response headers and status parsing;
- `Content-Length`, `Transfer-Encoding: chunked` and close-delimited response framing;
- per-request first-byte and total elapsed timing;
- receive/send timeouts, 2 MiB body safety cap and error reporting as JSON;
- cross-platform CMake compilation; a native EXE bundled as an Electron `extraResource` in Windows releases.

**Security:** The native binary only accepts URLs starting `http://127.0.0.1:<port>/`. It deliberately cannot fetch remote hosts, cross security boundaries, inspect authenticated user traffic or perform TLS. This makes its networking behavior controlled and testable rather than introducing an arbitrary local-to-remote request facility. It does **not** replace Chromium's webpage networking.

**Integration:** Network Lab → **Native C++ HTTP engine** → Run self-test. The main process creates a temporary real HTTP server bound to `127.0.0.1`, runs the C++ program against three response styles (fixed length, chunked, 204), parses JSON, verifies body sizes and displays first-byte timings.

**Reproduce:**

```bash
cmake -S native -B native/build -DCMAKE_BUILD_TYPE=Release
cmake --build native/build --config Release
node --test tests/native-http.test.cjs
```

Windows CI uses Visual Studio's CMake generator and bundles `layer-one-http-probe.exe` with both the portable and setup distributions. This is an independently compiled native executable; it is not a JavaScript HTTP wrapper.

## 2. Network request dependency analyzer

**Source:** `src/main/dependency-graph.cjs`, `src/main/network.cjs`, `src/renderer/SystemsPanels.tsx`

CDP's `Network.requestWillBeSent` includes optional initiator metadata. Layer One captures safe initiator identifiers/URLs, reconstructs a bounded dependency graph, attempts to associate each request with a plausible earlier parent, guards against cycles and ranks the highest summed-duration parent chain. The new **Request dependency analyzer** section is expandable above Network X-Ray.

The algorithm runs on a **maximum of 250 currently captured requests**. Missing initiators remain independent roots instead of inventing dependencies. It shows node count, edge count, root count, slowest resources, an explanatory chain and methodology notes.

**Important:** The chain sum is not the webpage's actual critical rendering path. Requests overlap; JS execution, layout and paint are not modeled. An initiator relationship is evidence of a triggering relationship, not proof of serialized blocking. The view labels this a **bottleneck hypothesis**. A future improvement could correlate Chromium trace events to measure the true critical path.

## 3. Opt-in, resource-aware real tab manager

**Source:** `src/main/tab-manager.cjs`, `src/main/browser.cjs`, `src/renderer/SystemsPanels.tsx`

The original CPU schedulers and page-replacement simulators remain educational. A new *separate* OS Explorer section implements real application-level resource management:

- Track each tab's most recent activation and whether its Chromium view has been suspended.
- Provide **manual suspension** and optional automatic suspension after at least 120 seconds inactive (policy check every 30 seconds).
- **Never suspend the active tab**; skip tabs that are loading, downloading, playing audio or participating in an experiment.
- Guard against forms, text fields, selects and contenteditable elements (best-effort, not perfect unsaved-work detection).
- Suspend by closing the inactive `WebContentsView` and retaining tab metadata/URL; restore with a fresh Chromium navigation when the tab is reactivated.
- Explicitly communicate the tradeoff: in-memory JavaScript state, back/forward history and unsaved site state are **not preserved**, and the tab manager does not control Windows' process scheduler or guarantee memory savings.
- **Off by default**. Users must opt in through OS Explorer; suspension remains best-effort and manual testing is necessary.

To test, open at least two simple public websites without forms, leave a tab inactive for two minutes, enable the policy or manually trigger evaluation, then select the suspended tab and check reload. Compare the real OS Explorer process memory before and after with the same site/device. Do not promise a percentage of RAM reduction until repeatable results exist.

## 4. Recursive-descent SQL parser and explainable AST

**Source:** `src/main/sql-ast.cjs`, `src/main/sql-parser.cjs`, `src/main/sql-lab.cjs`

The original lexer provided tokenization and a read-only gate. The extended parser now **builds an actual abstract syntax tree (AST)** for a documented SELECT subset, including:

- column references, qualified identifiers, aliases and supported aggregate function calls;
- join expressions, WHERE filters, AND/OR, arithmetic and comparisons;
- BETWEEN, IN, IS NULL; GROUP BY, HAVING, ORDER BY, LIMIT and OFFSET;
- source-table and function allowlists, error messages with source character positions, token and result limits;
- AST summarization shown in SQL Laboratory so users can see what the query means before reviewing SQLite's optimizer plan.

The parser does **not** perform execution or optimization. SQLite/WASM still executes the query and provides `EXPLAIN QUERY PLAN`. The AST is an independent language-analysis feature. Unsupported SQL (CTEs, UNION, subqueries, mutations, arbitrary functions) should be rejected rather than silently accepted or executed.

```sql
SELECT d.name, COUNT(*) AS employees
FROM employees e
JOIN departments d ON e.department_id = d.id
WHERE e.salary BETWEEN 70000 AND 125000
GROUP BY d.name
ORDER BY employees DESC
LIMIT 10;
```

**Production note:** Custom SQL parsing is difficult to secure across the entire SQLite grammar. This is a deliberately limited, isolated demo query parser, not a general-purpose SQL firewall. The database contains only synthetic example data and runs in a time-limited worker.

## Validation and transparent limitations

- Native POSIX/Windows binaries compiled in GitHub Actions using CMake.
- Node unit tests for response framing, malformed/incomplete bodies, remote-address rejection, dependency graph correctness, SQL AST and tab resource policy.
- Native Linux Electron smoke tests cover Chromium browsing, network inspector, SQL/OS, native probe and tab suspend/restore; Windows packages are built and signed checksums are published as artifacts/releases.
- **Still open:** manual end-to-end Windows tab suspension and memory profiling, browser-speed comparison with Chrome, broader site compatibility and native binary code-signing.
- No claim of native HTTPS, custom TLS, full web browser engine, proven request critical path, RAM reduction percentage or comprehensive SQL dialect support.

These scope limits are deliberate. The engineering value is in owning data structures, protocol framing, state transitions, IPC boundaries, tests and honest measurements rather than overstating what a small browser project can implement.
