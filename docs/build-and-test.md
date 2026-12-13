# Build and test

## 1. Set up a Windows PC once

Install:

- **Git**: https://git-scm.com/download/win
- **Bun 1.4.4** (the version in the root `package.json` `packageManager` field). In PowerShell:
  ```powershell
  powershell -c "irm bun.sh/install.ps1 | iex"
  bun --version
  ```
- Optional, only for Azure sign-in with Microsoft Entra ID: the **Azure CLI** (`winget install Microsoft.AzureCLI`).

Then get the code and install dependencies:

```powershell
git clone https://github.com/Dev00355/Opencode.git LaunchCode
cd LaunchCode
bun install
```

Run `bun install` again whenever `bun.lock` or a `package.json` changes (after a `git pull`, for example).

> **ghostty-web.** The terminal panel uses the `ghostty-web` package, installed from
> `github:anomalyco/ghostty-web#e91e38a…` (see `packages/app/package.json` and `packages/gui-plugins/package.json`).
> If `bun install` fails to download it, check that you can open https://github.com/anomalyco/ghostty-web. To use your
> own fork, change both `package.json` entries to `github:<you>/ghostty-web#<commit>` and run `bun install`.

## 2. Run the app from source (fastest way to see a change)

From the repository root:

```powershell
bun run dev
```

This starts the Electron app as **LaunchCode Dev** with live reload: changes under `packages/app` and `packages/ui`
show up immediately, changes under `packages/desktop/src/main` restart the app. It runs the server from source, so
there is no need to build the CLI first.

Stop it with `Ctrl+C` in the terminal.

Notes:

