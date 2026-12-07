import * as THREE from "three";
import { mapped, type SurfaceKit } from "../surfaces";
import {
  type Mat,
  stone,
  gold,
  box,
  cyl,
  chamferPrism,
} from "./_shared";

/**
 * Taj Mahal signature Mughal bulbous onion dome profile (smooth 36-point LatheGeometry):
 * - Base joins the tall drum cleanly without pinching
 * - Swells outward to max belly (~1.15x drum radius)
 * - Sweeps smoothly via an ogee S-curve into the inverted lotus crown seat
 */
function createTajDomeGeometry(baseR: number, bulgeR: number, height: number, radialSegs = 48): THREE.LatheGeometry {
  const profile: Array<[number, number]> = [
    [baseR * 0.99, 0.0],
    [baseR * 1.01, 0.035],
    [baseR * 1.055, 0.08],
    [baseR * 1.1, 0.135],
    [bulgeR * 0.975, 0.2],
    [bulgeR * 0.995, 0.27],
    [bulgeR, 0.34],
    [bulgeR * 0.99, 0.41],
    [bulgeR * 0.96, 0.48],
    [bulgeR * 0.91, 0.55],
    [bulgeR * 0.84, 0.62],
    [bulgeR * 0.745, 0.69],
    [bulgeR * 0.63, 0.755],
    [bulgeR * 0.5, 0.815],
    [bulgeR * 0.365, 0.87],
    [bulgeR * 0.24, 0.918],
    [bulgeR * 0.14, 0.958],
    [bulgeR * 0.075, 0.985],
    [bulgeR * 0.035, 1.0],
    [0.0, 1.015],
  ];
  const pts = profile.map(([r, t]) => new THREE.Vector2(r, t * height));
  const geo = new THREE.LatheGeometry(pts, radialSegs);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Inverted lotus-petal crown (Padmakosa) atop the Taj Mahal dome.
 */
function createInvertedLotusCrown(radius: number, height: number, petals = 24): THREE.Group {
  const g = new THREE.Group();
  const pts = [
    new THREE.Vector2(radius, 0),
    new THREE.Vector2(radius * 0.92, height * 0.28),
    new THREE.Vector2(radius * 0.68, height * 0.6),
    new THREE.Vector2(radius * 0.36, height * 0.86),
    new THREE.Vector2(radius * 0.18, height),
  ];
  const baseGeo = new THREE.LatheGeometry(pts, petals);
  baseGeo.computeVertexNormals();
  const baseMat = new THREE.MeshStandardMaterial({
    color: 0xf4efe6,
    roughness: 0.36,
    metalness: 0.04,
  });
  const baseMesh = new THREE.Mesh(baseGeo, baseMat);
  baseMesh.userData.keepUv = true;
  baseMesh.userData.skipLines = true;
  g.add(baseMesh);

  // 24 sculpted inverted lotus petals
  const ridgeMat = new THREE.MeshStandardMaterial({
    color: 0xe6ddd0,
    roughness: 0.42,
    metalness: 0.04,
  });
  for (let i = 0; i < petals; i++) {
    const a = (i / petals) * Math.PI * 2;
    const petal = new THREE.Mesh(new THREE.ConeGeometry(radius * 0.13, height * 0.95, 5), ridgeMat);
    petal.position.set(Math.cos(a) * radius * 0.66, height * 0.38, Math.sin(a) * radius * 0.66);
    petal.rotation.z = Math.cos(a) * 0.58;
    petal.rotation.x = -Math.sin(a) * 0.58;
    petal.userData.skipLines = true;
    g.add(petal);
  }
  return g;
}

/**
 * Mughal gilded bronze finial (Kalasha): stacked orbs + crescent + spear tip.
 */
function createKalashaFinial(scale = 1.0): THREE.Group {
  const g = new THREE.Group();
  const mat = gold();
  const parts: Array<{ y: number; r: number; sy: number }> = [
    { y: 0.55, r: 0.72, sy: 0.75 },
    { y: 1.75, r: 0.92, sy: 1.05 },
    { y: 3.15, r: 0.66, sy: 0.95 },
    { y: 4.35, r: 0.44, sy: 0.9 },
  ];
  cyl(g, mat, 0.14 * scale, 0.28 * scale, 7.6 * scale, 0, 0, 0, 10);
  for (const p of parts) {
    const orb = new THREE.Mesh(new THREE.SphereGeometry(p.r * scale, 14, 10), mat);
    orb.scale.set(1, p.sy, 1);
    orb.position.y = p.y * scale;
    orb.userData.skipLines = true;
    g.add(orb);
  }
  // Upper crescent arc
  const crescent = new THREE.Mesh(
    new THREE.TorusGeometry(0.62 * scale, 0.1 * scale, 8, 18, Math.PI * 1.15),
    mat,
  );
  crescent.position.y = 5.65 * scale;
  crescent.rotation.z = Math.PI * 0.92;
  crescent.userData.skipLines = true;
  g.add(crescent);
  // Spear tip
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.16 * scale, 2.2 * scale, 8), mat);
  tip.position.y = 7.4 * scale;
  tip.userData.skipLines = true;
  g.add(tip);
  return g;
}

/**
 * Perforated Mughal pointed-arch facade panel (ExtrudeGeometry, front face on +Z, depth along -Z).
 */
function createPiercedArchWall(
  totalW: number,
  totalH: number,
  archW: number,
  archH: number,
  depth: number,
  archBaseY = 0,
  archStyle: "pointed" | "rounded" = "rounded",
): THREE.ExtrudeGeometry {
  const hw = totalW / 2;
  const ahw = archW / 2;
  const outer = new THREE.Shape();

  if (archBaseY <= 0.001) {
    // Ground-level doorway uses a single inverted-U contour to eliminate Z-fighting against the plinth top at y=0
    outer.moveTo(-hw, 0);
    outer.lineTo(-ahw, 0);
    if (archStyle === "rounded") {
      const r = Math.min(ahw, archH * 0.48);
      const cy = archH - r;
      outer.lineTo(-ahw, cy);
      outer.absarc(0, cy, ahw, Math.PI, 0, true);
    } else {
      const springY = archH * 0.56;
      outer.lineTo(-ahw, springY);
      outer.bezierCurveTo(-ahw, archH * 0.8, -ahw * 0.36, archH * 0.93, 0, archH);
      outer.bezierCurveTo(ahw * 0.36, archH * 0.93, ahw, archH * 0.8, ahw, springY);
    }
    outer.lineTo(ahw, 0);
    outer.lineTo(hw, 0);
    outer.lineTo(hw, totalH);
    outer.lineTo(-hw, totalH);
    outer.closePath();
  } else {
    outer.moveTo(-hw, 0);
    outer.lineTo(hw, 0);
    outer.lineTo(hw, totalH);
    outer.lineTo(-hw, totalH);
    outer.closePath();

    const hole = new THREE.Path();
    if (archStyle === "rounded") {
      const r = Math.min(ahw, archH * 0.48);
      const cy = archBaseY + archH - r;
      hole.moveTo(-ahw, archBaseY);
      hole.lineTo(-ahw, cy);
      hole.absarc(0, cy, ahw, Math.PI, 0, true);
      hole.lineTo(ahw, archBaseY);
      hole.closePath();
    } else {
      const springY = archBaseY + archH * 0.56;
      const topY = archBaseY + archH;
      hole.moveTo(-ahw, archBaseY);
      hole.lineTo(-ahw, springY);
      hole.bezierCurveTo(-ahw, archBaseY + archH * 0.8, -ahw * 0.36, archBaseY + archH * 0.93, 0, topY);
      hole.bezierCurveTo(ahw * 0.36, archBaseY + archH * 0.93, ahw, archBaseY + archH * 0.8, ahw, springY);
      hole.lineTo(ahw, archBaseY);
      hole.closePath();
    }
    outer.holes.push(hole);
  }

  const geo = new THREE.ExtrudeGeometry(outer, {
    depth,
    bevelEnabled: false,
    curveSegments: 18,
  });
  // Place front face at z = 0 with thickness extending toward -Z
  geo.translate(0, 0, -depth);
  // Normalize planar UVs to [0, 1] for marble inlay textures
  const pos = geo.getAttribute("position");
  const uv = geo.getAttribute("uv");
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    uv.setXY(i, (x + hw) / totalW, y / totalH);
  }
  uv.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/**
 * Procedural Taj Mahal marble main portal (Pishtaq) texture:
 * - White Makrana marble ashlar blocks
 * - Outer black-marble Quranic calligraphy frame (Pietra Dura)
 * - Intricate Mughal floral arabesques on arch spandrels
 */
function makePishtaqTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 768;
  const ctx = c.getContext("2d")!;

  // Warm white marble base with subtle ashlar tonal variation
  ctx.fillStyle = "#f4f0e8";
  ctx.fillRect(0, 0, c.width, c.height);
  for (let row = 0; row < 28; row++) {
    const y = (row / 28) * c.height;
    const h = c.height / 28;
    for (let col = 0; col < 10; col++) {
      const shade = 238 + (((row * 7 + col * 13) % 11) - 5);
      ctx.fillStyle = `rgb(${shade}, ${shade - 4}, ${shade - 10})`;
      ctx.fillRect((col / 10) * c.width, y, c.width / 10 + 1, h + 1);
    }
    ctx.strokeStyle = "rgba(175, 165, 148, 0.25)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(c.width, y);
    ctx.stroke();
  }

  // Outer black-marble trim and Quranic calligraphy border (top and sides)
  ctx.strokeStyle = "#3a3530";
  ctx.lineWidth = 4;
  ctx.strokeRect(14, 14, c.width - 28, c.height - 16);
  ctx.strokeStyle = "#4d463e";
  ctx.lineWidth = 2.5;
  ctx.strokeRect(52, 54, c.width - 104, c.height - 56);

  // Stylized fine Arabic calligraphy strokes
  ctx.fillStyle = "rgba(42, 38, 34, 0.78)";
  for (let x = 28; x < c.width - 28; x += 13) {
    ctx.fillRect(x, 26, 8, 3);
    ctx.fillRect(x + 3, 31, 4, 9);
    ctx.fillRect(x, 42, 9, 2.5);
  }
  for (let y = 60; y < c.height - 18; y += 15) {
    for (const sx of [23, c.width - 41]) {
      ctx.fillRect(sx, y, 13, 3);
      ctx.fillRect(sx + 4, y + 5, 8, 5);
      ctx.fillRect(sx + 2, y + 11, 11, 2);
    }
  }

  // Inner rectangular inlay frame hugging the pointed arch apex
  ctx.strokeStyle = "#6c6154";
  ctx.lineWidth = 3;
  ctx.strokeRect(66, 72, c.width - 132, c.height - 74);

  // Delicate Mughal floral arabesque inlay (Pietra Dura) in the spandrels
  ctx.strokeStyle = "rgba(86, 74, 60, 0.62)";
  ctx.fillStyle = "rgba(118, 96, 74, 0.34)";
  ctx.lineWidth = 2.4;
  for (const side of [-1, 1]) {
    const startX = c.width / 2 + side * 168;
    const startY = 98;
    // Primary vine scroll curve
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.bezierCurveTo(
      c.width / 2 + side * 110,
      92,
      c.width / 2 + side * 62,
      118,
      c.width / 2 + side * 26,
      122,
    );
    ctx.stroke();
    // Floral blossoms and scroll volutes
    for (let k = 0; k < 6; k++) {
      const fx = c.width / 2 + side * (162 - k * 24);
      const fy = 104 + k * 26;
      ctx.beginPath();
      ctx.arc(fx, fy, 15 - k * 1.1, 0, Math.PI * 1.75);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(fx - side * 6, fy + 6, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Dome drum marble inlay texture: chevron bands (Zanjira) + blind arcading + lotus cornice.
 */
function makeDrumTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 256;
  const ctx = c.getContext("2d")!;

  ctx.fillStyle = "#f2eee6";
  ctx.fillRect(0, 0, c.width, c.height);

  // Top/bottom black-and-white marble chevron bands (Zanjira) and dark inscription strips
  for (const bandY of [14, 54, 186, 224]) {
    ctx.fillStyle = "#3c3630";
    ctx.fillRect(0, bandY, c.width, 9);
    ctx.fillStyle = "#f2ece2";
    for (let x = 0; x < c.width; x += 14) {
      ctx.fillRect(x, bandY + 2, 7, 5);
    }
  }

  // Mid-drum sculpted blind-arch panels (36 bays wrapping the tall drum)
  const panels = 36;
  const pw = c.width / panels;
  for (let i = 0; i < panels; i++) {
    const x = i * pw;
    ctx.fillStyle = "#e6dfd2";
    ctx.fillRect(x + 4, 72, pw - 8, 106);
    ctx.strokeStyle = "rgba(96, 86, 74, 0.68)";
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 4, 72, pw - 8, 106);
    // Inner arch frame
    const dr = Math.max(3, (pw - 14) * 0.5);
    ctx.fillStyle = "#dcd4c6";
    ctx.beginPath();
    ctx.moveTo(x + 7, 174);
    ctx.lineTo(x + 7, 96 + dr);
    ctx.arc(x + pw * 0.5, 96 + dr, dr, Math.PI, 0, false);
    ctx.lineTo(x + pw - 7, 174);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

/**
 * Square marble plinth continuous blind-arch niche relief texture.
 */
function makePlinthFacadeTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 128;
  const ctx = c.getContext("2d")!;

  ctx.fillStyle = "#f0ebe2";
  ctx.fillRect(0, 0, c.width, c.height);

  // Top and bottom molding bands
  ctx.fillStyle = "#d8cfc2";
  ctx.fillRect(0, 0, c.width, 14);
  ctx.fillStyle = "#cbc0b0";
  ctx.fillRect(0, c.height - 12, c.width, 12);

  // 24 continuous blind-arch niches
  const bays = 24;
  const bw = c.width / bays;
  for (let i = 0; i < bays; i++) {
    const x = i * bw;
    ctx.fillStyle = "#e3dcd0";
    ctx.fillRect(x + 5, 22, bw - 10, c.height - 40);
    ctx.strokeStyle = "rgba(125, 114, 100, 0.5)";
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 4, 20, bw - 8, c.height - 36);

    ctx.fillStyle = "#d7cfc2";
    const archR = Math.max(4, (bw - 18) * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + 9, c.height - 18);
    ctx.lineTo(x + 9, 32 + archR);
    ctx.arc(x + bw * 0.5, 32 + archR, archR, Math.PI, 0, false);
    ctx.lineTo(x + bw - 9, c.height - 18);
    ctx.closePath();
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

/**
 * Delicate Mughal pierced marble lattice screen (Jali) texture.
 */
function makeJaliTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 192;
  const ctx = c.getContext("2d")!;

  ctx.fillStyle = "#2b2520";
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.strokeStyle = "#dfd7c8";
  ctx.lineWidth = 3;
  // Diamond/geometric latticework
  for (let y = 0; y <= c.height; y += 16) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(c.width, y);
    ctx.stroke();
  }
  for (let x = 0; x <= c.width; x += 16) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, c.height);
    ctx.stroke();
  }
  // Arched top border
  ctx.strokeStyle = "#ebe5d8";
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, c.width - 8, c.height - 8);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}


