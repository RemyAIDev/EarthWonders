/**
 * Smart Cascading Tile Loader & Fast Tile Fallback Resampler
 *
 * Core goals:
 * 1. Resolve ArcGIS placeholder tiles or 404s in remote mountain/ocean regions (e.g. Machu Picchu).
 * 2. Eliminate permanent black holes on distant horizon tiles caused by timeouts, HTTP 429/5xx throttling, network jitter, or missing low zooms (z <= 10).
 *
 * Performance architecture:
 * 1. Zero-overhead Pass-through:
 *    Normal HD satellite tiles (HTTP 200, non-text error page, Content-Length > 3500 bytes) return the native Response untouched,
 *    using native browser streaming and disk cache.
 * 2. Bounded Timeout & Transient Retry:
 *    Attach an independent AbortController timeout to external tile requests (preventing hung connections from occupying 4/25 concurrency slots),
 *    retry once after a short backoff on timeout, network error, or 408/429/5xx, then immediately fall back to ancestor resampling.
 * 3. Full-range Coalesced Ancestor Reuse:
 *    For any zoom z >= 1 (not just z >= 10), coalesce fetches for the nearest valid ancestor tile and resample to 256x256 JPEG,
 *    reusing LRU-cached decoded bitmaps to eliminate blank gaps and prevent DataCache from locking on rejected Promises.
 */

export interface TileCoords {
  baseUrl: string;
  z: number;
  y: number;
  x: number;
  search: string;
}

export interface TileProviderOptions {
  /** Timeout (ms) for a single external tile fetch (default 9000ms) */
  timeoutMs?: number;
  /** Fast retry count for transient network errors or HTTP 408/429/5xx (default 1) */
  retryCount?: number;
  /** Base retry backoff delay in ms (default 280ms) */
  retryDelayMs?: number;
  /** Optional custom resample callback (for injection in headless unit tests) */
  resampleTile?: (coords: TileCoords, originalFetch: typeof fetch, signal: AbortSignal | null) => Promise<ArrayBuffer | null>;
}

const TILE_URL_PATTERN = /(https?:\/\/[^\/]+(?:\/[^\/]+)*\/tile\/)(\d+)\/(\d+)\/(\d+)(\?.*)?$/i;

const DEFAULT_TILE_TIMEOUT_MS = 9000;
const DEFAULT_TRANSIENT_RETRIES = 1;
const DEFAULT_RETRY_DELAY_MS = 280;

// Cache decoded parent satellite bitmaps for instant resampling of sibling child tiles (LRU-bounded to cap memory)
const MAX_PARENT_BITMAP_CACHE = 96;
const parentBitmapCache = new Map<string, ImageBitmap>();
const inFlightParentFetches = new Map<string, Promise<ImageBitmap | null>>();

function setParentBitmapCache(key: string, bitmap: ImageBitmap): void {
  if (parentBitmapCache.has(key)) {
    parentBitmapCache.delete(key);
  } else if (parentBitmapCache.size >= MAX_PARENT_BITMAP_CACHE) {
    const oldestKey = parentBitmapCache.keys().next().value;
    if (oldestKey !== undefined) {
      const oldestBitmap = parentBitmapCache.get(oldestKey);
      parentBitmapCache.delete(oldestKey);
      oldestBitmap?.close?.();
    }
  }
  parentBitmapCache.set(key, bitmap);
}

export function clearParentBitmapCache(): void {
  for (const bitmap of parentBitmapCache.values()) {
    bitmap?.close?.();
  }
  parentBitmapCache.clear();
  inFlightParentFetches.clear();
}

export function parseTileUrl(url: string): TileCoords | null {
  const match = url.match(TILE_URL_PATTERN);
  if (!match) return null;
  return {
    baseUrl: match[1],
    z: parseInt(match[2], 10),
    y: parseInt(match[3], 10),
    x: parseInt(match[4], 10),
    search: match[5] ?? "",
  };
}

export function makeTileUrl(baseUrl: string, z: number, y: number, x: number, search = ""): string {
  return `${baseUrl}${z}/${y}/${x}${search}`;
}

function coordKey(baseUrl: string, z: number, y: number, x: number): string {
  return `${baseUrl}${z}/${y}/${x}`;
}

// Known exact byte sizes of placeholder tiles
const PLACEHOLDER_EXACT_SIZES = new Set([2521, 1033, 2419, 2568, 2816]);

/**
 * Fast 32-bit FNV-1a hash, replacing a bulky legacy MD5 implementation.
 */
