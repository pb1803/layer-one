# Layer One — First-Time User Guide

Layer One combines an ordinary Chromium browser with optional Computer Science learning tools. It does **not** replace Brave's full privacy engine. Use the Help / Tour button in the bottom-left sidebar or the browser menu to learn inside the app.

## A. Browsing normally

1. Open Layer One, press **Ctrl+L**, and enter `https://www.imdb.com` (or any normal website).
2. Use Back, Forward, Reload, New Tab (+) and the star to bookmark a page.
3. Use **Ctrl+K** to open the command palette. Try searching for "Network X-Ray", "SQL" or "History".
4. Click the sidebar icon in the toolbar to **hide or show engineering tools**. When hidden, websites occupy more width.
5. Click the **shield** beside the address bar for per-site connection and basic tracker settings.
6. The right-side panel can switch between compact and wide layouts. Close it using the panel-close icon.

### Keyboard shortcuts

| Keys | What happens |
|---|---|
| Ctrl+L | Focus address bar |
| Ctrl+T / Ctrl+W | New / close tab |
| Ctrl+Tab | Next tab |
| Ctrl+Shift+T | Reopen closed tab |
| Ctrl+R | Reload |
| Ctrl+K | Command palette |
| Ctrl+F | Find text within the page |
| Ctrl+D | Bookmark |
| Ctrl+H / Ctrl+J | History / Downloads |
| Ctrl+0 / Ctrl++ / Ctrl+- | Reset / increase / decrease zoom |

## B. Network X-Ray — your website's requests

**What is a request?** The webpage is not sent as one file. Chromium downloads HTML documents, images, fonts, CSS files, JavaScript, and API responses separately. Each request appears as a row when Network X-Ray is recording.

**Try it on IMDb:**

1. Open IMDb and select **Network X-Ray** (the heartbeat icon).
2. **Reload** IMDb once: the inspector only captures the tab while active and will not retroactively show prior requests.
3. Read the summary counters: **Requests** (number captured), **Transferred** (encoded bytes of completed requests) and **Errors** (request failures / HTTP 400–599 responses).
4. In **All** you'll see everything. Filter **Fetch/XHR** for API traffic, **Docs** for documents, **JS** for scripts, **CSS** for stylesheets, **Images** for pictures, **CORS** for preflight checks and **Errors** to find problems.
5. Type part of a hostname into **Search**, for example `api.graphql.imdb.com`. Select **Slowest first** to locate a slow request.
6. Click any request row. **A details drawer opens at once** with a Back button. It has:
   - **Overview**: What triggered this type of resource, URL domain, HTTP method/status, protocol, transferred bytes, cache and redirects.
   - **Headers**: A privacy-conscious subset of safe *response* headers such as Content-Type and Cache-Control. Secrets and request/response bodies aren't captured.
   - **Timing**: Total duration of **that request**. It is not the same as full page-load time.
7. Hit **Back to requests** or press Esc to return to the list.
8. Use the trash icon to clear captured requests; reload to collect a fresh set.

**Common entries:**

| Entry | Meaning |
|---|---|
| GET | Retrieve a document, file or API resource |
| POST | Send data to the server; many API calls use POST |
| OPTIONS / Preflight | Browser's automatic cross-origin permission check; unrelated to Layer One's CLI project named Preflight |
| 200 | Success |
| 204 | Success, no response body. Common in CORS responses |
| 301 / 302 | Redirect to another URL |
| 304 | Cached copy remains valid |
| 400 | Client request error |
| 401 | Authentication required |
| 403 | Forbidden |
| 404 | Resource not found |
| 429 | Server rate limit |
| 500 | Server error |
| 503 | Server currently unavailable |
| Pending | Has not finished or received response yet |
| Transferred | Observed encoded network bytes for recorded requests |
| Cache hit | A stored resource was reused |

**Important distinction:** Network X-Ray uses the active Chromium tab's DevTools Protocol. It does not scan terminals, other desktop apps or network interfaces. An entry named **Preflight** is a normal CORS type.

