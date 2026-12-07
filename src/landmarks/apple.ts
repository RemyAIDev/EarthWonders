import * as THREE from "three";
import { type SurfaceKit } from "../surfaces";

/**
 * Procedurally generate Apple Park's 4-story curved glass facade texture (bright silver-blue daytime glass + warm nighttime office tiers)
 */
function makeAppleParkWindowTexture(isNight: boolean): THREE.CanvasTexture {
  const floors = 4;
  const cols = 40; // Paired with repeat(9, 1) -> 360 massive ~4.0 m wide curved glass panels around the 1,448 m ring
  const cellW = 24;
  const cellH = 40;
  const w = cols * cellW; // 960
  const h = floors * cellH; // 160
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;

  g.fillStyle = isNight ? "#0a0f18" : "#c8d9e8";
  g.fillRect(0, 0, w, h);

  // Clustered warm nighttime office lighting (~24% lit, avoiding an overly uniform 50% mechanical pattern)
  const litMask: number[][] = Array.from({ length: floors }, () => Array(cols).fill(0));
  if (isNight) {
    let seed = 2017;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let f = 0; f < floors; f++) {
      const clusters = 2 + Math.floor(rand() * 2);
      for (let cl = 0; cl < clusters; cl++) {
        const start = Math.floor(rand() * cols);
        const span = 2 + Math.floor(rand() * 3);
        const tone = rand() < 0.65 ? 1 : 2;
        for (let k = 0; k < span; k++) {
          litMask[f][(start + k) % cols] = tone;
        }
      }
      for (let i = 0; i < cols; i++) {
        if (litMask[f][i] === 0 && rand() < 0.04) litMask[f][i] = 2;
      }
    }
  }

  for (let f = 0; f < floors; f++) {
    const y0 = f * cellH;

    // Prominent pure-white horizontal floor canopies
    g.fillStyle = isNight ? "#1a2436" : "#ffffff";
    g.fillRect(0, y0 + cellH - 7, w, 7);

    for (let i = 0; i < cols; i++) {
      const x0 = i * cellW;
      const wx = x0 + 1.5;
      const wy = y0 + 2;
      const ww = cellW - 3;
      const wh = cellH - 9;

      if (isNight) {
        const tone = litMask[f][i];
        if (tone > 0) {
          g.fillStyle = tone === 1 ? "#ffe6a8" : "#f3d594";
          g.fillRect(wx, wy, ww, wh);
          g.fillStyle = "rgba(15, 23, 42, 0.28)";
          g.fillRect(wx + ww / 2 - 0.8, wy, 1.6, wh);
        } else {
          g.fillStyle = "#0d1420";
          g.fillRect(wx, wy, ww, wh);
        }
      } else {
        const grad = g.createLinearGradient(0, wy, 0, wy + wh);
        grad.addColorStop(0, "#e2f0fc");
        grad.addColorStop(0.45, "#9ec5e6");
        grad.addColorStop(1, "#6b99c2");
        g.fillStyle = grad;
        g.fillRect(wx, wy, ww, wh);

        g.fillStyle = "rgba(255, 255, 255, 0.72)";
        g.fillRect(wx, wy, 1.5, wh);
      }
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(9, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Procedurally generate Apple Park's 17 MW ring roof solar array texture (polar UVs: U circumferential, V radial inner-to-outer)
 * Matches the real roof: inner/outer pure-white fascia rims + concentric silver-gray maintenance walkway + dark blue-gray solar cell matrix and radial dividers
 */
function makeAppleParkSolarTexture(): THREE.CanvasTexture {
  const w = 1024;
  const h = 256;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;

  // Dark blue-gray photovoltaic base (distinct metallic blue-gray rather than flat black)
  g.fillStyle = "#2b3e56";
  g.fillRect(0, 0, w, h);

  // Concentric solar panel array bands (along V)
  const bands = 8;
  const padTop = 26;
  const padBot = 26;
  const innerH = h - padTop - padBot;
  const bh = innerH / bands;
  for (let b = 0; b < bands; b++) {
    const y = padTop + b * bh;
    g.fillStyle = b % 2 === 0 ? "#314866" : "#253850";
    g.fillRect(0, y + 2, w, bh - 4);
    // Silver-gray concentric panel frames and fine busbars
    g.fillStyle = "rgba(186, 214, 240, 0.42)";
    g.fillRect(0, y, w, 2);
  }

  // Central concentric silver-white maintenance walkway and skylight band
  g.fillStyle = "#cbd8e6";
  g.fillRect(0, h * 0.5 - 5, w, 10);
  g.fillStyle = "#64748b";
  g.fillRect(0, h * 0.5 - 1.5, w, 3);

  // Evenly spaced radial silver-white structural ribs around the ring (every 16 px)
  for (let x = 0; x < w; x += 16) {
    const major = x % 64 === 0;
    g.fillStyle = major ? "rgba(226, 238, 248, 0.72)" : "rgba(164, 194, 222, 0.34)";
    g.fillRect(x, padTop, major ? 3 : 1.5, innerH);
  }

  // Inner and outer signature pure-white spaceship fascia rims (gives the ring roof an unmistakable silver-white profile from above)
  g.fillStyle = "#f4f7fa";
  g.fillRect(0, 0, w, padTop);
  g.fillRect(0, h - padBot, w, padBot);
  g.fillStyle = "#cbd5e1";
  g.fillRect(0, padTop - 2, w, 2);
  g.fillRect(0, h - padBot, w, 2);

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(8, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Build a ring plane geometry with true polar UVs (U 0..1 circumferential, V 0..1 radial) so solar arrays and white rims align concentrically
 */
function buildPolarRingGeometry(innerR: number, outerR: number, segs = 128): THREE.BufferGeometry {
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];

  for (let i = 0; i <= segs; i++) {
    const u = i / segs;
    const ang = u * Math.PI * 2;
    const ca = Math.cos(ang);
    const sa = Math.sin(ang);
    pos.push(ca * innerR, 0, sa * innerR);
    uv.push(u, 0);
    pos.push(ca * outerR, 0, sa * outerR);
    uv.push(u, 1);
  }

  for (let i = 0; i < segs; i++) {
    const a = i * 2;
    const b = a + 1;
    const c = a + 2;
    const d = a + 3;
    idx.push(a, c, b, b, c, d);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Build a ring louver canopy with real 3D thickness and bright silver-white outer fascia so layered spaceship rings read clearly from aerial views
 */
function buildSolidCanopyRing(innerR: number, outerR: number, thickness: number, segs = 128): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.absarc(0, 0, outerR, 0, Math.PI * 2, false);
  const hole = new THREE.Path();
  hole.absarc(0, 0, innerR, 0, Math.PI * 2, true);
  shape.holes.push(hole);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: false,
    curveSegments: segs,
  });
  geo.rotateX(Math.PI / 2);
  return geo;
}

export function createApplePark(_kit: SurfaceKit): THREE.Group {
  const group = new THREE.Group();
  group.name = "ApplePark";

  const OUTER_R = 230.5; // ~461 m outer diameter
  const INNER_R = 177.0; // ~354 m inner diameter
  const BUILDING_H = 22.0; // 4 stories
  const FLOORS = 4;
  const FLOOR_H = BUILDING_H / FLOORS;

  const dayTex = makeAppleParkWindowTexture(false);
  const nightTex = makeAppleParkWindowTexture(true);
  const solarTex = makeAppleParkSolarTexture();

  const wallMatDay = new THREE.MeshStandardMaterial({
    map: dayTex,
    color: 0xffffff,
    roughness: 0.24,
    metalness: 0.14,
    emissive: new THREE.Color(0xcbdff2),
    emissiveIntensity: 0.14,
    side: THREE.DoubleSide,
  });

  const wallMatNight = new THREE.MeshStandardMaterial({
    map: nightTex,
    color: 0x162030,
    emissive: new THREE.Color(0xffe6a3),
    emissiveMap: nightTex,
    emissiveIntensity: 0.92,
    roughness: 0.35,
    metalness: 0.1,
    side: THREE.DoubleSide,
  });

  // Signature pure-white cantilevered sunshade canopies (bright white by day, zero emissive at night)
  const louverMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.28,
    metalness: 0.06,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.22,
  });

  // 17 MW rooftop solar array (polar texture with crisp blue-gray panels and inner/outer white rims)
  const solarRoofMat = new THREE.MeshStandardMaterial({
    map: solarTex,
    color: 0xffffff,
    roughness: 0.36,
    metalness: 0.22,
    emissive: new THREE.Color(0xdbeafe),
    emissiveIntensity: 0.10,
    side: THREE.DoubleSide,
  });

  // 1. Main ring outer and inner curved glass facades
  const outerCylGeo = new THREE.CylinderGeometry(OUTER_R, OUTER_R, BUILDING_H, 128, 1, true);
  const outerWall = new THREE.Mesh(outerCylGeo, wallMatDay);
  outerWall.position.y = BUILDING_H / 2;
  outerWall.userData.isWall = true;
  outerWall.userData.keepUv = true;
  group.add(outerWall);

  const innerCylGeo = new THREE.CylinderGeometry(INNER_R, INNER_R, BUILDING_H, 128, 1, true);
  const innerWall = new THREE.Mesh(innerCylGeo, wallMatDay);
  innerWall.position.y = BUILDING_H / 2;
  innerWall.userData.isWall = true;
  innerWall.userData.keepUv = true;
  group.add(innerWall);

  // 2. Four tiers of 3D pure-white cantilevered louver canopies
  const outCanopyGeo = buildSolidCanopyRing(OUTER_R - 0.5, OUTER_R + 3.4, 0.95, 96);
  const inCanopyGeo = buildSolidCanopyRing(INNER_R - 3.4, INNER_R + 0.5, 0.95, 96);
  for (let f = 1; f <= FLOORS; f++) {
    const y = f * FLOOR_H + 0.45;
    const outLouver = new THREE.Mesh(outCanopyGeo, louverMat);
    outLouver.position.y = y;
    outLouver.userData.skipLines = true;
    group.add(outLouver);

    const inLouver = new THREE.Mesh(inCanopyGeo, louverMat);
    inLouver.position.y = y;
    inLouver.userData.skipLines = true;
    group.add(inLouver);
  }

  // 3. Rooftop 17 MW solar photovoltaic array (true polar UVs with crisp concentric panels and white rims)
  const roofGeo = buildPolarRingGeometry(INNER_R - 0.2, OUTER_R + 0.2, 128);
  const roof = new THREE.Mesh(roofGeo, solarRoofMat);
  roof.position.y = BUILDING_H + 0.52;
  roof.userData.keepUv = true;
  roof.userData.skipLines = true;
  group.add(roof);

  // 4. Iconic Rainbow Stage arches (designed by Jony Ive)
  const rainbowColors = [0xef4444, 0xf97316, 0xeab308, 0x22c55e, 0x3b82f6, 0xa855f7];
  const rainbowGroup = new THREE.Group();
  rainbowGroup.position.set(25, 0, 15);
  rainbowGroup.rotation.y = -0.5;

  rainbowColors.forEach((color, idx) => {
    const r = 9 + idx * 1.5;
    const archGeo = new THREE.TorusGeometry(r, 0.45, 12, 32, Math.PI);
    const archMat = new THREE.MeshStandardMaterial({
      color,
      roughness: 0.3,
      metalness: 0.1,
    });
    const arch = new THREE.Mesh(archGeo, archMat);
    arch.position.set(0, 0, (idx - 2.5) * 1.0);
    rainbowGroup.add(arch);
  });
  group.add(rainbowGroup);

  // 5. Inner courtyard native California orchard tree clusters
  const treeTrunkMat = new THREE.MeshStandardMaterial({ color: 0x5c4033, roughness: 0.9 });
  const treeColors = [0x2e6128, 0x3f7236, 0x4d7d42, 0x35632d];
  const treeMats = treeColors.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8 }));

  const treeTrunkGeo = new THREE.CylinderGeometry(0.45, 0.7, 4.5, 6);
  treeTrunkGeo.translate(0, 2.25, 0);
  const treeFoliageGeo = new THREE.DodecahedronGeometry(3.6, 1);
  treeFoliageGeo.translate(0, 5.8, 0);

  let seed = 42;
  const rnd = () => {
    seed = (seed * 9301 + 49297) % 233280;
    return seed / 233280;
  };

  for (let i = 0; i < 55; i++) {
    const dist = 30 + rnd() * (INNER_R - 40);
    const ang = rnd() * Math.PI * 2;
    const tx = Math.cos(ang) * dist;
    const tz = Math.sin(ang) * dist;

    const dx = tx - -36;
    const dz = tz - -42;
    if (Math.hypot(dx, dz) < 32) continue;

    const tree = new THREE.Group();
    const trunk = new THREE.Mesh(treeTrunkGeo, treeTrunkMat);
    const fMat = treeMats[Math.floor(rnd() * treeMats.length)];
    const foliage = new THREE.Mesh(treeFoliageGeo, fMat);
    const s = 0.75 + rnd() * 0.45;
    foliage.scale.set(s, s * 1.1, s);

    tree.add(trunk, foliage);
    tree.position.set(tx, 0, tz);
    group.add(tree);
  }

  // 6. Steve Jobs Theater (sits directly on the satellite hillside at y = 0 without an oversized floating green mound)
  const theaterGroup = new THREE.Group();
  theaterGroup.position.set(-106, 0, -377);

  // Light-gray stone circular entrance plaza paving flush with the terrain
  const plazaMat = new THREE.MeshStandardMaterial({ color: 0xd8dce2, roughness: 0.82, metalness: 0.04 });
  const plaza = new THREE.Mesh(new THREE.CylinderGeometry(28.5, 29.5, 0.45, 48), plazaMat);
  plaza.position.y = 0.225;
  plaza.userData.skipLines = true;
  theaterGroup.add(plaza);

  const THEATER_R = 23.5;
  const THEATER_H = 7.2;
  const glassPavilionGeo = new THREE.CylinderGeometry(THEATER_R, THEATER_R, THEATER_H, 48, 1, true);
  const theaterGlassMatDay = new THREE.MeshStandardMaterial({
    color: 0xdbeeff,
    opacity: 0.62,
    transparent: true,
    roughness: 0.12,
    metalness: 0.18,
    emissive: new THREE.Color(0x93c5fd),
    emissiveIntensity: 0.12,
    side: THREE.DoubleSide,
  });
  const theaterGlassMatNight = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: new THREE.Color(0xffe2a0),
    emissiveIntensity: 1.05,
    opacity: 0.88,
    transparent: true,
    roughness: 0.2,
    metalness: 0.08,
    side: THREE.DoubleSide,
  });

  const glassPavilion = new THREE.Mesh(glassPavilionGeo, theaterGlassMatDay);
  glassPavilion.position.y = 0.45 + THEATER_H / 2;
  glassPavilion.userData.isTheaterGlass = true;
  theaterGroup.add(glassPavilion);

  // Steve Jobs Theater's signature metallic silver-white carbon-fiber floating disc roof
  const roofDiscGeo = new THREE.CylinderGeometry(THEATER_R + 2.4, THEATER_R + 2.0, 1.35, 48);
  const silverRoofMat = new THREE.MeshStandardMaterial({
    color: 0xe6ecf2,
    metalness: 0.35,
    roughness: 0.26,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.18,
  });
  const roofDisc = new THREE.Mesh(roofDiscGeo, silverRoofMat);
  roofDisc.position.y = 0.45 + THEATER_H + 0.68;
  roofDisc.userData.skipLines = true;
  theaterGroup.add(roofDisc);

  // Low stone parapet around the column-free lobby's sunken stairs
  const stairRingGeo = new THREE.CylinderGeometry(6.8, 6.8, 1.1, 24, 1, true);
  const stairRingMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    roughness: 0.45,
    side: THREE.DoubleSide,
  });
  const stairRing = new THREE.Mesh(stairRingGeo, stairRingMat);
  stairRing.position.y = 0.45 + 0.55;
  theaterGroup.add(stairRing);

  group.add(theaterGroup);

  // 7. Night mode toggle logic
  group.userData.setNightMode = (night: boolean) => {
    louverMat.emissiveIntensity = night ? 0.0 : 0.22;
    solarRoofMat.emissiveIntensity = night ? 0.0 : 0.10;
    silverRoofMat.emissiveIntensity = night ? 0.0 : 0.18;
    group.traverse((c) => {
      if ((c as THREE.Mesh).userData?.isWall) {
        (c as THREE.Mesh).material = night ? wallMatNight : wallMatDay;
      }
      if ((c as THREE.Mesh).userData?.isTheaterGlass) {
        (c as THREE.Mesh).material = night ? theaterGlassMatNight : theaterGlassMatDay;
      }
    });
  };

  return group;
}
