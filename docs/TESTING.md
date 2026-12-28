# Release readiness and manual QA

The GitHub Actions suite runs Node unit tests, a strict TypeScript/Vite build, a real Electron/Xvfb smoke run (local HTTP site, request drawer, CDP experiment, OS/SQL labs, reports), and a Windows NSIS/portable build with SHA-256 checksums. CI does **not** prove every Windows website works or that performance matches Chrome.

## Commands

```bash
npm install
npm run native:build
npm run check
# Linux with Xvfb:
xvfb-run -a npm run smoke:desktop
# Windows x64:
npm run dist:win
```

## New low-level subsystem manual QA

| Feature | Action | Expected |
|---|---|---|
| C++ HTTP/1.1 | Network Lab → Run native self-test | `/length` 200/9 bytes; `/chunked` 200/9 bytes; `/status` 204; measured timing |
| Dependency graph | Network X-Ray → reload website → expand graph | Initiator relationships, slow-resource ranking or honest empty state |
| Resource-aware tabs | Open 2 static tabs, opt in, leave one inactive 2 minutes | Eligible tab can suspend; selecting reloads URL |
| Tab safety | Edit a form or play audio in background | Manager should skip such tabs; do not rely on full unsaved-state protection |
| SQL AST | Execute JOIN/WHERE BETWEEN/GROUP BY query | AST explanation and SQLite plan |
| SQL rejection | Try UNION, DELETE, unknown table | Rejected safely |

See [LOW_LEVEL_ENGINEERING.md](LOW_LEVEL_ENGINEERING.md).

## Manual Windows acceptance matrix

| Test | How | Expected |
|---|---|---|
| Launch | Open portable EXE | UI appears without crash |
| Tabs | Open Google, Wikipedia, GitHub | New/switch/close/reopen tabs works |
| Navigation | Back, Forward, Reload, Ctrl+L/T/K/F | Browser remains responsive |
| Persistence | Bookmark then restart | Saved bookmark survives |
| Network X-Ray | IMDb, open X-Ray, reload, click Fetch/XHR request | Immediate Overview/Headers/Timing drawer |
| HTTP errors | Visit `https://httpbin.org/status/404` with X-Ray open | 404 visible, no app crash |
| Redirects | Visit `https://httpbin.org/redirect/1` | Redirected page loads |
| Performance | Compare Google in Chrome/Layer One, cold and warm, X-Ray closed | Report TTFB/FCP/DOMContentLoaded/load event; no indefinite timer |
| Network experiment | MDN HTTP docs, cache A/B | Two-pass result; CDP cache settings reset |
| OS processes | Open 3 tabs | Actual process sample values update |
| OS scheduler | RR quantum 2 | Gantt chart and waiting/turnaround values |
| Page replacement | FIFO, LRU, Optimal | Frame transitions and fault counts |
| SQL | SELECT and JOIN | Results, query plans; no access to browser profile |
| SQL safety | `DROP TABLE employees` | Rejected |
| Workspace | Save, reopen, export Markdown | Local report survives |
| Shield | Enable for one domain then reload | Optional limited tracker filter, reversible setting |
| Hide rail | Toggle engineering sidebar | Site gains width; controls don't overlap |
| Package | NSIS install/uninstall | Functional install, profile not unintentionally deleted |

**Known issue:** In previous Windows trials, some busy websites loaded much slower than Chrome. The current source reduces UI overhead and reports timing milestones, but no claim of Chrome-equivalent speed is justified until it is measured.

## Report a bug

Open a [GitHub issue](https://github.com/pb1803/layer-one/issues/new/choose) with app version, Windows version/RAM, public URL (without sensitive parameters), exact reproduction steps, expected/actual behavior, first-load/reload time and a redacted screenshot. Don't publish credentials, cookies, authorization headers or private traces.

## Screenshot generation

CI saves actual Linux Electron screenshots in `docs/images/start-page.png` and `docs/images/request-inspector.png` using the local non-authenticated smoke site. These are **not** screenshots of a user account or a guarantee of Windows rendering parity.
