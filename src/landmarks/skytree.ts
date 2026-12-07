import * as THREE from "three";
import { type SurfaceKit } from "../surfaces";
import { box, cyl, stone } from "./_shared";

/**
 * Tokyo Skytree refined edition (total height 634 m):
 * 1. Main steel frame & profile: wide 68 m equilateral tripod base (three heavy corner columns + arched base voids)
 *    tapering along a traditional Japanese sword "Sori" concave curve to a true circle at 300 m, with a large-scale
 *    triangular diagrid truss shell (12-node diamond/chevron bracing + spaced ring beams) leaving a clear structural gap
 *    around the independent inner central core ("Shinbashira").
 * 2. Authentic two-tier observation decks:
 *    - 350 m Tembo Deck: inverted-trapezoid ribbed white steel skirt + three-tier slightly canted panoramic dark-blue glass drum + projecting white ring eaves;
 *    - 450 m Tembo Galleria: cantilevered sloped glass skywalk tube spiraling around the cylindrical shaft from 444 m to 452 m.
 * 3. Upper spire (495–634 m Gain Tower): segmented broadcast antenna array cylinders + 7 ring maintenance platforms + red-and-white lightning rod tip.
 */
/**
 * Procedurally generates a seamless vertical gradient texture for the Skytree core
 * (Iki pale blue -> Miyabi Edo purple -> Nobori warm orange -> Iki), scrolling UV offset.y
 * at night for a smooth bottom-to-top color transition along the tower.
 */
