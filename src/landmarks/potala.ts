import * as THREE from "three";
import { mapped, type SurfaceKit } from "../surfaces";
import { box, cyl, stone } from "./_shared";

/**
 * Procedurally generates a highland clear-sky metallic reflection map (giving the Potala Palace's golden roofs authentic gilded bronze luster)
 */
function makeTibetGoldEnvMap(): THREE.CanvasTexture {
  const w = 256;
  const h = 128;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;
  const grad = g.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0.0, "#1e3a8a");
  grad.addColorStop(0.35, "#60a5fa");
  grad.addColorStop(0.5, "#fef3c7");
  grad.addColorStop(0.65, "#d97706");
  grad.addColorStop(1.0, "#451a03");
  g.fillStyle = grad;
  g.fillRect(0, 0, w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Procedurally generates Tibetan palace wall textures (White Palace limewash / Red Palace ochre-red / monk quarters yellow + iconic black-framed trapezoidal windows + dark-brown bemacog frieze)
 */
function makeTibetanFacadeTexture(wallHex: string, friezeHex: string, windowRows = 3): {
  map: THREE.CanvasTexture;
  emissiveMap: THREE.CanvasTexture;
} {
  const w = 512;
  const h = 256;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;

  g.fillStyle = wallHex;
  g.fillRect(0, 0, w, h);

  // Subtle hand-plastered stucco texture
  for (let y = 0; y < h; y += 8) {
    g.fillStyle = y % 16 === 0 ? "rgba(0,0,0,0.035)" : "rgba(255,255,255,0.04)";
    g.fillRect(0, y, w, 4);
  }

  // Signature dark maroon-brown bemacog (willow-twig) top frieze band + fine gold trim
  g.fillStyle = friezeHex;
  g.fillRect(0, 0, w, 28);
  g.fillStyle = "#d9a94b";
  g.fillRect(0, 26, w, 4);

  const nc = document.createElement("canvas");
  nc.width = w;
  nc.height = h;
  const ng = nc.getContext("2d")!;
  ng.fillStyle = "#000000";
  ng.fillRect(0, 0, w, h);

  let seed = wallHex.charCodeAt(1) * 997 + windowRows * 131;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const rowStep = (h - 46) / windowRows;
  for (let r = 0; r < windowRows; r++) {
    const ry = 46 + r * rowStep;
    const winH = Math.min(34, rowStep * 0.56);
    for (let x = 14; x < w - 16; x += 34) {
      g.fillStyle = "#171412";
      g.beginPath();
      g.moveTo(x - 2, ry);
      g.lineTo(x + 19, ry);
      g.lineTo(x + 16, ry + winH);
      g.lineTo(x + 1, ry + winH);
      g.closePath();
      g.fill();
      g.fillStyle = "#5c1f1a";
      g.fillRect(x - 4, ry - 4, 25, 5);
      g.fillStyle = "#2b231d";
      g.fillRect(x + 4, ry + 5, 9, winH - 10);

      if (rand() < 0.34) {
        const a = 0.42 + rand() * 0.45;
        ng.fillStyle = `rgba(255, 206, 122, ${a.toFixed(2)})`;
        ng.fillRect(x + 4, ry + 6, 9, winH - 12);
      }
    }
  }

  const map = new THREE.CanvasTexture(c);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.ClampToEdgeWrapping;
  map.colorSpace = THREE.SRGBColorSpace;

  const emissiveMap = new THREE.CanvasTexture(nc);
  emissiveMap.wrapS = THREE.RepeatWrapping;
  emissiveMap.wrapT = THREE.ClampToEdgeWrapping;
  emissiveMap.colorSpace = THREE.SRGBColorSpace;

  return { map, emissiveMap };
}

/** Builds an upwardly tapered Tibetan trapezoidal fortress volume (preserving crisp facade UVs) */
function addBatteredBlock(
  parent: THREE.Object3D,
  mat: THREE.Material,
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
  taper = 0.9,
): THREE.Mesh {
  const geo = new THREE.BoxGeometry(w, h, d, 1, 1, 1);
  const pos = geo.getAttribute("position") as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    if (pos.getY(i) > 0) {
      pos.setX(i, pos.getX(i) * taper);
      pos.setZ(i, pos.getZ(i) * taper);
    }
  }
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, y + h / 2, z);
  mesh.userData.keepUv = true;
  parent.add(mesh);
  return mesh;
}

