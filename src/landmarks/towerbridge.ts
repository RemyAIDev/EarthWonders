import * as THREE from "three";
import { type SurfaceKit } from "../surfaces";
import { box, cyl, stone } from "./_shared";

/**
 * Normalizes ExtrudeGeometry UVs to world scale to prevent texture stretching or tiling distortion.
 */
function scaleWorldUvs(geo: THREE.BufferGeometry, metersPerTile: number): void {
  const uv = geo.attributes.uv as THREE.BufferAttribute | undefined;
  if (!uv) return;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, uv.getX(i) / metersPerTile, uv.getY(i) / metersPerTile);
  }
  uv.needsUpdate = true;
}

/**
 * Open Gothic pointed-arch stone portal wall (flanking piers + upper pointed-arch spandrel; roadway passes cleanly underneath).
 */
function gothicArchPortalGeo(
  width: number,
  height: number,
  depth: number,
  pierW: number,
  springY: number,
  apexY: number,
): THREE.BufferGeometry {
  const halfW = width / 2;
  const openHalfW = Math.max(0.5, halfW - pierW);
  const rise = Math.max(0.5, apexY - springY);

  const shape = new THREE.Shape();
  shape.moveTo(-halfW, 0);
  shape.lineTo(-halfW, height);
  shape.lineTo(halfW, height);
  shape.lineTo(halfW, 0);
  shape.lineTo(openHalfW, 0);
  shape.lineTo(openHalfW, springY);
  shape.quadraticCurveTo(openHalfW * 0.84, springY + rise * 0.72, 0, apexY);
  shape.quadraticCurveTo(-openHalfW * 0.84, springY + rise * 0.72, -openHalfW, springY);
  shape.lineTo(-openHalfW, 0);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: false,
    curveSegments: 18,
  });
  geo.translate(0, 0, -depth / 2);
  scaleWorldUvs(geo, 5.2);
  return geo;
}

/**
 * Procedurally generates Cornish granite / Portland stone masonry albedo and matching bump maps (tower bases, turrets, and pier cladding).
 */
function makePortlandStoneMaps(): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} | null {
  if (typeof document === "undefined") return null;
  const size = 512;
  const cv = document.createElement("canvas");
  cv.width = size;
  cv.height = size;
  const ctx = cv.getContext("2d");

  const bcv = document.createElement("canvas");
  bcv.width = size;
  bcv.height = size;
  const bctx = bcv.getContext("2d");
  if (!ctx || !bctx) return null;

  ctx.fillStyle = "#c0b9ad";
  ctx.fillRect(0, 0, size, size);
  bctx.fillStyle = "#c8c8c8";
  bctx.fillRect(0, 0, size, size);

  const rows = 16;
  const rowH = size / rows;
  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * 32;
    for (let x = -32; x < size + 32; x += 64) {
      const h = ((r * 37 + x * 13) % 13) - 6;
      const base = 190 + h;
      ctx.fillStyle = `rgb(${base + 2},${base - 2},${base - 11})`;
      ctx.fillRect(x + offset + 1, r * rowH + 1, 62, rowH - 2);

      const bv = 198 + Math.round(h * 1.4);
      bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bctx.fillRect(x + offset + 1, r * rowH + 1, 62, rowH - 2);
    }
    ctx.fillStyle = "rgba(88, 82, 74, 0.24)";
    ctx.fillRect(0, r * rowH, size, 1.5);
    bctx.fillStyle = "#484848";
    bctx.fillRect(0, r * rowH, size, 2);
  }

  // Subtle weathering streaks and fine stone grain
  for (let i = 0; i < 420; i++) {
    const px = (i * 97) % size;
    const py = (i * 53) % size;
    const w = 1 + (i % 3);
    ctx.fillStyle = i % 2 === 0 ? "rgba(95,90,82,0.08)" : "rgba(235,230,220,0.08)";
    ctx.fillRect(px, py, w, w);
  }

  const map = new THREE.CanvasTexture(cv);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;

  const bumpMap = new THREE.CanvasTexture(bcv);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  return { map, bumpMap };
}

