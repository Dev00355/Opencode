import { expect, test } from "bun:test"
import { isCollidingDevShortcut, resolveIdentity } from "./identity"

test.each([
  {
    channel: "dev",
    packaged: true,
    appName: "LaunchCode Dev",
    appID: "ai.launchcode.desktop.dev",
    appUserModelID: "ai.launchcode.desktop.dev",
  },
  {
    channel: "beta",
    packaged: true,
    appName: "LaunchCode Beta",
    appID: "ai.launchcode.desktop.beta",
    appUserModelID: "ai.launchcode.desktop.beta",
  },
  {
    channel: "prod",
    packaged: true,
    appName: "LaunchCode",
    appID: "ai.launchcode.desktop",
    appUserModelID: "ai.launchcode.desktop",
  },
  {
    channel: "local",
    packaged: false,
    appName: "LaunchCode Dev",
    appID: "ai.launchcode.desktop.dev",
    appUserModelID: "ai.launchcode.desktop.local",
  },
  {
    channel: "dev",
    packaged: false,
    appName: "LaunchCode Dev",
    appID: "ai.launchcode.desktop.dev",
    appUserModelID: "ai.launchcode.desktop.local",
  },
] as const)(
  "identity for $channel (packaged=$packaged) isolates unpackaged AUMID from installed channels",
  ({ channel, packaged, appName, appID, appUserModelID }) => {
    expect(resolveIdentity(channel, packaged)).toEqual({ appName, appID, appUserModelID })
  },
)

const installedExe = "C:\\Users\\user\\AppData\\Local\\Programs\\ai.launchcode.desktop.dev\\LaunchCode Dev.exe"

const devElectron = "D:\\repo\\node_modules\\electron\\dist\\electron.exe"

test.each([
  {
    name: "unpackaged Electron.lnk claiming the installed dev AUMID",
    shortcut: { appUserModelId: "ai.launchcode.desktop.dev", target: devElectron },
    expected: true,
  },
  {
    name: "case-insensitive AUMID match",
    shortcut: { appUserModelId: "AI.LaunchCode.Desktop.Dev", target: devElectron },
    expected: true,
  },
  {
    name: "unpackaged Electron.lnk with the isolated local AUMID",
    shortcut: { appUserModelId: "ai.launchcode.desktop.local", target: devElectron },
    expected: false,
  },
  {
    name: "unrelated app shortcut",
    shortcut: { appUserModelId: "com.example.other", target: devElectron },
    expected: false,
  },
  {
    name: "shortcut without an AUMID",
    shortcut: { target: devElectron },
    expected: false,
  },
  {
    name: "shortcut targeting the installed executable itself",
    shortcut: { appUserModelId: "ai.launchcode.desktop.dev", target: installedExe.toLowerCase() },
    expected: false,
  },
])("isCollidingDevShortcut returns $expected for $name", ({ shortcut, expected }) => {
  expect(isCollidingDevShortcut(shortcut, "ai.launchcode.desktop.dev", installedExe)).toBe(expected)
})
