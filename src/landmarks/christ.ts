import * as THREE from "three";
import { type SurfaceKit } from "../surfaces";
import { stone, box } from "./_shared";

/**
 * 1024x1024 Mount Corcovado Christ the Redeemer weathered soapstone tesserae texture:
 * Captures 90+ years of tropical mountain weathering with warm gray-brown stone patina, soft rainwater streaks, subtle moss mottling, and fine triangular soapstone tiles.
 */
function makeSoapstoneMaps(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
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

  // Grounded, warm weathered gray-green cream stone base (avoids harsh stark white)
  ctx.fillStyle = "#b8b5a7";
  ctx.fillRect(0, 0, w, h);
  btx.fillStyle = "#808080";
  btx.fillRect(0, 0, w, h);

  let seed = 1931;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // 1. Broad natural erosion mottling (warm brown mineral patches, damp gray-slate stains, and sun-bleached pale spots)
  for (let i = 0; i < 280; i++) {
    const px = rand() * w;
    const py = rand() * h;
    const rad = 32 + rand() * 115;
    const pick = rand();
    const grad = ctx.createRadialGradient(px, py, 0, px, py, rad);
    if (pick < 0.42) {
      grad.addColorStop(0, "rgba(92, 89, 78, 0.16)"); // Deep weathered gray-brown erosion
    } else if (pick < 0.72) {
      grad.addColorStop(0, "rgba(104, 108, 92, 0.14)"); // Subtle greenish-gray mountain mist moss stains
    } else {
      grad.addColorStop(0, "rgba(208, 204, 192, 0.13)"); // Sun-bleached pale soapstone highlights
    }
    grad.addColorStop(1, "rgba(184, 181, 167, 0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(px, py, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  // 2. Feathered tropical rainwater runoff streaks (soft organic wash, no hard rectangular bars)
  for (let i = 0; i < 65; i++) {
    const sx = rand() * w;
    const sy = rand() * h;
    const rx = 14 + rand() * 28;
    const ry = 90 + rand() * 220;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.scale(1, ry / rx);
    const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
    grad.addColorStop(0, "rgba(76, 74, 62, 0.15)");
    grad.addColorStop(0.55, "rgba(90, 88, 76, 0.07)");
    grad.addColorStop(1, "rgba(184, 181, 167, 0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 3. Ultra-fine triangular soapstone mosaic tesserae micro-texture (low contrast, subtle tile relief up close)
  const step = 32;
  ctx.strokeStyle = "rgba(88, 85, 76, 0.11)";
  ctx.lineWidth = 1;
  btx.strokeStyle = "rgba(96, 96, 96, 0.28)";
  btx.lineWidth = 1;
  for (let y = 0; y < h; y += step) {
    for (let x = 0; x < w; x += step) {
      const shade = Math.round(182 + (rand() - 0.5) * 14);
      ctx.fillStyle = `rgba(${shade}, ${shade - 2}, ${shade - 10}, 0.22)`;
      ctx.fillRect(x, y, step, step);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + step, y + step);
      ctx.stroke();

      const bVal = Math.round(128 + (rand() - 0.5) * 26);
      btx.fillStyle = `rgb(${bVal},${bVal},${bVal})`;
      btx.fillRect(x + 1, y + 1, step - 2, step - 2);
      btx.beginPath();
      btx.moveTo(x, y);
      btx.lineTo(x + step, y + step);
      btx.stroke();
    }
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
 * Build Christ the Redeemer's lower fluted Doric-column tunic:
 * Captures the straight, deep Art Deco vertical drapery flutes of the lower robe.
 */
function createFlutedTunicGeometry(height: number): THREE.BufferGeometry {
  const geo = new THREE.CylinderGeometry(1, 1, height, 48, 10, false);
  geo.translate(0, height / 2, 0);
  const pos = geo.getAttribute("position");
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    if (Math.hypot(x, z) < 0.05) continue;
    const t = THREE.MathUtils.clamp(y / height, 0, 1);
    const ang = Math.atan2(z, x);
    const rx = THREE.MathUtils.lerp(2.62, 2.45, t);
    const rz = THREE.MathUtils.lerp(1.56, 1.44, t);
    const flute = Math.cos(ang * 18) * 0.16;
    pos.setX(i, Math.cos(ang) * (rx + flute));
    pos.setZ(i, Math.sin(ang) * (rz + flute * 0.85));
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/**
 * Build Christ the Redeemer's upper Art Deco sculpted mantle and torso:
 * Tall, slender heroic proportions (28.7 m statue body) with crisp diagonal chest mantle folds.
 */
function createArtDecoTorsoGeometry(height: number): THREE.BufferGeometry {
  const geo = new THREE.CylinderGeometry(1, 1, height, 48, 32, false);
  geo.translate(0, height / 2, 0);
  const pos = geo.getAttribute("position");

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    if (Math.hypot(x, z) < 0.05) continue;

    const t = THREE.MathUtils.clamp(y / height, 0, 1);
    const ang = Math.atan2(z, x);
    const cosA = Math.cos(ang);
    const sinA = Math.sin(ang);

    // Crisp, slender Art Deco flattened chest/back volume (avoids barrel-chested bulk and blends cleanly into sleeve depth)
    let rx: number;
    let rz: number;
    if (t < 0.82) {
      const k = t / 0.82;
      rx = THREE.MathUtils.lerp(2.72, 2.95, k);
      rz = THREE.MathUtils.lerp(1.62, 1.46, k);
    } else if (t < 0.92) {
      const k = (t - 0.82) / 0.1;
      rx = THREE.MathUtils.lerp(2.95, 2.45, k);
      rz = THREE.MathUtils.lerp(1.46, 1.24, k);
    } else {
      const k = (t - 0.92) / 0.08;
      const dome = Math.cos(k * Math.PI * 0.5);
      rx = 0.86 + (2.45 - 0.86) * dome;
      rz = 0.82 + (1.24 - 0.82) * dome;
    }

    // 1. Signature sleeve-to-sleeve U-shaped draped collar fold (subtle bas-relief curving from both shoulders across the chest)
    const frontFactor = Math.max(0, sinA);
    const uDrapeTargetT = 0.72 + Math.pow(Math.abs(cosA), 1.6) * 0.14;
    const uDrape = Math.exp(-Math.pow((t - uDrapeTargetT) / 0.075, 2)) * 0.26 * frontFactor;

    // 2. Crisp diagonal Art Deco fold sweeping from right chest to left waist (restrained depth, never bulbous)
    const diagPhase = t - 0.42 + cosA * 0.34;
    const diagFold = Math.exp(-Math.pow(diagPhase / 0.12, 2)) * 0.16 * frontFactor * (t < 0.7 ? 1 : 0);
    const vertFolds =
      (Math.sin(ang * 12) * 0.08 + Math.cos(ang * 6 - t * 1.4) * 0.07) *
      (1 - Math.max(0, (t - 0.78) / 0.22));

    // Angled hemline sloping higher on the right per reference photos
    let ny = y;
    if (t < 0.12) {
      const hemWeight = 1 - t / 0.12;
      ny += cosA * 1.25 * hemWeight * (0.4 + 0.6 * frontFactor);
    }

    const shoulderFade = t > 0.88 ? Math.max(0, 1 - (t - 0.88) / 0.12) : 1;
    const rAdd = (uDrape + diagFold + vertFolds) * shoulderFade;

    pos.setX(i, cosA * (rx + rAdd * 0.75));
    pos.setY(i, ny);
    pos.setZ(i, sinA * (rz + rAdd));
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/**
 * Build Christ the Redeemer's sculpted tapered Art Deco sleeve geometry:
 * Proportioned to the 28.7 m torso (shoulder at y = 34.8 m, ~28.6 m arm span).
 */
function createArtDecoSleeveGeometry(side: -1 | 1): THREE.BufferGeometry {
  const segsX = 18;
  const segsY = 12;
  const startX = 1.45; // Inset deeply into the shoulder/torso junction to eliminate any seam step
  const len = 10.8; // |x| extends from 1.45 m to 12.25 m
  const geo = new THREE.BoxGeometry(len, 1, 1, segsX, segsY, 6);
  const pos = geo.getAttribute("position");

  for (let i = 0; i < pos.count; i++) {
    const lx = pos.getX(i);
    const ly = pos.getY(i);
    const lz = pos.getZ(i);

    const u = THREE.MathUtils.clamp((side * lx + len / 2) / len, 0, 1);
    const v = ly + 0.5;

    // Shoulder line blends smoothly from torso and slopes gently downward toward the wrist
    const topY = 34.62 - u * 0.48;
    const botY = 28.4 + Math.pow(u, 0.84) * 3.75;
    const wy = THREE.MathUtils.lerp(botY, topY, v);

    // Depth matches the flattened torso (~2.55 m at shoulder tapering to ~1.22 m at cuff) for a seamless transition
    const baseThick =
      THREE.MathUtils.lerp(0.88, 2.52, Math.pow(v, 0.62)) * THREE.MathUtils.lerp(1.0, 0.52, u);
    const pleatWave = Math.sin(u * Math.PI * 8) * 0.11 * (1 - v * 0.5);
    const wz = lz * (baseThick + pleatWave);

    // Smooth rounded upper arch along shoulder and arm
    const archY = v > 0.78 ? Math.cos(lz * Math.PI) * 0.24 * ((v - 0.78) / 0.22) : 0;

    pos.setX(i, side * (startX + u * len));
    pos.setY(i, wy + archY);
    pos.setZ(i, wz);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/**
 * Build Christ the Redeemer's 1:8 classical heroic-proportion head and parted wavy hair (~3.6 m tall):
 * Refined head-to-body ratio with compassionate downward gaze and seamless swept hair hood.
 */
function createChristHeadGroup(
  soap: THREE.MeshStandardMaterial,
  soapDark: THREE.MeshStandardMaterial,
  shadow: THREE.MeshStandardMaterial,
): THREE.Group {
  const headGroup = new THREE.Group();
  // Per side-profile photos: head leans forward and bows ~22 deg compassionately with a smooth neck transition
  headGroup.position.set(0, 37.1, 0.72);
  headGroup.rotation.x = 0.42;
  headGroup.scale.setScalar(0.76);

  // 1. Unified sculpted cranium, face, and tapered bearded jaw (single continuous mesh with no detached sphere artifacts)
  const skullGeo = new THREE.SphereGeometry(1.78, 30, 26);
  const pos = skullGeo.getAttribute("position");
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    x *= 0.78;
    y *= 1.18;
    z *= 0.96;
    if (z > 0.35 && y < -0.35) {
      // Smoothly tapered Art Deco pointed beard and jawline profile
      const k = Math.min(1, (-y - 0.35) / 1.75);
      x *= 1 - k * 0.34;
      y -= k * 0.55;
      z += k * 0.26 * Math.max(0, 1 - Math.abs(x) / 1.1);
    }
    if (z > 0.75 && y > 0.22 && y < 0.7) {
      z += 0.14;
    }
    if (z > 0.85 && y > -0.15 && y < 0.3 && Math.abs(x) > 0.2 && Math.abs(x) < 0.82) {
      z -= 0.13;
    }
    pos.setXYZ(i, x, y, z);
  }
  pos.needsUpdate = true;
  skullGeo.computeVertexNormals();
  const skull = new THREE.Mesh(skullGeo, soap);
  skull.userData.skipLines = true;
  headGroup.add(skull);

  // Solid sculpted nose bridge integrated seamlessly into the face
  const nose = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.22, 0.92, 6), soap);
  nose.scale.set(0.85, 1.0, 1.35);
  nose.position.set(0, 0.06, 1.62);
  nose.rotation.x = -0.22;
  nose.userData.skipLines = true;
  headGroup.add(nose);

  // Soft sculpted mustache line
  const stacheCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.54, -0.84, 1.42),
    new THREE.Vector3(-0.22, -0.7, 1.66),
    new THREE.Vector3(0, -0.66, 1.72),
    new THREE.Vector3(0.22, -0.7, 1.66),
    new THREE.Vector3(0.54, -0.84, 1.42),
  ]);
  const stache = new THREE.Mesh(new THREE.TubeGeometry(stacheCurve, 12, 0.11, 8, false), soapDark);
  stache.userData.skipLines = true;
  headGroup.add(stache);

  // 2. Signature single-mesh seamless swept-back hair hood:
  // One continuous mesh flowing smoothly from the rounded crown down behind the ears into the shoulders, avoiding stepped cylinder seams
  const hoodGeo = new THREE.SphereGeometry(1.94, 32, 26);
  const hPos = hoodGeo.getAttribute("position");
  for (let i = 0; i < hPos.count; i++) {
    let x = hPos.getX(i);
    let y = hPos.getY(i);
    let z = hPos.getZ(i);
    x *= 0.88;
    y *= 1.1;
    z *= 1.02;
    // Recess forehead/face area to frame the visage cleanly while sweeping thick wavy hair down behind the head and ears
    if (z > 0.45 && y < 1.35) {
      const faceMask = Math.min(1, (z - 0.45) / 1.1) * Math.min(1, (1.35 - y) / 1.4);
      z -= faceMask * 0.95;
    }
    if (y < 0.2 && z < 0.55) {
      const backWeight = Math.min(1, (0.55 - z) / 1.6);
      const downK = Math.min(1, (0.2 - y) / 2.2);
      // Flow smoothly down to the shoulders and flare gently back with the bowed head angle
      y -= downK * backWeight * 2.15;
      z -= downK * backWeight * 0.88;
      x *= 1 + downK * backWeight * 0.24;
    }
    hPos.setXYZ(i, x, y, z);
  }
  hPos.needsUpdate = true;
  hoodGeo.computeVertexNormals();
  const hairHood = new THREE.Mesh(hoodGeo, soapDark);
  hairHood.position.set(0, 0.15, -0.22);
  hairHood.userData.skipLines = true;
  headGroup.add(hairHood);

  for (const side of [-1, 1] as const) {

    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.13, 0.2), soap);
    brow.position.set(side * 0.46, 0.44, 1.62);
    brow.rotation.z = side * -0.12;
    brow.userData.skipLines = true;
    headGroup.add(brow);

    const eyeShadow = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), shadow);
    eyeShadow.scale.set(1.45, 0.38, 0.36);
    eyeShadow.position.set(side * 0.46, 0.2, 1.6);
    eyeShadow.userData.skipLines = true;
    headGroup.add(eyeShadow);
  }

  return headGroup;
}

