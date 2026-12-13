<p align="center">
  <img src="packages/desktop/icons/prod/128x128.png" width="96" alt="LaunchCode">
</p>
<h1 align="center">LaunchCode</h1>
<p align="center">An AI coding agent desktop app for Windows (macOS next).</p>

LaunchCode is a fork of [OpenCode](https://github.com/anomalyco/opencode) (MIT licensed), trimmed down to the desktop app.

**Guides:** [build and test](docs/build-and-test.md) · [dev, beta and prod editions](docs/editions.md) · [change the logo and icons](docs/logo-and-icons.md) ·
[change the name and branding](docs/name-and-branding.md) · [Azure settings](docs/azure.md) — start at
[docs/README.md](docs/README.md).

## What differs from OpenCode

- **Desktop only.** The website, cloud services, SDK, VS Code extension, Rust ports, Nix packaging and the upstream
  CI/release pipelines are removed. What remains is the desktop app and the packages it is built from, including the
  local server (`packages/cli`) it bundles.
- **Name and icon.** The app is called LaunchCode (product name, window titles, installer, UI text) with a placeholder
  leaf icon. App IDs are `ai.launchcode.desktop` / `.beta` / `.dev`, so LaunchCode installs and stores data separately
  from OpenCode.
- **Azure only.** The desktop app offers Azure as its only model provider; Google (Gemini), Google Vertex, Amazon
  Bedrock and the rest are hidden. The desktop app sets `LAUNCHCODE_ALLOWED_PROVIDERS=azure` (comma-separated provider
  IDs) for its server (`packages/desktop/src/main/lifecycle/environment.ts`); the filter is in
  `packages/core/src/config/plugin/policy.ts`.
- **No auto-update** yet, so the app never installs upstream OpenCode builds. Set a feed in `updateFeed()` in
  `packages/desktop/electron-builder.config.ts` to turn it on.

Internal package names (`@opencode/*`), the bundled `opencode-cli`, `OPENCODE_*` environment variables and the
`opencode://` link scheme keep their upstream names so OpenCode changes can still be merged.

## Repository layout

| Path                                                                                                              | What it is                                          |
| ----------------------------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| `packages/desktop`                                                                                                | Electron app: main process, installer config, icons |
| `packages/app`                                                                                                    | The app's UI (SolidJS)                              |
| `packages/ui`, `packages/session-ui`, `packages/gui-plugins`, `packages/theme`                                    | Shared UI components and built-in panels            |
| `packages/cli`                                                                                                    | The local server the desktop app bundles and starts |
| `packages/core`, `packages/server`, `packages/ai`, `packages/protocol`, `packages/client`, `packages/schema`, ... | Agent, providers and API                            |

## Develop on Windows

Install [Bun](https://bun.sh) 1.4.4 and Git, then:

```powershell
bun install
bun run dev        # starts the desktop app, running the server from source
```

## Build the Windows installer

```powershell
bun install
$env:OPENCODE_TARGET = "windows-x64-baseline"; bun run --cwd packages/cli build
$env:OPENCODE_TARGET = "windows-x64"
cd packages/desktop
bun run build      # builds the app and bundles packages/cli/dist
bun run pack       # unpacked app in dist/desktop/app
Move-Item ../../dist/desktop/app $env:TEMP/launchcode-app
$env:OPENCODE_DESKTOP_APP = "$env:TEMP/launchcode-app"
bun run pack       # NSIS installer: dist/desktop/launchcode-desktop-win-x64.exe
```

Set `OPENCODE_CHANNEL=prod` for the "LaunchCode" build; the default `dev` channel builds "LaunchCode Dev".

The **Build Windows desktop app** GitHub Actions workflow (`.github/workflows/build-windows.yml`) runs these steps on
every push and uploads the installer as a workflow artifact. Run it by hand from the Actions tab to pick a channel.
The installer is unsigned, so Windows SmartScreen will warn when it is run.

## Change the icon

Regenerate every icon size from one image with `bun run icons <image> [prod|beta|dev]` in `packages/desktop`. Icons
live in `packages/desktop/icons/{prod,beta,dev}`; the in-app logo is in `packages/ui/src/components/logo.tsx` and
`packages/ui/src/typography/wordmark/wordmark.tsx`. Step by step: [docs/logo-and-icons.md](docs/logo-and-icons.md).

## Pull upstream changes

```bash
git remote add upstream https://github.com/anomalyco/opencode.git
git fetch upstream dev
git merge upstream/dev   # deleted folders come back as conflicts: keep them deleted with `git rm`
```

## License

MIT, see [LICENSE](LICENSE). LaunchCode is based on OpenCode by its authors.
