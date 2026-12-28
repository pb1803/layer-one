# Layer One — 3-minute resume/interview demo

**Preparation:** Install the current Windows portable build from [Releases](https://github.com/pb1803/layer-one/releases), open tabs for Wikipedia and IMDb, and save one SQL/Network Lab report in Workspace. Avoid authenticated accounts and live DRM content.

| Time | Demo step | What to say |
|---|---|---|
| 0:00–0:30 | Open a website, switch tabs, show omnibox and hideable engineering rail | “It is a real Chromium browser, with an engineering workbench built around it.” |
| 0:30–1:10 | IMDb → Network X-Ray → Reload → Fetch/XHR → click request | “CDP events expose actual HTTP requests; our assembler correlates events and presents safe metadata.” |
| 1:10–1:35 | Page Performance; optionally show saved cache A/B comparison | “We separate response latency, first paint, DOM readiness and transfer/caching effects.” |
| 1:35–2:05 | OS Explorer → Processes; then Round Robin sample Gantt chart | “Live processes and handwritten scheduling simulations are clearly distinguished.” |
| 2:05–2:35 | SQL Laboratory → SELECT → index benchmark | “An isolated SQLite/WASM demo executes read-only queries and exposes actual query plans.” |
| 2:35–3:00 | Workspace saved report → export, architecture image | “Local-first persistence; CI tests and native Windows packaging.” |

### Safe ready-to-use inputs

**SQL Lab:**
```sql
SELECT id, name, salary FROM employees ORDER BY salary DESC LIMIT 10;
```

**CPU scheduling rows** (arrival, burst, priority), use Round Robin quantum 2:
```text
0, 5, 2
1, 3, 1
2, 4, 3
```

**Network:** Open `https://www.imdb.com` with X-Ray recording and reload. Inspect a successful request; if the live site is slow, use the local smoke test or a simpler site such as `https://example.com`.

### Extended demonstration: original systems engineering

For an extra two minutes, run **Network Lab → Native C++ HTTP self-test** and explain socket framing and loopback-only restrictions. Expand the **Request dependency analyzer** after an IMDb reload, explaining CDP initiators and why the chain is only a hypothesis. In **OS Explorer**, show the separate real tab suspension policy (off by default), then run SQL with an AST explanation. The full implementation is documented in [LOW_LEVEL_ENGINEERING.md](LOW_LEVEL_ENGINEERING.md).

## Interview questions

**Did you implement Chromium?** No. Electron embeds Chromium; we built the shell, URL scanner, analysis pipeline, experiments, algorithms and SQLite-backed workspace.

**What is original?** Custom URL lexical scanner, CDP request assembler, experiment orchestration, scheduling/page-replacement algorithms, SQL lexical validation, profile and report workflows.

**Are OS numbers real?** Process telemetry is real; scheduler and memory algorithms are demonstrations, not Windows OS modifications.

**Does it match Brave's privacy features?** No. The shield is an opt-in basic tracker-domain filter only.

**What remains to improve?** Real-world navigation latency (some sites were slower than Chrome), Windows-specific QA, media/DRM compatibility, signed releases and a broader security audit.

For a longer walkthrough with definitions, see [USER_GUIDE.md](USER_GUIDE.md). Never rely on two slow page reloads completing during a timed interview: keep a previously saved report.
