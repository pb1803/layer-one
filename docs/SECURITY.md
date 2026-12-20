# Layer One security model

Layer One is an educational Chromium browser alpha, **not** a security-audited alternative to your everyday browser.

- External pages render only in sandboxed WebContentsView instances with Node integration disabled, context isolation enabled and web security preserved.
- The Electron preload script is loaded only into the local React browser chrome, exposing an enumerated, restricted IPC command surface.
- Remote page navigation and redirects allow only HTTP(S) without embedded credentials. Privileged schemes and popups never execute directly; HTTP(S) popup links can open in Layer One tabs.
- Site permissions are **denied by default**, including camera, microphone, location, clipboard permissions, HID/USB and serial access. Some websites will lose features as a result.
- The app's local interface uses a restrictive Content Security Policy; nonessential remote font assets may be blocked.
- Diagnostics never store request bodies, auth headers or cookies; network URLs have query parameters stripped when traced. Stored browsing history **does** contain page URLs and may contain query parameters—do not use this alpha for sensitive browsing.
- SQLite experiment history and workspace reports are stored on the local disk; saved report URL queries are redacted. Data in the app profile is **not encrypted**.
- The SQL Lab operates on a separate seeded in-memory database, not the application profile. Its custom lexer limits supported statements, but **does not provide a full SQL sandbox**. Do not paste untrusted hostile queries into the UI.
- A native code-signing certificate is not configured. Downloaded executables are **unsigned** and Windows SmartScreen may warn. Never bypass security protections for an installer from an unverified source.
- The Windows pipeline builds x64 NSIS and portable executables, uploads artifacts to GitHub Actions, and publishes tagged release files only when a `v*` tag is pushed.

## Still needing manual validation

Test real sites on Windows (logins, navigation and redirects, CSP behavior, downloads, high-DPI scaling), performance under many tabs, file dialogs, and OS-specific permission behavior. Native Electron smoke coverage runs in Linux CI.

## Alpha 2 UI security

The browser chrome uses Radix primitives to constrain focus in modal dialogs and ensure menus are keyboard accessible. The command palette only triggers a fixed list of supported IPC commands. User preferences are validated before persistence and cover only known setting keys, zoom bounds and supported search engines. Bookmark imports require a Layer One JSON export envelope, are capped in size, and revalidate each HTTP(S) URL. Saving a page capture asks for a native destination before creating the PNG.

## Alpha 4 user-facing site controls

Layer One has an **opt-in basic tracker rule set**, controlled per site and off by default. It compares outgoing third-party HTTP(S) subresource destinations against a small static set of known telemetry hosts and cancels matching requests using Electron's session webRequest API. A tab's displayed blocked counter includes only actual cancellations, reset on navigation. This is a deliberately limited educational feature and must not be described as complete Brave Shields, a complete ad blocker, or fingerprinting protection. Filtering can break website features; users can disable it for the affected site. The right-side Privacy panel reports the HTTPS URL scheme and permissions posture. HTTPS does not certify the legitimacy of the website.

The Network X-Ray drawer exposes **allowlisted** metadata headers only, without cookies, authorization values, secret API headers, request bodies, response bodies, or original URL query strings. This privacy-conscious subset is intentionally less detailed than a full DevTools recorder.
