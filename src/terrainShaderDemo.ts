/**
 * DEMO (branch demo/terrain-shader): elevation-tinted globe skin.
 *
 * Instead of satellite imagery, the base globe overlay is rendered on the fly
 * from real elevation tiles (Mapzen Terrain Tiles, "terrarium" encoding;
 * sources include SRTM / ETOPO1 / GMTED — see
 * https://github.com/tilezen/joerd/blob/master/docs/data-sources.md).
 * Each requested overlay tile is intercepted, the matching elevation tile is
 * decoded, and a hypsometric-tint + hillshade image is produced in a canvas:
 * deep ocean / shelf / coastal plain / lowland / plateau / snow line get
 * distinct colours, relief shading comes from the elevation gradient, and the
 * 0 m coastline is darkened so shelves read clearly against land.
 *
 * Night dimming: the imagery layer tint is driven by local solar hour with a
 * single uniform curve (see terrainNightFactor), so the whole skin darkens
 * evenly to a deep blue-grey at night instead of staying daylight-readable.
 *
 * Toggle: enabled by default on this demo branch; append ?terrain=satellite
 * to fall back to the original ArcGIS World Imagery overlay.
 */

export const TERRAIN_DEMO_TILE_URL =
  "https://terrain-demo.earthwonders.invalid/tile/{z}/{y}/{x}.png";
export const TERRAIN_DEMO_LEVELS = 15;

const ELEVATION_TILE_URL =
  "https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png";
const DEMO_TILE_PATTERN =
  /^https:\/\/terrain-demo\.earthwonders\.invalid\/tile\/(\d+)\/(\d+)\/(\d+)\.png$/;

/** True unless the page URL asks for the satellite fallback (?terrain=satellite). */
export function isTerrainDemoEnabled(search: string = window.location.search): boolean {
  try {
    return new URLSearchParams(search).get("terrain") !== "satellite";
  } catch {
    return true;
  }
}

/** Terrarium encoding: elevation metres = R*256 + G + B/256 - 32768. */
export function decodeTerrariumElevation(r: number, g: number, b: number): number {
  return r * 256 + g + b / 256 - 32768;
}

type Rgb = [number, number, number];

// Hypsometric ramp: [elevation m, colour]. Ocean depths, shelf, then land.
const RAMP: Array<[number, Rgb]> = [
  [-11000, [8, 24, 58]],
  [-6000, [13, 42, 92]],
  [-4000, [18, 64, 122]],
  [-2000, [26, 92, 152]],
  [-500, [44, 128, 178]],
  [-200, [86, 164, 196]], // continental shelf edge
  [-50, [140, 200, 205]], // shallow shelf
  [-1, [178, 222, 208]],
  [0, [196, 222, 170]], // coastline
  [60, [150, 198, 128]], // coastal plain
  [250, [116, 178, 104]], // lowland
  [700, [168, 186, 110]],
  [1400, [198, 168, 106]], // plateau
  [2400, [176, 132, 92]],
  [3400, [150, 116, 96]],
  [4500, [196, 186, 180]],
  [6000, [245, 246, 248]], // snow line and above
];

/** Colour for an elevation in metres, linearly interpolated along the ramp. */
export function hypsometricColor(elevationM: number): Rgb {
  if (!Number.isFinite(elevationM)) return RAMP[0][1];
  if (elevationM <= RAMP[0][0]) return RAMP[0][1];
  for (let i = 1; i < RAMP.length; i++) {
    const [hiElev, hiColor] = RAMP[i];
    if (elevationM <= hiElev) {
      const [loElev, loColor] = RAMP[i - 1];
      const t = (elevationM - loElev) / (hiElev - loElev);
      return [
        Math.round(loColor[0] + (hiColor[0] - loColor[0]) * t),
        Math.round(loColor[1] + (hiColor[1] - loColor[1]) * t),
        Math.round(loColor[2] + (hiColor[2] - loColor[2]) * t),
      ];
    }
  }
  return RAMP[RAMP.length - 1][1];
}

/**
 * Uniform night-dimming weight 0..1 from local solar hour.
 * Full day 07:00-17:00, full night 19:30-04:30, smoothstep in between, so the
 * terrain skin darkens evenly everywhere instead of per-landmark unevenly.
 */
export function terrainNightFactor(localSolarHour: number): number {
  if (!Number.isFinite(localSolarHour)) return 0;
  const h = ((localSolarHour % 24) + 24) % 24;
  const smooth = (t: number) => {
    const c = Math.min(1, Math.max(0, t));
    return c * c * (3 - 2 * c);
  };
  if (h >= 7 && h <= 17) return 0;
  if (h > 17 && h < 19.5) return smooth((h - 17) / 2.5);
  if (h >= 19.5 || h <= 4.5) return 1;
  return 1 - smooth((h - 4.5) / 2.5);
}