/**
 * Red-sandstone Mosque / Jawab central portal (Pishtaq) texture:
 * - Warm Agra red sandstone blocks + broad white-marble rectangular frame + white spandrel scrolls
 */
function makeMosquePishtaqTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d")!;

  ctx.fillStyle = "#9c4838";
  ctx.fillRect(0, 0, c.width, c.height);
  for (let row = 0; row < 20; row++) {
    const y = (row / 20) * c.height;
    const h = c.height / 20;
    for (let col = 0; col < 10; col++) {
      const delta = ((row * 11 + col * 7) % 9) - 4;
      ctx.fillStyle = `rgb(${156 + delta * 2}, ${72 + delta}, ${56 + delta})`;
      ctx.fillRect((col / 10) * c.width, y, c.width / 10 + 1, h + 1);
    }
    ctx.strokeStyle = "rgba(84, 34, 24, 0.28)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(c.width, y);
    ctx.stroke();
  }

  // Thin outer white-marble trim
  ctx.strokeStyle = "#f1ece2";
  ctx.lineWidth = 5;
  ctx.strokeRect(10, 10, c.width - 20, c.height - 12);

  // Broad white-marble rectangular band framing the top and sides of the grand arch
  ctx.fillStyle = "#ebe5d8";
  ctx.fillRect(28, 28, c.width - 56, 46);
  ctx.fillRect(28, 28, 42, c.height - 28);
  ctx.fillRect(c.width - 70, 28, 42, c.height - 28);
  ctx.strokeStyle = "#7e372a";
  ctx.lineWidth = 3;
  ctx.strokeRect(32, 32, c.width - 64, c.height - 34);
  ctx.strokeRect(66, 70, c.width - 132, c.height - 72);

  // White-marble floral arabesque inlay in spandrels (Pietra Dura)
  ctx.fillStyle = "#efeae0";
  ctx.fillRect(82, 84, c.width - 164, 150);
  ctx.strokeStyle = "#8a3e30";
  ctx.lineWidth = 2.5;
  ctx.strokeRect(84, 86, c.width - 168, 146);
  ctx.strokeStyle = "rgba(132, 62, 46, 0.58)";
  ctx.lineWidth = 2;
  for (const side of [-1, 1]) {
    for (let k = 0; k < 5; k++) {
      const fx = c.width / 2 + side * (142 - k * 24);
      const fy = 104 + k * 20;
      ctx.beginPath();
      ctx.arc(fx, fy, 13 - k * 0.8, 0, Math.PI * 1.7);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Red-sandstone Mosque / Jawab wing facade texture:
 * - White-marble framed blind arch above the doorway + stacked vertical white-trimmed sandstone panels
 */
function makeMosqueWingTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d")!;

  ctx.fillStyle = "#9a4737";
  ctx.fillRect(0, 0, c.width, c.height);
  for (let row = 0; row < 20; row++) {
    const y = (row / 20) * c.height;
    const h = c.height / 20;
    for (let col = 0; col < 10; col++) {
      const delta = ((row * 9 + col * 5) % 9) - 4;
      ctx.fillStyle = `rgb(${154 + delta * 2}, ${71 + delta}, ${55 + delta})`;
      ctx.fillRect((col / 10) * c.width, y, c.width / 10 + 1, h + 1);
    }
  }

  // Outer thin white-marble border
  ctx.strokeStyle = "#eee8dc";
  ctx.lineWidth = 4;
  ctx.strokeRect(10, 12, c.width - 20, c.height - 14);

  // Upper white-marble inlaid blind niche directly above the side arch
  ctx.strokeStyle = "#efe9dd";
  ctx.lineWidth = 4;
  ctx.strokeRect(120, 48, c.width - 240, 162);
  ctx.fillStyle = "#e8e1d4";
  ctx.beginPath();
  ctx.moveTo(156, 198);
  ctx.lineTo(156, 118);
  ctx.quadraticCurveTo(c.width / 2, 62, c.width - 156, 118);
  ctx.lineTo(c.width - 156, 198);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#8a3e30";
  ctx.lineWidth = 3;
  ctx.stroke();

  // Lower side-arch spandrel white-marble inlay band
  ctx.fillStyle = "#ece6da";
  ctx.fillRect(104, 232, c.width - 208, 64);
  ctx.strokeStyle = "#8e4032";
  ctx.lineWidth = 2.5;
  ctx.strokeRect(108, 236, c.width - 216, 56);

  // Outer vertical white-framed red-sandstone panels
  ctx.strokeStyle = "rgba(238, 231, 218, 0.85)";
  ctx.lineWidth = 2.5;
  for (const bx of [26, c.width - 82]) {
    for (let r = 0; r < 6; r++) {
      ctx.strokeRect(bx, 42 + r * 72, 56, 56);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Open octagonal domed pavilion (Chhatri): 8 slender marble columns + eaves + bulbous onion dome + gilded finial.
 */
function createOpenChhatri(
  marble: Mat,
  inlay: Mat,
  radius: number,
  colH: number,
  domeR: number,
  domeH: number,
  finialScale: number,
): THREE.Group {
  const g = new THREE.Group();
  // Octagonal base
  cyl(g, marble, radius * 1.08, radius * 1.12, 0.75, 0, 0, 0, 8);
  // 8 slender octagonal columns (open-air pavilion)
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const cx = Math.cos(a) * radius * 0.88;
    const cz = Math.sin(a) * radius * 0.88;
    cyl(g, marble, radius * 0.085, radius * 0.1, colH, cx, 0.75, cz, 8);
  }
  // Sloped octagonal eaves (Chhajja) and cornice ring
  const eaveY = 0.75 + colH;
  const eave = new THREE.Mesh(new THREE.CylinderGeometry(radius * 1.05, radius * 1.28, 0.75, 8), inlay);
  eave.position.y = eaveY + 0.35;
  g.add(eave);
  cyl(g, marble, radius * 0.92, radius * 0.98, 1.35, 0, eaveY + 0.7, 0, 8);

  // Smooth mini onion dome + finial
  const dome = new THREE.Mesh(createTajDomeGeometry(domeR * 0.9, domeR * 1.04, domeH, 28), marble);
  dome.position.y = eaveY + 2.0;
  dome.userData.keepUv = true;
  g.add(dome);

  const finial = createKalashaFinial(finialScale);
  finial.position.y = eaveY + 2.0 + domeH * 0.98;
  g.add(finial);
  return g;
}

/**
 * Slender decorative pinnacle (Guldasta) flanking portals and roof corners.
 */
function createGuldasta(marble: Mat, height: number): THREE.Group {
  const g = new THREE.Group();
  cyl(g, marble, 0.32, 0.42, height, 0, 0, 0, 10);
  const bud = new THREE.Mesh(createTajDomeGeometry(0.42, 0.56, 1.25, 14), marble);
  bud.position.y = height;
  bud.userData.keepUv = true;
  g.add(bud);
  cyl(g, gold(), 0.04, 0.08, 1.1, 0, height + 1.2, 0, 6);
  return g;
}

/**
 * Four outward-leaning minarets (43 m tall): 3 circular balconies + open 8-column top Chhatri.
 */
function createMinaret(
  parent: THREE.Object3D,
  marble: Mat,
  inlay: Mat,
  x: number,
  z: number,
  baseTopY: number,
) {
  const g = new THREE.Group();
  // Octagonal base
  cyl(g, marble, 3.05, 3.25, 2.2, 0, 0, 0, 8);
  // Three tapering cylindrical tiers + circular balconies and balustrades
  cyl(g, marble, 2.25, 2.7, 13.8, 0, 2.2, 0, 20);
  cyl(g, inlay, 3.15, 2.6, 0.85, 0, 16.0, 0, 20);
  cyl(g, marble, 3.15, 3.15, 0.65, 0, 16.85, 0, 20);

  cyl(g, marble, 1.85, 2.25, 11.2, 0, 17.5, 0, 20);
  cyl(g, inlay, 2.72, 2.2, 0.8, 0, 28.7, 0, 20);
  cyl(g, marble, 2.72, 2.72, 0.6, 0, 29.5, 0, 20);

  cyl(g, marble, 1.48, 1.85, 9.2, 0, 30.1, 0, 20);
  cyl(g, inlay, 2.32, 1.85, 0.75, 0, 39.3, 0, 20);
  cyl(g, marble, 2.32, 2.32, 0.55, 0, 40.05, 0, 20);

  // Open 8-column octagonal Chhatri + onion dome + gilded finial
  const crown = createOpenChhatri(marble, inlay, 1.72, 3.2, 1.75, 2.8, 0.32);
  crown.position.y = 40.6;
  g.add(crown);

  // Slight seismic outward lean (~1.6°)
  const lean = 0.028;
  g.position.set(x, baseTopY, z);
  g.rotation.z = x > 0 ? lean : -lean;
  g.rotation.x = z > 0 ? -lean : lean;
  parent.add(g);
}

/**
 * Taj Mahal main cardinal facades (tall central Pishtaq grand iwan + flanking two-story pointed niches):
 * Local coords: exterior face at z = +28.45 m, base at y = 0 (mounted on plinthTopY), recessed toward -Z.
 */
function roundArchShape(w: number, h: number): THREE.Shape {
  const hw = w / 2;
  const r = Math.min(hw, h * 0.48);
  const cy = h - r;
  const s = new THREE.Shape();
  s.moveTo(-hw, 0);
  s.lineTo(-hw, cy);
  s.absarc(0, cy, hw, Math.PI, 0, true);
  s.lineTo(hw, 0);
  s.closePath();
  return s;
}

function createNormalizedArchWindow(w: number, h: number): THREE.ShapeGeometry {
  const geo = new THREE.ShapeGeometry(roundArchShape(w, h), 18);
  const pos = geo.getAttribute("position");
  const uv = geo.getAttribute("uv");
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, (pos.getX(i) + w / 2) / w, pos.getY(i) / h);
  }
  uv.needsUpdate = true;
  return geo;
}

function buildCardinalFacade(
  parent: THREE.Object3D,
  marble: Mat,
  pishtaqMat: Mat,
  recessMat: Mat,
  jaliMat: Mat,
  inlay: Mat,
  archGlowMat: Mat,
  innerLampMeshes: THREE.Mesh[],
  yaw: number,
  plinthTopY: number,
) {
  const g = new THREE.Group();
  const faceZ = 28.45;
  const pishtaqW = 21.6;
  const pishtaqH = 32.6; // Rises above the 25.5 m flanking parapet to form the iconic projecting rectangular Pishtaq
  const pishtaqDepth = 5.2;

  // 1. Central tall rectangular Pishtaq perforated pointed-arch wall (front at z = faceZ, recessed 5.2 m)
  const pishtaqGeo = createPiercedArchWall(pishtaqW, pishtaqH, 15.0, 24.0, pishtaqDepth, 0, "rounded");
  const pishtaqZ = faceZ + 0.28;
  const pishtaqMesh = new THREE.Mesh(pishtaqGeo, pishtaqMat);
  pishtaqMesh.position.set(0, 0, pishtaqZ);
  pishtaqMesh.userData.keepUv = true;
  g.add(pishtaqMesh);

  // Pishtaq top horizontal cornice molding (+0.02 m offset to avoid coplanar Z-fighting)
  box(g, inlay, pishtaqW + 0.5, 0.55, 1.2, 0, pishtaqH + 0.02, pishtaqZ - 0.55);

  // Recessed grand iwan back wall (-0.08 m inset to prevent Z-fighting with door/window backs)
  const backZ = pishtaqZ - pishtaqDepth;
  box(g, recessMat, 15.8, 24.6, 0.4, 0, 0, backZ - 0.28);

  // Two-tier symmetric pointed-arch doorway and upper window inside the grand iwan
  // Lower portal: pointed arch frame + pierced Jali screen + subtle warm night candlelight
  const lowerDoorFrame = createPiercedArchWall(7.4, 9.6, 4.6, 7.6, 0.75, 0, "rounded");
  const lowerDoorMesh = new THREE.Mesh(lowerDoorFrame, marble);
  lowerDoorMesh.position.set(0, 0, backZ + 0.75);
  lowerDoorMesh.userData.keepUv = true;
  g.add(lowerDoorMesh);

  const lowerJali = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 7.2), jaliMat);
  lowerJali.position.set(0, 3.6, backZ + 0.12);
  lowerJali.userData.keepUv = true;
  g.add(lowerJali);

  const innerLamp = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 5.4), archGlowMat);
  innerLamp.position.set(0, 3.2, backZ + 0.18);
  innerLamp.visible = false;
  innerLamp.userData.skipLines = true;
  innerLampMeshes.push(innerLamp);
  g.add(innerLamp);

  // Upper arched Jali window directly above the lower portal
  const upperWinFrame = createPiercedArchWall(6.8, 8.2, 4.4, 6.4, 0.7, 0, "rounded");
  const upperWinMesh = new THREE.Mesh(upperWinFrame, marble);
  upperWinMesh.position.set(0, 10.6, backZ + 0.7);
  upperWinMesh.userData.keepUv = true;
  g.add(upperWinMesh);

  const upperJali = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 6.0), jaliMat);
  upperJali.position.set(0, 13.6, backZ + 0.12);
  upperJali.userData.keepUv = true;
  g.add(upperJali);

  // 2. Flanking two-story recessed pointed-arch niches (x = ±14.9 m, width 8.2 m, height 25.5 m)
  const wingW = 8.2;
  const wingH = 25.5;
  const nicheDepth = 3.2;
  for (const sx of [-1, 1]) {
    const cx = sx * 14.9;
    // Lower pointed-arch niche (y: 0–12.6 m)
    const lowerWingGeo = createPiercedArchWall(wingW, 12.6, 5.4, 9.4, nicheDepth, 0, "rounded");
    const lowerWing = new THREE.Mesh(lowerWingGeo, marble);
    lowerWing.position.set(cx, 0, faceZ);
    lowerWing.userData.keepUv = true;
    g.add(lowerWing);

    // Upper pointed-arch niche (y: 12.6–25.5 m)
    const upperWingGeo = createPiercedArchWall(wingW, wingH - 12.6, 5.4, 9.0, nicheDepth, 0, "rounded");
    const upperWing = new THREE.Mesh(upperWingGeo, marble);
    upperWing.position.set(cx, 12.6, faceZ);
    upperWing.userData.keepUv = true;
    g.add(upperWing);

    // Recessed shaded back walls and window openings for both tiers
    const nicheBackZ = faceZ - nicheDepth;
    box(g, recessMat, 6.0, 23.0, 0.4, cx, 0, nicheBackZ - 0.26);
    for (const wy of [0.0, 12.6]) {
      const miniArch = new THREE.Mesh(createNormalizedArchWindow(2.8, 5.2), jaliMat);
      miniArch.position.set(cx, wy + 0.4, nicheBackZ + 0.08);
      miniArch.userData.keepUv = true;
      g.add(miniArch);
    }
    // Flanking roof parapet moldings
    box(g, inlay, wingW - 0.06, 0.45, 0.85, cx, wingH + 0.02, faceZ - 0.42);
  }

  // 3. Slender Guldasta pinnacles at the Pishtaq corners
  for (const sx of [-1, 1]) {
    const guldasta = createGuldasta(marble, 4.6);
    guldasta.position.set(sx * (pishtaqW / 2 - 0.35), pishtaqH, faceZ - 0.45);
    g.add(guldasta);

    const outerGuldasta = createGuldasta(marble, 3.6);
    outerGuldasta.position.set(sx * 18.85, wingH, faceZ - 0.45);
    g.add(outerGuldasta);
  }

  g.position.y = plinthTopY + 0.015;
  g.rotation.y = yaw;
  parent.add(g);
}

