import * as THREE from "three";
import { type SurfaceKit } from "../surfaces";
import { box, cyl, stone } from "./_shared";

/**
 * Procedurally generate Dubai Persian Gulf clear-sky and sea equirectangular environment reflection map
 */
function makeGulfSkyEnvMap(): THREE.CanvasTexture {
  const w = 512;
  const h = 256;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;

  const grad = g.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0.0, "#1d4ed8");
  grad.addColorStop(0.28, "#60a5fa");
  grad.addColorStop(0.47, "#e0f2fe");
  grad.addColorStop(0.51, "#f8fafc");
  grad.addColorStop(0.56, "#38bdf8");
  grad.addColorStop(0.76, "#0369a1");
  grad.addColorStop(1.0, "#0c4a6e");
  g.fillStyle = grad;
  g.fillRect(0, 0, w, h);

  const sun = g.createRadialGradient(w * 0.3, h * 0.24, 6, w * 0.3, h * 0.24, 110);
  sun.addColorStop(0.0, "rgba(255, 255, 255, 0.96)");
  sun.addColorStop(0.4, "rgba(224, 242, 254, 0.45)");
  sun.addColorStop(1.0, "rgba(224, 242, 254, 0.0)");
  g.fillStyle = sun;
  g.fillRect(0, 0, w, h);

  const tex = new THREE.CanvasTexture(c);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Procedurally generate Burj Al Arab side-wing blue-silver glass curtain-wall texture (30 duplex luxury suite tiers: 10 tiers/tile x V=3.0 = 30 tiers)
 */
function makeWingGlassTextures(): { dayMap: THREE.CanvasTexture; nightMap: THREE.CanvasTexture } {
  const w = 512;
  const h = 1024;
  const dc = document.createElement("canvas");
  dc.width = w;
  dc.height = h;
  const dg = dc.getContext("2d")!;

  dg.fillStyle = "#265480";
  dg.fillRect(0, 0, w, h);

  const nc = document.createElement("canvas");
  nc.width = w;
  nc.height = h;
  const ng = nc.getContext("2d")!;
  ng.fillStyle = "#000000";
  ng.fillRect(0, 0, w, h);

  let seed = 321321;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // 10 double-height suite tiers per tile (paired with UV V=3.0 for 30 crisp white horizontal floor bands across full height)
  const floors = 10;
  const fh = h / floors;
  const bays = 8;
  const bayW = w / bays;
  for (let f = 0; f < floors; f++) {
    const y0 = f * fh;
    // Crisp white horizontal suite spandrel band
    dg.fillStyle = "#eef3f8";
    dg.fillRect(0, y0, w, 16);
    dg.fillStyle = "rgba(15, 36, 62, 0.50)";
    dg.fillRect(0, y0 + 16, w, 6);
    // Slender mezzanine transom bar within each duplex suite
    dg.fillStyle = "rgba(214, 232, 248, 0.32)";
    dg.fillRect(0, y0 + fh * 0.56, w, 4);
    dg.fillStyle = "rgba(86, 155, 220, 0.28)";
    dg.fillRect(0, y0 + 22, w, fh - 22);

    // Night: sparse warm-gold/soft-white interior suite lights glowing behind dark glass
    for (let bay = 0; bay < bays; bay++) {
      if (rand() < 0.30) {
        const bx = bay * bayW + 6;
        const bw = rand() < 0.6 ? bayW - 12 : (bayW - 12) * 0.55;
        const warm = rand() < 0.78;
        const alpha = 0.55 + rand() * 0.40;
        ng.fillStyle = warm
          ? `rgba(255, 222, 162, ${alpha.toFixed(2)})`
          : `rgba(218, 236, 255, ${alpha.toFixed(2)})`;
        ng.fillRect(bx, y0 + 25, bw, fh - 34);
      }
    }
  }
  // Vertical glass curtain-wall mullions
  for (let bay = 0; bay < bays; bay++) {
    dg.fillStyle = "rgba(226, 238, 248, 0.44)";
    dg.fillRect(Math.round(bay * bayW), 0, 2.5, h);
    ng.fillStyle = "#000000";
    ng.fillRect(Math.round(bay * bayW), 0, 3, h);
  }

  const dayMap = new THREE.CanvasTexture(dc);
  dayMap.wrapS = THREE.RepeatWrapping;
  dayMap.wrapT = THREE.RepeatWrapping;
  dayMap.anisotropy = 4;
  dayMap.colorSpace = THREE.SRGBColorSpace;

  const nightMap = new THREE.CanvasTexture(nc);
  nightMap.wrapS = THREE.RepeatWrapping;
  nightMap.wrapT = THREE.RepeatWrapping;
  nightMap.anisotropy = 4;
  nightMap.colorSpace = THREE.SRGBColorSpace;

  return { dayMap, nightMap };
}

