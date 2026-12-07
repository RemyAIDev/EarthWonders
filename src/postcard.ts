import type { Wonder } from "./wonders";
import { getCategoryFullLabel, getLocaleMeta, getLocalizedWonder, getWonderDisplayName, t } from "./i18n";

export interface PostcardCaptureOptions {
  wonder: Wonder;
  glCanvas: HTMLCanvasElement;
  solarTimeText: string;
  isWireframe?: boolean;
  isNight?: boolean;
}

/**
 * Format latitude/longitude as a standard geodetic coordinate string (e.g. 48°53'34"N · 2°14'09"E).
 */
function drawFittedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  baseSize: number,
  minSize: number,
  fontWeight: string,
  fontFamily: string,
): void {
  let size = baseSize;
  ctx.font = `${fontWeight} ${size}px ${fontFamily}`;
  while (size > minSize && ctx.measureText(text).width > maxWidth) {
    size -= 1;
    ctx.font = `${fontWeight} ${size}px ${fontFamily}`;
  }
  ctx.fillText(text, x, y, maxWidth);
}

export function formatCoordinates(lat: number, lon: number): string {
  const latDir = lat >= 0 ? "N" : "S";
  const lonDir = lon >= 0 ? "E" : "W";
  const absLat = Math.abs(lat);
  const absLon = Math.abs(lon);

  const latDeg = Math.floor(absLat);
  const latMin = Math.floor((absLat - latDeg) * 60);
  const latSec = Math.round(((absLat - latDeg) * 60 - latMin) * 60);

  const lonDeg = Math.floor(absLon);
  const lonMin = Math.floor((absLon - lonDeg) * 60);
  const lonSec = Math.round(((absLon - lonDeg) * 60 - lonMin) * 60);

  return `${latDeg}°${latMin.toString().padStart(2, "0")}'${latSec.toString().padStart(2, "0")}"${latDir} · ${lonDeg}°${lonMin.toString().padStart(2, "0")}'${lonSec.toString().padStart(2, "0")}"${lonDir}`;
}

/**
 * Composite and render a minimalist museum-poster / Polaroid-style travel postcard.
 */
