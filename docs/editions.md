# Build the Dev, Beta and Prod editions

LaunchCode can be built as three **editions** (called _channels_ in the code). They are built from the same code; only
the name, icon and app ID differ, so Windows treats them as three separate apps and you can install them side by side.

| Channel | App name        | Icon       | App ID                       | Use it for                            |
| ------- | --------------- | ---------- | ---------------------------- | ------------------------------------- |
| `dev`   | LaunchCode Dev  | amber leaf | `ai.launchcode.desktop.dev`  | Your own testing; built on every push |
| `beta`  | LaunchCode Beta | teal leaf  | `ai.launchcode.desktop.beta` | Test builds you give to a few people  |
| `prod`  | LaunchCode      | green leaf | `ai.launchcode.desktop`      | The real release for users            |

Each build produces one installer, `launchcode-desktop-win-x64.exe`, for one edition.

## Version numbers

Every build also has a version number (shown in **Settings → About** and in Windows **Installed apps**).

- **Test builds:** leave the version empty. The app keeps the version written in `packages/desktop/package.json`.
- **Builds you hand out:** give a version such as `1.0.0`. Use `MAJOR.MINOR.PATCH` and raise it for every release:
  `1.0.1` for fixes, `1.1.0` for new features, `2.0.0` for big changes. For beta builds you can add a suffix:
  `1.1.0-beta.1`, `1.1.0-beta.2`, then `1.1.0` for prod.

Always give a new build a higher number than the one people have installed, so it is clear which build is newer.

## Option A: build on GitHub (recommended)

The workflow **Build Windows desktop app** (`.github/workflows/build-windows.yml`) builds an edition on a Windows
machine in GitHub, in about 7–10 minutes. You don't need anything installed.

### Start a build in the browser

1. Open the repository on GitHub → **Actions** tab.
2. In the list on the left, click **Build Windows desktop app**.
3. On the right, click **Run workflow**. A form opens:

   | Field                 | What to choose                                       |
   | --------------------- | ---------------------------------------------------- |
   | **Use workflow from** | The branch to build (normally the default branch)    |
   | **Release channel**   | `dev`, `beta` or `prod`                              |
   | **Version number**    | Empty for a test build, or a version such as `1.0.0` |