/**
 * Dedicated single-level floor-to-ceiling glass curtain-wall texture for the 208 m Al Muntaha sky restaurant (avoids dense striping from multi-floor textures)
 */
function makeSkyRestaurantGlassTextures(): { dayMap: THREE.CanvasTexture; nightMap: THREE.CanvasTexture } {
  const w = 1024;
  const h = 128;
  const dc = document.createElement("canvas");
  dc.width = w;
  dc.height = h;
  const dg = dc.getContext("2d")!;

  const nc = document.createElement("canvas");
  nc.width = w;
  nc.height = h;
  const ng = nc.getContext("2d")!;

  // Day: single-story panoramic blue-silver glazing + slender top/bottom aluminum trim
  const dayGrad = dg.createLinearGradient(0, 0, 0, h);
  dayGrad.addColorStop(0.0, "#1d4b76");
  dayGrad.addColorStop(0.45, "#3a78ad");
  dayGrad.addColorStop(1.0, "#173c61");
  dg.fillStyle = dayGrad;
  dg.fillRect(0, 0, w, h);

  // Night: warm, inviting golden interior glow of the sky-high panoramic restaurant
  ng.fillStyle = "#000000";
  ng.fillRect(0, 0, w, h);

  const panes = 18;
  const paneW = w / panes;
  for (let i = 0; i < panes; i++) {
    const x = i * paneW;
    // Daytime vertical floor-to-ceiling mullions and subtle diagonal glass sheen
    dg.fillStyle = "rgba(226, 240, 252, 0.22)";
    dg.fillRect(x + 4, 14, paneW * 0.42, h - 28);
    dg.fillStyle = "rgba(232, 242, 252, 0.72)";
    dg.fillRect(Math.round(x), 0, 3, h);

    // Night: soft continuous warm-champagne interior glow with subtle column shadows and variation
    const brightness = 0.62 + ((i * 7 + 3) % 5) * 0.08;
    const winGrad = ng.createLinearGradient(0, 12, 0, h - 12);
    winGrad.addColorStop(0.0, `rgba(255, 232, 182, ${brightness.toFixed(2)})`);
    winGrad.addColorStop(0.65, `rgba(251, 198, 120, ${(brightness * 0.78).toFixed(2)})`);
    winGrad.addColorStop(1.0, `rgba(180, 120, 62, ${(brightness * 0.35).toFixed(2)})`);
    ng.fillStyle = winGrad;
    ng.fillRect(x + 4, 12, paneW - 8, h - 24);
  }
  dg.fillStyle = "#eef4fa";
  dg.fillRect(0, 0, w, 8);
  dg.fillRect(0, h - 8, w, 8);

  const dayMap = new THREE.CanvasTexture(dc);
  dayMap.wrapS = THREE.RepeatWrapping;
  dayMap.wrapT = THREE.ClampToEdgeWrapping;
  dayMap.anisotropy = 4;
  dayMap.colorSpace = THREE.SRGBColorSpace;

  const nightMap = new THREE.CanvasTexture(nc);
  nightMap.wrapS = THREE.RepeatWrapping;
  nightMap.wrapT = THREE.ClampToEdgeWrapping;
  nightMap.anisotropy = 4;
  nightMap.colorSpace = THREE.SRGBColorSpace;

  return { dayMap, nightMap };
}

/** Procedurally generate pure-white Teflon-coated fiberglass sail facade (crisp horizontal ribs, zero self-emission at night) */
function makeSailDayTexture(): THREE.CanvasTexture {
  const w = 256;
  const h = 512;
  const dc = document.createElement("canvas");
  dc.width = w;
  dc.height = h;
  const dg = dc.getContext("2d")!;
  dg.fillStyle = "#ffffff";
  dg.fillRect(0, 0, w, h);
  for (let i = 0; i < 12; i++) {
    const y = Math.round((i / 12) * h);
    dg.fillStyle = "rgba(180, 190, 202, 0.48)";
    dg.fillRect(0, y, w, 4);
    dg.fillStyle = "rgba(255, 255, 255, 0.96)";
    dg.fillRect(0, y + 4, w, 3);
  }
  const dayMap = new THREE.CanvasTexture(dc);
  dayMap.colorSpace = THREE.SRGBColorSpace;
  return dayMap;
}