**Limitations:** When capture starts late, initial requests may be missing. Only a bounded recent set of requests is kept. Queries and authorization secrets are redacted. Use Chromium DevTools for full sensitive payload debugging when needed.

## C. Page Performance — why is a site slow?

Unlike Network X-Ray, Page Performance measures **navigation milestones** without attaching the network debugger.

1. Open a website; click the speed indicator or Page Performance icon in the rail.
2. Click **Reload and measure**.
3. Read these timestamps (relative to the navigation):
   - **TTFB / First response byte:** How long until the main document begins responding.
   - **First contentful paint:** First text or image becomes visible.
   - **DOM ready:** Browser finished parsing the HTML.
   - **Page load event:** Main document's load event fired.
   - **Total elapsed:** Layer One's observed navigation duration; this may differ from the webpage's own timing entry.
4. **DNS**, **TCP** and **TLS** measurements show connection setup only when Chromium provides them. "Not recorded" often means a reused connection, not an error.
5. Compare first visits and reloads separately, and **close Network X-Ray** while benchmarking for fairness.

For example, if **TTFB = 1.08 s**, **first paint = 3.52 s**, and **DOM ready = 15.51 s**, the server responds early and there is substantially more work afterward. That points toward assets, scripts or rendering, but does not by itself prove where the browser is slow.

### The request dependency graph

Expand **Request dependency analyzer** in Network X-Ray after reloading a site. Layer One builds a graph from CDP initiator metadata, ranks a likely slow chain and shows the slowest resources. Edges are observed or inferred; the chain is a **hypothesis**, not a proven critical rendering path.

## D. Network Lab — real controlled comparisons

**Cache comparison** reloads the active webpage twice: once bypassing its normal cache, then once with ordinary caching. Check transferred bytes, request count and load duration. Smaller transfer generally indicates more cache reuse; results are not guaranteed.

**Network profile comparison** reloads without throttling and then with simulated Fast 3G / Slow 3G network conditions. The profile is simulated by Chromium; your actual internet plan is unchanged afterward.

The numbers:
- **Requests:** Total captured resources during each pass.
- **Completed / failed:** Number of requests successfully loaded or failed.
- **Cache hits:** Count of cached/worker responses observed.
- **Mean request duration:** Average of available request durations; not the same as page load.
- **Load delta:** Second load minus first; negative means second was faster.
- **Transfer delta:** Second pass bytes minus first; negative means fewer bytes transferred.

**Warning:** Experiments intentionally reload the site twice. Finish editing unsaved forms first. Try a simple static website first, rather than an account page.

### Independent native C++ transport lab

Inside Network Lab, run **Native C++ HTTP self-test**. The browser starts an ephemeral local server and our compiled C++ socket engine measures fixed-length, chunked and 204 responses. It uses actual POSIX/Winsock TCP and reports TTFB and total time. It deliberately accepts only `http://127.0.0.1` fixture URLs; it does not navigate real sites or implement HTTPS.

## E. OS Explorer — live processes versus simulations

**Processes** is genuine telemetry collected from Electron/Chromium. It lists process IDs (PIDs), process types such as Browser / Tab / GPU, CPU usage and working-set memory. Working-set totals can double-count shared pages; the CPU metrics are interval samples.

**Real tab resource manager** is a separate capability: it can suspend eligible inactive Chromium views and reload their URLs on activation. It is **off by default** and may lose in-memory website state, so avoid enabling it while editing important work.

**Scheduling** is a *simulator we implemented*, not the real Windows scheduling algorithm.

1. Select **Scheduling**.
2. Enter rows formatted `arrival, burst, priority` (one process per row), for example:
   ```
   0, 6, 2
   1, 4, 1
   3, 2, 3
   ```
3. Choose FCFS (first arrival), SJF (shortest CPU burst), SRTF (preemptive shortest remaining), RR (time quantum), or Priority (smaller number first).
4. Select **Simulate scheduling**. The Gantt chart shows which process runs at each simulated time unit.
5. Compare **waiting time**, **turnaround time** and **CPU utilization**. Turnaround = completion − arrival; waiting = turnaround − burst.

**Memory** is another *simulator*.

