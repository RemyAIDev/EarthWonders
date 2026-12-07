import * as THREE from "three";
import { type SurfaceKit } from "../surfaces";
import { stone, box, cyl } from "./_shared";

/**
 * 1024x1024 Stony Creek rough-hewn granite diffuse + bump map:
 * Recreates Fort Wood's 11-pointed star bastion and Richard Morris Hunt's classical granite pedestal with rough-dressed blocks and weathering
 */
function makeHuntGraniteMaps(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const w = 1024;
  const h = 1024;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;

  const b = document.createElement("canvas");
  b.width = w;
  b.height = h;
  const btx = b.getContext("2d")!;

  ctx.fillStyle = "#b0a89c";
  ctx.fillRect(0, 0, w, h);
  btx.fillStyle = "#828282";
  btx.fillRect(0, 0, w, h);

  // Broad, softly varied granite ashlar blocks (low contrast, light mortar joints for a composed look at distance)
  const rows = 9;
  const rowH = h / rows;
  for (let r = 0; r < rows; r++) {
    const y = r * rowH;
    const cols = 4 + (r % 2);
    const colW = w / cols;
    const off = (r % 2) * (colW * 0.45);
    for (let col = -1; col <= cols; col++) {
      const seed = (r * 23 + col * 37 + 80) % 21;
      const delta = (seed - 10) * 0.55;
      const tone = 178 + delta;
      ctx.fillStyle = `rgb(${Math.round(tone)}, ${Math.round(tone - 7)}, ${Math.round(tone - 15)})`;
      ctx.fillRect(col * colW + off + 2, y + 2, colW - 4, rowH - 4);

      const bv = Math.round(134 + delta * 1.3);
      btx.fillStyle = `rgb(${bv},${bv},${bv})`;
      btx.fillRect(col * colW + off + 2, y + 2, colW - 4, rowH - 4);
    }
    ctx.fillStyle = "rgba(78, 72, 62, 0.14)";
    ctx.fillRect(0, y, w, 2);
    btx.fillStyle = "#626262";
    btx.fillRect(0, y, w, 2.2);
  }

  // Soft sea-breeze weathering clouds
  let seed = 3191;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 120; i++) {
    const px = rand() * w;
    const py = rand() * h;
    const rad = 40 + rand() * 110;
    const grad = ctx.createRadialGradient(px, py, 0, px, py, rad);
    grad.addColorStop(0, rand() > 0.5 ? "rgba(86, 80, 72, 0.07)" : "rgba(212, 206, 196, 0.07)");
    grad.addColorStop(1, "rgba(176, 168, 156, 0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(px, py, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  const map = new THREE.CanvasTexture(c);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;

  const bumpMap = new THREE.CanvasTexture(b);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;

  return { map, bumpMap };
}

/**
 * 512x512 Statue of Liberty verdigris patina diffuse + hammered copper bump map:
 * Captures the iconic sea-green patina, vertical rainwater streaks, and riveted copper sheet texture
 */
function makeVerdigrisCopperMaps(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const w = 512;
  const h = 512;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;

  const b = document.createElement("canvas");
  b.width = w;
  b.height = h;
  const btx = b.getContext("2d")!;

  ctx.fillStyle = "#77bca6";
  ctx.fillRect(0, 0, w, h);
  btx.fillStyle = "#808080";
  btx.fillRect(0, 0, w, h);

  // Organic mottled verdigris patina (soft radial stains and subtle vertical runoff, avoiding grid artifacts)
  let seed = 4817;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 420; i++) {
    const px = rand() * w;
    const py = rand() * h;
    const rad = 14 + rand() * 52;
    const light = rand() > 0.45;
    const grad = ctx.createRadialGradient(px, py, 0, px, py, rad);
    grad.addColorStop(0, light ? "rgba(154, 222, 202, 0.14)" : "rgba(48, 106, 88, 0.14)");
    grad.addColorStop(1, "rgba(119, 188, 166, 0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(px, py, rad, 0, Math.PI * 2);
    ctx.fill();

    const bGrad = btx.createRadialGradient(px, py, 0, px, py, rad);
    bGrad.addColorStop(0, light ? "rgba(156, 156, 156, 0.16)" : "rgba(104, 104, 104, 0.16)");
    bGrad.addColorStop(1, "rgba(128, 128, 128, 0)");
    btx.fillStyle = bGrad;
    btx.beginPath();
    btx.arc(px, py, rad, 0, Math.PI * 2);
    btx.fill();
  }

  // Soft vertical rainwater oxidation gradient (no hard edges)
  for (let i = 0; i < 36; i++) {
    const sx = rand() * w;
    const sw = 18 + rand() * 34;
    const g = ctx.createLinearGradient(sx, 0, sx + sw, 0);
    const dark = rand() > 0.45;
    const col = dark ? "rgba(48, 102, 86, 0.14)" : "rgba(156, 224, 206, 0.12)";
    g.addColorStop(0, "rgba(119, 188, 166, 0)");
    g.addColorStop(0.5, col);
    g.addColorStop(1, "rgba(119, 188, 166, 0)");
    ctx.fillStyle = g;
    ctx.fillRect(sx, 0, sw, h);
  }

  const map = new THREE.CanvasTexture(c);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;

  const bumpMap = new THREE.CanvasTexture(b);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;

  return { map, bumpMap };
}

/**
 * Builds continuous sculptural Roman drapery (stola & palla):
 * Uses parametric radial drapery folds, diagonal mantle pleats, and a contrapposto stance
 * for a seamless sculptural silhouette from y = 0 to totalH.
 */
function createSculptedRobeGeometry(totalH: number): THREE.BufferGeometry {
  const heightSegs = 28;
  const radialSegs = 36;
  const geo = new THREE.CylinderGeometry(1, 1, totalH, radialSegs, heightSegs, false);
  geo.translate(0, totalH / 2, 0);

  const pos = geo.getAttribute("position");
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const r0 = Math.hypot(x, z);
    if (r0 < 0.05) continue;

    const t = THREE.MathUtils.clamp(y / totalH, 0, 1); // 0 = hem (y=47.8m), 1 = shoulders (y=76.4m)
    const ang = Math.atan2(z, x);

    // 1. Classical human silhouette taper (wide skirt -> waist -> draped chest and shoulders)
    let rx: number;
    let rz: number;
    if (t < 0.45) {
      const k = t / 0.45;
      rx = THREE.MathUtils.lerp(5.1, 3.25, Math.pow(k, 0.85));
      rz = THREE.MathUtils.lerp(4.4, 2.75, Math.pow(k, 0.85));
    } else if (t < 0.78) {
      const k = (t - 0.45) / 0.33;
      rx = THREE.MathUtils.lerp(3.25, 2.75, k);
      rz = THREE.MathUtils.lerp(2.75, 2.25, k);
    } else if (t < 0.89) {
      const k = (t - 0.78) / 0.11;
      rx = THREE.MathUtils.lerp(2.75, 3.05, Math.sin(k * Math.PI * 0.5));
      rz = THREE.MathUtils.lerp(2.25, 1.98, k);
    } else {
      // Smoothly rounded shoulder taper into the neck base, avoiding a flat cutoff
      const k = (t - 0.89) / 0.11;
      const dome = Math.cos(k * Math.PI * 0.5);
      rx = 1.05 + (3.05 - 1.05) * dome;
      rz = 1.02 + (1.98 - 1.02) * dome;
    }

    // 2. 14 deep vertical classical drapery folds + mid-body diagonal palla mantle fold
    const verticalFolds = Math.sin(ang * 14 + t * 1.4) * (0.28 * (1 - t * 0.45));
    const secondaryFolds = Math.cos(ang * 7 - t * 2.2) * 0.16;
    const mantleBand = Math.exp(-Math.pow((t - 0.56 - Math.sin(ang) * 0.12) / 0.13, 2)) * 0.48;
    const shoulderFade = t > 0.88 ? Math.max(0, 1 - (t - 0.88) / 0.12) : 1;
    const foldAmp = (verticalFolds + secondaryFolds + mantleBand) * shoulderFade;

    // 3. Classical contrapposto stance (right foot slightly back, left knee slightly forward)
    const swayX = Math.sin(t * Math.PI) * -0.22;
    const swayZ = (1 - t) * 0.32;

    const nx = Math.cos(ang) * (rx + foldAmp) + swayX;
    const nz = Math.sin(ang) * (rz + foldAmp * 0.85) + swayZ;
    pos.setX(i, nx);
    pos.setZ(i, nz);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds the 24K gold sculptural flame (full curling tongues via LatheGeometry)
 */
function createSculptedFlameGeometry(): THREE.LatheGeometry {
  const pts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.85, 0.35),
    new THREE.Vector2(1.18, 1.15),
    new THREE.Vector2(1.05, 2.05),
    new THREE.Vector2(0.76, 3.05),
    new THREE.Vector2(0.45, 4.05),
    new THREE.Vector2(0.18, 4.85),
    new THREE.Vector2(0.0, 5.35),
  ];
  const geo = new THREE.LatheGeometry(pts, 18);
  const pos = geo.getAttribute("position");
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const t = y / 5.35;
    // Upper flame tip curls gently with the sea breeze
    pos.setX(i, pos.getX(i) + Math.sin(t * Math.PI * 1.3) * 0.24 * t);
    pos.setZ(i, pos.getZ(i) + Math.cos(t * Math.PI) * 0.12 * t);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/**
 * Statue of Liberty (Liberty Island, New York, USA)
 * Reconstructed from aerial reference photography (total height 93.0 m):
 * - Fort Wood 11-pointed star granite bastion: rough-hewn granite bump map, parapet wall, and iconic symmetrical white grand staircase terrace
 * - Richard Morris Hunt classical granite pedestal: rusticated base, four-sided triple recessed colonnade niches, cantilevered observation balcony, and 40-state-shield attic
 * - Sculptural verdigris Statue of Liberty: continuous parametric deep-fold Roman drapery, diagonal palla, classical face and Greek chignon, 7-ray crown with 25 windows, raised 24K gilded torch, and Declaration of Independence tablet
 */
export function createStatueOfLiberty(_kit: SurfaceKit) {
  const root = new THREE.Group();
  root.name = "StatueOfLiberty";

  const { map: granMap, bumpMap: granBump } = makeHuntGraniteMaps();
  const { map: copMap, bumpMap: copBump } = makeVerdigrisCopperMaps();

  const fortStone = new THREE.MeshStandardMaterial({
    map: granMap,
    bumpMap: granBump,
    bumpScale: 0.48,
    color: 0xbab3a6,
    roughness: 0.88,
    metalness: 0.02,
  });
  fortStone.userData.metersPerTile = 20.0;

  const pedestalBase = new THREE.MeshStandardMaterial({
    map: granMap,
    bumpMap: granBump,
    bumpScale: 0.42,
    color: 0xcbc1b0,
    roughness: 0.82,
    metalness: 0.02,
  });
  pedestalBase.userData.metersPerTile = 15.0;

  const terraceWhite = new THREE.MeshStandardMaterial({
    map: granMap,
    bumpMap: granBump,
    bumpScale: 0.22,
    color: 0xe6e2d8, // Iconic light gray-white stone grand staircase and terrace atop Fort Wood
    roughness: 0.78,
    metalness: 0.02,
  });
  terraceWhite.userData.metersPerTile = 18.0;

  const pedestalTrim = stone(0xd2c8b8, 0.72);
  const pedestalShadow = stone(0x362f28, 0.94);
  const bronzePlinth = stone(0x3a352e, 0.72, 0.28);

  const copperDay = new THREE.MeshStandardMaterial({
    map: copMap,
    bumpMap: copBump,
    bumpScale: 0.55,
    color: 0x89d1bc,
    roughness: 0.58,
    metalness: 0.22,
  });
  copperDay.userData.metersPerTile = 6.0;

  const copperDark = new THREE.MeshStandardMaterial({
    map: copMap,
    bumpMap: copBump,
    bumpScale: 0.45,
    color: 0x5ca490,
    roughness: 0.68,
    metalness: 0.16,
  });
  const copperHighlight = new THREE.MeshStandardMaterial({
    map: copMap,
    bumpMap: copBump,
    bumpScale: 0.4,
    color: 0x9bdfcc,
    roughness: 0.52,
    metalness: 0.26,
  });

  const torchGoldDay = new THREE.MeshStandardMaterial({
    color: 0xffd23f,
    roughness: 0.2,
    metalness: 0.94,
    emissive: 0xffaa00,
    emissiveIntensity: 0.35,
  });
  const torchGoldNight = new THREE.MeshStandardMaterial({
    color: 0xffe066,
    roughness: 0.14,
    metalness: 0.96,
    emissive: 0xffb703,
    emissiveIntensity: 1.9,
  });

  // 1. Fort Wood 11-pointed star granite bastion (y = 0 ~ 8.8 m)
  const starShape = new THREE.Shape();
  const numPoints = 11;
  const outerR = 48.0;
  const innerR = 30.5;
  const totalVertices = numPoints * 2;
  for (let i = 0; i <= totalVertices; i++) {
    const theta = (i / totalVertices) * Math.PI * 2 - Math.PI / 2;
    const r = i % 2 === 0 ? outerR : innerR;
    const px = Math.cos(theta) * r;
    const pz = Math.sin(theta) * r;
    if (i === 0) starShape.moveTo(px, pz);
    else starShape.lineTo(px, pz);
  }
  const fortGeo = new THREE.ExtrudeGeometry(starShape, {
    depth: 8.6,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: 0.65,
    bevelThickness: 0.55,
  });
  const fortUv = fortGeo.getAttribute("uv");
  if (fortUv) {
    for (let i = 0; i < fortUv.count; i++) {
      fortUv.setXY(i, fortUv.getX(i) / 20.0, fortUv.getY(i) / 20.0);
    }
    fortUv.needsUpdate = true;
  }
  fortGeo.rotateX(Math.PI / 2);
  const fortMesh = new THREE.Mesh(fortGeo, fortStone);
  fortMesh.userData.keepUv = true;
  fortMesh.position.set(0, 8.6, 0);
  root.add(fortMesh);

  // Iconic light stone star observation deck atop Fort Wood + symmetrical twin entrance staircases
  box(root, terraceWhite, 34.0, 2.2, 34.0, 0, 8.65, 0);
  box(root, pedestalTrim, 34.8, 0.38, 34.8, 0, 10.85, 0);
  // Symmetrical white switchback grand staircases on the north and south sides
  for (const sz of [-1, 1]) {
    box(root, terraceWhite, 22.0, 2.0, 4.2, 0, 8.7, sz * 18.8);
    box(root, pedestalShadow, 2.4, 1.8, 0.5, 0, 8.75, sz * 20.8);
    for (const sx of [-1, 1]) {
      for (let st = 0; st < 6; st++) {
        box(root, terraceWhite, 1.4, 0.36, 2.6, sx * (5.2 + st * 1.1), 8.75 + (5 - st) * 0.32, sz * 18.8);
      }
    }
  }

  // Nighttime uplights on Fort Wood bastion corners
  const floodlights: THREE.SpotLight[] = [];
  for (const [fx, fy, fz] of [
    [-24, 9.4, -24],
    [24, 9.4, -24],
    [-24, 9.4, 24],
    [24, 9.4, 24],
  ] as const) {
    const spot = new THREE.SpotLight(0xffecd1, 0, 115, 0.58, 0.45, 1.2);
    spot.position.set(fx, fy, fz);
    spot.target.position.set(0, 64, 0);
    root.add(spot, spot.target);
    floodlights.push(spot);
    cyl(root, bronzePlinth, 0.42, 0.52, 0.65, fx, fy - 0.15, fz, 6);
  }

  // 2. Richard Morris Hunt classical granite pedestal (y = 11.2 ~ 46.8 m)
  // A. Rusticated stepped granite base (y = 11.2 ~ 20.6 m)
  box(root, pedestalBase, 25.4, 4.4, 25.4, 0, 11.2, 0);
  box(root, pedestalTrim, 26.2, 0.75, 26.2, 0, 15.6, 0);
  box(root, pedestalBase, 22.8, 4.0, 22.8, 0, 16.35, 0);
  box(root, pedestalTrim, 23.6, 0.75, 23.6, 0, 20.35, 0);

  // Four-sided symmetrical classical pedimented entrance porticos
  for (const rot of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
    const pGrp = new THREE.Group();
    box(pGrp, pedestalBase, 7.8, 5.2, 2.0, 0, 11.25, 12.6);
    box(pGrp, pedestalShadow, 3.6, 4.2, 0.45, 0, 11.25, 13.55);
    const pedGeo = new THREE.ConeGeometry(4.8, 1.85, 3);
    pedGeo.rotateY(Math.PI / 6);
    const ped = new THREE.Mesh(pedGeo, pedestalTrim);
    ped.scale.set(1, 1, 0.25);
    ped.position.set(0, 17.3, 12.7);
    pGrp.add(ped);
    pGrp.rotation.y = rot;
    root.add(pGrp);
  }

  // B. Slightly tapered middle granite colonnade shaft (y = 21.1 ~ 35.8 m, with triple recessed colonnade niches on all four faces)
  const midH = 14.7;
  const midTower = new THREE.Mesh(new THREE.CylinderGeometry(8.4, 9.8, midH, 4), pedestalBase);
  midTower.rotation.y = Math.PI / 4;
  midTower.position.set(0, 21.1 + midH / 2, 0);
  root.add(midTower);

  // Triple recessed niches + 4 classical granite pilasters and moldings on each face
  for (const rot of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
    const wGrp = new THREE.Group();
    // Three deep shadowed tall window niches
    for (const nx of [-3.1, 0, 3.1]) {
      const niche = box(wGrp, pedestalShadow, 1.95, 10.6, 0.55, nx, 22.8, 6.45);
      niche.userData.skipLines = true;
    }
    // Four projecting classical piers and capitals
    for (const px of [-4.7, -1.55, 1.55, 4.7]) {
      box(wGrp, pedestalTrim, 1.1, 11.6, 0.9, px, 22.2, 6.6);
      box(wGrp, pedestalTrim, 1.45, 0.55, 1.15, px, 33.8, 6.65);
    }
    // Upper lintel and projecting cornice
    box(wGrp, pedestalTrim, 12.6, 0.95, 1.35, 0, 34.4, 6.6);
    wGrp.rotation.y = rot;
    root.add(wGrp);
  }

  // C. Cantilevered observation balcony + top attic with 40 state shields (y = 35.8 ~ 46.8 m)
  box(root, pedestalTrim, 17.6, 1.1, 17.6, 0, 35.8, 0);
  // Fine perimeter balustrade around the balcony
  box(root, bronzePlinth, 17.8, 0.85, 0.25, 0, 36.9, 8.65);
  box(root, bronzePlinth, 17.8, 0.85, 0.25, 0, 36.9, -8.65);
  box(root, bronzePlinth, 0.25, 0.85, 17.8, 8.65, 36.9, 0);
  box(root, bronzePlinth, 0.25, 0.85, 17.8, -8.65, 36.9, 0);

  box(root, pedestalBase, 14.8, 7.2, 14.8, 0, 36.9, 0);
  for (const rot of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
    const sGrp = new THREE.Group();
    for (const sx of [-4.6, -2.3, 0, 2.3, 4.6]) {
      const shield = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 0.35, 12), pedestalTrim);
      shield.rotation.x = Math.PI / 2;
      shield.position.set(sx, 40.8, 7.55);
      shield.userData.skipLines = true;
      sGrp.add(shield);
    }
    sGrp.rotation.y = rot;
    root.add(sGrp);
  }
  box(root, pedestalTrim, 13.8, 1.1, 13.8, 0, 44.1, 0);
  box(root, bronzePlinth, 11.4, 1.5, 11.4, 0, 45.2, 0);

  // 3. Sculptural Statue of Liberty body (y = 46.7 ~ 93.0 m)
  const statueGroup = new THREE.Group();

  // A. Statue plinth and broken shackles at her feet (y = 46.7 ~ 47.9 m)
  box(statueGroup, copperDark, 9.4, 1.15, 9.4, 0, 46.7, 0);
  for (const [cx, cy, cz, rx, ry] of [
    [1.6, 47.95, 2.4, Math.PI / 3, 0.2],
    [2.5, 47.8, 2.8, 0.4, Math.PI / 4],
    [-1.8, 47.9, 2.2, Math.PI / 2.5, -0.5],
  ] as const) {
    const link = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.18, 6, 12), bronzePlinth);
    link.position.set(cx, cy, cz);
    link.rotation.set(rx, ry, 0);
    link.userData.skipLines = true;
    statueGroup.add(link);
  }

  // B. Continuous parametric deep-fold Roman drapery and diagonal palla (y = 47.8 ~ 76.4 m)
  const robeMesh = new THREE.Mesh(createSculptedRobeGeometry(28.6), copperDay);
  robeMesh.position.set(0, 47.8, 0);
  robeMesh.userData.skipLines = true;
  statueGroup.add(robeMesh);

  // Soft classical shoulder drapery transition (blends seamlessly into robes and arms without mechanical joints)
  for (const [sx, sy, sz] of [
    [-1.95, 73.8, 0.05],
    [1.92, 73.7, 0.08],
  ] as const) {
    const sh = new THREE.Mesh(new THREE.SphereGeometry(1.12, 14, 12), copperDay);
    sh.scale.set(1.15, 0.72, 1.02);
    sh.position.set(sx, sy, sz);
    sh.userData.skipLines = true;
    statueGroup.add(sh);
  }

  // C. Neck, serene classical face, and curled Greek hair chignon (y = 76.0 ~ 82.8 m)
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 1.15, 2.4, 14), copperDay);
  neck.position.set(-0.1, 77.2, 0.15);
  neck.userData.skipLines = true;
  statueGroup.add(neck);

  const head = new THREE.Mesh(new THREE.SphereGeometry(1.62, 16, 14), copperHighlight);
  head.scale.set(0.88, 1.16, 1.04);
  head.position.set(-0.1, 79.85, 0.25);
  head.userData.skipLines = true;
  statueGroup.add(head);

  const chignon = new THREE.Mesh(new THREE.SphereGeometry(1.12, 10, 10), copperDark);
  chignon.position.set(-0.1, 79.6, -1.18);
  chignon.userData.skipLines = true;
  statueGroup.add(chignon);

  for (const sx of [-0.95, 0.95]) {
    const hair = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.36, 2.8, 8), copperDark);
    hair.position.set(-0.1 + sx, 77.6, 0.18);
    hair.rotation.z = -sx * 0.2;
    hair.userData.skipLines = true;
    statueGroup.add(hair);
  }

  // D. Seven-rayed diadem crown and 25 observation windows (y = 80.7 ~ 85.4 m)
  const diadem = new THREE.Mesh(new THREE.CylinderGeometry(1.74, 1.66, 0.95, 20, 1, true), copperDay);
  diadem.position.set(-0.1, 81.25, 0.25);
  diadem.userData.skipLines = true;
  statueGroup.add(diadem);

  const windowBand = new THREE.Mesh(new THREE.CylinderGeometry(1.78, 1.78, 0.34, 25, 1, true), pedestalShadow);
  windowBand.position.set(-0.1, 81.18, 0.25);
  windowBand.userData.skipLines = true;
  statueGroup.add(windowBand);

  // Seven radiating spikes (angled outward for the seven continents and seven seas)
  for (const deg of [-75, -50, -25, 0, 25, 50, 75]) {
    const rad = (deg * Math.PI) / 180;
    const rayGeo = new THREE.ConeGeometry(0.3, 3.9, 4);
    rayGeo.rotateX(Math.PI / 2);
    const ray = new THREE.Mesh(rayGeo, copperHighlight);
    ray.position.set(-0.1 + Math.sin(rad) * 1.55, 81.8, 0.25 + Math.cos(rad) * 1.55);
    ray.rotation.y = rad;
    ray.rotation.x = -0.32;
    ray.userData.skipLines = true;
    statueGroup.add(ray);
  }

  // E. Left arm cradling the Declaration of Independence tablet (Tabula Ansata, +X side)
  const leftArmCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(2.5, 74.6, 0.1),
    new THREE.Vector3(3.2, 70.6, 0.7),
    new THREE.Vector3(2.6, 68.8, 2.0),
  ]);
  const leftArm = new THREE.Mesh(new THREE.TubeGeometry(leftArmCurve, 12, 0.82, 10, false), copperDay);
  leftArm.userData.skipLines = true;
  statueGroup.add(leftArm);

  const tablet = new THREE.Mesh(new THREE.BoxGeometry(2.05, 4.35, 0.56), copperHighlight);
  tablet.position.set(2.7, 70.9, 2.05);
  tablet.rotation.set(0.18, -0.42, -0.14);
  statueGroup.add(tablet);
  const tabletInset = new THREE.Mesh(new THREE.BoxGeometry(1.7, 3.85, 0.08), copperDark);
  tabletInset.position.set(2.63, 70.9, 2.34);
  tabletInset.rotation.set(0.18, -0.42, -0.14);
  tabletInset.userData.skipLines = true;
  statueGroup.add(tabletInset);

  // F. Right arm raising the 24K gilded torch (tilted ~22 deg forward to match the real profile, placing the torch ahead of the face)
  const rightArmCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-2.05, 74.2, 0.2),
    new THREE.Vector3(-2.32, 79.4, 2.15),
    new THREE.Vector3(-2.4, 84.5, 4.25),
  ]);
  const rightArm = new THREE.Mesh(new THREE.TubeGeometry(rightArmCurve, 16, 0.82, 12, false), copperDay);
  rightArm.userData.skipLines = true;
  statueGroup.add(rightArm);

  // Natural hanging classical robe sleeve hugging the upper arm (matching verdigris, bridging shoulder to elbow)
  const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.42, 3.4, 14), copperDay);
  sleeve.position.set(-2.16, 76.05, 0.92);
  sleeve.rotation.set(0.36, 0, 0.05);
  sleeve.userData.skipLines = true;
  statueGroup.add(sleeve);

  const hand = new THREE.Mesh(new THREE.SphereGeometry(0.8, 10, 10), copperDay);
  hand.position.set(-2.4, 84.6, 4.25);
  hand.userData.skipLines = true;
  statueGroup.add(hand);

  // Torch observation gallery and 24K gilded flame assembly (anchored above the right fist)
  const torchGroup = new THREE.Group();
  torchGroup.position.set(-2.4, 84.65, 4.45);
  torchGroup.rotation.x = 0.06; // Slight forward tilt following the arm

  // 1. Lower torch handle and pommel below the fist (clearing the forward-tilted forearm)
  const lowerHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.22, 1.55, 12), copperDark);
  lowerHandle.position.set(0, -0.95, 0.12);
  lowerHandle.rotation.x = -0.18;
  lowerHandle.userData.skipLines = true;
  torchGroup.add(lowerHandle);
  const pommel = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), copperHighlight);
  pommel.position.set(0, -1.75, 0.26);
  pommel.userData.skipLines = true;
  torchGroup.add(pommel);

  // 2. Upper torch shaft and lathe-turned classical cup support (smoothly flaring to the balcony underside)
  const cupPts = [
    new THREE.Vector2(0.46, 0.15),
    new THREE.Vector2(0.54, 0.55),
    new THREE.Vector2(0.66, 0.95),
    new THREE.Vector2(0.58, 1.15),
    new THREE.Vector2(0.76, 1.45),
    new THREE.Vector2(1.18, 1.85),
    new THREE.Vector2(1.62, 2.22),
    new THREE.Vector2(1.92, 2.42),
  ];
  const cupGeo = new THREE.LatheGeometry(cupPts, 24);
  const cupMesh = new THREE.Mesh(cupGeo, copperDay);
  cupMesh.userData.skipLines = true;
  torchGroup.add(cupMesh);

  const cupRing = new THREE.Mesh(new THREE.TorusGeometry(0.64, 0.08, 8, 20), copperHighlight);
  cupRing.rotation.x = Math.PI / 2;
  cupRing.position.set(0, 1.12, 0);
  cupRing.userData.skipLines = true;
  torchGroup.add(cupRing);

  // 3. Circular torch observation gallery deck and open balustrade
  const galleryDeck = new THREE.Mesh(new THREE.CylinderGeometry(1.98, 1.88, 0.3, 20), copperHighlight);
  galleryDeck.position.set(0, 2.55, 0);
  galleryDeck.userData.skipLines = true;
  torchGroup.add(galleryDeck);

  const topRail = new THREE.Mesh(new THREE.TorusGeometry(1.92, 0.08, 8, 24), copperHighlight);
  topRail.rotation.x = Math.PI / 2;
  topRail.position.set(0, 3.38, 0);
  topRail.userData.skipLines = true;
  torchGroup.add(topRail);

  const midRail = new THREE.Mesh(new THREE.TorusGeometry(1.9, 0.055, 6, 24), copperDark);
  midRail.rotation.x = Math.PI / 2;
  midRail.position.set(0, 2.98, 0);
  midRail.userData.skipLines = true;
  torchGroup.add(midRail);

  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 0.78, 6), copperDark);
    post.position.set(Math.sin(a) * 1.9, 2.98, Math.cos(a) * 1.9);
    post.userData.skipLines = true;
    torchGroup.add(post);
  }

  // 4. Central cylindrical lantern house (with 8 recessed observation panes and top cornice ring)
  const lanternCore = new THREE.Mesh(new THREE.CylinderGeometry(1.06, 1.12, 1.65, 16), copperDay);
  lanternCore.position.set(0, 3.48, 0);
  lanternCore.userData.skipLines = true;
  torchGroup.add(lanternCore);

  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.92, 0.14), pedestalShadow);
    win.position.set(Math.sin(a) * 1.06, 3.55, Math.cos(a) * 1.06);
    win.rotation.y = a;
    win.userData.skipLines = true;
    torchGroup.add(win);
  }

  const flameCollar = new THREE.Mesh(new THREE.CylinderGeometry(1.28, 1.08, 0.34, 16), copperHighlight);
  flameCollar.position.set(0, 4.35, 0);
  flameCollar.userData.skipLines = true;
  torchGroup.add(flameCollar);

  // 5. 24K gold sculptural flame rising from the torch gallery rim
  const flameMesh = new THREE.Mesh(createSculptedFlameGeometry(), torchGoldDay);
  flameMesh.position.set(0, 4.45, 0);
  flameMesh.userData.isTorchFlame = true;
  flameMesh.userData.skipLines = true;
  torchGroup.add(flameMesh);

  const flameCore = new THREE.Mesh(
    new THREE.SphereGeometry(0.68, 10, 10),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.88 }),
  );
  flameCore.position.set(0, 6.45, 0);
  flameCore.visible = false;
  flameCore.userData.skipLines = true;
  torchGroup.add(flameCore);

  const torchLight = new THREE.PointLight(0xffb833, 0.8, 70, 1.2);
  torchLight.position.set(0, 7.2, 0);
  torchLight.userData.isTorchLight = true;
  torchGroup.add(torchLight);

  statueGroup.add(torchGroup);

  root.add(statueGroup);

  // Warm nighttime glow from the 25 crown windows
  const crownWinMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    emissive: new THREE.Color(0xffe09a),
    emissiveIntensity: 0.0,
    roughness: 0.25,
  });
  for (let i = 0; i < 11; i++) {
    const a = -0.88 + (i / 10) * 1.76;
    const cw = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.26, 0.14), crownWinMat);
    cw.position.set(-0.1 + Math.sin(a) * 1.62, 81.18, 0.25 + Math.cos(a) * 1.62);
    cw.rotation.y = a;
    cw.userData.skipLines = true;
    statueGroup.add(cw);
  }

  // Directional warm-white uplights on the pedestal and star bastion
  const statueTarget = new THREE.Object3D();
  statueTarget.position.set(0, 66, 0);
  root.add(statueTarget);
  const upSpots: THREE.SpotLight[] = [];
  for (const [ux, uy, uz] of [
    [-18, 18, 22],
    [18, 18, 22],
    [0, 18, -24],
  ] as const) {
    const sp = new THREE.SpotLight(0xfff1dc, 0, 145, 0.56, 0.55, 1.45);
    sp.position.set(ux, uy, uz);
    sp.target = statueTarget;
    root.add(sp);
    upSpots.push(sp);
  }

  // 4. Day/night mode toggle
  root.userData.setNightMode = (night: boolean) => {
    flameMesh.material = night ? torchGoldNight : torchGoldDay;
    flameCore.visible = night;
    torchLight.intensity = night ? 950 : 0.8;
    crownWinMat.emissiveIntensity = night ? 2.2 : 0.0;
    for (const spot of floodlights) spot.intensity = night ? 280 : 0;
    for (const up of upSpots) up.intensity = night ? 920 : 0;
  };

  return root;
}