export function fastHash32(buffer: ArrayBuffer): number {
  const bytes = new Uint8Array(buffer);
  let hash = 0x811c9dc5;
  for (let i = 0; i < bytes.length; i++) {
    hash ^= bytes[i];
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

/**
 * Check whether tile bytes match a known ArcGIS missing-data placeholder or empty payload.
 */
export function isPlaceholderTile(buffer: ArrayBuffer): boolean {
  const byteLen = buffer.byteLength;
  if (byteLen === 0 || PLACEHOLDER_EXACT_SIZES.has(byteLen)) {
    return true;
  }
  if (byteLen <= 3500) {
    const text = new TextDecoder("latin1").decode(new Uint8Array(buffer, 0, Math.min(byteLen, 1024)));
    if (
      text.includes("not yet available") ||
      text.includes("Map data not yet") ||
      text.includes("No Data Available")
    ) {
      return true;
    }
  }
  return false;
}

export function isNonImageContentType(contentType: string | null | undefined): boolean {
  if (!contentType) return false;
  const lower = contentType.toLowerCase();
  return (
    lower.includes("text/") ||
    lower.includes("application/json") ||
    lower.includes("application/xml") ||
    lower.includes("application/xhtml")
  );
}

function isErrorPayloadText(buffer: ArrayBuffer): boolean {
  if (buffer.byteLength === 0 || buffer.byteLength > 3500) return false;
  const sample = new TextDecoder("latin1")
    .decode(new Uint8Array(buffer, 0, Math.min(buffer.byteLength, 256)))
    .trimStart()
    .toLowerCase();
  return (
    sample.startsWith("<html") ||
    sample.startsWith("<!doctype") ||
    sample.startsWith("<?xml") ||
    sample.startsWith('{"error"')
  );
}

export function shouldRetryTileStatus(status: number): boolean {
  return status === 408 || status === 425 || status === 429 || status >= 500;
}

/**
 * Build ancestor zoom fallback order (covering high, mid, and low levels down to z >= 1 so z <= 10 horizon tiles still have fallback).
 */
export function buildFallbackLevels(z: number): number[] {
  if (!Number.isFinite(z) || z <= 0) return [];

  const candidates =
    z > 16
      ? [16, 15, 14, 12]
      : [z - 1, z - 2, z - 3, z - 5];

  const unique: number[] = [];
  for (const lvl of candidates) {
    if (lvl >= 0 && lvl < z && !unique.includes(lvl)) {
      unique.push(lvl);
    }
  }
  return unique;
}

function createAbortError(): DOMException {
  return new DOMException("The user aborted a request.", "AbortError");
}

function createTimeoutError(timeoutMs: number): Error {
  const err = new Error(`Tile fetch timed out after ${timeoutMs}ms`);
  err.name = "TimeoutError";
  return err;
}

function sleepWithSignal(ms: number, signal: AbortSignal | null | undefined): Promise<void> {
  if (signal?.aborted) return Promise.reject(createAbortError());
  if (ms <= 0) return Promise.resolve();

  return new Promise((resolve, reject) => {
    const onAbort = () => {
      clearTimeout(timer);
      reject(createAbortError());
    };
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

async function fetchOnceWithTimeout(
  originalFetch: typeof fetch,
  input: RequestInfo | URL,
  init: RequestInit | undefined,
  callerSignal: AbortSignal | null | undefined,
  timeoutMs: number,
): Promise<Response> {
  if (callerSignal?.aborted) {
    throw createAbortError();
  }

  const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
  let timedOut = false;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const onCallerAbort = () => {
    controller?.abort();
  };

  if (controller) {
    callerSignal?.addEventListener("abort", onCallerAbort, { once: true });
    if (timeoutMs > 0 && Number.isFinite(timeoutMs)) {
      timer = setTimeout(() => {
        timedOut = true;
        controller.abort();
      }, timeoutMs);
    }
  }

  try {
    const nextInit: RequestInit = controller
      ? { ...(init ?? {}), signal: controller.signal }
      : (init ?? {});
    return await originalFetch(input, nextInit);
  } catch (err) {
    if (callerSignal?.aborted) {
      throw createAbortError();
    }
    if (timedOut) {
      throw createTimeoutError(timeoutMs);
    }
    throw err;
  } finally {
    if (timer !== undefined) clearTimeout(timer);
    callerSignal?.removeEventListener("abort", onCallerAbort);
  }
}

/**
 * Fetch a decoded bitmap for an ancestor tile (with in-memory LRU cache and in-flight request coalescing).
 */
async function getAncestorBitmap(
  baseUrl: string,
  z: number,
  y: number,
  x: number,
  search: string,
  originalFetch: typeof fetch,
  timeoutMs: number,
): Promise<ImageBitmap | null> {
  const key = coordKey(baseUrl, z, y, x);
  const cached = parentBitmapCache.get(key);
  if (cached) {
    parentBitmapCache.delete(key);
    parentBitmapCache.set(key, cached);
    return cached;
  }

  const inFlight = inFlightParentFetches.get(key);
  if (inFlight) return inFlight;

  const fetchPromise = (async () => {
    try {
      const url = makeTileUrl(baseUrl, z, y, x, search);
      const res = await fetchOnceWithTimeout(originalFetch, url, undefined, null, timeoutMs);
      if (res.status !== 200 || isNonImageContentType(res.headers.get("content-type"))) {
        return null;
      }
      const buf = await res.arrayBuffer();
      if (isPlaceholderTile(buf)) return null;

      const mime = res.headers.get("content-type")?.split(";")[0]?.trim() || "image/jpeg";
      const blob = new Blob([buf], { type: mime });
      const bitmap = await createImageBitmap(blob, {
        premultiplyAlpha: "none",
        colorSpaceConversion: "none",
      });
      setParentBitmapCache(key, bitmap);
      return bitmap;
    } catch {
      return null;
    } finally {
      inFlightParentFetches.delete(key);
    }
  })();

  inFlightParentFetches.set(key, fetchPromise);
  return fetchPromise;
}

let supportsOffscreenCanvas2D: boolean | null = null;
function checkOffscreenCanvas2DSupport(): boolean {
  if (supportsOffscreenCanvas2D !== null) return supportsOffscreenCanvas2D;
  try {
    if (typeof OffscreenCanvas !== "undefined") {
      const testCanvas = new OffscreenCanvas(1, 1);
      supportsOffscreenCanvas2D = Boolean(testCanvas.getContext("2d"));
      return supportsOffscreenCanvas2D;
    }
  } catch {
    // ignore
  }
  supportsOffscreenCanvas2D = false;
  return false;
}

/**
 * Crop the target quadtree quadrant from an ancestor bitmap and upscale-resample into a 256x256 tile.
 */
async function resampleFromBitmap(
  ancestorBitmap: ImageBitmap,
  childZ: number,
  childY: number,
  childX: number,
  ancestorZ: number,
): Promise<ArrayBuffer> {
  const depth = childZ - ancestorZ;
  const scale = 2 ** depth;
  const subW = ancestorBitmap.width / scale;
  const subH = ancestorBitmap.height / scale;
  const subX = (childX % scale) * subW;
  const subY = (childY % scale) * subH;

  const useOffscreen = checkOffscreenCanvas2DSupport();
  const canvas = useOffscreen ? new OffscreenCanvas(256, 256) : document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d") as CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D | null;
  if (!ctx) throw new Error("Canvas context failed");

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(ancestorBitmap, subX, subY, subW, subH, 0, 0, 256, 256);

  if (useOffscreen && "convertToBlob" in canvas) {
    const blob = await (canvas as OffscreenCanvas).convertToBlob({
      type: "image/jpeg",
      quality: 0.88,
    });
    return await blob.arrayBuffer();
  }

  return new Promise<ArrayBuffer>((resolve, reject) => {
    (canvas as HTMLCanvasElement).toBlob(
      (b) => (b ? b.arrayBuffer().then(resolve, reject) : reject(new Error("toBlob failed"))),
      "image/jpeg",
      0.88,
    );
  });
}

/**
 * For missing, placeholder, or failed tiles, check cached ancestor bitmaps first (0ms), then fetch and resample up the zoom chain.
 */
async function synthesizeFallbackTile(
  coords: TileCoords,
  originalFetch: typeof fetch,
  signal: AbortSignal | null | undefined,
  timeoutMs: number,
): Promise<ArrayBuffer | null> {
  const { baseUrl, z, y, x, search } = coords;

  // 1. Check whether any nearby ancestor bitmap is already cached in memory (0ms zero-network fallback)
  const minCachedAncestor = Math.max(0, z - 6);
  for (let pz = z - 1; pz >= minCachedAncestor; pz--) {
    if (signal?.aborted) return null;
    const scale = 2 ** (z - pz);
    const px = Math.floor(x / scale);
    const py = Math.floor(y / scale);
    const cached = parentBitmapCache.get(coordKey(baseUrl, pz, py, px));
    if (cached) {
      parentBitmapCache.delete(coordKey(baseUrl, pz, py, px));
      parentBitmapCache.set(coordKey(baseUrl, pz, py, px), cached);
      try {
        return await resampleFromBitmap(cached, z, y, x, pz);
      } catch {
        // fallback to network fetch below
      }
    }
  }

  // 2. Try fetching and decoding progressively coarser ancestor zooms
  const targetLevels = buildFallbackLevels(z);
  for (const pz of targetLevels) {
    if (signal?.aborted) return null;
    const scale = 2 ** (z - pz);
    const px = Math.floor(x / scale);
    const py = Math.floor(y / scale);

    const ancestor = await getAncestorBitmap(baseUrl, pz, py, px, search, originalFetch, timeoutMs);
    if (ancestor && !signal?.aborted) {
      try {
        return await resampleFromBitmap(ancestor, z, y, x, pz);
      } catch {
        // Continue trying the next coarser zoom level
      }
    }
  }

  return null;
}

/**
 * Create a fetch handler with timeout control, short-backoff retry, and full-range ancestor resampling (injectable for tests).
 */
export function createTileFetchHandler(
  originalFetch: typeof fetch,
  options: TileProviderOptions = {},
): typeof fetch {
  const timeoutMs = options.timeoutMs ?? DEFAULT_TILE_TIMEOUT_MS;
  const retryCount = Math.max(0, options.retryCount ?? DEFAULT_TRANSIENT_RETRIES);
  const retryDelayMs = Math.max(0, options.retryDelayMs ?? DEFAULT_RETRY_DELAY_MS);
  const resampleFn = options.resampleTile;

  return async function (input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
    const url =
      typeof input === "string"
        ? input
        : input instanceof URL
          ? input.href
          : (input as Request).url;

    const coords = parseTileUrl(url);
    if (!coords) {
      return originalFetch(input, init);
    }

    const signal = init?.signal ?? (typeof Request !== "undefined" && input instanceof Request ? input.signal : null);
    if (signal?.aborted) {
      throw createAbortError();
    }

    let lastRes: Response | null = null;
    let rawBuf: ArrayBuffer | null = null;
    let lastError: unknown = null;

    for (let attempt = 0; attempt <= retryCount; attempt++) {
      try {
        const res = await fetchOnceWithTimeout(originalFetch, input, init, signal, timeoutMs);
        lastRes = res;

        if (res.status === 200) {
          const contentType = res.headers.get("content-type");
          const lenHeader = res.headers.get("content-length");
          const len = lenHeader ? parseInt(lenHeader, 10) : 0;

          // (A) Zero-copy pass-through for normal HD satellite imagery
          if (len > 3500 && !isNonImageContentType(contentType)) {
            return res;
          }

          // (B) Inspect body of small or unknown-length responses to catch placeholders and HTTP 200 text/JSON error pages
          rawBuf = await res.arrayBuffer();
          if (
            rawBuf.byteLength > 0 &&
            !isNonImageContentType(contentType) &&
            !isPlaceholderTile(rawBuf) &&
            !isErrorPayloadText(rawBuf)
          ) {
            return new Response(rawBuf, {
              status: 200,
              statusText: "OK",
              headers: res.headers,
            });
          }

          // Placeholder or text error page hit: skip retrying the same URL and fall back to ancestor resampling
          break;
        }

        // (C) 404 usually indicates a permanently missing tile; skip retry and go straight to ancestor resampling
        if (res.status === 404) {
          break;
        }

        // (D) Transient server errors (408/425/429/5xx): retry after a short backoff
        if (shouldRetryTileStatus(res.status) && attempt < retryCount) {
          await sleepWithSignal(retryDelayMs * (attempt + 1), signal);
          continue;
        }
        break;
      } catch (err) {
        if ((err instanceof DOMException && err.name === "AbortError") || signal?.aborted) {
          throw createAbortError();
        }
        lastError = err;
        if (attempt < retryCount) {
          await sleepWithSignal(retryDelayMs * (attempt + 1), signal);
          continue;
        }
      }
    }

    if (signal?.aborted) {
      throw createAbortError();
    }

    // Trigger fast ancestor resampling fallback (including z <= 10 low zooms and network/5xx/429 failures)
    const synthesizedBuf = resampleFn
      ? await resampleFn(coords, originalFetch, signal ?? null)
      : await synthesizeFallbackTile(coords, originalFetch, signal, timeoutMs);

    if (synthesizedBuf) {
      return new Response(synthesizedBuf, {
        status: 200,
        statusText: "OK",
        headers: {
          "Content-Type": "image/jpeg",
          "Content-Length": String(synthesizedBuf.byteLength),
          "X-Earth-Wonders-Fallback": "resampled",
        },
      });
    }

    if (lastRes && (lastRes.status === 404 || rawBuf !== null)) {
      return rawBuf !== null
        ? new Response(rawBuf, {
            status: lastRes.status,
            statusText: lastRes.statusText,
            headers: lastRes.headers,
          })
        : lastRes;
    }

    if (lastError !== null) {
      throw lastError;
    }
    throw new Error(`Failed to load tile (${lastRes?.status ?? "unknown"}): ${url}`);
  };
}

let providerInstalled = false;

/**
 * Install the smart tile provider fetch interceptor.
 */
export function installTileProvider(options: TileProviderOptions = {}): void {
  if (providerInstalled || typeof window === "undefined") return;
  providerInstalled = true;

  const originalFetch = window.fetch.bind(window);
  window.fetch = createTileFetchHandler(originalFetch, options);

  console.info("✨ [EarthWonders] 增强版卫星瓦片超时保护、自动重试与全层级重采样层已就绪。");
}