- The dev app shows the `dev` channel icon (amber leaf).
- The app run from source keeps its chats in its own database (`opencode-local.db`), so it does not mix them with an
  installed LaunchCode. Your config file and saved Azure connection are shared (see
  [Where the app keeps its data](#where-the-app-keeps-its-data)).

## 3. Build the Windows installer on your PC

Run these from the repository root in PowerShell. The three steps take about 5–10 minutes together.

```powershell
# Which edition to build: dev ("LaunchCode Dev"), beta ("LaunchCode Beta") or prod ("LaunchCode")
$env:OPENCODE_CHANNEL = "prod"

# 1. Build the bundled server (opencode-cli.exe)
$env:OPENCODE_TARGET = "windows-x64-baseline"
bun run --cwd packages/cli build

# 2. Build the desktop app
$env:OPENCODE_TARGET = "windows-x64"
bun run --cwd packages/desktop build

# 3. Package it: first the unpacked app, then the installer from it
bun run --cwd packages/desktop pack
Move-Item packages/desktop/dist/desktop/app "$env:TEMP/launchcode-app" -Force
$env:OPENCODE_DESKTOP_APP = "$env:TEMP/launchcode-app"
bun run --cwd packages/desktop pack
Remove-Item Env:OPENCODE_DESKTOP_APP
```

Results in `packages/desktop/dist/desktop`:

| File                             | What it is                                                                       |
| -------------------------------- | -------------------------------------------------------------------------------- |
| `launchcode-desktop-win-x64.exe` | The installer. Double-click to install for this user.                            |
| `$env:TEMP/launchcode-app/`      | The unpacked app; run `LaunchCode.exe` in it directly to test without installing |

If step 2 says the CLI is missing, step 1 did not finish: `packages/cli/dist/cli-windows-x64-baseline` must exist.

What you only need to redo:

- Changed only screens, logo or text (`packages/app`, `packages/ui`) or desktop code: steps 2 and 3.
- Changed server code (`packages/core`, `packages/server`, `packages/cli`), including Azure or provider changes:
  all three steps.
- Changed icons: steps 2 and 3 (step 2 copies the channel's icons into the build).

## 4. Build the installer on GitHub instead

To build a `beta` or `prod` edition, or give a build a version number, see
[Dev, Beta and Prod editions](editions.md).

The workflow `.github/workflows/build-windows.yml` (**Build Windows**) builds the same installer on a Windows runner.

- It runs by itself on each push that changes `packages/**`, `bun.lock` or `package.json` (as the `dev` channel).
- To pick a channel: GitHub → **Actions** → **Build Windows** → **Run workflow** → choose the branch and the channel.

When it finishes (about 7 minutes), open the run and download the artifact `launchcode-windows-x64-<channel>`. It is
a zip with the installer `launchcode-desktop-win-x64.exe` and the unpacked app.

Checking a run from the command line:

```powershell
gh run list --workflow build-windows.yml
gh run view <run id> --log-failed
gh run download <run id>
```

## 5. Test the installed app

1. Run `launchcode-desktop-win-x64.exe`. The installer is not code-signed, so Windows SmartScreen shows
   "Windows protected your PC": choose **More info** → **Run anyway**.
2. It installs for the current user, without admin rights, into
   `%LOCALAPPDATA%\Programs\<app id>` (for example `ai.launchcode.desktop.dev`) and adds a Start menu shortcut.
3. Things worth checking after each build:
   - The icon in the Start menu, taskbar, window title bar and **Settings → Apps → Installed apps**.
   - The name in the title bar and in **Settings → About**.
   - **Settings → Providers**: only Azure is listed; connect it ([Azure settings](azure.md)).
   - Start a chat with an Azure model, open the terminal panel, open a project folder.
4. Uninstall from **Settings → Apps → Installed apps**, or run the `Uninstall` program in the install folder.

The app does not update itself (no update server is set up). Install a newer build over the old one to update.

## 6. Checks before you commit

From the repository root:

```powershell
bun run check          # lint + type check of every package (also runs before each git push)
bun run lint:changed   # extra lint rules for changed GUI files (packages/app, packages/ui, packages/desktop, ...)
```

Tests run from a package folder, never from the repository root:

```powershell
cd packages/desktop; bun test       # desktop main-process and build-script tests
cd packages/app;     bun run test:unit
cd packages/core;    bun test test/config/policy.test.ts test/plugin/provider-azure.test.ts
```

For one package while you work: `bun typecheck` in that package's folder.

## Where the app keeps its data

| What                                           | Where (Windows)                                                                                                                                   |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| App window state, local settings, logs         | `%APPDATA%\ai.launchcode.desktop` (prod), `…desktop.beta`, `…desktop.dev`; logs in its `logs` folder                                              |
| Your global config file                        | `%USERPROFILE%\.config\opencode\opencode.jsonc` (or `opencode.json`)                                                                              |
| Chats database, provider sign-ins, server logs | `%USERPROFILE%\.local\share\opencode` (`opencode.db` for installed builds of every channel, `opencode-local.db` for `bun run dev`; logs in `log`) |
| Caches (model catalog and others)              | `%USERPROFILE%\.cache\opencode`                                                                                                                   |

To start from scratch, quit the app and delete the folders for that channel. Deleting
`%USERPROFILE%\.local\share\opencode` also removes your chats and your saved Azure key.

## Troubleshooting

| Problem                                    | What to do                                                                                                                |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------- |
| `bun install` fails on `ghostty-web`       | See the ghostty-web note in step 1                                                                                        |
| Desktop build: "The CLI is not built"      | Run step 1 with `OPENCODE_TARGET=windows-x64-baseline` first                                                              |
| `git push` is refused by the pre-push hook | Fix what `bun run check` reports; it is the same check                                                                    |
| Old icon still shows after reinstalling    | Windows caches icons: unpin and re-pin, or run `ie4uinit.exe -show`, or sign out and in                                   |
| Installer blocked by SmartScreen           | Expected for unsigned builds: **More info → Run anyway**. Code signing removes it                                         |
| No models in the model picker              | Connect Azure; for deployments with custom names, add them to config ([Azure](azure.md#deployments-with-their-own-names)) |
| App fails to start                         | Look at the newest log in the channel's `logs` folder (see above)                                                         |

## Code signing (later)

Unsigned builds work but trigger SmartScreen. To sign, you need a code-signing certificate (for example Azure
Trusted Signing or an EV certificate) and to add the `win.signtoolOptions` / `azureSignOptions` settings in
`packages/desktop/electron-builder.config.ts` (see the electron-builder docs on Windows code signing), plus the
secrets in the GitHub workflow.
