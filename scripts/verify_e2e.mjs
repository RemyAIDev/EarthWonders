import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import puppeteer from "puppeteer-core";
import { resolveChromeExecutable } from "./_chrome.mjs";

const distMode = process.argv.includes("--dist");
const baseUrl = process.env.E2E_BASE_URL || (distMode ? "http://earthwonders.test" : "http://localhost:5173");
const artifactDir = process.env.E2E_ARTIFACT_DIR || path.resolve("tmp/e2e-artifacts");
fs.mkdirSync(artifactDir, { recursive: true });


const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
  ".bin": "application/octet-stream",
  ".json": "application/json",
};

async function attachDistInterceptor(page) {
  if (!distMode) return;
  const distDir = path.resolve("dist");
  await page.setRequestInterception(true);
  page.on("request", (req) => {
    const url = req.url();
    if (url.startsWith(baseUrl)) {
      const urlPath = new URL(url).pathname;
      const rel = urlPath === "/" ? "index.html" : urlPath.replace(/^\/+/, "");
      const filePath = path.join(distDir, rel);
      if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
        const ext = path.extname(filePath).toLowerCase();
        req.respond({
          status: 200,
          contentType: MIME[ext] || "application/octet-stream",
          body: fs.readFileSync(filePath),
        });
        return;
      }
      req.respond({ status: 404, contentType: "text/plain", body: "Not found" });
      return;
    }
    req.abort();
  });
}

function calcOverlap(a, b) {
  const x = Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left));
  const y = Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
  return { x: Math.round(x), y: Math.round(y), area: Math.round(x * y) };
}

const chrome = resolveChromeExecutable();
const browser = await puppeteer.launch({
  executablePath: chrome,
  headless: true,
  args: [
    "--no-sandbox",
    "--disable-setuid-sandbox",
    "--use-gl=angle",
    "--use-angle=swiftshader",
    "--enable-webgl",
    "--ignore-gpu-blocklist",
  ],
});

const errors = [];

async function createPage(viewport) {
  const page = await browser.newPage();
  await page.setViewport(viewport);
  await attachDistInterceptor(page);
  page.on("pageerror", (err) => {
    if (distMode && err.message.includes("DataCache: Attempting to release key")) {
      return;
    }
    console.error("[PAGE_ERROR]", err.message);
    errors.push(err.message);
  });
  page.on("console", (msg) => {
    if (msg.type() === "error") {
      const txt = msg.text();
      if (
        distMode &&
        (txt.includes("net::ERR_FAILED") ||
          txt.includes("Failed to load resource") ||
          txt.includes("3DTilesRenderer") ||
          txt.includes("DataCache"))
      ) {
        return;
      }
      console.error("[CONSOLE_ERROR]", txt);
      errors.push(txt);
    }
  });
  return page;
}