1. Enter a page-reference sequence, for example `7,0,1,2,0,3,0,4,2,3,0,3,2`, and choose 3 frames.
2. Try **FIFO**, **LRU**, then **Optimal**.
3. A **HIT** means the requested page is already in a frame; a **FAULT** means the page must be loaded, sometimes evicting another.
4. **FIFO** evicts the oldest-loaded page; **LRU** evicts the least recently used; **Optimal** evicts based on knowledge of future references and is a theoretical benchmark.

The OS lab helps students explain scheduling and paging in interviews. It does not alter Windows memory management.

## F. SQL Laboratory — local database practice

SQL Lab is **not** querying IMDb, Netflix, your browser history or any external database. It uses an **isolated SQLite/WebAssembly database** seeded with:
- `employees(id,name,department_id,salary,joined)` — 12,000 example employees
- `departments(id,name)` — five example departments

Click **What database am I querying?** for table and column names. Choose an example query or write a read-only SELECT.

**Start here:**
```sql
SELECT id, name, salary
FROM employees
LIMIT 10;
```

**Join two tables:**
```sql
SELECT d.name, COUNT(*) AS employees
FROM employees e
JOIN departments d ON e.department_id = d.id
GROUP BY d.name;
```

**Original AST parser:** Before SQLite executes a supported SELECT, our recursive-descent parser constructs an abstract syntax tree and explains tables, joins, filters, grouping and sorting. The SQL lab then shows the actual SQLite query plan. Unsupported syntax is intentionally rejected.

**Query plan:** The SQLite optimizer reports `SCAN` if it needs to read table rows and `SEARCH ... USING INDEX` when it can use an index. The execution engine is SQLite; Layer One includes its own basic SQL lexer and read-only query gate.

**Index experiment:** Click **Run index benchmark**. The app compares two copies of the same seeded data, one without and one with an index on salary. It reports median execution time from several local SQLite runs and both query plans. Changes vary with CPU and cache state, so rerun before drawing conclusions.

You can save an observed benchmark into **Workspace** with an explanatory note. You cannot modify the browser's real SQLite profile through SQL Lab.

## G. Engineering Workspace — record your experiments

1. Run a **Network Lab**, **SQL** or **OS** experiment first.
2. Open Workspace and pick the source.
3. Give the report a title, type your observation (for example "Index reduced scan time on range query") and click **Save report**.
4. Click a saved report to view it, delete it, or **Export Markdown** through the native save dialog.

Reports are local snapshots, not a connected cloud notebook. The Markdown file can be viewed in VS Code or GitHub.

## H. Site controls — privacy, inspired by Brave

Click the **shield icon near the address bar**. You will see the current hostname, whether the page URL uses HTTPS, and the number of known tracker requests actually blocked in this tab.

You can enable **Basic tracker blocking** for that site and then reload. The browser cancels matching third-party requests to a small built-in set of known telemetry hosts and counts those cancellations.

This is **not Brave Shields**. It is not full advertising blocking, fingerprinting defense, cookie partitioning, anti-phishing protection or a commercial security audit. It is optional because blocking dependencies can break some websites. Switch it off if a site malfunctions. HTTPS encrypts the transport but is not proof a site is trustworthy.

## I. Beginner-friendly design tips

- **Help & Tour:** Bottom-left question-mark icon or the browser menu. Open any tool from the guide directly.
- **First-time checklist:** Appears at the top of each tool. Tick the steps as you practice, and open the glossary for definitions.
- **Request drawer:** Click a network row for immediately visible details; press Esc to return.
- **Sidebar toggle:** Hide engineering icons while you browse normally; bring them back when you need a lab.
- **Dark mode:** In Settings.
- **Compact / wide panels:** Use the expand icon in the right-panel header.
- **Bookmarks:** Star beside address bar; import/export bookmarks from the menu.
- **Ctrl+K:** Open commands without remembering toolbar locations.

## Testing note

Alpha builds are unsigned Windows prototypes. Test ordinary navigation, downloads, tabs, performance, side panels, and special website interactions before using them for sensitive browsing. The browser is not a feature-complete substitute for Brave or Chrome.
