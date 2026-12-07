import * as THREE from "three";
import { type SurfaceKit } from "../surfaces";

function makeSvalbardConcreteTexture(): THREE.CanvasTexture {
  const w = 512;
  const h = 512;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;

  g.fillStyle = "#cfd6df";
  g.fillRect(0, 0, w, h);

  let seed = 782380;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 3600; i++) {
    const rx = rand() * w;
    const ry = rand() * h;
    const alpha = rand() * 0.08;
    g.fillStyle = rand() > 0.5 ? `rgba(255, 255, 255, ${alpha})` : `rgba(30, 41, 59, ${alpha})`;
    g.fillRect(rx, ry, 1.5, 1.5);
  }

  const rows = 8;
  const rh = h / rows;
  for (let r = 0; r < rows; r++) {
    const y = r * rh;
    g.fillStyle = "rgba(71, 85, 105, 0.45)";
    g.fillRect(0, y, w, 2);
    g.fillStyle = "rgba(255, 255, 255, 0.55)";
    g.fillRect(0, y + 2, w, 1);

    for (let x = 32; x < w; x += 64) {
      g.beginPath();
      g.arc(x, y + rh / 2, 3.5, 0, Math.PI * 2);
      g.fillStyle = "rgba(51, 65, 85, 0.55)";
      g.fill();
      g.beginPath();
      g.arc(x, y + rh / 2, 1.5, 0, Math.PI * 2);
      g.fillStyle = "rgba(15, 23, 42, 0.80)";
      g.fill();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1.5, 3.0);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Procedurally generates the 'Perpetual Repercussion' mirrored stainless-steel and aurora prism facade texture (silver-blue facets by day, cyan-teal aurora glow by night). */
function makePerpetualRepercussionTexture(isNight: boolean): THREE.CanvasTexture {
  const w = 512;
  const h = 512;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;

  g.fillStyle = isNight ? "#0b2533" : "#b8d6e8";
  g.fillRect(0, 0, w, h);

  let seed = 20080226;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const dayPalette = ["#f8fafc", "#e0f2fe", "#7dd3fc", "#38bdf8", "#cbd5e1", "#94a3b8", "#bae6fd", "#ffffff"];
  const nightPalette = ["#22d3ee", "#34d399", "#38bdf8", "#a5f3fc", "#0ea5e9", "#6ee7b7", "#e0f2fe", "#06b6d4"];
  const pal = isNight ? nightPalette : dayPalette;

  // Draw dense staggered triangular prism facets (Dyveke Sanne's reflective stainless-steel artwork)
  const cols = 10;
  const rows = 10;
  const cw = w / cols;
  const ch = h / rows;
  for (let r = 0; r < rows; r++) {
    for (let col = 0; col < cols; col++) {
      const x0 = col * cw;
      const y0 = r * ch;
      const x1 = x0 + cw;
      const y1 = y0 + ch;
      const xm = x0 + cw * (0.3 + rand() * 0.4);
      const ym = y0 + ch * (0.3 + rand() * 0.4);

      const tris = [
        [[x0, y0], [x1, y0], [xm, ym]],
        [[x1, y0], [x1, y1], [xm, ym]],
        [[x1, y1], [x0, y1], [xm, ym]],
        [[x0, y1], [x0, y0], [xm, ym]],
      ];
      for (const tri of tris) {
        g.fillStyle = pal[Math.floor(rand() * pal.length)];
        g.beginPath();
        g.moveTo(tri[0][0], tri[0][1]);
        g.lineTo(tri[1][0], tri[1][1]);
        g.lineTo(tri[2][0], tri[2][1]);
        g.closePath();
        g.fill();
        g.strokeStyle = isNight ? "rgba(255,255,255,0.45)" : "rgba(51,65,85,0.28)";
        g.lineWidth = 1.2;
        g.stroke();
      }
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Procedurally generates horizontal corrugated metal louver grille texture above the entrance doors. */
function makeCorrugatedLouverTexture(): THREE.CanvasTexture {
  const w = 256;
  const h = 256;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;

  for (let y = 0; y < h; y += 8) {
    g.fillStyle = "#94a3b8";
    g.fillRect(0, y, w, 3);
    g.fillStyle = "#e2e8f0";
    g.fillRect(0, y + 3, w, 2);
    g.fillStyle = "#334155";
    g.fillRect(0, y + 5, w, 3);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Builds an oriented cylindrical steel strut for the entrance truss footbridge. */
function addTrussBar(
  parent: THREE.Object3D,
  mat: THREE.Material,
  a: THREE.Vector3,
  b: THREE.Vector3,
  r = 0.14,
) {
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = dir.length();
  if (len < 0.02) return;
  const mid = new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5);
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 6), mat);
  mesh.position.copy(mid);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  mesh.userData.skipLines = true;
  parent.add(mesh);
}

// --- 17. Svalbard Global Seed Vault (refined sloped wedge entrance edition) ---
export function createSvalbardSeedVault(_kit: SurfaceKit): THREE.Group {
  const group = new THREE.Group();
  group.name = "SvalbardSeedVault";

  const concreteTex = makeSvalbardConcreteTexture();
  const artDayTex = makePerpetualRepercussionTexture(false);
  const artNightTex = makePerpetualRepercussionTexture(true);
  const louverTex = makeCorrugatedLouverTexture();

  // Bright Arctic snow slope material (crisp white by day, zero emissive at night for natural dark snow)
  const snowMat = new THREE.MeshStandardMaterial({
    color: 0xf4f8fc,
    roughness: 0.86,
    metalness: 0.02,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.22,
  });
  const rockMat = new THREE.MeshStandardMaterial({
    color: 0x3b4859,
    roughness: 0.88,
    metalness: 0.08,
  });
  const concreteMat = new THREE.MeshStandardMaterial({
    map: concreteTex,
    color: 0xd5dde6,
    roughness: 0.72,
    metalness: 0.10,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.10,
  });

  // 'Perpetual Repercussion' faceted stainless-steel & prism art facade (silver-blue shimmer by day, teal aurora glow at night)
  const prismMatDay = new THREE.MeshStandardMaterial({
    map: artDayTex,
    color: 0xffffff,
    roughness: 0.18,
    metalness: 0.42,
    emissive: new THREE.Color(0xbae6fd),
    emissiveIntensity: 0.28,
  });
  const prismMatNight = new THREE.MeshStandardMaterial({
    map: artNightTex,
    color: 0xffffff,
    emissive: new THREE.Color(0x22d3ee),
    emissiveMap: artNightTex,
    emissiveIntensity: 1.85,
    roughness: 0.15,
    metalness: 0.35,
  });

  const louverMat = new THREE.MeshStandardMaterial({
    map: louverTex,
    color: 0xdbe3ec,
    roughness: 0.42,
    metalness: 0.55,
  });

  // 1. Iconic sloped concrete wedge portal emerging from the snow (width 6.2 m, front height 14.5 m -> rear 4.2 m, depth 38 m)
  const portalW = 6.2;
  const halfW = portalW / 2;
  const frontZ = 16.0;
  const frontTopZ = 14.4;
  const backZ = -22.0;
  const frontH = 14.5;
  const rearH = 4.2;
  const lengthZ = frontTopZ - backZ; // 36.4
  const slopeAngle = Math.atan2(frontH - rearH, lengthZ);
  const slopeLen = Math.hypot(lengthZ, frontH - rearH);
  const midY = (frontH + rearH) / 2;
  const midZ = (frontTopZ + backZ) / 2;

  const wallThick = 0.75;
  const flankShape = new THREE.Shape();
  flankShape.moveTo(frontZ, 0);
  flankShape.lineTo(frontTopZ, frontH);
  flankShape.lineTo(backZ, rearH);
  flankShape.lineTo(backZ, 0);
  flankShape.closePath();

  const flankExtrude: THREE.ExtrudeGeometryOptions = {
    depth: wallThick,
    bevelEnabled: true,
    bevelSize: 0.08,
    bevelThickness: 0.08,
    bevelSegments: 1,
  };
  const leftFlankGeo = new THREE.ExtrudeGeometry(flankShape, flankExtrude);
  leftFlankGeo.rotateY(-Math.PI / 2);
  leftFlankGeo.translate(-halfW + wallThick, 0, 0);
  const leftFlank = new THREE.Mesh(leftFlankGeo, concreteMat);
  group.add(leftFlank);

  const rightFlankGeo = leftFlankGeo.clone();
  rightFlankGeo.translate(portalW - wallThick, 0, 0);
  const rightFlank = new THREE.Mesh(rightFlankGeo, concreteMat);
  group.add(rightFlank);

  // Solid inner concrete core preventing see-through gaps from side angles
  const coreBox = new THREE.Mesh(new THREE.BoxGeometry(portalW - wallThick * 1.8, rearH + 2.5, lengthZ - 4), concreteMat);
  coreBox.position.set(0, (rearH + 2.5) / 2, midZ - 1.5);
  group.add(coreBox);

  // Sloped concrete roof slab and side fascia
  const roofSlabGeo = new THREE.BoxGeometry(portalW, 0.55, slopeLen);
  roofSlabGeo.rotateX(-slopeAngle);
  const roofSlab = new THREE.Mesh(roofSlabGeo, concreteMat);
  roofSlab.position.set(0, midY, midZ);
  group.add(roofSlab);

  const trimGeo = new THREE.BoxGeometry(0.32, 0.42, slopeLen);
  trimGeo.rotateX(-slopeAngle);
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.55, metalness: 0.22 });
  const leftTrim = new THREE.Mesh(trimGeo, trimMat);
  leftTrim.position.set(-halfW + wallThick / 2, midY + 0.32, midZ);
  const rightTrim = new THREE.Mesh(trimGeo, trimMat);
  rightTrim.position.set(halfW - wallThick / 2, midY + 0.32, midZ);
  group.add(leftTrim, rightTrim);

  // 2. 'Perpetual Repercussion' prism artwork covering upper front facade (8.4–14.3 m), full sloped roof, and 3D triangular crystal clusters
  const artRoofGeo = new THREE.BoxGeometry(portalW - 0.55, 0.38, slopeLen - 0.6);
  artRoofGeo.rotateX(-slopeAngle);
  const artRoof = new THREE.Mesh(artRoofGeo, prismMatDay);
  artRoof.position.set(0, midY + 0.36, midZ);
  artRoof.userData.isAurora = true;
  artRoof.userData.keepUv = true;
  group.add(artRoof);

  const doorH = 4.2;
  const louverTopY = 8.4;
  const frontTiltAngle = Math.atan2(frontZ - frontTopZ, frontH);
  const frontZAtY = (y: number) => frontZ - (y / frontH) * (frontZ - frontTopZ);

  // 2a. Upper front facade luminous prism panel (y = 8.4–14.3 m)
  const facadeArtH = frontH - louverTopY - 0.15;
  const facadeArtGeo = new THREE.BoxGeometry(portalW - wallThick * 1.6, facadeArtH, 0.42);
  facadeArtGeo.rotateX(-frontTiltAngle);
  const facadeArt = new THREE.Mesh(facadeArtGeo, prismMatDay);
  const midArtY = (louverTopY + frontH - 0.15) / 2;
  facadeArt.position.set(0, midArtY, frontZAtY(midArtY) - 0.1);
  facadeArt.userData.isAurora = true;
  facadeArt.userData.keepUv = true;
  group.add(facadeArt);

  // Raised 3D triangular stainless-steel mirror prism clusters on front facade and roof
  const shardMatDay = new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    roughness: 0.14,
    metalness: 0.55,
    emissive: new THREE.Color(0x7dd3fc),
    emissiveIntensity: 0.25,
  });
  for (let i = 0; i < 16; i++) {
    const row = Math.floor(i / 4);
    const col = i % 4;
    const fy = louverTopY + 0.8 + row * 1.28;
    const fx = -1.65 + col * 1.1 + ((row % 2) * 0.25 - 0.12);
    const shard = new THREE.Mesh(new THREE.ConeGeometry(0.58, 0.85, 3), shardMatDay);
    shard.position.set(fx, fy, frontZAtY(fy) + 0.18);
    shard.rotation.set(Math.PI / 2 - frontTiltAngle, (i * 1.7) % Math.PI, (i * 0.9) % Math.PI);
    shard.userData.isAurora = true;
    shard.userData.skipLines = true;
    group.add(shard);
  }
  for (let s = 0; s < 16; s++) {
    const frac = (s + 0.5) / 16;
    const sz = (frontTopZ - 1.2) - frac * (lengthZ - 2.4);
    const sy = frontH - frac * (frontH - rearH) + 0.55;
    const sx = ((s % 3) - 1) * 1.65 + ((s % 2) - 0.5) * 0.25;
    const shard = new THREE.Mesh(new THREE.ConeGeometry(0.62, 0.95, 3), shardMatDay);
    shard.position.set(sx, sy, sz);
    shard.rotation.x = -slopeAngle;
    shard.rotation.y = s * 1.2;
    shard.userData.isAurora = true;
    shard.userData.skipLines = true;
    group.add(shard);
  }

  // 2b. Mid-front horizontal corrugated metal louver grille (y = 4.2–8.4 m)
  const louverH = louverTopY - doorH;
  const louverGeo = new THREE.BoxGeometry(portalW - wallThick * 1.7, louverH, 0.35);
  louverGeo.rotateX(-frontTiltAngle);
  const louverPanel = new THREE.Mesh(louverGeo, louverMat);
  const midLouverY = (doorH + louverTopY) / 2;
  louverPanel.position.set(0, midLouverY, frontZAtY(midLouverY) - 0.18);
  louverPanel.userData.keepUv = true;
  group.add(louverPanel);

  // 3. Recessed brushed stainless-steel double blast doors (y = 0–4.2 m)
  const alcoveW = portalW - wallThick * 2;
  const doorMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    metalness: 0.72,
    roughness: 0.28,
  });
  const door = new THREE.Mesh(new THREE.BoxGeometry(alcoveW - 0.2, doorH - 0.15, 0.38), doorMat);
  door.position.set(0, doorH / 2, frontZ - 0.85);
  group.add(door);

  // Center door seam and warm-white entrance safety light
  const seamMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5 });
  const seam = new THREE.Mesh(new THREE.BoxGeometry(0.10, doorH - 0.15, 0.42), seamMat);
  seam.position.set(0, doorH / 2, frontZ - 0.85);
  group.add(seam);

  const lampMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: new THREE.Color(0xfef08a),
    emissiveIntensity: 1.8,
    roughness: 0.1,
  });
  for (const lx of [-1.4, 1.4]) {
    const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 0.30, 10), lampMat);
    lamp.rotation.x = Math.PI / 4;
    lamp.position.set(lx, doorH + 0.35, frontZ - 0.45);
    group.add(lamp);
  }

  // 4. Compact steel-grate triangular-truss entrance footbridge (length 9.5 m)
  const bridgeLen = 9.5;
  const bridgeW = 3.6;
  const bridgeZ0 = frontZ - 0.4;
  const bridgeZ1 = bridgeZ0 + bridgeLen;
  const deckMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.75, metalness: 0.45 });
  const trussSteelMat = new THREE.MeshStandardMaterial({ color: 0xdbe3ec, roughness: 0.35, metalness: 0.65 });

  const bridgeDeck = new THREE.Mesh(new THREE.BoxGeometry(bridgeW, 0.28, bridgeLen), deckMat);
  bridgeDeck.position.set(0, 0.22, bridgeZ0 + bridgeLen / 2);
  bridgeDeck.userData.skipLines = true;
  group.add(bridgeDeck);

  // Signature sawtooth silver-steel triangular truss guardrails on both sides
  const trussPanels = 3;
  const trussH = 1.55;
  for (const side of [-1, 1]) {
    const sx = side * (bridgeW / 2 - 0.12);
    // Bottom and top chord rails
    addTrussBar(group, trussSteelMat, new THREE.Vector3(sx, 0.32, bridgeZ0), new THREE.Vector3(sx, 0.32, bridgeZ1), 0.12);
    addTrussBar(group, trussSteelMat, new THREE.Vector3(sx, 0.32 + trussH, bridgeZ0 + 1.4), new THREE.Vector3(sx, 0.32 + trussH, bridgeZ1 - 1.4), 0.12);
    // Sawtooth diagonal web struts
    for (let k = 0; k < trussPanels; k++) {
      const zA = bridgeZ0 + (k / trussPanels) * bridgeLen;
      const zB = bridgeZ0 + ((k + 1) / trussPanels) * bridgeLen;
      const zM = (zA + zB) * 0.5;
      addTrussBar(group, trussSteelMat, new THREE.Vector3(sx, 0.32, zA), new THREE.Vector3(sx, 0.32 + trussH, zM), 0.11);
      addTrussBar(group, trussSteelMat, new THREE.Vector3(sx, 0.32 + trussH, zM), new THREE.Vector3(sx, 0.32, zB), 0.11);
    }
  }

  // 5. Platåberget Arctic snow-slope terrain hugging the rear and flanks of the wedge portal
  const mountainWidth = 116;
  const mountainDepth = 128;
  const segsX = 44;
  const segsZ = 44;

  const mountainGeo = new THREE.PlaneGeometry(mountainWidth, mountainDepth, segsX, segsZ);
  mountainGeo.rotateX(-Math.PI / 2);
  const pos = mountainGeo.attributes.position;
  const v = new THREE.Vector3();

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const x = v.x;
    const worldZ = v.z - 22.0; // Spans z = +42 to -86

    const isBoundary =
      Math.abs(x) > mountainWidth / 2 - 0.3 ||
      worldZ > 41.5 ||
      worldZ < -85.5;

    if (isBoundary) {
      v.y = -1.6;
    } else {
      let h = 0;
      if (worldZ >= 12) {
        if (Math.abs(x) < 4.0) {
          h = 0;
        } else {
          h = Math.min(1.8, (Math.abs(x) - 4.0) * 0.08);
        }
      } else if (worldZ >= -22) {
        const bermProgress = (12 - worldZ) / 34;
        const maxBermH = 1.2 + bermProgress * 7.8;
        if (Math.abs(x) <= 3.6) {
          h = maxBermH * 0.82;
        } else if (Math.abs(x) <= 14) {
          const lateral = (Math.abs(x) - 3.6) / 10.4;
          h = maxBermH * (1.0 - lateral * 0.55);
        } else {
          h = 2.0 + bermProgress * 6.5 + Math.min(8, (Math.abs(x) - 14) * 0.16);
        }
      } else if (worldZ >= -64) {
        const slopeProgress = (-22 - worldZ) / 42;
        h = 8.5 + 24.0 * Math.pow(slopeProgress, 0.85);
        h += (1.0 - Math.pow(x / 58, 2)) * 3.0;
        h += Math.sin(worldZ * 0.25) * 0.6 + Math.cos(x * 0.16) * 0.4;
      } else {
        h = 32.5 + Math.sin(x * 0.09) * 0.6 + Math.cos(worldZ * 0.14) * 0.4;
      }
      v.y = Math.max(0, h);
    }
    pos.setXYZ(i, v.x, v.y, worldZ);
  }
  mountainGeo.computeVertexNormals();

  const mountainSnowMesh = new THREE.Mesh(mountainGeo, snowMat);
  mountainSnowMesh.userData.skipLines = true;
  group.add(mountainSnowMesh);

  // Sparse exposed dark Arctic basalt scree
  for (const side of [-1, 1]) {
    for (let r = 0; r < 4; r++) {
      const boulder = new THREE.Mesh(new THREE.DodecahedronGeometry(1.1 + (r % 2) * 0.45, 1), rockMat);
      boulder.position.set(side * (7.5 + r * 2.8), 0.7 + (r % 2) * 0.3, frontZ - 5 - r * 6.0);
      boulder.userData.skipLines = true;
      group.add(boulder);
    }
  }

  group.userData.setNightMode = (night: boolean) => {
    snowMat.emissiveIntensity = night ? 0.0 : 0.22;
    concreteMat.emissiveIntensity = night ? 0.0 : 0.10;
    group.traverse((c) => {
      const mesh = c as THREE.Mesh;
      if (mesh.userData?.isAurora) {
        mesh.material = night ? prismMatNight : prismMatDay;
      }
    });
  };

  group.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.isMesh && (mesh.material as THREE.MeshStandardMaterial)?.map instanceof THREE.CanvasTexture) {
      mesh.userData.keepUv = true;
    }
  });

  return group;
}
