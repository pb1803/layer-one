# Changelog

## 1.0.0-alpha.3 — Performance and UX

- New Page Performance panel with browser-native timing diagnostics for real websites.
- Nonblocking navigation so the browser UI returns control before site load completion.
- Reduced repeated SQL.js reads, redundant session writes, and large per-frame IPC state payloads.
- Network X-Ray displays clear resource names and domains and identifies CORS OPTIONS preflights as HTTP behavior (not the separate Preflight project).
- Network inspector filtering by type and errors, sorting, and site-domain filtering.
- Network and workspace inspector panels can switch between compact and wide layouts.
- Toolbar speed indicator and shortcuts from command palette/new-tab engineering cards.
- Expanded unit tests and desktop smoke test assertions for the new performance panel.

**Testing note:** Optimizations are implemented and checked in CI; the exact 10–15 second Windows delay has not been replicated or quantified yet. Users should compare first load and reload using the new timing panel with the inspector closed.

## 1.0.0-alpha.2 — Browser UX

- Browser-inspired tab strip, start page, Radix menus/dialogs, skeleton UI and keyboard commands.
- Local-first preferences, advanced browsing interactions, bookmarks and downloads.
- Windows installer and portable application.
