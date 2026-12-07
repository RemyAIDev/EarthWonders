import * as THREE from "three";
import { type SurfaceKit } from "../surfaces";
import { box, cyl, stone } from "./_shared";

/**
 * Helper: builds an open steel truss tower section (4 corner columns + horizontal ring beams + X-bracing)
 */
function addLatticeTower(
  parent: THREE.Object3D,
  mat: THREE.Material,
  w: number,
  d: number,
  height: number,
  tiers: number,
  x: number,
  y: number,
  z: number,
  strutR = 0.24,
) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  const hw = w / 2;
  const hd = d / 2;
  const tierH = height / tiers;

  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      cyl(g, mat, strutR * 1.35, strutR * 1.45, height, sx * hw, 0, sz * hd, 6);
    }
  }

  for (let t = 0; t < tiers; t++) {
    const ty = t * tierH;
    box(g, mat, w, strutR * 1.5, strutR * 1.5, 0, ty + tierH - strutR, -hd);
    box(g, mat, w, strutR * 1.5, strutR * 1.5, 0, ty + tierH - strutR, hd);
    box(g, mat, strutR * 1.5, strutR * 1.5, d, -hw, ty + tierH - strutR, 0);
    box(g, mat, strutR * 1.5, strutR * 1.5, d, hw, ty + tierH - strutR, 0);

    const diagW = Math.hypot(w, tierH);
    const angW = Math.atan2(tierH, w);
    for (const sz of [-1, 1]) {
      const b1 = new THREE.Mesh(new THREE.BoxGeometry(diagW, strutR * 1.1, strutR * 1.1), mat);
      b1.position.set(0, ty + tierH * 0.5, sz * hd);
      b1.rotation.z = t % 2 === 0 ? angW : -angW;
      g.add(b1);
    }
    const diagD = Math.hypot(d, tierH);
    const angD = Math.atan2(tierH, d);
    for (const sx of [-1, 1]) {
      const b2 = new THREE.Mesh(new THREE.BoxGeometry(strutR * 1.1, strutR * 1.1, diagD), mat);
      b2.position.set(sx * hw, ty + tierH * 0.5, 0);
      b2.rotation.x = t % 2 === 0 ? angD : -angD;
      g.add(b2);
    }
  }

  parent.add(g);
  return g;
}

/**
 * Kennedy Space Center Launch Complex 39A (LC-39A)
 * - Compact true-scale elevated octagonal launch pad and deep central flame trench
 * - Off-white open steel truss Fixed Service Structure (FSS), light-gray elevator core, white Crew Access Arm, and White Room
 * - Crisp white triple-core Falcon Heavy (three parallel white cores, black folded landing legs, grid fins, and fairing) unobstructed beside the Transporter/Erector
 * - Four ~100 m off-white lattice lightning towers, spherical LOX/LH2 cryogenic tanks, and 300,000-gallon sound suppression water tower
 */
