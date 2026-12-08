#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";

const rawId = process.argv[2]?.trim();
const ID_RE = /^[a-z0-9][a-z0-9-]{1,47}$/;

if (!rawId || !ID_RE.test(rawId)) {
  console.error("Usage: npm run new-landmark -- <landmark-id>");
  console.error("  <landmark-id> must be lowercase alphanumeric + hyphens (2–48 chars), e.g. 'big-ben' or 'sagrada-west'.");
  process.exit(1);
}

const repoRoot = process.cwd();
const builtinPath = path.join(repoRoot, "src", "landmarks", `${rawId}.ts`);
const packDir = path.join(repoRoot, "src", "landmarks", "packs", rawId);

if (fs.existsSync(builtinPath) || fs.existsSync(packDir)) {
  console.error(`Error: Landmark "${rawId}" already exists.`);
  process.exit(1);
}

const titleCase = rawId
  .split("-")
  .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
  .join(" ");

fs.mkdirSync(packDir, { recursive: true });

const manifestContent = `import { defineLandmarkPack } from "../../packTypes";

export default defineLandmarkPack({
  id: "${rawId}",
  category: "skyline", // "ancient" | "megastructure" | "skyline" | "infrastructure" | "scifi"
  color: "#6cb4ff",
  // Replace with real-world WGS84 coordinates (longitude, latitude)
  longitude: 0.0,
  latitude: 51.5,
  // Initial globe flight camera parameters (meters & degrees)
  flyDistance: 220,
  flyHeading: 35,
  flyPitch: -24,
  flyDuration: 2.2,
  labelHeight: 65,
  lookHeight: 25,
  // True bearing (degrees) of local +Z: 0 = North (+Z=N, -Z=S, +X=W, -X=E); set 180 for +X=E, +Z=S
  modelHeading: 0,
  hasInspection: true,
  author: {
    name: "Your Name or GitHub Handle",
    url: "https://github.com/your-handle",
  },
  // English (en) is the only required locale; zh-CN and ja are optional and fall back to English.
  locales: {
    en: {
      name: "${titleCase}",
      place: "City, Country",
      completed: "YYYY",
      blurb: "A concise 1-2 sentence architectural introduction describing the landmark's scale, engineering, and significance.",
      specs: {
        Height: "50 m",
        Material: "Steel & Glass",
        Architect: "Architect Name",
      },
    },
    // Optional Simplified Chinese translation:
    // "zh-CN": {
    //   name: "中文名称",
    //   place: "国家 · 城市",
    //   completed: "YYYY 年",
    //   blurb: "中文建筑简介...",
    //   specs: { "建筑高度": "50 米" },
    // },
    // Optional Japanese translation:
    // ja: {
    //   name: "日本語名",
    //   place: "国・都市",
    //   completed: "YYYY年",
    //   blurb: "日本語の建築紹介...",
    //   specs: { "高さ": "50 m" },
    // },
  },
  // Optional real-world reference photo (must include an open license such as CC BY-SA / CC0 / Public Domain):
  // photo: {
  //   image: "/photos/${rawId}.jpg",
  //   page: "https://commons.wikimedia.org/wiki/File:Your_File.jpg",
  //   credit: "Photo: Author Name / Wikimedia Commons · CC BY-SA 4.0",
  //   alt: "${titleCase} real-world photograph",
  // },
  hotspots: [
    {
      id: "${rawId}-crown",
      category: "wonder", // "wonder" | "engineering" | "history" | "secret" | "archaeology" | "military"
      position: [0, 48, 0],
      focusDistance: 65,
      focusHeading: 35,
      focusPitch: -18,
      locales: {
        en: {
          name: "Signature Crown",
          summary: "Short one-line highlight shown on the hotspot card.",
          description: "Detailed architectural and engineering explanation of this feature.",
          funFact: "An interesting historical or structural trivia note.",
        },
      },
    },
  ],
});
`;

const modelContent = `import * as THREE from "three";
import { box, cyl, stone } from "../../_shared";
import type { SurfaceKit } from "../../../surfaces";

/**
 * Procedural 3D model for ${titleCase}.
 * Coordinate conventions:
 * - Scale: 1 unit = 1 meter (1:1 real-world scale)
 * - Axes: Right-handed Y-up, ground plane at y = 0. When modelHeading = 0: +Z = North, -Z = South, +X = West, -X = East (for modelHeading = H, +Z points to bearing H and +X to H - 90°)
 * - Materials: Use SurfaceKit textures or procedural CanvasTextures; keep mobile triangle budget <= 250k.
 */
export default function createLandmark(_kit: SurfaceKit): THREE.Group {
  const root = new THREE.Group();

  const plinthMat = stone(0xc8c0b4, 0.88);
  const facadeMat = new THREE.MeshStandardMaterial({ color: 0x4b749f, roughness: 0.2, metalness: 0.55 });
  const frameMat = stone(0x9aa6b2, 0.35, 0.65);
  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0xffe4a8,
    emissive: 0x000000,
    emissiveIntensity: 0,
    roughness: 0.3,
    metalness: 0.1,
  });

  // 1. Podium base resting on y = 0
  box(root, plinthMat, 28, 6, 28, 0, 3, 0);

  // 2. Main tower shaft
  box(root, facadeMat, 18, 40, 18, 0, 26, 0);

  // 3. Structural corner ribs & crown ring
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      box(root, frameMat, 1.2, 42, 1.2, sx * 9.2, 27, sz * 9.2);
    }
  }
  cyl(root, beaconMat, 3.2, 3.2, 4, 0, 48, 0, 24);

  // Night mode lifecycle hook (required when hasInspection !== false)
  root.userData.setNightMode = (isNight: boolean) => {
    facadeMat.emissive.setHex(isNight ? 0x2a4566 : 0x000000);
    facadeMat.emissiveIntensity = isNight ? 0.45 : 0;
    beaconMat.emissive.setHex(isNight ? 0xffc864 : 0x000000);
    beaconMat.emissiveIntensity = isNight ? 1.8 : 0;
  };

  // Optional per-frame animation hook:
  // root.userData.updateAnimation = (dt: number, isNight: boolean) => { ... };

  return root;
}
`;

fs.writeFileSync(path.join(packDir, "manifest.ts"), manifestContent, "utf8");
fs.writeFileSync(path.join(packDir, "model.ts"), modelContent, "utf8");

console.log(`Created self-contained landmark pack at src/landmarks/packs/${rawId}/`);
console.log("  - manifest.ts (metadata, coordinates, locales, hotspots, optional photo)");
console.log("  - model.ts    (1:1 meter-scale Three.js builder + night-mode hook)");
console.log("");
console.log("Next steps:");
console.log("  1. Start dev server: npm run dev");
console.log(`  2. Preview daytime:  http://localhost:5173/preview.html?id=${rawId}&time=day`);
console.log(`  3. Preview night:    http://localhost:5173/preview.html?id=${rawId}&time=night`);
console.log("  4. Run test suite:   npm test && npm run build");