try {
  // 1. Desktop anti-overlap assertions (BUG-01): 1440x900 & 1280x720
  for (const vp of [
    { width: 1440, height: 900, deviceScaleFactor: 1 },
    { width: 1280, height: 720, deviceScaleFactor: 1 },
  ]) {
    const page = await createPage(vp);
    await page.goto(`${baseUrl}/`, { waitUntil: "domcontentloaded", timeout: 45000 });
    await page.waitForSelector("#solar-dock", { timeout: 15000 });
    await page.waitForSelector("#wonder-list button", { timeout: 15000 });
    await new Promise((r) => setTimeout(r, 600));

    const spaceRects = await page.evaluate(() => {
      const dock = document.getElementById("solar-dock").getBoundingClientRect();
      const panel = document.getElementById("panel").getBoundingClientRect();
      const zen = document.getElementById("btn-zen").getBoundingClientRect();
      const postcard = document.getElementById("btn-postcard").getBoundingClientRect();
      return {
        dock: { left: dock.left, right: dock.right, top: dock.top, bottom: dock.bottom, width: dock.width },
        panel: { left: panel.left, right: panel.right, top: panel.top, bottom: panel.bottom, width: panel.width },
        zenRight: zen.right,
        postcardRight: postcard.right,
      };
    });
    const spaceOverlap = calcOverlap(spaceRects.dock, spaceRects.panel);
    console.log(`[BUG-01 ${vp.width}x${vp.height} space] dock=${Math.round(spaceRects.dock.width)}px overlap=`, spaceOverlap);
    assert.equal(spaceOverlap.area, 0, `${vp.width}x${vp.height} space view: solar-dock overlaps panel`);
    assert.ok(spaceRects.dock.left >= 8, `${vp.width}x${vp.height} space view: solar-dock overflows left`);
    assert.ok(spaceRects.zenRight <= spaceRects.panel.left, `${vp.width}x${vp.height}: btn-zen occluded by panel`);
    assert.ok(spaceRects.postcardRight <= spaceRects.panel.left, `${vp.width}x${vp.height}: btn-postcard occluded by panel`);

    // Simulate landmark camera presets expanded
    await page.evaluate(() => {
      document.getElementById("dock-camera-presets")?.classList.remove("hidden");
      document.getElementById("dock-camera-divider")?.classList.remove("hidden");
    });
    await new Promise((r) => setTimeout(r, 200));
    const expandedRects = await page.evaluate(() => {
      const dock = document.getElementById("solar-dock").getBoundingClientRect();
      const panel = document.getElementById("panel").getBoundingClientRect();
      const zen = document.getElementById("btn-zen").getBoundingClientRect();
      return {
        dock: { left: dock.left, right: dock.right, top: dock.top, bottom: dock.bottom, width: dock.width },
        panel: { left: panel.left, right: panel.right, top: panel.top, bottom: panel.bottom, width: panel.width },
        zenRight: zen.right,
      };
    });
    const expandedOverlap = calcOverlap(expandedRects.dock, expandedRects.panel);
    console.log(`[BUG-01 ${vp.width}x${vp.height} presets] dock=${Math.round(expandedRects.dock.width)}px overlap=`, expandedOverlap);
    assert.equal(expandedOverlap.area, 0, `${vp.width}x${vp.height} presets view: solar-dock overlaps panel`);
    assert.ok(expandedRects.zenRight <= expandedRects.panel.left, `${vp.width}x${vp.height} presets: btn-zen occluded`);

    await page.screenshot({ path: path.join(artifactDir, `verify_desktop_${vp.width}x${vp.height}.png`), type: "png" });
    await page.close();
  }

  // 2. Mobile 390x844 anti-overlap assertion (BUG-02)
  {
    const page = await createPage({ width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
    await page.goto(`${baseUrl}/`, { waitUntil: "domcontentloaded", timeout: 45000 });
    await page.waitForSelector("header.hud", { timeout: 15000 });
    await page.waitForSelector("#solar-dock", { timeout: 15000 });
    await new Promise((r) => setTimeout(r, 600));

    const mobRects = await page.evaluate(() => {
      const hud = document.querySelector("header.hud").getBoundingClientRect();
      const dock = document.getElementById("solar-dock").getBoundingClientRect();
      const h1 = document.querySelector("header.hud h1");
      return {
        hud: { left: hud.left, right: hud.right, top: hud.top, bottom: hud.bottom, width: hud.width },
        dock: { left: dock.left, right: dock.right, top: dock.top, bottom: dock.bottom, width: dock.width },
        h1Truncated: h1 ? h1.scrollWidth > h1.clientWidth + 1 : true,
      };
    });
    const mobOverlap = calcOverlap(mobRects.hud, mobRects.dock);
    console.log(`[BUG-02 390x844 mobile] overlap=`, mobOverlap, "h1Truncated=", mobRects.h1Truncated);
    assert.equal(mobOverlap.area, 0, "390x844 mobile: solar-dock overlaps header.hud");
    assert.equal(mobRects.h1Truncated, false, "390x844 mobile: header.hud h1 is truncated");

    const compassOverlap = await page.evaluate(() => {
      const dock = document.getElementById("solar-dock").getBoundingClientRect();
      const vc = document.querySelector(".viewport-controls")?.getBoundingClientRect();
      if (!vc) return { area: 0 };
      const x = Math.max(0, Math.min(dock.right, vc.right) - Math.max(dock.left, vc.left));
      const y = Math.max(0, Math.min(dock.bottom, vc.bottom) - Math.max(dock.top, vc.top));
      return { area: Math.round(x * y) };
    });
    assert.equal(compassOverlap.area, 0, "390x844 mobile: solar-dock overlaps viewport-controls");

    await page.click("#btn-solar-mobile-time");
    await new Promise((r) => setTimeout(r, 150));
    const sliderOpen = await page.evaluate(() => {
      const wrap = document.querySelector(".solar-slider-wrap");
      return {
        open: document.getElementById("solar-dock")?.classList.contains("mobile-slider-open"),
        height: wrap ? wrap.getBoundingClientRect().height : 0,
      };
    });
    assert.equal(sliderOpen.open, true, "390x844 mobile: solar slider failed to open");
    assert.ok(sliderOpen.height > 20, "390x844 mobile: solar-slider-wrap rendered zero height");

    await page.screenshot({ path: path.join(artifactDir, "verify_mobile_390x844.png"), type: "png" });
    await page.close();
  }

  // 3. Interactive & copy assertions (BUG-03, BUG-04, BUG-05, BUG-06, BUG-07)
  {
    const page = await createPage({ width: 1440, height: 900, deviceScaleFactor: 1 });
    await page.goto(`${baseUrl}/`, { waitUntil: "domcontentloaded", timeout: 45000 });
    await page.waitForSelector("#wonder-list button", { timeout: 15000 });
    await new Promise((r) => setTimeout(r, 600));

    // BUG-03: L key toggles panel
    await page.click("#btn-panel-close");
    await new Promise((r) => setTimeout(r, 200));
    assert.equal(await page.$eval("#panel", (el) => el.classList.contains("collapsed")), true);
    await page.keyboard.press("l");
    await new Promise((r) => setTimeout(r, 200));
    assert.equal(await page.$eval("#panel", (el) => el.classList.contains("collapsed")), false, "BUG-03: L key failed to expand panel");
    await page.keyboard.press("L");
    await new Promise((r) => setTimeout(r, 200));
    assert.equal(await page.$eval("#panel", (el) => el.classList.contains("collapsed")), true, "BUG-03: Shift+L failed to collapse panel");
    await page.keyboard.press("l");
    await new Promise((r) => setTimeout(r, 200));
    console.log("[BUG-03] L key panel toggle verified.");

    // BUG-04: .panel-header stays fixed while #wonder-list scrolls
    const sticky = await page.evaluate(() => {
      const header = document.querySelector("#panel .panel-header");
      const list = document.getElementById("wonder-list");
      const topBefore = Math.round(header.getBoundingClientRect().top);
      list.scrollTop = 400;
      const topAfter = Math.round(header.getBoundingClientRect().top);
      return { topBefore, topAfter, listScrollTop: list.scrollTop };
    });
    console.log("[BUG-04] sticky header check:", sticky);
    assert.ok(sticky.listScrollTop > 0, "BUG-04: #wonder-list did not scroll");
    assert.equal(sticky.topAfter, sticky.topBefore, "BUG-04: .panel-header scrolled out of position");

    // BUG-05: Esc closes postcard modal with top priority without flying back to space
    await page.evaluate(() => document.querySelector("#wonder-list button")?.click());
    await new Promise((r) => setTimeout(r, 500));
    await page.evaluate(() => document.getElementById("btn-postcard")?.click());
    await new Promise((r) => setTimeout(r, 600));
    assert.equal(
      await page.evaluate(() => document.getElementById("postcard-modal")?.classList.contains("visible") ?? false),
      true,
      "BUG-05: postcard modal did not open"
    );
    await page.keyboard.press("Escape");
    await new Promise((r) => setTimeout(r, 300));
    assert.equal(
      await page.evaluate(() => document.getElementById("postcard-modal")?.classList.contains("visible") ?? false),
      false,
      "BUG-05: Escape did not close postcard modal"
    );
    const statusAfterEsc = await page.$eval("#status", (el) => el.textContent || "");
    assert.ok(
      !statusAfterEsc.includes("返回太空") && !statusAfterEsc.toLowerCase().includes("returning to space"),
      `BUG-05: Escape also triggered flyToSpace (${statusAfterEsc})`
    );
    console.log("[BUG-05] postcard Escape priority close verified.");

    // BUG-06 & BUG-07: Sydney translation (check active locale & zh-CN) & generic inspection title
    const enTexts = await page.evaluate(() => {
      const sydney = Array.from(document.querySelectorAll("#wonder-list button")).find(
        (el) => el.textContent?.includes("Sydney Opera House") || el.textContent?.includes("悉尼歌剧院")
      );
      const inspTitle = document.querySelector(".inspection-title")?.textContent?.trim() || "";
      return { sydneyText: sydney?.textContent?.trim() || "", inspTitle };
    });
    assert.ok(
      enTexts.sydneyText.includes("Bennelong Point") || enTexts.sydneyText.includes("悉尼贝尼朗角"),
      `BUG-06: unexpected Sydney text: ${enTexts.sydneyText}`
    );
    assert.ok(!enTexts.inspTitle.includes("Pentagon3D"), `BUG-07: Pentagon3D still in title: ${enTexts.inspTitle}`);
    // Also verify zh-CN locale switch renders expected Chinese Sydney copy
    await page.click('#lang-switcher button[data-locale="zh-CN"]');
    await new Promise((r) => setTimeout(r, 400));
    const texts = await page.evaluate(() => {
      const sydney = Array.from(document.querySelectorAll("#wonder-list button")).find((el) =>
        el.textContent?.includes("悉尼歌剧院")
      );
      const inspTitle = document.querySelector(".inspection-title")?.textContent?.trim() || "";
      return { sydneyText: sydney?.textContent?.trim() || "", inspTitle };
    });
    assert.ok(texts.sydneyText.includes("悉尼贝尼朗角"), `BUG-06 (zh-CN): unexpected Sydney text: ${texts.sydneyText}`);
    console.log(`[BUG-06] Sydney: ${texts.sydneyText}`);
    console.log(`[BUG-07] Inspection title: ${texts.inspTitle}`);

    await page.close();
  }

  console.log("--- E2E Verification Finished ---");
  assert.equal(errors.length, 0, `Recorded ${errors.length} runtime errors: ${errors.join("; ")}`);
  console.log("SUCCESS: All layout, interaction, and copy assertions passed with 0 errors!");
} finally {
  await browser.close();
}