/** Builds a Sino-Tibetan gilded hip-and-gable golden roof (Golden Dharma Roof) atop the Red Palace */
function addGoldenRoof(
  parent: THREE.Object3D,
  goldMat: THREE.Material,
  redMat: THREE.Material,
  x: number,
  y: number,
  z: number,
  w: number,
  d: number,
  h: number,
) {
  box(parent, redMat, w * 0.88, h * 0.42, d * 0.88, x, y, z);
  const roofGeo = new THREE.ConeGeometry(Math.max(w, d) * 0.74, h * 0.9, 4);
  roofGeo.rotateY(Math.PI / 4);
  const roof = new THREE.Mesh(roofGeo, goldMat);
  roof.scale.set(w / Math.max(w, d), 1, d / Math.max(w, d));
  roof.position.set(x, y + h * 0.86, z);
  parent.add(roof);
  cyl(parent, goldMat, 0.28, 0.65, 2.4, x, y + h * 1.25, z, 8);
  cyl(parent, goldMat, 0.18, 0.45, 1.5, x - w * 0.3, y + h * 1.15, z, 6);
  cyl(parent, goldMat, 0.18, 0.45, 1.5, x + w * 0.3, y + h * 1.15, z, 6);
}

/**
 * Builds a single south-slope stepped-crenellation rampart, visible stone stair path, and solid white retaining wall
 * Climbs continuously from (x0, y0, z0) to (x1, y1, z1) with clear stepped treads, front white stepped parapet, and dark-brown coping
 */
function addZigzagStairFlight(
  parent: THREE.Object3D,
  whiteWallMat: THREE.Material,
  copingMat: THREE.Material,
  pathMat: THREE.Material,
  x0: number,
  y0: number,
  z0: number,
  x1: number,
  y1: number,
  z1: number,
  width: number,
  tiers: number,
) {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const dz = z1 - z0;
  const horizLen = Math.hypot(dx, dz);
  const segLen = horizLen / tiers + 0.55;
  const yaw = Math.atan2(dx, dz); // local +Z along flight direction, local +X perpendicular

  // Determine which local X side faces outward toward South (-Z in world space)
  // World vector of local +X is (cos(yaw), 0, -sin(yaw)); we want its Z component < 0
  const frontSign = -Math.sin(yaw) <= 0 ? 1 : -1;

  for (let i = 0; i < tiers; i++) {
    const t = (i + 0.5) / tiers;
    const cx = x0 + dx * t;
    const cy = y0 + dy * t;
    const cz = z0 + dz * t;

    const grp = new THREE.Group();
    grp.position.set(cx, 0, cz);
    grp.rotation.y = yaw;

    // 1. Solid white retaining base wall extending down to y = 0 (prevents any floating)
    const baseH = Math.max(2.0, cy);
    const baseWall = new THREE.Mesh(new THREE.BoxGeometry(width, baseH, segLen), whiteWallMat);
    baseWall.position.set(0, baseH / 2, 0);
    grp.add(baseWall);

    // 2. Visible warm gray-brown stone staircase path (with stepped treads legible from elevated and low angles)
    const pathW = width - 1.5;
    const stepH = Math.max(0.35, Math.abs(dy) / (tiers * 2));
    const stepA = new THREE.Mesh(new THREE.BoxGeometry(pathW, 0.42, segLen * 0.54), pathMat);
    stepA.position.set(0, cy + 0.21, -segLen * 0.23);
    const stepB = new THREE.Mesh(new THREE.BoxGeometry(pathW, 0.42 + stepH * 0.5, segLen * 0.54), pathMat);
    stepB.position.set(0, cy + 0.21 + stepH * 0.25, segLen * 0.23);
    grp.add(stepA, stepB);

    // 3. Outer (south-facing) signature stepped white crenellated parapet + dark maroon-brown bemacog coping
    const frontX = frontSign * (width / 2 - 0.52);
    const parapetH = 2.05;
    const frontParapet = new THREE.Mesh(new THREE.BoxGeometry(1.04, parapetH, segLen), whiteWallMat);
    frontParapet.position.set(frontX, cy + parapetH / 2, 0);
    const frontCap = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.46, segLen + 0.04), copingMat);
    frontCap.position.set(frontX, cy + parapetH + 0.23, 0);
    grp.add(frontParapet, frontCap);

    // 4. Inner (hillside) low white curb defining the staircase edge
    const backX = -frontSign * (width / 2 - 0.38);
    const backCurb = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.95, segLen), whiteWallMat);
    backCurb.position.set(backX, cy + 0.475, 0);
    grp.add(backCurb);

    parent.add(grp);
  }
}

