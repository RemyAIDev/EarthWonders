import * as THREE from "three";
import { type SurfaceKit } from "../surfaces";
import { box, cyl, gableRoofGeo, stone } from "./_shared";

/**
 * Procedurally generates vertical corrugated steel/panel albedo and matching bump maps (Big House dark slate-blue ribbed siding).
 */
function makeCorrugatedMetalMaps(
  baseHex: string,
  grooveHex: string,
): { map: THREE.CanvasTexture | null; bumpMap: THREE.CanvasTexture | null } {
  if (typeof document === "undefined") return { map: null, bumpMap: null };
  const w = 256;
  const h = 256;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d");

  const bc = document.createElement("canvas");
  bc.width = w;
  bc.height = h;
  const bg = bc.getContext("2d");
  if (!g || !bg) return { map: null, bumpMap: null };

  g.fillStyle = baseHex;
  g.fillRect(0, 0, w, h);
  bg.fillStyle = "#b8b8b8";
  bg.fillRect(0, 0, w, h);

  for (let x = 0; x < w; x += 8) {
    g.fillStyle = grooveHex;
    g.fillRect(x, 0, 2, h);
    g.fillStyle = "rgba(255, 255, 255, 0.12)";
    g.fillRect(x + 2, 0, 1.5, h);

    bg.fillStyle = "#484848";
    bg.fillRect(x, 0, 2, h);
    bg.fillStyle = "#e0e0e0";
    bg.fillRect(x + 2, 0, 3, h);
  }
  g.fillStyle = "rgba(0, 0, 0, 0.18)";
  g.fillRect(0, h * 0.5, w, 2);
  bg.fillStyle = "#3a3a3a";
  bg.fillRect(0, h * 0.5, w, 2);

  const map = new THREE.CanvasTexture(c);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(5, 2);
  map.colorSpace = THREE.SRGBColorSpace;

  const bumpMap = new THREE.CanvasTexture(bc);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(5, 2);
  return { map, bumpMap };
}

/**
 * NSF Summit Station (Summit Camp, Greenland) — photo-calibrated edition:
 * - Elevated Big House calibrated to reference imagery: dark slate-blue vertical corrugated cladding, bold orange-framed vertical windows,
 *   gently sloped snow roof, light-gray adjustable hydraulic steel legs with X-bracing, red cylindrical fuel tank, and dual stair platforms
 * - White geodesic radome and 50 m open-truss atmospheric flux tower behind Big House (anchored to hotspot [-34, 12, -16])
 * - Muted dark-green Green House berthing/science building to the east (anchored to hotspot [24, 9, -8]) + polar solar array
 * - Distant orange summer dome tents, red PistenBully tracked snowcat, and flagged skiway
 */
