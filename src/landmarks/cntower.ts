import * as THREE from "three";
import { type SurfaceKit } from "../surfaces";
import { box, cyl, stone } from "./_shared";

/**
 * Procedurally generate panoramic glazing textures for CN Tower's 346 m Main Pod and 447 m SkyPod
 */
function makePodWindowTexture(isNight: boolean): THREE.CanvasTexture {
  const w = 512;
  const h = 128;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;

  g.fillStyle = isNight ? "#0d1624" : "#4b789f";
  g.fillRect(0, 0, w, h);

  const cols = 32;
  const cw = w / cols;
  for (let i = 0; i < cols; i++) {
    const x = i * cw;
    if (isNight) {
      const lit = (i * 7 + 3) % 5 !== 0;
      g.fillStyle = lit ? (i % 3 === 0 ? "#ffe599" : "#ffd27a") : "#132033";
    } else {
      const grad = g.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, "#b8d9f4");
      grad.addColorStop(0.55, "#5486b0");
      grad.addColorStop(1, "#325878");
      g.fillStyle = grad;
    }
    g.fillRect(x + 2, 8, cw - 4, h - 16);
    g.fillStyle = isNight ? "#1c2b40" : "#dce6f0";
    g.fillRect(x, 0, 2, h);
  }
  g.fillStyle = isNight ? "#162233" : "#e5ebf2";
  g.fillRect(0, 0, w, 8);
  g.fillRect(0, h - 8, w, 8);
  g.fillRect(0, h * 0.5 - 3, w, 6);

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(2, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Build a single wing's smooth continuously tapered slip-formed concrete buttress (lofted BufferGeometry, 32 smooth rings, zero stepped jaggies)
 * Cross-section is a chamfered projecting wing wall tapering smoothly from y = 0 to 342 m
 */
function buildSmoothButtressGeometry(
  yStart: number,
  yEnd: number,
  outreachFn: (t: number) => number,
  halfThickFn: (t: number) => number,
  vSegs = 32,
): THREE.BufferGeometry {
  // 6-vertex closed cross-section loop: inner-root-left -> outer-shoulder-left -> outer-nose-left -> outer-nose-right -> outer-shoulder-right -> inner-root-right
  const rings: THREE.Vector3[][] = [];
  for (let i = 0; i <= vSegs; i++) {
    const t = i / vSegs;
    const y = yStart + t * (yEnd - yStart);
    const out = outreachFn(t);
    const ht = halfThickFn(t);
    const noseHt = ht * 0.62;
    const shoulderZ = out - ht * 0.55;
    rings.push([
      new THREE.Vector3(-ht, y, 0),
      new THREE.Vector3(-ht, y, shoulderZ),
      new THREE.Vector3(-noseHt, y, out),
      new THREE.Vector3(noseHt, y, out),
      new THREE.Vector3(ht, y, shoulderZ),
      new THREE.Vector3(ht, y, 0),
    ]);
  }

  const pos: number[] = [];
  const idx: number[] = [];
  const ringPts = 6;

  for (let i = 0; i <= vSegs; i++) {
    for (let j = 0; j < ringPts; j++) {
      const p = rings[i][j];
      pos.push(p.x, p.y, p.z);
    }
  }

  for (let i = 0; i < vSegs; i++) {
    for (let j = 0; j < ringPts; j++) {
      const jNext = (j + 1) % ringPts;
      const a = i * ringPts + j;
      const b = i * ringPts + jNext;
      const c = (i + 1) * ringPts + j;
      const d = (i + 1) * ringPts + jNext;
      // Fix winding for strict outward-facing normals (preventing inward backface culling)
      idx.push(a, b, c, b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

/**
 * CN Tower (Toronto, Canada)
 * 1:1 true-scale smooth slip-formed concrete reconstruction (553.3 m total height):
 * - Continuously lofted Y-shaped three-wing tapered concrete shaft (0-342 m) with zero stepped discontinuities
 * - Three exterior glass-fronted elevator shafts with cabs + vertical LED light strips hugging the smooth outer buttress ridges
 * - Smooth curved 7-level 346 m Main Pod (360 rotating restaurant + white radome underbowl)
 * - 447 m SkyPod + 102 m streamlined silver-white broadcast antenna mast with red aviation beacons
 */
export function createCnTower(_kit: SurfaceKit): THREE.Group {
  const root = new THREE.Group();
  root.name = "cntower";

  const concreteMat = stone(0xcfd4da, 0.72, 0.06);
  const concreteDark = stone(0x9aa3ae, 0.78, 0.08);
  const podWhiteMat = new THREE.MeshStandardMaterial({
    color: 0xf4f7fa,
    roughness: 0.36,
    metalness: 0.12,
  });
  const podWinDayTex = makePodWindowTexture(false);
  const podWinNightTex = makePodWindowTexture(true);
  const glassMat = new THREE.MeshStandardMaterial({
    map: podWinDayTex,
    color: 0xdbeeff,
    roughness: 0.18,
    metalness: 0.35,
    emissive: 0x000000,
    emissiveIntensity: 0.0,
  });
  const shaftGlassMat = new THREE.MeshStandardMaterial({
    color: 0x7cb6de,
    roughness: 0.16,
    metalness: 0.32,
    transparent: true,
    opacity: 0.76,
    emissive: 0x1e40af,
    emissiveIntensity: 0.0,
  });
  const cabMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    emissive: 0xffe49e,
    emissiveIntensity: 0.0,
    roughness: 0.35,
    metalness: 0.3,
  });
  const antennaMat = new THREE.MeshStandardMaterial({
    color: 0xf3f6fa,
    roughness: 0.30,
    metalness: 0.45,
  });
  const antennaAccentMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.36,
    metalness: 0.50,
  });

  // 1. Ground-level circular glass entrance pavilion (sits directly at y = 0 without an oversized gray disc base)
  cyl(root, concreteDark, 24, 27, 6.2, 0, 0, 0, 24);
  const baseGlass = cyl(root, glassMat, 25.2, 26.2, 4.8, 0, 0.6, 0, 28);
  baseGlass.userData.keepUv = true;
  cyl(root, podWhiteMat, 26.5, 25.8, 1.1, 0, 6.2, 0, 28);

  // 2. Smooth tapered hexagonal central concrete core (0 -> 446 m)
  cyl(root, concreteMat, 6.0, 11.8, 446, 0, 0, 0, 12);

  // 3. Signature Y-shaped three-wing smooth slip-formed concrete buttresses (0 -> 342 m) + exterior glass elevator shafts + ridge LED strips
  const ledMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.0,
    roughness: 0.25,
    metalness: 0.2,
  });
  const ledWarmMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    emissive: 0xc084fc,
    emissiveIntensity: 0.0,
    roughness: 0.25,
    metalness: 0.2,
  });

  // Smooth hyperbolic taper: 26.5 m base reach tapering continuously to 8.4 m at 342 m
  const wingOutreach = (t: number) => 8.4 + 18.1 * Math.pow(1 - t, 1.55);
  const wingHalfThick = (t: number) => 3.2 - t * 1.35;
  const smoothWingGeo = buildSmoothButtressGeometry(0, 342, wingOutreach, wingHalfThick, 36);

  // Build upper and lower seamless LED strip geometries hugging the smooth outer ridge curve
  const makeSpineLedTube = (tStart: number, tEnd: number, radius: number) => {
    const pts: THREE.Vector3[] = [];
    const steps = 16;
    for (let s = 0; s <= steps; s++) {
      const t = tStart + (s / steps) * (tEnd - tStart);
      const y = t * 342;
      const z = wingOutreach(t) + 0.25;
      pts.push(new THREE.Vector3(0, y, z));
    }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, radius, 6, false);
  };
  const ledLowerGeo = makeSpineLedTube(0.03, 0.52, 0.42);
  const ledUpperGeo = makeSpineLedTube(0.52, 0.985, 0.38);

  const cabHeights = [115, 225, 290];
  for (let i = 0; i < 3; i++) {
    const ang = (i / 3) * Math.PI * 2 + Math.PI / 6;
    const armGroup = new THREE.Group();
    armGroup.rotation.y = ang;

    // Single continuous smooth concrete wing wall (zero stepped jaggies)
    const wingMesh = new THREE.Mesh(smoothWingGeo, concreteMat);
    wingMesh.userData.skipLines = true;
    armGroup.add(wingMesh);

    // Vertical LED light strips hugging the three outer wing ridges
    const ledLower = new THREE.Mesh(ledLowerGeo, ledMat);
    ledLower.userData.skipLines = true;
    const ledUpper = new THREE.Mesh(ledUpperGeo, ledWarmMat);
    ledUpper.userData.skipLines = true;
    armGroup.add(ledLower, ledUpper);

    // Exterior glass-fronted elevator shafts nested between the three wings
    const shaftGroup = new THREE.Group();
    shaftGroup.rotation.y = Math.PI / 3;
    const shaftFrame = box(shaftGroup, concreteDark, 3.4, 336, 2.4, 0, 4, 8.2);
    shaftFrame.userData.skipLines = true;
    const shaftGlass = box(shaftGroup, shaftGlassMat, 2.4, 334, 1.3, 0, 5, 9.4);
    shaftGlass.userData.skipLines = true;
    box(shaftGroup, cabMat, 2.0, 5.2, 1.6, 0, cabHeights[i], 9.5);
    armGroup.add(shaftGroup);

    root.add(armGroup);
  }

  // 4. 346 m smooth curved Main Pod (white curved radome underbowl + panoramic glazing + white crown)
  const podY = 336;
  // Smooth curved white radome underbowl (continuous LatheGeometry matching the real saucer silhouette)
  const underBowlPts = [
    new THREE.Vector2(8.8, 0),
    new THREE.Vector2(10.8, 2.5),
    new THREE.Vector2(14.5, 6.2),
    new THREE.Vector2(19.2, 10.0),
    new THREE.Vector2(23.4, 13.0),
    new THREE.Vector2(24.6, 15.2),
  ];
  const underBowlGeo = new THREE.LatheGeometry(underBowlPts, 40);
  const underBowlMesh = new THREE.Mesh(underBowlGeo, podWhiteMat);
  underBowlMesh.position.y = podY;
  underBowlMesh.userData.skipLines = true;
  root.add(underBowlMesh);

  // Lower observation level and 360 rotating restaurant glass ring
  const mainGlass1 = cyl(root, glassMat, 25.0, 24.4, 8.8, 0, podY + 15.0, 0, 40);
  mainGlass1.userData.keepUv = true;
  // Smooth white mid-belt (outdoor EdgeWalk ring)
  cyl(root, podWhiteMat, 25.6, 25.4, 3.4, 0, podY + 23.8, 0, 40);
  // Upper glass observation band
  const mainGlass2 = cyl(root, glassMat, 23.2, 24.8, 5.8, 0, podY + 27.2, 0, 40);
  mainGlass2.userData.keepUv = true;
  // Smooth curved white saucer dome cap
  const topCapPts = [
    new THREE.Vector2(23.4, 0),
    new THREE.Vector2(22.4, 2.2),
    new THREE.Vector2(18.0, 5.4),
    new THREE.Vector2(11.6, 8.2),
    new THREE.Vector2(8.2, 9.2),
  ];
  const topCapGeo = new THREE.LatheGeometry(topCapPts, 40);
  const topCapMesh = new THREE.Mesh(topCapGeo, podWhiteMat);
  topCapMesh.position.y = podY + 33.0;
  topCapMesh.userData.skipLines = true;
  root.add(topCapMesh);

  // 5. 447 m SkyPod (smooth rounded profile)
  cyl(root, podWhiteMat, 9.4, 6.4, 4.8, 0, 441.2, 0, 28);
  const skyGlass = cyl(root, glassMat, 9.5, 9.5, 5.0, 0, 446.0, 0, 28);
  skyGlass.userData.keepUv = true;
  cyl(root, podWhiteMat, 4.6, 9.5, 4.8, 0, 451.0, 0, 28);

  // 6. 102 m streamlined silver-white broadcast antenna mast (455.8 m -> 553.3 m, segmented white/silver finish)
  const antennaSegs: Array<[number, number, number, number, THREE.Material]> = [
    [455.8, 28, 3.2, 4.4, antennaMat],
    [483.8, 24, 2.1, 3.2, antennaAccentMat],
    [507.8, 22, 1.35, 2.1, antennaMat],
    [529.8, 14, 0.75, 1.35, antennaAccentMat],
    [543.8, 9.5, 0.28, 0.75, antennaMat],
  ];
  for (const [y0, h, rt, rb, mat] of antennaSegs) {
    cyl(root, mat, rt, rb, h, 0, y0, 0, 16);
  }

  // Mast-tip and mid-antenna red aviation obstruction beacons
  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0xff3b30,
    emissive: 0xff2d20,
    emissiveIntensity: 0.4,
    roughness: 0.2,
  });
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(1.5, 10, 8), beaconMat);
  beacon.position.set(0, 554.0, 0);
  beacon.userData.skipLines = true;
  root.add(beacon);

  // Dynamic perimeter LED rings on the Main Pod (upper and lower edges of the 346 m EdgeWalk ring)
  const podRingLedMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.0,
    roughness: 0.22,
    metalness: 0.2,
  });
  for (const ry of [podY + 14.8, podY + 25.5]) {
    const rMesh = new THREE.Mesh(new THREE.TorusGeometry(25.3, 0.45, 6, 48), podRingLedMat);
    rMesh.rotation.x = Math.PI / 2;
    rMesh.position.y = ry;
    rMesh.userData.skipLines = true;
    root.add(rMesh);
  }

  // CN Tower signature animated nighttime gradient lighting (cyan -> violet -> emerald -> coral gold slow flow)
  const cnPalette = [
    new THREE.Color(0x38bdf8),
    new THREE.Color(0xc084fc),
    new THREE.Color(0x2dd4bf),
    new THREE.Color(0xf43f5e),
  ];
  const cnColA = new THREE.Color();
  const cnColB = new THREE.Color();
  let cnAnimTime = 0;

  const updateCnLeds = () => {
    const sample = (t: number, out: THREE.Color) => {
      const c = ((t % cnPalette.length) + cnPalette.length) % cnPalette.length;
      const i0 = Math.floor(c);
      const i1 = (i0 + 1) % cnPalette.length;
      const f = c - i0;
      const smooth = f * f * (3 - 2 * f);
      return out.copy(cnPalette[i0]).lerp(cnPalette[i1], smooth);
    };
    const base = cnAnimTime / 5.0;
    sample(base, cnColA);
    sample(base + 0.65, cnColB);
    ledMat.emissive.copy(cnColA);
    ledWarmMat.emissive.copy(cnColB);
    podRingLedMat.emissive.copy(cnColB).lerp(cnColA, 0.35);
    const pulse = 0.88 + 0.12 * Math.sin(cnAnimTime * 1.4);
    ledMat.emissiveIntensity = 2.35 * pulse;
    ledWarmMat.emissiveIntensity = 2.15 * pulse;
    podRingLedMat.emissiveIntensity = 1.95 * pulse;
  };

  root.userData.setNightMode = (isNight: boolean) => {
    if (isNight) {
      updateCnLeds();
    } else {
      ledMat.emissiveIntensity = 0.0;
      ledWarmMat.emissiveIntensity = 0.0;
      podRingLedMat.emissiveIntensity = 0.0;
    }
    glassMat.map = isNight ? podWinNightTex : podWinDayTex;
    glassMat.color.setHex(isNight ? 0x162233 : 0xdbeeff);
    glassMat.emissive.setHex(isNight ? 0xffc66d : 0x000000);
    glassMat.emissiveIntensity = isNight ? 0.75 : 0.0;
    glassMat.needsUpdate = true;
    shaftGlassMat.emissiveIntensity = isNight ? 0.80 : 0.0;
    cabMat.emissiveIntensity = isNight ? 1.8 : 0.0;
    beaconMat.emissiveIntensity = isNight ? 3.2 : 0.4;
  };

  root.userData.updateAnimation = (dt: number, isNight: boolean) => {
    if (!isNight) return;
    cnAnimTime += dt;
    updateCnLeds();
  };

  return root;
}
