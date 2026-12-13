// Regenerates every app icon of a channel from one square image (SVG or PNG, ideally 1024×1024).
//
//   bun run icons <image> [channel...]          channels: prod, beta, dev (default: all three)
//   bun run icons <image> prod --square <image> macOS Icon Composer art without rounded corners
//
// With `prod`, the app's favicons in packages/ui/src/assets/favicon are rewritten from the same image too.
// The image is used as it is for Windows, Linux and the web icons, so give it its own rounded corners
// or transparent margin. macOS icons get it inset to 824/1024 on a transparent canvas, the macOS grid.
import path from "node:path"
import { mkdir } from "node:fs/promises"
import sharp from "sharp"

const args = process.argv.slice(2)

const squareFlag = args.indexOf("--square")

const square = squareFlag === -1 ? undefined : args.splice(squareFlag, 2)[1]

const [source, ...requested] = args

if (!source) throw new Error("Usage: bun run icons <image.svg|image.png> [prod|beta|dev...] [--square <image>]")

const channels = requested.length ? requested : ["prod", "beta", "dev"]

const unknown = channels.filter((channel) => !["prod", "beta", "dev"].includes(channel))

if (unknown.length) throw new Error(`Unknown channel: ${unknown.join(", ")}`)

const full = await sharp(path.resolve(source), { density: 300 })
  .resize(1024, 1024, { fit: "contain", background: transparent() })
  .png()
  .toBuffer()

const inset = await sharp({ create: { width: 1024, height: 1024, channels: 4, background: transparent() } })
  .composite([{ input: await sharp(full).resize(824, 824).toBuffer(), left: 100, top: 100 }])
  .png()
  .toBuffer()

const composer = square
  ? await sharp(path.resolve(square), { density: 300 }).resize(1024, 1024).flatten().png().toBuffer()
  : undefined

const png = (input: Buffer, size: number) => sharp(input).resize(size, size).png().toBuffer()

const linux = {
  "32x32.png": 32,
  "64x64.png": 64,
  "128x128.png": 128,
  "128x128@2x.png": 256,
  "icon.png": 512,
  "StoreLogo.png": 50,
  ...Object.fromEntries(
    [30, 44, 71, 89, 107, 142, 150, 284, 310].map((size) => [`Square${size}x${size}Logo.png`, size]),
  ),
}

const ios = {
  "AppIcon-20x20@1x.png": 20,
  "AppIcon-20x20@2x.png": 40,
  "AppIcon-20x20@2x-1.png": 40,
  "AppIcon-20x20@3x.png": 60,
  "AppIcon-29x29@1x.png": 29,
  "AppIcon-29x29@2x.png": 58,
  "AppIcon-29x29@2x-1.png": 58,
  "AppIcon-29x29@3x.png": 87,
  "AppIcon-40x40@1x.png": 40,
  "AppIcon-40x40@2x.png": 80,
  "AppIcon-40x40@2x-1.png": 80,
  "AppIcon-40x40@3x.png": 120,
  "AppIcon-60x60@2x.png": 120,
  "AppIcon-60x60@3x.png": 180,
  "AppIcon-76x76@1x.png": 76,
  "AppIcon-76x76@2x.png": 152,
  "AppIcon-83.5x83.5@2x.png": 167,
  "AppIcon-512@2x.png": 1024,
}
// Android launcher and adaptive-foreground sizes per density; the foreground is 108dp with the icon in its middle 72dp.

const android = {
  mdpi: [48, 108],
  hdpi: [49, 162],
  xhdpi: [96, 216],
  xxhdpi: [144, 324],
  xxxhdpi: [192, 432],
}

