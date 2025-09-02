// os-check.ts
import os from "node:os";
import path from "node:path";

export enum OSKind {
  macOS = "darwin",
  Windows = "win32",
  Linux = "linux",
}

export function detectOS(): OSKind {
  const p = process.platform as NodeJS.Platform;
  if (p === "darwin") return OSKind.macOS;
  if (p === "win32") return OSKind.Windows;
  if (p === "linux") return OSKind.Linux;
  throw new Error(`Unsupported platform: ${p}`);
}

// Narrowing helpers
export const isMac = () => detectOS() === OSKind.macOS;
export const isWindows = () => detectOS() === OSKind.Windows;
export const isLinux = () => detectOS() === OSKind.Linux;

// Arch if you need it for system-images (x64/arm64)
export function detectArch(): NodeJS.Architecture {
  return process.arch;
}

// Default SDK paths per OS (customize as you prefer)
export function getDefaultAndroidSdkPaths(sdkRoot?: string) {
  const osk = detectOS();

  // sensible defaults per OS
  const root =
    sdkRoot ??
    (osk === OSKind.macOS
      ? path.join(os.homedir(), "Library", "Android", "sdk")
      : osk === OSKind.Windows
      ? path.join(os.homedir(), "AppData", "Local", "Android", "Sdk")
      : path.join(os.homedir(), "Android", "Sdk"));

  return {
    root,
    cmdlineTools: path.join(root, "cmdline-tools", "latest", "bin"),
    platformTools: path.join(root, "platform-tools"),
    emulator: path.join(root, "emulator"),
  };
}

// Env exports to append to shell rc files (bash/zsh) or PowerShell
export function getEnvExports(sdkRoot?: string) {
  const { root, cmdlineTools, platformTools, emulator } =
    getDefaultAndroidSdkPaths(sdkRoot);
  const osk = detectOS();

  if (osk === OSKind.Windows) {
    // PowerShell profile snippet
    return {
      shell: "PowerShell",
      snippet: [
        `$env:ANDROID_SDK_ROOT="${root}"`,
        `$env:Path="${cmdlineTools};${platformTools};${emulator};" + $env:Path`,
      ].join("\n"),
    };
  }

  // bash/zsh snippet
  return {
    shell: "bash/zsh",
    snippet: [
      `export ANDROID_SDK_ROOT="${root}"`,
      `export PATH="$PATH:${cmdlineTools}:${platformTools}:${emulator}"`,
    ].join("\n"),
  };
}

// Package manager + install commands you can run from your CLI tool
export function getPkgManager(): "brew" | "choco" | "apt" | "dnf" | "pacman" | "unknown" {
  if (isMac()) return "brew";
  if (isWindows()) return "choco";
  // very naive linux detection — tweak for your fleet
  const id = os.release().toLowerCase();
  if (id.includes("ubuntu") || id.includes("generic")) return "apt";
  return "unknown";
}

// Minimal commands to install only what you need for emulator via CLI
export function getAndroidCliInstallCommands() {
  const osk = detectOS();
  const arch = detectArch();
  const sysImgChannel = "system-images;android-34;google_apis;" + (arch === "arm64" ? "arm64-v8a" : "x86_64");

  if (osk === OSKind.macOS) {
    return [
      // cmdline-tools install (Homebrew for convenience)
      `brew install --cask android-commandlinetools`,
      // accept licenses + install pieces
      `yes | sdkmanager --licenses`,
      `sdkmanager --install "platform-tools" "emulator" "${sysImgChannel}"`,
      // example AVD
      `avdmanager create avd -n pixel_cli -k "${sysImgChannel}"`,
    ];
  }

  if (osk === OSKind.Windows) {
    return [
      `choco install -y android-sdk`,
      // ensure cmdline-tools on PATH, then:
      `yes | sdkmanager --licenses`,
      `sdkmanager --install "platform-tools" "emulator" "${sysImgChannel}"`,
      `avdmanager create avd -n pixel_cli -k "${sysImgChannel}"`,
    ];
  }

  // Linux (Debian-ish)
  return [
    `sudo apt-get update && sudo apt-get install -y zip unzip libc6 libstdc++6 libglu1-mesa mesa-vulkan-drivers`,
    // download cmdline-tools (you might already bundle the zip; otherwise curl it)
    // `mkdir -p "$HOME/Android/Sdk/cmdline-tools/latest" && unzip commandlinetools-*-latest.zip -d "$HOME/Android/Sdk/cmdline-tools/latest"`,
    `yes | sdkmanager --licenses`,
    `sdkmanager --install "platform-tools" "emulator" "${sysImgChannel}"`,
    `avdmanager create avd -n pixel_cli -k "${sysImgChannel}"`,
  ];
}

// Example: pick the right emulator launch flags per OS
export function getEmulatorLaunchCmd(avdName = "pixel_cli") {
  const commonFlags = ["-no-snapshot", "-no-boot-anim"];
  // mac arm64 can benefit from -feature Vulkan if needed, keep common for now
  return `emulator -avd ${avdName} ${commonFlags.join(" ")}`.trim();
}

// Exhaustive switch helper (ensures you handled every OSKind at compile-time)
export function assertNever(x: never): never {
  throw new Error(`Unhandled case: ${x}`);
}