4. Click the green **Run workflow** button. The new run shows in the list after a few seconds (refresh the page if
   it doesn't).
5. Wait for the green tick. A red cross means the build failed: click the run, then the failed step, to see why.
6. Click the run and scroll to **Artifacts**. Download:

   | Artifact name                              | Built with                    |
   | ------------------------------------------ | ----------------------------- |
   | `launchcode-windows-x64-dev`               | channel `dev`, no version     |
   | `launchcode-windows-x64-beta-1.1.0-beta.1` | channel `beta`, version given |
   | `launchcode-windows-x64-prod-1.0.0`        | channel `prod`, version given |

   It is a zip file. Inside, `launchcode-desktop-win-x64.exe` is the installer; the rest is the unpacked app, which you
   can run without installing.

Artifacts are kept for 90 days. Keep a copy of every installer you hand out.

### Start a build from the command line

With the [GitHub CLI](https://cli.github.com) (`winget install GitHub.cli`, then `gh auth login`), from the repository
folder:

```powershell
# Start builds
gh workflow run build-windows.yml -f channel=dev
gh workflow run build-windows.yml -f channel=beta -f version=1.1.0-beta.1
gh workflow run build-windows.yml -f channel=prod -f version=1.0.0

# Build another branch than the default one
gh workflow run build-windows.yml --ref my-branch -f channel=beta

# Follow the build and download the result when done
gh run list --workflow build-windows.yml --limit 5
gh run watch <run id>
gh run download <run id>
```

### Automatic dev builds

Every push that changes `packages/`, `bun.lock` or `package.json` starts a `dev` build without a version by itself.
`beta` and `prod` builds only run when you start them.

If you push again while a build of the same branch is running, the running one is cancelled and the newest commit is
built.

## Option B: build on your own Windows PC

Set up the PC once as described in [Build and test](build-and-test.md#1-set-up-a-windows-pc-once). Then, from the
repository root in PowerShell, set the edition and version, and run the build:

```powershell
# Choose the edition and, if you want, the version
$env:OPENCODE_CHANNEL = "prod"         # dev, beta or prod
$env:OPENCODE_VERSION = "1.0.0"        # or: Remove-Item Env:OPENCODE_VERSION  (test build)

# 1. Bundled server
$env:OPENCODE_TARGET = "windows-x64-baseline"
bun run --cwd packages/cli build

# 2. Desktop app
$env:OPENCODE_TARGET = "windows-x64"
bun run --cwd packages/desktop build

# 3. Installer
bun run --cwd packages/desktop pack
Move-Item packages/desktop/dist/desktop/app "$env:TEMP/launchcode-app" -Force
$env:OPENCODE_DESKTOP_APP = "$env:TEMP/launchcode-app"
bun run --cwd packages/desktop pack
Remove-Item Env:OPENCODE_DESKTOP_APP
```

The installer is `packages/desktop/dist/desktop/launchcode-desktop-win-x64.exe`. Rename or copy it before building
another edition, because the next build overwrites it.

`$env:` settings last until you close the PowerShell window. When you switch editions, run all three steps again: the
edition is built into the server (step 1), the icons (step 2) and the installer (step 3).

## A typical release

1. Build `beta` with a beta version (`1.1.0-beta.1`) and give it to testers.
2. Fix what they find; build again with `1.1.0-beta.2`, and so on.
3. When it is good, build `prod` with the final version (`1.1.0`) from the same commit and hand that out.
4. Optional: mark the commit so you can find it later. In the repository folder:
   ```powershell
   git tag v1.1.0
   git push origin v1.1.0
   ```

## Installing several editions on one PC

- Each edition installs into its own folder, named after its app ID (`%LOCALAPPDATA%\Programs\ai.launchcode.desktop`,
  `…\ai.launchcode.desktop.beta`, `…\ai.launchcode.desktop.dev`), with its own Start menu entry, taskbar icon and
  window settings.
- Installing a newer build of the same edition replaces the old one; your chats and settings stay.
- All installed editions share your **config file**, your **saved Azure connection** and your **chats**
  (they are kept per user, not per edition; see
  [Where the app keeps its data](build-and-test.md#where-the-app-keeps-its-data)). The app run from source
  with `bun run dev` keeps its chats separately.
- Uninstall an edition from **Settings → Apps → Installed apps**.

## Notes

- **Unsigned installers.** Windows shows "Windows protected your PC" when the installer runs: **More info → Run anyway**.
  To remove the warning you need a code-signing certificate (see
  [Build and test](build-and-test.md#code-signing-later)). Sign at least the `prod` builds before you give them to
  many people.
- **No automatic updates.** Installed apps don't update themselves; send people the new installer. See
  [Name and branding](name-and-branding.md#auto-update) to set up updates later.
- **Changing what an edition looks like.** Names and app IDs per edition are in
  `packages/desktop/electron-builder.config.ts` and `packages/desktop/src/main/identity.ts`
  ([Name and branding](name-and-branding.md)); icons are in `packages/desktop/icons/<channel>`
  ([Logo and icons](logo-and-icons.md)).
- **macOS** builds aren't set up yet; the workflow builds Windows only.

## Troubleshooting

| Problem                                        | What to do                                                                                                  |
| ---------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| No **Run workflow** button                     | The workflow file must be on the repository's default branch; check **Settings → General → Default branch** |
| Build fails at **Check version**               | The version isn't in the `1.0.0` / `1.1.0-beta.1` form                                                      |
| Run shows "cancelled"                          | A newer push to the same branch started a new build; use that one                                           |
| Downloaded zip has the wrong name/icon edition | Check the run's **Release channel**: its name is in the artifact name                                       |
| Installed app still shows the old icon         | Windows caches icons: unpin and re-pin, or sign out and back in                                             |