export function generatePostcard(options: PostcardCaptureOptions): HTMLCanvasElement {
  const { wonder, glCanvas, solarTimeText, isWireframe, isNight } = options;

  const cardW = 1280;
  const cardH = 880;
  const padding = 36;
  const photoH = 670;
  const photoW = cardW - padding * 2; // 1208px

  const canvas = document.createElement("canvas");
  canvas.width = cardW;
  canvas.height = cardH;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;

  // 1. Matte dark card background and refined metallic border
  const bgGrad = ctx.createLinearGradient(0, 0, 0, cardH);
  bgGrad.addColorStop(0, "#0d1322");
  bgGrad.addColorStop(1, "#070a12");
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, cardW, cardH);

  // Subtle outer frame highlight
  ctx.strokeStyle = "rgba(56, 189, 248, 0.22)";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(10, 10, cardW - 20, cardH - 20);

  ctx.strokeStyle = "rgba(255, 255, 255, 0.06)";
  ctx.lineWidth = 1;
  ctx.strokeRect(16, 16, cardW - 32, cardH - 32);

  // 2. Draw 3D rendered viewport image (cover fill)
  const srcW = glCanvas.width || 1;
  const srcH = glCanvas.height || 1;
  const srcAspect = srcW / srcH;
  const dstAspect = photoW / photoH;

  let sX = 0, sY = 0, sW = srcW, sH = srcH;
  if (srcAspect > dstAspect) {
    sW = srcH * dstAspect;
    sX = (srcW - sW) / 2;
  } else {
    sH = srcW / dstAspect;
    sY = (srcH - sH) / 2;
  }

  // Outer image drop shadow
  ctx.save();
  ctx.shadowColor = "rgba(0, 0, 0, 0.55)";
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  ctx.fillStyle = "#000000";
  ctx.fillRect(padding, padding, photoW, photoH);
  ctx.restore();

  // Draw viewport frame
  try {
    ctx.drawImage(glCanvas, sX, sY, sW, sH, padding, padding, photoW, photoH);
  } catch {
    // Fallback solid black fill
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(padding, padding, photoW, photoH);
  }

  // Gold image frame line and corner crop marks
  ctx.strokeStyle = "rgba(255, 255, 255, 0.18)";
  ctx.lineWidth = 1;
  ctx.strokeRect(padding, padding, photoW, photoH);

  // Four-corner L-shaped frame marks
  ctx.strokeStyle = "rgba(56, 189, 248, 0.85)";
  ctx.lineWidth = 2;
  const cornerSize = 14;
  // Top-left
  ctx.beginPath();
  ctx.moveTo(padding + cornerSize, padding);
  ctx.lineTo(padding, padding);
  ctx.lineTo(padding, padding + cornerSize);
  ctx.stroke();
  // Top-right
  ctx.beginPath();
  ctx.moveTo(padding + photoW - cornerSize, padding);
  ctx.lineTo(padding + photoW, padding);
  ctx.lineTo(padding + photoW, padding + cornerSize);
  ctx.stroke();
  // Bottom-left
  ctx.beginPath();
  ctx.moveTo(padding, padding + photoH - cornerSize);
  ctx.lineTo(padding, padding + photoH);
  ctx.lineTo(padding + cornerSize, padding + photoH);
  ctx.stroke();
  // Bottom-right
  ctx.beginPath();
  ctx.moveTo(padding + photoW - cornerSize, padding + photoH);
  ctx.lineTo(padding + photoW, padding + photoH);
  ctx.lineTo(padding + photoW, padding + photoH - cornerSize);
  ctx.stroke();

  // 3. Subtle bottom-right image watermark
  ctx.font = "11px sans-serif";
  ctx.fillStyle = "rgba(255, 255, 255, 0.45)";
  ctx.textAlign = "right";
  ctx.fillText("TELLUX 3D ENGINE · PROCEDURAL ARCHITECTURE", padding + photoW - 12, padding + photoH - 12);

  // 4. Bottom typography area (starting at y = 744)
  const textStartY = 744;

  const localeMeta = getLocaleMeta();
  const leftMaxWidth = cardW - padding * 2 - 220;

  // Left primary info
  // A. Category pill
  const catText = getCategoryFullLabel(wonder.category);
  ctx.font = `bold 12px ${localeMeta.fontStack}`;
  ctx.textAlign = "left";
  ctx.fillStyle = "#38bdf8";
  ctx.fillText(catText.toUpperCase(), padding, textStartY, leftMaxWidth);

  const locWonder = getLocalizedWonder(wonder);
  // B. Landmark title (auto-shrink font to fit width so long EN/JA names don't collide with the right stamp)
  ctx.fillStyle = "#f8fafc";
  drawFittedText(
    ctx,
    locWonder.name,
    padding,
    textStartY + 38,
    leftMaxWidth,
    32,
    20,
    "bold",
    localeMeta.fontStack,
  );

  // C. Subtitle and era
  ctx.fillStyle = "#94a3b8";
  drawFittedText(
    ctx,
    locWonder.secondaryName ? `${locWonder.secondaryName.toUpperCase()} · ${locWonder.completed}` : locWonder.completed,
    padding,
    textStartY + 64,
    leftMaxWidth,
    14,
    11,
    "normal",
    localeMeta.fontStack,
  );

  // D. Coordinates and location
  const coordStr = formatCoordinates(wonder.latitude, wonder.longitude);
  ctx.font = "13px 'SF Mono', Consolas, monospace";
  ctx.fillStyle = "#38bdf8";
  ctx.fillText(`📍 ${coordStr}  |  ${locWonder.place}`, padding, textStartY + 88, leftMaxWidth);

  // Right badge and mode stamp
  const rightX = cardW - padding;

  // Mode and lighting indicator tag
  let modeBadge = isWireframe
    ? t("postcard.modeWireframe")
    : isNight
      ? t("postcard.modeNight")
      : t("postcard.modeDay");
  if (solarTimeText && !isWireframe) {
    modeBadge += ` · ${solarTimeText}`;
  }

  ctx.font = "12px sans-serif";
  ctx.textAlign = "right";
  ctx.fillStyle = "#e2e8f0";
  ctx.fillText(modeBadge, rightX, textStartY + 6);

  // Circular brand emblem stamp
  const stampCenterX = rightX - 55;
  const stampCenterY = textStartY + 58;
  const stampR = 34;

  ctx.strokeStyle = "rgba(56, 189, 248, 0.45)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(stampCenterX, stampCenterY, stampR, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = "rgba(56, 189, 248, 0.2)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(stampCenterX, stampCenterY, stampR - 4, 0, Math.PI * 2);
  ctx.stroke();

  ctx.font = "bold 9px sans-serif";
  ctx.fillStyle = "rgba(56, 189, 248, 0.85)";
  ctx.textAlign = "center";
  ctx.fillText("EARTH WONDERS", stampCenterX, stampCenterY - 10);
  ctx.font = "8px monospace";
  ctx.fillStyle = "#94a3b8";
  ctx.fillText("TELLUX 3D", stampCenterX, stampCenterY + 4);
  ctx.font = "bold 8px sans-serif";
  ctx.fillStyle = "#38bdf8";
  ctx.fillText("OFFICIAL", stampCenterX, stampCenterY + 16);

  // Index stamp (e.g. INDEX #18)
  ctx.font = "bold 13px monospace";
  ctx.fillStyle = "rgba(255, 255, 255, 0.8)";
  ctx.textAlign = "right";
  ctx.fillText(`INDEX #${wonder.index.toString().padStart(2, "0")}`, rightX - 110, textStartY + 58);

  return canvas;
}

