# LaunchCode

LaunchCode is a fork of [OpenCode](https://github.com/anomalyco/opencode) (MIT licensed), focused first on the
Windows desktop app.

## What differs from upstream

- **Name**: the desktop app is called LaunchCode (product name, window titles, installer, UI text). App IDs are
  `ai.launchcode.desktop` / `.beta` / `.dev`, so LaunchCode installs and stores data separately from OpenCode.
- **Providers**: the desktop app offers Azure as its only model provider. Google (Gemini), Google Vertex,
  Amazon Bedrock and all other providers are hidden. This is controlled by `LAUNCHCODE_ALLOWED_PROVIDERS`
  (comma-separated provider IDs), which the desktop app sets to `azure` for its server
  (`packages/desktop/src/main/lifecycle/environment.ts`, enforced in `packages/core/src/config/plugin/policy.ts`).
- **Updates**: auto-update is off (no update feed), so the app never pulls upstream OpenCode builds. Set a feed in
  `updateFeed()` in `packages/desktop/electron-builder.config.ts` to turn it on.

## Not changed yet

- **Logo/icons**: still the OpenCode artwork in `packages/desktop/icons/{dev,beta,prod}` (Windows uses `icon.ico`).
- Internal package names (`@opencode/*`), the bundled CLI (`opencode-cli`), `OPENCODE_*` environment variables and
  the `opencode://` link scheme keep their upstream names so the fork can keep merging upstream changes.

## Build the Windows desktop app

On Windows with [Bun](https://bun.sh) installed:

```powershell
bun install
cd packages/desktop
bun run dev            # run in development
bun run build          # build the app
bun run pack           # package (NSIS installer lands in packages/desktop/dist)
```

Set `OPENCODE_CHANNEL=prod` for a release-named build ("LaunchCode"); the default channel is `dev` ("LaunchCode Dev").

## Pull upstream changes

```bash
git remote add upstream https://github.com/anomalyco/opencode.git
git fetch upstream dev
git merge upstream/dev
```