/** Imagery-layer tint for a night factor: white by day, deep blue-grey at night. */
export function terrainTintForNightFactor(nightFactor: number): string {
  const f = Math.min(1, Math.max(0, nightFactor));
  const day: Rgb = [255, 255, 255];
  const night: Rgb = [34, 44, 68];
  const c = day.map((d, i) => Math.round(d + (night[i] - d) * f));
  return `#${c.map((v) => v.toString(16).padStart(2, "0")).join("")}`;
}

/** Render one elevation tile (RGBA pixels) into hypsometric + hillshade RGBA. */
export function renderElevationTile(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
): Uint8ClampedArray {
  const elev = new Float32Array(width * height);
  for (let i = 0; i < width * height; i++) {
    elev[i] = decodeTerrariumElevation(rgba[i * 4], rgba[i * 4 + 1], rgba[i * 4 + 2]);
  }
  const out = new Uint8ClampedArray(width * height * 4);
  // Hillshade light from the north-west, exaggeration tuned for globe zooms.
  const lightX = -0.55;
  const lightY = -0.75;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = y * width + x;
      const e = elev[idx];
      const ex = elev[y * width + Math.min(width - 1, x + 1)] - elev[y * width + Math.max(0, x - 1)];
      const ey =
        elev[Math.min(height - 1, y + 1) * width + x] - elev[Math.max(0, y - 1) * width + x];
      // Scale gradient by elevation band: ocean relief is subtler than land.
      const scale = e < 0 ? 0.0016 : 0.004;
      let shade = 1 + (ex * lightX + ey * lightY) * scale;
      shade = Math.min(1.35, Math.max(0.55, shade));
      let [r, g, b] = hypsometricColor(e);
      // Darken a thin band around 0 m so the coastline stays legible.
      if (Math.abs(e) < 3) {
        r = Math.round(r * 0.62);
        g = Math.round(g * 0.68);
        b = Math.round(b * 0.62);
      }
      out[idx * 4] = Math.min(255, r * shade);
      out[idx * 4 + 1] = Math.min(255, g * shade);
      out[idx * 4 + 2] = Math.min(255, b * shade);
      out[idx * 4 + 3] = 255;
    }
  }
  return out;
}

const tileCache = new Map<string, Promise<Blob>>();
const TILE_CACHE_LIMIT = 384;

async function fetchAndRenderTile(z: number, x: number, y: number): Promise<Blob> {
  const url = ELEVATION_TILE_URL.replace("{z}", String(z))
    .replace("{x}", String(x))
    .replace("{y}", String(y));
  const response = await fetch(url);
  if (!response.ok) throw new Error(`elevation tile ${z}/${x}/${y}: HTTP ${response.status}`);
  const bitmap = await createImageBitmap(await response.blob());
  const canvas = document.createElement("canvas");
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("2d canvas unavailable");
  ctx.drawImage(bitmap, 0, 0);
  bitmap.close();
  const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
  image.data.set(renderElevationTile(image.data, canvas.width, canvas.height));
  ctx.putImageData(image, 0, 0);
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("tile encode failed"))),
      "image/png",
    );
  });
}

/** Solid deep-ocean tile so a failed elevation fetch never leaves a black hole. */
function fallbackTileBlob(): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const [r, g, b] = hypsometricColor(-4000);
    ctx.fillStyle = `rgb(${r},${g},${b})`;
    ctx.fillRect(0, 0, 256, 256);
  }
  return new Promise<Blob>((resolve) => {
    canvas.toBlob((blob) => resolve(blob ?? new Blob([], { type: "image/png" })), "image/png");
  });
}

let interceptorInstalled = false;

/**
 * Intercept fetches for the synthetic demo tile URL and answer them with
 * rendered elevation tiles. Install after installTileProvider() so demo tiles
 * are handled here first and everything else passes through untouched.
 */
export function installTerrainDemoTileProvider(): void {
  if (interceptorInstalled) return;
  interceptorInstalled = true;
  const originalFetch = window.fetch.bind(window);
  window.fetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const url =
      typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    const match = DEMO_TILE_PATTERN.exec(url);
    if (!match) return originalFetch(input, init);
    const z = Math.min(TERRAIN_DEMO_LEVELS, Number(match[1]));
    const y = Number(match[2]);
    const x = Number(match[3]);
    const key = `${z}/${x}/${y}`;
    let pending = tileCache.get(key);
    if (!pending) {
      pending = fetchAndRenderTile(z, x, y).catch(() => fallbackTileBlob());
      if (tileCache.size >= TILE_CACHE_LIMIT) {
        const oldest = tileCache.keys().next().value;
        if (oldest) tileCache.delete(oldest);
      }
      tileCache.set(key, pending);
    }
    const blob = await pending;
    return new Response(blob, {
      status: 200,
      headers: { "Content-Type": "image/png" },
    });
  };
}
