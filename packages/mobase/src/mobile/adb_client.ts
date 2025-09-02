import { exec } from "child_process";
import { existsSync } from "fs";
import { homedir } from "os";
import { join } from "path";
import sharp from "sharp";
import { promisify } from "util";
import { parseUiDump } from "./ui_dump_parser";

const execAsync = promisify(exec);

const ANDROID_KEY_EVENTS: Record<string, string> = Object.entries({
  Enter: "KEYCODE_ENTER",
  Backspace: "KEYCODE_DEL",
  Tab: "KEYCODE_TAB",
  ArrowUp: "KEYCODE_DPAD_UP",
  ArrowDown: "KEYCODE_DPAD_DOWN",
  ArrowLeft: "KEYCODE_DPAD_LEFT",
  ArrowRight: "KEYCODE_DPAD_RIGHT",
  Escape: "KEYCODE_ESCAPE",
  Home: "KEYCODE_HOME",
  Back: "KEYCODE_BACK",
  Menu: "KEYCODE_MENU",
  Search: "KEYCODE_SEARCH",
  VolumeUp: "KEYCODE_VOLUME_UP",
  VolumeDown: "KEYCODE_VOLUME_DOWN",
  VolumeMute: "KEYCODE_VOLUME_MUTE",
  Power: "KEYCODE_POWER",
  Camera: "KEYCODE_CAMERA",
  Call: "KEYCODE_CALL",
  EndCall: "KEYCODE_ENDCALL",
  DpadCenter: "KEYCODE_DPAD_CENTER",
  Space: "KEYCODE_SPACE",
  AppSwitch: "KEYCODE_APP_SWITCH",
  Notification: "KEYCODE_NOTIFICATION",
  Settings: "KEYCODE_SETTINGS",
  BrightnessUp: "KEYCODE_BRIGHTNESS_UP",
  BrightnessDown: "KEYCODE_BRIGHTNESS_DOWN",
  MediaPlay: "KEYCODE_MEDIA_PLAY",
  MediaPause: "KEYCODE_MEDIA_PAUSE",
  MediaPlayPause: "KEYCODE_MEDIA_PLAY_PAUSE",
  MediaStop: "KEYCODE_MEDIA_STOP",
  MediaNext: "KEYCODE_MEDIA_NEXT",
  MediaPrevious: "KEYCODE_MEDIA_PREVIOUS",
  MediaRewind: "KEYCODE_MEDIA_REWIND",
  MediaFastForward: "KEYCODE_MEDIA_FAST_FORWARD",
}).reduce((keyMap, [key, value]) => {
  keyMap[key.toLowerCase().trim()] = value;
  return keyMap;
}, {} as Record<string, string>);

interface Coordinate {
  x: number;
  y: number;
}

export function getPotentialADBPaths(): string[] {
  const home = homedir();
  const platform = process.platform;
  const paths: string[] = [];

  if (platform === "win32") {
    // Windows-specific paths
    paths.push(
      join(
        process.env.LOCALAPPDATA ?? "",
        "Android/Sdk/platform-tools/adb.exe"
      ),
      "C:\\Android\\sdk\\platform-tools\\adb.exe",
      join(home, "AppData/Local/Android/Sdk/platform-tools/adb.exe"),
      join(home, "AppData/Local/Android/android-sdk/platform-tools/adb.exe"),
      "C:\\Program Files\\Android\\android-sdk\\platform-tools\\adb.exe",
      "C:\\Program Files (x86)\\Android\\android-sdk\\platform-tools\\adb.exe"
    );
  } else if (platform === "darwin") {
    // macOS-specific paths
    paths.push(
      "/usr/local/bin/adb",
      "/opt/homebrew/bin/adb",
      join(home, "Library/Android/sdk/platform-tools/adb"),
      "/Applications/Android Studio.app/Contents/sdk/platform-tools/adb"
    );
  } else if (platform === "linux") {
    // Linux-specific paths
    paths.push(
      "/usr/local/bin/adb",
      "/usr/bin/adb",
      join(home, "Android/Sdk/platform-tools/adb"),
      "/opt/android-sdk/platform-tools/adb",
      "/opt/android-studio/sdk/platform-tools/adb"
    );
  } else {
    // Other platforms (FreeBSD, OpenBSD, etc.)
    paths.push(
      "/usr/local/bin/adb",
      "/usr/bin/adb",
      join(home, "android-sdk/platform-tools/adb")
    );
  }

  // Add ANDROID_HOME path for all platforms
  if (process.env.ANDROID_HOME) {
    const adbExecutable = platform === "win32" ? "adb.exe" : "adb";
    paths.push(join(process.env.ANDROID_HOME, "platform-tools", adbExecutable));
  }

  return paths;
}

export interface ADBClientOptions {
  adbPath?: string;
}

export class ADBClient {
  private adbPath: string;

  constructor(options?: ADBClientOptions) {
    if (!options?.adbPath) {
      this.adbPath = this.getAdbPath();
    } else {
      this.adbPath = options.adbPath;
    }
  }

