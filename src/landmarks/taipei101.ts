import * as THREE from "three";
import { type SurfaceKit } from "../surfaces";
import { box, cyl, frustumGeo, stone } from "./_shared";

/**
 * Procedurally generates Taipei 101 daytime jade blue-green curtain-wall texture (1 standard 8-floor pagoda module: 512x512, 28 mullions x 8 window bands).
 */
function makeTaipeiDayTexture(floors = 8, cols = 28): THREE.CanvasTexture {
  const w = 512;
  const h = floors >= 16 ? 1024 : 512;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;

  // Bright signature low-iron jade blue-green glass gradient
  const grad = g.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, "#86dfd8");
  grad.addColorStop(0.5, "#64c4c0");
  grad.addColorStop(1, "#4ea8aa");
  g.fillStyle = grad;
  g.fillRect(0, 0, w, h);

  const floorH = h / floors;
  const bayW = w / cols;

  for (let row = 0; row < floors; row++) {
    const y0 = row * floorH;
    // Inter-floor aluminum spandrel band (~30% of floor height)
    g.fillStyle = "rgba(218, 240, 240, 0.52)";
    g.fillRect(0, y0, w, floorH * 0.22);
    g.fillStyle = "rgba(32, 82, 88, 0.28)";
    g.fillRect(0, y0 + floorH * 0.22, w, floorH * 0.08);
    // Subtle sky-reflection band across vision glass
    g.fillStyle = "rgba(196, 244, 244, 0.24)";
    g.fillRect(0, y0 + floorH * 0.34, w, floorH * 0.36);
  }

  // Fine silver-white vertical mullions (28 bays for crisp architectural scale)
  g.fillStyle = "rgba(226, 242, 244, 0.42)";
  for (let col = 0; col < cols; col++) {
    g.fillRect(Math.round(col * bayW), 0, 1.5, h);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Procedurally generates Taipei 101 nighttime clustered office-lighting emissive map:
 * - Draws slender horizontal office window bands scaled to real floors (8 per pagoda tier / 24 on base, 28 bays per face);
 * - Simulates realistic contiguous office suites (3–9 adjacent bays in warm-white/champagne, ~28% lit)
 *   separated by dark spandrels and crisp mullions for readable illuminated floors at distance.
 */
function makeTaipeiNightTexture(floors = 8, cols = 28, seedInit = 101): THREE.CanvasTexture {
  const w = 512;
  const h = floors >= 16 ? 1024 : 512;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;

  // Unlit areas stay pure black (zero emissive, preserving deep jade glass base)
  g.fillStyle = "#000000";
  g.fillRect(0, 0, w, h);

  let seed = seedInit;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const floorH = h / floors;
  const bayW = w / cols;

  for (let row = 0; row < floors; row++) {
    const y0 = row * floorH;
    // Vision window band spans 34%–82% of floor height with clear dark structural spandrels
    const winY = y0 + floorH * 0.34;
    const winH = floorH * 0.46;

    // ~25% of floors completely dark (vacant/after-hours) for realistic tower rhythm
    if (rand() < 0.24) continue;

    // Generate 1–3 contiguous lit office suites per floor (3–8 bays wide each)
    const suiteCount = 1 + Math.floor(rand() * 2.5);
    for (let s = 0; s < suiteCount; s++) {
      const startCol = Math.floor(rand() * cols);
      const span = 3 + Math.floor(rand() * 6); // 3–8 contiguous window bays
      const toneRoll = rand();
      // Cohesive office interior color temperatures: soft warm white, champagne gold, and occasional neutral white
      const baseColor =
        toneRoll < 0.55
          ? [255, 224, 172]
          : toneRoll < 0.85
            ? [255, 240, 210]
            : [232, 242, 250];
      const suiteBright = 0.62 + rand() * 0.32;

      for (let k = 0; k < span; k++) {
        const col = (startCol + k) % cols;
        // Subtle per-bay brightness variation within a suite (blinds/partitions)
        const cellBright = suiteBright * (0.82 + rand() * 0.24);
        const x = col * bayW + 1.5;
        const cw = Math.max(2, bayW - 3.0);

        // Vertical gradient brighter at ceiling troffers and dimmer below
        const winGrad = g.createLinearGradient(0, winY, 0, winY + winH);
        winGrad.addColorStop(
          0,
          `rgba(${baseColor[0]}, ${baseColor[1]}, ${baseColor[2]}, ${Math.min(0.95, cellBright).toFixed(2)})`,
        );
        winGrad.addColorStop(
          1,
          `rgba(${Math.round(baseColor[0] * 0.78)}, ${Math.round(baseColor[1] * 0.76)}, ${Math.round(baseColor[2] * 0.74)}, ${(cellBright * 0.65).toFixed(2)})`,
        );
        g.fillStyle = winGrad;
        g.fillRect(x, winY, cw, winH);
      }
    }

    // Faint corridor ambient glow so dark floors aren't flat black without competing with lit suites
    g.fillStyle = "rgba(180, 215, 212, 0.04)";
    g.fillRect(0, winY, w, winH);
  }

  // Carve dark mullions and spandrel beams for a clean horizontal floor-band grid at distance
  g.fillStyle = "#000000";
  for (let col = 0; col < cols; col++) {
    g.fillRect(Math.round(col * bayW), 0, 2, h);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Taipei 101 bright jade-glass edition (total height 508 m):
 * Floor-accurate jade blue-green curtain walls with clustered nighttime office lights (24-floor base,
 * 8 floors per bamboo tier, 6-floor crown), silver aluminum trim, twin corner mega-columns,
 * auspicious Ruyi motifs and ancient coin medallions, observatory crown, and 60 m spire.
 */
export function createTaipei101(_kit: SurfaceKit): THREE.Group {
  const root = new THREE.Group();

  // 1) Standard 8-floor pagoda tier curtain wall (34.5 m tall x 45.6 m wide, ~4.3 m/floor)
  const segDayTex = makeTaipeiDayTexture(8, 28);
  const segNightTex = makeTaipeiNightTexture(8, 28, 101);
  const segGlassMat = new THREE.MeshStandardMaterial({
    map: segDayTex,
    color: 0xd2f8f5,
    roughness: 0.34,
    metalness: 0.22,
    emissive: 0xffffff,
    emissiveMap: segNightTex,
    emissiveIntensity: 0.0,
  });

  // 2) 25-floor tapered base curtain wall (113 m tall x 54 m wide, 24 rows at ~4.5 m/floor)
  const baseDayTex = makeTaipeiDayTexture(24, 30);
  const baseNightTex = makeTaipeiNightTexture(24, 30, 307);
  const baseGlassMat = new THREE.MeshStandardMaterial({
    map: baseDayTex,
    color: 0xd2f8f5,
    roughness: 0.34,
    metalness: 0.22,
    emissive: 0xffffff,
    emissiveMap: baseNightTex,
    emissiveIntensity: 0.0,
  });

  // 3) East podium & upper observatory curtain wall (6-floor scale, ~4.2 m/floor)
  const crownDayTex = makeTaipeiDayTexture(6, 22);
  const crownNightTex = makeTaipeiNightTexture(6, 22, 509);
  const crownGlassMat = new THREE.MeshStandardMaterial({
    map: crownDayTex,
    color: 0xd2f8f5,
    roughness: 0.34,
    metalness: 0.22,
    emissive: 0xffffff,
    emissiveMap: crownNightTex,
    emissiveIntensity: 0.0,
  });

  const allGlassMats = [segGlassMat, baseGlassMat, crownGlassMat];

  const trimMat = new THREE.MeshStandardMaterial({
    color: 0xd9e6e8,
    roughness: 0.36,
    metalness: 0.32,
  });
  const ruyiMat = new THREE.MeshStandardMaterial({
    color: 0x9cd8cc,
    roughness: 0.35,
    metalness: 0.28,
  });
  const plazaMat = stone(0xcfd4d8, 0.85, 0.05);

  // 1. Xinyi District plaza and east shopping mall podium
  box(root, plazaMat, 96, 2.5, 96, 0, 0, 0);
  const podiumGlass = box(root, crownGlassMat, 36, 28, 56, 38, 2.5, 0);
  podiumGlass.userData.keepUv = true;
  box(root, trimMat, 37, 1.8, 57, 38, 30.5, 0);

  // 2. 25-floor inward-tapered base (y = 2.5 -> 115.5 m, tapering from 54 m to 42 m)
  const baseGeo = frustumGeo(54, 42, 113);
  const baseMesh = new THREE.Mesh(baseGeo, baseGlassMat);
  baseMesh.position.y = 2.5;
  baseMesh.userData.keepUv = true;
  root.add(baseMesh);

  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      box(root, trimMat, 4.4, 113, 4.4, sx * 21.8, 2.5, sz * 21.8);
    }
  }

  // 3. Signature 8 inverted-trapezoid bamboo tiers (y = 115.5 -> 391.5 m)
  const rimGlowMats: THREE.MeshStandardMaterial[] = [];
  const segH = 34.5;
  const startY = 115.5;

  for (let i = 0; i < 8; i++) {
    const y0 = startY + i * segH;
    const segGeo = frustumGeo(37.5, 45.6, segH - 1.4);
    // Alternate horizontal UV offset per tier so lit window patterns don't repeat mechanically
    const segMat = i % 2 === 0 ? segGlassMat : segGlassMat.clone();
    if (i % 2 === 1) {
      const altNight = makeTaipeiNightTexture(8, 28, 101 + i * 73);
      segMat.emissiveMap = altNight;
      allGlassMats.push(segMat);
    }
    const segMesh = new THREE.Mesh(segGeo, segMat);
    segMesh.position.y = y0;
    segMesh.userData.keepUv = true;
    root.add(segMesh);

    // Bright silver/jade cornice coping (crisp tier silhouette by day, signature jade brow lights at night)
    const glowMat = new THREE.MeshStandardMaterial({
      color: 0xd1fae5,
      emissive: 0x34d399,
      emissiveIntensity: 0.04,
      roughness: 0.28,
      metalness: 0.2,
    });
    rimGlowMats.push(glowMat);
    box(root, glowMat, 46.8, 1.8, 46.8, 0, y0 + segH - 1.8, 0);

    // Auspicious cloud Ruyi ornaments on all four sides
    for (let side = 0; side < 4; side++) {
      const a = (side * Math.PI) / 2;
      const ruyi = new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.72, 6, 12, Math.PI), ruyiMat);
      ruyi.position.set(Math.sin(a) * 23.4, y0 + segH - 3.2, Math.cos(a) * 23.4);
      ruyi.rotation.y = a;
      ruyi.userData.skipLines = true;
      root.add(ruyi);
    }
  }

  // Giant ancient coin medallions on all four faces at floor 26
  for (let side = 0; side < 4; side++) {
    const a = (side * Math.PI) / 2;
    const coin = new THREE.Mesh(new THREE.TorusGeometry(7.0, 1.4, 8, 20), ruyiMat);
    coin.position.set(Math.sin(a) * 22.0, startY - 3.8, Math.cos(a) * 22.0);
    coin.rotation.y = a;
    root.add(coin);
  }

  // 4. 91F observation deck and stepped crown (y = 391.5 -> 449 m)
  const crownLower = box(root, crownGlassMat, 33, 24, 33, 0, 391.5, 0);
  crownLower.userData.keepUv = true;
  box(root, trimMat, 34, 1.4, 34, 0, 415.0, 0);
  const crownUpper = box(root, crownGlassMat, 24, 18, 24, 0, 416.0, 0);
  crownUpper.userData.keepUv = true;
  box(root, trimMat, 15, 15, 15, 0, 434.0, 0);

  // 5. Slender 60 m steel spire (y = 449 -> 508 m)
  cyl(root, trimMat, 0.55, 3.2, 59, 0, 449, 0, 12);
  const peakBeaconMat = new THREE.MeshStandardMaterial({
    color: 0xff3b30,
    emissive: 0xff2211,
    emissiveIntensity: 0.35,
    roughness: 0.2,
  });
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(1.5, 8, 6), peakBeaconMat);
  beacon.position.set(0, 508.5, 0);
  beacon.userData.skipLines = true;
  root.add(beacon);

  // Crown rainbow brow-light rings (cycling Taipei 101's 7 daily colors from Monday red to Sunday violet)
  const crownGlowMat = new THREE.MeshStandardMaterial({
    color: 0xd1fae5,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.0,
    roughness: 0.25,
    metalness: 0.2,
  });
  for (const [cy, cw] of [
    [415.6, 34.4],
    [434.2, 24.4],
    [448.6, 15.6],
  ]) {
    const cRing = box(root, crownGlowMat, cw, 1.3, cw, 0, cy, 0);
    cRing.userData.skipLines = true;
  }

  // Slow cycle through Taipei 101's classic 7-day rainbow lighting palette
  const taipeiPalette = [
    new THREE.Color(0xf43f5e), // Red
    new THREE.Color(0xf97316), // Orange
    new THREE.Color(0xfacc15), // Yellow
    new THREE.Color(0x34d399), // Green
    new THREE.Color(0x38bdf8), // Blue
    new THREE.Color(0x6366f1), // Indigo
    new THREE.Color(0xa855f7), // Violet
  ];
  const crownColor = new THREE.Color(0x34d399);
  let tpAnimTime = 0;

  const updateTaipeiCrown = () => {
    const cycle = (tpAnimTime / 4.5) % taipeiPalette.length;
    const i0 = Math.floor(cycle);
    const i1 = (i0 + 1) % taipeiPalette.length;
    const f = cycle - i0;
    const smooth = f * f * (3 - 2 * f);
    crownColor.copy(taipeiPalette[i0]).lerp(taipeiPalette[i1], smooth);
    crownGlowMat.emissive.copy(crownColor);
    for (let i = 0; i < rimGlowMats.length; i++) {
      // Soft glow along the 8 bamboo cornice rims, upper tiers echoing the crown hue
      const mix = 0.25 + (i / 7) * 0.55;
      rimGlowMats[i].emissive.setHex(0x6ee7b7).lerp(crownColor, mix);
    }
  };

  root.userData.setNightMode = (isNight: boolean) => {
    for (const gm of allGlassMats) {
      gm.emissiveIntensity = isNight ? 1.12 : 0.0;
      gm.color.setHex(isNight ? 0x132b31 : 0xd2f8f5);
    }
    if (isNight) updateTaipeiCrown();
    for (const rm of rimGlowMats) {
      rm.emissiveIntensity = isNight ? 1.15 : 0.04;
    }
    crownGlowMat.emissiveIntensity = isNight ? 1.85 : 0.0;
    peakBeaconMat.emissiveIntensity = isNight ? 2.8 : 0.35;
  };

  root.userData.updateAnimation = (dt: number, isNight: boolean) => {
    if (!isNight) return;
    tpAnimTime += dt;
    updateTaipeiCrown();
  };

  return root;
}
