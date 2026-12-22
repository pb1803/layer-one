# Releasing Layer One

Layer One is a **desktop Electron/Chromium application**. The Windows NSIS installer and portable EXE are its actual distributable products; a website can only showcase the project, not run its native browser engine.

## Local development & package

Requirements: Node.js 22+, Git and Windows x64 for distributable builds.

```powershell
git clone https://github.com/pb1803/layer-one.git
cd layer-one
npm install
npm run check
npm run dist:win
```

The `release/` directory contains `Layer-One-VERSION-Setup-x64.exe`, `Layer-One-VERSION-Portable-x64.exe` and related metadata. They are unsigned testing builds.

## GitHub Actions release process

1. GitHub Actions [Verify Layer One](https://github.com/pb1803/layer-one/actions/workflows/ci.yml) runs Node tests, TypeScript/Vite and native Electron/Xvfb smoke checks.
2. [Windows Installer](https://github.com/pb1803/layer-one/actions/workflows/windows-release.yml) runs the Windows tests and build, validates both EXEs and writes `SHA256SUMS.txt`.
3. Main-branch pushes normally upload a **30-day CI artifact**. Version releases occur only on a `release:` commit (or `v*` tag).
4. A `release:` commit with a new `package.json` version triggers **GitHub Release** creation with the two EXEs, checksums and [release notes](RELEASE_NOTES.md). The GitHub CLI automatically creates the version tag at the verified build commit; it must not be moved afterward. Existing tags cause the job to fail rather than silently replace the published assets.
5. Recruiters should use [the Releases page](https://github.com/pb1803/layer-one/releases), not an expiring Actions artifact.

## Release checklist

- [ ] `npm run check` passes
- [ ] Native Linux Electron smoke test passes
- [ ] Windows packaging outputs NSIS and portable executables
- [ ] `SHA256SUMS.txt` contains expected filenames and values
- [ ] GitHub Release shows assets and a release description
- [ ] README screenshots and docs match this version
- [ ] Manual Windows tests performed where possible; unresolved issues disclosed

## Windows manual acceptance

See [TESTING.md](TESTING.md). Key concerns: navigation speed versus Chrome, app startup, responsive tabs and panel sizes, persisted bookmarks, downloads, network debugger cleanup, SQLite worker timeouts, high-DPI scaling, privacy controls and safe handling of unsupported URLs.

## Security and signing

There is **no signing certificate**. Windows may flag unsigned installers; users must verify the official repository/release before installing and should not bypass unexpected security protections. This app is not yet a security-audited substitute for Chrome/Brave.
