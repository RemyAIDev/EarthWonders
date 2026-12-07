import * as THREE from "three";
import { type SurfaceKit } from "../surfaces";
import { box, cyl } from "./_shared";

/**
 * Procedurally generates weathered Rano Raraku volcanic tuff texture
 */
function makeVolcanicTuffTexture(warmTint: boolean): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const cv = document.createElement("canvas");
  cv.width = 256;
  cv.height = 256;
  const ctx = cv.getContext("2d");
  if (!ctx) return null;

  ctx.fillStyle = warmTint ? "#b7a78e" : "#9f947f";
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 650; i++) {
    const x = (i * 97 + 13) % 256;
    const y = (i * 151 + 29) % 256;
    const r = 1 + (i % 4);
    if (i % 7 === 0) {
      ctx.fillStyle = "rgba(186, 166, 118, 0.34)";
    } else if (i % 3 === 0) {
      ctx.fillStyle = "rgba(72, 65, 56, 0.22)";
    } else {
      ctx.fillStyle = "rgba(224, 214, 195, 0.22)";
    }
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Procedurally generates dry-laid basalt Ahu platform stone texture
 */
function makeBasaltMasonryTexture(): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const cv = document.createElement("canvas");
  cv.width = 512;
  cv.height = 128;
  const ctx = cv.getContext("2d");
  if (!ctx) return null;

  ctx.fillStyle = "#504c45";
  ctx.fillRect(0, 0, 512, 128);

  const rows = 3;
  const rh = 128 / rows;
  for (let r = 0; r < rows; r++) {
    let x = -(r % 2) * 28;
    let idx = 0;
    while (x < 512) {
      const bw = 48 + ((r * 19 + idx * 31) % 30);
      const shade = 92 + ((r * 23 + idx * 17) % 26);
      ctx.fillStyle = `rgb(${shade + 6},${shade + 2},${shade - 6})`;
      ctx.fillRect(x + 2, r * rh + 2, bw - 4, rh - 4);
      x += bw;
      idx++;
    }
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(5, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Easter Island Moai Statues (Ahu Tongariki) - monolithic carved edition:
 * - Authentic monolithic volcanic tuff sculpting: torso, forward-leaning thick neck, and elongated head form one continuous ExtrudeGeometry profile with rounded shoulders and belly
 * - Classic head-to-body ratio: head is ~40% of total height and ~68% of shoulder width, with a stout neck sweeping forward from the collarbones into the sharp jaw
 * - Carved heavy overhanging brow ridge, deep shadowed eye sockets, long concave nose bridge, flared curling nostrils, thin pursed low-set lips, and tall flat ears
 * - Low 1.6 m basalt Ahu platform + 15 tightly spaced shoulder-to-shoulder Moai (including #11 with a red scoria Pukao topknot)
 */
export function createMoaiTongariki(_kit: SurfaceKit): THREE.Group {
  const root = new THREE.Group();

  const tuffTexA = makeVolcanicTuffTexture(false);
  const tuffTexB = makeVolcanicTuffTexture(true);
  const basaltTex = makeBasaltMasonryTexture();

  const tuffMat = new THREE.MeshStandardMaterial({
    color: tuffTexA ? 0xffffff : 0x9f947f,
    map: tuffTexA,
    roughness: 0.9,
    metalness: 0.03,
  });
  const tuffWarmMat = new THREE.MeshStandardMaterial({
    color: tuffTexB ? 0xffffff : 0xb7a78e,
    map: tuffTexB,
    roughness: 0.88,
    metalness: 0.03,
  });
  const eyeSocketMat = new THREE.MeshStandardMaterial({
    color: 0x352f27,
    roughness: 0.96,
  });
  const basaltMat = new THREE.MeshStandardMaterial({
    color: basaltTex ? 0xffffff : 0x6a655c,
    map: basaltTex,
    roughness: 0.92,
    metalness: 0.04,
  });
  const scoriaRedMat = new THREE.MeshStandardMaterial({
    color: 0x9e4330,
    roughness: 0.9,
    metalness: 0.03,
  });
  const pebbleMat = new THREE.MeshStandardMaterial({
    color: 0x7c7669,
    roughness: 0.96,
  });

  // 1. Low grounded basalt Ahu ceremonial platform (1.6 m high, 4.6 m wide, 68 m long)
  const platformTopY = 1.6;
  const mainAhu = new THREE.Mesh(new THREE.BoxGeometry(4.6, platformTopY, 68), basaltMat);
  mainAhu.position.set(0, platformTopY / 2, 0);
  mainAhu.userData.keepUv = true;
  root.add(mainAhu);

  for (const sz of [-1, 1]) {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.95, 13), basaltMat);
    wing.position.set(0.2, 0.475, sz * 40.5);
    wing.userData.keepUv = true;
    root.add(wing);
  }
  const apron = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.28, 66), pebbleMat);
  apron.position.set(5.2, 0.36, 0);
  apron.rotation.z = -0.1;
  root.add(apron);

  // 2. Monolithic Moai main profile ExtrudeGeometry (normalized height 10.0 units, facing +X):
  //    Continuous slightly forward-leaning stone back from waist to occiput; front sweeps smoothly from belly -> chest -> thick neck -> sharp jaw -> cheek -> crown
  const monolithProfile = new THREE.Shape();
  monolithProfile.moveTo(-0.88, 0.0);    // Lower back base
  monolithProfile.lineTo(0.92, 0.0);     // Lower front belly base
  monolithProfile.lineTo(1.02, 1.8);     // Gently protruding rounded belly
  monolithProfile.lineTo(0.86, 4.4);     // Upper chest taper
  monolithProfile.lineTo(0.68, 5.15);    // Collarbone and thick neck base (slight inward recess)
  monolithProfile.lineTo(0.86, 5.95);    // Stout forward-leaning neck sweeping up to the jaw underside (+X lean)
  monolithProfile.lineTo(1.16, 6.18);    // Sharp projecting square jawline
  monolithProfile.lineTo(1.06, 6.72);    // Chin and mouth plane
  monolithProfile.lineTo(0.94, 7.2);     // Cheek plane
  monolithProfile.lineTo(0.86, 8.75);    // Recessed eye socket plane
  monolithProfile.lineTo(0.98, 9.65);    // High slightly receding forehead
  monolithProfile.lineTo(-0.14, 10.0);   // Flat slightly sloped crown
  monolithProfile.lineTo(-0.56, 9.2);    // Sloped back of head
  monolithProfile.lineTo(-0.64, 6.2);    // Continuous nape and back surface
  monolithProfile.lineTo(-0.88, 0.0);
  monolithProfile.closePath();

  // Monolithic core width 1.34 (~1.58 with bevel, ~68% of ~2.32 shoulder width: sturdy yet balanced)
  const monolithGeo = new THREE.ExtrudeGeometry(monolithProfile, {
    depth: 1.32,
    bevelEnabled: true,
    bevelThickness: 0.14,
    bevelSize: 0.12,
    bevelSegments: 2,
  });
  monolithGeo.translate(0, 0, -0.66);

  // 3. Build a single monolithic Moai statue
  const buildMoai = (height: number, widthScale: number, hasPukao: boolean, warmStone: boolean) => {
    const g = new THREE.Group();
    const mat = warmStone ? tuffWarmMat : tuffMat;
    const h = height;
    const w = widthScale;
    const sy = h / 10.0; // Scale normalized 10-unit profile to true meter height

    // 3.1 Monolithic main stone body (torso + forward-leaning neck + head as one piece)
    const core = new THREE.Mesh(monolithGeo, mat);
    core.scale.set(w * 0.88, sy, w * 0.96);
    core.userData.keepUv = true;
    g.add(core);

    // 3.2 Broad rounded shoulders and torso flanks (wrapping lower torso y = 0 ~ 5.25 and tapering smoothly into the neck)
    const shoulderH = 5.25 * sy;
    const shoulderPts = [
      new THREE.Vector2(1.16 * w, 0),
      new THREE.Vector2(1.22 * w, shoulderH * 0.35),
      new THREE.Vector2(1.15 * w, shoulderH * 0.78),
      new THREE.Vector2(0.86 * w, shoulderH),
    ];
    const sideMass = new THREE.Mesh(new THREE.LatheGeometry(shoulderPts, 14), mat);
    sideMass.scale.set(0.68, 1.0, 1.04);
    sideMass.position.set(0.02 * w, 0, 0);
    sideMass.userData.keepUv = true;
    g.add(sideMass);

    // Close-carved upper arms and slender forearms/fingers resting across the belly
    for (const sz of [-1, 1]) {
      box(g, mat, 0.38 * w, 3.6 * sy, 0.3 * w, 0.08 * w, 0.9 * sy, sz * 1.18 * w);
      box(g, mat, 0.24 * w, 0.42 * sy, 0.9 * w, 0.78 * w, 0.95 * sy, sz * 0.56 * w);
    }

    // 3.3 Iconic Moai facial features on the monolithic head (positioned in normalized head span y in [6.18, 10.0])
    // Flat overhanging heavy brow ridge shading the eye sockets
    box(g, mat, 0.48 * w, 0.34 * sy, 1.48 * w, 0.92 * w, 8.85 * sy, 0);

    // Deep shadowed eye sockets directly beneath the brow ridge
    for (const sz of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.22 * w, 8, 6), eyeSocketMat);
      eye.scale.set(0.55, 0.72, 1.25);
      eye.position.set(0.86 * w, 8.66 * sy, sz * 0.38 * w);
      eye.userData.skipLines = true;
      g.add(eye);
    }

    // Classic long concave high nose bridge sweeping down to wide nostrils
    const noseBridge = new THREE.Mesh(new THREE.CylinderGeometry(0.14 * w, 0.25 * w, 1.55 * sy, 6), mat);
    noseBridge.scale.set(1.3, 1.0, 0.88);
    noseBridge.position.set(1.02 * w, 8.05 * sy, 0);
    noseBridge.rotation.z = 0.14;
    g.add(noseBridge);

    // Flared curling nostrils at the nose base
    box(g, mat, 0.34 * w, 0.28 * sy, 0.76 * w, 1.1 * w, 7.22 * sy, 0);
    for (const sz of [-1, 1]) {
      const nostril = new THREE.Mesh(new THREE.SphereGeometry(0.16 * w, 8, 6), mat);
      nostril.scale.set(0.9, 0.85, 0.8);
      nostril.position.set(1.05 * w, 7.3 * sy, sz * 0.34 * w);
      g.add(nostril);
    }

    // Low-set thin pursed protruding lips and lip-line shadow
    box(g, mat, 0.26 * w, 0.18 * sy, 0.68 * w, 0.98 * w, 6.68 * sy, 0);
    box(g, eyeSocketMat, 0.08 * w, 0.06 * sy, 0.58 * w, 1.05 * w, 6.66 * sy, 0);

    // Long flat rectangular pendant ears flanking the head
    for (const sz of [-1, 1]) {
      box(g, mat, 0.26 * w, 1.35 * sy, 0.14 * w, 0.12 * w, 7.25 * sy, sz * 0.74 * w);
    }

    // Puna Pau red scoria topknot (Pukao)
    if (hasPukao) {
      cyl(g, scoriaRedMat, 0.92 * w, 1.04 * w, 1.28 * w, 0.28 * w, h + 0.02, 0, 14);
      cyl(g, scoriaRedMat, 0.44 * w, 0.56 * w, 0.42 * w, 0.28 * w, h + 1.28 * w, 0, 10);
    }

    return g;
  };

  // 4. 15 tightly spaced shoulder-to-shoulder Moai (including the 8.8 m main statue and #11 with red Pukao)
  const moaiSpecs: Array<{ z: number; h: number; w: number; pukao: boolean; warm: boolean; yaw: number }> = [
    { z: -29.8, h: 5.9, w: 0.88, pukao: false, warm: false, yaw: 0.04 },
    { z: -25.6, h: 6.7, w: 0.94, pukao: false, warm: true, yaw: -0.02 },
    { z: -21.2, h: 7.4, w: 0.98, pukao: false, warm: false, yaw: 0.02 },
    { z: -17.0, h: 6.4, w: 0.9, pukao: false, warm: false, yaw: -0.03 },
    { z: -12.6, h: 7.9, w: 1.04, pukao: false, warm: true, yaw: 0.02 },
    { z: -8.3, h: 7.0, w: 0.96, pukao: false, warm: false, yaw: 0.0 },
    { z: -3.8, h: 8.8, w: 1.12, pukao: false, warm: true, yaw: -0.02 },
    { z: 0.7, h: 7.5, w: 0.98, pukao: false, warm: false, yaw: 0.02 },
    { z: 4.9, h: 6.8, w: 0.94, pukao: false, warm: true, yaw: -0.01 },
    { z: 9.1, h: 7.2, w: 0.96, pukao: false, warm: false, yaw: 0.03 },
    { z: 13.4, h: 7.1, w: 0.98, pukao: true, warm: true, yaw: 0.0 },
    { z: 17.7, h: 6.4, w: 0.92, pukao: false, warm: false, yaw: -0.02 },
    { z: 21.8, h: 6.2, w: 0.9, pukao: false, warm: true, yaw: 0.01 },
    { z: 25.9, h: 6.7, w: 0.94, pukao: false, warm: false, yaw: -0.03 },
    { z: 30.0, h: 5.8, w: 0.86, pukao: false, warm: true, yaw: 0.03 },
  ];

  for (const spec of moaiSpecs) {
    const m = buildMoai(spec.h, spec.w, spec.pukao, spec.warm);
    m.position.set(0, platformTopY, spec.z);
    m.rotation.y = spec.yaw;
    root.add(m);
  }

  // Scattered red scoria topknots and lone "traveling" Moai in the foreground
  cyl(root, scoriaRedMat, 0.9, 1.02, 1.25, 18, 0, -15, 12);
  cyl(root, scoriaRedMat, 0.82, 0.94, 1.15, 22, 0, 19, 12);
  const loneMoai = buildMoai(5.4, 0.86, false, true);
  loneMoai.position.set(30, 0, -24);
  loneMoai.rotation.y = -0.35;
  root.add(loneMoai);

  // 5. Nighttime South Pacific starry-sky low-angle warm amber archaeological lighting
  const uplightPodMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xffa726,
    emissiveIntensity: 0.0,
    roughness: 0.25,
  });
  for (const lz of [-26, -13, 0, 13, 26]) {
    const pod = new THREE.Mesh(new THREE.SphereGeometry(0.36, 8, 6), uplightPodMat);
    pod.position.set(5.4, 0.55, lz);
    pod.userData.skipLines = true;
    root.add(pod);
  }

  const warmSouth = new THREE.PointLight(0xd9b88c, 0, 65, 1.75);
  warmSouth.position.set(14, 8, -20);
  const warmCenter = new THREE.PointLight(0xe0c49a, 0, 65, 1.75);
  warmCenter.position.set(14, 9, 0);
  const warmNorth = new THREE.PointLight(0xd9b88c, 0, 65, 1.75);
  warmNorth.position.set(14, 8, 20);
  const oceanMoonRim = new THREE.PointLight(0x8eaac7, 0, 90, 1.75);
  oceanMoonRim.position.set(-18, 15, 0);
  root.add(warmSouth, warmCenter, warmNorth, oceanMoonRim);

  // Dark-sky mode: removes artificial warm floodlights, letting cool silver-blue Pacific moonlight rim-light the 15 Moai silhouettes
  root.userData.setNightMode = (isNight: boolean) => {
    warmSouth.intensity = 0.0;
    warmCenter.intensity = 0.0;
    warmNorth.intensity = 0.0;
    oceanMoonRim.intensity = isNight ? 220 : 0.0;
    uplightPodMat.emissiveIntensity = 0.0;

    tuffMat.emissive.setHex(0x000000);
    tuffMat.emissiveIntensity = 0.0;
    tuffWarmMat.emissive.setHex(0x000000);
    tuffWarmMat.emissiveIntensity = 0.0;
    scoriaRedMat.emissive.setHex(0x000000);
    scoriaRedMat.emissiveIntensity = 0.0;
    basaltMat.emissive.setHex(0x000000);
    basaltMat.emissiveIntensity = 0.0;
  };

  return root;
}
