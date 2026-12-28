# Layer One — Resume and interview material

**Project title:** Layer One — Chromium-Based Engineering Browser  
**Repository:** https://github.com/pb1803/layer-one  
**Public showcase:** https://layer-one-showcase.vercel.app  
**Windows downloads:** https://github.com/pb1803/layer-one/releases

## Resume entry (3 bullets)

**Layer One | C++17, TCP/HTTP, Electron, Chromium, React, TypeScript, Node.js, CDP, SQLite/WASM**

- Developed a Chromium-powered desktop browser with multi-tab navigation, persistent bookmarks/history, a command palette, sandboxed website views and a restricted Electron IPC bridge.
- Engineered an independent **C++17 raw-socket HTTP/1.1 probe** with bounded manual response framing, integrated with a CDP request-dependency graph and benchmarking UI.
- Added an opt-in **real Chromium tab resource manager**, five CPU schedulers, three paging algorithms and a recursive-descent SQL AST parser with SQLite/WASM query-plan analysis; verified through native desktop and unit tests.

**Scope:** Native C++ probe is loopback-only HTTP, not Chromium replacement networking; memory savings and actual critical rendering path are not claimed without measurements.\n\n**Evidence:** [Verified results](../evals/VERIFIED_RESULTS.md) · [Raw CI report](https://github.com/pb1803/layer-one/actions/runs/51303663638/artifacts/17649257850). All timings are synthetic local measurements, not Chrome-level browser speedups.\n\n**If space is tight:** Keep the first two bullets plus a shortened third. Don't claim an original Chromium renderer, a full Brave-style privacy engine, production security compliance or verified performance parity.

## 30-second pitch

“Layer One is a real desktop browser built with Electron and Chromium, designed to make core Computer Science concepts observable. Instead of switching between browsers, network inspectors and separate learning tools, I can browse a website, examine its HTTP requests, benchmark cache effects, inspect real Chromium processes, run CPU and paging simulations, then execute SQL with actual SQLite query plans and save a report. I implemented the shell and engineering tools, while Chromium provides the underlying web engine.”

## Technical discussion prompts

**Network capture:** CDP Network domain + custom bounded/redacted event assembler; session attachment lifecycle and CORS semantics.

**Concurrency:** Main-process UI remains responsive while SQL executes in a worker with a timeout/recovery path.

**Operating systems:** Real app metrics vs educational FCFS/SJF/SRTF/RR/Priority, FIFO/LRU/Optimal simulators.

**DBMS:** Separate SQLite profile store and isolated SQL.js demo database, lexical query gate, EXPLAIN QUERY PLAN, indexes.

**Security:** Remote WebContentsView sandbox, URL restrictions, default-denied permissions and explicit IPC allowlist. Unencrypted local browser profile and limited tracker rules are acknowledged limitations.

**Quality:** Node unit/integration tests, real Linux Electron smoke test (including click-to-inspect), Windows NSIS and portable packaging, genuine desktop UI screenshots from CI.

## Known limitations to say out loud

Layer One is an unsigned educational **alpha**. Manual Windows compatibility and performance QA are still important, and earlier tests showed some complex sites loading slower than Chrome. Extensions, full content blocking, password synchronization, DRM and enterprise security audits are not implemented.

**Demo plan:** [DEMO.md](DEMO.md) · **Full feature guide:** [USER_GUIDE.md](USER_GUIDE.md) · **Architecture:** [ARCHITECTURE.md](ARCHITECTURE.md)