/**
 * Build the calibrated blessing hand of Christ the Redeemer:
 * Palm faces slightly forward toward Rio, with slender gently curved fingers and a naturally relaxed thumb.
 */
function createBlessingHand(side: -1 | 1, soap: THREE.MeshStandardMaterial): THREE.Group {
  const handGroup = new THREE.Group();
  // Tight wrist junction with no visible gap
  handGroup.position.set(side * 13.18, 33.8, 0.05);
  handGroup.rotation.set(0.12, side * 0.06, side * -0.04);

  // Full, rounded sculptural palm volume
  const palmGeo = new THREE.SphereGeometry(0.68, 16, 12);
  const palm = new THREE.Mesh(palmGeo, soap);
  palm.scale.set(1.22, 0.88, 0.42);
  palm.position.set(side * 0.42, 0, 0);
  palm.userData.skipLines = true;
  handGroup.add(palm);

  // Four fingers held closely together, extending straight with a gentle inward curve toward the palm
  const fingerSpecs = [
    { y: 0.3, len: 1.12, thick: 0.125 },
    { y: 0.1, len: 1.24, thick: 0.13 },
    { y: -0.1, len: 1.15, thick: 0.125 },
    { y: -0.29, len: 0.94, thick: 0.115 },
  ];
  for (const fc of fingerSpecs) {
    const fCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.82, fc.y, 0.0),
      new THREE.Vector3(side * (0.82 + fc.len * 0.55), fc.y - 0.02, 0.1),
      new THREE.Vector3(side * (0.82 + fc.len), fc.y - 0.06, 0.24),
    ]);
    const finger = new THREE.Mesh(new THREE.TubeGeometry(fCurve, 10, fc.thick, 8, false), soap);
    finger.userData.skipLines = true;
    handGroup.add(finger);

    const tip = new THREE.Mesh(new THREE.SphereGeometry(fc.thick * 0.96, 8, 6), soap);
    tip.position.set(side * (0.82 + fc.len), fc.y - 0.06, 0.24);
    tip.userData.skipLines = true;
    handGroup.add(tip);
  }

  // Thumb resting naturally alongside the index finger with a gentle bend
  const thumbCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(side * 0.22, 0.36, 0.08),
    new THREE.Vector3(side * 0.62, 0.54, 0.22),
    new THREE.Vector3(side * 1.02, 0.52, 0.32),
  ]);
  const thumb = new THREE.Mesh(new THREE.TubeGeometry(thumbCurve, 8, 0.135, 8, false), soap);
  thumb.userData.skipLines = true;
  handGroup.add(thumb);

  const thumbTip = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), soap);
  thumbTip.position.set(side * 1.02, 0.52, 0.32);
  thumbTip.userData.skipLines = true;
  handGroup.add(thumbTip);

  return handGroup;
}