/**
 * Procedurally generates Victorian Gothic stone facade, nighttime windows, and matching bump maps in authentic Portland stone tones.
 */
function makeGothicStoneMaps(): {
  dayMap: THREE.CanvasTexture;
  nightMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} | null {
  if (typeof document === "undefined") return null;
  const size = 512;

  const makeFace = (night: boolean) => {
    const cv = document.createElement("canvas");
    cv.width = size;
    cv.height = size;
    const ctx = cv.getContext("2d")!;

    ctx.fillStyle = night ? "#1b1712" : "#c1bab0";
    ctx.fillRect(0, 0, size, size);

    // Subtle low-contrast horizontal ashlar mortar courses
    const rows = 24;
    const rowH = size / rows;
    for (let r = 0; r < rows; r++) {
      const offset = (r % 2) * 32;
      for (let x = -32; x < size + 32; x += 64) {
        const v = ((r * 31 + x * 7) % 13) - 6;
        if (!night) {
          const c = 192 + v;
          ctx.fillStyle = `rgb(${c + 3},${c - 1},${c - 10})`;
          ctx.fillRect(x + offset + 1, r * rowH + 1, 62, rowH - 2);
        } else {
          ctx.fillStyle = "rgba(38, 31, 22, 0.55)";
          ctx.fillRect(x + offset + 1, r * rowH + 1, 62, rowH - 2);
        }
      }
      ctx.fillStyle = night ? "rgba(10,8,6,0.45)" : "rgba(96,90,80,0.22)";
      ctx.fillRect(0, r * rowH, size, 1.4);
    }

    // Triple Victorian Gothic pointed-arch lancet windows across four stories
    const floorYs = [72, 188, 304, 412];
    const colXs = [110, 256, 402];
    for (const fy of floorYs) {
      // Inter-story decorative string courses with subtle weathering shadow beneath
      ctx.fillStyle = night ? "#292218" : "#d8d1c4";
      ctx.fillRect(0, fy + 44, size, 8);
      if (!night) {
        ctx.fillStyle = "rgba(74, 70, 64, 0.14)";
        ctx.fillRect(0, fy + 52, size, 6);
      }

      for (const cx of colXs) {
        // Dark Gothic pointed-arch stone surround
        ctx.fillStyle = night ? "#12100d" : "#787268";
        ctx.beginPath();
        ctx.moveTo(cx - 28, fy + 38);
        ctx.lineTo(cx - 28, fy - 6);
        ctx.quadraticCurveTo(cx - 28, fy - 34, cx, fy - 42);
        ctx.quadraticCurveTo(cx + 28, fy - 34, cx + 28, fy - 6);
        ctx.lineTo(cx + 28, fy + 38);
        ctx.closePath();
        ctx.fill();

        // Window glazing (warm gold glow at night / dark blue-gray reflection by day)
        ctx.fillStyle = night ? "#ffbe55" : "#2b3947";
        ctx.beginPath();
        ctx.moveTo(cx - 22, fy + 34);
        ctx.lineTo(cx - 22, fy - 4);
        ctx.quadraticCurveTo(cx - 22, fy - 27, cx, fy - 34);
        ctx.quadraticCurveTo(cx + 22, fy - 27, cx + 22, fy - 4);
        ctx.lineTo(cx + 22, fy + 34);
        ctx.closePath();
        ctx.fill();

        // Gothic mullions and transoms
        ctx.fillStyle = night ? "#3a2812" : "#bdb6a8";
        ctx.fillRect(cx - 2, fy - 34, 4, 68);
        ctx.fillRect(cx - 22, fy + 4, 44, 3);
        ctx.fillRect(cx - 22, fy - 12, 44, 2.5);
      }
    }

    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  };

  // Matching bump map (raised blocks, recessed joints, deep window reveals, subtle mullions, projecting string courses)
  const bcv = document.createElement("canvas");
  bcv.width = size;
  bcv.height = size;
  const bctx = bcv.getContext("2d")!;
  bctx.fillStyle = "#c8c8c8";
  bctx.fillRect(0, 0, size, size);

  const rows = 24;
  const rowH = size / rows;
  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * 32;
    for (let x = -32; x < size + 32; x += 64) {
      const v = ((r * 31 + x * 7) % 11) - 5;
      const bv = 200 + v * 2;
      bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bctx.fillRect(x + offset + 1, r * rowH + 1, 62, rowH - 2);
    }
    bctx.fillStyle = "#525252";
    bctx.fillRect(0, r * rowH, size, 1.8);
  }

  const floorYs = [72, 188, 304, 412];
  const colXs = [110, 256, 402];
  for (const fy of floorYs) {
    bctx.fillStyle = "#f0f0f0";
    bctx.fillRect(0, fy + 44, size, 8);
    for (const cx of colXs) {
      bctx.fillStyle = "#6e6e6e";
      bctx.beginPath();
      bctx.moveTo(cx - 28, fy + 38);
      bctx.lineTo(cx - 28, fy - 6);
      bctx.quadraticCurveTo(cx - 28, fy - 34, cx, fy - 42);
      bctx.quadraticCurveTo(cx + 28, fy - 34, cx + 28, fy - 6);
      bctx.lineTo(cx + 28, fy + 38);
      bctx.closePath();
      bctx.fill();

      bctx.fillStyle = "#222222";
      bctx.beginPath();
      bctx.moveTo(cx - 22, fy + 34);
      bctx.lineTo(cx - 22, fy - 4);
      bctx.quadraticCurveTo(cx - 22, fy - 27, cx, fy - 34);
      bctx.quadraticCurveTo(cx + 22, fy - 27, cx + 22, fy - 4);
      bctx.lineTo(cx + 22, fy + 34);
      bctx.closePath();
      bctx.fill();

      bctx.fillStyle = "#989898";
      bctx.fillRect(cx - 2, fy - 34, 4, 68);
      bctx.fillRect(cx - 22, fy + 4, 44, 3);
      bctx.fillRect(cx - 22, fy - 12, 44, 2.5);
    }
  }

  const bumpMap = new THREE.CanvasTexture(bcv);
  return {
    dayMap: makeFace(false),
    nightMap: makeFace(true),
    bumpMap,
  };
}

