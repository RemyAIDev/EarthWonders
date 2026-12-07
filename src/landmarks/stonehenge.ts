import * as THREE from "three";
import { type SurfaceKit } from "../surfaces";

/**
 * Procedurally generates weathered Salisbury sarsen stone and lichen/moss texture.
 */
function makeSarsenStoneTexture(): THREE.CanvasTexture {
  const w = 512;
  const h = 512;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;

  const grad = g.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0.0, "#9c988c");
  grad.addColorStop(0.45, "#878478");
  grad.addColorStop(1.0, "#68665c");
  g.fillStyle = grad;
  g.fillRect(0, 0, w, h);

  // Coarse silicified sandstone mottled weathering grain
  let s = 301;
  const rand = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
  for (let i = 0; i < 420; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const r = 3 + rand() * 14;
    const bright = rand() > 0.5;
    g.fillStyle = bright ? "rgba(210, 206, 192, 0.14)" : "rgba(55, 54, 48, 0.16)";
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  }

  // Signature British gray-green and pale-yellow lichen patches
  for (let i = 0; i < 75; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const rx = 5 + rand() * 18;
    const ry = 4 + rand() * 12;
    g.fillStyle = rand() > 0.45 ? "rgba(138, 152, 108, 0.28)" : "rgba(182, 174, 122, 0.22)";
    g.beginPath();
    g.ellipse(x, y, rx, ry, rand() * Math.PI, 0, Math.PI * 2);
    g.fill();
  }

  // Vertical rain streaks and weathering fissures
  for (let v = 0; v < 24; v++) {
    const x = rand() * w;
    g.fillStyle = "rgba(42, 42, 38, 0.18)";
    g.fillRect(x, 0, 1.5 + rand() * 2.5, h);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Builds organically weathered megalith geometry with soft bevels and surface relief.
 */
function makeWeatheredMonolithGeo(
  w: number,
  h: number,
  d: number,
  seed: number,
  taperTop = 0.08,
): THREE.BufferGeometry {
  const geo = new THREE.BoxGeometry(w, h, d, 4, 6, 3);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    const hFrac = (y + h / 2) / h; // 0..1
    const edgeFactor = Math.abs(x / (w * 0.5)) * Math.abs(z / (d * 0.5));
    // Slight weathered taper toward the top and softened edges
    const taper = 1 - hFrac * taperTop - edgeFactor * 0.08;
    const n1 = Math.sin(y * 1.4 + x * 2.1 + seed * 3.1) * 0.09;
    const n2 = Math.cos(y * 1.9 - z * 2.5 + seed * 5.3) * 0.08;
    const nY = Math.sin(x * 2.3 + z * 2.7 + seed * 1.7) * 0.06;
    x = x * taper + n1 * w * 0.38;
    z = z * taper + n2 * d * 0.42;
    y = y + (hFrac > 0.85 ? nY * h * 0.25 : 0);
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Stonehenge
 * Neolithic megalithic monument on Salisbury Plain, Wiltshire, England:
 * - Outer sarsen circle of 30 weathered uprights with curved lintels (intact NE arc, weathered SW gap)
 * - Inner Welsh bluestone circle and horseshoe
 * - Central horseshoe of 5 tall trilithons and the Altar Stone
 * - Heel Stone aligned to the summer solstice sunrise azimuth (NE ~50°) under dark-sky preservation lighting
 */
export function createStonehenge(_kit: SurfaceKit): THREE.Group {
  const root = new THREE.Group();

  const sarsenTex = makeSarsenStoneTexture();

  const sarsenMat = new THREE.MeshStandardMaterial({
    map: sarsenTex,
    color: 0xb2aea2,
    roughness: 0.92,
    metalness: 0.03,
    emissive: 0x000000,
    emissiveIntensity: 0.0,
  });
  const sarsenDark = new THREE.MeshStandardMaterial({
    map: sarsenTex,
    color: 0x8e8a7f,
    roughness: 0.94,
    metalness: 0.03,
    emissive: 0x000000,
    emissiveIntensity: 0.0,
  });
  const bluestoneMat = new THREE.MeshStandardMaterial({
    map: sarsenTex,
    color: 0x62707a,
    roughness: 0.9,
    metalness: 0.05,
    emissive: 0x000000,
    emissiveIntensity: 0.0,
  });

  // 1. Stones rise directly from satellite turf (y = 0) with no artificial circular base

  // 2. Outer weathered sarsen circle (radius 16.5 m, 30 stone positions)
  const outerR = 16.5;
  const standingSet = new Set([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 15, 16, 21, 22, 26, 27, 28, 29]);
  const lintelSet = new Set([0, 1, 2, 3, 4, 5, 6, 7, 27, 28, 29]);

  for (let i = 0; i < 30; i++) {
    const a = (i / 30) * Math.PI * 2;
    const x = Math.cos(a) * outerR;
    const z = Math.sin(a) * outerR;

    if (standingSet.has(i)) {
      const h = 4.15 + (i % 3) * 0.14;
      const geo = makeWeatheredMonolithGeo(2.15, h, 1.2, 10 + i, 0.1);
      const upright = new THREE.Mesh(geo, i % 3 === 0 ? sarsenDark : sarsenMat);
      upright.position.set(x, h / 2, z);
      upright.rotation.y = -a + Math.PI / 2;
      upright.userData.keepUv = true;
      upright.userData.skipLines = true;
      root.add(upright);
    } else if (i % 2 === 0) {
      // Fallen, half-buried weathered megalith
      const fGeo = makeWeatheredMonolithGeo(2.0, 0.95, 3.8, 50 + i, 0.05);
      const fallen = new THREE.Mesh(fGeo, sarsenDark);
      fallen.position.set(x * 1.06, 0.35, z * 1.06);
      fallen.rotation.y = -a + 0.35;
      fallen.userData.keepUv = true;
      fallen.userData.skipLines = true;
      root.add(fallen);
    }

    if (lintelSet.has(i) && standingSet.has((i + 1) % 30)) {
      const aNext = ((i + 1) / 30) * Math.PI * 2;
      const aMid = (a + aNext) / 2;
      const lx = Math.cos(aMid) * outerR;
      const lz = Math.sin(aMid) * outerR;
      // Gently curved lintel following the outer circle arc
      const lGeo = makeWeatheredMonolithGeo(3.55, 0.88, 1.28, 90 + i, 0.04);
      const lintel = new THREE.Mesh(lGeo, sarsenMat);
      lintel.position.set(lx, 4.35 + 0.44, lz);
      lintel.rotation.y = -aMid + Math.PI / 2;
      lintel.userData.keepUv = true;
      lintel.userData.skipLines = true;
      root.add(lintel);
    }
  }

  // 3. Inner Welsh bluestone circle (radius 12.2 m, slender weathered uprights)
  for (let i = 0; i < 24; i++) {
    if (i % 5 === 3) continue;
    const a = (i / 24) * Math.PI * 2 + 0.1;
    const h = 1.95 + (i % 4) * 0.24;
    const bGeo = makeWeatheredMonolithGeo(0.95, h, 0.72, 140 + i, 0.16);
    const bs = new THREE.Mesh(bGeo, bluestoneMat);
    bs.position.set(Math.cos(a) * 12.2, h / 2, Math.sin(a) * 12.2);
    bs.rotation.y = -a + Math.PI / 2;
    bs.userData.keepUv = true;
    bs.userData.skipLines = true;
    root.add(bs);
  }

  // 4. Central horseshoe of 5 giant trilithons opening toward the NE summer solstice sunrise
  const trilithonAngles = [1.55, 2.25, 3.05, 3.85, 4.55];
  const trilithonHeights = [6.2, 6.9, 7.6, 6.8, 6.1];
  trilithonAngles.forEach((ang, idx) => {
    const r = 7.4;
    const h = trilithonHeights[idx];
    const g = new THREE.Group();
    g.position.set(Math.cos(ang) * r, 0.0, Math.sin(ang) * r);
    g.rotation.y = -ang + Math.PI / 2;

    const leftU = new THREE.Mesh(makeWeatheredMonolithGeo(2.2, h, 1.4, 200 + idx * 3, 0.1), sarsenMat);
    leftU.position.set(-1.35, h / 2, 0);
    leftU.userData.keepUv = true;
    leftU.userData.skipLines = true;
    g.add(leftU);

    const rH = idx === 2 ? h * 0.72 : h;
    const rightU = new THREE.Mesh(makeWeatheredMonolithGeo(2.2, rH, 1.4, 201 + idx * 3, 0.1), sarsenDark);
    rightU.position.set(1.35, rH / 2, 0);
    rightU.userData.keepUv = true;
    rightU.userData.skipLines = true;
    g.add(rightU);

    if (idx !== 2) {
      const topL = new THREE.Mesh(makeWeatheredMonolithGeo(5.0, 1.18, 1.48, 202 + idx * 3, 0.05), sarsenMat);
      topL.position.set(0, h + 0.56, 0);
      topL.userData.keepUv = true;
      topL.userData.skipLines = true;
      g.add(topL);
    } else {
      const fallenL = new THREE.Mesh(makeWeatheredMonolithGeo(4.4, 1.0, 1.38, 215, 0.05), sarsenDark);
      fallenL.position.set(0.6, 0.5, 2.3);
      fallenL.rotation.y = 0.25;
      fallenL.userData.keepUv = true;
      fallenL.userData.skipLines = true;
      g.add(fallenL);
    }
    root.add(g);
  });

  // Central Altar Stone
  const altar = new THREE.Mesh(makeWeatheredMonolithGeo(4.6, 0.65, 1.18, 230, 0.04), bluestoneMat);
  altar.position.set(-1.5, 0.32, 0.4);
  altar.rotation.y = 0.72;
  altar.userData.keepUv = true;
  altar.userData.skipLines = true;
  root.add(altar);

  // 5. Summer solstice Heel Stone (38 m from center, aligned to solstice axis)
  const solsticeAng = Math.PI * 0.25;
  const heel = new THREE.Mesh(makeWeatheredMonolithGeo(2.6, 5.1, 2.3, 250, 0.22), sarsenMat);
  heel.position.set(Math.cos(solsticeAng) * 38, 2.45, -Math.sin(solsticeAng) * 38);
  heel.rotation.z = -0.14;
  heel.userData.keepUv = true;
  heel.userData.skipLines = true;
  root.add(heel);

  // 6. Nighttime silhouette lighting setup
  const nightLamp = new THREE.PointLight(0xffd28a, 0, 72, 1.65);
  nightLamp.position.set(0, 6.5, 0);
  root.add(nightLamp);

  // Dark-sky preservation mode: no artificial floodlights; prehistoric silhouettes are lit solely by cool moonlight and night sky
  root.userData.setNightMode = (_isNight: boolean) => {
    nightLamp.intensity = 0.0;
    sarsenMat.emissive.setHex(0x000000);
    sarsenMat.emissiveIntensity = 0.0;
    sarsenDark.emissive.setHex(0x000000);
    sarsenDark.emissiveIntensity = 0.0;
    bluestoneMat.emissive.setHex(0x000000);
    bluestoneMat.emissiveIntensity = 0.0;
  };

  return root;
}
