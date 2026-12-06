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
 * 泰姬陵标志性莫卧儿双层洋葱大穹顶轮廓（36 点平滑 LatheGeometry）：
 * - 底部与高鼓座半径精准衔接（不收尖）
 * - 向上饱满外鼓至最大腹径（约 1.15 倍鼓座半径）
 * - 再经优雅的 S 形反曲（ogee）平滑收束至顶端倒置莲花冠座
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
 * 泰姬陵穹顶顶部倒置莲花瓣冠（Padmakosa）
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

  // 24 片立体倒覆莲瓣浮雕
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
 * 莫卧儿镀金青铜宝顶（Kalasha Finial）：多层宝瓶球体 + 新月 + 尖顶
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
  // 顶部新月弧
  const crescent = new THREE.Mesh(
    new THREE.TorusGeometry(0.62 * scale, 0.1 * scale, 8, 18, Math.PI * 1.15),
    mat,
  );
  crescent.position.y = 5.65 * scale;
  crescent.rotation.z = Math.PI * 0.92;
  crescent.userData.skipLines = true;
  g.add(crescent);
  // 尖矛
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.16 * scale, 2.2 * scale, 8), mat);
  tip.position.y = 7.4 * scale;
  tip.userData.skipLines = true;
  g.add(tip);
  return g;
}

/**
 * 带精确穿孔的莫卧儿尖拱立面板（ExtrudeGeometry，正面在 +Z，厚度向 -Z 延伸）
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
  const outer = new THREE.Shape();
  outer.moveTo(-hw, 0);
  outer.lineTo(hw, 0);
  outer.lineTo(hw, totalH);
  outer.lineTo(-hw, totalH);
  outer.closePath();

  const ahw = archW / 2;
  const hole = new THREE.Path();
  if (archStyle === "rounded") {
    // 外围拱门使用圆润半圆拱顶（而非尖顶）
    const r = Math.min(ahw, archH * 0.48);
    const cy = archBaseY + archH - r;
    hole.moveTo(-ahw, archBaseY);
    hole.lineTo(-ahw, cy);
    hole.absarc(0, cy, ahw, Math.PI, 0, true);
    hole.lineTo(ahw, archBaseY);
    hole.closePath();
  } else {
    // 中央主门楼（Pishtaq）使用优雅柔和的四心莫卧儿拱券
    const springY = archBaseY + archH * 0.56;
    const topY = archBaseY + archH;
    hole.moveTo(-ahw, archBaseY);
    hole.lineTo(-ahw, springY);
    hole.bezierCurveTo(
      -ahw,
      archBaseY + archH * 0.8,
      -ahw * 0.36,
      archBaseY + archH * 0.93,
      0,
      topY,
    );
    hole.bezierCurveTo(
      ahw * 0.36,
      archBaseY + archH * 0.93,
      ahw,
      archBaseY + archH * 0.8,
      ahw,
      springY,
    );
    hole.lineTo(ahw, archBaseY);
    hole.closePath();
  }
  outer.holes.push(hole);

  const geo = new THREE.ExtrudeGeometry(outer, {
    depth,
    bevelEnabled: false,
    curveSegments: 18,
  });
  // 让正面位于 z = 0，厚度向 -Z 延伸
  geo.translate(0, 0, -depth);
  // 归一化平面 UV 至 [0, 1] 以便贴合大理石镶嵌纹理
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
 * 程序化泰姬陵大理石主门楼（Pishtaq）贴图：
 * - 洁白马克拉纳大理石砌块肌理
 * - 外圈深黑大理石《古兰经》书法镶嵌边带（Pietra Dura）
 * - 拱券肩部（Spandrel）精致莫卧儿藤蔓花纹
 */
function makePishtaqTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 768;
  const ctx = c.getContext("2d")!;

  // 温润白大理石底色与砌块微差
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

  // 外框黑色大理石镶边与《古兰经》书法带（顶部与左右两侧）
  ctx.strokeStyle = "#3a3530";
  ctx.lineWidth = 4;
  ctx.strokeRect(14, 14, c.width - 28, c.height - 16);
  ctx.strokeStyle = "#4d463e";
  ctx.lineWidth = 2.5;
  ctx.strokeRect(52, 54, c.width - 104, c.height - 56);

  // 模拟细腻阿拉伯文书法纹理笔触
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

  // 内侧矩形镶嵌框（紧贴大尖拱顶部）
  ctx.strokeStyle = "#6c6154";
  ctx.lineWidth = 3;
  ctx.strokeRect(66, 72, c.width - 132, c.height - 74);

  // 拱肩（Spandrel）精致莫卧儿卷草花卉镶嵌（Pietra Dura）
  ctx.strokeStyle = "rgba(86, 74, 60, 0.62)";
  ctx.fillStyle = "rgba(118, 96, 74, 0.34)";
  ctx.lineWidth = 2.4;
  for (const side of [-1, 1]) {
    const startX = c.width / 2 + side * 168;
    const startY = 98;
    // 主藤蔓曲线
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
    // 卷草花朵与涡旋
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
 * 穹顶鼓座（Drum）大理石镶嵌装饰贴图：人字纹带 + 盲拱壁龛 + 莲花檐口
 */
function makeDrumTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 256;
  const ctx = c.getContext("2d")!;

  ctx.fillStyle = "#f2eee6";
  ctx.fillRect(0, 0, c.width, c.height);

  // 顶部与底部的黑白大理石人字嵌线带（Zanjira）与深色铭文细带
  for (const bandY of [14, 54, 186, 224]) {
    ctx.fillStyle = "#3c3630";
    ctx.fillRect(0, bandY, c.width, 9);
    ctx.fillStyle = "#f2ece2";
    for (let x = 0; x < c.width; x += 14) {
      ctx.fillRect(x, bandY + 2, 7, 5);
    }
  }

  // 鼓座中段精致拱形浮雕分格（36 格环绕，实景高鼓座标志性装饰带）
  const panels = 36;
  const pw = c.width / panels;
  for (let i = 0; i < panels; i++) {
    const x = i * pw;
    ctx.fillStyle = "#e6dfd2";
    ctx.fillRect(x + 4, 72, pw - 8, 106);
    ctx.strokeStyle = "rgba(96, 86, 74, 0.68)";
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 4, 72, pw - 8, 106);
    // 圆拱内框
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
 * 大理石方台基（Plinth）四壁连续盲拱壁龛浮雕贴图
 */
function makePlinthFacadeTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 128;
  const ctx = c.getContext("2d")!;

  ctx.fillStyle = "#f0ebe2";
  ctx.fillRect(0, 0, c.width, c.height);

  // 顶部与底部装饰压顶线
  ctx.fillStyle = "#d8cfc2";
  ctx.fillRect(0, 0, c.width, 14);
  ctx.fillStyle = "#cbc0b0";
  ctx.fillRect(0, c.height - 12, c.width, 12);

  // 24 连发盲拱壁龛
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
 * 精致的莫卧儿镂空大理石花窗（Jali Screen）纹理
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
  // 菱形/几何花格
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
  // 拱顶边框
  ctx.strokeStyle = "#ebe5d8";
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, c.width - 8, c.height - 8);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 镂空八角柱亭（Chhatri）：8 根纤细大理石柱 + 挑檐 + 饱满洋葱顶 + 镀金宝顶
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
  // 八角底座
  cyl(g, marble, radius * 1.08, radius * 1.12, 0.75, 0, 0, 0, 8);
  // 8 根细长八角亭柱（中空透天，实景特征）
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const cx = Math.cos(a) * radius * 0.88;
    const cz = Math.sin(a) * radius * 0.88;
    cyl(g, marble, radius * 0.085, radius * 0.1, colH, cx, 0.75, cz, 8);
  }
  // 八角斜挑檐（Chhajja）与檐口环
  const eaveY = 0.75 + colH;
  const eave = new THREE.Mesh(new THREE.CylinderGeometry(radius * 1.05, radius * 1.28, 0.75, 8), inlay);
  eave.position.y = eaveY + 0.35;
  g.add(eave);
  cyl(g, marble, radius * 0.92, radius * 0.98, 1.35, 0, eaveY + 0.7, 0, 8);

  // 光滑洋葱小穹顶 + 宝顶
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
 * 细长尖顶装饰柱（Guldasta）：立于主门楼两侧及屋顶转角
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
 * 四座外倾宣礼塔（43 m 高）：3 层圆形挑台 + 顶部 8 柱镂空凉亭（Chhatri）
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
  // 八角底座
  cyl(g, marble, 3.05, 3.25, 2.2, 0, 0, 0, 8);
  // 三段渐细圆柱塔身 + 圆形挑台与护栏
  cyl(g, marble, 2.25, 2.7, 13.8, 0, 2.2, 0, 20);
  cyl(g, inlay, 3.15, 2.6, 0.85, 0, 16.0, 0, 20);
  cyl(g, marble, 3.15, 3.15, 0.65, 0, 16.85, 0, 20);

  cyl(g, marble, 1.85, 2.25, 11.2, 0, 17.5, 0, 20);
  cyl(g, inlay, 2.72, 2.2, 0.8, 0, 28.7, 0, 20);
  cyl(g, marble, 2.72, 2.72, 0.6, 0, 29.5, 0, 20);

  cyl(g, marble, 1.48, 1.85, 9.2, 0, 30.1, 0, 20);
  cyl(g, inlay, 2.32, 1.85, 0.75, 0, 39.3, 0, 20);
  cyl(g, marble, 2.32, 2.32, 0.55, 0, 40.05, 0, 20);

  // 顶部真实 8 柱镂空八角亭（透天）+ 洋葱冠 + 金尖
  const crown = createOpenChhatri(marble, inlay, 1.72, 3.2, 1.75, 2.8, 0.32);
  crown.position.y = 40.6;
  g.add(crown);

  // 抗震微外倾（约 1.6°）
  const lean = 0.028;
  g.position.set(x, baseTopY, z);
  g.rotation.z = x > 0 ? lean : -lean;
  g.rotation.x = z > 0 ? -lean : lean;
  parent.add(g);
}