/**
 * Four 45° chamfered corner facades of the mausoleum (each with two-story recessed pointed-arch niches).
 */
function buildChamferFacade(
  parent: THREE.Object3D,
  marble: Mat,
  recessMat: Mat,
  jaliMat: Mat,
  inlay: Mat,
  yaw: number,
  plinthTopY: number,
) {
  const g = new THREE.Group();
  const chamferDist = 33.55; // (19.0 + 28.45) / sqrt(2)
  const chamferW = 13.4; // 9.45 * sqrt(2)
  const wallH = 25.5;
  const nicheDepth = 3.0;

  const lowerGeo = createPiercedArchWall(chamferW, 12.6, 6.2, 9.4, nicheDepth, 0, "rounded");
  const lowerMesh = new THREE.Mesh(lowerGeo, marble);
  lowerMesh.position.set(0, 0, chamferDist);
  lowerMesh.userData.keepUv = true;
  g.add(lowerMesh);

  const upperGeo = createPiercedArchWall(chamferW, wallH - 12.6, 6.2, 9.0, nicheDepth, 0, "rounded");
  const upperMesh = new THREE.Mesh(upperGeo, marble);
  upperMesh.position.set(0, 12.6, chamferDist);
  upperMesh.userData.keepUv = true;
  g.add(upperMesh);

  const backZ = chamferDist - nicheDepth;
  box(g, recessMat, 6.8, 23.0, 0.4, 0, 0, backZ - 0.26);
  for (const wy of [0.0, 12.6]) {
    const miniArch = new THREE.Mesh(createNormalizedArchWindow(3.0, 5.2), jaliMat);
    miniArch.position.set(0, wy + 0.4, backZ + 0.08);
    miniArch.userData.keepUv = true;
    g.add(miniArch);
  }
  box(g, inlay, chamferW - 0.06, 0.45, 0.85, 0, wallH + 0.02, chamferDist - 0.42);

  g.position.y = plinthTopY + 0.015;
  g.rotation.y = yaw;
  parent.add(g);
}

