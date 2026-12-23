# Layer One — Reproducible engineering evaluations

This directory contains **real executable benchmark code** for the project's own algorithms and SQLite laboratory. It deliberately avoids invented browser speedups and accuracy claims.

## Run

From repository root, with Node.js 22+ and dependencies installed:

```bash
npm ci
npm test
npm run eval
```

Outputs:
- `evals/results/latest.json`: machine metadata, raw SQL timing arrays, algorithm benchmark summaries and test methodology.
- `evals/results/latest.md`: human-readable results table with environment, baselines and caveats.
- A GitHub Actions artifact named **layer-one-evaluation** is uploaded from each successful CI run (raw JSON + Markdown, 90-day retention).

The raw data is generated per run rather than committed as universal results, because measured runtimes are machine-specific.

## What we measure

| Evaluation | Workload | Metric | Baseline |
|---|---|---|---|
| CPU scheduling (FCFS, SJF, SRTF, RR, Priority) | 4, 8 and 16 deterministic synthetic processes | Median, p95, min/max JS execution time (80 repetitions/case) | Independent sequential FCFS reference; executed burst and turnaround/wait invariants for all |
| Page replacement (FIFO, LRU, Optimal) | 20, 50 and 80 deterministic page references, 4 frames | Median, p95, min/max JS execution time (80 repetitions/case) | Independent explicit FIFO queue; capacity, step and hit/fault invariants for all |
| SQL.js query performance | Two *separate*, identically seeded SQLite demo DBs, 12,000 employees, identical salary filter | Three trials, each one warmup + eight timed samples per condition, reported median and original samples | Unindexed table scan vs salary-indexed lookup; identical returned count required |
| SQL safety | Local sample database | Correct acceptance/rejection | SELECT valid, DELETE rejected |
| Browser integration | Local HTTP server and native Electron smoke test | Pass/fail | Real CDP request clicked and inspected; experiment; OS and SQL; saved report |

**Workload RNG seed:** `20261223`. Scheduling quantum: `2`. SQL row generator is deterministic. Node and OS/hardware information are included in the output.

## Interpret carefully

- These tests evaluate **algorithm correctness and isolated execution cost**, not browser navigation speed or perceived responsiveness. Browser performance needs controlled manual Windows measurements with Chrome and Layer One on the same computer and network; earlier slow loading observations remain unresolved.
- Synthetic page/process datasets are not production traces. The SQL dataset is generated, not real organizational data.
- For very fast operations, microsecond-level samples are noisy due to JIT, GC and scheduling. Repeated cases and p95 are more useful than isolated values.
- SQL trials execute baseline first and indexed variant second; cache order may bias results. Compare query plans as a structural explanation, not only the timing ratio.
- No cross-machine latency, user-scale throughput, real-time concurrency, GPU, accuracy, security efficacy or energy claims are made.
- Browser “load milliseconds” cannot be compared with isolated CPU algorithm microbenchmarks.

## Run the Windows website-compatibility matrix

See [../docs/TESTING.md](../docs/TESTING.md). It has steps for Page Performance, browser controls, network inspector, SQL, OS, downloads and permission failures.

A green Linux smoke run is **not proof** all Windows websites or login/media flows function. Release binaries are unsigned.
