import * as THREE from "three";
import { type SurfaceKit } from "../surfaces";
import {
  stone,
  box,
  cyl,
} from "./_shared";

/**
 * Sagrada Familia procedural stained glass textures
 * East Nativity facade (dawn cool tones): deep blue, azure, emerald green, lapis blue
 * West Passion facade (sunset warm tones): amber gold, tangerine, deep crimson, warm yellow
 */
function makeSagradaStainedGlassTexture(isEastDawn: boolean): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#161616";
  ctx.fillRect(0, 0, size, size);

  const coldColors = ["#0284c7", "#06b6d4", "#0d9488", "#10b981", "#3b82f6", "#6366f1", "#0369a1"];
  const warmColors = ["#ea580c", "#f97316", "#eab308", "#ef4444", "#b91c1c", "#f59e0b", "#d97706"];
  const palette = isEastDawn ? coldColors : warmColors;

  const cols = 8;
  const rows = 12;
  const cellW = size / cols;
  const cellH = size / rows;

  for (let c = 0; c < cols; c++) {
    for (let r = 0; r < rows; r++) {
      ctx.fillStyle = palette[(c * 3 + r * 7) % palette.length];
      ctx.fillRect(c * cellW + 3, r * cellH + 3, cellW - 6, cellH - 6);
    }
  }

  // Gaudi-inspired multi-curved rose-window lead cames
  ctx.strokeStyle = "#000000";
  ctx.lineWidth = 4;
  for (let c = 0; c <= cols; c++) {
    ctx.beginPath();
    ctx.moveTo(c * cellW, 0);
    ctx.lineTo(c * cellW, size);
    ctx.stroke();
  }
  for (let r = 0; r <= rows; r++) {
    ctx.beginPath();
    ctx.moveTo(0, r * cellH);
    ctx.lineTo(size, r * cellH);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/**
 * Gaudi's iconic Venetian broken-tile mosaic texture (Trencadis Mosaic)
 * Generates polygonal ceramic shards with white grout joints and glossy glaze highlights
 */
function makeTrencadisTexture(primaryColor: string, accentColors: string[]): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#f3f4f6";
  ctx.fillRect(0, 0, size, size);

  const allColors = [primaryColor, ...accentColors];
  const grid = 16;
  const step = size / grid;

  for (let gx = 0; gx < grid; gx++) {
    for (let gy = 0; gy < grid; gy++) {
      const px = gx * step + (Math.random() * 4 - 2);
      const py = gy * step + (Math.random() * 4 - 2);
      const color = allColors[Math.floor(Math.random() * allColors.length)];

      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(px + 2, py + 2);
      ctx.lineTo(px + step - 2 + (Math.random() * 2), py + 3);
      ctx.lineTo(px + step - 2, py + step - 2 + (Math.random() * 2));
      ctx.lineTo(px + 3, py + step - 2);
      ctx.closePath();
      ctx.fill();

      // Ceramic glaze specular flecks
      ctx.fillStyle = "rgba(255, 255, 255, 0.45)";
      ctx.fillRect(px + 4, py + 4, step * 0.35, 2.5);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function createSagradaFamilia(_kit: SurfaceKit): THREE.Group {
  const root = new THREE.Group();
  root.name = "sagrada";

  // ==========================================
  // 1. Materials & Shader System
  // ==========================================
  // A. Catalan Montjuic Sandstone
  const stoneDay = stone(0xc8a87d, 0.85, 0.05); // Primary warm golden sandstone
  const stoneNight = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.65,
    metalness: 0.1,
    emissive: 0x92400e,
    emissiveIntensity: 0.5,
  });

  const stoneTraceries = stone(0xb08d62, 0.88, 0.05); // Ornamental carving and tracery stone
  const stoneDark = stone(0x785e3e, 0.92, 0.02); // Darker plinth and shadow stone
  const granitePillarMat = stone(0x57534e, 0.72, 0.08); // Interior double-twisted granite columns

  // B. Venetian Trencadis Mosaic ceramic materials
  const texTrencadisGold = makeTrencadisTexture("#f59e0b", ["#fbbf24", "#d97706", "#ffffff", "#ef4444"]);
  const texTrencadisRed = makeTrencadisTexture("#dc2626", ["#f97316", "#ef4444", "#fbbf24", "#ffffff"]);
  const texTrencadisBlue = makeTrencadisTexture("#2563eb", ["#38bdf8", "#1d4ed8", "#ffffff", "#10b981"]);

  const mosaicGold = new THREE.MeshStandardMaterial({
    map: texTrencadisGold,
    color: 0xffffff,
    roughness: 0.22,
    metalness: 0.5,
  });
  const mosaicRed = new THREE.MeshStandardMaterial({
    map: texTrencadisRed,
    color: 0xffffff,
    roughness: 0.24,
    metalness: 0.45,
  });
  const mosaicBlue = new THREE.MeshStandardMaterial({
    map: texTrencadisBlue,
    color: 0xffffff,
    roughness: 0.22,
    metalness: 0.52,
  });
  const mosaicGreen = new THREE.MeshStandardMaterial({
    color: 0x15803d,
    roughness: 0.3,
    metalness: 0.35,
  });

  // C. Pure white Carrara marble for the four-armed Cross of Christ and Evangelist sculptures
  const crossWhiteMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.18,
    metalness: 0.25,
    emissive: 0xffffff,
    emissiveIntensity: 0.5,
  });

  // D. Luminous 12-pointed crystal star (Stella Matutina) atop the Tower of the Virgin Mary
  const starCrystalMat = new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    roughness: 0.08,
    metalness: 0.2,
    emissive: 0x38bdf8,
    emissiveIntensity: 2.4,
  });

  // E. Stained glass materials (east cool dawn / west warm sunset palettes)
  const texEast = makeSagradaStainedGlassTexture(true);
  const texWest = makeSagradaStainedGlassTexture(false);
  const glassEastDay = new THREE.MeshStandardMaterial({
    map: texEast,
    color: 0xffffff,
    roughness: 0.2,
    metalness: 0.3,
    transparent: true,
    opacity: 0.88,
  });
  const glassEastNight = new THREE.MeshStandardMaterial({
    map: texEast,
    color: 0xffffff,
    emissiveMap: texEast,
    emissive: 0xffffff,
    emissiveIntensity: 2.2,
  });
  const glassWestDay = new THREE.MeshStandardMaterial({
    map: texWest,
    color: 0xffffff,
    roughness: 0.2,
    metalness: 0.3,
    transparent: true,
    opacity: 0.88,
  });
  const glassWestNight = new THREE.MeshStandardMaterial({
    map: texWest,
    color: 0xffffff,
    emissiveMap: texWest,
    emissive: 0xffffff,
    emissiveIntensity: 2.2,
  });

  const stoneMeshes: THREE.Mesh[] = [];
  const glassEastMeshes: THREE.Mesh[] = [];
  const glassWestMeshes: THREE.Mesh[] = [];

  function addStone(mesh: THREE.Mesh) {
    root.add(mesh);
    stoneMeshes.push(mesh);
    return mesh;
  }

  // ==========================================
  // 2. Stepped Plinth & Ceremonial Terrace (y = 0 ~ 4.0 m)
  // ==========================================
  // Latin-cross plinth footprint: long axis Z = -45 m ~ +45 m (90 m), transept X = -35 m ~ +35 m (70 m)
  const basePlinth = box(root, stoneDark, 72, 4.0, 94, 0, 0, 0);
  basePlinth.userData.skipLines = true;
  stoneMeshes.push(basePlinth);

  // Continuous perimeter balustrade and polygonal corner piers
  for (const rotY of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
    const isX = (rotY === 0 || rotY === Math.PI);
    const rail = box(
      root,
      stoneTraceries,
      isX ? 70 : 1.6,
      1.4,
      isX ? 1.6 : 92,
      0,
      4.0,
      rotY === 0 ? 46.5 : rotY === Math.PI ? -46.5 : 0
    );
    if (!isX) rail.position.set(rotY > 0 ? 35.5 : -35.5, 4.0, 0);
    stoneMeshes.push(rail);
  }

  // ==========================================
  // 3. Basilica Nave, Side Aisles & Flying Buttresses
  // True geometry: main nave runs along Z (Z = -20 m ~ +42 m, width X = -15 m ~ +15 m)
  // Transept runs along X (X = -30 m ~ +30 m, depth Z = -13 m ~ +13 m)
  // ==========================================
  // A. Main South Nave (Z = 13 m ~ 42 m, y = 4 ~ 45 m, 22 m wide)
  const naveBody = box(root, stoneDay, 22, 38, 29, 0, 4, 27.5);
  stoneMeshes.push(naveBody);

  const naveRoof = box(root, stoneDark, 23.5, 2.2, 30, 0, 42.5, 27.5);
  stoneMeshes.push(naveRoof);

  // Continuous golden crosses and polyhedral glazed ridge finials along the nave crest
  for (let z = 14; z <= 41; z += 4.5) {
    box(root, mosaicGold, 0.7, 2.4, 0.7, 0, 44.7, z);
    box(root, mosaicGold, 1.6, 0.6, 0.6, 0, 45.5, z);
  }

  // B. South Nave Low Side Aisles (6 m wide, 24 m tall)
  const naveAisleEast = box(root, stoneDay, 6.0, 22, 28, 14, 4, 27.5);
  const naveAisleWest = box(root, stoneDay, 6.0, 22, 28, -14, 4, 27.5);
  stoneMeshes.push(naveAisleEast, naveAisleWest);

  // Side aisle pitched roof
  for (const sign of [-1, 1]) {
    const roofShed = box(root, stoneDark, 6.5, 1.6, 28.5, sign * 14, 26, 27.5);
    roofShed.rotation.z = sign * 0.18;
    stoneMeshes.push(roofShed);
  }

  // Outer aisle buttress piers topped with 3D Trencadis Fruit Basket Pinnacles
  for (let z = 15; z <= 40; z += 8.2) {
    for (const sign of [-1, 1]) {
      const pier = box(root, stoneTraceries, 1.8, 26, 1.8, sign * 17.5, 4, z);
      stoneMeshes.push(pier);

      const pinShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 1.0, 6.5, 8), stoneTraceries);
      pinShaft.position.set(sign * 17.5, 30 + 3.25, z);
      addStone(pinShaft);

      const fruitMat = (Math.abs(z) % 16 < 8) ? mosaicRed : (sign > 0 ? mosaicGold : mosaicGreen);
      const fruitBasket = new THREE.Mesh(new THREE.DodecahedronGeometry(1.3, 1), fruitMat);
      fruitBasket.position.set(sign * 17.5, 37.5, z);
      root.add(fruitBasket);

      for (const dth of [0, (2 * Math.PI) / 3, (4 * Math.PI) / 3]) {
        const berry = new THREE.Mesh(new THREE.SphereGeometry(0.4, 8, 8), (fruitMat === mosaicRed ? mosaicGold : mosaicRed));
        berry.position.set(sign * 17.5 + Math.sin(dth) * 0.65, 38.6, z + Math.cos(dth) * 0.65);
        root.add(berry);
      }

      // Curved flying buttress arches bridging to the upper nave clerestory
      const archLen = Math.hypot(6.5, 8.5);
      const archAng = Math.atan2(8.5, 6.5);
      const arch = new THREE.Mesh(new THREE.BoxGeometry(archLen, 0.7, 0.9), stoneTraceries);
      arch.position.set(sign * 14.5, 33, z);
      arch.rotation.z = sign * archAng;
      addStone(arch);
    }
  }

  // C. Transept Crossing Body (60 m span: X = -30 m ~ +30 m, 26 m depth: Z = -13 m ~ +13 m)
  const transeptBody = box(root, stoneDay, 58, 38, 26, 0, 4, 0);
  stoneMeshes.push(transeptBody);

  const transeptRoof = box(root, stoneDark, 60, 2.2, 27.5, 0, 42.5, 0);
  stoneMeshes.push(transeptRoof);

  // Continuous cross finials along the transept ridge
  for (let x = -26; x <= 26; x += 5.2) {
    box(root, mosaicGold, 0.7, 2.4, 0.7, x, 44.7, 0);
    box(root, mosaicGold, 1.6, 0.6, 0.6, x, 45.5, 0);
  }

  // D. North Semicircular Apse & Radiating Chapels (Z = -13 m ~ -42 m)
  const apseHall = box(root, stoneDay, 22, 38, 16, 0, 4, -21);
  stoneMeshes.push(apseHall);

  for (let a = 0; a <= 6; a++) {
    const angle = (a / 6) * Math.PI - Math.PI;
    const rad = 17;
    const cx = Math.sin(angle) * rad;
    const cz = -20 + Math.cos(angle) * rad;
    const chapel = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 4.4, 24, 8), stoneDay);
    chapel.position.set(cx, 4 + 12, cz);
    addStone(chapel);

    const chapelSpire = new THREE.Mesh(new THREE.ConeGeometry(3.8, 7.5, 8), stoneTraceries);
    chapelSpire.position.set(cx, 28 + 3.75, cz);
    addStone(chapelSpire);

    const gargoyle = box(root, stoneDark, 0.6, 0.6, 2.2, cx * 1.12, 28.5, cz * 1.12);
    stoneMeshes.push(gargoyle);
  }

  // E. Tall Clerestory Stained Glass Lancets
  // East Nativity side (cool dawn stained glass, X = +11.2 m & +17.2 m)
  for (let z = 15; z <= 39; z += 8) {
    const winLower = new THREE.Mesh(new THREE.BoxGeometry(0.4, 13, 5.0), glassEastDay);
    winLower.position.set(17.2, 16, z);
    winLower.userData.keepUv = true;
    root.add(winLower);
    glassEastMeshes.push(winLower);

    const winUpper = new THREE.Mesh(new THREE.BoxGeometry(0.4, 14, 4.8), glassEastDay);
    winUpper.position.set(11.2, 32, z);
    winUpper.userData.keepUv = true;
    root.add(winUpper);
    glassEastMeshes.push(winUpper);
  }
  // West Passion side (warm sunset amber stained glass, X = -11.2 m & -17.2 m)
  for (let z = 15; z <= 39; z += 8) {
    const winLower = new THREE.Mesh(new THREE.BoxGeometry(0.4, 13, 5.0), glassWestDay);
    winLower.position.set(-17.2, 16, z);
    winLower.userData.keepUv = true;
    root.add(winLower);
    glassWestMeshes.push(winLower);

    const winUpper = new THREE.Mesh(new THREE.BoxGeometry(0.4, 14, 4.8), glassWestDay);
    winUpper.position.set(-11.2, 32, z);
    winUpper.userData.keepUv = true;
    root.add(winUpper);
    glassWestMeshes.push(winUpper);
  }

  // ==========================================
  // 4. East Nativity Facade & Tree of Life (X = +28 m ~ +36 m)
  // ==========================================
  // A. Triple deep stalactite-grotto pointed portals (Portals of Faith, Hope & Charity)
  // Portal of Faith (Z = +11.5 m)
  const portFaith = box(root, stoneDay, 5.5, 17, 9.5, 29.5, 4, 11.5);
  const archFaith = new THREE.Mesh(new THREE.ConeGeometry(5.0, 11, 4), stoneTraceries);
  archFaith.position.set(29.5, 21 + 5.5, 11.5);
  archFaith.rotation.y = Math.PI / 4;
  addStone(portFaith);
  addStone(archFaith);

  // Portal of Hope (Z = -11.5 m)
  const portHope = box(root, stoneDay, 5.5, 17, 9.5, 29.5, 4, -11.5);
  const archHope = new THREE.Mesh(new THREE.ConeGeometry(5.0, 11, 4), stoneTraceries);
  archHope.position.set(29.5, 21 + 5.5, -11.5);
  archHope.rotation.y = Math.PI / 4;
  addStone(portHope);
  addStone(archHope);

  // Portal of Charity (grand central portal, Z = 0)
  const portCharity = box(root, stoneDay, 7.5, 24, 13.5, 30.5, 4, 0);
  const archCharity = new THREE.Mesh(new THREE.ConeGeometry(7.0, 15, 4), stoneTraceries);
  archCharity.position.set(30.5, 28 + 7.5, 0);
  archCharity.rotation.y = Math.PI / 4;
  addStone(portCharity);
  addStone(archCharity);

  // Central trumeau Solomonic double-twisted column and statuary niche
  cyl(root, stoneTraceries, 0.8, 1.0, 15, 34.2, 4, 0, 8);
  const nicheGroup = box(root, stoneTraceries, 1.8, 4.5, 2.5, 34.0, 13.5, 0);
  stoneMeshes.push(nicheGroup);

  // Intricate Catalan stalactite and cascading foliage carvings over the lintels
  for (let z = -17; z <= 17; z += 2.8) {
    const stal = new THREE.Mesh(new THREE.ConeGeometry(1.1, 4.8, 6), stoneTraceries);
    stal.position.set(32.8, 22.5, z);
    stal.rotation.x = Math.PI;
    addStone(stal);
  }

  // B. Nativity Facade centerpiece: The Tree of Life (El Arbol de la Vida) with white doves
  // Rising directly above the Portal of Charity gable (X = 31.5 m, y = 35 m ~ 64 m)
  const treeLevels = [
    { y: 35, rBottom: 4.4, rTop: 3.2, h: 6.5 },
    { y: 41.5, rBottom: 3.2, rTop: 2.0, h: 6.5 },
    { y: 48, rBottom: 2.0, rTop: 0.9, h: 6.5 },
    { y: 54.5, rBottom: 0.9, rTop: 0.1, h: 4.5 },
  ];
  const treeMat = stone(0x156534, 0.88, 0.05);

  for (const lvl of treeLevels) {
    const treeMesh = new THREE.Mesh(new THREE.CylinderGeometry(lvl.rTop, lvl.rBottom, lvl.h, 10), treeMat);
    treeMesh.position.set(32.5, lvl.y + lvl.h / 2, 0);
    root.add(treeMesh);
  }

  // Flock of pure-white peace doves circling the cypress tree
  for (let d = 0; d < 14; d++) {
    const dy = 38 + (d / 14) * 18;
    const dang = (d * 1.55);
    const drad = 2.2 - (d / 14) * 1.4;
    const dove = new THREE.Mesh(new THREE.SphereGeometry(0.5, 6, 6), crossWhiteMat);
    dove.position.set(32.5 + Math.sin(dang) * drad, dy, Math.cos(dang) * drad);
    root.add(dove);

    const wing = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.35, 0.8), crossWhiteMat);
    wing.position.set(dove.position.x, dove.position.y + 0.15, dove.position.z);
    wing.rotation.y = dang;
    root.add(wing);
  }

  // Golden Catalan Tau cross and white dove orb crowning the cypress (y = 60 ~ 64 m)
  box(root, mosaicGold, 1.0, 4.0, 0.5, 32.5, 59.5, 0);
  box(root, mosaicGold, 3.0, 0.8, 0.5, 32.5, 61.0, 0);
  const topPelican = new THREE.Mesh(new THREE.SphereGeometry(0.75, 8, 8), crossWhiteMat);
  topPelican.position.set(32.5, 63.8, 0);
  root.add(topPelican);

  // ==========================================
  // 5. West Passion Facade Skeletal Portico (X = -28 m ~ -36 m)
  // ==========================================
  // A. Six outward-leaning giant bone-like biomorphic columns
  for (const z of [-16, -9.6, -3.2, 3.2, 9.6, 16]) {
    const colGroup = new THREE.Group();
    colGroup.position.set(-30, 4, z);
    colGroup.rotation.z = 0.18; // Strong forward-leaning structural tension

    const lowerBone = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.35, 13, 10), stoneTraceries);
    lowerBone.position.y = 6.5;
    colGroup.add(lowerBone);
    stoneMeshes.push(lowerBone);

    const jointRing = new THREE.Mesh(new THREE.TorusGeometry(1.3, 0.35, 8, 16), stoneDark);
    jointRing.rotation.x = Math.PI / 2;
    jointRing.position.y = 13;
    colGroup.add(jointRing);
    stoneMeshes.push(jointRing);

    const upperBone = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 0.95, 11, 10), stoneTraceries);
    upperBone.position.y = 18.5;
    colGroup.add(upperBone);
    stoneMeshes.push(upperBone);

    root.add(colGroup);
  }

  // B. 18 inclined bone-ribbed pyramid pediment (Cryptoporticus)
  const passionPediment = box(root, stoneDay, 7.5, 4.0, 40, -31.5, 27, 0);
  stoneMeshes.push(passionPediment);

  for (let z = -18; z <= 18; z += 2.2) {
    const ribLen = Math.hypot(7.0, 15.0);
    const ribAng = Math.atan2(15.0, 7.0);
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.85, ribLen), stoneDark);
    rib.position.set(-29.5, 34.5, z);
    rib.rotation.y = Math.PI / 2;
    rib.rotation.z = -ribAng;
    addStone(rib);
  }

  // Bronze Crown of Thorns and Subirachs Cross above the Passion Facade
  const thornRing = new THREE.Mesh(new THREE.TorusGeometry(3.8, 0.4, 8, 24), stone(0x78350f, 0.6, 0.4));
  thornRing.position.set(-33.5, 35, 0);
  root.add(thornRing);

  // ==========================================
  // 6. Eight Apostles Hyperboloid Bell Towers (Nativity & Passion Facades)
  // ==========================================
  // Nativity Facade (east X = +28 m); Passion Facade (west X = -28 m)
  const facadePositions = [
    { x: 28, isNativity: true },
    { x: -28, isNativity: false },
  ];

  for (const fp of facadePositions) {
    const towersData = [
      { z: -17.5, hShaft: 28, topY: 101, hasMitreRed: true },
      { z: -5.8,  hShaft: 34, topY: 107, hasMitreRed: false },
      { z: 5.8,   hShaft: 34, topY: 107, hasMitreRed: false },
      { z: 17.5,  hShaft: 28, topY: 101, hasMitreRed: true },
    ];

    for (let i = 0; i < towersData.length; i++) {
      const td = towersData[i];
      const towerGroup = new THREE.Group();
      towerGroup.position.set(fp.x, 0, td.z);

      // A. Octagonal transition pedestal (y = 35 ~ 50 m)
      const basePed = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 4.6, 15, 8), stoneDay);
      basePed.position.y = 35 + 7.5;
      towerGroup.add(basePed);
      stoneMeshes.push(basePed);

      for (const rotY of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
        const arch = box(towerGroup, stoneDark, 1.8, 7.5, 0.4, 0, 42, 3.8);
        arch.rotation.y = rotY;
        stoneMeshes.push(arch);
      }

      // B. Gaudi's signature tapered hyperboloid fluted honeycomb bell-tower shaft with louvres
      const seg1H = td.hShaft * 0.4;
      const seg2H = td.hShaft * 0.35;
      const seg3H = td.hShaft * 0.25;

      const shaft1 = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.7, seg1H, 12), stoneDay);
      shaft1.position.y = 50 + seg1H / 2;
      towerGroup.add(shaft1);
      stoneMeshes.push(shaft1);

      const shaft2 = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 3.4, seg2H, 12), stoneDay);
      shaft2.position.y = 50 + seg1H + seg2H / 2;
      towerGroup.add(shaft2);
      stoneMeshes.push(shaft2);

      const shaft3 = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.8, seg3H, 12), stoneDay);
      shaft3.position.y = 50 + seg1H + seg2H + seg3H / 2;
      towerGroup.add(shaft3);
      stoneMeshes.push(shaft3);

      // Eight vertical structural stiffening stone ribs running the full tower height
      for (let r = 0; r < 8; r++) {
        const ang = (r / 8) * Math.PI * 2;
        const rib = box(
          towerGroup,
          stoneTraceries,
          0.45,
          td.hShaft,
          0.65,
          Math.sin(ang) * 3.2,
          50,
          Math.cos(ang) * 3.2
        );
        rib.rotation.y = ang;
        stoneMeshes.push(rib);
      }

      // Helically staggered stone acoustic louvre/lamellae slots along the shaft
      const numSlots = 10;
      for (let lvl = 0; lvl < numSlots; lvl++) {
        const ly = 52 + (lvl / numSlots) * (td.hShaft - 4);
        const lradius = 3.5 - (lvl / numSlots) * 1.1;
        const lang = lvl * 0.85;

        const slot = box(towerGroup, stoneDark, 1.7, 2.7, 0.45, Math.sin(lang) * lradius, ly, Math.cos(lang) * lradius);
        slot.rotation.y = lang;
        stoneMeshes.push(slot);

        const slat = box(towerGroup, stoneTraceries, 1.9, 0.35, 0.75, Math.sin(lang) * (lradius + 0.25), ly + 0.8, Math.cos(lang) * (lradius + 0.25));
        slat.rotation.y = lang;
        slat.rotation.x = 0.35;
        stoneMeshes.push(slat);
      }

      // C. Openwork colonnaded lantern gallery at the tower crown
      const lanternY = 50 + td.hShaft;
      const lanternBase = box(towerGroup, stoneTraceries, 5.2, 1.3, 5.2, 0, lanternY, 0);
      stoneMeshes.push(lanternBase);

      for (let c = 0; c < 8; c++) {
        const cang = (c / 8) * Math.PI * 2;
        const col = cyl(towerGroup, stoneTraceries, 0.32, 0.32, 6.5, Math.sin(cang) * 2.1, lanternY + 1.3, Math.cos(cang) * 2.1, 6);
        stoneMeshes.push(col);
      }

      // D. Venetian colored Trencadis mosaic geometric pinnacles (Pinaculos)
      const pinY = lanternY + 7.8;

      // 1. Tapered octagonal polyhedral mitre lantern shaft
      const mitreMat = td.hasMitreRed ? mosaicRed : mosaicGold;
      const mitreShaft = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 2.4, 6.2, 8), mitreMat);
      mitreShaft.position.y = pinY + 3.1;
      towerGroup.add(mitreShaft);

      // 2. Polyhedral Trencadis mosaic corona
      const coronaMat = td.hasMitreRed ? mosaicGold : mosaicBlue;
      const corona = new THREE.Mesh(new THREE.DodecahedronGeometry(2.0, 1), coronaMat);
      corona.position.y = pinY + 7.2;
      towerGroup.add(corona);

      // 3. Golden Eucharistic orb weathervane and glazed finial
      const orbMat = td.hasMitreRed ? mosaicRed : mosaicGold;
      const orb = new THREE.Mesh(new THREE.SphereGeometry(1.4, 12, 12), orbMat);
      orb.position.y = pinY + 10.0;
      towerGroup.add(orb);

      // 4. Pure-white Carrara marble 3D four-armed cross and wheat finials at the pinnacle tip
      const crossBaseY = pinY + 11.5;
      box(towerGroup, crossWhiteMat, 3.0, 0.6, 0.6, 0, crossBaseY + 1.8, 0);
      box(towerGroup, crossWhiteMat, 0.6, 4.0, 0.6, 0, crossBaseY, 0);
      box(towerGroup, crossWhiteMat, 0.6, 0.6, 3.0, 0, crossBaseY + 1.8, 0);

      root.add(towerGroup);
    }

    // Elevated transverse skybridges linking twin towers (y = 58 m & y = 72 m)
    for (const by of [58, 72]) {
      const bridgeInner = box(root, stoneTraceries, 2.0, 2.4, 11.6, fp.x, by, 0);
      box(root, mosaicGold, 1.4, 0.8, 11.6, fp.x, by + 1.6, 0);
      stoneMeshes.push(bridgeInner);

      const bridgeNorth = box(root, stoneTraceries, 2.0, 2.2, 11.7, fp.x, by - 4, -11.6);
      const bridgeSouth = box(root, stoneTraceries, 2.0, 2.2, 11.7, fp.x, by - 4, 11.6);
      stoneMeshes.push(bridgeNorth, bridgeSouth);
    }
  }

  // ==========================================
  // 7. Six Central Skyline Spires (Christ, Virgin Mary & 4 Evangelists)
  // ==========================================
  // A. Central Tower of Jesus Christ (pure-white cross tip locked to 172.5 m)
  const christBaseY = 44;
  const christTopY = 146;
  const christH = christTopY - christBaseY; // 102m

  // 12-sided double-twisted tapered hyperboloid main shaft
  const christTower = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 11.5, christH, 12), stoneDay);
  christTower.position.set(0, christBaseY + christH / 2, 0);
  addStone(christTower);

  // Eight tiers of slender perimeter lancet windows and stiffening ribs
  for (let lvl = 0; lvl < 8; lvl++) {
    const ly = christBaseY + 8 + lvl * 11.5;
    const w = 11.5 - (lvl / 8) * 5.9;
    for (let r = 0; r < 4; r++) {
      const rang = (r / 4) * Math.PI * 2;
      const winSlot = box(root, stoneDark, 1.3, 7.0, 0.5, Math.sin(rang) * (w + 0.2), ly, Math.cos(rang) * (w + 0.2));
      winSlot.rotation.y = rang;
      stoneMeshes.push(winSlot);
    }
    box(root, mosaicGold, w * 2 + 1.2, 0.8, w * 2 + 1.2, 0, ly + 4.2, 0);
  }

  // Christ Tower stone observation gallery lantern (y = 146 m ~ 155 m)
  const christLantern = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 5.6, 9.0, 12), stoneTraceries);
  christLantern.position.set(0, 150.5, 0);
  addStone(christLantern);

  // 17.5 m pure-white 3D four-armed cross atop Christ Tower (y = 155 m ~ 172.5 m)
  const crossGroup = new THREE.Group();
  crossGroup.position.set(0, 155, 0);

  // Vertical cross arm (base y=0, top y=17.5, center y=8.75)
  box(crossGroup, crossWhiteMat, 2.6, 17.5, 2.6, 0, 0, 0);

  // Horizontal cross arms centered at y = 11.0 m (base y = 11.0 - 1.3 = 9.7 m)
  box(crossGroup, crossWhiteMat, 12.0, 2.6, 2.6, 0, 9.7, 0);
  box(crossGroup, crossWhiteMat, 2.6, 2.6, 12.0, 0, 9.7, 0);

  // Flared bell-shaped 3D terminals on all four cross arms (centered at y = 11.0 m)
  for (const dx of [-6.0, 6.0]) {
    const bellCap = new THREE.Mesh(new THREE.ConeGeometry(1.9, 2.4, 8), crossWhiteMat);
    bellCap.position.set(dx, 11.0, 0);
    bellCap.rotation.z = dx > 0 ? -Math.PI / 2 : Math.PI / 2;
    crossGroup.add(bellCap);
  }
  for (const dz of [-6.0, 6.0]) {
    const bellCap = new THREE.Mesh(new THREE.ConeGeometry(1.9, 2.4, 8), crossWhiteMat);
    bellCap.position.set(0, 11.0, dz);
    bellCap.rotation.x = dz > 0 ? Math.PI / 2 : -Math.PI / 2;
    crossGroup.add(bellCap);
  }

  // Luminous golden heart aura ring at the cross center (aligned at y = 11.0 m)
  const crossAura = new THREE.Mesh(new THREE.TorusGeometry(3.6, 0.5, 8, 24), mosaicGold);
  crossAura.position.set(0, 11.0, 0);
  crossGroup.add(crossAura);

  root.add(crossGroup);

  // B. Tower of the Virgin Mary (138 m, rising over the north apse at X = 0, Z = -20 m)
  const maryBaseY = 44;
  const maryH = 84; // y = 44 ~ 128m
  const maryTower = new THREE.Mesh(new THREE.CylinderGeometry(4.0, 7.5, maryH, 10), stoneDay);
  maryTower.position.set(0, maryBaseY + maryH / 2, -20);
  addStone(maryTower);

  // Hyperbolic openwork stone crown (y = 128 m ~ 134 m)
  const maryCrown = new THREE.Mesh(new THREE.CylinderGeometry(4.8, 3.8, 6.0, 10), stoneTraceries);
  maryCrown.position.set(0, 131, -20);
  addStone(maryCrown);

  // Iconic 12-pointed luminous crystal star (Stella Matutina) atop Mary's Tower
  const maryStarCore = new THREE.Mesh(new THREE.DodecahedronGeometry(3.2, 1), starCrystalMat);
  maryStarCore.position.set(0, 137.5, -20);
  root.add(maryStarCore);

  // 12 radiating faceted crystal star prisms
  for (let s = 0; s < 12; s++) {
    const phi = Math.acos(-1 + (2 * s) / 12);
    const theta = Math.sqrt(12 * Math.PI) * phi;
    const ray = new THREE.Mesh(new THREE.ConeGeometry(0.7, 4.0, 6), starCrystalMat);
    const rx = Math.sin(phi) * Math.cos(theta);
    const ry = Math.cos(phi);
    const rz = Math.sin(phi) * Math.sin(theta);
    ray.position.set(rx * 2.6, 137.5 + ry * 2.6, -20 + rz * 2.6);
    ray.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(rx, ry, rz));
    root.add(ray);
  }

  // C. Four Evangelists Towers (135 m, surrounding the Tower of Jesus Christ)
  const evangelists = [
    { x: -10.5, z: -10.5, name: "Luke / Ox (路加/公牛)", symbolMat: crossWhiteMat },
    { x: 10.5,  z: -10.5, name: "Mark / Lion (马可/雄狮)", symbolMat: crossWhiteMat },
    { x: 10.5,  z: 10.5,  name: "John / Eagle (约翰/飞鹰)", symbolMat: crossWhiteMat },
    { x: -10.5, z: 10.5,  name: "Matthew / Angel (马太/天使)", symbolMat: crossWhiteMat },
  ];

  for (const ev of evangelists) {
    const evH = 82; // y = 44 ~ 126m
    const evTower = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 4.8, evH, 8), stoneDay);
    evTower.position.set(ev.x, 44 + evH / 2, ev.z);
    addStone(evTower);

    // Rooftop marble Gospel books and Tetramorph symbol sculptures (y = 126 m ~ 135 m)
    const bookPed = box(root, stoneTraceries, 3.6, 2.2, 3.6, ev.x, 126.5, ev.z);
    stoneMeshes.push(bookPed);

    const tetraStatue = new THREE.Mesh(new THREE.DodecahedronGeometry(1.8, 1), ev.symbolMat);
    tetraStatue.position.set(ev.x, 130.5, ev.z);
    root.add(tetraStatue);

    // Outstretched pure-white sculpted wings and open Gospel volumes
    box(root, crossWhiteMat, 0.45, 2.4, 2.2, ev.x, 132.5, ev.z);
    box(root, crossWhiteMat, 3.2, 0.4, 1.8, ev.x, 131.5, ev.z);
  }

  // ==========================================
  // 8. Interior arborescent branching double-twisted stone column forest inside the Nave
  // ==========================================
  for (let z = 16; z <= 36; z += 10) {
    for (const x of [-6, 6]) {
      const trunk = cyl(root, granitePillarMat, 0.85, 1.25, 22, x, 4, z, 8);
      stoneMeshes.push(trunk);

      for (const rotX of [-0.32, 0.32]) {
        for (const rotZ of [-0.32, 0.32]) {
          const bough = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.7, 9, 6), granitePillarMat);
          bough.position.set(x + rotZ * 4.5, 26 + 3.5, z + rotX * 4.5);
          bough.rotation.x = rotX;
          bough.rotation.z = rotZ;
          addStone(bough);
        }
      }
    }
  }

  // ==========================================
  // 9. Nighttime multi-spectrum multi-angle floodlighting system
  // ==========================================
  const spotNativity = new THREE.PointLight(0xf59e0b, 0, 95, 1.8);
  spotNativity.position.set(50, 30, 0);
  root.add(spotNativity);

  const spotPassion = new THREE.PointLight(0xf59e0b, 0, 95, 1.8);
  spotPassion.position.set(-50, 30, 0);
  root.add(spotPassion);

  const spotChristCross = new THREE.PointLight(0xffffff, 0, 70, 1.5);
  spotChristCross.position.set(0, 164, 0);
  root.add(spotChristCross);

  const spotMaryStar = new THREE.PointLight(0x38bdf8, 0, 60, 2.0);
  spotMaryStar.position.set(0, 138, -20);
  root.add(spotMaryStar);

  root.userData.hasInspection = true;
  root.userData.setNightMode = (night: boolean) => {
    for (const sm of stoneMeshes) {
      sm.material = night ? stoneNight : stoneDay;
    }
    for (const gm of glassEastMeshes) {
      gm.material = night ? glassEastNight : glassEastDay;
    }
    for (const gm of glassWestMeshes) {
      gm.material = night ? glassWestNight : glassWestDay;
    }
    spotNativity.intensity = night ? 1444 : 0;
    spotPassion.intensity = night ? 1444 : 0;
    spotChristCross.intensity = night ? 1216 : 0;
    spotMaryStar.intensity = night ? 1064 : 0;
  };

  return root;
}
