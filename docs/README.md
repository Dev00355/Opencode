# LaunchCode documentation

LaunchCode is a desktop app (Windows first, macOS later) built from the OpenCode source. These guides cover the
changes you are most likely to make and how to check them.

| Guide                                                | Read it when you want to                                                                |
| ---------------------------------------------------- | --------------------------------------------------------------------------------------- |
| [Build and test](build-and-test.md)                  | Set up a PC, run the app while developing, build the Windows installer, run checks      |
| [Dev, Beta and Prod editions](editions.md)           | Build a test, beta or release installer, with a version number, on GitHub or your PC    |
| [Change the logo and icons](logo-and-icons.md)       | Replace the leaf with your own logo in the app icon, installer, taskbar and app screens |
| [Change the name and branding](name-and-branding.md) | Rename the app, change its ID, publisher, installer file name or theme                  |
| [Azure settings](azure.md)                           | Connect Azure OpenAI / Azure AI Foundry, pick models, or allow another provider         |

## The usual loop

1. Make the change (the guides say which files).
2. Run the app from source to look at it: `bun run dev` from the repository root.
3. Run the checks: `bun run check` from the repository root.
4. Build an installer and try it on a Windows PC, either on your machine or with the **Build Windows** GitHub workflow.

## Where things are

| Path                                  | What it is                                                                             |
| ------------------------------------- | -------------------------------------------------------------------------------------- |
| `packages/desktop`                    | The Electron app: window, menus, installer config, icons, build scripts                |
| `packages/app`                        | The app's screens (SolidJS), rendered inside the Electron window                       |
| `packages/ui`                         | Shared components, the logo, themes, favicons                                          |
| `packages/cli`                        | The local server bundled into the app as `opencode-cli.exe`                            |
| `packages/core`                       | Sessions, tools, config, and providers (Azure lives in `src/plugin/provider/azure.ts`) |
| `packages/schema`                     | Config file schema                                                                     |
| `.github/workflows/build-windows.yml` | The GitHub workflow that builds the Windows installer                                  |

Some internal names still say `opencode` (package names such as `@opencode/app`, the `opencode.json` config file,
the `opencode://` link scheme, the `opencode-cli.exe` server). They are not shown as the app's name, and keeping them
makes it much easier to pull later fixes from the upstream project. See
[name and branding](name-and-branding.md#names-that-stay-opencode).