/**
 * Taj Mahal complex (reconstructed to reference photography and Ebba Koch measured plans):
 * - 95 m x 95 m x 5.2 m white Makrana marble square plinth with continuous blind-arch niches
 * - 56.9 m x 56.9 m chamfered main mausoleum:
 *   - Four tall rectangular Pishtaq portals (32.6 m) with black calligraphy borders, 5.2 m deep grand iwans, and two-tier Jali openings
 *   - Two-story recessed pointed-arch niches on flanking bays and 45° chamfered corners
 *   - Four rooftop 8-column open octagonal Chhatris and slender Guldasta pinnacles
 *   - 10.5 m inlaid drum + smooth 36-point double onion dome + inverted lotus crown + 9.5 m gilded Kalasha finial (~76 m total)
 * - Four 43 m outward-leaning minarets with 3 circular balconies and open top Chhatris
 * - West Mosque and East Jawab (x = ±118 m) + Charbagh reflecting pool and central marble tank (z = 198 m)
 */
export function createTajMahal(kit: SurfaceKit) {
  const root = new THREE.Group();

  const marble = mapped(kit.marble, {
    color: 0xf6f2ea,
    roughness: 0.36,
    metalness: 0.03,
    metersPerTile: 3.8,
    bumpScale: 0.12,
    clearcoat: 0.22,
  });
  const inlay = mapped(kit.marble, {
    color: 0xe6dccb,
    roughness: 0.44,
    metalness: 0.02,
    metersPerTile: 3.2,
    bumpScale: 0.08,
    clearcoat: 0.14,
  });
  // Warm matte Makrana marble material for domes (eliminating plastic specular and triplanar seams)
  const domeMarble = new THREE.MeshPhysicalMaterial({
    map: kit.marble,
    color: 0xf6f2e8,
    roughness: 0.52,
    metalness: 0.02,
    clearcoat: 0.08,
    clearcoatRoughness: 0.42,
  });
  // Shaded interior niche marble (warm light taupe-gray instead of harsh black)
  const recessMat = mapped(kit.marble, {
    color: 0xbcb2a4,
    roughness: 0.82,
    metersPerTile: 4,
    bumpScale: 0.12,
  });
  const pishtaqMat = new THREE.MeshStandardMaterial({
    map: makePishtaqTexture(),
    roughness: 0.38,
    metalness: 0.03,
  });
  const drumMat = new THREE.MeshStandardMaterial({
    map: makeDrumTexture(),
    roughness: 0.4,
    metalness: 0.03,
  });
  const plinthSideMat = new THREE.MeshStandardMaterial({
    map: makePlinthFacadeTexture(),
    roughness: 0.42,
    metalness: 0.02,
  });
  const jaliMat = new THREE.MeshStandardMaterial({
    map: makeJaliTexture(),
    roughness: 0.72,
    metalness: 0.05,
  });
  const dark = mapped(kit.marble, { color: 0x5c4d44, roughness: 0.88, metersPerTile: 4 });
  const red = mapped(kit.redSandstone, { roughness: 0.86, metersPerTile: 5, bumpScale: 0.28 });
  const poolWaterMat = new THREE.MeshPhysicalMaterial({
    color: 0x1d465c,
    roughness: 0.04,
    metalness: 0.15,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
  });

  // 1. White Makrana marble square plinth (95 m x 95 m, height 5.2 m, blind-arch niches on all four walls)
  const terraceH = 0.0;
  const plinthSize = 95;
  const plinthH = 5.2;
  const plinthTopY = terraceH + plinthH;
  const corniceH = 0.42;
  const plinthBodyH = plinthH - corniceH;
  const plinthGeo = new THREE.BoxGeometry(plinthSize, plinthBodyH, plinthSize);
  const plinthMesh = new THREE.Mesh(plinthGeo, [
    plinthSideMat,
    plinthSideMat,
    marble,
    marble,
    plinthSideMat,
    plinthSideMat,
  ]);
  plinthMesh.position.set(0, terraceH + plinthBodyH / 2, 0);
  plinthMesh.userData.keepUv = true;
  root.add(plinthMesh);
  // Separate top coping slab above the plinth body to eliminate 95 m x 95 m coplanar Z-fighting
  const plinthCap = new THREE.Mesh(
    new THREE.BoxGeometry(plinthSize + 0.9, corniceH, plinthSize + 0.9),
    [inlay, inlay, marble, inlay, inlay, inlay],
  );
  plinthCap.position.set(0, plinthTopY - corniceH / 2, 0);
  plinthCap.userData.keepUv = true;
  root.add(plinthCap);

  // 2. Chamfered mausoleum inner core (inset to 46.0 m and slightly below roof slab to avoid Z-fighting)
  const wallH = 25.5;
  const core = new THREE.Mesh(chamferPrism(46.0, wallH - 1.4, 7.8), marble);
  core.position.y = plinthTopY;
  core.userData.skipLines = true;
  root.add(core);

  // Roof slab (inset 0.25 m, lowered 0.05 m to prevent coplanar Z-fighting with facade walls)
  const roofDeck = new THREE.Mesh(chamferPrism(56.4, 1.25, 9.35), marble);
  roofDeck.position.y = plinthTopY + wallH - 1.3;
  roofDeck.userData.skipLines = true;
  root.add(roofDeck);

  // Subtle warm nighttime candlelight material for inner niches
  const archGlowMat = new THREE.MeshStandardMaterial({
    color: 0x3a2b1c,
    emissive: 0xe6a15c,
    emissiveIntensity: 0.0,
    roughness: 0.6,
    transparent: true,
    opacity: 0.85,
  });

  const innerLampMeshes: THREE.Mesh[] = [];
  // Four cardinal main facades (S/E/N/W)
  for (const yaw of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
    buildCardinalFacade(
      root,
      marble,
      pishtaqMat,
      recessMat,
      jaliMat,
      inlay,
      archGlowMat,
      innerLampMeshes,
      yaw,
      plinthTopY,
    );
  }
  // Four 45° chamfered corner facades
  for (const yaw of [Math.PI / 4, (3 * Math.PI) / 4, -(3 * Math.PI) / 4, -Math.PI / 4]) {
    buildChamferFacade(root, marble, recessMat, jaliMat, inlay, yaw, plinthTopY);
  }

  // 3. Four corner 8-column open octagonal rooftop Chhatris framing the main dome
  for (const [x, z] of [
    [-16.8, -16.8],
    [16.8, -16.8],
    [-16.8, 16.8],
    [16.8, 16.8],
  ] as const) {
    const chhatri = createOpenChhatri(marble, inlay, 4.2, 6.2, 4.35, 6.4, 0.45);
    chhatri.position.set(x, plinthTopY + wallH, z);
    root.add(chhatri);
  }

  // 4. Tall inlaid drum, smooth bulbous onion dome, inverted lotus crown, and gilded Kalasha finial (~76 m total)
  const drumBaseY = plinthTopY + wallH; // 30.7 m
  const drumH = 12.6;
  const drumR = 13.9;
  const drumMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(drumR, drumR * 1.015, drumH, 48, 1, false),
    drumMat,
  );
  drumMesh.position.y = drumBaseY + drumH / 2;
  drumMesh.userData.keepUv = true;
  root.add(drumMesh);
  // Upper and lower drum molding rings
  cyl(root, inlay, drumR * 1.03, drumR * 1.04, 0.65, 0, drumBaseY, 0, 48);
  cyl(root, inlay, drumR * 1.03, drumR * 1.03, 0.6, 0, drumBaseY + drumH - 0.6, 0, 48);

  const domeBaseY = drumBaseY + drumH; // 43.3 m
  const domeH = 24.4;
  const domeMesh = new THREE.Mesh(createTajDomeGeometry(drumR, 16.0, domeH, 52), domeMarble);
  domeMesh.position.y = domeBaseY;
  domeMesh.userData.keepUv = true;
  root.add(domeMesh);

  // Inverted lotus-petal crown (Padmakosa) at dome apex
  const lotusCrown = createInvertedLotusCrown(4.1, 3.0, 24);
  lotusCrown.position.y = domeBaseY + domeH - 1.5;
  root.add(lotusCrown);

  // ~9.5 m gilded bronze crescent finial (Kalasha)
  const mainFinial = createKalashaFinial(1.12);
  mainFinial.position.y = domeBaseY + domeH + 0.95;
  root.add(mainFinial);

  // 5. Four outward-leaning minarets at the plinth corners (±43.5 m)
  createMinaret(root, marble, inlay, -43.5, -43.5, plinthTopY);
  createMinaret(root, marble, inlay, 43.5, -43.5, plinthTopY);
  createMinaret(root, marble, inlay, -43.5, 43.5, plinthTopY);
  createMinaret(root, marble, inlay, 43.5, 43.5, plinthTopY);

  // 6. West Mosque and East Jawab: red-sandstone & white-marble inlaid facades, triple domes, corner Chhatris, and courtyard ablution tank
  const mosquePishtaqMat = new THREE.MeshStandardMaterial({
    map: makeMosquePishtaqTexture(),
    roughness: 0.78,
    metalness: 0.02,
  });
  const mosqueWingMat = new THREE.MeshStandardMaterial({
    map: makeMosqueWingTexture(),
    roughness: 0.8,
    metalness: 0.02,
  });
  const redRecessMat = mapped(kit.redSandstone, { color: 0x6f3227, roughness: 0.9, metersPerTile: 5 });

  const buildFlankPavilion = (worldX: number) => {
    // Local coords: main facade faces +Z (56.6 m along X, 23.4 m depth along Z), then rotated to face the Taj Mahal
    const g = new THREE.Group();
    const baseH = 1.2;
    const baseTopY = terraceH + baseH;
    const wingH = 14.4;
    const pishtaqH = 17.8;
    const faceZ = 11.7;

    // 6.1 Stepped red-sandstone plinth + white-marble coping
    box(g, red, 59.0, baseH - 0.16, 25.8, 0, terraceH, 0);
    box(g, marble, 59.4, 0.16, 26.2, 0, baseTopY - 0.16, 0);

    // 6.2 Recessed red-sandstone building core (providing real 3D depth for front iwan and wing arches)
    const coreBox = box(g, red, 51.6, wingH - 0.5, 16.0, 0, baseTopY, -3.5);
    coreBox.userData.skipLines = true;
    // Roof slab (slightly inset to prevent coplanar Z-fighting)
    const roofCap = box(g, red, 52.8, 0.5, 22.0, 0, baseTopY + wingH - 0.5, -0.4);
    roofCap.userData.skipLines = true;
    // White-marble parapet cornice molding
    box(g, marble, 53.6, 0.42, 0.75, 0, baseTopY + wingH + 0.02, -11.45);

    // 6.3 Projecting central red-sandstone Pishtaq (20.8 m x 17.8 m, +0.45 m projection, white-marble frame & deep iwan)
    const pZ = faceZ + 0.45;
    const pDepth = 4.2;
    const pishtaqGeo = createPiercedArchWall(20.8, pishtaqH, 12.6, 13.0, pDepth, 0, "pointed");
    const pishtaqMesh = new THREE.Mesh(pishtaqGeo, mosquePishtaqMat);
    pishtaqMesh.position.set(0, baseTopY, pZ);
    pishtaqMesh.userData.keepUv = true;
    g.add(pishtaqMesh);
    // White-marble coping along Pishtaq top
    box(g, marble, 21.3, 0.45, 1.1, 0, baseTopY + pishtaqH + 0.02, pZ - 0.5);

    // Shaded grand iwan back wall and central arched inner doorway
    const pBackZ = pZ - pDepth;
    box(g, redRecessMat, 13.4, 13.4, 0.4, 0, baseTopY, pBackZ - 0.25);
    const innerPortal = new THREE.Mesh(new THREE.ShapeGeometry(roundArchShape(5.6, 7.6), 18), dark);
    innerPortal.position.set(0, baseTopY + 0.02, pBackZ + 0.06);
    innerPortal.userData.skipLines = true;
    g.add(innerPortal);
    // Small white Jali frame above inner doorway
    box(g, marble, 4.2, 2.2, 0.16, 0, baseTopY + 8.6, pBackZ + 0.04);

    // Slender Guldasta pinnacles flanking the Pishtaq
    for (const sx of [-1, 1]) {
      const gul = createGuldasta(marble, 3.6);
      gul.position.set(sx * 10.1, baseTopY + pishtaqH, pZ - 0.45);
      g.add(gul);
    }

    // 6.4 Symmetric red-sandstone wing facades (x = ±18.1 m, 15.4 m x 14.4 m, perforated deep arches)
    for (const sx of [-1, 1]) {
      const wx = sx * 18.1;
      const wDepth = 2.6;
      const wingGeo = createPiercedArchWall(15.4, wingH, 6.2, 7.4, wDepth, 0, "pointed");
      const wingMesh = new THREE.Mesh(wingGeo, mosqueWingMat);
      wingMesh.position.set(wx, baseTopY, faceZ);
      wingMesh.userData.keepUv = true;
      g.add(wingMesh);

      // Deep wing arch interior shadow
      const wBackZ = faceZ - wDepth;
      box(g, dark, 6.6, 7.6, 0.35, wx, baseTopY, wBackZ - 0.22);
      // Wing parapet white-marble trim
      box(g, marble, 15.3, 0.38, 0.85, wx, baseTopY + wingH + 0.02, faceZ - 0.4);
      // Outer rooftop mini onion pinnacles flanking the main domes
      const roofBud = createGuldasta(marble, 2.2);
      roofBud.position.set(sx * 22.8, baseTopY + wingH + 0.4, faceZ - 2.2);
      g.add(roofBud);
    }

    // 6.5 Four octagonal engaged red-sandstone corner towers (Burj) + open 8-column Chhatris
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const tx = sx * 26.2;
        const tz = sz * 11.2;
        cyl(g, red, 1.72, 1.88, wingH + 0.6, tx, baseTopY, tz, 8);
        // Horizontal white-marble inlay rings on tower shaft
        for (const ry of [4.2, 8.8, 13.4]) {
          cyl(g, marble, 1.88, 1.88, 0.28, tx, baseTopY + ry, tz, 8);
        }
        // Open 8-column red-sandstone eaves + white-marble mini onion dome + gilded finial
        const turretChhatri = createOpenChhatri(red, marble, 1.85, 2.9, 1.95, 2.9, 0.26);
        // Swap corner Chhatri dome to white marble (matching red pavilion / white dome)
        turretChhatri.traverse((obj) => {
          const m = obj as THREE.Mesh;
          if (m.isMesh && m.geometry.type === "LatheGeometry") {
            m.material = domeMarble;
          }
        });
        turretChhatri.position.set(tx, baseTopY + wingH + 0.6, tz);
        g.add(turretChhatri);
      }
    }

    // 6.6 Three iconic rooftop Makrana white-marble onion domes + lotus crowns + gilded finials
    const roofY = baseTopY + wingH;
    const domeSpecs: Array<{ x: number; drumR: number; drumH: number; bulgeR: number; domeH: number; finial: number }> = [
      { x: -16.2, drumR: 4.3, drumH: 2.2, bulgeR: 4.95, domeH: 7.4, finial: 0.48 },
      { x: 0, drumR: 6.4, drumH: 2.8, bulgeR: 7.35, domeH: 10.8, finial: 0.68 },
      { x: 16.2, drumR: 4.3, drumH: 2.2, bulgeR: 4.95, domeH: 7.4, finial: 0.48 },
    ];
    for (const d of domeSpecs) {
      const dm = new THREE.Mesh(
        new THREE.CylinderGeometry(d.drumR, d.drumR * 1.02, d.drumH, 32),
        drumMat,
      );
      dm.position.set(d.x, roofY + d.drumH / 2, -1.2);
      dm.userData.keepUv = true;
      g.add(dm);

      const cap = new THREE.Mesh(createTajDomeGeometry(d.drumR, d.bulgeR, d.domeH, 36), domeMarble);
      cap.position.set(d.x, roofY + d.drumH, -1.2);
      cap.userData.keepUv = true;
      g.add(cap);

      const lotus = createInvertedLotusCrown(d.drumR * 0.28, d.domeH * 0.14, 16);
      lotus.position.set(d.x, roofY + d.drumH + d.domeH - d.domeH * 0.08, -1.2);
      g.add(lotus);

      const fin = createKalashaFinial(d.finial);
      fin.position.set(d.x, roofY + d.drumH + d.domeH + d.domeH * 0.03, -1.2);
      g.add(fin);
    }

    // 6.7 Forecourt white-marble ablution pool (Hauz)
    const poolZ = faceZ + 14.5;
    box(g, red, 14.2, 0.36, 9.8, 0, terraceH, poolZ);
    box(g, marble, 11.4, 0.46, 7.2, 0, terraceH + 0.04, poolZ);
    box(g, poolWaterMat, 9.8, 0.52, 5.6, 0, terraceH + 0.06, poolZ);

    g.position.x = worldX;
    g.rotation.y = worldX < 0 ? Math.PI / 2 : -Math.PI / 2;
    root.add(g);
  };
  buildFlankPavilion(-118);
  buildFlankPavilion(118);

  // 7. Charbagh four-part garden reflecting channels (296 m x 296 m scale, central marble tank at z = 198 m)
  const gardenCenterZ = 198;
  const canalLenNS = 282;
  const canalLenEW = 290;

  box(root, marble, 13.0, 0.45, canalLenNS, 0, 0, gardenCenterZ);
  box(root, poolWaterMat, 9.8, 0.65, canalLenNS - 2, 0, 0.05, gardenCenterZ);
  box(root, marble, 0.75, 0.9, canalLenNS, -5.6, 0, gardenCenterZ);
  box(root, marble, 0.75, 0.9, canalLenNS, 5.6, 0, gardenCenterZ);

  box(root, marble, canalLenEW, 0.41, 13.0, 0, 0, gardenCenterZ);
  box(root, poolWaterMat, canalLenEW - 2, 0.61, 9.8, 0, 0.05, gardenCenterZ);
  box(root, marble, canalLenEW, 0.9, 0.75, 0, 0, gardenCenterZ - 5.6);
  box(root, marble, canalLenEW, 0.9, 0.75, 0, 0, gardenCenterZ + 5.6);

  const centerPlinth = new THREE.Mesh(chamferPrism(25, 1.1, 4.5), marble);
  centerPlinth.position.set(0, 0.55, gardenCenterZ);
  root.add(centerPlinth);
  const centerTank = new THREE.Mesh(chamferPrism(17.5, 0.35, 3.5), poolWaterMat);
  centerTank.position.set(0, 1.32, gardenCenterZ);
  root.add(centerTank);
  box(root, marble, 2.6, 0.65, 0.85, 0, 1.65, gardenCenterZ);

  for (const z of [88, 120, 152, 244, 276, 308]) {
    cyl(root, gold(), 0.3, 0.45, 0.7, 0, 0.55, z, 8);
    const jet = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.16, 2.2, 6), poolWaterMat);
    jet.position.set(0, 2.1, z);
    root.add(jet);
  }

  const cypressMat = mapped(kit.grass, { color: 0x1b3b24, roughness: 0.92 });
  const trunkMat = stone(0x3a2818, 0.95);
  for (const z of [78, 102, 126, 150, 246, 270, 294, 318]) {
    for (const x of [-10.2, 10.2]) {
      cyl(root, trunkMat, 0.35, 0.45, 2.5, x, 0, z, 6);
      const canopy = new THREE.Mesh(new THREE.ConeGeometry(1.65, 11.5, 8), cypressMat);
      canopy.position.set(x, 7.5, z);
      root.add(canopy);
      cyl(root, marble, 2.2, 2.4, 0.3, x, 0, z, 10);
    }
  }

  // 8. Moonlit Taj Mahal: soft silver moonlight on white marble domes, faint warm candlelight in iwans, and low garden path lights
  const poolLanternMat = new THREE.MeshStandardMaterial({
    color: 0xfff3e0,
    emissive: 0xffc670,
    emissiveIntensity: 0.0,
    roughness: 0.25,
  });
  for (const lz of [84, 118, 152, 244, 278, 312]) {
    for (const lx of [-6.8, 6.8]) {
      const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.42, 8, 6), poolLanternMat);
      lantern.position.set(lx, 1.35, lz);
      lantern.userData.skipLines = true;
      root.add(lantern);
    }
  }

  const domeTarget = new THREE.Object3D();
  domeTarget.position.set(0, 44, 0);
  root.add(domeTarget);

  const moonSpot = new THREE.SpotLight(0xd8e8ff, 0, 320, 0.58, 0.6, 1.45);
  moonSpot.position.set(-72, 118, 92);
  moonSpot.target = domeTarget;

  const archWarmGlow = new THREE.PointLight(0xffcb80, 0, 75, 1.8);
  archWarmGlow.position.set(0, 14, 34);
  const poolMoonBounce = new THREE.PointLight(0x9ec5f0, 0, 130, 1.8);
  poolMoonBounce.position.set(0, 12, gardenCenterZ);
  root.add(moonSpot, archWarmGlow, poolMoonBounce);

  root.userData.setNightMode = (isNight: boolean) => {
    moonSpot.intensity = isNight ? 1950 : 0.0;
    archWarmGlow.intensity = isNight ? 140 : 0.0;
    poolMoonBounce.intensity = isNight ? 160 : 0.0;
    archGlowMat.emissiveIntensity = isNight ? 0.42 : 0.0;
    for (const lamp of innerLampMeshes) lamp.visible = isNight;
    poolLanternMat.emissiveIntensity = isNight ? 0.85 : 0.0;

    marble.emissive.setHex(isNight ? 0x162236 : 0x000000);
    marble.emissiveIntensity = isNight ? 0.04 : 0.0;
    domeMarble.emissive.setHex(isNight ? 0x1a2840 : 0x000000);
    domeMarble.emissiveIntensity = isNight ? 0.05 : 0.0;
    pishtaqMat.emissive.setHex(isNight ? 0x142032 : 0x000000);
    pishtaqMat.emissiveIntensity = isNight ? 0.035 : 0.0;
    drumMat.emissive.setHex(isNight ? 0x162236 : 0x000000);
    drumMat.emissiveIntensity = isNight ? 0.04 : 0.0;
    inlay.emissive.setHex(0x000000);
    inlay.emissiveIntensity = 0.0;
    red.emissive.setHex(0x000000);
    red.emissiveIntensity = 0.0;
    poolWaterMat.emissive.setHex(isNight ? 0x183454 : 0x000000);
    poolWaterMat.emissiveIntensity = isNight ? 0.18 : 0.0;
  };

  return root;
}
