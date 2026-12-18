# Layer One

**A real Chromium-based desktop browser built for engineers.**

Layer One combines familiar tabbed browsing with an upcoming Engineer Mode that will teach computer networks, operating systems and databases using observable experiments.

## Status

- **Phase 1:** Electron + React + TypeScript + Vite architecture, restricted IPC bridge, frontend design system, tests and CI.
- **Phase 2:** Chromium WebContentsView tabs, navigation, history traversal, reload/stop, address parsing, Google search fallback, keyboard shortcuts, new-tab home, DevTools and tab switching.
- **Phase 3–10:** bookmarks/history persistence, downloads, network X-Ray, network experiments, OS Explorer, SQL Lab, engineering workspace, security hardening and release packaging.

This is a desktop program, **not a Vercel website**. The interface runs locally; websites are rendered by Chromium.

## Run locally

Requires Node.js 22+ and a Windows/macOS/Linux desktop.

```bash
git clone https://github.com/pb1803/layer-one.git
cd layer-one
npm install
npm run dev
```

For the compiled UI run `npm run build` then `npm start`.

## Shortcuts

| Shortcut | Action |
|---|---|
| Ctrl/Cmd + L | Focus address bar |
| Ctrl/Cmd + T | New tab |
| Ctrl/Cmd + W | Close selected tab |
| Ctrl/Cmd + R | Reload |

## Architecture

- `src/main/browser.cjs` owns Electron windows and Chromium views.
- `src/main/address.cjs` is a handwritten lexer/parser that classifies addresses and searches.
- `src/main/preload.cjs` exposes a narrow, command-whitelisted IPC bridge.
- `src/renderer/` contains the React browser interface and light theme.
- External web pages have no access to Node APIs or the browser's IPC bridge.

## Engineering decisions

We use Chromium to render real websites: reimplementing CSS layout, HTML parsing, TLS or JavaScript execution would be a separate browser-engine research project. We implement *our own* appropriate systems components where educational value is high, including the address scanner/parser in the first release and HTTP/DNS/SQL/OS experiments in later phases.

**Limitations of this early version:** browser data is not yet fully persisted across restarts, download management is not implemented, and this is not yet security-audited for everyday personal browsing. Engineer Mode is intentionally disabled until it can display real measurements. The alpha is for development and controlled testing.

## Tests

```bash
npm test
npm run build
```

## Roadmap

- [x] Phase 1 — Project foundation
- [x] Phase 2 — Browser core (implementation; desktop smoke test required)
- [ ] Phase 3 — Persistent browser features
- [ ] Phase 4 — Network X-Ray
- [ ] Phase 5 — Network experiments
- [ ] Phase 6 — OS Explorer
- [ ] Phase 7 — SQL Laboratory
- [ ] Phase 8 — Engineering workspace
- [ ] Phase 9 — Security, testing and optimization
- [ ] Phase 10 — Packaging and releases
