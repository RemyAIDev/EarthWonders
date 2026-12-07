import * as THREE from "three";
import { type SurfaceKit } from "../surfaces";
import { box, stone } from "./_shared";

/**
 * Procedurally generate Manhattan clear-sky and skyline environment reflection map
 */
function makeManhattanEnvMap(): THREE.CanvasTexture {
  const w = 512;
  const h = 256;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;
  const grad = g.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0.0, "#153666");
  grad.addColorStop(0.32, "#4a89bf");
  grad.addColorStop(0.49, "#d8edfc");
  grad.addColorStop(0.54, "#607387");
  grad.addColorStop(0.76, "#273547");
  grad.addColorStop(1.0, "#121a24");
  g.fillStyle = grad;
  g.fillRect(0, 0, w, h);

  const sun = g.createRadialGradient(w * 0.3, h * 0.24, 6, w * 0.3, h * 0.24, 110);
  sun.addColorStop(0.0, "rgba(255, 255, 255, 0.94)");
  sun.addColorStop(0.4, "rgba(210, 236, 255, 0.42)");
  sun.addColorStop(1.0, "rgba(210, 236, 255, 0.0)");
  g.fillStyle = sun;
  g.fillRect(0, 0, w, h);

  const tex = new THREE.CanvasTexture(c);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Procedurally generate main tower exterior steel-blue glass curtain-wall day/night textures (crisp cyan-blue panels + horizontal aluminum mullions + dark obsidian starry interior glow at night)
 */
function makeBlueShellTextures(): { dayMap: THREE.CanvasTexture; nightMap: THREE.CanvasTexture } {
  const w = 256;
  const h = 512;
  const dc = document.createElement("canvas");
  dc.width = w;
  dc.height = h;
  const dg = dc.getContext("2d")!;

  const grad = dg.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0.0, "#6fa0bd");
  grad.addColorStop(0.48, "#4c7fa0");
  grad.addColorStop(1.0, "#315b7a");
  dg.fillStyle = grad;
  dg.fillRect(0, 0, w, h);

  // Horizontal floor spandrel mullion bands
  for (let y = 0; y < h; y += 22) {
    dg.fillStyle = "rgba(18, 36, 52, 0.48)";
    dg.fillRect(0, y, w, 2.6);
    dg.fillStyle = "rgba(215, 238, 252, 0.28)";
    dg.fillRect(0, y + 2.6, w, 1.4);
  }
  // Vertical curtain-wall mullions
  for (let x = 0; x < w; x += 28) {
    dg.fillStyle = x % 84 === 0 ? "rgba(225, 240, 252, 0.42)" : "rgba(185, 218, 238, 0.22)";
    dg.fillRect(x, 0, x % 84 === 0 ? 2.2 : 1.2, h);
  }

  const nc = document.createElement("canvas");
  nc.width = w;
  nc.height = h;
  const ng = nc.getContext("2d")!;
  ng.fillStyle = "#000000";
  ng.fillRect(0, 0, w, h);

  const rows = Math.floor(h / 22);
  for (let r = 0; r < rows; r++) {
    const y = r * 22 + 6;
    for (let c = 0; c < 9; c++) {
      const hash = (r * 31 + c * 17 + r * c * 5) % 29;
      if (hash > 5) continue;
      const isCyan = hash === 0;
      const alpha = 0.52 + (hash % 3) * 0.18;
      ng.fillStyle = isCyan
        ? `rgba(110, 236, 255, ${alpha.toFixed(2)})`
        : `rgba(255, 224, 168, ${alpha.toFixed(2)})`;
      ng.fillRect(c * 28 + 5, y, hash % 2 === 0 ? 16 : 10, 9);
    }
  }

  const dayMap = new THREE.CanvasTexture(dc);
  dayMap.wrapS = THREE.RepeatWrapping;
  dayMap.wrapT = THREE.RepeatWrapping;
  dayMap.colorSpace = THREE.SRGBColorSpace;

  const nightMap = new THREE.CanvasTexture(nc);
  nightMap.wrapS = THREE.RepeatWrapping;
  nightMap.wrapT = THREE.RepeatWrapping;
  nightMap.colorSpace = THREE.SRGBColorSpace;
  return { dayMap, nightMap };
}

/**
 * Procedurally generate recessed arched atrium silver-grid curtain-wall texture (dense silver-framed dark blue window grid in the central arch)
 */
