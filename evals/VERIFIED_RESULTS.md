# Verified evaluation snapshot — 23 December 2026

**Source workflow:** [Verify Layer One, run 51303663638](https://github.com/pb1803/layer-one/actions/runs/51303663638)  
**Commit tested:** `00f592af` (short SHA)  
**Raw evidence:** [layer-one-evaluation CI artifact](https://github.com/pb1803/layer-one/actions/runs/51303663638/artifacts/17649257850) (contains `latest.json` and `latest.md`; retained for 90 days).  
**Environment:** GitHub Actions `ubuntu-latest`, Node 22 (setup-node). The raw JSON artifact records exact CPU model, core count, RAM, OS and Node patch version.

## Functional verification

| Check | Measured result |
|---|---|
| Automated unit/integration tests | **68 passed, 0 failed** |
| TypeScript / Vite build | Passed |
| Native Linux/Xvfb Electron smoke (browser, CDP, OS, SQL) | Passed |
| Repeatable algorithm benchmark suite | **24 cases completed** (15 scheduler + 9 paging cases) |
| Separate SQL index trials | **3 trials**, 8 timed SQL samples per condition per trial |
| SQL safety/data checks | SELECT returns 12,000 employee rows; DELETE rejected; indexed and unindexed counts equal |
| Algorithm reference checks | FCFS and FIFO compare with independent baselines; process/page invariants enforced |

## SQL.js indexed versus unindexed salary query

Identical synthetically seeded 12,000-row datasets; each trial runs an unindexed scan and an index-assisted lookup for:

```sql
SELECT COUNT(*) FROM employees
WHERE salary BETWEEN 70000 AND 71000;
```

| Trial | No index median | Index median |
|---:|---:|---:|
| 1 | 1.189 ms | 0.063 ms |
| 2 | 0.758 ms | 0.061 ms |
| 3 | 0.749 ms | 0.052 ms |

Values are **actual medians recorded in GitHub Actions logs**, not target or invented numbers. These are small synthetic local SQL.js workloads with only three trials, not a valid claim of universal SQLite speedup or real-world application throughput. Cache/JIT/runner variability and fixed test order can affect results; the report artifact contains all timed samples and query plans.

## OS evaluation

- Fixed seed `20261223`; 80 repetitions/case.
- Scheduling: 4, 8 and 16 processes × five algorithms = **15 cases**.
- Paging: 20, 50 and 80 references × FIFO/LRU/Optimal with four frames = **9 cases**.
- Reported metrics: median/p95/min/max execution time, plus actual invariants. Individual timings and system metadata are in the artifact (not asserted here without copying raw samples).

## Reproduction

```bash
npm ci
npm test
npm run eval
npm run build
# Linux virtual desktop:
xvfb-run -a npm run smoke:desktop
```

See [../README.md](../README.md) for exact workload, baselines, and limitations. The measurements evaluate *isolated local algorithms*; **browser loading speed versus Chrome, Windows UI behavior and security posture have not been independently validated here**.
