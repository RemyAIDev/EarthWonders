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

  console.log("1. Loading preview for Sagrada Família...");
  await page.goto("http://localhost:5173/preview.html?id=sagrada", { waitUntil: "load", timeout: 30000 });
  await page.waitForFunction(() => document.getElementById("label")?.dataset?.ready === "1", { timeout: 15000 });
  await new Promise((r) => setTimeout(r, 1200));

  // 1. 45-degree oblique full skyline overview
  await page.screenshot({ path: join(artifactDir, "verify_sagrada_skyline_overview.png") });
  console.log("Captured verify_sagrada_skyline_overview.png");

  // 2. Classic Nativity Facade front view (east side, matching the reflecting pond angle)
  await page.evaluate(() => {
    const { camera } = window.__preview || {};
    if (camera) {
      camera.position.set(230, 85, 30);
      camera.lookAt(0, 85, 0);
    }
  });
  await new Promise((r) => setTimeout(r, 800));
  await page.screenshot({ path: join(artifactDir, "verify_sagrada_nativity_canonical.png") });
  console.log("Captured verify_sagrada_nativity_canonical.png");

  // 3. Passion Facade angled skeletal colonnade (west view)
  await page.evaluate(() => {
    const { camera } = window.__preview || {};
    if (camera) {
      camera.position.set(-220, 80, 20);
      camera.lookAt(0, 75, 0);
    }
  });
  await new Promise((r) => setTimeout(r, 800));
  await page.screenshot({ path: join(artifactDir, "verify_sagrada_passion_bones.png") });
  console.log("Captured verify_sagrada_passion_bones.png");

  // 4. Close-up of Venetian trencadis mosaic pinnacles, central Cross of Jesus Christ, and Star of Mary
  await page.evaluate(() => {
    const { camera } = window.__preview || {};
    if (camera) {
      camera.position.set(70, 145, 90);
      camera.lookAt(0, 140, -10);
    }
  });
  await new Promise((r) => setTimeout(r, 800));
  await page.screenshot({ path: join(artifactDir, "verify_sagrada_spires_closeup.png") });
  console.log("Captured verify_sagrada_spires_closeup.png");

  // 5. Multispectral night mode (warm gold floodlights + cool blue-white Star of Mary + Cross glow)
  await page.evaluate(() => {
    const { scene, group } = window.__preview || {};
    if (group?.userData?.setNightMode) {
      group.userData.setNightMode(true);
    }
    if (scene) {
      scene.background.setHex(0x060810);
      if (scene.fog) scene.fog.color.setHex(0x060810);
    }
  });
  await new Promise((r) => setTimeout(r, 800));
  await page.screenshot({ path: join(artifactDir, "verify_sagrada_night_luminous.png") });
  console.log("Captured verify_sagrada_night_luminous.png");

  // 6. Main app real-photo modal and 3D globe scene verification
  console.log("2. Loading main app for Sagrada Família...");
  await page.goto("http://localhost:5173/?id=sagrada", { waitUntil: "load", timeout: 30000 });
  await new Promise((r) => setTimeout(r, 6500)); // Wait for flight arrival and landmark loading

  // Click the real-photo comparison button
  await page.evaluate(() => {
    const btn = document.querySelector('button[title*="实景"]') || document.querySelector('.reference-photo-btn') || document.getElementById('btn-ref-photo');
    if (btn) btn.click();
  });
  await new Promise((r) => setTimeout(r, 1500));
  await page.screenshot({ path: join(artifactDir, "verify_sagrada_main_panorama_modal.png") });
  console.log("Captured verify_sagrada_main_panorama_modal.png");

} catch (err) {
  console.error("Screenshot test error:", err);
} finally {
  await browser.close();
}