/**
 * Tower Bridge (London) — photo-calibrated 1:1 true-scale edition:
 * - True open Gothic pointed-arch roadway portals (gothicArchPortalGeo) with continuous carriageway
 * - Bump-mapped Victorian Portland stone masonry and four-story Gothic lancet windows (keepUv = true)
 * - Signature Victorian sky-teal (#4688a6) steelwork, underslung central bascule arch ribs, 44 m twin high-level glass walkways, and twin suspension chains
 */
export function createTowerBridge(_kit: SurfaceKit): THREE.Group {
  const root = new THREE.Group();

  const gothicMaps = makeGothicStoneMaps();
  const portlandMaps = makePortlandStoneMaps();

  const towerFacadeMat = new THREE.MeshStandardMaterial({
    color: gothicMaps ? 0xffffff : 0xc1bab0,
    map: gothicMaps?.dayMap ?? null,
    bumpMap: gothicMaps?.bumpMap ?? null,
    bumpScale: 0.48,
    emissive: 0x000000,
    emissiveMap: gothicMaps?.nightMap ?? null,
    emissiveIntensity: 0.0,
    roughness: 0.84,
    metalness: 0.04,
  });

  const stoneMain = new THREE.MeshStandardMaterial({
    color: portlandMaps ? 0xf7f4ee : 0xc0b9ad,
    map: portlandMaps?.map ?? null,
    bumpMap: portlandMaps?.bumpMap ?? null,
    bumpScale: 0.36,
    roughness: 0.85,
    metalness: 0.04,
  });
  const stoneTrim = stone(0xdcd6ca, 0.78, 0.04);
  const stoneShadow = stone(0x888176, 0.88, 0.04);
  const pierGranite = stone(0x7c7973, 0.9, 0.05);
  const roofSlate = new THREE.MeshStandardMaterial({
    color: 0x384958,
    roughness: 0.56,
    metalness: 0.22,
  });
  // Heritage Tower Bridge sky-teal blue paint
  const towerBlue = new THREE.MeshStandardMaterial({
    color: 0x4688a6,
    roughness: 0.42,
    metalness: 0.38,
  });
  const bridgeWhite = new THREE.MeshStandardMaterial({
    color: 0xf4f6f9,
    roughness: 0.44,
    metalness: 0.18,
  });
  const goldAccent = new THREE.MeshStandardMaterial({
    color: 0xdcb050,
    roughness: 0.32,
    metalness: 0.76,
  });
  const roadMat = new THREE.MeshStandardMaterial({
    color: 0x353b44,
    roughness: 0.86,
    metalness: 0.08,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x9ecae0,
    roughness: 0.14,
    metalness: 0.12,
    transparent: true,
    opacity: 0.54,
  });

  const walkwayGlowMat = new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.0,
    roughness: 0.25,
  });
  const chainLedMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0x93c5fd,
    emissiveIntensity: 0.0,
    roughness: 0.2,
  });
  const lampGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfffbeb,
    emissive: 0xffc857,
    emissiveIntensity: 0.0,
    roughness: 0.2,
  });

  // 1:1 engineering scale in meters (box() y parameter is bottom elevation)
  const deckY = 10.5;
  const towerZ = 38.5;
  const abutZ = 122.0;
  const walkwayY = 43.5;
  const deckW = 18.4;
  const chainX = 9.5;

  // 1. Side suspension spans and central twin-leaf bascule deck (blue/white girders, trim, and sidewalks)
  const buildDeckSpan = (zCenter: number, len: number, isBascule: boolean) => {
    box(root, roadMat, deckW - 3.0, 0.8, len, 0, deckY, zCenter);
    for (const sx of [-1, 1]) {
      box(root, stoneTrim, 1.8, 0.95, len, sx * (deckW / 2 - 0.9), deckY, zCenter);
    }
    box(root, towerBlue, deckW + 0.8, 2.2, len, 0, deckY - 2.2, zCenter);
    for (const sx of [-1, 1]) {
      box(root, bridgeWhite, 0.35, 0.36, len, sx * (deckW / 2 + 0.45), deckY - 0.5, zCenter);
      box(root, bridgeWhite, 0.35, 0.36, len, sx * (deckW / 2 + 0.45), deckY - 2.1, zCenter);
      box(root, towerBlue, 0.42, 1.25, len, sx * (deckW / 2 + 0.1), deckY + 0.9, zCenter);
      box(root, bridgeWhite, 0.52, 0.22, len, sx * (deckW / 2 + 0.1), deckY + 2.15, zCenter);
      if (isBascule) {
        box(root, goldAccent, 0.24, 0.16, len, sx * (deckW / 2 + 0.35), deckY - 1.3, zCenter);
      }
    }
    for (let dz = -len / 2 + 3; dz < len / 2 - 2; dz += 7) {
      box(root, bridgeWhite, 0.28, 0.08, 3.2, 0, deckY + 0.82, zCenter + dz);
    }
  };

  buildDeckSpan(-84, 74, false);
  buildDeckSpan(84, 74, false);
  buildDeckSpan(-15.5, 30.2, true);
  buildDeckSpan(15.5, 30.2, true);
  box(root, bridgeWhite, deckW + 0.4, 0.24, 0.5, 0, deckY + 0.85, 0);
  // Continuous asphalt roadway and dashed centerlines through the Gothic tower portals
  for (const sz of [-1, 1]) {
    const tz = sz * towerZ;
    box(root, roadMat, 10.6, 0.14, 17.6, 0, 11.42, tz);
    for (const dz of [-5.2, 0, 5.2]) {
      box(root, bridgeWhite, 0.28, 0.06, 3.0, 0, 11.55, tz + dz);
    }
  }

  // 1.2 Underslung steel arch ribs beneath the central bascule span
  for (const sx of [-1, 1]) {
    const archPts: THREE.Vector3[] = [];
    const steps = 24;
    const halfSpan = 30.2;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const z = -halfSpan + t * halfSpan * 2;
      const u = (z / halfSpan); // -1 .. 1
      const y = deckY - 2.35 - 4.8 * u * u;
      archPts.push(new THREE.Vector3(sx * (deckW / 2 + 0.1), y, z));
    }
    const archCurve = new THREE.CatmullRomCurve3(archPts);
    const archRib = new THREE.Mesh(new THREE.TubeGeometry(archCurve, 28, 0.46, 8, false), towerBlue);
    archRib.userData.skipLines = true;
    root.add(archRib);

    // White vertical spandrel struts above the arch ribs
    for (let z = -26; z <= 26; z += 4.33) {
      if (Math.abs(z) < 2) continue;
      const u = z / halfSpan;
      const yBot = deckY - 2.35 - 4.8 * u * u;
      const h = Math.max(0.4, deckY - 2.1 - yBot);
      box(root, bridgeWhite, 0.26, h, 0.28, sx * (deckW / 2 + 0.1), yBot, z);
    }
  }

  // 2. Two 65 m Victorian Gothic main towers stacked by bottom elevation
  const mainPortalGeo = gothicArchPortalGeo(11.8, 13.6, 1.8, 0.65, 7.6, 11.8);
  const buildMainTower = (tz: number) => {
    const g = new THREE.Group();
    g.position.set(0, 0, tz);

    // 2.1 Boat-shaped granite river piers
    box(g, pierGranite, 30, 9.1, 16.5, 0, 0, 0);
    box(g, stoneShadow, 31.4, 1.4, 17.8, 0, 9.1, 0);
    box(g, stoneTrim, 32.4, 0.9, 18.6, 0, 10.5, 0);
    for (const sx of [-1, 1]) {
      const cw = new THREE.Mesh(new THREE.CylinderGeometry(7.8, 8.6, 9.06, 3), pierGranite);
      cw.rotation.y = sx > 0 ? Math.PI / 6 : -Math.PI / 6;
      cw.position.set(sx * 16.8, 4.53, 0);
      g.add(cw);
      const cwCap = new THREE.Mesh(new THREE.ConeGeometry(8.1, 2.2, 3), stoneTrim);
      cwCap.rotation.y = sx > 0 ? Math.PI / 6 : -Math.PI / 6;
      cwCap.position.set(sx * 16.8, 11.6, 0);
      g.add(cwCap);
    }

    // 2.2 Roadway portal base (y = 11.4–25.0 m): heavy piers + open Gothic pointed-arch portals
    for (const sx of [-1, 1]) {
      box(g, stoneMain, 5.4, 13.6, 13.4, sx * 8.6, 11.4, 0);
      box(g, stoneTrim, 5.9, 0.7, 14.0, sx * 8.6, 11.4, 0);
      box(g, stoneTrim, 5.9, 0.7, 14.0, sx * 8.6, 24.3, 0);
    }
    for (const sz of [-1, 1]) {
      const portal = new THREE.Mesh(mainPortalGeo, stoneMain);
      portal.position.set(0, 11.4, sz * 5.8);
      portal.userData.keepUv = true;
      g.add(portal);
    }
    // Decorative stone cornice and gilded royal crest band above portal (y = 25.0–27.6 m)
    box(g, stoneMain, 22.8, 1.8, 13.8, 0, 25.0, 0);
    box(g, stoneTrim, 23.8, 0.9, 14.8, 0, 26.8, 0);
    for (const sz of [-1, 1]) {
      box(g, goldAccent, 3.2, 1.3, 0.35, 0, 25.2, sz * 7.05);
    }

    // 2.3 Four-story mid-tower Gothic facades (y = 27.7–50.2 m, bump-mapped ashlar & lancet windows)
    const bodyGeo = new THREE.BoxGeometry(20.6, 22.5, 12.6);
    const bodyMesh = new THREE.Mesh(bodyGeo, towerFacadeMat);
    bodyMesh.position.set(0, 27.7 + 22.5 / 2, 0);
    bodyMesh.userData.keepUv = true;
    g.add(bodyMesh);

    for (const ly of [33.4, 39.2, 44.8]) {
      box(g, stoneTrim, 21.4, 0.6, 13.4, 0, ly, 0);
    }
    box(g, stoneShadow, 21.8, 0.7, 13.8, 0, 49.8, 0);
    box(g, stoneTrim, 22.8, 1.1, 14.6, 0, 50.5, 0);
    for (let mx = -9.6; mx <= 9.6; mx += 2.4) {
      for (const sz of [-1, 1]) {
        box(g, stoneTrim, 1.2, 1.1, 0.8, mx, 51.6, sz * 6.9);
      }
    }

    // 2.4 Four octagonal Victorian corner turrets
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const tx = sx * 10.3;
        const tzCorner = sz * 6.3;
        cyl(g, stoneTrim, 2.0, 2.35, 41.6, tx, 11.4, tzCorner, 8);
        for (const ry of [26.8, 39.2, 50.5, 52.4]) {
          cyl(g, stoneMain, 2.35, 2.45, 0.75, tx, ry, tzCorner, 8);
        }
        const spire = new THREE.Mesh(new THREE.ConeGeometry(2.35, 9.6, 8), roofSlate);
        spire.position.set(tx, 53.0 + 4.8, tzCorner);
        g.add(spire);
        cyl(g, goldAccent, 0.1, 0.22, 2.8, tx, 62.4, tzCorner, 6);
      }
    }

    // 2.5 Steep Victorian pitched slate roofs, dormers, and gilded ridge cresting
    const roofGeo = new THREE.ConeGeometry(13.2, 12.2, 4);
    roofGeo.rotateY(Math.PI / 4);
    roofGeo.scale(1.06, 1.0, 0.64);
    const roof = new THREE.Mesh(roofGeo, roofSlate);
    roof.position.set(0, 51.6 + 6.1, 0);
    g.add(roof);

    for (const sz of [-1, 1]) {
      for (const dx of [-3.6, 3.6]) {
        box(g, stoneTrim, 1.8, 2.4, 2.2, dx, 53.0, sz * 4.4);
        const dCap = new THREE.Mesh(new THREE.ConeGeometry(1.35, 1.8, 4), roofSlate);
        dCap.rotation.y = Math.PI / 4;
        dCap.position.set(dx, 56.3, sz * 4.4);
        g.add(dCap);
      }
    }
    box(g, goldAccent, 8.2, 0.55, 0.55, 0, 63.5, 0);
    for (const sx of [-1, 1]) {
      cyl(g, goldAccent, 0.1, 0.2, 3.2, sx * 3.6, 63.8, 0, 6);
    }

    root.add(g);
  };

  buildMainTower(-towerZ);
  buildMainTower(towerZ);

  // 3. 44 m twin high-level steel-truss glass walkways (with instanced Warren diagonal bracing)
  const diagMatrices: THREE.Matrix4[] = [];
  const tmpObj = new THREE.Object3D();
  for (const sx of [-1, 1]) {
    const wx = sx * 6.0;
    const spanLen = towerZ * 2 - 12;
    box(root, towerBlue, 3.6, 0.9, spanLen, wx, walkwayY - 0.9, 0);
    box(root, bridgeWhite, 3.7, 0.28, spanLen, wx, walkwayY, 0);
    box(root, towerBlue, 3.8, 0.75, spanLen, wx, walkwayY + 3.4, 0);
    box(root, glassMat, 3.2, 3.2, spanLen, wx, walkwayY + 0.2, 0);

    const core = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.8, spanLen - 2), walkwayGlowMat);
    core.position.set(wx, walkwayY + 1.8, 0);
    core.userData.skipLines = true;
    root.add(core);

    const bays = 12;
    const bayLen = spanLen / bays;
    for (let b = 0; b <= bays; b++) {
      const z = -spanLen / 2 + b * bayLen;
      box(root, bridgeWhite, 3.7, 4.1, 0.26, wx, walkwayY - 0.2, z);
      if (b < bays) {
        const zMid = z + bayLen / 2;
        const dir = b % 2 === 0 ? 1 : -1;
        for (const side of [-1, 1]) {
          tmpObj.position.set(wx + side * 1.75, walkwayY + 1.8, zMid);
          tmpObj.rotation.set(dir * Math.atan2(3.4, bayLen), 0, 0);
          tmpObj.scale.set(1, 1, Math.hypot(bayLen, 3.4));
          tmpObj.updateMatrix();
          diagMatrices.push(tmpObj.matrix.clone());
        }
      }
    }
  }
  const diagGeo = new THREE.BoxGeometry(0.18, 0.22, 1);
  const diagInst = new THREE.InstancedMesh(diagGeo, towerBlue, diagMatrices.length);
  diagMatrices.forEach((m, i) => diagInst.setMatrixAt(i, m));
  diagInst.instanceMatrix.needsUpdate = true;
  root.add(diagInst);

  // 4. Victorian Gothic abutment towers on both banks (z = ±122 m, with open Gothic pointed-arch portals)
  const abutPortalGeo = gothicArchPortalGeo(13.4, 15.2, 2.8, 0.75, 8.6, 13.0);
  for (const sz of [-1, 1]) {
    const az = sz * abutZ;
    box(root, pierGranite, 26, 10.5, 14, 0, 0, az);
    box(root, stoneTrim, 27.2, 0.8, 15.0, 0, 10.5, az);
    for (const sx of [-1, 1]) {
      box(root, stoneMain, 4.6, 16.5, 10.2, sx * 9.0, 11.3, az);
      box(root, stoneTrim, 5.2, 0.7, 10.8, sx * 9.0, 27.4, az);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(3.7, 6.8, 4), roofSlate);
      cap.rotation.y = Math.PI / 4;
      cap.position.set(sx * 9.0, 28.1 + 3.4, az);
      root.add(cap);
      cyl(root, goldAccent, 0.08, 0.16, 2.2, sx * 9.0, 34.8, az, 6);
    }
    const abutPortal = new THREE.Mesh(abutPortalGeo, stoneMain);
    abutPortal.position.set(0, 11.3, az);
    abutPortal.userData.keepUv = true;
    root.add(abutPortal);
    box(root, stoneTrim, 23.2, 0.85, 11.0, 0, 26.6, az);
  }

  // 5. Twin Victorian sky-teal suspension chains + white vertical suspender rods + chain lights
  const suspItems: Array<{ x: number; y0: number; y1: number; z: number }> = [];
  const ledItems: Array<{ x: number; y: number; z: number }> = [];

  for (const sz of [-1, 1]) {
    const zTower = sz * (towerZ + 6.0);
    const zAbut = sz * (abutZ - 4.0);
    const yTower = 44.2;
    const yAbut = 25.8;
    const sag = 11.8;
    const chainY = (t: number) => yTower * (1 - t) + yAbut * t - sag * 4 * t * (1 - t);

    for (const sx of [-1, 1]) {
      const cx = sx * chainX;
      for (const dyOff of [0, 1.35]) {
        const pts: THREE.Vector3[] = [];
        const steps = 22;
        for (let i = 0; i <= steps; i++) {
          const t = i / steps;
          const z = zTower + (zAbut - zTower) * t;
          pts.push(new THREE.Vector3(cx, chainY(t) + dyOff, z));
        }
        const curve = new THREE.CatmullRomCurve3(pts);
        const chainMesh = new THREE.Mesh(
          new THREE.TubeGeometry(curve, 26, 0.58, 8, false),
          dyOff === 0 ? towerBlue : bridgeWhite,
        );
        chainMesh.userData.skipLines = true;
        root.add(chainMesh);
      }

      for (let i = 2; i <= 20; i += 2) {
        const t = i / 22;
        const z = zTower + (zAbut - zTower) * t;
        const cy = chainY(t);
        suspItems.push({ x: cx, y0: deckY + 1.1, y1: cy, z });
        ledItems.push({ x: cx, y: cy + 2.0, z });
      }
    }
  }

  const suspInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.24, 0.24, 1, 6), bridgeWhite, suspItems.length);
  suspItems.forEach((s, idx) => {
    const h = Math.max(1, s.y1 - s.y0);
    tmpObj.position.set(s.x, s.y0 + h / 2, s.z);
    tmpObj.rotation.set(0, 0, 0);
    tmpObj.scale.set(1, h, 1);
    tmpObj.updateMatrix();
    suspInst.setMatrixAt(idx, tmpObj.matrix);
  });
  suspInst.instanceMatrix.needsUpdate = true;
  root.add(suspInst);

  const ledInst = new THREE.InstancedMesh(new THREE.SphereGeometry(0.62, 8, 6), chainLedMat, ledItems.length);
  ledItems.forEach((p, idx) => {
    tmpObj.position.set(p.x, p.y, p.z);
    tmpObj.rotation.set(0, 0, 0);
    tmpObj.scale.set(1, 1, 1);
    tmpObj.updateMatrix();
    ledInst.setMatrixAt(idx, tmpObj.matrix);
  });
  ledInst.instanceMatrix.needsUpdate = true;
  ledInst.userData.skipLines = true;
  root.add(ledInst);

  // Vintage Victorian lamp posts with warm globe lights
  for (let z = -112; z <= 112; z += 16) {
    if (Math.abs(Math.abs(z) - towerZ) < 11) continue;
    for (const sx of [-1, 1]) {
      const lx = sx * (deckW / 2 - 0.15);
      cyl(root, towerBlue, 0.14, 0.2, 4.0, lx, deckY + 1.2, z, 6);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.55, 8, 6), lampGlowMat);
      bulb.position.set(lx, deckY + 5.5, z);
      bulb.userData.skipLines = true;
      root.add(bulb);
    }
  }

  // 6. Nighttime architectural lighting
  const northTowerLight = new THREE.PointLight(0xffd699, 0, 140, 1.65);
  northTowerLight.position.set(24, 40, towerZ);
  const southTowerLight = new THREE.PointLight(0xffd699, 0, 140, 1.65);
  southTowerLight.position.set(24, 40, -towerZ);
  const centerBlueLight = new THREE.PointLight(0x7cb8ff, 0, 130, 1.65);
  centerBlueLight.position.set(0, 32, 0);
  root.add(northTowerLight, southTowerLight, centerBlueLight);

  root.userData.setNightMode = (isNight: boolean) => {
    northTowerLight.intensity = isNight ? 860 : 0.0;
    southTowerLight.intensity = isNight ? 860 : 0.0;
    centerBlueLight.intensity = isNight ? 680 : 0.0;
    towerFacadeMat.emissive.setHex(isNight ? 0xffdfa8 : 0x000000);
    towerFacadeMat.emissiveIntensity = isNight ? 0.34 : 0.0;
    walkwayGlowMat.emissiveIntensity = isNight ? 0.92 : 0.0;
    chainLedMat.emissiveIntensity = isNight ? 1.95 : 0.0;
    lampGlowMat.emissiveIntensity = isNight ? 1.65 : 0.0;
    stoneMain.emissive.setHex(isNight ? 0x2b1e10 : 0x000000);
    stoneMain.emissiveIntensity = isNight ? 0.10 : 0.0;
    stoneTrim.emissive.setHex(isNight ? 0x362614 : 0x000000);
    stoneTrim.emissiveIntensity = isNight ? 0.12 : 0.0;
    towerBlue.emissive.setHex(isNight ? 0x2a6c8c : 0x000000);
    towerBlue.emissiveIntensity = isNight ? 0.34 : 0.0;
  };

  return root;
}
