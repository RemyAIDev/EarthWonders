import * as THREE from "three";
import { type SurfaceKit } from "../surfaces";

export function createGoldenGateBridge(_kit: SurfaceKit): THREE.Group {
  const group = new THREE.Group();
  group.name = "GoldenGateBridge";

  const ORANGE = 0xc0362c; // International Orange
  const towerMat = new THREE.MeshStandardMaterial({
    color: ORANGE,
    roughness: 0.42,
    metalness: 0.38,
  });
  const deckMat = new THREE.MeshStandardMaterial({
    color: ORANGE,
    roughness: 0.48,
    metalness: 0.28,
  });
  const roadSurfaceMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.9,
    metalness: 0.1,
  });

  // 1. Stiffened steel-truss roadway deck
  const DECK_Y = 67;
  const DECK_LEN = 2737;
  const DECK_W = 27;

  const roadDeck = new THREE.Mesh(new THREE.BoxGeometry(DECK_W - 2, 1.4, DECK_LEN), roadSurfaceMat);
  roadDeck.position.set(0, DECK_Y + 3.4, 0);
  group.add(roadDeck);

  for (let side = -1; side <= 1; side += 2) {
    const truss = new THREE.Mesh(new THREE.BoxGeometry(1.6, 8.0, DECK_LEN), deckMat);
    truss.position.set(side * (DECK_W / 2 - 0.8), DECK_Y, 0);
    group.add(truss);
  }

  // 2. Twin Art Deco towers (South tower z = -640m, North tower z = +640m, 1280m main span, 227m above water)
  const towerZs = [-640, 640];
  const TOWER_TOP_Y = 227;
  const HALF_MAIN = 640;
  const HALF_TOTAL = 1280;

  towerZs.forEach((tz) => {
    const pier = new THREE.Mesh(
      new THREE.BoxGeometry(50, 24, 34),
      new THREE.MeshStandardMaterial({ color: 0x827b70, roughness: 0.92 }),
    );
    pier.position.set(0, 12, tz);
    group.add(pier);

    for (let side = -1; side <= 1; side += 2) {
      const tx = side * 12.5;
      const tiers = [
        { w: 13.5, d: 12.0, h: 52, y: 24 + 26 },
        { w: 12.0, d: 10.8, h: 51, y: 76 + 25.5 },
        { w: 10.6, d: 9.6, h: 50, y: 127 + 25 },
        { w: 9.2, d: 8.6, h: 50, y: 177 + 25 },
      ];
      tiers.forEach((tier) => {
        const tMesh = new THREE.Mesh(new THREE.BoxGeometry(tier.w, tier.h, tier.d), towerMat);
        tMesh.position.set(tx, tier.y, tz);
        group.add(tMesh);
      });
    }

    for (let side = -1; side <= 1; side += 2) {
      const finial = new THREE.Mesh(new THREE.BoxGeometry(7.2, 6.0, 7.2), towerMat);
      finial.position.set(side * 12.5, TOWER_TOP_Y + 3.0, tz);
      group.add(finial);
    }

    const portalStrutsY = [84, 134, 180, 216];
    portalStrutsY.forEach((sy) => {
      const strut = new THREE.Mesh(new THREE.BoxGeometry(24, 7.8, 9.0), towerMat);
      strut.position.set(0, sy, tz);
      group.add(strut);
    });
  });

  // 3. Three physically accurate parabolic main suspension cables (concave upward y'' > 0 on main and side spans, crisp saddle angles at tower tops)
  const MID_CABLE_Y = DECK_Y + 4.8;
  const ANCHOR_Y = 34;
  const SIDE_SAG = 34; // Side-span gravity sag curvature: steepest leaving the tower top, flattening toward the anchorage

  const cableY = (z: number): number => {
    const absZ = Math.abs(z);
    if (absZ <= HALF_MAIN) {
      const u = absZ / HALF_MAIN;
      return MID_CABLE_Y + (TOWER_TOP_Y - MID_CABLE_Y) * (u * u);
    }
    const t = Math.min(1, (absZ - HALF_MAIN) / (HALF_TOTAL - HALF_MAIN));
    const linear = TOWER_TOP_Y * (1 - t) + ANCHOR_Y * t;
    return Math.max(ANCHOR_Y, linear - SIDE_SAG * 4 * t * (1 - t));
  };

  const cableSpans: Array<[number, number, number]> = [
    [-HALF_TOTAL, -HALF_MAIN, 32],
    [-HALF_MAIN, HALF_MAIN, 56],
    [HALF_MAIN, HALF_TOTAL, 32],
  ];

  for (let side = -1; side <= 1; side += 2) {
    const cx = side * 12.5;
    for (const [z0, z1, segs] of cableSpans) {
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= segs; i++) {
        const z = z0 + (i / segs) * (z1 - z0);
        pts.push(new THREE.Vector3(cx, cableY(z), z));
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      const cableGeo = new THREE.TubeGeometry(curve, segs, 1.05, 8, false);
      const cableMesh = new THREE.Mesh(cableGeo, deckMat);
      cableMesh.userData.skipLines = true;
      group.add(cableMesh);
    }
  }

  // 4. Vertical suspender-rope array (sampled from the exact same cableY(z), connected only where cable clears deck)
  const suspLines: number[] = [];
  for (let z = -1140; z <= 1140; z += 30) {
    if (Math.abs(Math.abs(z) - HALF_MAIN) < 26) continue;
    const cy = cableY(z);
    if (cy <= DECK_Y + 4.4) continue;

    for (let side = -1; side <= 1; side += 2) {
      const cx = side * 12.5;
      suspLines.push(cx, cy, z, cx, DECK_Y + 4.2, z);
    }
  }

  const suspGeo = new THREE.BufferGeometry();
  suspGeo.setAttribute("position", new THREE.Float32BufferAttribute(suspLines, 3));
  const suspMesh = new THREE.LineSegments(
    suspGeo,
    new THREE.LineBasicMaterial({ color: ORANGE, transparent: true, opacity: 0.78 }),
  );
  group.add(suspMesh);

  // 5. North and south gravity anchorages
  const anchorMat = new THREE.MeshStandardMaterial({ color: 0x78716c, roughness: 0.9 });
  const southAnchor = new THREE.Mesh(new THREE.BoxGeometry(56, 40, 64), anchorMat);
  southAnchor.position.set(0, 20, -HALF_TOTAL);
  const northAnchor = new THREE.Mesh(new THREE.BoxGeometry(56, 40, 64), anchorMat);
  northAnchor.position.set(0, 20, HALF_TOTAL);
  group.add(southAnchor, northAnchor);

  // 6. Tower-top aviation beacons and nighttime decorative sodium floodlighting
  const towerBeaconMat = new THREE.MeshStandardMaterial({
    color: 0xff3b30,
    emissive: 0xff2211,
    emissiveIntensity: 0.2,
    roughness: 0.2,
  });
  // Warm-white main-cable necklace lights (InstancedMesh distributed along both main cables)
  const cableBeadCoords: Array<[number, number, number]> = [];
  for (const side of [-1, 1]) {
    const cx = side * 12.5;
    for (let z = -HALF_TOTAL + 36; z <= HALF_TOTAL - 36; z += 36) {
      if (Math.abs(Math.abs(z) - HALF_MAIN) < 22) continue;
      cableBeadCoords.push([cx, cableY(z) + 1.6, z]);
    }
  }
  const cableBeadMat = new THREE.MeshStandardMaterial({
    color: 0xfffbeb,
    emissive: new THREE.Color(0xffe4b5),
    emissiveIntensity: 0.0,
    roughness: 0.2,
  });
  const cableBeadInst = new THREE.InstancedMesh(
    new THREE.SphereGeometry(1.15, 6, 6),
    cableBeadMat,
    cableBeadCoords.length,
  );
  const beadDummy = new THREE.Object3D();
  cableBeadCoords.forEach(([x, y, z], idx) => {
    beadDummy.position.set(x, y, z);
    beadDummy.updateMatrix();
    cableBeadInst.setMatrixAt(idx, beadDummy.matrix);
  });
  cableBeadInst.instanceMatrix.needsUpdate = true;
  cableBeadInst.userData.skipLines = true;
  group.add(cableBeadInst);

  // Dual rows of warm-white deck streetlights and traffic light trails
  const deckLightStripMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: new THREE.Color(0xffca6b),
    emissiveIntensity: 0.0,
    roughness: 0.25,
  });
  for (const side of [-1, 1]) {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.85, DECK_LEN * 0.98), deckLightStripMat);
    strip.position.set(side * 10.5, DECK_Y + 4.8, 0);
    strip.userData.skipLines = true;
    group.add(strip);
  }

  const towerLights: THREE.PointLight[] = [];
  for (const tz of towerZs) {
    for (const side of [-1, 1]) {
      const beacon = new THREE.Mesh(new THREE.SphereGeometry(1.8, 8, 8), towerBeaconMat);
      beacon.position.set(side * 12.5, TOWER_TOP_Y + 7.2, tz);
      beacon.userData.skipLines = true;
      group.add(beacon);
    }
    // Dual-tier warm-gold uplighting at base and mid-tower highlighting the stepped 227m International Orange Art Deco towers
    const lowUp = new THREE.PointLight(0xffb347, 0, 220, 1.4);
    lowUp.position.set(0, 62, tz + (tz > 0 ? -18 : 18));
    const highUp = new THREE.PointLight(0xffc978, 0, 240, 1.4);
    highUp.position.set(0, 158, tz);
    group.add(lowUp, highUp);
    towerLights.push(lowUp, highUp);
  }

  group.userData.hasInspection = true;
  group.userData.setNightMode = (night: boolean) => {
    towerMat.emissive.setHex(night ? 0x8f2912 : 0x000000);
    towerMat.emissiveIntensity = night ? 0.26 : 0;
    deckMat.emissive.setHex(night ? 0x451408 : 0x000000);
    deckMat.emissiveIntensity = night ? 0.12 : 0;
    roadSurfaceMat.emissive.setHex(0x000000);
    roadSurfaceMat.emissiveIntensity = 0;
    anchorMat.emissive.setHex(0x000000);
    anchorMat.emissiveIntensity = 0;
    cableBeadMat.emissiveIntensity = night ? 2.4 : 0.0;
    deckLightStripMat.emissiveIntensity = night ? 1.85 : 0.0;
    towerBeaconMat.emissiveIntensity = night ? 3.2 : 0.2;
    for (const spot of towerLights) {
      spot.intensity = night ? 1850 : 0;
    }
  };

  return group;
}
