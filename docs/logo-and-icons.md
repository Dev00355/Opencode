# Change the logo and icons

The logo shows up in two kinds of places, and they are changed separately:

1. **App icons**: image files used by Windows (taskbar, Start menu, installer, title bar), macOS, Linux and the
   app's favicons. One command regenerates all of them from a single image (part A).
2. **The logo inside the app**: drawn as SVG code in a few components (part B).

The current logo is a placeholder leaf, in three colors, one per channel:

| Channel | App name        | Leaf tile color | Used for                       |
| ------- | --------------- | --------------- | ------------------------------ |
| `prod`  | LaunchCode      | green           | The release build              |
| `beta`  | LaunchCode Beta | teal            | Test builds you give to others |
| `dev`   | LaunchCode Dev  | amber           | `bun run dev` and dev builds   |

## A. App icons

### 1. Prepare the artwork

Make one square image per channel, **SVG** (best) or **PNG at 1024×1024**:

- Draw the whole tile as it should appear on Windows: background shape **with its own rounded corners** (or a
  transparent margin), and the logo on it. Windows does not round icons for you.
- Corners outside the tile must be transparent.
- Keep the artwork simple and bold: it is shown as small as 16×16 px in the taskbar and title bar. Check it at that
  size before going further.
- For macOS only (optional, `prod` only): a second version as a **plain square with no rounded corners and no
  transparency**. macOS applies its own mask to this one (it goes into the Icon Composer package `icon.icon`).

The current artwork is in `packages/desktop/icons/source/` as an example:

| File                  | What it is                                   |
| --------------------- | -------------------------------------------- |
| `prod.svg`            | Green rounded tile with the leaf             |
| `beta.svg`, `dev.svg` | Same in teal and amber                       |
| `prod-square.svg`     | The prod tile with square corners, for macOS |

The easiest way to keep three channels: make your `prod` artwork, then copy it twice and change only the
background color for `beta` and `dev`, so you can tell installed editions apart.

Put your files in `packages/desktop/icons/source/` (replacing the leaf ones) so the next person can regenerate
the icons too.

### 2. Generate every icon size

From `packages/desktop`:

```powershell
cd packages/desktop
bun run icons icons/source/prod.svg prod --square icons/source/prod-square.svg
bun run icons icons/source/beta.svg beta
bun run icons icons/source/dev.svg dev
```

`bun run icons <image> [channel…] [--square <image>]` (script: `packages/desktop/script/icons.ts`) writes, for each
channel named (all three if none):

| File in `packages/desktop/icons/<channel>/` | Used by                                                          |
| ------------------------------------------- | ---------------------------------------------------------------- |
| `icon.ico` (16, 24, 32, 48, 64, 256 px)     | Windows: app, installer, shortcuts, taskbar                      |
| `icon.icns`                                 | macOS app (artwork inset to 824/1024, the macOS grid)            |
| `icon.icon/Assets/icon.png` (prod)          | macOS 26+ Icon Composer icon (the `--square` image)              |
| `dock.png`                                  | macOS Dock icon when running from source                         |
| `32x32.png` … `icon.png`, `Square*Logo.png` | Linux and Windows tiles                                          |
| `ios/`, `android/`                          | Home-screen icons of the web view (`packages/app/vite.icons.ts`) |

With `prod` it also rewrites the favicons in `packages/ui/src/assets/favicon/` (favicon `.ico`/`.png`/`.svg`,
Apple touch icon, web manifest icons), which show in the app's pairing pages and notifications.

### 3. Check the result

- Open a few files from `packages/desktop/icons/prod/` (`32x32.png`, `128x128@2x.png`, `icon.png`) and check that
  they look right, especially the small ones.