/** Builds a stone switchback landing platform and white parapet at zigzag staircase turns */
function addStairLanding(
  parent: THREE.Object3D,
  whiteWallMat: THREE.Material,
  copingMat: THREE.Material,
  pathMat: THREE.Material,
  x: number,
  y: number,
  z: number,
  w: number,
  d: number,
) {
  const baseH = Math.max(2.0, y);
  box(parent, whiteWallMat, w, baseH, d, x, 0, z);
  box(parent, pathMat, w - 1.4, 0.45, d - 1.4, x, y, z);
  // South-facing outer parapet and dark-brown coping
  box(parent, whiteWallMat, w, 2.1, 1.05, x, y, z - d / 2 + 0.52);
  box(parent, copingMat, w + 0.16, 0.48, 1.18, x, y + 2.1, z - d / 2 + 0.52);
}

/**
 * Potala Palace (Marpo Ri / Red Hill, Lhasa, Tibet, China)
 * Reconstructed from Chakpori panoramic views with authentic west-high, east-low cascading elevation (~122 m total height):
 * - Coordinate system (modelHeading = 10 deg): facing the north main facade, +X = west (high cliff on left), -X = east (stepped descent on right), -Z = south (Potala Square)
 * - Steep Marpo Ri (Red Hill, descending from 64 m in the west to 18 m in the east)
 * - Western cliff's iconic white cylindrical corner tower & upper West White Palace -> vast central windowless white retaining wall
 * - Towering ochre-red Red Palace rising above the white wall (y = 74 ~ 118 m) + bright-yellow Jampa Khang hall on the east + clustered gilded golden roofs
 * - East White Palace cascading sharply along the ridge (88 m -> 64 m -> 42 m) + sweeping white zigzag ceremonial staircases across the south cliff
 */
