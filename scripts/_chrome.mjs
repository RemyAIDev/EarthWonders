import fs from "node:fs";
import path from "node:path";

export function resolveChromeExecutable() {
  if (process.env.CHROME_PATH && fs.existsSync(process.env.CHROME_PATH)) {
    return process.env.CHROME_PATH;
  }
  const candidates = [
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
    "/usr/bin/google-chrome",
    "/usr/bin/google-chrome-stable",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  ];
  const found = candidates.find((p) => fs.existsSync(p));
  if (!found) {
    throw new Error("Could not find Chrome/Chromium executable. Set CHROME_PATH.");
  }
  return found;
}

export function resolveArtifactDir(defaultSubdir = "e2e-artifacts") {
  const dir = process.env.E2E_ARTIFACT_DIR || path.resolve("tmp", defaultSubdir);
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}