/**
 * 泰姬陵主建筑四向正立面（高耸 Pishtaq 中轴大拱龛 + 左右双层尖拱壁龛）：
 * 局部坐标：外立面位于 z = +28.45 m，底部位于 y = 0（挂在 plinthTopY 上），内凹向 -Z 深入建筑本体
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
  const pishtaqH = 32.6; // 高于两侧 25.5m 女儿墙，形成标志性凸起矩形门楼
  const pishtaqDepth = 5.2;

  // 1. 中央高耸矩形门楼（Pishtaq）真实穿孔尖拱墙体（正面严格在 z = faceZ，向内退深 5.2m）
  const pishtaqGeo = createPiercedArchWall(pishtaqW, pishtaqH, 15.0, 24.0, pishtaqDepth, 0, "rounded");
  const pishtaqZ = faceZ + 0.28;
  const pishtaqMesh = new THREE.Mesh(pishtaqGeo, pishtaqMat);
  pishtaqMesh.position.set(0, 0, pishtaqZ);
  pishtaqMesh.userData.keepUv = true;
  g.add(pishtaqMesh);

  // 门楼顶部水平檐口线脚（略微抬升 0.02m 避免与顶面共面）
  box(g, inlay, pishtaqW + 0.5, 0.55, 1.2, 0, pishtaqH + 0.02, pishtaqZ - 0.55);

  // 大拱龛内凹后壁（向内退 0.08m，避免与门窗框背面共面闪烁）
  const backZ = pishtaqZ - pishtaqDepth;
  box(g, recessMat, 15.8, 24.6, 0.4, 0, 0, backZ - 0.28);

  // 大拱龛深处上下两层真实对称尖拱门窗（严格对应实景图）
  // 下层入口门洞：尖拱框 + 镂空花窗门 + 夜间微暖烛光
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

  // 上层拱形花窗（位于下层门洞正上方）
  const upperWinFrame = createPiercedArchWall(6.8, 8.2, 4.4, 6.4, 0.7, 0, "rounded");
  const upperWinMesh = new THREE.Mesh(upperWinFrame, marble);
  upperWinMesh.position.set(0, 10.6, backZ + 0.7);
  upperWinMesh.userData.keepUv = true;
  g.add(upperWinMesh);

  const upperJali = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 6.0), jaliMat);
  upperJali.position.set(0, 13.6, backZ + 0.12);
  upperJali.userData.keepUv = true;
  g.add(upperJali);

  // 2. 左右两侧双层内凹尖拱壁龛（x = ±14.9 m，宽 8.2 m，总高 25.5 m）
  const wingW = 8.2;
  const wingH = 25.5;
  const nicheDepth = 3.2;
  for (const sx of [-1, 1]) {
    const cx = sx * 14.9;
    // 下层尖拱壁龛（y: 0 ~ 12.6）
    const lowerWingGeo = createPiercedArchWall(wingW, 12.6, 5.4, 9.4, nicheDepth, 0, "rounded");
    const lowerWing = new THREE.Mesh(lowerWingGeo, marble);
    lowerWing.position.set(cx, 0, faceZ);
    lowerWing.userData.keepUv = true;
    g.add(lowerWing);

    // 上层尖拱壁龛（y: 12.6 ~ 25.5）
    const upperWingGeo = createPiercedArchWall(wingW, wingH - 12.6, 5.4, 9.0, nicheDepth, 0, "rounded");
    const upperWing = new THREE.Mesh(upperWingGeo, marble);
    upperWing.position.set(cx, 12.6, faceZ);
    upperWing.userData.keepUv = true;
    g.add(upperWing);

    // 双层壁龛内凹阴影背墙与窗洞
    const nicheBackZ = faceZ - nicheDepth;
    box(g, recessMat, 6.0, 23.0, 0.4, cx, 0, nicheBackZ - 0.26);
    for (const wy of [0.0, 12.6]) {
      const miniArch = new THREE.Mesh(createNormalizedArchWindow(2.8, 5.2), jaliMat);
      miniArch.position.set(cx, wy + 0.4, nicheBackZ + 0.08);
      miniArch.userData.keepUv = true;
      g.add(miniArch);
    }
    // 两侧屋顶女儿墙线脚
    box(g, inlay, wingW - 0.06, 0.45, 0.85, cx, wingH + 0.02, faceZ - 0.42);
  }

  // 3. 主门楼左右顶角的纤细尖塔装饰柱（Guldasta）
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
 * 主建筑四个 45° 切角斜立面（每面含上下双层真实内凹尖拱壁龛）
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
 * 泰姬陵建筑群（严格对照实景照片与 Ebba Koch 实测尺寸重构）：
 * - 95 m × 95 m × 5.2 m 纯白马克拉纳大理石方台基（带四壁连续盲拱壁龛浮雕）
 * - 56.9 m × 56.9 m 切角主体陵墓：
 *   · 四向高耸矩形门楼（Pishtaq，高 32.6 m）+ 黑色书法镶嵌边框 + 5.2 m 深真穿孔尖拱大龛 + 内部双层花窗门洞
 *   · 两侧及四个 45° 切角立面均为真实双层内凹尖拱壁龛
 *   · 屋顶 4 座 8 柱镂空八角凉亭（Chhatri）+ 纤细 Guldasta 装饰尖柱
 *   · 高 10.5 m 镶嵌鼓座 + 36 点光滑双层洋葱大穹顶 + 顶部倒置莲花冠 + 9.5 m 镀金青铜宝顶（总高 ~76 m）
 * - 4 座 43 m 外倾宣礼塔（带三层圆形挑台与顶部 8 柱镂空凉亭）
 * - 西侧清真寺与东侧答礼殿（Jawab，x = ±118 m）+ 查尔巴赫十字倒影水道与戴安娜水榭（z = 198 m）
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
  // 穹顶专用温润哑光马克拉纳白玉材质（消除塑胶高光与三向投影接缝）
  const domeMarble = new THREE.MeshPhysicalMaterial({
    map: kit.marble,
    color: 0xf6f2e8,
    roughness: 0.52,
    metalness: 0.02,
    clearcoat: 0.08,
    clearcoatRoughness: 0.42,
  });
  // 拱龛深处阴影大理石（温润浅阴影灰米色，而非突兀的生硬纯黑）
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

  // 1. 纯白马克拉纳大理石方台基（95 m × 95 m，高 5.2 m，四壁带连续盲拱壁龛浮雕）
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
  // 顶面压顶板单独落在台基主体之上，彻底消除 95m×95m 顶面共面 Z-fighting 闪烁
  const plinthCap = new THREE.Mesh(
    new THREE.BoxGeometry(plinthSize + 0.9, corniceH, plinthSize + 0.9),
    [inlay, inlay, marble, inlay, inlay, inlay],
  );
  plinthCap.position.set(0, plinthTopY - corniceH / 2, 0);
  plinthCap.userData.keepUv = true;
  root.add(plinthCap);

  // 2. 主体切角陵墓核心（内收至 46.0 m、高度略低于屋顶板，杜绝与屋顶板/拱龛后壁共面闪烁）
  const wallH = 25.5;
  const core = new THREE.Mesh(chamferPrism(46.0, wallH - 1.4, 7.8), marble);
  core.position.y = plinthTopY;
  core.userData.skipLines = true;
  root.add(core);

  // 屋顶整板（向内微收 0.25 m、顶面略低 0.05 m，避免与外立面墙体及边缘线共面 Z-fighting）
  const roofDeck = new THREE.Mesh(chamferPrism(56.4, 1.25, 9.35), marble);
  roofDeck.position.y = plinthTopY + wallH - 1.3;
  roofDeck.userData.skipLines = true;
  root.add(roofDeck);

  // 夜间微弱拱龛烛光材质
  const archGlowMat = new THREE.MeshStandardMaterial({
    color: 0x3a2b1c,
    emissive: 0xe6a15c,
    emissiveIntensity: 0.0,
    roughness: 0.6,
    transparent: true,
    opacity: 0.85,
  });

  const innerLampMeshes: THREE.Mesh[] = [];
  // 四向主立面（南/东/北/西）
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
  // 四个 45° 切角立面
  for (const yaw of [Math.PI / 4, (3 * Math.PI) / 4, -(3 * Math.PI) / 4, -Math.PI / 4]) {
    buildChamferFacade(root, marble, recessMat, jaliMat, inlay, yaw, plinthTopY);
  }

  // 3. 屋顶四角 8 柱镂空八角凉亭（Chhatri，紧凑环绕主穹顶）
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

  // 4. 高鼓座（Drum）、饱满光滑双层洋葱大穹顶、顶部倒置莲花冠与镀金青铜宝顶（总高 ~76 m）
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
  // 鼓座上下精致环形线脚
  cyl(root, inlay, drumR * 1.03, drumR * 1.04, 0.65, 0, drumBaseY, 0, 48);
  cyl(root, inlay, drumR * 1.03, drumR * 1.03, 0.6, 0, drumBaseY + drumH - 0.6, 0, 48);

  const domeBaseY = drumBaseY + drumH; // 43.3 m
  const domeH = 24.4;
  const domeMesh = new THREE.Mesh(createTajDomeGeometry(drumR, 16.0, domeH, 52), domeMarble);
  domeMesh.position.y = domeBaseY;
  domeMesh.userData.keepUv = true;
  root.add(domeMesh);

  // 穹顶顶端倒置莲花瓣冠（Padmakosa）
  const lotusCrown = createInvertedLotusCrown(4.1, 3.0, 24);
  lotusCrown.position.y = domeBaseY + domeH - 1.5;
  root.add(lotusCrown);

  // 约 9.5 m 高镀金青铜新月宝顶（Kalasha Finial）
  const mainFinial = createKalashaFinial(1.12);
  mainFinial.position.y = domeBaseY + domeH + 0.95;
  root.add(mainFinial);

  // 5. 四座外倾宣礼塔（坐落于 95 m 大理石台基四角 ±43.5 m）
  createMinaret(root, marble, inlay, -43.5, -43.5, plinthTopY);
  createMinaret(root, marble, inlay, 43.5, -43.5, plinthTopY);
  createMinaret(root, marble, inlay, -43.5, 43.5, plinthTopY);
  createMinaret(root, marble, inlay, 43.5, 43.5, plinthTopY);

  // 6. 西侧清真寺与东侧答礼殿（Jawab）：56.6 m × 23.4 m × 20.3 m，位于露台东西两翼 x = ±118 m
  const flankPavilion = (x: number) => {
    const g = new THREE.Group();
    box(g, red, 25.0, 1.4, 58.0, 0, terraceH, 0);
    box(g, red, 23.4, 13.6, 56.6, 0, terraceH + 1.4, 0);
    box(g, marble, 24.0, 0.65, 57.2, 0, terraceH + 15.0, 0);

    const domeSpecs: Array<[number, number, number]> = [
      [-15.5, 4.4, 6.4],
      [0, 5.8, 8.6],
      [15.5, 4.4, 6.4],
    ];
    for (const [dz, r, h] of domeSpecs) {
      cyl(g, red, r * 0.96, r * 1.02, 2.4, 0, terraceH + 15.6, dz, 20);
      const cap = new THREE.Mesh(createTajDomeGeometry(r * 0.96, r * 1.08, h, 28), domeMarble);
      cap.position.set(0, terraceH + 18.0, dz);
      cap.userData.keepUv = true;
      g.add(cap);
    }

    // 面向中央陵墓一侧的中央大拱门与两侧小拱门
    const faceX = x > 0 ? -11.75 : 11.75;
    const archRotY = x > 0 ? -Math.PI / 2 : Math.PI / 2;
    const mainArch = new THREE.Mesh(new THREE.ShapeGeometry(roundArchShape(8.8, 10.6), 18), dark);
    mainArch.rotation.y = archRotY;
    mainArch.position.set(faceX, terraceH + 1.4, 0);
    g.add(mainArch);

    for (const sz of [-16.0, 16.0]) {
      const sideArch = new THREE.Mesh(new THREE.ShapeGeometry(roundArchShape(5.4, 7.6), 18), dark);
      sideArch.rotation.y = archRotY;
      sideArch.position.set(faceX, terraceH + 1.4, sz);
      g.add(sideArch);
    }

    g.position.x = x;
    root.add(g);
  };
  flankPavilion(-118);
  flankPavilion(118);

  // 7. 查尔巴赫四分园十字倒影水道（296 m × 296 m 园林尺度，中心水榭位于 z = 198 m）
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

  // 8. 泰姬陵月夜：柔和银白月华照亮白大理石穹顶，拱龛深处仅透出微弱暖烛光 + 水渠低矮庭院灯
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
