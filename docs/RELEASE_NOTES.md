# Layer One v1.0.0-alpha.6 — desktop engineering browser

**Windows x64 prerelease / resume and demo edition**

**Portfolio showcase:** https://layer-one-showcase.vercel.app  
**Source repository:** https://github.com/pb1803/layer-one

Layer One uses Chromium for real desktop browsing and adds original Computer Science exploration features.

### Verification and source links

- [Complete low-level engineering architecture](https://github.com/pb1803/layer-one/blob/main/docs/LOW_LEVEL_ENGINEERING.md)
- [CI unit, native C++ and Electron smoke checks](https://github.com/pb1803/layer-one/actions/workflows/ci.yml)
- [Public project showcase](https://layer-one-showcase.vercel.app)

The C++ engine is loopback-only, request dependency rankings are diagnostic hypotheses, and tab suspension remains explicitly opt-in. See source code and README for limitations.

### New low-level components

- Real compiled C++17 raw TCP HTTP/1.1 engine for **local loopback benchmarks**, including chunked response framing and timeouts; packaged with Windows desktop builds.
- CDP-based dependency graph with evidence-ranked, non-causal bottleneck hypotheses.
- Opt-in real inactive-tab resource manager, guards and URL reload restoration.
- Recursive-descent SQL SELECT AST parser and explanations alongside genuine SQLite plans.
- Extended unit/native/Linux desktop checks; more honest architecture documentation.

### Highlights

- Browser tabs, address/search, history, bookmarks, downloads, shortcuts, command palette, light/dark UI.
- Network X-Ray: per-tab CDP requests, status/type/time/bytes, filters, CORS explanations, immediate request-detail drawer with safe headers.
- Page Performance: navigation time, TTFB, first paint, DOM ready and load event.
- Network Lab: cache and simulated-network A/B reloads with cleanup/reset.
- OS Explorer: actual Electron process metrics, custom CPU scheduling and page replacement simulators.
- SQL Lab: isolated sample SQLite/WASM data, read-only SELECT, query plans, indexed benchmark, worker timeout.
- Engineering Workspace: local snapshot reports and Markdown export.
- Help & Tour, first-time guided checklists, optional limited per-site tracker filter.
- GitHub Actions unit/build/Electron smoke tests, a reproducible npm lockfile and unsigned Windows NSIS/portable executables with a custom original Layer One application icon.\n- Reproducible OS + SQL benchmarks with a fixed seed, 24 OS cases, 3 SQL trials and raw JSON/Markdown CI evidence.\n- Verified 68 passing automated tests and a corrected HTTP redirect-chain counter.
- Genuine app screenshots, detailed architecture, a three-minute interview demo and a public static project showcase.

### Installation

Choose the **Portable x64 EXE** for no formal installation, or the **Setup x64 EXE** for NSIS. The attached `SHA256SUMS.txt` provides SHA-256 hashes for both.

### Important limits

This is an unsigned educational alpha, not a security-audited daily browser. Earlier user tests observed slow loading on some complex websites compared with Chrome. Browser extensions, password sync, DRM, full Brave Shields/ad blocking and fingerprinting prevention are not supported. Avoid sensitive browsing until thoroughly verified.

[README](https://github.com/pb1803/layer-one#readme) · [Guide](https://github.com/pb1803/layer-one/blob/main/docs/USER_GUIDE.md) · [Test matrix](https://github.com/pb1803/layer-one/blob/main/docs/TESTING.md)