export function createSummitCamp(_kit: SurfaceKit): THREE.Group {
  const root = new THREE.Group();

  const snowShadowMat = new THREE.MeshStandardMaterial({
    color: 0xdbeafe,
    roughness: 0.9,
    metalness: 0.02,
  });

  // Dark slate-blue vertical corrugated steel cladding (Big House) + matching bump map
  const bhMaps = makeCorrugatedMetalMaps("#3f5459", "#2a393d");
  const bigHouseSlate = new THREE.MeshStandardMaterial({
    map: bhMaps.map,
    bumpMap: bhMaps.bumpMap,
    bumpScale: 0.28,
    color: 0xffffff,
    roughness: 0.58,
    metalness: 0.2,
  });

  // Muted polar dark-green siding (Green House) + matching bump map
  const ghMaps = makeCorrugatedMetalMaps("#2f6348", "#1e4230");
  const greenHouseMat = new THREE.MeshStandardMaterial({
    map: ghMaps.map,
    bumpMap: ghMaps.bumpMap,
    bumpScale: 0.26,
    color: 0xffffff,
    roughness: 0.6,
    metalness: 0.18,
  });

  const steelLightMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1, // Light gray-white painted steel for elevated legs and underframe truss
    roughness: 0.42,
    metalness: 0.58,
  });
  const steelDarkMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    roughness: 0.5,
    metalness: 0.62,
  });
  const roofWhiteMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.72,
    metalness: 0.12,
  });
  const woodDeckMat = stone(0x8b6f4e, 0.86, 0.04); // Timber railing and exterior porch at end entrance
  const orangeTrimMat = new THREE.MeshStandardMaterial({
    color: 0xd97706, // Signature orange-yellow window frames
    roughness: 0.48,
    metalness: 0.15,
  });
  const fuelRedMat = new THREE.MeshStandardMaterial({
    color: 0xb91c1c, // Horizontal red fuel tank on front deck
    roughness: 0.44,
    metalness: 0.35,
  });
  const tentOrange = new THREE.MeshStandardMaterial({
    color: 0xea580c,
    roughness: 0.68,
    metalness: 0.05,
  });
  const radomeWhite = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.34,
    metalness: 0.12,
  });
  const solarMat = new THREE.MeshStandardMaterial({
    color: 0x1e3a8a,
    roughness: 0.25,
    metalness: 0.62,
  });
  const winMat = new THREE.MeshStandardMaterial({
    color: 0x263240,
    emissive: 0xffc86b,
    emissiveIntensity: 0.0,
    roughness: 0.2,
    metalness: 0.35,
  });

  // 1. Groomed skiway tracks and black wind-resistant marker flags (flush on ice sheet y = 0)
  box(root, snowShadowMat, 108, 0.24, 16, 0, 0.0, 38);
  const flagMat = stone(0x111827, 0.85, 0.05);
  for (let i = 0; i < 6; i++) {
    const fx = -42 + i * 16.5;
    cyl(root, steelDarkMat, 0.06, 0.08, 3.0, fx, 0.0, 29.5, 6);
    box(root, flagMat, 0.85, 0.5, 0.06, fx + 0.42, 2.4, 29.5);
  }

  // 2. Elevated dark slate-blue Big House (anchored to hotspot [-10, 11, -4])
  const bhX = -10;
  const bhZ = -4;
  const bhW = 10.6;
  const bhH = 4.4;
  const bhL = 24.4;
  const legH = 3.8;

  // 2.1 Two rows of 6 adjustable light-gray hydraulic steel legs + underframe wind truss + X-bracing
  const legZs = [-10.2, -6.1, -2.0, 2.0, 6.1, 10.2];
  for (const sx of [-4.6, 4.6]) {
    // Longitudinal beams
    box(root, steelLightMat, 0.55, 0.75, bhL + 1.4, bhX + sx, legH - 0.55, bhZ);
    for (const sz of legZs) {
      // Vertical steel legs extending into exterior hydraulic jack guides
      cyl(root, steelLightMat, 0.24, 0.28, legH + bhH + 0.2, bhX + sx, 0.0, bhZ + sz, 8);
      // Base ski-style anti-sink bearing pads
      box(root, steelLightMat, 1.1, 0.16, 1.1, bhX + sx, 0.0, bhZ + sz);
    }
  }
  for (const sz of legZs) {
    box(root, steelLightMat, bhW + 0.4, 0.65, 0.42, bhX, legH - 0.5, bhZ + sz);
  }
  // Crossed steel tension cables (X-bracing) between legs
  for (let i = 0; i < legZs.length - 1; i++) {
    const zMid = bhZ + (legZs[i] + legZs[i + 1]) / 2;
    const span = legZs[i + 1] - legZs[i];
    for (const sx of [-4.6, 4.6]) {
      for (const dir of [-1, 1]) {
        const brace = new THREE.Mesh(
          new THREE.BoxGeometry(0.08, 0.08, Math.hypot(span, legH - 0.6)),
          steelDarkMat,
        );
        brace.position.set(bhX + sx, legH * 0.5, zMid);
        brace.rotation.x = dir * Math.atan2(legH - 0.6, span);
        root.add(brace);
      }
    }
  }

  // 2.2 Dark slate-blue corrugated main cabin + gently sloped white snow roof
  const bhBody = box(root, bigHouseSlate, bhW, bhH, bhL, bhX, legH + 0.15, bhZ);
  bhBody.userData.keepUv = true;
  const bhRoof = new THREE.Mesh(gableRoofGeo(bhW + 0.8, bhL + 0.8, 1.15), roofWhiteMat);
  bhRoof.position.set(bhX, legH + 0.15 + bhH, bhZ);
  root.add(bhRoof);
  // Roof exhaust stacks and slender communications mast
  cyl(root, steelLightMat, 0.2, 0.22, 3.6, bhX - 1.8, legH + bhH + 0.7, bhZ - 6.8, 8);
  cyl(root, steelLightMat, 0.08, 0.1, 6.2, bhX + 2.2, legH + bhH + 0.5, bhZ + 6.5, 6);

  // 2.3 Signature orange-framed vertical rectangular windows staggered along both sides
  for (const wz of [-8.2, -3.4, 2.2, 6.8, 8.8]) {
    for (const sx of [-1, 1]) {
      // Orange outer window frame
      box(root, orangeTrimMat, 0.22, 2.15, 1.55, bhX + sx * (bhW / 2 + 0.04), legH + 1.35, bhZ + wz);
      // Deep-blue window glazing (warm glow during polar night)
      box(root, winMat, 0.28, 1.75, 1.18, bhX + sx * (bhW / 2 + 0.06), legH + 1.55, bhZ + wz);
    }
  }

  // 2.4 Front timber-railed entrance porch, horizontal red fuel tank, and end stairs
  const frontZ = bhZ + bhL / 2 + 1.8;
  box(root, steelLightMat, bhW - 1.2, 0.35, 3.6, bhX, legH, frontZ);
  // Timber safety railing
  box(root, woodDeckMat, bhW - 1.2, 0.14, 0.14, bhX, legH + 1.35, frontZ + 1.7);
  box(root, woodDeckMat, 0.14, 0.14, 3.6, bhX - (bhW - 1.2) / 2, legH + 1.35, frontZ);
  for (const px of [-4.4, -2.0, 0.4, 2.8, 4.4]) {
    box(root, woodDeckMat, 0.14, 1.35, 0.14, bhX + px, legH + 0.1, frontZ + 1.7);
  }
  // Iconic horizontal red cylindrical diesel tank
  const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 2.5, 14), fuelRedMat);
  tank.rotation.x = Math.PI / 2;
  tank.position.set(bhX + 3.2, legH + 1.25, frontZ - 0.1);
  root.add(tank);
  // Front and rear exterior steel stairs
  const frontStair = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.35, 6.2), steelDarkMat);
  frontStair.position.set(bhX - 3.6, legH * 0.5, frontZ + 3.8);
  frontStair.rotation.x = 0.62;
  root.add(frontStair);
  const rearStair = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.35, 5.8), steelDarkMat);
  rearStair.position.set(bhX + 3.2, legH * 0.5, bhZ - bhL / 2 - 2.6);
  rearStair.rotation.x = -0.62;
  root.add(rearStair);

  // Slender aluminum weather truss mast beside front corner of Big House
  const nearMastX = bhX - 5.8;
  const nearMastZ = bhZ + 9.2;
  for (const [ox, oz] of [
    [-0.45, -0.45],
    [0.45, -0.45],
    [0.45, 0.45],
    [-0.45, 0.45],
  ]) {
    cyl(root, steelLightMat, 0.06, 0.08, 17.5, nearMastX + ox, 0.0, nearMastZ + oz, 5);
  }
  for (let y = 2.0; y < 17; y += 2.4) {
    box(root, steelLightMat, 1.0, 0.08, 1.0, nearMastX, y, nearMastZ);
  }

  // 3. White geodesic radome + 50 m atmospheric boundary-layer tower (anchored to hotspot [-34, 12, -16])
  const radomeX = -27;
  const radomeZ = -13;
  cyl(root, steelLightMat, 4.6, 5.0, 3.2, radomeX, 0.0, radomeZ, 16);
  const dome = new THREE.Mesh(new THREE.IcosahedronGeometry(5.1, 2), radomeWhite);
  dome.position.set(radomeX, 6.6, radomeZ);
  root.add(dome);

  const towerX = -36;
  const towerZ = -18;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      cyl(root, steelLightMat, 0.14, 0.2, 46, towerX + sx * 1.05, 0.0, towerZ + sz * 1.05, 6);
    }
  }
  for (let lv = 0; lv < 8; lv++) {
    const ty = 4.2 + lv * 5.4;
    box(root, steelLightMat, 2.25, 0.16, 2.25, towerX, ty, towerZ);
    if (lv % 2 === 1) {
      box(root, steelLightMat, 5.4, 0.14, 0.14, towerX + 3.0, ty, towerZ);
    }
  }
  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0xff3b30,
    emissive: 0xff2d20,
    emissiveIntensity: 0.4,
    roughness: 0.2,
  });
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.9, 8, 6), beaconMat);
  beacon.position.set(towerX, 46.6, towerZ);
  root.add(beacon);

  // 4. East dark-green science/berthing building (Green House, anchored to hotspot [24, 9, -8]) + polar solar array
  const ghX = 23;
  const ghZ = -8;
  for (const sx of [-4.0, 4.0]) {
    for (const sz of [-6.0, 0, 6.0]) {
      cyl(root, steelLightMat, 0.22, 0.28, 2.8, ghX + sx, 0.0, ghZ + sz, 8);
    }
  }
  const ghBody = box(root, greenHouseMat, 9.6, 4.2, 15.6, ghX, 2.6, ghZ);
  ghBody.userData.keepUv = true;
  const ghRoof = new THREE.Mesh(gableRoofGeo(10.4, 16.4, 1.3), roofWhiteMat);
  ghRoof.position.set(ghX, 6.8, ghZ);
  root.add(ghRoof);
  for (const wz of [-4.4, 0, 4.4]) {
    box(root, orangeTrimMat, 0.2, 1.7, 1.35, ghX - 4.84, 3.85, ghZ + wz);
    box(root, winMat, 0.25, 1.4, 1.05, ghX - 4.86, 4.0, ghZ + wz);
  }
  for (let p = 0; p < 3; p++) {
    const panel = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.15, 2.6), solarMat);
    panel.position.set(ghX + 9.2, 2.0, ghZ - 4.5 + p * 4.5);
    panel.rotation.x = 0.62;
    root.add(panel);
    cyl(root, steelDarkMat, 0.14, 0.18, 2.2, ghX + 9.2, 0.0, ghZ - 4.5 + p * 4.5, 6);
  }

  // 5. Distant orange summer dome tents and red PistenBully snowcat (spaced out for open ice-sheet feel)
  const tents: Array<[number, number]> = [
    [12, 16],
    [20, 19],
    [28, 16],
    [16, 24],
  ];
  for (const [tx, tz] of tents) {
    const tent = new THREE.Mesh(new THREE.SphereGeometry(2.4, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), tentOrange);
    tent.position.set(tx, 0.0, tz);
    root.add(tent);
  }
  const catX = -2;
  const catZ = 24;
  box(root, stone(0x1f2937, 0.85, 0.1), 5.6, 1.05, 1.05, catX, 0.0, catZ - 1.45);
  box(root, stone(0x1f2937, 0.85, 0.1), 5.6, 1.05, 1.05, catX, 0.0, catZ + 1.45);
  box(root, fuelRedMat, 5.0, 2.0, 2.7, catX, 0.95, catZ);
  box(root, winMat, 1.5, 1.15, 2.3, catX + 1.85, 1.5, catZ);
  box(root, steelLightMat, 0.45, 1.35, 4.4, catX + 3.3, 0.15, catZ);

  // 6. Polar night mode (illuminated by warm Big House/Green House windows and red tower beacon)
  const campGlow = new THREE.PointLight(0xffcf87, 0, 105, 1.5);
  campGlow.position.set(0, 12, 6);
  root.add(campGlow);

  root.userData.setNightMode = (isNight: boolean) => {
    winMat.emissiveIntensity = isNight ? 2.1 : 0.0;
    beaconMat.emissiveIntensity = isNight ? 3.2 : 0.4;
    campGlow.intensity = 0.0;
  };

  return root;
}