  getAdbPath() {
    const paths = getPotentialADBPaths();
    const validPath = paths.find((path) => existsSync(path));

    if (!validPath) {
      throw new Error(
        "ADB not found. Please ensure Android SDK is installed and properly configured."
      );
    }
    return validPath;
  }

  async init() {
    await this.shell("settings put global window_animation_scale 0");
    await this.shell("settings put global transition_animation_scale 0");
    await this.shell("settings put global animator_duration_scale 0");
  }

  async screenshot() {
    const { stdout } = await execAsync(
      `"${this.adbPath}" exec-out screencap -p`,
      {
        encoding: "buffer",
        maxBuffer: 25 * 1024 * 1024,
      }
    );
    return sharp(stdout)
      .png({
        quality: 25,
      })
      .toBuffer();
  }

  async screenSize() {
    const { stdout } = await this.execOut("wm size");
    const match = stdout.match(/Physical size: (\d+)x(\d+)/);
    if (!match) {
      throw new Error("Failed to get viewport size");
    }
    return {
      width: parseInt(match[1]),
      height: parseInt(match[2]),
    };
  }

  async execOut(command: string) {
    return execAsync(`"${this.adbPath}" exec-out ${command}`);
  }

  async shell(command: string) {
    return execAsync(`"${this.adbPath}" shell ${command}`);
  }

  async doubleTap(coordinate: Coordinate) {
    const { x, y } = coordinate;
    await this.shell(`input tap ${x} ${y}`);
    return this.shell(`input tap ${x} ${y}`);
  }

  async tap(coordinate: Coordinate) {
    const { x, y } = coordinate;
    return this.shell(`input tap ${x} ${y}`);
  }

  async swipe(start: Coordinate, end: Coordinate, duration: number = 300) {
    const { x: startX, y: startY } = start;
    const { x: endX, y: endY } = end;
    return this.shell(
      `input swipe ${startX} ${startY} ${endX} ${endY} ${duration}`
    );
  }

  async type(text: string) {
    return this.shell(`input text "${text.replace(/["\s]/g, "\\ ")}"`);
  }

  async keyPress(key: string) {
    const androidKey = ANDROID_KEY_EVENTS[key.toLowerCase()];
    if (!androidKey) {
      throw new Error(`Unsupported key: ${key}`);
    }

    return this.shell(`input keyevent ${androidKey}`);
  }

  async listPackages(filter?: string) {
    const { stdout } = await this.execOut(`pm list packages ${filter || ""}`);
    return stdout
      .split("\n")
      .map((line) => line.replace("package:", "").trim())
      .filter(Boolean);
  }

  async openApp(packageName: string) {
    try {
      // Method 1: Try using am start to launch the main activity
      try {
        const result = await this.shell(`am start -a android.intent.action.MAIN -c android.intent.category.LAUNCHER ${packageName}`);
        if (!result.stderr || !result.stderr.includes("Error")) {
          return result;
        }
      } catch (e) {
        // Continue to next method
      }

      // Method 2: Try using pm to get the launch activity and start it specifically
      try {
        const { stdout: launchActivity } = await this.shell(`cmd package resolve-activity --brief ${packageName} | head -n 1`);
        if (launchActivity && launchActivity.trim()) {
          const result = await this.shell(`am start -n ${launchActivity.trim()}`);
          if (!result.stderr || !result.stderr.includes("Error")) {
            return result;
          }
        }
      } catch (e) {
        // Continue to next method
      }

      // Method 3: Use monkey command as fallback
      const result = await this.shell(`monkey -p ${packageName} 1`);
      
      // Check for common error patterns
      if (result.stderr) {
        const stderr = result.stderr.toLowerCase();

        if (stderr.includes("no activities found") || stderr.includes("no activities")) {
          throw new Error(`Package "${packageName}" not found or has no launchable activities. Please verify the package name is correct and the app is installed.`);
        }

        if (stderr.includes("permission denied") || stderr.includes("security exception")) {
          throw new Error(`Permission denied when trying to launch "${packageName}". This may be due to app restrictions or device security settings.`);
        }

        if (stderr.includes("device offline") || stderr.includes("device not found")) {
          throw new Error(`Android device not connected or offline. Please check device connection and ADB status.`);
        }

        // Check for monkey-specific errors
        if (stderr.includes("monkey aborted") || stderr.includes("killed")) {
          throw new Error(`Failed to launch "${packageName}" using monkey command. The app may not be installed or may not have a launchable activity.`);
        }

        // If there's stderr but no specific error we recognize, still throw it
        if (stderr.trim().length > 0) {
          throw new Error(`Failed to open app "${packageName}": ${result.stderr.trim()}`);
        }
      }

      return result;
    } catch (error) {
      // If it's already our custom error, re-throw it
      if (error instanceof Error && (error.message.includes("Package") || error.message.includes("Permission") || error.message.includes("device"))) {
        throw error;
      }

      // For other errors, provide a generic message with the original error
      throw new Error(`Failed to open app "${packageName}": ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  async dumpUI() {
    try {
      const { stdout } = await this.execOut(
        `uiautomator dump --compressed /dev/tty`
      );
      const ui = JSON.stringify(parseUiDump(stdout));
      return ui;
    } catch (error) {
      throw new Error(`Failed to get UI hierarchy: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
}