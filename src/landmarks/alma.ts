import * as THREE from "three";
import { type SurfaceKit } from "../surfaces";
import { box, cyl, stone } from "./_shared";

/**
 * Procedurally generate ALMA 12 m precision aluminum dish panel texture (radial seams + concentric ring seams)
 */
function makeDishPanelTexture(): THREE.CanvasTexture {
  const sz = 256;
  const c = document.createElement("canvas");
  c.width = sz;
  c.height = sz;
  const g = c.getContext("2d")!;

  g.fillStyle = "#f4f7fb";
  g.fillRect(0, 0, sz, sz);

  g.strokeStyle = "rgba(100, 116, 139, 0.35)";
  g.lineWidth = 1.5;
  // Concentric reflector panel ring seams (V direction)
  for (let y = 32; y < sz; y += 44) {
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(sz, y);
    g.stroke();
  }
  // Radial petal panel seams (U direction)
  for (let x = 0; x < sz; x += 16) {
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x, sz);
    g.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * ALMA Radio Telescope Array (Atacama Large Millimeter/submillimeter Array)
 * 66 white high-precision parabolic dish antennas on Chile's 5,000 m Chajnantor Plateau (InstancedMesh for performance):
 * - Each antenna includes a concrete pedestal, elevation yoke arms, segmented parabolic dish, quadrupod subreflector struts, and apex subreflector housing
 * - AOS Correlator Technical Building (with window bands, rooftop cooling units, and entrance canopy)
 */
export function createAlmaObservatory(_kit: SurfaceKit): THREE.Group {
  const root = new THREE.Group();

  const whiteMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    roughness: 0.36,
    metalness: 0.24,
  });
  const dishInnerMat = new THREE.MeshStandardMaterial({
    map: makeDishPanelTexture(),
    color: 0xffffff,
    roughness: 0.28,
    metalness: 0.38,
    side: THREE.DoubleSide,
  });
  const techWallMat = new THREE.MeshStandardMaterial({
    color: 0xdbe2ea,
    roughness: 0.62,
    metalness: 0.16,
  });
  const steelDark = stone(0x475569, 0.5, 0.55);

  // 1. Antennas and technical building sit directly on the Chajnantor Plateau terrain (y = 0), omitting any oversized circular pad

  // 2. AOS Technical Building (world's highest supercomputer correlator facility, with window bands, equipment bays, and rooftop HVAC)
  const techWinMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    emissive: 0xffd27d,
    emissiveIntensity: 0.0,
    roughness: 0.22,
    metalness: 0.45,
  });
  box(root, techWallMat, 30, 11.5, 19, -78, 0.0, -52);
  box(root, steelDark, 31.2, 0.9, 20.2, -78, 11.3, -52);
  box(root, techWinMat, 25, 2.4, 0.35, -78, 6.7, -42.4);
  box(root, techWinMat, 25, 2.4, 0.35, -78, 2.7, -42.4);
  // Rooftop HVAC cooling units and communications dish
  for (let h = 0; h < 3; h++) {
    box(root, steelDark, 4.2, 2.2, 3.2, -86 + h * 7.5, 12.2, -54);
  }
  cyl(root, whiteMat, 1.2, 1.2, 3.6, -66, 12.2, -48, 10);

  // 3. 66 precision radio telescope antennas: real interferometric arrays use irregular pseudo-random baselines to avoid grating-lobe artifacts
  // - Dense central ACA compact array (12 x 7 m + 4 x 12 m, organically scattered rather than concentric circles)
  // - Outer 50 x 12 m main array distributed with Poisson-disk minimum spacing across the plateau, clearing the AOS Technical Building
  const antennas: Array<{ x: number; z: number; scale: number; yaw: number }> = [];
  let seed = 314159;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  const canPlace = (x: number, z: number, minGap: number) => {
    // Keep clear of the northwest AOS Technical Building (x: -78, z: -52)
    if (x > -104 && x < -52 && z > -72 && z < -30) return false;
    for (const a of antennas) {
      if (Math.hypot(a.x - x, a.z - z) < minGap) return false;
    }
    return true;
  };

  // (a) ACA compact core (16 dishes: 12 x 7 m + 4 x 12 m, irregularly scattered within 32 m radius)
  for (let attempt = 0; attempt < 2000 && antennas.length < 16; attempt++) {
    const r = Math.sqrt(rand()) * 32;
    const ang = rand() * Math.PI * 2;
    const x = Math.cos(ang) * r + 4;
    const z = Math.sin(ang) * r + 2;
    const isSmall = antennas.length < 12;
    if (canPlace(x, z, isSmall ? 11.5 : 14.5)) {
      antennas.push({ x, z, scale: isSmall ? 0.72 : 1.0, yaw: 0.42 });
    }
  }

  // (b) 12 m main array (50 dishes: irregular plateau baselines across 28 m to 124 m radius, avoiding artificial spiral/pinwheel patterns)
  for (let attempt = 0; attempt < 6000 && antennas.length < 66; attempt++) {
    // Natural interferometer density: slightly denser toward the center and sparser toward the outer edge
    const r = 28 + Math.pow(rand(), 0.78) * 96;
    const ang = rand() * Math.PI * 2;
    const x = Math.cos(ang) * r;
    const z = Math.sin(ang) * r;
    if (canPlace(x, z, 16.5)) {
      antennas.push({ x, z, scale: 1.0, yaw: 0.42 });
    }
  }

  const count = antennas.length;
  // (a) Cylindrical concrete pedestal
  const baseGeo = new THREE.CylinderGeometry(1.75, 2.35, 5.0, 12);
  // (b) Signature twin elevation yoke arms
  const yokeGeo = new THREE.BoxGeometry(5.2, 3.4, 1.3);
  // (c) 12 m precision segmented parabolic reflector dish
  const dishPts = [
    new THREE.Vector2(0.15, 0),
    new THREE.Vector2(2.1, 0.32),
    new THREE.Vector2(4.2, 1.25),
    new THREE.Vector2(6.0, 2.75),
  ];
  const dishGeo = new THREE.LatheGeometry(dishPts, 20);
  // (d) Subreflector quadrupod (4 angled slender struts converging at the apex housing)
  const strutGeo = new THREE.CylinderGeometry(0.12, 0.16, 4.6, 5);
  const subRefGeo = new THREE.CylinderGeometry(0.68, 0.42, 0.55, 10);
  const beaconGeo = new THREE.SphereGeometry(0.42, 6, 5);

  const baseInst = new THREE.InstancedMesh(baseGeo, whiteMat, count);
  const yokeInst = new THREE.InstancedMesh(yokeGeo, whiteMat, count);
  const dishInst = new THREE.InstancedMesh(dishGeo, dishInnerMat, count);
  dishInst.userData.keepUv = true;
  const strutInst = new THREE.InstancedMesh(strutGeo, steelDark, count * 4);
  const subRefInst = new THREE.InstancedMesh(subRefGeo, whiteMat, count);
  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0xff3b30,
    emissive: 0xff2d20,
    emissiveIntensity: 0.25,
    roughness: 0.3,
  });
  const beaconInst = new THREE.InstancedMesh(beaconGeo, beaconMat, count);

  const dummy = new THREE.Object3D();
  const dishParent = new THREE.Object3D();
  const childDummy = new THREE.Object3D();
  const tilt = 0.56;

  antennas.forEach((ant, i) => {
    const s = ant.scale;
    // Pedestal
    dummy.position.set(ant.x, 2.5 * s, ant.z);
    dummy.rotation.set(0, ant.yaw, 0);
    dummy.scale.set(s, s, s);
    dummy.updateMatrix();
    baseInst.setMatrixAt(i, dummy.matrix);

    // Elevation yoke arms
    dummy.position.set(ant.x, 5.8 * s, ant.z);
    dummy.rotation.set(0, ant.yaw, 0);
    dummy.scale.set(s, s, s);
    dummy.updateMatrix();
    yokeInst.setMatrixAt(i, dummy.matrix);

    // Shared local coordinate frame for the parabolic dish
    dishParent.position.set(ant.x, 6.9 * s, ant.z);
    dishParent.rotation.set(tilt, ant.yaw, 0);
    dishParent.scale.set(s, s, s);
    dishParent.updateMatrix();
    dishInst.setMatrixAt(i, dishParent.matrix);

    // 4 quadrupod struts
    for (let k = 0; k < 4; k++) {
      const ka = (k / 4) * Math.PI * 2 + Math.PI / 4;
      childDummy.position.set(Math.cos(ka) * 2.15, 2.85, Math.sin(ka) * 2.15);
      childDummy.rotation.set(Math.sin(ka) * 0.44, 0, -Math.cos(ka) * 0.44);
      childDummy.scale.set(1, 1, 1);
      childDummy.updateMatrix();
      dummy.matrix.multiplyMatrices(dishParent.matrix, childDummy.matrix);
      strutInst.setMatrixAt(i * 4 + k, dummy.matrix);
    }

    // Subreflector apex housing
    childDummy.position.set(0, 4.9, 0);
    childDummy.rotation.set(0, 0, 0);
    childDummy.scale.set(1, 1, 1);
    childDummy.updateMatrix();
    dummy.matrix.multiplyMatrices(dishParent.matrix, childDummy.matrix);
    subRefInst.setMatrixAt(i, dummy.matrix);

    // Top nighttime aviation/safety beacon
    childDummy.position.set(0, 5.4, 0);
    childDummy.updateMatrix();
    dummy.matrix.multiplyMatrices(dishParent.matrix, childDummy.matrix);
    beaconInst.setMatrixAt(i, dummy.matrix);
  });

  baseInst.instanceMatrix.needsUpdate = true;
  yokeInst.instanceMatrix.needsUpdate = true;
  dishInst.instanceMatrix.needsUpdate = true;
  strutInst.instanceMatrix.needsUpdate = true;
  subRefInst.instanceMatrix.needsUpdate = true;
  beaconInst.instanceMatrix.needsUpdate = true;

  root.add(baseInst, yokeInst, dishInst, strutInst, subRefInst, beaconInst);

  // Atacama dark-sky night mode: 66 dishes catch cool silver-blue moonlight, with only subtle warm windows and red beacons on the AOS building
  root.userData.setNightMode = (isNight: boolean) => {
    techWinMat.emissiveIntensity = isNight ? 1.55 : 0.0;
    beaconMat.emissiveIntensity = isNight ? 2.6 : 0.25;
  };

  return root;
}