export function isPostcardModalOpen(): boolean {
  return document.getElementById("postcard-modal")?.classList.contains("visible") ?? false;
}

export function closePostcardModal(): boolean {
  const modal = document.getElementById("postcard-modal");
  if (modal?.classList.contains("visible")) {
    modal.classList.remove("visible");
    modal.remove?.();
    return true;
  }
  return false;
}

/**
 * Open the postcard preview and download modal.
 */
export function showPostcardModal(canvas: HTMLCanvasElement, wonder: Wonder) {
  let modal = document.getElementById("postcard-modal");
  if (!modal) {
    modal = document.createElement("div");
    modal.id = "postcard-modal";
    modal.className = "postcard-modal";
    modal.innerHTML = `
      <div class="postcard-backdrop"></div>
      <div class="postcard-dialog" role="dialog" aria-labelledby="postcard-title">
        <header class="postcard-dialog-header">
          <div class="postcard-title-wrap">
            <span class="postcard-icon">📷</span>
            <h3 id="postcard-title" class="postcard-dialog-title">${t("postcard.dialogTitle")}</h3>
          </div>
          <button id="btn-postcard-close" class="postcard-dialog-close" type="button" aria-label="${t("postcard.close")}">✕</button>
        </header>
        <div class="postcard-preview-container">
          <img id="postcard-preview-img" class="postcard-preview-img" alt="${t("postcard.previewAlt")}" />
        </div>
        <footer class="postcard-dialog-actions">
          <button id="btn-postcard-download" class="postcard-download-btn" type="button">
            ${t("postcard.download")}
          </button>
          <button id="btn-postcard-dismiss" class="postcard-cancel-btn" type="button">
            ${t("postcard.continue")}
          </button>
        </footer>
      </div>
    `;
    document.body.appendChild(modal);

    const closeHandler = () => {
      closePostcardModal();
    };
    modal.querySelector(".postcard-backdrop")?.addEventListener("click", closeHandler);
    document.getElementById("btn-postcard-close")?.addEventListener("click", closeHandler);
    document.getElementById("btn-postcard-dismiss")?.addEventListener("click", closeHandler);
  }

  const previewImg = document.getElementById("postcard-preview-img") as HTMLImageElement | null;
  const dataUrl = canvas.toDataURL("image/png");
  if (previewImg) {
    previewImg.src = dataUrl;
  }

  const downloadBtn = document.getElementById("btn-postcard-download");
  if (downloadBtn) {
    downloadBtn.onclick = () => {
      const link = document.createElement("a");
      const cleanName = getWonderDisplayName(wonder).replace(/\s+/g, "_");
      const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, "");
      link.download = `${t("postcard.filenamePrefix")}_${cleanName}_${dateStr}.png`;
      link.href = dataUrl;
      link.click();
    };
  }

  modal.classList.add("visible");
}