function makeAtriumGridTextures(): { dayMap: THREE.CanvasTexture; nightMap: THREE.CanvasTexture } {
  const sz = 512;
  const dc = document.createElement("canvas");
  dc.width = sz;
  dc.height = sz;
  const dg = dc.getContext("2d")!;

  dg.fillStyle = "#c8d2dc";
  dg.fillRect(0, 0, sz, sz);

  const rows = 20;
  const cols = 14;
  const rh = sz / rows;
  const cw = sz / cols;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const tone = (r + c * 3) % 5 === 0 ? "#46637c" : "#2b4258";
      dg.fillStyle = tone;
      dg.fillRect(c * cw + 4, r * rh + 4, cw - 8, rh - 8);
    }
  }

  const nc = document.createElement("canvas");
  nc.width = sz;
  nc.height = sz;
  const ng = nc.getContext("2d")!;
  ng.fillStyle = "#000000";
  ng.fillRect(0, 0, sz, sz);

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const hash = (r * 23 + c * 13 + r * c * 7) % 23;
      if (hash > 4) continue;
      const isCyan = hash === 0;
      const alpha = 0.55 + (hash % 3) * 0.16;
      ng.fillStyle = isCyan
        ? `rgba(110, 232, 255, ${alpha.toFixed(2)})`
        : `rgba(255, 222, 160, ${alpha.toFixed(2)})`;
      ng.fillRect(c * cw + 5, r * rh + 5, cw - 10, rh - 10);
    }
  }

  const dayMap = new THREE.CanvasTexture(dc);
  dayMap.wrapS = THREE.RepeatWrapping;
  dayMap.wrapT = THREE.RepeatWrapping;
  dayMap.colorSpace = THREE.SRGBColorSpace;

  const nightMap = new THREE.CanvasTexture(nc);
  nightMap.wrapS = THREE.RepeatWrapping;
  nightMap.wrapT = THREE.RepeatWrapping;
  nightMap.colorSpace = THREE.SRGBColorSpace;
  return { dayMap, nightMap };
}

/**
 * Procedurally generate lower 3-tier stepped 200 Park Ave warm beige-gray stone podium window texture
 */
function makePodiumStoneTextures(): { dayMap: THREE.CanvasTexture; nightMap: THREE.CanvasTexture } {
  const w = 256;
  const h = 128;
  const dc = document.createElement("canvas");
  dc.width = w;
  dc.height = h;
  const dg = dc.getContext("2d")!;
  dg.fillStyle = "#c9c0b2";
  dg.fillRect(0, 0, w, h);

  const rows = 5;
  const cols = 16;
  const rh = h / rows;
  const cw = w / cols;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      dg.fillStyle = "#2b323b";
      dg.fillRect(c * cw + 3.2, r * rh + 4.5, cw - 6.4, rh - 9.0);
    }
    // Horizontal stone floor course lines
    dg.fillStyle = "rgba(255, 250, 240, 0.35)";
    dg.fillRect(0, r * rh, w, 1.5);
  }

  const nc = document.createElement("canvas");
  nc.width = w;
  nc.height = h;
  const ng = nc.getContext("2d")!;
  ng.fillStyle = "#000000";
  ng.fillRect(0, 0, w, h);

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const hash = (r * 19 + c * 11) % 17;
      if (hash > 4) continue;
      ng.fillStyle = "rgba(255, 224, 165, 0.80)";
      ng.fillRect(c * cw + 3.8, r * rh + 5.2, cw - 7.6, rh - 10.4);
    }
  }

  const dayMap = new THREE.CanvasTexture(dc);
  dayMap.wrapS = THREE.RepeatWrapping;
  dayMap.wrapT = THREE.RepeatWrapping;
  dayMap.colorSpace = THREE.SRGBColorSpace;

  const nightMap = new THREE.CanvasTexture(nc);
  nightMap.wrapS = THREE.RepeatWrapping;
  nightMap.wrapT = THREE.RepeatWrapping;
  nightMap.colorSpace = THREE.SRGBColorSpace;
  return { dayMap, nightMap };
}

/** Build a chamfered octagonal prism with meter-scaled normalized UVs */
function makeOctagonPrism(w: number, d: number, h: number, chamfer = 10, uvScale = 24): THREE.BufferGeometry {
  const hw = w / 2;
  const hd = d / 2;
  const c = Math.min(chamfer, hw * 0.38, hd * 0.38);
  const shape = new THREE.Shape();
  shape.moveTo(-hw + c, -hd);
  shape.lineTo(hw - c, -hd);
  shape.lineTo(hw, -hd + c);
  shape.lineTo(hw, hd - c);
  shape.lineTo(hw - c, hd);
  shape.lineTo(-hw + c, hd);
  shape.lineTo(-hw, hd - c);
  shape.lineTo(-hw, -hd + c);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false });
  geo.rotateX(-Math.PI / 2);
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, uv.getX(i) / uvScale, uv.getY(i) / uvScale);
  }
  uv.needsUpdate = true;
  return geo;
}

