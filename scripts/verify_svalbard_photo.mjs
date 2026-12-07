import { resolveArtifactDir, resolveChromeExecutable } from "./_chrome.mjs";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import puppeteer from "puppeteer-core";

const artifactDir = resolveArtifactDir();
mkdirSync(artifactDir, { recursive: true });

const chrome = resolveChromeExecutable();
const browser = await puppeteer.launch({
  executablePath: chrome,
  headless: true,
  args: ["--use-gl=angle", "--enable-webgl", "--ignore-gpu-blocklist"],
});

try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });

  console.log("Navigating to http://localhost:5173/?id=svalbard");
  await page.goto("http://localhost:5173/?id=svalbard", { waitUntil: "load", timeout: 45000 });
  await new Promise((r) => setTimeout(r, 6500));

  // Capture full-screen view (including 3D model and real-photo comparison panel)
  const fullScreenshot = join(artifactDir, "verify_svalbard_comparison_full.png");
  await page.screenshot({ path: fullScreenshot, type: "png" });
  console.log("✓ Saved full screenshot:", fullScreenshot);

  // Capture the real-photo comparison card element alone
  const photoSection = await page.$("#photo-comparison");
  if (photoSection) {
    const photoScreenshot = join(artifactDir, "verify_svalbard_photo_card.png");
    await photoSection.screenshot({ path: photoScreenshot, type: "png" });
    console.log("✓ Saved photo card screenshot:", photoScreenshot);
  }

  // Capture the right-side detail panel
  const detailPanel = await page.$("#detail");
  if (detailPanel) {
    const detailScreenshot = join(artifactDir, "verify_svalbard_detail_panel.png");
    await detailPanel.screenshot({ path: detailScreenshot, type: "png" });
    console.log("✓ Saved detail panel screenshot:", detailScreenshot);
  }

  console.log("E2E verification of Svalbard photo completed successfully.");
} finally {
  await browser.close();
}
