import * as THREE from "three";
import { type SurfaceKit } from "../surfaces";
import { box, cyl, column, gableRoofGeo } from "./_shared";

/**
 * Procedurally generates Petra Nabataean rose-red sandstone strata texture (rich sedimentary bands + vertical weathering fissures)
 */
function makeRoseSandstoneTexture(): THREE.CanvasTexture {
  const w = 512;
  const h = 512;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;

  // Warm rose-ochre base tone
  const base = g.createLinearGradient(0, 0, 0, h);
  base.addColorStop(0.0, "#bf7056");
  base.addColorStop(0.32, "#d18266");
  base.addColorStop(0.66, "#b8644c");
  base.addColorStop(1.0, "#944d39");
  g.fillStyle = base;
  g.fillRect(0, 0, w, h);

  // Organic undulating desert sandstone strata (alternating rose pink, pale cream, and deep russet)
  const bandColors = [
    "rgba(236, 178, 146, 0.36)",
    "rgba(142, 68, 50, 0.34)",
    "rgba(222, 148, 116, 0.30)",
    "rgba(116, 52, 38, 0.30)",
    "rgba(244, 200, 170, 0.26)",
  ];
  for (let b = 0; b < 40; b++) {
    const y0 = (b / 40) * h;
    const bh = 6 + (b % 5) * 4;
    g.fillStyle = bandColors[b % bandColors.length];
    g.beginPath();
    g.moveTo(0, y0);
    for (let x = 0; x <= w; x += 32) {
      const wave = Math.sin(x * 0.018 + b * 1.1) * 5 + Math.cos(x * 0.042 - b * 0.7) * 2.5;
      g.lineTo(x, y0 + wave);
    }
    g.lineTo(w, y0 + bh);
    g.lineTo(0, y0 + bh);
    g.closePath();
    g.fill();
  }

  // Vertical water-erosion and weathered shadow crevices
  for (let v = 0; v < 28; v++) {
    const x = (v * 53) % w;
    const vw = 2 + (v % 4);
    g.fillStyle = "rgba(62, 24, 16, 0.20)";
    g.fillRect(x, 0, vw, h);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Iconic concave ogee conical roof for the Treasury's central Tholos rotunda
 */
function makeTholosRoofGeo(radius: number, height: number, segments = 24): THREE.LatheGeometry {
  const pts = [
    [radius * 1.04, 0.0],
    [radius * 0.96, height * 0.12],
    [radius * 0.72, height * 0.34],
    [radius * 0.46, height * 0.60],
    [radius * 0.24, height * 0.84],
    [radius * 0.10, height * 0.98],
    [0.0, height],
  ].map(([r, y]) => new THREE.Vector2(r, y));
  return new THREE.LatheGeometry(pts, segments);
}

/**
 * True broken-pediment inward-sloping half-gable geometry for the upper wings
 * dir = -1 for left wing (outer edge high, sloping inward toward the central Tholos)
 */
function makeBrokenPedimentGeo(width: number, rise: number, depth: number, sx: number): THREE.ExtrudeGeometry {
  const hw = width / 2;
  const shape = new THREE.Shape();
  if (sx < 0) {
    // Left wing: outer edge (-hw) high, inner edge (+hw) sloping down toward the central Tholos
    shape.moveTo(-hw, 0);
    shape.lineTo(hw, 0);
    shape.lineTo(-hw, rise);
  } else {
    // Right wing: outer edge (+hw) high, inner edge (-hw) sloping down toward the central Tholos
    shape.moveTo(-hw, 0);
    shape.lineTo(hw, 0);
    shape.lineTo(hw, rise);
  }
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
  geo.translate(0, 0, -depth / 2);
  return geo;
}

/**
 * Petra - Al-Khazneh (The Treasury) & Winding Siq Canyon
 *
 * Coordinate convention:
 * - Treasury facade faces -Z (strictly aligned with modelHeading=-100 / flyHeading=252 and hotspots.ts),
 *   placing the camera in the -Z forecourt looking toward +Z for a completely unobstructed front view.
 * - Detailed lower 6 fluted Corinthian columns, 10 ceremonial steps, deep portal with triangular pediment, flanking relief niches,
 *   15 frieze carvings, 25 cornice dentils, central grand triangular pediment, upper central Tholos rotunda (8 columns + ogee cone roof + royal urn),
 *   and symmetrical broken-pediment wings with niches.
 * - Layered rose-sandstone cliffs wrap behind and beside the facade, with an S-curved Siq canyon extending to the front-right.
 * - Night mode (Petra by Night): scattered paper-bag candle lanterns across the forecourt and Siq + warm amber cliff uplighting.
 */
export function createPetra(_kit: SurfaceKit): THREE.Group {
  const root = new THREE.Group();

  const rockTex = makeRoseSandstoneTexture();
  const cliffMat = new THREE.MeshStandardMaterial({
    map: rockTex,
    color: 0xd0836a,
    roughness: 0.92,
    metalness: 0.03,
    emissive: 0x000000,
    emissiveIntensity: 0.0,
  });
  const cliffDeepMat = new THREE.MeshStandardMaterial({
    map: rockTex,
    color: 0xa65c47,
    roughness: 0.94,
    metalness: 0.03,
    emissive: 0x000000,
    emissiveIntensity: 0.0,
  });
  // Multi-tone rose-sandstone palette highlighting columns, reliefs, flutes, and recessed shadows
  const facadeMainMat = new THREE.MeshStandardMaterial({
    map: rockTex,
    color: 0xe39c82,
    roughness: 0.84,
    metalness: 0.04,
    emissive: 0x000000,
    emissiveIntensity: 0.0,
  });
  const facadeLightMat = new THREE.MeshStandardMaterial({
    map: rockTex,
    color: 0xf4bda6, // Highlight carved elements: shafts, capitals, entablatures, pediments, Tholos, and urn
    roughness: 0.78,
    metalness: 0.05,
    emissive: 0x000000,
    emissiveIntensity: 0.0,
  });
  const facadeBandMat = new THREE.MeshStandardMaterial({
    map: rockTex,
    color: 0xc26e55, // Column flutes, frieze relief blocks, and molding shadow bands
    roughness: 0.88,
    metalness: 0.03,
    emissive: 0x000000,
    emissiveIntensity: 0.0,
  });
  const darkChamberMat = new THREE.MeshStandardMaterial({
    color: 0x26110b,
    roughness: 0.96,
    metalness: 0.02,
  });

  // Helper: generates organically sculpted rock masses while preserving CanvasTexture UVs
  const addSculptedCrag = (
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    rotY = 0,
    mat: THREE.Material = cliffMat,
    seed = 1,
  ) => {
    const geo = new THREE.BoxGeometry(w, h, d, 5, 6, 4);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vy = pos.getY(i);
      const vz = pos.getZ(i);
      const heightFactor = Math.max(0, (vy + h / 2) / h);
      const n1 = Math.sin(vx * 0.24 + vy * 0.19 + seed * 2.1) * 1.35;
      const n2 = Math.cos(vz * 0.27 - vy * 0.15 + seed * 3.7) * 1.15;
      pos.setX(i, vx + n1 * (0.35 + 0.65 * heightFactor));
      pos.setZ(i, vz + n2 * (0.35 + 0.65 * heightFactor));
      if (heightFactor > 0.72) {
        const taper = 1 - (heightFactor - 0.72) * 0.55;
        pos.setX(i, pos.getX(i) * taper);
        pos.setZ(i, pos.getZ(i) * taper);
      }
    }
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y + h / 2, z);
    mesh.rotation.y = rotY;
    mesh.userData.skipLines = true;
    mesh.userData.keepUv = true;
    root.add(mesh);
    return mesh;
  };

  // =========================================================================
  // 1. Canyon sandy floor and forecourt plaza (expanding toward -Z to frame the front approach)
  // =========================================================================
  // No artificial circular base disc; rose-sandstone canyon sits directly at ground level (y = 0)

  // =========================================================================
  // 2. Rose-sandstone cliffs behind and flanking the Treasury (+Z rear and side wings, never obstructing the -Z front view)
  // =========================================================================
  addSculptedCrag(54, 58, 20, 0, 0.5, 13, 0, cliffMat, 11);
  // Natural upper cliff peak stratification
  addSculptedCrag(34, 14, 14, -4, 51, 16, 0.12, cliffDeepMat, 14);
  addSculptedCrag(26, 12, 12, 14, 49, 14, -0.18, cliffMat, 17);
  // Left recessed cliff wing (steps back gently for open light and sightlines)
  addSculptedCrag(18, 52, 22, -24, 0.5, 2, -0.28, cliffDeepMat, 22);
  addSculptedCrag(15, 42, 16, -32, 0.5, -11, -0.48, cliffMat, 25);
  // Right recessed cliff wing (connects into the winding Siq canyon mouth)
  addSculptedCrag(18, 52, 20, 24, 0.5, 3, 0.24, cliffDeepMat, 33);

  // =========================================================================
  // 3. S-shaped winding Siq canyon (curves to the front-right -Z for canyon entry depth without blocking the facade)
  // =========================================================================
  const siqOuterWall: Array<[number, number, number, number, number]> = [
    [33, -10, 14, 38, 0.45],
    [38, -22, 13, 34, 0.78],
    [34, -35, 14, 32, 0.25],
    [26, -46, 13, 28, -0.35],
  ];
  siqOuterWall.forEach(([x, z, w, h, ry], idx) => {
    addSculptedCrag(w, h, 14, x, 0.5, z, ry, idx % 2 === 0 ? cliffMat : cliffDeepMat, 40 + idx);
  });

  const siqInnerRidge: Array<[number, number, number, number, number]> = [
    [18, -30, 10, 15, 0.72],
    [14, -42, 10, 14, 0.2],
    [8, -52, 11, 12, -0.32],
  ];
  siqInnerRidge.forEach(([x, z, w, h, ry], idx) => {
    addSculptedCrag(w, h, 11, x, 0.5, z, ry, cliffDeepMat, 60 + idx);
  });

  // =========================================================================
  // 4. Al-Khazneh Treasury facade (true proportions: 39.5 m tall x 25.3 m wide, facing -Z)
  // =========================================================================
  const F = new THREE.Group();
  F.position.set(0, 0.9, 0);

  // 4.1 Ceremonial podium and 10 broad stone steps (facing -Z)
  box(F, facadeMainMat, 27.6, 2.2, 7.2, 0, 0, -1.0);
  box(F, facadeBandMat, 28.0, 0.32, 7.5, 0, 2.05, -1.1);
  for (let i = 0; i < 10; i++) {
    const stepW = 14.4 - i * 0.35;
    const stepZ = -6.8 + i * 0.28;
    box(F, facadeLightMat, stepW, 0.22, 0.55, 0, i * 0.22, stepZ);
  }
  // Low flanking parapet blocks beside the steps
  for (const sx of [-1, 1]) {
    box(F, facadeMainMat, 1.1, 1.6, 3.0, sx * 7.6, 0, -5.6);
    box(F, facadeLightMat, 1.3, 0.28, 3.2, sx * 7.6, 1.6, -5.6);
  }

  // 4.2 Lower recessed cliff wall, deep central portal, and flanking relief niches
  box(F, cliffDeepMat, 26.0, 16.8, 4.8, 0, 2.2, 1.6);
  // Recessed portico backing wall (slightly lighter than deepest cliff for depth layering)
  box(F, facadeMainMat, 24.4, 16.4, 1.6, 0, 2.2, -0.4);

  // Central temple doorway (stepped frame, dark inner chamber, and classical triangular lintel)
  box(F, facadeLightMat, 6.8, 10.6, 1.1, 0, 2.2, -1.5);
  box(F, facadeBandMat, 5.6, 9.8, 1.2, 0, 2.2, -1.65);
  box(F, darkChamberMat, 4.4, 8.8, 2.4, 0, 2.2, -1.35);
  // Horizontal lintel moldings and crisp small triangular pediment
  box(F, facadeLightMat, 7.6, 0.65, 1.4, 0, 12.8, -1.7);
  const doorPed = new THREE.Mesh(gableRoofGeo(7.8, 1.1, 2.2), facadeLightMat);
  doorPed.position.set(0, 13.45, -1.75);
  F.add(doorPed);
  const doorTympanum = new THREE.Mesh(gableRoofGeo(5.8, 0.45, 1.55), facadeBandMat);
  doorTympanum.position.set(0, 13.6, -2.18);
  F.add(doorTympanum);

  // Flanking lower recessed niches (Castor and Pollux equestrian relief bays)
  for (const sx of [-1, 1]) {
    const nx = sx * 8.6;
    // Framing pilasters and low relief pedestals
    box(F, facadeLightMat, 4.0, 7.6, 0.7, nx, 3.4, -1.25);
    box(F, darkChamberMat, 2.9, 6.2, 1.1, nx, 4.0, -1.15);
    // Abstract carved relief figures inside niches (plinth + torso + shallow arch head)
    box(F, facadeBandMat, 1.8, 0.9, 0.5, nx, 4.0, -1.35);
    cyl(F, facadeMainMat, 0.46, 0.58, 3.4, nx, 4.9, -1.35, 10);
    const figHead = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), facadeLightMat);
    figHead.position.set(nx, 8.75, -1.35);
    F.add(figHead);
    // Small triangular pediment over each niche
    const nichePed = new THREE.Mesh(gableRoofGeo(4.3, 0.75, 1.15), facadeLightMat);
    nichePed.position.set(nx, 11.0, -1.35);
    F.add(nichePed);
  }

  // 4.3 Six tall fluted lower Corinthian columns (plinth + shaft/capital + 5 raised flute ribs)
  const colXs = [-11.2, -7.0, -3.5, 3.5, 7.0, 11.2];
  for (const cx of colXs) {
    // Double-tier square Attic column plinths
    box(F, facadeMainMat, 2.05, 0.85, 2.05, cx, 2.2, -3.6);
    box(F, facadeLightMat, 1.75, 0.45, 1.75, cx, 3.05, -3.6);
    // Classical Corinthian column (base torus, slightly tapered shaft, layered capital, and abacus)
    column(F, facadeLightMat, 14.8, 0.78, cx, 3.5, -3.6);
    // Five raised front vertical flute ribs enhancing side-light and midday relief
    for (let flute = -2; flute <= 2; flute++) {
      const ang = flute * 0.34;
      const fx = cx + Math.sin(ang) * 0.73;
      const fz = -3.6 - Math.cos(ang) * 0.73;
      box(F, facadeBandMat, 0.08, 11.4, 0.08, fx, 4.7, fz);
    }
    // Corinthian acanthus-leaf capital ring
    cyl(F, facadeBandMat, 1.02, 0.82, 0.75, cx, 16.7, -3.6, 12);
    box(F, facadeLightMat, 2.1, 0.38, 2.1, cx, 18.0, -3.6);
  }

  // 4.4 Lower entablature, 15 frieze relief blocks, 25 dentils, and projecting cornice
  box(F, facadeLightMat, 26.8, 1.15, 4.4, 0, 18.35, -2.1);
  box(F, facadeMainMat, 26.4, 1.35, 4.2, 0, 19.5, -2.0);
  // 15 vertical triglyph/rosette frieze relief blocks
  for (let i = 0; i < 15; i++) {
    const fx = -11.9 + i * 1.7;
    box(F, facadeBandMat, 0.72, 0.95, 0.38, fx, 19.7, -4.18);
    box(F, facadeLightMat, 0.96, 0.22, 0.48, fx, 20.68, -4.22);
  }
  // 25 classical Hellenistic cornice dentils
  for (let i = 0; i < 25; i++) {
    const dx = -12.6 + i * 1.05;
    box(F, facadeLightMat, 0.44, 0.42, 0.48, dx, 20.92, -4.35);
  }
  // Projecting wide cornice
  box(F, facadeLightMat, 27.6, 0.72, 4.9, 0, 21.35, -2.2);
  box(F, facadeBandMat, 27.2, 0.28, 4.6, 0, 22.07, -2.1);

  // 4.5 Central lower classical grand triangular pediment (recessed tympanum, raking moldings, and finial)
  const mainPedOuter = new THREE.Mesh(gableRoofGeo(15.2, 1.8, 3.85), facadeLightMat);
  mainPedOuter.position.set(0, 22.1, -3.65);
  F.add(mainPedOuter);
  const mainPedInner = new THREE.Mesh(gableRoofGeo(12.2, 0.6, 2.85), facadeBandMat);
  mainPedInner.position.set(0, 22.35, -4.35);
  F.add(mainPedInner);
  // Central solar disc carving in the pediment
  const sunDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 0.35, 16), facadeLightMat);
  sunDisc.rotation.x = Math.PI / 2;
  sunDisc.position.set(0, 23.6, -4.62);
  F.add(sunDisc);

  // 4.6 Upper Attic plinth pedestal
  box(F, facadeMainMat, 26.2, 2.45, 5.2, 0, 22.35, -0.4);
  box(F, facadeLightMat, 26.8, 0.45, 5.5, 0, 24.75, -0.5);

  // 4.7 Upper central Tholos rotunda + concave ogee conical roof + royal Urn
  const tholosZ = -2.2;
  // Rotunda core stone drum
  cyl(F, cliffDeepMat, 3.05, 3.15, 9.8, 0, 25.2, tholosZ, 20);
  // Three front shallow-relief goddess figures (Tyche-Isis) on the rotunda
  for (const ang of [-0.62, 0, 0.62]) {
    const sx = Math.sin(ang) * 3.12;
    const sz = tholosZ - Math.cos(ang) * 3.12;
    box(F, darkChamberMat, 1.15, 4.4, 0.45, sx, 27.0, sz);
    cyl(F, facadeLightMat, 0.28, 0.36, 3.2, sx, 27.3, sz - 0.12, 8);
  }
  // Six freestanding slender Corinthian columns around the front + two engaged rear columns
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const px = Math.cos(a) * 4.05;
    const pz = tholosZ - Math.sin(a) * 3.85;
    column(F, facadeLightMat, 9.6, 0.42, px, 25.2, pz);
  }
  // Rotunda circular entablature and dentil cornice
  cyl(F, facadeMainMat, 4.45, 4.35, 0.95, 0, 34.8, tholosZ, 24);
  cyl(F, facadeLightMat, 4.78, 4.55, 0.58, 0, 35.75, tholosZ, 24);
  // Iconic Nabataean concave ogee conical roof
  const tholosRoof = new THREE.Mesh(makeTholosRoofGeo(4.65, 5.2, 24), facadeLightMat);
  tholosRoof.position.set(0, 36.3, tholosZ);
  F.add(tholosRoof);
  // Rooftop royal Urn (four-part carving: base, slender neck, urn body, and lotus bud finial)
  cyl(F, facadeBandMat, 0.62, 0.92, 1.0, 0, 41.2, tholosZ, 12);
  cyl(F, facadeLightMat, 0.42, 0.58, 0.65, 0, 42.2, tholosZ, 12);
  const urnBody = new THREE.Mesh(new THREE.SphereGeometry(1.12, 14, 12), facadeLightMat);
  urnBody.scale.set(0.88, 1.28, 0.88);
  urnBody.position.set(0, 43.8, tholosZ);
  F.add(urnBody);
  cyl(F, facadeLightMat, 0.18, 0.42, 0.9, 0, 45.0, tholosZ, 10);

  // 4.8 Symmetrical upper broken-pediment wings (recessed shrines + half-pediments)
  for (const sx of [-1, 1]) {
    const wx = sx * 9.5;
    // Wing recessed backing wall
    box(F, facadeMainMat, 7.2, 9.8, 4.4, wx, 25.2, -0.5);
    // Wing recessed shadow niche + Nike relief + small triangular shrine pediment
    box(F, facadeLightMat, 3.2, 6.2, 0.6, wx, 26.2, -2.65);
    box(F, darkChamberMat, 2.3, 5.0, 0.9, wx, 26.7, -2.55);
    cyl(F, facadeLightMat, 0.34, 0.42, 3.1, wx, 27.1, -2.72, 8);
    const wingAedicula = new THREE.Mesh(gableRoofGeo(3.5, 0.65, 1.15), facadeLightMat);
    wingAedicula.position.set(wx, 32.4, -2.72);
    F.add(wingAedicula);

    // Three columns per wing (outer pair + inner return column)
    column(F, facadeLightMat, 9.6, 0.46, wx + sx * 2.55, 25.2, -3.15);
    column(F, facadeLightMat, 9.6, 0.46, wx - sx * 2.35, 25.2, -3.15);
    column(F, facadeBandMat, 9.6, 0.42, wx + sx * 0.1, 25.2, -3.45);

    // Wing entablature and cornice
    box(F, facadeMainMat, 7.6, 1.0, 4.2, wx, 34.8, -1.6);
    box(F, facadeLightMat, 8.1, 0.58, 4.6, wx, 35.8, -1.7);

    // True triangular half-pediment (broken pediment: outer high, sloping down toward the central Tholos)
    const brokenPed = new THREE.Mesh(makeBrokenPedimentGeo(7.8, 3.4, 3.6, sx), facadeLightMat);
    brokenPed.position.set(wx, 36.35, -1.85);
    F.add(brokenPed);
    // Outer corner acroterion ornament on the broken pediment
    cyl(F, facadeLightMat, 0.32, 0.48, 1.1, wx + sx * 3.5, 39.7, -2.8, 10);
  }

  // Preserve Treasury facade CanvasTexture UVs from global finishSurfaces re-projection
  F.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.userData.keepUv = true;
    }
  });
  root.add(F);

  // =========================================================================
  // 5. "Petra by Night": organically scattered paper-bag candle lanterns + warm amber cliff uplighting
  // =========================================================================
  const lanternCoords: Array<[number, number, number]> = [];
  let seed = 707;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  // 36 paper-bag candle lanterns scattered naturally across the -Z forecourt
  for (let i = 0; i < 36; i++) {
    const angle = (rand() - 0.5) * Math.PI * 0.92;
    const radius = 8.2 + rand() * 17.5;
    const lx = Math.sin(angle) * radius + (rand() - 0.5) * 2.2;
    const lz = -7.2 - Math.cos(angle) * radius * 0.72 + (rand() - 0.5) * 2.0;
    const sc = 0.72 + rand() * 0.58;
    lanternCoords.push([lx, lz, sc]);
  }
  // 14 guiding candle lanterns lining the winding Siq canyon path (-Z right)
  const siqPath: Array<[number, number]> = [
    [16, -17], [19, -20], [22, -23], [24, -27], [23, -31], [21, -35], [19, -39],
    [17, -42], [20, -26], [25, -29], [22, -33], [18, -37], [15, -45], [13, -48],
  ];
  for (const [px, pz] of siqPath) {
    lanternCoords.push([px + (rand() - 0.5) * 1.8, pz + (rand() - 0.5) * 1.8, 0.75 + rand() * 0.45]);
  }

  const bagMat = new THREE.MeshStandardMaterial({
    color: 0xffd7a1,
    emissive: 0xff8c2b,
    emissiveIntensity: 0.0,
    roughness: 0.7,
    transparent: true,
    opacity: 0.92,
  });
  const bagGeo = new THREE.BoxGeometry(0.42, 0.58, 0.34);
  const bagInst = new THREE.InstancedMesh(bagGeo, bagMat, lanternCoords.length);
  bagInst.visible = false;

  const haloMat = new THREE.MeshBasicMaterial({
    color: 0xff9e44,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const haloGeo = new THREE.SphereGeometry(1.15, 10, 8);
  const haloInst = new THREE.InstancedMesh(haloGeo, haloMat, lanternCoords.length);
  haloInst.visible = false;

  const dummy = new THREE.Object3D();
  lanternCoords.forEach(([lx, lz, sc], idx) => {
    dummy.position.set(lx, 0.92 + 0.28 * sc, lz);
    dummy.rotation.set(0, rand() * Math.PI * 2, 0);
    dummy.scale.set(sc, sc, sc);
    dummy.updateMatrix();
    bagInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(lx, 1.15 + 0.32 * sc, lz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(sc * 1.25, sc * 0.85, sc * 1.25);
    dummy.updateMatrix();
    haloInst.setMatrixAt(idx, dummy.matrix);
  });
  bagInst.instanceMatrix.needsUpdate = true;
  haloInst.instanceMatrix.needsUpdate = true;
  root.add(bagInst, haloInst);

  // Warm nighttime candle-amber uplighting positioned in the -Z forecourt to illuminate the facade, columns, and Tholos
  const facadeWarmLight = new THREE.PointLight(0xff9b42, 0, 125, 1.3);
  facadeWarmLight.position.set(0, 14, -14);
  const upperWarmLight = new THREE.PointLight(0xffb566, 0, 100, 1.4);
  upperWarmLight.position.set(0, 33, -18);
  const siqWarmLight = new THREE.PointLight(0xff8e3c, 0, 80, 1.45);
  siqWarmLight.position.set(20, 9, -28);
  root.add(facadeWarmLight, upperWarmLight, siqWarmLight);

  root.userData.setNightMode = (isNight: boolean) => {
    bagInst.visible = isNight;
    haloInst.visible = isNight;
    bagMat.emissiveIntensity = isNight ? 2.2 : 0.0;
    facadeWarmLight.intensity = isNight ? 462 : 0.0;
    upperWarmLight.intensity = isNight ? 286 : 0.0;
    siqWarmLight.intensity = isNight ? 209 : 0.0;

    facadeLightMat.emissive.setHex(isNight ? 0x7c381a : 0x000000);
    facadeLightMat.emissiveIntensity = isNight ? 0.48 : 0.0;
    facadeMainMat.emissive.setHex(isNight ? 0x622a13 : 0x000000);
    facadeMainMat.emissiveIntensity = isNight ? 0.38 : 0.0;
    facadeBandMat.emissive.setHex(isNight ? 0x4b1e0e : 0x000000);
    facadeBandMat.emissiveIntensity = isNight ? 0.30 : 0.0;
    cliffMat.emissive.setHex(isNight ? 0x451e10 : 0x000000);
    cliffMat.emissiveIntensity = isNight ? 0.28 : 0.0;
    cliffDeepMat.emissive.setHex(isNight ? 0x33150b : 0x000000);
    cliffDeepMat.emissiveIntensity = isNight ? 0.24 : 0.0;
  };

  return root;
}