export function createPotalaPalace(kit: SurfaceKit): THREE.Group {
  const root = new THREE.Group();
  root.name = "potala";

  const goldEnv = makeTibetGoldEnvMap();
  const whiteTex = makeTibetanFacadeTexture("#f3f0e9", "#3b1f1b", 2);
  const redTex = makeTibetanFacadeTexture("#8b2822", "#2b1210", 4);
  const yellowTex = makeTibetanFacadeTexture("#cc8c27", "#422116", 3);

  const whitePalaceMat = new THREE.MeshStandardMaterial({
    map: whiteTex.map,
    emissiveMap: whiteTex.emissiveMap,
    emissive: new THREE.Color(0xffd08a),
    emissiveIntensity: 0.0,
    roughness: 0.84,
    metalness: 0.02,
  });
  const redPalaceMat = new THREE.MeshStandardMaterial({
    map: redTex.map,
    emissiveMap: redTex.emissiveMap,
    emissive: new THREE.Color(0xffc478),
    emissiveIntensity: 0.0,
    roughness: 0.82,
    metalness: 0.04,
  });
  const yellowPalaceMat = new THREE.MeshStandardMaterial({
    map: yellowTex.map,
    emissiveMap: yellowTex.emissiveMap,
    emissive: new THREE.Color(0xffcf82),
    emissiveIntensity: 0.0,
    roughness: 0.82,
    metalness: 0.03,
  });

  const whiteWallPlain = stone(0xf2eee5, 0.86, 0.02);
  const redWallPlain = stone(0x6e231c, 0.84, 0.04);
  const stairPathMat = stone(0xb89f82, 0.92, 0.02);
  const rockMat = mapped(kit.colosseum, { color: 0x82705c, roughness: 0.94, bumpScale: 0.48, metersPerTile: 8 });
  const rockDarkMat = mapped(kit.colosseum, { color: 0x5c4f41, roughness: 0.96, bumpScale: 0.5, metersPerTile: 7 });
  const goldRoofMat = new THREE.MeshPhysicalMaterial({
    color: 0xf4c44e,
    roughness: 0.2,
    metalness: 0.88,
    clearcoat: 0.65,
    envMap: goldEnv,
    envMapIntensity: 1.55,
  });

  // 1. Marpo Ri (Red Hill steep cliff): authentic west-high steep crag descending eastward (y = 0 ~ 66 m)
  const hillNodes: Array<[number, number, number, number, number, number]> = [
    // [x (+X = west/left, -X = east/right), z, rTop, rBot, height, scaleZ]
    [82, 8, 38, 78, 62, 0.62],     // High western cliff supporting the cylindrical corner tower and upper West White Palace
    [22, 12, 54, 102, 66, 0.56],   // Central main peak supporting the Red Palace and massive White Palace wall
    [-36, 10, 48, 92, 52, 0.58],   // Mid-east ridge shoulder supporting the upper-mid East White Palace
    [-88, 12, 36, 76, 36, 0.6],    // Eastern stepped descent slope
    [-132, 14, 24, 54, 22, 0.62],  // Far-east foothill gentle slope
    [122, 10, 22, 56, 46, 0.64],   // Outer western cliff rock ridge
  ];
  for (let i = 0; i < hillNodes.length; i++) {
    const [hx, hz, rt, rb, hh, sz] = hillNodes[i];
    const geo = new THREE.CylinderGeometry(rt, rb, hh, 8);
    geo.rotateY(i * 0.55);
    const mound = new THREE.Mesh(geo, i % 2 === 0 ? rockMat : rockDarkMat);
    mound.scale.set(1.0, 1.0, sz);
    mound.position.set(hx, hh / 2, hz);
    mound.userData.skipLines = true;
    root.add(mound);
  }

  // 2. High western cliff zone (+X left): iconic pure-white cylindrical corner tower + upper West White Palace (nearly level with the Red Palace)
  // Prominent pure-white cylindrical watchtower at the far-left edge
  cyl(root, whiteWallPlain, 10.5, 11.8, 38, 98, 62, 12, 18);
  cyl(root, redWallPlain, 10.7, 10.7, 2.6, 98, 98.5, 12, 18);
  // Upper West White Palace main hall (hugging the cliff edge with two-tier black-framed window galleries over a tall white wall)
  addBatteredBlock(root, whiteWallPlain, 56, 20, 32, 74, 54, -4, 0.91);
  addBatteredBlock(root, whitePalaceMat, 54, 16, 30, 74, 72, -3, 0.92);
  addBatteredBlock(root, whiteWallPlain, 32, 18, 22, 112, 46, 2, 0.9);
  addBatteredBlock(root, whitePalaceMat, 28, 12, 20, 86, 86, 8, 0.93);

  // 3. Monumental central windowless pure-white retaining wall (below Deyangshar terrace, x = -46 ~ +44)
  addBatteredBlock(root, whiteWallPlain, 96, 34, 34, -2, 42, -18, 0.9);
  // Two-tier black-framed window White Palace gallery atop the retaining wall
  addBatteredBlock(root, whitePalaceMat, 92, 14, 28, -2, 74, -16, 0.92);
  // Central projecting tall pavilion (prominent dark-windowed mid-axis projection matching reference photos)
  addBatteredBlock(root, whiteWallPlain, 24, 36, 16, -24, 42, -26, 0.92);
  addBatteredBlock(root, whitePalaceMat, 22, 18, 14, -24, 76, -24, 0.93);

  // 4. Towering ochre-red Red Palace (Potrang Marpo) crowning the complex up to y = 117 m
  addBatteredBlock(root, redPalaceMat, 74, 42, 42, 22, 74, 8, 0.9);
  addBatteredBlock(root, redPalaceMat, 56, 16, 34, 24, 102, 10, 0.93);
  // Iconic bright-yellow tall hall (Jampa Khang) immediately east of the Red Palace
  addBatteredBlock(root, yellowPalaceMat, 24, 30, 28, -24, 76, 4, 0.92);
  // Small bright-yellow pavilion flanking the west side of the Red Palace
  addBatteredBlock(root, yellowPalaceMat, 18, 20, 24, 64, 82, 8, 0.92);

  // 5. Seven clustered gilded bronze hip-and-gable golden roofs crowning the Red Palace (y = 114 ~ 125 m)
  addGoldenRoof(root, goldRoofMat, redWallPlain, 22, 116, 10, 20, 15, 8.6);  // Central main golden roof (Stupa Hall of the 5th Dalai Lama)
  addGoldenRoof(root, goldRoofMat, redWallPlain, 2, 114, 10, 15, 12, 7.0);
  addGoldenRoof(root, goldRoofMat, redWallPlain, 42, 114, 10, 15, 12, 7.0);
  addGoldenRoof(root, goldRoofMat, redWallPlain, 56, 110, 8, 13, 10, 6.0);
  addGoldenRoof(root, goldRoofMat, redWallPlain, 22, 110, -4, 14, 10, 6.2);
  addGoldenRoof(root, goldRoofMat, redWallPlain, -24, 105, 4, 13, 10, 5.8);  // Bright-yellow Jampa Khang golden roof
  addGoldenRoof(root, goldRoofMat, redWallPlain, -58, 88, -6, 11, 9, 4.8);   // East White Palace Sunlight Hall golden roof

  // 6. East White Palace cascading down the ridge (-X right: stepping down 88 m -> 64 m -> 42 m -> 24 m)
  // Upper East White Palace section
  addBatteredBlock(root, whiteWallPlain, 52, 28, 36, -64, 38, -8, 0.9);
  addBatteredBlock(root, whitePalaceMat, 48, 16, 32, -64, 64, -7, 0.92);
  addBatteredBlock(root, whitePalaceMat, 28, 12, 24, -56, 78, -4, 0.93);
  // Lower-mid East White Palace major step-down
  addBatteredBlock(root, whiteWallPlain, 38, 22, 28, -104, 24, -10, 0.9);
  addBatteredBlock(root, whitePalaceMat, 34, 14, 24, -104, 44, -9, 0.92);
  // Far-east foothill white building (East Gate / Shol extension)
  addBatteredBlock(root, whiteWallPlain, 30, 14, 22, -134, 10, -14, 0.92);
  addBatteredBlock(root, whitePalaceMat, 26, 10, 18, -134, 22, -13, 0.93);

  // 7. Interlocking south-slope zigzag ceremonial staircases (hugging Red Hill in mirrored three-flight east and west switchbacks)
  // Central foothill ceremonial gathering terrace where east and west staircases split
  addStairLanding(root, whiteWallPlain, redWallPlain, stairPathMat, 0, 5.5, -51.5, 18, 8.2);

  // [East wing (-X right) three-flight zigzag staircase]: climbs east -> switches west -> switches east up to East White Palace
  // East wing flight 1 (foreground main stair climbing east from south-central entry)
  addZigzagStairFlight(root, whiteWallPlain, redWallPlain, stairPathMat, -7, 5.5, -51.0, -104, 24.5, -42.5, 5.4, 18);
  addStairLanding(root, whiteWallPlain, redWallPlain, stairPathMat, -106, 24.5, -39.2, 10.5, 9.2);
  // East Gate foothill approach stair joining the east flight-1 landing from the far east
  addZigzagStairFlight(root, whiteWallPlain, redWallPlain, stairPathMat, -136, 3.5, -35.0, -108, 24.5, -40.5, 4.6, 10);
  // East wing flight 2 (mid switchback climbing west from the east landing)
  addZigzagStairFlight(root, whiteWallPlain, redWallPlain, stairPathMat, -102, 24.5, -35.8, -10, 42.5, -32.2, 5.2, 16);
  // East wing flight 3 (upper switchback climbing east from mid-slope terrace to East White Palace & Deyangshar)
  addZigzagStairFlight(root, whiteWallPlain, redWallPlain, stairPathMat, -14, 42.5, -26.8, -86, 59.5, -19.5, 4.8, 14);

  // [West wing (+X left) three-flight zigzag staircase]: climbs west -> switches east -> switches west up to West White Palace cliff
  // West wing flight 1 (foreground main stair climbing west from south-central entry)
  addZigzagStairFlight(root, whiteWallPlain, redWallPlain, stairPathMat, 7, 5.5, -51.0, 86, 24.0, -43.0, 5.4, 16);
  addStairLanding(root, whiteWallPlain, redWallPlain, stairPathMat, 88, 24.0, -39.8, 10.5, 9.2);
  // West wing flight 2 (mid switchback climbing east from the west landing)
  addZigzagStairFlight(root, whiteWallPlain, redWallPlain, stairPathMat, 84, 24.0, -36.5, 10, 42.5, -32.2, 5.2, 15);
  // West wing flight 3 (upper switchback climbing west from mid-slope terrace along the cliff to upper West White Palace)
  addZigzagStairFlight(root, whiteWallPlain, redWallPlain, stairPathMat, 14, 42.5, -26.8, 92, 62.0, -18.5, 4.8, 15);

  // Central mid-slope ceremonial landing terrace bridging east and west flights 2 and 3
  addStairLanding(root, whiteWallPlain, redWallPlain, stairPathMat, 0, 42.5, -30.0, 28, 9.5);
  // Small yellow and white pavilions nestled inside the mid-slope staircase turns (adding depth without blocking the stairs)
  addBatteredBlock(root, yellowPalaceMat, 22, 13, 12, -38, 24, -36, 0.92);
  addBatteredBlock(root, whitePalaceMat, 22, 12, 12, 42, 23, -37, 0.92);

  // 8. Nighttime warm-gold plateau palace wall uplighting (highlighting the solemn gold, white, and red tiers)
  const southMainLight = new THREE.PointLight(0xffdca0, 0, 260, 1.65);
  southMainLight.position.set(0, 72, -82);
  const redCrownLight = new THREE.PointLight(0xffcf82, 0, 190, 1.65);
  redCrownLight.position.set(22, 124, -26);
  const eastLight = new THREE.PointLight(0xffe4b8, 0, 190, 1.65);
  eastLight.position.set(-84, 62, -62);
  root.add(southMainLight, redCrownLight, eastLight);

  root.userData.setNightMode = (isNight: boolean) => {
    southMainLight.intensity = isNight ? 580 : 0.0;
    redCrownLight.intensity = isNight ? 440 : 0.0;
    eastLight.intensity = isNight ? 360 : 0.0;
    whitePalaceMat.emissiveIntensity = isNight ? 0.95 : 0.0;
    redPalaceMat.emissiveIntensity = isNight ? 1.05 : 0.0;
    yellowPalaceMat.emissiveIntensity = isNight ? 0.95 : 0.0;
    goldRoofMat.envMapIntensity = isNight ? 0.85 : 1.55;
    goldRoofMat.emissive.setHex(isNight ? 0x5c3e0c : 0x000000);
    goldRoofMat.emissiveIntensity = isNight ? 0.44 : 0.0;
    whiteWallPlain.emissive.setHex(isNight ? 0x262118 : 0x000000);
    whiteWallPlain.emissiveIntensity = isNight ? 0.14 : 0.0;
  };

  return root;
}