for (const channel of channels) {
  const dir = path.join(import.meta.dir, "..", "icons", channel)

  const write = async (file: string, data: Buffer | Promise<Buffer>) => {
    await mkdir(path.dirname(path.join(dir, file)), { recursive: true })
    await Bun.write(path.join(dir, file), await data)
  }

  await Promise.all(Object.entries(linux).map(([file, size]) => write(file, png(full, size))))
  await Promise.all(Object.entries(ios).map(([file, size]) => write(path.join("ios", file), png(full, size))))
  await Promise.all(
    Object.entries(android).flatMap(([density, [launcher, layer]]) => [
      write(`android/mipmap-${density}/ic_launcher.png`, png(full, launcher)),
      write(`android/mipmap-${density}/ic_launcher_round.png`, png(full, launcher)),
      write(`android/mipmap-${density}/ic_launcher_foreground.png`, foreground(layer)),
    ]),
  )
  await write("icon.ico", ico(await Promise.all([16, 24, 32, 48, 64, 256].map((size) => png(full, size)))))
  await write("icon.icns", await icns())
  await write("dock.png", png(inset, 256))

  if (await Bun.file(path.join(dir, "icon.icon", "icon.json")).exists())
    await write("icon.icon/Assets/icon.png", composer ?? sharp(full).flatten().png().toBuffer())
  console.log(`Wrote icons/${channel}`)
}

if (channels.includes("prod")) {
  const dir = path.join(import.meta.dir, "..", "..", "ui", "src", "assets", "favicon")
  const favicon = ico(await Promise.all([16, 32, 48].map((size) => png(full, size))))

  const files = {
    "favicon.ico": favicon,
    "favicon-v3.ico": favicon,
    "favicon-96x96.png": await png(full, 96),
    "favicon-96x96-v3.png": await png(full, 96),
    "apple-touch-icon.png": await png(full, 180),
    "apple-touch-icon-v3.png": await png(full, 180),
    "web-app-manifest-192x192.png": await png(full, 192),
    "web-app-manifest-512x512.png": await png(full, 512),
  }

  await Promise.all(Object.entries(files).map(([file, data]) => Bun.write(path.join(dir, file), data)))

  if (source.toLowerCase().endsWith(".svg"))
    await Promise.all(
      ["favicon.svg", "favicon-v3.svg"].map((file) => Bun.write(path.join(dir, file), Bun.file(source))),
    )
  console.log("Wrote packages/ui/src/assets/favicon")
}

function transparent() {
  return { r: 0, g: 0, b: 0, alpha: 0 }
}

async function foreground(size: number) {
  const logo = await png(full, (size * 2) / 3)
  const offset = size / 6

  return sharp({ create: { width: size, height: size, channels: 4, background: transparent() } })
    .composite([{ input: logo, left: offset, top: offset }])
    .png()
    .toBuffer()
}

// ICO with PNG-encoded entries, which Windows Vista and later read at every size.
function ico(images: Buffer[]) {
  const header = Buffer.alloc(6 + images.length * 16)
  header.writeUInt16LE(1, 2)
  header.writeUInt16LE(images.length, 4)
  images.reduce((offset, image, index) => {
    const size = image.readUInt32BE(16)
    const entry = 6 + index * 16
    header.writeUInt8(size >= 256 ? 0 : size, entry)
    header.writeUInt8(size >= 256 ? 0 : size, entry + 1)
    header.writeUInt16LE(1, entry + 4)
    header.writeUInt16LE(32, entry + 6)
    header.writeUInt32LE(image.length, entry + 8)
    header.writeUInt32LE(offset, entry + 12)

    return offset + image.length
  }, header.length)

  return Buffer.concat([header, ...images])
}

// ICNS with PNG payloads, from the macOS-inset image.
async function icns() {
  const types = {
    icp4: 16,
    icp5: 32,
    icp6: 64,
    ic07: 128,
    ic08: 256,
    ic09: 512,
    ic10: 1024,
    ic11: 32,
    ic12: 64,
    ic13: 256,
    ic14: 512,
  }

  const chunks = await Promise.all(
    Object.entries(types).map(async ([type, size]) => {
      const data = await png(inset, size)
      const head = Buffer.alloc(8)
      head.write(type, 0, "ascii")
      head.writeUInt32BE(data.length + 8, 4)

      return Buffer.concat([head, data])
    }),
  )

  const head = Buffer.alloc(8)
  head.write("icns", 0, "ascii")
  head.writeUInt32BE(8 + chunks.reduce((total, chunk) => total + chunk.length, 0), 4)

  return Buffer.concat([head, ...chunks])
}