/** Normalize ExtrudeGeometry UVs to meter scale */
function normalizeMetricUV(geo: THREE.BufferGeometry, tileMeters = 36): void {
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, uv.getX(i) / tileMeters, uv.getY(i) / tileMeters);
  }
  uv.needsUpdate = true;
}

/** Build a directional structural diagonal brace strut with given thickness */
function addStrut(
  parent: THREE.Object3D,
  mat: THREE.Material,
  a: THREE.Vector3,
  b: THREE.Vector3,
  radius: number,
): void {
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = dir.length();
  if (len < 0.05) return;
  const mid = new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5);
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, len, 8), mat);
  mesh.position.copy(mid);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  mesh.userData.skipLines = true;
  parent.add(mesh);
}

/**
 * Build the 3D Avengers 'A' emblem with backlit glowing ring matching reference imagery
 * Key requirement: at night, both the 'A' body and the ring behind it must glow brightly together!
 */
function buildAvengersLogo(
  bezelMat: THREE.Material,
  ringGlowMat: THREE.Material,
  letterGlowMat: THREE.Material,
  contourGlowMat: THREE.Material,
): THREE.Group {
  const g = new THREE.Group();

  // 1. Dark metallic 3D beveled outer frame behind the 'A' + inset cyan-blue glowing ring + bright cyan-white edge rim
  const ringOuterR = 16.5;
  const ringInnerR = 12.2;
  const makeRingShape = (rOut: number, rIn: number) => {
    const s = new THREE.Shape();
    const startA = -0.18;
    const endA = Math.PI * 2 - 0.52;
    s.absarc(0, 0, rOut, startA, endA, false);
    s.absarc(0, 0, rIn, endA, startA, true);
    s.closePath();
    return s;
  };

  // Dark metallic 3D beveled outer frame (z = 0..1.6)
  const bezelGeo = new THREE.ExtrudeGeometry(makeRingShape(ringOuterR + 1.25, ringInnerR - 1.05), {
    depth: 1.45,
    bevelEnabled: true,
    bevelThickness: 0.35,
    bevelSize: 0.35,
    bevelSegments: 2,
    curveSegments: 40,
  });
  const bezelMesh = new THREE.Mesh(bezelGeo, bezelMat);
  bezelMesh.userData.skipLines = true;
  g.add(bezelMesh);

  // Inset glowing ring body (z = 1.25..2.35, soft deep cyan-blue face glow)
  const ringGlowGeo = new THREE.ExtrudeGeometry(makeRingShape(ringOuterR, ringInnerR), {
    depth: 1.1,
    bevelEnabled: false,
    curveSegments: 40,
  });
  const ringGlowMesh = new THREE.Mesh(ringGlowGeo, ringGlowMat);
  ringGlowMesh.position.z = 1.25;
  ringGlowMesh.userData.skipLines = true;
  g.add(ringGlowMesh);

  // Bright cyan-white inner and outer glowing ring outline rims (z = 2.15..2.65)
  for (const [rOut, rIn] of [
    [ringOuterR + 0.18, ringOuterR - 0.55],
    [ringInnerR + 0.55, ringInnerR - 0.18],
  ]) {
    const edgeGeo = new THREE.ExtrudeGeometry(makeRingShape(rOut, rIn), {
      depth: 0.5,
      bevelEnabled: false,
      curveSegments: 40,
    });
    const edgeMesh = new THREE.Mesh(edgeGeo, contourGlowMat);
    edgeMesh.position.z = 2.15;
    edgeMesh.userData.skipLines = true;
    g.add(edgeMesh);
  }

  // 2. Classic italicized 3D Avengers 'A' with arrow crossbar: dark metallic beveled frame + inset glowing face + bright cyan-white outline
  const aShape = new THREE.Shape();
  aShape.moveTo(-14.2, -16.5);
  aShape.lineTo(-9.2, -16.5);
  aShape.lineTo(3.2, 11.2);
  aShape.lineTo(3.2, -13.2);
  aShape.lineTo(8.2, -13.2);
  aShape.lineTo(8.2, 18.8);
  aShape.lineTo(2.4, 18.8);
  aShape.closePath();

  // Precision CNC crisp-corner 3-layer stack: dark metal 45-deg beveled casing -> uniform-width bright cyan-white outline -> inset glowing face
  const addSharpLayeredShape = (shape: THREE.Shape, zBase: number) => {
    // 1) Outer dark metallic 45-deg beveled casing
    const bezelGeo = new THREE.ExtrudeGeometry(shape, {
      depth: 1.75,
      bevelEnabled: true,
      bevelThickness: 0.32,
      bevelSize: 0.82,
      bevelSegments: 1,
    });
    const bezelMesh = new THREE.Mesh(bezelGeo, bezelMat);
    bezelMesh.position.z = zBase;
    bezelMesh.userData.skipLines = true;
    g.add(bezelMesh);

    // 2) Middle uniform-width crisp bright cyan-white outline frame (parallel to every straight edge and sharp corner)
    const rimGeo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.42,
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.38,
      bevelSegments: 1,
    });
    const rimMesh = new THREE.Mesh(rimGeo, contourGlowMat);
    rimMesh.position.z = zBase + 1.82;
    rimMesh.userData.skipLines = true;
    g.add(rimMesh);

    // 3) Front inset deep cyan-blue glowing face (protruding 0.14 m to reveal a crisp 0.38 m bright outline rim)
    const faceGeo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.18,
      bevelEnabled: false,
    });
    const faceMesh = new THREE.Mesh(faceGeo, letterGlowMat);
    faceMesh.position.z = zBase + 2.26;
    faceMesh.userData.skipLines = true;
    g.add(faceMesh);
  };

  addSharpLayeredShape(aShape, 2.2);

  // Signature right-pointing arrow crossbar of the 'A' (using the same 3-layer crisp-edge stack)
  const arrowShape = new THREE.Shape();
  arrowShape.moveTo(-5.8, -5.6);
  arrowShape.lineTo(4.2, -5.6);
  arrowShape.lineTo(4.2, -8.4);
  arrowShape.lineTo(10.8, -3.4);
  arrowShape.lineTo(4.2, 1.6);
  arrowShape.lineTo(4.2, -1.2);
  arrowShape.lineTo(-4.0, -1.2);
  arrowShape.closePath();

  addSharpLayeredShape(arrowShape, 2.25);

  return g;
}