/**
 * Christ the Redeemer (Mount Corcovado, Rio de Janeiro, Brazil)
 * Reconstructed to authentic heroic proportions (30 m statue / 8 m dark-gray chapel pedestal):
 * - Weathered soapstone tesserae texture (rainwater streaks, subtle moss mottling, fine triangular tiles)
 * - Compact Mount Corcovado summit curved viewing terrace, front stairs, and dark charcoal chamfered octagonal chapel pedestal
 * - 1:8 heroic-proportion bowed head, 18-flute columnar lower tunic, diagonal Art Deco chest mantle, tapered sleeves, and blessing hands
 */
export function createChrist(_kit: SurfaceKit) {
  const root = new THREE.Group();
  root.name = "ChristTheRedeemer";

  const { map: soapMap, bumpMap: soapBump } = makeSoapstoneMaps();

  const soap = new THREE.MeshStandardMaterial({
    map: soapMap,
    bumpMap: soapBump,
    bumpScale: 0.45,
    color: 0xc8c5b8, // Warm weathered limestone/soapstone tone (never harsh pure white)
    roughness: 0.76,
    metalness: 0.02,
  });
  soap.userData.metersPerTile = 8.5;

  const soapDark = new THREE.MeshStandardMaterial({
    map: soapMap,
    bumpMap: soapBump,
    bumpScale: 0.42,
    color: 0xaeaba0,
    roughness: 0.82,
    metalness: 0.02,
  });
  soapDark.userData.metersPerTile = 8.5;

  const shadow = stone(0x7c796f, 0.9);
  const darkPedestal = stone(0x282724, 0.8, 0.08);
  const darkPedTrim = stone(0x3e3c38, 0.76, 0.08);
  const plazaStone = stone(0xa8a397, 0.86);
  const parapetStone = stone(0xbdb8ac, 0.82);
  const rock = stone(0x5c5951, 0.94);

  // =========================================================================
  // 1. Compact Mount Corcovado summit rock base, curved viewing terrace, and front ceremonial stairs (y = 0 to 4.4 m)
  // =========================================================================
  const mountainBase = new THREE.Mesh(new THREE.CylinderGeometry(16.8, 21.5, 2.8, 16), rock);
  mountainBase.position.set(0, 1.4, 0);
  mountainBase.userData.skipLines = true;
  root.add(mountainBase);

  const plazaCyl = new THREE.Mesh(new THREE.CylinderGeometry(13.8, 14.4, 1.6, 28), plazaStone);
  plazaCyl.position.set(0, 3.6, 0);
  root.add(plazaCyl);

  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    if (Math.cos(a) > 0.88) continue;
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.36, 1.0, 0.36), parapetStone);
    post.position.set(Math.sin(a) * 13.4, 4.9, Math.cos(a) * 13.4);
    post.rotation.y = a;
    post.userData.skipLines = true;
    root.add(post);

    const aMid = a + Math.PI / 24;
    if (Math.cos(aMid) <= 0.88) {
      const seg = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.82, 0.24), parapetStone);
      seg.position.set(Math.sin(aMid) * 13.4, 4.82, Math.cos(aMid) * 13.4);
      seg.rotation.y = aMid;
      seg.userData.skipLines = true;
      root.add(seg);
    }
  }

  for (let s = 0; s < 7; s++) {
    const sy = 4.25 - s * 0.4;
    const sz = 13.4 + s * 1.05;
    box(root, plazaStone, 6.2, 0.44, 1.15, 0, sy - 0.44, sz);
  }
  box(root, plazaStone, 7.2, 1.5, 3.8, 0, 0.3, 21.8);
  for (const sx of [-3.3, 3.3]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.2, 9.2), parapetStone);
    rail.position.set(sx, 3.6, 17.0);
    rail.rotation.x = 0.34;
    root.add(rail);
  }

  // =========================================================================
  // 2. Proportioned dark charcoal chamfered octagonal chapel pedestal (y = 4.4 to 11.8 m, 7.4 m tall, 9.4 m wide)
  // =========================================================================
  const pedGeo = new THREE.CylinderGeometry(4.55, 4.95, 6.4, 8);
  pedGeo.rotateY(Math.PI / 8);
  const pedMesh = new THREE.Mesh(pedGeo, darkPedestal);
  pedMesh.position.set(0, 7.6, 0);
  root.add(pedMesh);

  const pedFootGeo = new THREE.CylinderGeometry(5.15, 5.35, 0.65, 8);
  pedFootGeo.rotateY(Math.PI / 8);
  const pedFoot = new THREE.Mesh(pedFootGeo, darkPedTrim);
  pedFoot.position.set(0, 4.72, 0);
  root.add(pedFoot);

  const pedCapGeo = new THREE.CylinderGeometry(4.95, 4.7, 0.6, 8);
  pedCapGeo.rotateY(Math.PI / 8);
  const pedCap = new THREE.Mesh(pedCapGeo, darkPedTrim);
  pedCap.position.set(0, 11.1, 0);
  root.add(pedCap);

  // Two-tier weathered soapstone plinth beneath the statue's feet (y = 11.4 to 12.2 m)
  box(root, soapDark, 6.6, 0.45, 5.4, 0, 11.4, 0);
  box(root, soap, 5.6, 0.38, 4.6, 0, 11.85, 0);

  // Recessed rear Chapel of Our Lady of Aparecida entrance & simple front bronze plaque
  box(root, darkPedTrim, 2.8, 3.8, 0.55, 0, 4.7, -4.6);
  box(root, stone(0x161412, 0.96), 1.9, 3.1, 0.35, 0, 4.7, -4.78);
  box(root, darkPedTrim, 2.7, 1.65, 0.18, 0, 7.2, 4.5);

  // =========================================================================
  // 3. Christ the Redeemer statue body (y = 12.2 to 39.2 m, 27 m statue forming a 3.7:1 heroic ratio with the pedestal)
  // =========================================================================
  // A. Lower 18-flute Doric-column tunic (y = 12.2 to 22.0 m)
  const lowerTunic = new THREE.Mesh(createFlutedTunicGeometry(9.8), soap);
  lowerTunic.position.set(0, 12.2, 0);
  lowerTunic.userData.skipLines = true;
  root.add(lowerTunic);

  for (const fx of [-0.95, 0.95]) {
    const foot = new THREE.Mesh(new THREE.SphereGeometry(0.62, 10, 8), soap);
    foot.scale.set(0.85, 0.52, 1.5);
    foot.position.set(fx, 12.42, 1.38);
    foot.userData.skipLines = true;
    root.add(foot);
  }

  // B. Upper Art Deco diagonal mantle and torso (tilted 2 deg forward for a compassionate downward gaze)
  const upperTorso = new THREE.Mesh(createArtDecoTorsoGeometry(15.2), soap);
  upperTorso.position.set(0, 20.4, 0);
  upperTorso.rotation.x = 0.035;
  upperTorso.userData.skipLines = true;
  root.add(upperTorso);

  // Sacred Heart bas-relief on the chest (fitted flush to the flattened chest plane)
  const heart = new THREE.Mesh(new THREE.SphereGeometry(0.46, 12, 10), soapDark);
  heart.scale.set(0.92, 1.15, 0.34);
  heart.position.set(0, 32.35, 1.82);
  heart.userData.skipLines = true;
  root.add(heart);



  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 1.05, 2.5, 16), soap);
  neck.position.set(0, 35.62, 0.52);
  neck.rotation.x = 0.32;
  neck.userData.skipLines = true;
  root.add(neck);

  // C. Left/right Art Deco tapered sleeves, forearms, and blessing hands (angled ~7 deg forward and slightly downward in an embracing gesture)
  for (const side of [-1, 1] as const) {
    const armPivot = new THREE.Group();
    const pivotX = side * 2.25;
    const pivotY = 34.2;
    armPivot.position.set(pivotX, pivotY, 0.32);
    // side=+1 (+X arm) rotates negative around Y toward +Z; side=-1 (-X arm) rotates positive around Y toward +Z
    armPivot.rotation.set(0.03, side * -0.125, side * -0.025);

    const sleeveGeo = createArtDecoSleeveGeometry(side);
    sleeveGeo.translate(-pivotX, -pivotY, 0);
    const sleeveMesh = new THREE.Mesh(sleeveGeo, soap);
    sleeveMesh.userData.skipLines = true;
    armPivot.add(sleeveMesh);

    const cuffRim = new THREE.Mesh(new THREE.BoxGeometry(0.3, 2.28, 1.12), soapDark);
    cuffRim.position.set(side * 12.2 - pivotX, 33.12 - pivotY, 0);
    cuffRim.userData.skipLines = true;
    armPivot.add(cuffRim);

    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.54, 1.25, 14), soap);
    forearm.rotation.z = side * (Math.PI / 2);
    forearm.position.set(side * 12.72 - pivotX, 33.82 - pivotY, 0.04);
    forearm.userData.skipLines = true;
    armPivot.add(forearm);

    const hand = createBlessingHand(side, soap);
    hand.position.x -= pivotX;
    hand.position.y -= pivotY;
    armPivot.add(hand);

    root.add(armPivot);
  }

  // D. 1:8 heroic-proportion bowed head and wavy hair
  root.add(createChristHeadGroup(soap, soapDark, shadow));

  // =========================================================================
  // 4. Iconic Corcovado summit nighttime floodlights, warm chapel glow, and terrace uplights
  // =========================================================================
  const chapelGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfde68a,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.0,
    roughness: 0.3,
  });
  const chapelPane = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.7, 0.18), chapelGlowMat);
  chapelPane.position.set(0, 6.2, -4.92);
  chapelPane.userData.skipLines = true;
  root.add(chapelPane);

  const uplightLensMat = new THREE.MeshStandardMaterial({
    color: 0xfffbeb,
    emissive: 0xffd27d,
    emissiveIntensity: 0.0,
    roughness: 0.2,
  });
  for (const [ux, uz] of [
    [-3.1, 2.8],
    [3.1, 2.8],
    [-3.1, -2.8],
    [3.1, -2.8],
  ] as const) {
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.18, 10), uplightLensMat);
    lens.position.set(ux, 11.45, uz);
    lens.userData.skipLines = true;
    root.add(lens);
  }

  const statueTarget = new THREE.Object3D();
  statueTarget.position.set(0, 31, 0);
  root.add(statueTarget);

  const upSpotL = new THREE.SpotLight(0xffe9c7, 0, 95, 0.58, 0.6, 1.6);
  upSpotL.position.set(-10, 12.2, 10);
  upSpotL.target = statueTarget;

  const upSpotR = new THREE.SpotLight(0xffe9c7, 0, 95, 0.58, 0.6, 1.6);
  upSpotR.position.set(10, 12.2, 10);
  upSpotR.target = statueTarget;

  const backRim = new THREE.PointLight(0x9fbce0, 0, 85, 1.75);
  backRim.position.set(0, 30, -18);
  const chapelLight = new THREE.PointLight(0xffc980, 0, 36, 1.8);
  chapelLight.position.set(0, 7.2, -9);
  root.add(upSpotL, upSpotR, backRim, chapelLight);

  root.userData.setNightMode = (isNight: boolean) => {
    upSpotL.intensity = isNight ? 360 : 0.0;
    upSpotR.intensity = isNight ? 360 : 0.0;
    backRim.intensity = isNight ? 130 : 0.0;
    chapelLight.intensity = isNight ? 55 : 0.0;
    chapelGlowMat.emissiveIntensity = isNight ? 0.65 : 0.0;
    uplightLensMat.emissiveIntensity = isNight ? 1.15 : 0.0;
    soap.emissive.setHex(isNight ? 0x262018 : 0x000000);
    soap.emissiveIntensity = isNight ? 0.06 : 0.0;
    soapDark.emissive.setHex(0x000000);
    soapDark.emissiveIntensity = 0.0;
    rock.emissive.setHex(0x000000);
    rock.emissiveIntensity = 0.0;
  };

  return root;
}