export function createLaunchComplex39A(_kit: SurfaceKit): THREE.Group {
  const root = new THREE.Group();
  root.name = "lc39a";

  const concreteMat = stone(0xb8bec7, 0.86, 0.04);
  const concreteDark = stone(0x525b68, 0.90, 0.05);
  // Off-white Fixed Service Structure (FSS) core and steel truss (avoids dark cage look)
  const fssCoreMat = new THREE.MeshStandardMaterial({
    color: 0xbac3ce,
    roughness: 0.52,
    metalness: 0.22,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.12,
  });
  const trussSteelMat = new THREE.MeshStandardMaterial({
    color: 0xdce3ec,
    roughness: 0.42,
    metalness: 0.36,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.14,
  });
  // Bright white Falcon Heavy body (clean daytime contrast with distinct triple-core silhouette)
  const rocketWhite = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.26,
    metalness: 0.06,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.28,
  });
  const rocketBlack = new THREE.MeshStandardMaterial({
    color: 0x1e242c,
    roughness: 0.52,
    metalness: 0.38,
  });
  const tankWhite = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    roughness: 0.36,
    metalness: 0.18,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.14,
  });
  const pipeMat = stone(0xd1d8e0, 0.45, 0.45);

  // 1. Compact true-scale elevated octagonal concrete launch pad (top r=26 m, base r=34 m, h=10 m) and deep central flame trench
  const padY = 10.0;
  cyl(root, concreteMat, 26, 34, padY, 0, 0, 0, 8);
  // Deep central flame trench and refractory flame deflector wedge
  box(root, concreteDark, 14, 7.2, 54, 0, 3.2, 0);
  box(root, stone(0x3a4350, 0.9, 0.1), 12, 4.0, 14, 0, 3.2, 0);
  // Concrete retaining walls flanking the launch pad
  box(root, concreteMat, 3.2, 2.0, 36, -9.2, padY, 0);
  box(root, concreteMat, 3.2, 2.0, 36, 9.2, padY, 0);

  // Crawler-transporter ramp (transitions cleanly to ground)
  const ramp = new THREE.Mesh(new THREE.BoxGeometry(28, 3.2, 16), concreteMat);
  ramp.position.set(-40, 4.2, 0);
  ramp.rotation.z = 0.24;
  root.add(ramp);

  // 2. Off-white Fixed Service Structure (FSS, ~84 m tall, west of rocket at x = -21, z = -10 so the front triple-core view stays clear)
  const fssX = -21;
  const fssZ = -10;
  box(root, fssCoreMat, 9.2, 82, 9.2, fssX, padY, fssZ);
  addLatticeTower(root, trussSteelMat, 13.5, 13.5, 82, 10, fssX, padY, fssZ, 0.30);
  for (let lv = 0; lv < 10; lv++) {
    box(root, concreteMat, 14.4, 0.55, 14.4, fssX, padY + 6 + lv * 7.8, fssZ);
  }
  // Rooftop lightning mast and crane boom
  cyl(root, trussSteelMat, 0.16, 0.58, 20, fssX, padY + 82, fssZ, 8);
  box(root, trussSteelMat, 11, 1.1, 1.1, fssX + 5.5, padY + 80, fssZ);

  // White Crew Access Arm and White Room at the tip
  const armMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.30,
    metalness: 0.18,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.20,
  });
  const arm = new THREE.Mesh(new THREE.BoxGeometry(22, 2.8, 3.2), armMat);
  arm.position.set(-10.5, padY + 56, -5.0);
  arm.rotation.y = -Math.atan2(10, 21);
  root.add(arm);
  box(root, armMat, 4.0, 3.8, 4.0, -1.0, padY + 54.6, -1.0);

  // 3. Off-white open-truss Transporter/Erector (TE / Strongback, behind rocket at z = -8.8) + 72 m white triple-core Falcon Heavy
  addLatticeTower(root, trussSteelMat, 4.6, 4.2, 65, 9, 0, padY, -8.8, 0.20);
  box(root, trussSteelMat, 9.0, 1.3, 5.2, 0, padY + 56, -4.8);

  // Three parallel white cores (5.1 m spacing, 4.2 m diameter each for a clear front silhouette)
  const coreXs = [-5.1, 0, 5.1];
  for (const cx of coreXs) {
    // Merlin engine nozzle clusters
    for (const [ex, ez] of [[0, 0], [-1.1, 0], [1.1, 0], [0, -1.1], [0, 1.1]]) {
      cyl(root, rocketBlack, 0.34, 0.54, 1.8, cx + ex, padY - 0.2, ez, 8);
    }
    // Black base section and 4 folded carbon-fiber landing legs
    cyl(root, rocketBlack, 2.15, 2.28, 7.2, cx, padY + 1.4, 0, 16);
    for (let lg = 0; lg < 4; lg++) {
      const a = (lg / 4) * Math.PI * 2 + Math.PI / 4;
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.45, 7.8, 1.35), rocketBlack);
      leg.position.set(cx + Math.cos(a) * 2.22, padY + 5.2, Math.sin(a) * 2.22);
      leg.rotation.y = -a;
      root.add(leg);
    }
    // White first-stage propellant tank (40.5 m tall)
    cyl(root, rocketWhite, 2.12, 2.12, 40.5, cx, padY + 8.6, 0, 20);
    // Top 4 titanium grid fins
    for (let gf = 0; gf < 4; gf++) {
      const a = (gf / 4) * Math.PI * 2;
      const fin = new THREE.Mesh(new THREE.BoxGeometry(1.35, 1.65, 0.28), rocketBlack);
      fin.position.set(cx + Math.cos(a) * 2.55, padY + 47.5, Math.sin(a) * 2.55);
      fin.rotation.y = -a + Math.PI / 2;
      root.add(fin);
    }
    if (cx !== 0) {
      // Side booster aerodynamic white nose cones and core struts
      const nose = new THREE.Mesh(new THREE.ConeGeometry(2.16, 7.2, 18), rocketWhite);
      nose.position.set(cx, padY + 52.7, 0);
      root.add(nose);
      box(root, rocketBlack, 2.6, 0.65, 0.65, cx * 0.5, padY + 45, 0);
      box(root, rocketBlack, 2.6, 0.65, 0.65, cx * 0.5, padY + 13, 0);
    }
  }
  // Center core black interstage + second stage + white payload fairing (total height to padY + 75 m)
  cyl(root, rocketBlack, 2.16, 2.16, 4.6, 0, padY + 49.1, 0, 20);
  cyl(root, rocketWhite, 2.16, 2.16, 12.6, 0, padY + 53.7, 0, 20);
  cyl(root, rocketWhite, 2.75, 2.18, 3.4, 0, padY + 66.3, 0, 20);
  const capsule = new THREE.Mesh(new THREE.ConeGeometry(2.75, 8.2, 20), rocketWhite);
  capsule.position.set(0, padY + 73.8, 0);
  root.add(capsule);

  // 4. Four ~100 m off-white lattice lightning towers + rooftop red aviation beacons
  const lightningCoords: Array<[number, number]> = [
    [-42, -42], [42, -42], [-42, 42], [42, 42],
  ];
  const beaconMats: THREE.MeshStandardMaterial[] = [];
  for (const [lx, lz] of lightningCoords) {
    addLatticeTower(root, trussSteelMat, 4.4, 4.4, 88, 10, lx, 0, lz, 0.16);
    cyl(root, trussSteelMat, 0.14, 0.42, 22, lx, 88, lz, 6);
    const bm = new THREE.MeshStandardMaterial({
      color: 0xff3b30,
      emissive: 0xff2d20,
      emissiveIntensity: 0.4,
      roughness: 0.2,
    });
    beaconMats.push(bm);
    const b = new THREE.Mesh(new THREE.SphereGeometry(1.2, 8, 6), bm);
    b.position.set(lx, 110.5, lz);
    root.add(b);
  }

  // 5. Spherical LOX/LH2 cryogenic propellant tanks + transfer pipelines + iconic white water tower
  const tanks: Array<[number, number, number]> = [
    [48, -24, 8.2],
    [48, 24, 8.2],
  ];
  for (const [tx, tz, r] of tanks) {
    const sp = new THREE.Mesh(new THREE.SphereGeometry(r, 22, 16), tankWhite);
    sp.position.set(tx, r + 3.2, tz);
    root.add(sp);
    for (let leg = 0; leg < 6; leg++) {
      const a = (leg / 6) * Math.PI * 2;
      cyl(root, trussSteelMat, 0.32, 0.38, r + 3.2, tx + Math.cos(a) * (r * 0.78), 0, tz + Math.sin(a) * (r * 0.78), 6);
    }
  }
  box(root, pipeMat, 22, 1.2, 1.8, 34, 2.0, -20);
  box(root, pipeMat, 22, 1.2, 1.8, 34, 2.0, 20);

  // Iconic 300,000-gallon white sound suppression water tower (east side of pad)
  cyl(root, tankWhite, 1.8, 2.3, 52, 28, padY, -24, 12);
  const waterBulb = new THREE.Mesh(new THREE.SphereGeometry(7.0, 18, 14), tankWhite);
  waterBulb.scale.set(1.0, 0.85, 1.0);
  waterBulb.position.set(28, padY + 56, -24);
  root.add(waterBulb);

  // 6. Nighttime crossed high-intensity white searchlights (illuminating the white Falcon Heavy cores with zero self-emission)
  const rocketTarget = new THREE.Object3D();
  rocketTarget.position.set(0, padY + 40, 0);
  root.add(rocketTarget);

  const searchSpotL = new THREE.SpotLight(0xf8fafc, 0, 220, 0.42, 0.45, 1.25);
  searchSpotL.position.set(-34, padY + 8, 34);
  searchSpotL.target = rocketTarget;

  const searchSpotR = new THREE.SpotLight(0xeef6ff, 0, 220, 0.42, 0.45, 1.25);
  searchSpotR.position.set(34, padY + 8, 34);
  searchSpotR.target = rocketTarget;

  // Low-level warm-white FSS work lights and top white/red dual beacons
  const workLight = new THREE.PointLight(0xffe4b5, 0, 75, 1.7);
  workLight.position.set(-18, padY + 18, 8);
  root.add(searchSpotL, searchSpotR, workLight);

  const fssWhiteBeaconMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: new THREE.Color(0xf8fafc),
    emissiveIntensity: 0.3,
    roughness: 0.2,
  });
  for (const [fx, fy, fz, isRed] of [
    [-20, padY + 82, 0, true],
    [-20, padY + 62, 6, false],
    [-20, padY + 38, 6, false],
  ] as Array<[number, number, number, boolean]>) {
    const fb = new THREE.Mesh(new THREE.SphereGeometry(0.95, 8, 6), isRed ? beaconMats[0] : fssWhiteBeaconMat);
    fb.position.set(fx, fy, fz);
    fb.userData.skipLines = true;
    root.add(fb);
  }

  // Subtle visual light cones for crossed searchlights
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xeef6ff,
    transparent: true,
    opacity: 0.14,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  const beamsGroup = new THREE.Group();
  beamsGroup.visible = false;
  for (const sx of [-34, 34]) {
    const start = new THREE.Vector3(sx, padY + 8, 34);
    const end = new THREE.Vector3(0, padY + 46, 0);
    const dir = new THREE.Vector3().subVectors(end, start);
    const len = dir.length();
    const bGeo = new THREE.ConeGeometry(8.5, len, 12, 1, true);
    const bMesh = new THREE.Mesh(bGeo, beamMat);
    bMesh.position.copy(start).addScaledVector(dir, 0.5);
    bMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir.clone().normalize());
    bMesh.userData.skipLines = true;
    beamsGroup.add(bMesh);
  }
  root.add(beamsGroup);

  root.userData.setNightMode = (isNight: boolean) => {
    searchSpotL.intensity = isNight ? 2400 : 0.0;
    searchSpotR.intensity = isNight ? 2400 : 0.0;
    workLight.intensity = isNight ? 320 : 0.0;
    beamsGroup.visible = isNight;
    fssCoreMat.emissiveIntensity = isNight ? 0.0 : 0.12;
    trussSteelMat.emissiveIntensity = isNight ? 0.0 : 0.14;
    tankWhite.emissiveIntensity = isNight ? 0.0 : 0.14;
    armMat.emissive.setHex(isNight ? 0x38bdf8 : 0xffffff);
    armMat.emissiveIntensity = isNight ? 0.95 : 0.20;
    // Rocket body stays physically white, lit by crossed white searchlights with zero night self-emission
    rocketWhite.emissive.setHex(isNight ? 0x000000 : 0xffffff);
    rocketWhite.emissiveIntensity = isNight ? 0.0 : 0.28;
    fssWhiteBeaconMat.emissiveIntensity = isNight ? 2.6 : 0.3;
    for (const bm of beaconMats) {
      bm.emissiveIntensity = isNight ? 3.2 : 0.4;
    }
  };

  return root;
}