/**
 * Avengers Tower (200 Park Avenue, Manhattan, New York)
 * Reconstructed to match reference imagery (~350 m total height):
 * 1. Lower 3-tier stepped warm beige-gray stone podium (regular rectangular windows + dark flat roof decks, flush with terrain)
 * 2. Iconic arched blue-silver glass main shaft: tall steel-blue left facade, recessed parabolic arched silver-grid atrium, diagonal brushed-titanium right spine
 * 3. Cantilevered semicircular Quinjet landing pad at 240 m + cantilevered forward-leaning Avengers penthouse with exposed V/X trusses + rooftop solar grid
 * 4. Double-sided giant 3D Avengers 'A' + glowing ring emblem (both 'A' and ring illuminate brightly at night)
 * 5. Asymmetric stepped blade crown on the left rising to 350 m
 */
export function createAvengersTower(_kit: SurfaceKit): THREE.Group {
  const root = new THREE.Group();
  root.name = "avengerstower";

  const envMap = makeManhattanEnvMap();
  const blueShellTex = makeBlueShellTextures();
  const atriumTex = makeAtriumGridTextures();
  const podiumTex = makePodiumStoneTextures();

  // Material system: crisp daytime metal/glass; nighttime follows dark obsidian interior window-glow standard (no external floodwash)
  const podiumStoneMat = new THREE.MeshStandardMaterial({
    map: podiumTex.dayMap,
    emissiveMap: podiumTex.nightMap,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.0,
    roughness: 0.78,
    metalness: 0.08,
  });
  const podiumRoofMat = stone(0x1f242b, 0.88, 0.06);
  const podiumCorniceMat = stone(0xe6e2d8, 0.65, 0.08);

  const blueGlassMat = new THREE.MeshPhysicalMaterial({
    map: blueShellTex.dayMap,
    emissiveMap: blueShellTex.nightMap,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.0,
    color: 0xffffff,
    roughness: 0.14,
    metalness: 0.36,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    envMap,
    envMapIntensity: 1.45,
  });

  const atriumGlassMat = new THREE.MeshPhysicalMaterial({
    map: atriumTex.dayMap,
    emissiveMap: atriumTex.nightMap,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.0,
    color: 0xffffff,
    roughness: 0.18,
    metalness: 0.32,
    clearcoat: 0.85,
    envMap,
    envMapIntensity: 1.3,
  });

  const brushedSilverMat = new THREE.MeshPhysicalMaterial({
    color: 0xd9e1ea,
    roughness: 0.24,
    metalness: 0.78,
    clearcoat: 0.45,
    envMap,
    envMapIntensity: 1.35,
  });

  const darkTrimMat = new THREE.MeshStandardMaterial({
    color: 0x1b222c,
    roughness: 0.36,
    metalness: 0.62,
  });

  const loungeGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0x20354b,
    emissive: new THREE.Color(0xffd28a),
    emissiveIntensity: 0.0,
    roughness: 0.12,
    metalness: 0.38,
    clearcoat: 1.0,
    envMap,
    envMapIntensity: 1.4,
  });

  const padDeckMat = stone(0x2c3440, 0.72, 0.22);

  // Dedicated emissive materials for the 'A' and backing ring (icy blue metallic sheen by day, vivid self-illumination at night)
  const logoRingGlowMat = new THREE.MeshStandardMaterial({
    color: 0xdcebf7,
    emissive: new THREE.Color(0x38d8ff),
    emissiveIntensity: 0.25,
    roughness: 0.18,
    metalness: 0.45,
  });
  const logoLetterGlowMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: new THREE.Color(0x0ea5e9),
    emissiveIntensity: 0.28,
    roughness: 0.18,
    metalness: 0.38,
  });
  const logoContourGlowMat = new THREE.MeshStandardMaterial({
    color: 0xf0fdff,
    emissive: new THREE.Color(0xa5f3fc),
    emissiveIntensity: 0.45,
    roughness: 0.12,
    metalness: 0.18,
  });
  const padGlowMat = new THREE.MeshStandardMaterial({
    color: 0x8be9ff,
    emissive: new THREE.Color(0x2cd8ff),
    emissiveIntensity: 0.35,
    roughness: 0.2,
    metalness: 0.2,
  });

  // =========================================================================
  // 1. Lower 3-tier stepped 200 Park Avenue warm beige-gray stone podium (y = 0 to 52 m, flush with terrain)
  // =========================================================================
  const addPodiumTier = (w: number, d: number, y0: number, h: number, chamfer: number, xOff = 0) => {
    const body = new THREE.Mesh(makeOctagonPrism(w, d, h, chamfer, 20), podiumStoneMat);
    body.position.set(xOff, y0, 0);
    body.userData.keepUv = true;
    body.userData.skipLines = true;
    root.add(body);

    // Top white cornice coping + dark flat roof terrace
    const cornice = new THREE.Mesh(makeOctagonPrism(w + 1.2, d + 1.2, 1.1, chamfer, 20), podiumCorniceMat);
    cornice.position.set(xOff, y0 + h, 0);
    cornice.userData.skipLines = true;
    root.add(cornice);

    const roof = new THREE.Mesh(makeOctagonPrism(w - 1.2, d - 1.2, 0.35, chamfer, 20), podiumRoofMat);
    roof.position.set(xOff, y0 + h + 0.9, 0);
    roof.userData.skipLines = true;
    root.add(roof);
  };

  // Tier 1 widest podium base (y = 0 to 14 m)
  addPodiumTier(96, 56, 0, 14, 10, 2);
  // Tier 2 middle setback (y = 14 to 26 m)
  addPodiumTier(84, 48, 14, 12, 10, 0);
  // Tier 3 tall octagonal upper podium (y = 26 to 52 m)
  addPodiumTier(74, 42, 26, 26, 11, -1);

  // =========================================================================
  // 2. Signature arched blue-silver glass main tower shaft (y = 52 to 244 m)
  //    Tall steel-blue left facade + recessed parabolic arched grid curtain wall + diagonal brushed-titanium right spine
  // =========================================================================
  // 2a. Outer steel-blue glass curved main shell (solid left shaft + smooth arch crowning the central atrium, 32 m thick)
  const shellShape = new THREE.Shape();
  shellShape.moveTo(-34, 52);
  shellShape.lineTo(-17, 52);
  // Parabolic left/top arch profile for the central recessed window (climbing from y=52, x=-17 to y=158, x=-15, sweeping to x=+22, y=236)
  shellShape.bezierCurveTo(-18, 138, -14, 212, 20, 236);
  shellShape.lineTo(34, 240);
  shellShape.lineTo(34, 244);
  shellShape.lineTo(-34, 244);
  shellShape.closePath();

  const shellGeo = new THREE.ExtrudeGeometry(shellShape, {
    depth: 32,
    bevelEnabled: false,
    curveSegments: 36,
  });
  shellGeo.translate(0, 0, -16);
  normalizeMetricUV(shellGeo, 34);
  const shellMesh = new THREE.Mesh(shellGeo, blueGlassMat);
  shellMesh.userData.keepUv = true;
  shellMesh.userData.skipLines = true;
  root.add(shellMesh);

  // 2b. Central recessed arched silver-grid dark-blue glass atrium (28 m thick, recessed 2 m for strong depth shadows)
  const atriumShape = new THREE.Shape();
  atriumShape.moveTo(-18.5, 52);
  atriumShape.lineTo(25.5, 52);
  // Right diagonal taper up to the arch crown
  atriumShape.bezierCurveTo(22, 118, 10, 184, -3, 224);
  // Follow the arch curve back down the left side
  atriumShape.bezierCurveTo(-14, 198, -18.5, 138, -18.5, 52);
  atriumShape.closePath();

  const atriumGeo = new THREE.ExtrudeGeometry(atriumShape, {
    depth: 28,
    bevelEnabled: false,
    curveSegments: 32,
  });
  atriumGeo.translate(0, 0, -14);
  normalizeMetricUV(atriumGeo, 28);
  const atriumMesh = new THREE.Mesh(atriumGeo, atriumGlassMat);
  atriumMesh.userData.keepUv = true;
  atriumMesh.userData.skipLines = true;
  root.add(atriumMesh);

  // 2c. Right diagonal glass wing core and twin brushed-titanium arched spines (sweeping from right base x=31, y=52 up to the cantilevered deck)
  const rightSpineShape = new THREE.Shape();
  rightSpineShape.moveTo(23, 52);
  rightSpineShape.lineTo(31, 52);
  rightSpineShape.bezierCurveTo(25, 118, 17, 178, 11, 228);
  rightSpineShape.lineTo(3, 224);
  rightSpineShape.bezierCurveTo(10, 174, 18, 118, 23, 52);
  rightSpineShape.closePath();

  const rightSpineGeo = new THREE.ExtrudeGeometry(rightSpineShape, {
    depth: 30,
    bevelEnabled: false,
    curveSegments: 28,
  });
  rightSpineGeo.translate(0, 0, -15);
  normalizeMetricUV(rightSpineGeo, 34);
  const rightSpineMesh = new THREE.Mesh(rightSpineGeo, blueGlassMat);
  rightSpineMesh.userData.keepUv = true;
  rightSpineMesh.userData.skipLines = true;
  root.add(rightSpineMesh);

  // Prominent brushed-titanium trim strips framing the central arch and right diagonal spine (both sides)
  for (const sideZ of [-15.8, 15.8]) {
    const archCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-17.2, 52, sideZ),
      new THREE.Vector3(-16.8, 128, sideZ),
      new THREE.Vector3(-10.5, 192, sideZ),
      new THREE.Vector3(6.0, 228, sideZ),
      new THREE.Vector3(34.0, 240, sideZ),
    ]);
    const archTrim = new THREE.Mesh(new THREE.TubeGeometry(archCurve, 40, 1.45, 10, false), brushedSilverMat);
    archTrim.userData.skipLines = true;
    root.add(archTrim);

    // Right diagonal brushed-titanium main spine (slightly flared base resting on the podium roof)
    const diagCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(29.5, 52, sideZ * 0.96),
      new THREE.Vector3(23.5, 118, sideZ * 0.96),
      new THREE.Vector3(15.5, 180, sideZ * 0.96),
      new THREE.Vector3(9.5, 228, sideZ * 0.96),
    ]);
    const diagTrim = new THREE.Mesh(new THREE.TubeGeometry(diagCurve, 32, 1.85, 10, false), brushedSilverMat);
    diagTrim.userData.skipLines = true;
    root.add(diagTrim);
  }

  // Left rounded-corner vertical edge trim and crisp horizontal metallic belt courses
  for (const ly of [104, 156, 206, 240]) {
    box(root, brushedSilverMat, 18, 1.3, 32.8, -25.5, ly, 0);
  }

  // =========================================================================
  // 3. Cantilevered semicircular Quinjet landing pad at 240 m (slender sweeping circular deck)
  // =========================================================================
  const makeLandingPadShape = (extra = 0) => {
    const s = new THREE.Shape();
    const r = 13.8 + extra;
    s.moveTo(-26, -(16.0 + extra));
    s.lineTo(44, -r);
    s.absarc(44, 0, r, -Math.PI / 2, Math.PI / 2, false);
    s.lineTo(-26, 16.0 + extra);
    s.closePath();
    return s;
  };
  const padRimGeo = new THREE.ExtrudeGeometry(makeLandingPadShape(1.4), {
    depth: 2.6,
    bevelEnabled: false,
    curveSegments: 36,
  });
  padRimGeo.rotateX(Math.PI / 2);
  const padRimMesh = new THREE.Mesh(padRimGeo, brushedSilverMat);
  padRimMesh.position.set(0, 241.6, 0);
  padRimMesh.userData.skipLines = true;
  root.add(padRimMesh);

  const padDeckGeo = new THREE.ExtrudeGeometry(makeLandingPadShape(0), {
    depth: 1.0,
    bevelEnabled: false,
    curveSegments: 36,
  });
  padDeckGeo.rotateX(Math.PI / 2);
  const padDeckMesh = new THREE.Mesh(padDeckGeo, padDeckMat);
  padDeckMesh.position.set(0, 242.5, 0);
  padDeckMesh.userData.skipLines = true;
  root.add(padDeckMesh);

  // Circular landing pad target ring and curved perimeter guide-light strip
  const padRing = new THREE.Mesh(new THREE.RingGeometry(8.6, 10.0, 36), padGlowMat);
  padRing.rotation.x = -Math.PI / 2;
  padRing.position.set(42, 242.65, 0);
  padRing.userData.skipLines = true;
  root.add(padRing);

  const padArcGlow = new THREE.Mesh(new THREE.TorusGeometry(14.8, 0.42, 8, 32, Math.PI), padGlowMat);
  padArcGlow.rotation.x = Math.PI / 2;
  padArcGlow.rotation.z = -Math.PI / 2;
  padArcGlow.position.set(44, 241.2, 0);
  padArcGlow.userData.skipLines = true;
  root.add(padArcGlow);

  // =========================================================================
  // 4. Cantilevered forward-leaning Avengers panoramic lounge (244 to 282 m) + exposed diagonal trusses + rooftop solar grid
  // =========================================================================
  // Solid left main shaft segment (y = 244 to 282 m, supporting the giant 'A' emblem and blade crown above)
  const upperTowerBase = box(root, blueGlassMat, 36, 38, 31, -16, 244, 0);
  upperTowerBase.userData.keepUv = true;

  // Right forward-leaning cantilevered panoramic lounge (y = 256 to 282 m, open underneath for hangar/pad clearance)
  const loungeShape = new THREE.Shape();
  loungeShape.moveTo(0, 256);
  loungeShape.lineTo(31, 256);
  loungeShape.lineTo(37, 279);
  loungeShape.lineTo(35, 282);
  loungeShape.lineTo(0, 282);
  loungeShape.closePath();
  const loungeGeo = new THREE.ExtrudeGeometry(loungeShape, { depth: 28, bevelEnabled: false });
  loungeGeo.translate(0, 0, -14);
  const loungeMesh = new THREE.Mesh(loungeGeo, loungeGlassMat);
  loungeMesh.userData.skipLines = true;
  root.add(loungeMesh);

  // Upper/lower silver horizontal structural frames of the cantilevered lounge (keeping floor-to-ceiling glazing clear and unobstructed)
  box(root, brushedSilverMat, 72, 2.2, 31.6, 1, 280.8, 0);
  box(root, brushedSilverMat, 38, 2.0, 29.6, 16, 255.2, 0);

  // Exposed diagonal V/X steel trusses between the lounge and landing pad (open lattice to the right of the 'A')
  for (const sideZ of [-14.2, 14.2]) {
    addStrut(root, brushedSilverMat, new THREE.Vector3(2, 243, sideZ), new THREE.Vector3(12, 256, sideZ), 0.72);
    addStrut(root, brushedSilverMat, new THREE.Vector3(12, 243, sideZ), new THREE.Vector3(2, 256, sideZ), 0.72);
    addStrut(root, brushedSilverMat, new THREE.Vector3(12, 243, sideZ), new THREE.Vector3(24, 256, sideZ), 0.72);
    addStrut(root, brushedSilverMat, new THREE.Vector3(2, 257, sideZ), new THREE.Vector3(14, 280, sideZ), 0.85);
    addStrut(root, brushedSilverMat, new THREE.Vector3(14, 257, sideZ), new THREE.Vector3(26, 280, sideZ), 0.85);
    addStrut(root, brushedSilverMat, new THREE.Vector3(26, 257, sideZ), new THREE.Vector3(34, 279, sideZ), 0.85);
  }

  // Black solar/skylight array on the 282 m lounge flat roof
  box(root, darkTrimMat, 30, 0.9, 23, 17, 283.0, 0);

  // =========================================================================
  // 5. Asymmetric stepped blade crown on the left (282 to 352 m: steel-blue glass body + stepped brushed-titanium right spine)
  // =========================================================================
  const crownShape = new THREE.Shape();
  crownShape.moveTo(-34, 282);
  crownShape.lineTo(-2, 282);
  crownShape.lineTo(-8, 298);
  crownShape.lineTo(-11, 302);
  crownShape.lineTo(-16, 326);
  crownShape.lineTo(-21, 352);
  crownShape.lineTo(-34, 352);
  crownShape.closePath();

  const crownGeo = new THREE.ExtrudeGeometry(crownShape, { depth: 27, bevelEnabled: false });
  crownGeo.translate(0, 0, -13.5);
  normalizeMetricUV(crownGeo, 34);
  const crownMesh = new THREE.Mesh(crownGeo, blueGlassMat);
  crownMesh.userData.keepUv = true;
  crownMesh.userData.skipLines = true;
  root.add(crownMesh);

  // Stepped diagonal silver metallic spine and top coping along the right edge of the blade crown
  const crownSpineShape = new THREE.Shape();
  crownSpineShape.moveTo(-4.5, 282);
  crownSpineShape.lineTo(0.5, 282);
  crownSpineShape.lineTo(-6.5, 301);
  crownSpineShape.lineTo(-13.5, 327);
  crownSpineShape.lineTo(-18.5, 352);
  crownSpineShape.lineTo(-22.5, 352);
  crownSpineShape.lineTo(-17.5, 326);
  crownSpineShape.lineTo(-10.5, 300);
  crownSpineShape.closePath();

  const crownSpineGeo = new THREE.ExtrudeGeometry(crownSpineShape, { depth: 28.4, bevelEnabled: false });
  crownSpineGeo.translate(0, 0, -14.2);
  const crownSpineMesh = new THREE.Mesh(crownSpineGeo, brushedSilverMat);
  crownSpineMesh.userData.skipLines = true;
  root.add(crownSpineMesh);

  // Crown cap silver trim and red aviation obstruction beacons
  box(root, brushedSilverMat, 16, 1.2, 28.2, -26.5, 352, 0);
  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0xff3b30,
    emissive: new THREE.Color(0xff2d20),
    emissiveIntensity: 0.35,
    roughness: 0.2,
  });
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(1.1, 8, 6), beaconMat);
  beacon.position.set(-28, 354.5, 0);
  beacon.userData.skipLines = true;
  root.add(beacon);

  // =========================================================================
  // 6. Double-sided giant 3D Avengers 'A' + glowing ring emblem (mounted high at y = 263 m)
  // =========================================================================
  const logoFront = buildAvengersLogo(darkTrimMat, logoRingGlowMat, logoLetterGlowMat, logoContourGlowMat);
  logoFront.position.set(-14.5, 263.5, -15.6);
  logoFront.rotation.y = Math.PI;
  root.add(logoFront);

  const logoBack = buildAvengersLogo(darkTrimMat, logoRingGlowMat, logoLetterGlowMat, logoContourGlowMat);
  logoBack.position.set(-14.5, 263.5, 15.6);
  root.add(logoBack);

  // =========================================================================
  // 7. Night mode: dark obsidian glass with interior window glow + bright Avengers 'A' and ring + landing pad guide ring
  // =========================================================================
  root.userData.setNightMode = (isNight: boolean) => {
    // Darken glass and stone tower exterior so interior window-glow maps dominate without external floodlight wash
    blueGlassMat.color.setHex(isNight ? 0x0d1520 : 0xffffff);
    blueGlassMat.emissiveIntensity = isNight ? 1.35 : 0.0;
    blueGlassMat.envMapIntensity = isNight ? 0.12 : 1.45;

    atriumGlassMat.color.setHex(isNight ? 0x0c131d : 0xffffff);
    atriumGlassMat.emissiveIntensity = isNight ? 1.30 : 0.0;
    atriumGlassMat.envMapIntensity = isNight ? 0.12 : 1.3;

    podiumStoneMat.color.setHex(isNight ? 0x1d2026 : 0xffffff);
    podiumStoneMat.emissiveIntensity = isNight ? 1.25 : 0.0;

    brushedSilverMat.color.setHex(isNight ? 0x3b4654 : 0xd9e1ea);
    brushedSilverMat.envMapIntensity = isNight ? 0.16 : 1.35;

    // Warm gold interior glow for the cantilevered Avengers panoramic lounge
    loungeGlassMat.color.setHex(isNight ? 0x162230 : 0x20354b);
    loungeGlassMat.emissiveIntensity = isNight ? 0.95 : 0.0;
    loungeGlassMat.envMapIntensity = isNight ? 0.15 : 1.4;

    // Signature night highlight: both the 'A' body and backing ring illuminate brightly together
    // Soften face glow slightly while keeping edge rims vivid to emphasize the dark metallic beveled frame
    logoRingGlowMat.emissiveIntensity = isNight ? 1.55 : 0.22;
    logoLetterGlowMat.emissiveIntensity = isNight ? 1.65 : 0.28;
    logoContourGlowMat.emissiveIntensity = isNight ? 3.2 : 0.45;

    // Landing pad guide ring and rooftop red aviation beacons
    padGlowMat.emissiveIntensity = isNight ? 2.1 : 0.35;
    beaconMat.emissiveIntensity = isNight ? 3.5 : 0.35;
  };

  return root;
}