/** Build a directional white steel diagonal brace strut with specified outer radius */
function addStrut(
  parent: THREE.Object3D,
  mat: THREE.Material,
  a: THREE.Vector3,
  b: THREE.Vector3,
  r: number,
) {
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = dir.length();
  if (len < 0.05) return;
  const mid = new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5);
  const geo = new THREE.CylinderGeometry(r, r, len, 8);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.copy(mid);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  parent.add(mesh);
}

/** Generate a smooth, crease-free tapered tubular steel arch along a 3D curve */
function buildTaperedTube(
  curve: THREE.Curve<THREE.Vector3>,
  tubularSegs: number,
  radialSegs: number,
  rStart: number,
  rEnd: number,
): THREE.BufferGeometry {
  const frames = curve.computeFrenetFrames(tubularSegs, false);
  const pos: number[] = [];
  const idx: number[] = [];
  const pt = new THREE.Vector3();
  const n = new THREE.Vector3();
  const b = new THREE.Vector3();

  for (let i = 0; i <= tubularSegs; i++) {
    const u = i / tubularSegs;
    curve.getPointAt(u, pt);
    const r = rStart + (rEnd - rStart) * u;
    n.copy(frames.normals[i]);
    b.copy(frames.binormals[i]);
    for (let j = 0; j <= radialSegs; j++) {
      const v = (j / radialSegs) * Math.PI * 2;
      const cos = Math.cos(v);
      const sin = Math.sin(v);
      pos.push(
        pt.x + r * (cos * n.x + sin * b.x),
        pt.y + r * (cos * n.y + sin * b.y),
        pt.z + r * (cos * n.z + sin * b.z),
      );
    }
  }

  for (let i = 0; i < tubularSegs; i++) {
    for (let j = 0; j < radialSegs; j++) {
      const a = i * (radialSegs + 1) + j;
      const bIdx = a + 1;
      const c = (i + 1) * (radialSegs + 1) + j;
      const d = c + 1;
      idx.push(a, c, bIdx, bIdx, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

/** Binary-search a monotonically rising curve for exact coordinates at height y */
function sampleCurveAtY(curve: THREE.Curve<THREE.Vector3>, targetY: number): THREE.Vector3 {
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 20; i++) {
    const mid = (lo + hi) * 0.5;
    if (curve.getPointAt(mid).y < targetY) lo = mid;
    else hi = mid;
  }
  return curve.getPointAt((lo + hi) * 0.5);
}

/**
 * Burj Al Arab (Dubai, UAE)
 * Refined from aerial and rear low-angle reference photos (321 m total height):
 * - Main glass tower and white Teflon sail terminate cleanly at the y = 210 m flat roof deck, flush with the 210 m cantilevered helipad and 208 m streamlined Al Muntaha sky restaurant
 * - Front sail proportions: central white Teflon atrium sail spans over half the facade width (s in [-0.66, +0.66]), flanked by narrow blue-silver suite glass wings
 * - Rear spine: twin tapered pure-white concrete spine walls framing a continuous central dark-blue glass vertical slot, topped by the airfoil sky restaurant and white mast crown
 * - Detached twin curved white steel exoskeleton arches soar above the 210 m roof deck and converge onto the central steel mast at 274 m
 */
export function createBurjAlArab(_kit: SurfaceKit): THREE.Group {
  const root = new THREE.Group();
  root.name = "burjalarab";

  const envMap = makeGulfSkyEnvMap();
  const wingTex = makeWingGlassTextures();
  const skyTex = makeSkyRestaurantGlassTextures();
  const sailDayTex = makeSailDayTexture();

  // Pure-white architectural steel exoskeleton and spine walls: bright white by day, zero self-emission at night
  const whiteSteel = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.34,
    metalness: 0.02,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.24,
  });
  const wingGlassMat = new THREE.MeshPhysicalMaterial({
    map: wingTex.dayMap,
    emissiveMap: wingTex.nightMap,
    emissive: new THREE.Color(0xffe6b8),
    emissiveIntensity: 0.0,
    color: 0xffffff,
    roughness: 0.14,
    metalness: 0.32,
    clearcoat: 1.0,
    envMap,
    envMapIntensity: 1.45,
    side: THREE.DoubleSide,
  });
  // Dedicated single-level panoramic glass material for the 208 m Al Muntaha sky restaurant
  const skyRestaurantGlassMat = new THREE.MeshPhysicalMaterial({
    map: skyTex.dayMap,
    emissiveMap: skyTex.nightMap,
    emissive: new THREE.Color(0xffe6b8),
    emissiveIntensity: 0.0,
    color: 0xffffff,
    roughness: 0.12,
    metalness: 0.34,
    clearcoat: 1.0,
    envMap,
    envMapIntensity: 1.5,
  });
  // Continuous central rear dark-blue glass vertical slot (between the twin white rear spine walls)
  const rearSlotGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0x16324f,
    roughness: 0.12,
    metalness: 0.42,
    clearcoat: 1.0,
    envMap,
    envMapIntensity: 1.2,
  });
  const sailMat = new THREE.MeshStandardMaterial({
    map: sailDayTex,
    color: 0xffffff,
    roughness: 0.46,
    metalness: 0.0,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.20,
    side: THREE.DoubleSide,
  });
  const islandStone = stone(0xd6cbb8, 0.88, 0.04);
  const roofDeckMat = stone(0xd8d3c8, 0.84, 0.04);
  const helipadDeckMat = stone(0x4b6352, 0.78, 0.10);

  // 1. Gently curved causeway bridge (extending ~255 m southeast along -Z)
  const asphaltMat = stone(0x373e47, 0.92, 0.04);
  const parapetMat = stone(0xe5e2da, 0.84, 0.04);
  const bridgeLampMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: new THREE.Color(0xffcf7a),
    emissiveIntensity: 0.0,
    roughness: 0.3,
  });
  // Calibrated to aerial photos: bridge sweeps smoothly from the SE island toward Jumeirah Beach with a gentle ~9.5 m bow toward NE (-X)
  const bridgeSegs = 20;
  for (let i = 0; i < bridgeSegs; i++) {
    const t0 = i / bridgeSegs;
    const t1 = (i + 1) / bridgeSegs;
    const z0 = -34 - t0 * 238;
    const z1 = -34 - t1 * 238;
    const x0 = -Math.sin(t0 * Math.PI) * 9.5;
    const x1 = -Math.sin(t1 * Math.PI) * 9.5;
    const dx = x1 - x0;
    const dz = z1 - z0;
    const len = Math.hypot(dx, dz) + 0.8;
    const segGrp = new THREE.Group();
    segGrp.position.set((x0 + x1) / 2, 3.6, (z0 + z1) / 2);
    segGrp.rotation.y = Math.atan2(dx, dz);
    const girder = new THREE.Mesh(new THREE.BoxGeometry(11.4, 1.2, len), parapetMat);
    girder.position.y = -0.3;
    const road = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.22, len), asphaltMat);
    road.position.y = 0.36;
    const median = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.26, len * 0.7), parapetMat);
    median.position.y = 0.38;
    const curbL = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.05, len), parapetMat);
    curbL.position.set(-5.15, 0.65, 0);
    const curbR = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.05, len), parapetMat);
    curbR.position.set(5.15, 0.65, 0);
    segGrp.add(girder, road, median, curbL, curbR);
    if (i % 2 === 1) {
      for (const sx of [-5.15, 5.15]) {
        const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.48, 6, 6), bridgeLampMat);
        lamp.position.set(sx, 2.2, 0);
        lamp.userData.skipLines = true;
        segGrp.add(lamp);
      }
      cyl(root, islandStone, 1.1, 1.35, 3.6, x0, 0, z0, 8);
    }
    root.add(segGrp);
  }

  // 2. Main hotel volume stops cleanly at y = 210 m (flush with front helipad and rear sky restaurant)
  const baseY = 0.0;
  const bodyTopY = 210.0;
  const steps = 32;

  // Parametric curves (t in [0, 1] maps to y = 0 to 210 m)
  const sailFrontZ = (t: number) => -28.0 - Math.sin(t * Math.PI * 0.92) * 28.0 + t * 18.0;
  const wingEdgeX = (t: number) => 31.5 * Math.pow(1 - t * 0.68, 0.80) + 4.0;
  const wingEdgeZ = (t: number) => -12.0 - Math.sin(t * Math.PI * 0.90) * 14.0 + t * 14.0;
  const spineZ = (t: number) => 22.0 - t * 8.0;
  // Outer half-width of the twin white rear spine walls (broad at base, tapering gracefully upward)
  const pylonOuterX = (t: number) => 11.2 * (1 - t * 0.52) + 2.8;
  const slotHalfX = (t: number) => 3.8 * (1 - t * 0.35);

  // Billowing front sail surface: central white Teflon sail occupies ~66% of arc width (>1/2 visually), flanked by narrow blue-silver suite glass wings
  const buildSailBand = (
    sMin: number,
    sMax: number,
    uSegs: number,
    mat: THREE.Material,
    uvScaleU: number,
    uvScaleV: number,
  ) => {
    const pos: number[] = [];
    const uv: number[] = [];
    const idx: number[] = [];
    for (let iy = 0; iy <= steps; iy++) {
      const t = iy / steps;
      const y = baseY + t * (bodyTopY - baseY);
      const wx = wingEdgeX(t);
      const wz = wingEdgeZ(t);
      const fz = sailFrontZ(t);
      for (let ix = 0; ix <= uSegs; ix++) {
        const u = ix / uSegs;
        const s = sMin + u * (sMax - sMin);
        const px = s * wx;
        const pz = wz + (fz - wz) * Math.cos(s * Math.PI * 0.5);
        pos.push(px, y, pz);
        uv.push(u * uvScaleU, t * uvScaleV);
      }
    }
    for (let iy = 0; iy < steps; iy++) {
      for (let ix = 0; ix < uSegs; ix++) {
        const a = iy * (uSegs + 1) + ix;
        const b = a + 1;
        const c = (iy + 1) * (uSegs + 1) + ix;
        const d = c + 1;
        idx.push(a, c, b, b, c, d);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, mat);
    mesh.userData.keepUv = true;
    mesh.userData.skipLines = true;
    root.add(mesh);
  };

  // Central pure-white Teflon sail (s in [-0.66, +0.66], dominant front visual expanse)
  buildSailBand(-0.66, 0.66, 10, sailMat, 1.0, 1.0);
  // Narrow flanking front suite glass wings (s in [-1.0, -0.66] and [+0.66, +1.0], spacious duplex glazing V=2.8)
  buildSailBand(-1.0, -0.66, 3, wingGlassMat, 0.45, 3.0);
  buildSailBand(0.66, 1.0, 3, wingGlassMat, 0.45, 3.0);

  // Continuous smooth white vertical trim ribs separating the white sail from the flanking glass wings
  for (const sEdge of [-0.66, 0.66]) {
    const ribPts: THREE.Vector3[] = [];
    for (let iy = 0; iy <= 16; iy++) {
      const t = iy / 16;
      ribPts.push(
        new THREE.Vector3(
          sEdge * wingEdgeX(t),
          baseY + t * (bodyTopY - baseY),
          wingEdgeZ(t) + (sailFrontZ(t) - wingEdgeZ(t)) * Math.cos(sEdge * Math.PI * 0.5) - 0.35,
        ),
      );
    }
    const ribCurve = new THREE.CatmullRomCurve3(ribPts, false, "centripetal");
    const ribMesh = new THREE.Mesh(buildTaperedTube(ribCurve, 40, 10, 0.82, 0.68), whiteSteel);
    ribMesh.userData.skipLines = true;
    root.add(ribMesh);
  }

  // 3. y = 210 m flat hotel roof deck (caps the entire V-shaped glass body, flush with helipad and sky restaurant)
  const roofShape = new THREE.Shape();
  const topWX = wingEdgeX(1.0);
  const topWZ = wingEdgeZ(1.0);
  const topFZ = sailFrontZ(1.0);
  const topSZ = spineZ(1.0);
  const topPX = pylonOuterX(1.0);
  roofShape.moveTo(-topPX, topSZ + 2.0);
  roofShape.lineTo(topPX, topSZ + 2.0);
  roofShape.lineTo(topWX, topWZ);
  roofShape.quadraticCurveTo(0, topFZ - 4.0, -topWX, topWZ);
  roofShape.closePath();
  const roofGeo = new THREE.ExtrudeGeometry(roofShape, { depth: 2.2, bevelEnabled: false });
  roofGeo.rotateX(Math.PI / 2);
  const roofDeck = new THREE.Mesh(roofGeo, roofDeckMat);
  roofDeck.position.y = bodyTopY;
  roofDeck.userData.skipLines = true;
  root.add(roofDeck);

  // 4. Left/right V-shaped glass curtain walls (y = 0 to 210 m, duplex glazing V=2.8) + seamless quadratic-Bezier white curved exoskeleton
  const makeExoArchCurve = (side: number) =>
    new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(side * 42.5, 0.0, -15.5),
      new THREE.Vector3(side * 38.0, 168.0, -28.0),
      new THREE.Vector3(side * 1.6, 274.0, 15.0),
    );
  const exoBackPt = (side: number, t: number) =>
    new THREE.Vector3(
      side * (pylonOuterX(t) + 2.6),
      baseY + t * (bodyTopY - baseY),
      spineZ(t) + 2.4,
    );

  for (const side of [-1, 1]) {
    // 4a. Side-wing blue-silver suite curtain walls (bridging the front sail edges and rear white spine walls)
    const wPos: number[] = [];
    const wUv: number[] = [];
    const wIdx: number[] = [];
    for (let iy = 0; iy <= steps; iy++) {
      const t = iy / steps;
      const y = baseY + t * (bodyTopY - baseY);
      const ex = side * wingEdgeX(t);
      const ez = wingEdgeZ(t);
      const sx = side * pylonOuterX(t);
      const sz = spineZ(t);
      wPos.push(ex, y, ez, sx, y, sz);
      wUv.push(0, t * 3.0, 1.35, t * 3.0);
    }
    for (let iy = 0; iy < steps; iy++) {
      const a = iy * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      if (side > 0) wIdx.push(a, c, b, b, c, d);
      else wIdx.push(a, b, c, b, d, c);
    }
    const wGeo = new THREE.BufferGeometry();
    wGeo.setAttribute("position", new THREE.Float32BufferAttribute(wPos, 3));
    wGeo.setAttribute("uv", new THREE.Float32BufferAttribute(wUv, 2));
    wGeo.setIndex(wIdx);
    wGeo.computeVertexNormals();
    const wMesh = new THREE.Mesh(wGeo, wingGlassMat);
    wMesh.userData.keepUv = true;
    wMesh.userData.skipLines = true;
    root.add(wMesh);

    // 4b. Continuous unified tapered white rear twin columns (0 -> 276 m uninterrupted through the roof deck)
    const crownTopY = 276.0;
    const pylonSteps = steps + 12;
    const pPos: number[] = [];
    const pIdx: number[] = [];
    for (let iy = 0; iy <= pylonSteps; iy++) {
      let y: number;
      let xIn: number;
      let xOut: number;
      let zBack: number;
      let zFront: number;
      if (iy <= steps) {
        const t = iy / steps;
        y = baseY + t * (bodyTopY - baseY);
        xIn = side * slotHalfX(t);
        xOut = side * pylonOuterX(t);
        zBack = spineZ(t) + 3.2;
        zFront = spineZ(t) - 3.0;
      } else {
        const u = (iy - steps) / (pylonSteps - steps); // 0 -> 1 maps to y = 210 -> 276 m
        y = bodyTopY + u * (crownTopY - bodyTopY);
        xIn = side * (slotHalfX(1.0) * (1 - u));
        xOut = side * (pylonOuterX(1.0) * (1 - u) + 1.85 * u);
        zBack = (spineZ(1.0) + 3.2) * (1 - u) + 16.4 * u;
        zFront = (spineZ(1.0) - 3.0) * (1 - u) + 13.8 * u;
      }
      pPos.push(
        xIn, y, zBack,
        xOut, y, zBack,
        xOut, y, zFront,
        xIn, y, zFront,
      );
    }
    for (let iy = 0; iy < pylonSteps; iy++) {
      for (let f = 0; f < 4; f++) {
        const fNext = (f + 1) % 4;
        const a = iy * 4 + f;
        const b = iy * 4 + fNext;
        const c = (iy + 1) * 4 + f;
        const d = (iy + 1) * 4 + fNext;
        if (side > 0) pIdx.push(a, b, c, b, d, c);
        else pIdx.push(a, c, b, b, c, d);
      }
    }
    // Cap top face of rear columns (y = 276 m)
    const topBase = pylonSteps * 4;
    if (side > 0) {
      pIdx.push(topBase, topBase + 2, topBase + 1, topBase, topBase + 3, topBase + 2);
    } else {
      pIdx.push(topBase, topBase + 1, topBase + 2, topBase, topBase + 2, topBase + 3);
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute("position", new THREE.Float32BufferAttribute(pPos, 3));
    pGeo.setIndex(pIdx);
    pGeo.computeVertexNormals();
    const pMesh = new THREE.Mesh(pGeo, whiteSteel);
    pMesh.userData.skipLines = true;
    root.add(pMesh);

    // 4c. Seamless single-curve C2 white arched exoskeleton frame (0 -> 270 m, eliminating any kink at 210 m)
    const exoArchCurve = makeExoArchCurve(side);
    const exoArchMesh = new THREE.Mesh(
      buildTaperedTube(exoArchCurve, 64, 14, 1.85, 1.25),
      whiteSteel,
    );
    exoArchMesh.userData.skipLines = true;
    root.add(exoArchMesh);

    // 4d. Giant exterior white V/X diagonal trusses and horizontal tie struts (3 structural tiers anchored cleanly to the main arches)
    const braceLevels = [0.08, 0.38, 0.68, 0.98];
    const frontNodes = braceLevels.map((tk) =>
      sampleCurveAtY(exoArchCurve, baseY + tk * (bodyTopY - baseY)),
    );
    for (let k = 0; k < braceLevels.length; k++) {
      const tk = braceLevels[k];
      const yk = baseY + tk * (bodyTopY - baseY);
      const bodyFront = new THREE.Vector3(side * wingEdgeX(tk), yk, wingEdgeZ(tk));
      addStrut(root, whiteSteel, frontNodes[k], bodyFront, 0.85);
    }
    for (let k = 0; k < braceLevels.length - 1; k++) {
      const ta = braceLevels[k];
      const tb = braceLevels[k + 1];
      const frontA = frontNodes[k];
      const frontB = frontNodes[k + 1];
      const backA = exoBackPt(side, ta);
      const backB = exoBackPt(side, tb);
      addStrut(root, whiteSteel, frontA, backB, 1.15);
      addStrut(root, whiteSteel, backA, frontB, 1.15);
      addStrut(root, whiteSteel, frontB, backB, 0.95);
    }
  }

  // 5. Continuous rear central dark-blue curved glass vertical slot (0 -> 276 m tapering smoothly with the twin white columns to the mast base)
  const slotPos: number[] = [];
  const slotIdx: number[] = [];
  const slotSegs = 8;
  const slotTotalSteps = steps + 12;
  for (let iy = 0; iy <= slotTotalSteps; iy++) {
    let y: number;
    let sx: number;
    let sz: number;
    let bulge: number;
    if (iy <= steps) {
      const t = iy / steps;
      y = baseY + t * (bodyTopY - baseY);
      sx = slotHalfX(t);
      sz = spineZ(t) + 1.8;
      bulge = 2.2;
    } else {
      const u = (iy - steps) / (slotTotalSteps - steps);
      y = bodyTopY + u * (276.0 - bodyTopY);
      sx = slotHalfX(1.0) * (1 - u);
      sz = (spineZ(1.0) + 1.8) * (1 - u) + 15.6 * u;
      bulge = 2.2 * (1 - u);
    }
    for (let ix = 0; ix <= slotSegs; ix++) {
      const u = ix / slotSegs;
      const a = (u - 0.5) * Math.PI;
      const px = Math.sin(a) * sx;
      const pz = sz + Math.cos(a) * bulge;
      slotPos.push(px, y, pz);
    }
  }
  for (let iy = 0; iy < slotTotalSteps; iy++) {
    for (let ix = 0; ix < slotSegs; ix++) {
      const a = iy * (slotSegs + 1) + ix;
      const b = a + 1;
      const c = (iy + 1) * (slotSegs + 1) + ix;
      const d = c + 1;
      slotIdx.push(a, b, c, b, d, c);
    }
  }
  const slotGeo = new THREE.BufferGeometry();
  slotGeo.setAttribute("position", new THREE.Float32BufferAttribute(slotPos, 3));
  slotGeo.setIndex(slotIdx);
  slotGeo.computeVertexNormals();
  const slotMesh = new THREE.Mesh(slotGeo, rearSlotGlassMat);
  slotMesh.userData.skipLines = true;
  root.add(slotMesh);

  // 6. Slender top white steel mast (seated flush atop the unified rear spine at z = +15.1, rising to 321 m)
  cyl(root, whiteSteel, 0.35, 1.55, 47, 0, 274, 15.1, 12);

  // 7. 210 m cantilevered circular helipad (24 m diameter, cantilevered toward -Z flush with the y = 210 m roof)
  const heliY = bodyTopY;
  const heliZ = -26.0;
  cyl(root, whiteSteel, 12.6, 11.8, 1.6, 0, heliY - 1.6, heliZ, 28);
  cyl(root, helipadDeckMat, 11.4, 11.4, 0.35, 0, heliY, heliZ, 28);
  box(root, whiteSteel, 1.0, 0.2, 7.2, -2.5, heliY + 0.32, heliZ);
  box(root, whiteSteel, 1.0, 0.2, 7.2, 2.5, heliY + 0.32, heliZ);
  box(root, whiteSteel, 5.0, 0.2, 1.0, 0, heliY + 0.32, heliZ);
  addStrut(root, whiteSteel, new THREE.Vector3(-6, heliY - 1.2, heliZ + 2), new THREE.Vector3(-8, heliY - 18, -10), 0.75);
  addStrut(root, whiteSteel, new THREE.Vector3(6, heliY - 1.2, heliZ + 2), new THREE.Vector3(8, heliY - 18, -10), 0.75);

  // 8. 208 m sleek airfoil-profile cantilevered Al Muntaha sky restaurant (aligned near the 210 m roof and helipad)
  const skyY = 208.0;
  const skyZ = 18.0;
  // Sleek white airfoil top shell and tapered underside (56 m wide, only 6.4 m tall for a lightweight silhouette)
  box(root, whiteSteel, 56, 1.4, 12.6, 0, skyY + 2.2, skyZ);
  const skyGlassBand = new THREE.Mesh(new THREE.BoxGeometry(53.5, 3.2, 11.4), skyRestaurantGlassMat);
  skyGlassBand.position.set(0, skyY + 0.6, skyZ);
  skyGlassBand.userData.keepUv = true;
  skyGlassBand.userData.skipLines = true;
  root.add(skyGlassBand);
  box(root, whiteSteel, 50, 1.6, 10.6, 0, skyY - 2.6, skyZ);

  // 9. 321 m mast-tip red aviation beacon
  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0xff3b30,
    emissive: new THREE.Color(0xff2d20),
    emissiveIntensity: 0.35,
    roughness: 0.2,
  });
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.95, 8, 6), beaconMat);
  beacon.position.set(0, 321.5, 15.1);
  beacon.userData.skipLines = true;
  root.add(beacon);

  // 10. Night mode: dark-glass suite interior glow + unlit white exoskeleton + restrained blue-violet to warm-gold wash across the Teflon sail
  const sailShowColors = [
    new THREE.Color(0x2563eb), // Deep Persian Gulf royal blue
    new THREE.Color(0x7c3aed), // Arabian twilight violet
    new THREE.Color(0xd97706), // Soft warm champagne gold
    new THREE.Color(0x0284c7), // Clear gulf cyan-blue
  ];
  const sailWashCol = new THREE.Color(0x2563eb);
  let baaAnimTime = 0;

  const updateSailProjection = () => {
    const cycle = (baaAnimTime / 6.5) % sailShowColors.length;
    const i0 = Math.floor(cycle);
    const i1 = (i0 + 1) % sailShowColors.length;
    const f = cycle - i0;
    const smooth = f * f * (3 - 2 * f);
    sailWashCol.copy(sailShowColors[i0]).lerp(sailShowColors[i1], smooth);
    sailMat.emissive.copy(sailWashCol);
    sailMat.emissiveIntensity = 0.34;
  };

  root.userData.setNightMode = (isNight: boolean) => {
    whiteSteel.emissiveIntensity = isNight ? 0.0 : 0.24;
    if (isNight) {
      sailMat.color.setHex(0x243044);
      updateSailProjection();
    } else {
      sailMat.color.setHex(0xffffff);
      sailMat.emissive.setHex(0xffffff);
      sailMat.emissiveIntensity = 0.20;
    }
    wingGlassMat.color.setHex(isNight ? 0x0e1520 : 0xffffff);
    wingGlassMat.emissiveIntensity = isNight ? 1.35 : 0.0;
    wingGlassMat.envMapIntensity = isNight ? 0.12 : 1.45;
    skyRestaurantGlassMat.color.setHex(isNight ? 0x0e1520 : 0xffffff);
    skyRestaurantGlassMat.emissiveIntensity = isNight ? 1.30 : 0.0;
    skyRestaurantGlassMat.envMapIntensity = isNight ? 0.14 : 1.5;
    rearSlotGlassMat.color.setHex(isNight ? 0x0a1320 : 0x16324f);
    rearSlotGlassMat.envMapIntensity = isNight ? 0.12 : 1.2;
    beaconMat.emissiveIntensity = isNight ? 3.5 : 0.35;
    bridgeLampMat.emissiveIntensity = isNight ? 2.4 : 0.0;
  };

  root.userData.updateAnimation = (dt: number, isNight: boolean) => {
    if (!isNight) return;
    baaAnimTime += dt;
    updateSailProjection();
  };

  return root;
}
