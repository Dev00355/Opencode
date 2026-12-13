# Change the name and branding

The app is called **LaunchCode** (`prod`), **LaunchCode Beta** (`beta`) and **LaunchCode Dev** (`dev` and runs from
source). This guide lists every place the name lives, so you can rename it or change details such as the publisher
or installer file name. For the logo and icons see [Change the logo and icons](logo-and-icons.md).

## The app name (window, taskbar, Start menu, Installed apps)

| What                                                | File                                                                                               |
| --------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| Name of each installed edition (`productName`)      | `packages/desktop/electron-builder.config.ts`, the `dev`, `beta` and `prod` blocks near the end    |
| Name shown at runtime (menus, notifications, About) | `packages/desktop/src/main/identity.ts`, `appNames`                                                |
| Window title                                        | `packages/desktop/src/main/windows/appearance.ts` and `windows/early.ts` (`title: "LaunchCode"`)   |
| Name in the "open link" protocol handler            | `electron-builder.config.ts`, `protocols.name` (in the shared config and the `beta`/`prod` blocks) |

Change all of them together and keep `productName` and `appNames` identical, or Windows can show two names.

## The name inside the app's text

Screens and messages say "LaunchCode" through translation files:

| Files                                                                                     | What they hold                                               |
| ----------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| `packages/app/src/runtime/i18n/en.ts`                                                     | English text of the app (the source; others fall back to it) |
| `packages/app/src/runtime/i18n/<lang>.ts`                                                 | Other languages                                              |
| `packages/ui/src/i18n/*.ts`                                                               | Shared component text                                        |
| `packages/gui-plugins/src/*/i18n/*.ts`                                                    | Text of built-in panels (terminal, files, review, ...)       |
| `packages/ui/src/components/logo.tsx`, `packages/ui/src/typography/wordmark/wordmark.tsx` | The name drawn next to the logo                              |

To rename everywhere at once, from the repository root in a Git Bash shell (or WSL/macOS/Linux):

```bash
git grep -lw "LaunchCode" -- packages | xargs sed -i 's/\bLaunchCode\b/NewName/g'
```

Then review the change with `git diff` before committing: it also renames the edition names above. Rename the
lowercase forms (`launchcode`, used in IDs and file names) separately, by hand, using the sections below.

Text you change only in `en.ts` still shows the old wording in other languages until you change those files too; a
key you delete from another language falls back to English.

## App ID and where settings are stored

| What                  | Value now                                                                          | File                                                                                                   |
| --------------------- | ---------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| App ID per edition    | `ai.launchcode.desktop`, `ai.launchcode.desktop.beta`, `ai.launchcode.desktop.dev` | `electron-builder.config.ts` (`APP_IDS`), `src/main/identity.ts` (`appIDs`), `script/copy-metainfo.ts` |
| Folder of the dev run | `%APPDATA%\ai.launchcode.desktop.dev`                                              | `script/dev.ts`, `script/dev-electron.ts`                                                              |

All paths above are under `packages/desktop`. The app ID decides the Windows taskbar grouping, notifications and the
`%APPDATA%\<app id>` folder. **Changing it later makes Windows treat the app as a new one**: users lose window
state and local app settings, and the old version is not uninstalled automatically. Pick the final ID before you
hand out installers, and keep it.

The desktop tests check some of these values (`src/main/identity.test.ts`, `electron-builder.config.test.ts`,
`script/windows-installer.test.ts`); update them along with the code and run `bun test` in `packages/desktop`.

## Installer file name, publisher and website

| What                                                 | Where                                                                                            |
| ---------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| Installer file name `launchcode-desktop-win-x64.exe` | `electron-builder.config.ts` `artifactName`, and `script/pack.ts` (copies the file by that name) |
| Publisher shown in **Installed apps**, copyright     | `packages/desktop/package.json` `author.name`                                                    |
| Website and contact                                  | `packages/desktop/package.json` `homepage`, `author.email`                                       |
| Name of the GitHub build artifact                    | `.github/workflows/build-windows.yml`, `name: launchcode-windows-x64-…`                          |
| Linux package names                                  | `electron-builder.config.ts` `packageName` (`launchcode`, `launchcode-beta`, `launchcode-dev`)   |

## Colors and theme

The app's colors come from themes in `packages/ui/src/theme/themes/*.json`. The default theme is `oc-2`
(`DEFAULT_THEME_ID` in `packages/ui/src/theme/machine.ts`), bundled into the app from
`packages/ui/src/theme/themes/oc-2.json`. The other themes are loaded on demand when a user picks one.

The simplest way to give LaunchCode its own colors is to edit the default theme in place:

1. Open `packages/ui/src/theme/themes/oc-2.json`. Change `"name": "OpenCode"` to `"LaunchCode"` (the name in the theme
   picker), keep `"id": "oc-2"`.
2. Change the colors in `light.palette` and `dark.palette`: a handful of base colors the rest of the theme is derived
   from — `neutral` (background), `ink` (text), `primary` (brand accent), `interactive` (links, focus, buttons),
   `success`, `warning`, `error`, `info`, `diffAdd`, `diffDelete`. `overrides` and `v2Overrides` fine-tune single
   tokens; leave them unless something specific looks wrong. The schema is
   `packages/ui/src/theme/desktop-theme.schema.json`.
3. Run `bun run dev` and check light and dark mode in **Settings → General → Appearance**.

Users who already picked a theme keep their choice; the default applies to new installs.

## Auto-update

Auto-update is off: there is no update server, so `updateFeed()` in `electron-builder.config.ts` returns `null` and
no `app-update.yml` is written. To turn it on later, host the installers and `latest.yml` somewhere (for example
GitHub Releases of your repository) and return that feed from `updateFeed()`. Code signing is strongly recommended
before you do (see [Build and test](build-and-test.md#code-signing-later)).

## Names that stay `opencode`

These still say `opencode` on purpose. Users don't see them as the app's name, and renaming them touches hundreds of
files and makes pulling fixes from the upstream OpenCode project much harder:

| Name                                                      | What it is                                                |
| --------------------------------------------------------- | --------------------------------------------------------- |
| `@opencode/*` package names                               | Internal workspace package names                          |
| `opencode-cli.exe`                                        | The bundled local server inside the app folder            |
| `opencode.json` / `opencode.jsonc`, `.opencode/`          | Config file and folder names ([Azure settings](azure.md)) |
| `%USERPROFILE%\.config\opencode`, `.local\share\opencode` | Where config, chats and sign-ins are stored               |
| `opencode://` links                                       | The deep-link scheme (`schemes: ["opencode"]`)            |
| `OPENCODE_*` environment variables                        | Build and runtime switches                                |

## After renaming

1. `bun run check` from the repository root, and `bun test` in `packages/desktop`.
2. `bun run dev` and look at the title bar, new-session screen and **Settings → About**.
3. Build an installer with `OPENCODE_CHANNEL=prod` and check the Start menu entry, taskbar, and
   **Settings → Apps → Installed apps** ([Build and test](build-and-test.md)).