- Run `bun run dev` from the repository root: the window and taskbar use the `dev` icon.
- Build an installer ([Build and test](build-and-test.md#3-build-the-windows-installer-on-your-pc)) with
  `OPENCODE_CHANNEL=prod` to see the prod icon in the installer, Start menu and taskbar. Windows caches icons: if you
  still see the old one after reinstalling, unpin/re-pin it or sign out and back in.

How the icons get into the app: `packages/desktop/script/copy-icons.ts` copies `icons/<channel>` to
`packages/desktop/resources/icons` during `bun run dev` and `bun run build`, and
`packages/desktop/electron-builder.config.ts` points the Windows app and installer at `resources/icons/icon.ico`.

### 4. Commit

```powershell
git add packages/desktop/icons packages/ui/src/assets/favicon
git commit -m "feat(desktop): new app icon"
```

## B. The logo inside the app

These components draw the logo in SVG. They use theme colors (`var(--icon-strong-base)` and similar) so the logo
follows light and dark mode; keep using those rather than fixed colors where you can.

| Component  | File                                               | Where it shows                                         |
| ---------- | -------------------------------------------------- | ------------------------------------------------------ |
| `Logo`     | `packages/ui/src/components/logo.tsx`              | New-session screen, **Settings → About**, error screen |
| `Mark`     | `packages/ui/src/components/logo.tsx`              | Faded mark in an empty side panel                      |
| `Splash`   | `packages/ui/src/components/logo.tsx`              | Startup splash while the app loads                     |
| `Wordmark` | `packages/ui/src/typography/wordmark/wordmark.tsx` | Server connect screen                                  |

### Replace the leaf with your logo's shapes

In `logo.tsx`, the leaf is two SVG paths at the top of the file:

```tsx
const LEAF = "M6.1 18.2C5.3 12.2 8.3 6.9 18.1 5.8C18.5 13.1 14.3 18.1 7 18.4Z"
const MIDRIB = "M5.6 19.4C8.9 15 12.2 11 16.5 7.4"
```

Steps:

1. Export your logo mark (the symbol, without the name) as an SVG from your design tool. Use a single color, flatten
   it, and convert text and strokes to outlines.
2. Open the SVG in a text editor and copy its `viewBox` and the `d="…"` of each `<path>`.
3. In `logo.tsx`:
   - Replace `LEAF` with your path data (add more constants if your logo has more paths, and delete `MIDRIB` if you
     don't need it).
   - In `Mark` and `Splash`, set `viewBox` to your SVG's viewBox and render your paths with
     `fill="var(--icon-strong-base)"`. Remove the `MIDRIB` `<path>` elements if you removed it.
   - In `Logo`, set the inner `<svg viewBox="…">` to your viewBox. It is drawn in a 42×42 box at the left.
4. In `wordmark.tsx`, set the inner `<svg viewBox="…">` and the `<path d="…">` the same way.
5. Run `bun run dev` from the repository root and look at the new-session screen, **Settings → About**, and the
   splash screen at startup (in light and dark theme: **Settings → General → Appearance**).

If your logo has several colors, use theme variables for each part (`--icon-strong-base`, `--icon-base`,
`--icon-weak-base`, or your own CSS variable), or a fixed `fill="#…"` when it must stay the same in light and dark.

### Use a full logo image instead (logo with the name)

If you have a finished logo with the name, the simplest route is to draw it as one SVG:

1. Export it as SVG, with text converted to outlines.
2. Replace the body of `Logo` in `logo.tsx` with your SVG's content: keep `classList={{ [props.class ?? ""]: !!props.class }}`
   on the outer `<svg>` and change its `viewBox` to yours. Change `fill` values to `var(--icon-strong-base)` if the
   logo should follow the theme.
3. Do the same in `wordmark.tsx` if you want it on the connect screen.

The text "LaunchCode" next to the leaf is a `<text>` element (`Logo`: `font-size="30" textLength="182"`, Wordmark:
`font-size="104" textLength="570"`). To change only the name, edit that text and adjust `textLength` to fit.

### Checks

```powershell
cd packages/ui; bun typecheck
cd ../..; bun run lint:changed
```

## Quick reference

| I want to change…                         | Do this                                                                |
| ----------------------------------------- | ---------------------------------------------------------------------- |
| Icon in taskbar / Start menu / installer  | Part A, then build an installer                                        |
| Icon only for test builds                 | `bun run icons <image> dev` or `beta`                                  |
| Logo on the new-session and About screens | `Logo` in `packages/ui/src/components/logo.tsx`                        |
| Startup splash logo                       | `Splash` in the same file                                              |
| Favicon / notification icon               | `bun run icons <image> prod` (writes `packages/ui/src/assets/favicon`) |
| The app's name                            | [Name and branding](name-and-branding.md)                              |