function makeSkytreeVerticalGradientTexture(): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = 16;
  c.height = 256;
  const g = c.getContext("2d");
  if (!g) return null;
  const grad = g.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0.0, "#38bdf8");   // Iki: Sumida River pale cyan-blue
  grad.addColorStop(0.33, "#a855f7");  // Miyabi: Edo purple
  grad.addColorStop(0.66, "#f97316");  // Nobori: auspicious warm orange
  grad.addColorStop(1.0, "#38bdf8");   // Seamless wrap back to Iki
  g.fillStyle = grad;
  g.fillRect(0, 0, 16, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 0.72); // Display ~2-3 color bands simultaneously for a natural vertical gradient
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createTokyoSkytree(_kit: SurfaceKit): THREE.Group {
  const root = new THREE.Group();

  const skytreeWhite = new THREE.MeshStandardMaterial({
    color: 0xeef5fa, // Skytree White (porcelain pale blue-white)
    roughness: 0.34,
    metalness: 0.18,
  });
  const trussSteel = new THREE.MeshStandardMaterial({
    color: 0xdbe6ef,
    roughness: 0.36,
    metalness: 0.28,
  });
  const panelGrey = new THREE.MeshStandardMaterial({
    color: 0xc2d0dc,
    roughness: 0.42,
    metalness: 0.32,
  });
  const antennaRed = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    roughness: 0.4,
    metalness: 0.25,
  });
  const deckGlassMat = new THREE.MeshStandardMaterial({
    color: 0x1e3f66,
    roughness: 0.16,
    metalness: 0.36,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.04,
  });
  const coreGradTex = makeSkytreeVerticalGradientTexture();
  const coreLightMat = new THREE.MeshStandardMaterial({
    color: 0xd8eef8,
    emissive: 0xffffff,
    emissiveMap: coreGradTex ?? undefined,
    emissiveIntensity: 0.04,
    roughness: 0.3,
  });

  // 1. Tokyo Solamachi podium base
  box(root, stone(0xd4dce4, 0.86, 0.05), 108, 4.0, 86, 0, 0, 0);
  box(root, skytreeWhite, 60, 11, 52, 0, 4.0, 0);

  // 2. Independent inner reinforced-concrete seismic core (Shinbashira, ~9 m diameter, separated from outer steel truss, carrying vertical gradient lighting)
  const coreMesh = cyl(root, coreLightMat, 4.0, 5.4, 492, 0, 4.0, 0, 20);
  coreMesh.userData.keepUv = true;

  // 3. Authentic triangular base -> circular 300 m profile (24-segment dense steel mesh aligned to the 3 triangle vertices k = 0, 8, 16)
  const nodes = 24;
  const sampleProfile = (y: number, k: number): THREE.Vector3 => {
    const a = (k / nodes) * Math.PI * 2;
    // Authentic "Sori" concave curve: circumradius ~36 m at 0 m -> ~19 m at 150 m -> ~10.6 m at 325 m -> ~6.8 m at 495 m
    const baseR =
      y <= 330
        ? 10.6 + 25.4 * Math.pow(1 - y / 330, 1.85)
        : 6.8 + 3.8 * Math.pow(1 - Math.min(1, (y - 330) / 165), 1.1);
    // Strong equilateral triangle at 0 m -> full circle by 300 m
    const triBlend = Math.max(0, 1 - y / 300);
    const r = baseR * (1 + 0.28 * triBlend * triBlend * Math.cos(3 * a));
    return new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r);
  };

  // 4. Dense tubular steel diagrid truss shell (24 circumferential nodes x dense tiers + dual diamond X-bracing + vertical ribs + inner radial ties, single InstancedMesh)
  const struts: Array<{ p0: THREE.Vector3; p1: THREE.Vector3; r: number }> = [];

  const buildDiagrid = (yStart: number, yEnd: number, tiers: number, baseR: number) => {
    for (let i = 0; i < tiers; i++) {
      const y0 = yStart + (i / tiers) * (yEnd - yStart);
      const y1 = yStart + ((i + 1) / tiers) * (yEnd - yStart);
      const scale = 1 - (y0 / 540) * 0.44;
      const rRing = baseR * 0.72 * scale;
      const rDiag = baseR * 0.78 * scale;
      const rSubDiag = baseR * 0.56 * scale;

      for (let k = 0; k < nodes; k++) {
        const kNext = (k + 1) % nodes;
        const p00 = sampleProfile(y0, k);
        const p10 = sampleProfile(y0, kNext);
        const p01 = sampleProfile(y1, k);
        const p11 = sampleProfile(y1, kNext);

        // Horizontal ring beam per tier
        struts.push({ p0: p01, p1: p11, r: rRing });
        // Dense dual X-bracing (primary + secondary diagonals forming the lush white 3D Skytree truss web)
        const primaryForward = (i + k) % 2 === 0;
        struts.push({
          p0: p00,
          p1: p11,
          r: primaryForward ? rDiag : rSubDiag,
        });
        struts.push({
          p0: p10,
          p1: p01,
          r: primaryForward ? rSubDiag : rDiag,
        });
        // Full-perimeter vertical steel tubes (heavy at 3 primary corners, medium at secondary ribs, slender elsewhere)
        const colFactor = k % 8 === 0 ? 1.55 : k % 4 === 0 ? 1.05 : 0.68;
        struts.push({ p0: p00, p1: p01, r: rDiag * colFactor });

        // Every 4 tiers, add 6 symmetric radial seismic struts to the inner core for depth and perspective
        if (i % 4 === 2 && k % 4 === 0) {
          const coreR = 4.6;
          const a = (k / nodes) * Math.PI * 2;
          const corePt = new THREE.Vector3(Math.cos(a) * coreR, y1, Math.sin(a) * coreR);
          struts.push({ p0: corePt, p1: p01, r: rSubDiag * 0.85 });
        }
      }
    }
  };

  // Lower tripod 4–326 m (34 dense tiers), mid section 364–440 m (10 tiers), upper section 458–495 m (6 tiers)
  buildDiagrid(4, 326, 34, 0.56);
  buildDiagrid(364, 440, 10, 0.44);
  buildDiagrid(458, 495, 6, 0.38);

  // Arched long-span bracing between the three base legs (root-like tripod base feature)
  for (const cornerK of [0, 8, 16]) {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 20; i++) {
      pts.push(sampleProfile(4 + (i / 20) * 322, cornerK));
    }
    const megaLeg = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 1.55, 8, false),
      skytreeWhite,
    );
    megaLeg.userData.skipLines = true;
    root.add(megaLeg);
  }

  const unitCyl = new THREE.CylinderGeometry(1, 1, 1, 6);
  const latticeNightMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
  });
  const latticeInst = new THREE.InstancedMesh<THREE.BufferGeometry, THREE.Material>(unitCyl, skytreeWhite, struts.length);
  const strutHeights = new Float32Array(struts.length);
  const dummy = new THREE.Object3D();
  const up = new THREE.Vector3(0, 1, 0);
  const dir = new THREE.Vector3();
  const initWhite = new THREE.Color(0xffffff);
  struts.forEach((s, idx) => {
    dir.subVectors(s.p1, s.p0);
    const len = dir.length();
    const midY = (s.p0.y + s.p1.y) * 0.5;
    strutHeights[idx] = Math.max(0, Math.min(1, midY / 495));
    dummy.position.addVectors(s.p0, s.p1).multiplyScalar(0.5);
    dummy.quaternion.setFromUnitVectors(up, dir.normalize());
    dummy.scale.set(s.r, len, s.r);
    dummy.updateMatrix();
    latticeInst.setMatrixAt(idx, dummy.matrix);
    latticeInst.setColorAt(idx, initWhite);
  });
  latticeInst.instanceMatrix.needsUpdate = true;
  if (latticeInst.instanceColor) latticeInst.instanceColor.needsUpdate = true;
  root.add(latticeInst);

  // 5. 350 m Lower Deck: Tembo Deck (three-tier canted inverted-trapezoid glass drum + ribbed white skirt + projecting white eaves)
  // Inverted-cone ribbed steel skirt (324 m -> 339 m, flaring from r=10.6 m to r=18.2 m)
  cyl(root, skytreeWhite, 18.2, 10.8, 15.0, 0, 324, 0, 36);
  // 12 radial steel ribs under the skirt
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * Math.PI * 2;
    const ribCurve = new THREE.LineCurve3(
      new THREE.Vector3(Math.cos(a) * 10.8, 324, Math.sin(a) * 10.8),
      new THREE.Vector3(Math.cos(a) * 18.6, 339, Math.sin(a) * 18.6),
    );
    const rib = new THREE.Mesh(new THREE.TubeGeometry(ribCurve, 1, 0.55, 5, false), trussSteel);
    rib.userData.skipLines = true;
    root.add(rib);
  }
  // 340F / 345F / 350F three canted panoramic glass rings + projecting white structural eaves
  cyl(root, skytreeWhite, 18.9, 18.4, 1.6, 0, 339.0, 0, 36);
  cyl(root, deckGlassMat, 19.3, 18.5, 5.0, 0, 340.6, 0, 36); // Floor 340
  cyl(root, skytreeWhite, 19.8, 19.4, 1.4, 0, 345.6, 0, 36);
  cyl(root, deckGlassMat, 20.2, 19.6, 5.2, 0, 347.0, 0, 36); // Floor 345
  cyl(root, skytreeWhite, 20.6, 20.2, 1.4, 0, 352.2, 0, 36);
  cyl(root, deckGlassMat, 20.8, 20.3, 5.4, 0, 353.6, 0, 36); // Floor 350 (widest)
  // Top white mechanical deck cap
  cyl(root, skytreeWhite, 20.8, 21.1, 2.2, 0, 359.0, 0, 36);
  cyl(root, skytreeWhite, 12.2, 19.2, 3.8, 0, 361.2, 0, 36);

  // 6. 450 m Upper Deck: Tembo Galleria (cantilevered spiraling glass skywalk tube)
  // Central cylindrical support shaft (440–458 m)
  cyl(root, skytreeWhite, 9.2, 9.6, 18.0, 0, 440, 0, 28);
  // Iconic sloped spiral glass tube (wrapping around r=12.4 m from 443.5 m up to 453.5 m)
  const spiralPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 40; i++) {
    const u = i / 40;
    const ang = u * Math.PI * 2.15;
    const y = 443.5 + u * 9.5;
    spiralPts.push(new THREE.Vector3(Math.cos(ang) * 12.2, y, Math.sin(ang) * 12.2));
  }
  const galleriaTube = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(spiralPts), 48, 2.65, 10, false),
    deckGlassMat,
  );
  galleriaTube.userData.skipLines = true;
  root.add(galleriaTube);
  // Upper/lower white framing rings and 451.2 m Sorakara Point white cap
  cyl(root, skytreeWhite, 13.8, 13.8, 1.4, 0, 441.5, 0, 32);
  cyl(root, skytreeWhite, 13.6, 13.8, 1.8, 0, 454.5, 0, 32);
  cyl(root, skytreeWhite, 8.2, 13.2, 3.2, 0, 456.3, 0, 28);

  // 7. 495–634 m Broadcast Spire (Gain Tower: transition collar + segmented antenna drums + 7 maintenance rings + red-and-white lightning rod)
  // 495 m Gain Tower transition collar
  cyl(root, skytreeWhite, 7.6, 8.4, 4.5, 0, 493.5, 0, 24);
  // Lower digital TV antenna array cylinder (498–566 m, alternating white/light-gray panels)
  cyl(root, skytreeWhite, 4.9, 5.6, 68, 0, 498, 0, 18);
  for (const ry of [512, 528, 544, 560]) {
    cyl(root, panelGrey, 6.1, 6.1, 1.6, 0, ry, 0, 24);
  }
  // Upper slender VHF/UHF antenna cylinder (566–614 m)
  cyl(root, panelGrey, 3.0, 4.2, 48, 0, 566, 0, 16);
  for (const ry of [578, 592, 606]) {
    cyl(root, skytreeWhite, 4.3, 4.3, 1.3, 0, ry, 0, 20);
  }
  // 614–634 m lightning rod tip (red-and-white aviation warning bands)
  cyl(root, antennaRed, 1.6, 2.4, 6.5, 0, 614, 0, 12);
  cyl(root, skytreeWhite, 0.9, 1.6, 6.5, 0, 620.5, 0, 12);
  cyl(root, antennaRed, 0.35, 0.9, 7.0, 0, 627.0, 0, 10);

  // Independent brow light rings for both decks (350 m Tembo Deck & 450 m Tembo Galleria tracking local height gradient)
  const lowerRingMat = new THREE.MeshStandardMaterial({
    color: 0xc084fc,
    emissive: 0xa855f7,
    emissiveIntensity: 0.04,
    roughness: 0.2,
  });
  const upperRingMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.04,
    roughness: 0.2,
  });
  for (const [ry, rr, mat] of [
    [339.5, 19.2, lowerRingMat],
    [359.8, 21.3, lowerRingMat],
    [442.2, 14.2, upperRingMat],
    [455.2, 14.0, upperRingMat],
  ] as Array<[number, number, THREE.MeshStandardMaterial]>) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(rr, 0.65, 6, 42), mat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = ry;
    ring.userData.skipLines = true;
    root.add(ring);
  }

  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0xff3b30,
    emissive: 0xff2211,
    emissiveIntensity: 0.35,
    roughness: 0.2,
  });
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(1.7, 8, 6), beaconMat);
  beacon.position.set(0, 635.2, 0);
  beacon.userData.skipLines = true;
  root.add(beacon);

  // Signature Tokyo Skytree vertical flowing light gradient: Iki (pale blue) -> Miyabi (Edo purple) -> Nobori (warm orange)
  const themeColors = [
    new THREE.Color(0x38bdf8), // Iki: Sumida River pale cyan-blue
    new THREE.Color(0xa855f7), // Miyabi: Edo purple
    new THREE.Color(0xf97316), // Nobori: auspicious warm orange
  ];
  const darkMetalBase = new THREE.Color(0x1b2638);
  const sampleColor = new THREE.Color();
  const strutColor = new THREE.Color();
  let animTime = 0;

  const sampleHeightColor = (hNorm: number, timeSec: number, out: THREE.Color) => {
    // Span ~0.72 full three-color cycles along tower height for a soft multi-color vertical transition from base to crown
    const u = hNorm * 0.72 - timeSec * 0.045;
    const wrapped = ((u % 1.0) + 1.0) % 1.0;
    const scaled = wrapped * themeColors.length;
    const i0 = Math.floor(scaled) % themeColors.length;
    const i1 = (i0 + 1) % themeColors.length;
    const f = scaled - Math.floor(scaled);
    const smooth = f * f * (3 - 2 * f);
    return out.copy(themeColors[i0]).lerp(themeColors[i1], smooth);
  };

  const applyVerticalGradient = () => {
    if (coreGradTex) {
      coreGradTex.offset.y = -((animTime * 0.045) % 1.0);
    }
    // Tint outer steel truss tier by tier by height, preserving dark-steel texture with a soft vertical glow
    for (let idx = 0; idx < strutHeights.length; idx++) {
      const h = strutHeights[idx];
      sampleHeightColor(h, animTime, sampleColor);
      // Slightly darker at base and brighter mid-to-upper uplift for contrast against the core
      const glowMix = 0.42 + h * 0.24;
      strutColor.copy(darkMetalBase).lerp(sampleColor, glowMix);
      latticeInst.setColorAt(idx, strutColor);
    }
    if (latticeInst.instanceColor) latticeInst.instanceColor.needsUpdate = true;

    // 350 m and 450 m deck brow lights track the gradient color at their respective heights
    sampleHeightColor(0.70, animTime, sampleColor);
    lowerRingMat.emissive.copy(sampleColor);
    sampleHeightColor(0.90, animTime, sampleColor);
    upperRingMat.emissive.copy(sampleColor);
    skytreeWhite.emissive.copy(sampleColor);
  };

  root.userData.setNightMode = (isNight: boolean) => {
    latticeInst.material = isNight ? latticeNightMat : skytreeWhite;
    if (isNight) {
      applyVerticalGradient();
    } else {
      for (let idx = 0; idx < strutHeights.length; idx++) {
        latticeInst.setColorAt(idx, initWhite);
      }
      if (latticeInst.instanceColor) latticeInst.instanceColor.needsUpdate = true;
    }
    coreLightMat.emissiveIntensity = isNight ? 1.85 : 0.04;
    deckGlassMat.emissive.setHex(isNight ? 0xf8fafc : 0x000000);
    deckGlassMat.emissiveIntensity = isNight ? 1.35 : 0.04;
    lowerRingMat.emissiveIntensity = isNight ? 2.0 : 0.04;
    upperRingMat.emissiveIntensity = isNight ? 2.0 : 0.04;
    skytreeWhite.color.setHex(isNight ? 0x263242 : 0xedf2f7);
    skytreeWhite.emissiveIntensity = isNight ? 0.22 : 0.0;
    beaconMat.emissiveIntensity = isNight ? 3.2 : 0.35;
  };

  root.userData.updateAnimation = (dt: number, isNight: boolean) => {
    if (!isNight) return;
    animTime += dt;
    applyVerticalGradient();
  };

  return root;
}
