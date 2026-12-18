# Layer One release process

## Local Windows build

Install Node.js 22+, clone the repository, run:

```powershell
npm install
npm run check
npm run dist:win
```

The `release/` directory contains unsigned x64 NSIS and portable Windows executables. Look for version `1.0.0-alpha.2` or newer, not the earlier alpha.1 testing build. No development server, Vercel deployment or database server is needed to use the packaged browser.

## GitHub Actions

The [Windows Installer workflow](https://github.com/pb1803/layer-one/actions/workflows/windows-release.yml) builds on main pushes and supports manual dispatch. Each successful build uploads an artifact `Layer-One-Windows-x64` containing the installer and portable exe. GitHub retains artifacts for 30 days; you may need to be logged in to GitHub to download.

When releasing a stable tested source revision, create a signed or lightweight `v1.0.0-alpha.1` Git tag pointing to the tested commit. The workflow's tag trigger will build from that exact commit and publish a GitHub Release with Windows binaries using the repository's `GITHUB_TOKEN`. Do not move tags after publishing.

## Manual Windows acceptance checklist

- [ ] Installer launches normally on a Windows 10/11 x64 desktop.
- [ ] Portable version launches without installation.
- [ ] Bookmarks, history and session restore across restarts.
- [ ] Several HTTPS sites load with correct navigation and resources.
- [ ] Network X-Ray captures actual requests on reload.
- [ ] Cache/throttling experiments finish and return to normal network settings.
- [ ] OS Explorer shows process telemetry and correct simulated Gantt charts.
- [ ] SQL Lab SELECT, EXPLAIN and index benchmark work.
- [ ] Workspace saves, restores and exports Markdown.
- [ ] Navigation to file:, javascript:, and data: from web pages is denied.
- [ ] Permission requests are denied by default.
- [ ] Windows uninstaller removes application binaries but does not unexpectedly delete user data.
- [ ] Multiple-tab memory behavior is acceptable; tab cap is enforced.

## Signing and safety

The current workflow does **not** have a code-signing certificate. Windows SmartScreen warnings may appear. Official public distribution should use a trusted code-signing certificate and a reproducible signed release process. End users should only install assets they can verify from the official project repository. This early build is intended for controlled testing.
