# Desktop icons

Each channel folder (`prod` = LaunchCode, `beta`, `dev`) holds the app icon in every size the build uses.
`script/copy-icons.ts` copies the channel's folder to `resources/icons` at build time.

- Windows: `icon.ico` (16–256 px) for the app, installer and shortcuts.
- macOS: `icon.icns`, and for `prod` the Icon Composer package `icon.icon` (its `Assets/icon.png` is a square,
  unmasked 1024 px image; macOS applies the rounded mask). `dock.png` is the unpackaged dev Dock icon.
- Linux: the PNG sizes.
- Web app icons (favicon, home-screen icons) for the pairing UI: `ios/` and `android/`, read by
  `packages/app/vite.icons.ts`.

The current icon is a placeholder leaf; its artwork is in `source/`. To replace it, regenerate a channel's folder
from one image (SVG, or PNG at 1024×1024) with `bun run icons <image> [prod|beta|dev] [--square <image>]` in
`packages/desktop` (script: `script/icons.ts`). See `docs/logo-and-icons.md` at the repository root.
