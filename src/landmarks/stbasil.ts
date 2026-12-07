import * as THREE from "three";
import { type SurfaceKit } from "../surfaces";
import { box, cyl, stone } from "./_shared";

/**
 * 程序化生成俄式红砖白石线脚墙面纹理（带拱形窄窗，支持昼/夜双贴图）
 */
function makeRussianBrickMaps(night: boolean): { map: THREE.CanvasTexture | null; bumpMap: THREE.CanvasTexture | null } {
  if (typeof document === "undefined") return { map: null, bumpMap: null };
  const w = 512;
  const h = 512;
  const cv = document.createElement("canvas");
  cv.width = w;
  cv.height = h;
  const ctx = cv.getContext("2d");
  const bv = document.createElement("canvas");
  bv.width = w;
  bv.height = h;
  const btx = bv.getContext("2d");
  if (!ctx || !btx) return { map: null, bumpMap: null };

  ctx.fillStyle = night ? "#381812" : "#ad4232";
  ctx.fillRect(0, 0, w, h);
  btx.fillStyle = "#848484";
  btx.fillRect(0, 0, w, h);

  const rows = 24;
  const rh = h / rows;
  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * 24;
    for (let x = -24; x < w + 24; x += 48) {
      const v = ((r * 29 + x * 11) % 15) - 7;
      if (!night) {
        ctx.fillStyle = `rgb(${172 + v},${66 + Math.floor(v * 0.4)},${50 + Math.floor(v * 0.35)})`;
        ctx.fillRect(x + off + 2, r * rh + 2, 44, rh - 4);
      }
      const bShade = 136 + v * 2;
      btx.fillStyle = `rgb(${bShade},${bShade},${bShade})`;
      btx.fillRect(x + off + 2, r * rh + 2, 44, rh - 4);
    }
    ctx.fillStyle = night ? "rgba(18,6,4,0.45)" : "rgba(232,222,208,0.2)";
    ctx.fillRect(0, r * rh, w, 2);
    btx.fillStyle = "#525252";
    btx.fillRect(0, r * rh, w, 2.5);
  }

  ctx.fillStyle = night ? "#5c5144" : "#efe8da";
  ctx.fillRect(0, 0, w, 26);
  ctx.fillRect(0, h - 28, w, 28);
  btx.fillStyle = "#c8c8c8";
  btx.fillRect(0, 0, w, 26);
  btx.fillRect(0, h - 28, w, 28);

  for (const cx of [96, 256, 416]) {
    ctx.fillStyle = night ? "#665a4c" : "#f2ece0";
    ctx.beginPath();
    ctx.moveTo(cx - 34, 376);
    ctx.lineTo(cx - 34, 184);
    ctx.quadraticCurveTo(cx - 34, 124, cx, 108);
    ctx.quadraticCurveTo(cx + 34, 124, cx + 34, 184);
    ctx.lineTo(cx + 34, 376);
    ctx.closePath();
    ctx.fill();

    btx.fillStyle = "#d8d8d8";
    btx.beginPath();
    btx.moveTo(cx - 34, 376);
    btx.lineTo(cx - 34, 184);
    btx.quadraticCurveTo(cx - 34, 124, cx, 108);
    btx.quadraticCurveTo(cx + 34, 124, cx + 34, 184);
    btx.lineTo(cx + 34, 376);
    btx.closePath();
    btx.fill();

    ctx.fillStyle = night ? "#ffbe55" : "#261e1b";
    ctx.beginPath();
    ctx.moveTo(cx - 22, 364);
    ctx.lineTo(cx - 22, 190);
    ctx.quadraticCurveTo(cx - 22, 144, cx, 132);
    ctx.quadraticCurveTo(cx + 22, 144, cx + 22, 190);
    ctx.lineTo(cx + 22, 364);
    ctx.closePath();
    ctx.fill();

    btx.fillStyle = "#282828";
    btx.beginPath();
    btx.moveTo(cx - 22, 364);
    btx.lineTo(cx - 22, 190);
    btx.quadraticCurveTo(cx - 22, 144, cx, 132);
    btx.quadraticCurveTo(cx + 22, 144, cx + 22, 190);
    btx.lineTo(cx + 22, 364);
    ctx.closePath();
    btx.fill();
  }

  const map = new THREE.CanvasTexture(cv);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.ClampToEdgeWrapping;
  map.colorSpace = THREE.SRGBColorSpace;

  const bumpMap = new THREE.CanvasTexture(bv);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.ClampToEdgeWrapping;

  return { map, bumpMap };
}

/**
 * 程序化生成无缝俄式红砖砌面贴图与同步凹凸贴图（无假窗，用于底层拱廊基座 Podklet、入口门廊与中央尖塔）
 */
function makePlainRussianBrickMaps(): { map: THREE.CanvasTexture | null; bumpMap: THREE.CanvasTexture | null } {
  if (typeof document === "undefined") return { map: null, bumpMap: null };
  const w = 512;
  const h = 512;
  const cv = document.createElement("canvas");
  cv.width = w;
  cv.height = h;
  const ctx = cv.getContext("2d");
  const bv = document.createElement("canvas");
  bv.width = w;
  bv.height = h;
  const btx = bv.getContext("2d");
  if (!ctx || !btx) return { map: null, bumpMap: null };

  // 统一与上层礼拜堂一致的莫斯科陶红砖与柔和灰缝色调（避免底层偏粉白）
  ctx.fillStyle = "#9c4738";
  ctx.fillRect(0, 0, w, h);
  btx.fillStyle = "#565656";
  btx.fillRect(0, 0, w, h);

  const rows = 20;
  const rh = h / rows;
  const bw = 64;
  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * (bw / 2);
    for (let x = -bw; x < w + bw; x += bw) {
      const hash = ((r * 47 + x * 13) % 19) - 9;
      const rr = Math.min(196, Math.max(142, 172 + hash));
      const gg = Math.min(82, Math.max(50, 66 + Math.round(hash * 0.4)));
      const bb = Math.min(64, Math.max(38, 50 + Math.round(hash * 0.35)));
      ctx.fillStyle = `rgb(${rr},${gg},${bb})`;
      ctx.fillRect(x + off + 1.5, r * rh + 1.5, bw - 3, rh - 3);

      const bvVal = 178 + Math.round(hash * 2.2);
      btx.fillStyle = `rgb(${bvVal},${bvVal},${bvVal})`;
      btx.fillRect(x + off + 1.5, r * rh + 1.5, bw - 3, rh - 3);
    }
    // 细腻柔和的水平灰缝线（与上层礼拜堂协调一致）
    ctx.fillStyle = "rgba(232, 222, 208, 0.20)";
    ctx.fillRect(0, r * rh, w, 1.5);
  }

  // 细微红砖历史风化与泛碱颗粒
  for (let i = 0; i < 650; i++) {
    const px = (i * 89) % w;
    const py = (i * 53) % h;
    ctx.fillStyle = i % 3 === 0 ? "rgba(65,24,18,0.09)" : "rgba(242,234,220,0.07)";
    ctx.fillRect(px, py, 2 + (i % 3), 2);
  }

  const map = new THREE.CanvasTexture(cv);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;

  const bumpMap = new THREE.CanvasTexture(bv);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  return { map, bumpMap };
}

type DomePattern = "spiral" | "diamond" | "vertical" | "scales";

/**
 * 程序化生成圣瓦西里大教堂标志性彩色洋葱头穹顶纹理：
 * 支持螺旋条纹（红白、蓝白、绿黄）、菠萝菱格（绿黄、红绿）、竖向棱肋（金绿、翠白）与彩釉鱼鳞
 */
function makeOnionDomeTexture(
  pattern: DomePattern,
  colorA: string,
  colorB: string,
  accent?: string,
): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const cv = document.createElement("canvas");
  cv.width = 512;
  cv.height = 256;
  const ctx = cv.getContext("2d");
  if (!ctx) return null;

  ctx.fillStyle = colorA;
  ctx.fillRect(0, 0, 512, 256);

  if (pattern === "spiral") {
    const stripes = 12;
    const sw = 512 / stripes;
    for (let i = -stripes; i < stripes * 2; i++) {
      ctx.fillStyle = i % 2 === 0 ? colorA : colorB;
      ctx.beginPath();
      ctx.moveTo(i * sw, 0);
      ctx.lineTo((i + 1) * sw, 0);
      ctx.lineTo((i + 1) * sw + 220, 256);
      ctx.lineTo(i * sw + 220, 256);
      ctx.closePath();
      ctx.fill();
    }
    // 细金棱线勾勒螺旋立体脊
    ctx.strokeStyle = accent ?? "rgba(255,245,210,0.45)";
    ctx.lineWidth = 3;
    for (let i = -stripes; i < stripes * 2; i++) {
      ctx.beginPath();
      ctx.moveTo(i * sw, 0);
      ctx.lineTo(i * sw + 220, 256);
      ctx.stroke();
    }
  } else if (pattern === "diamond") {
    const cols = 16;
    const rows = 8;
    const cw = 512 / cols;
    const rh = 256 / rows;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const cx = (c + 0.5) * cw;
        const cy = (r + 0.5) * rh;
        ctx.fillStyle = (r + c) % 2 === 0 ? colorA : colorB;
        ctx.beginPath();
        ctx.moveTo(cx, cy - rh * 0.55);
        ctx.lineTo(cx + cw * 0.55, cy);
        ctx.lineTo(cx, cy + rh * 0.55);
        ctx.lineTo(cx - cw * 0.55, cy);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = accent ?? "rgba(255,255,255,0.45)";
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }
  } else if (pattern === "vertical") {
    const ribs = 16;
    const rw = 512 / ribs;
    for (let i = 0; i < ribs; i++) {
      ctx.fillStyle = i % 2 === 0 ? colorA : colorB;
      ctx.fillRect(i * rw, 0, rw, 256);
      ctx.fillStyle = accent ?? "rgba(255,255,255,0.28)";
      ctx.fillRect(i * rw, 0, 2.5, 256);
    }
  } else {
    // 彩釉波浪鱼鳞
    const cols = 14;
    const rows = 8;
    const cw = 512 / cols;
    const rh = 256 / rows;
    for (let r = 0; r <= rows; r++) {
      const off = (r % 2) * (cw / 2);
      for (let c = -1; c <= cols; c++) {
        ctx.fillStyle = (r + c) % 2 === 0 ? colorA : colorB;
        ctx.beginPath();
        ctx.arc(c * cw + off, r * rh, cw * 0.58, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = accent ?? "#f5d782";
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }
  }

  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 构建经典饱满俄式洋葱头穹顶 LatheGeometry（带底部收腰与顶部优雅尖颈）
 */
function makeOnionDomeGeo(radius: number, height: number, radialSegs = 36, spiralTwist = 0): THREE.BufferGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(radius * 0.62, 0.0),
    new THREE.Vector2(radius * 0.88, height * 0.14),
    new THREE.Vector2(radius * 1.04, height * 0.32),
    new THREE.Vector2(radius * 0.96, height * 0.52),
    new THREE.Vector2(radius * 0.68, height * 0.7),
    new THREE.Vector2(radius * 0.34, height * 0.84),
    new THREE.Vector2(radius * 0.14, height * 0.94),
    new THREE.Vector2(0.02, height),
  ];
  const geo = new THREE.LatheGeometry(pts, radialSegs);
  // 雕刻 12 道立体棱瓣（含螺旋扭转，呼应圣瓦西里大教堂真实立体洋葱头棱纹）
  const pos = geo.getAttribute("position");
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const r = Math.hypot(x, z);
    if (r < 0.08) continue;
    const t = THREE.MathUtils.clamp(y / height, 0, 1);
    const ang = Math.atan2(z, x);
    const envelope = Math.sin(t * Math.PI);
    const lobe = Math.cos(ang * 12 + t * spiralTwist) * (radius * 0.042) * envelope;
    const scale = (r + lobe) / r;
    pos.setX(i, x * scale);
    pos.setZ(i, z * scale);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/**
 * 构建俄式东正教三横杠镀金十字架
 */
function addOrthodoxCross(parent: THREE.Object3D, goldMat: THREE.Material, x: number, y: number, z: number, scale = 1) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.scale.setScalar(scale);
  // 底座金球（Яблоко）
  const orb = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), goldMat);
  orb.position.y = 0.35;
  g.add(orb);
  // 主竖杆
  box(g, goldMat, 0.14, 3.2, 0.14, 0, 0.4, 0);
  // 上短横杠、中长横杠、下斜短横杠
  box(g, goldMat, 0.85, 0.12, 0.12, 0, 2.9, 0);
  box(g, goldMat, 1.65, 0.14, 0.14, 0, 2.25, 0);
  const slant = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.11, 0.11), goldMat);
  slant.position.set(0, 1.35, 0);
  slant.rotation.z = 0.36;
  g.add(slant);
  parent.add(g);
}

/**
 * 莫斯科红场圣瓦西里大教堂（Saint Basil's Cathedral / Покровский собор）凯旋门级精细 1:1 真实世界尺度版：
 * - 总高 47.5 m，沿红场轴线（modelHeading: 342°，+Z 面向红场与米宁-波扎尔斯基雕像）精确校准
 * - 红砖白石拱廊基座（Podklet）+ 两座带绿釉尖顶的俄式门廊（Крыльцо）
 * - 中央 47.5 m 圣母代祷八角尖顶主教堂（三层白色俄式火焰山墙 Kokoshniki + 八棱红砖金脊尖塔 + 金色洋葱头与十字架）
 * - 周围 8 座独立礼拜堂（4 座大型正交八角主礼拜堂 + 4 座对角小礼拜堂）+ 1588 年增建的东北角第 10 座圣瓦西里礼拜堂
 * - 每座礼拜堂配备独一无二的程序化彩色旋纹/菱格/竖肋洋葱头穹顶（keepUv = true）与镀金东正教十字架
 * - 东南角标志性绿釉八角尖顶钟楼（Колокольня，带八面拱形开放钟室与悬挂青铜古钟）
 * - 红场前方花岗岩基座与米宁-波扎尔斯基青铜雕塑群 + Three.js r184 物理光强夜间莫斯科红场暖金泛光
 */
export function createSaintBasilsCathedral(_kit: SurfaceKit): THREE.Group {
  const root = new THREE.Group();

  const { map: brickDayTex, bumpMap: brickBumpMap } = makeRussianBrickMaps(false);
  const { map: brickNightTex } = makeRussianBrickMaps(true);

  const brickFacadeMat = new THREE.MeshStandardMaterial({
    color: brickDayTex ? 0xffffff : 0xb04130,
    map: brickDayTex,
    bumpMap: brickBumpMap,
    bumpScale: 0.55,
    emissive: 0x000000,
    emissiveMap: brickNightTex,
    emissiveIntensity: 0.0,
    roughness: 0.84,
    metalness: 0.04,
  });
  const { map: plainBrickTex, bumpMap: plainBrickBump } = makePlainRussianBrickMaps();
  const brickSolidMat = new THREE.MeshStandardMaterial({
    color: plainBrickTex ? 0xffffff : 0xb24331,
    map: plainBrickTex,
    bumpMap: plainBrickBump,
    bumpScale: 0.48,
    roughness: 0.86,
    metalness: 0.04,
  });
  brickSolidMat.userData.metersPerTile = 3.8;
  const brickDarkMat = stone(0x883124, 0.9, 0.04);
  const whiteStoneMat = stone(0xf0e9dc, 0.72, 0.04); // 莫斯科经典白石线脚与火焰山墙
  const greenTileMat = new THREE.MeshStandardMaterial({
    color: 0x1e6f48, // 俄式孔雀绿彩釉瓦片尖顶
    roughness: 0.36,
    metalness: 0.22,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf4c44e,
    emissive: 0x5c3c08,
    emissiveIntensity: 0.08,
    roughness: 0.24,
    metalness: 0.88,
  });
  const bronzeMat = new THREE.MeshStandardMaterial({
    color: 0x4b5548,
    roughness: 0.48,
    metalness: 0.65,
  });
  const warmArchGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xffa726,
    emissiveIntensity: 0.0,
    roughness: 0.3,
  });

  // 1. 红场玄武岩微基台与圣瓦西里红砖拱廊底层（Podklet，y = 0 ~ 6.4 m）
  // 去除外围方形灰石广场底座，教堂红砖底层直接贴合红场卫星底图（y = 0）

  // 八角十字形主底座台基（高 6.4 m）
  box(root, brickSolidMat, 30, 6.42, 30, 0, 0.0, 0);
  box(root, brickSolidMat, 36, 6.12, 18, 0, 0.0, 0);
  box(root, brickSolidMat, 18, 6.08, 36, 0, 0.0, 0);
  // 白石基座勒脚与拱廊挑檐（错开顶面标高 0.04m 彻底消除十字共面闪烁）
  box(root, whiteStoneMat, 31.2, 0.75, 31.2, 0, 6.42, 0);
  box(root, whiteStoneMat, 37.2, 0.66, 19.2, 0, 6.12, 0);
  box(root, whiteStoneMat, 19.2, 0.62, 37.2, 0, 6.12, 0);

  // 底层四面真实深凹白石拱廊门洞（彻底替代反相 archSlab）
  const createRussianArch = (w: number, h: number, depth: number, mat: THREE.Material) => {
    const r = w / 2;
    const sh = new THREE.Shape();
    sh.moveTo(-r, 0);
    sh.lineTo(r, 0);
    sh.lineTo(r, h - r);
    sh.absarc(0, h - r, r, 0, Math.PI, false);
    sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false });
    g.translate(0, 0, -depth / 2);
    const m = new THREE.Mesh(g, mat);
    m.userData.skipLines = true;
    return m;
  };
  const portalVoidMat = stone(0x211916, 0.95);
  for (const yaw of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
    const sideG = new THREE.Group();
    sideG.rotation.y = yaw;
    for (const ax of [-5.2, 0, 5.2]) {
      const outer = createRussianArch(3.8, 4.6, 0.55, whiteStoneMat);
      outer.position.set(ax, 0.8, 17.85);
      sideG.add(outer);
      const inner = createRussianArch(2.5, 3.6, 0.65, portalVoidMat);
      inner.position.set(ax, 0.8, 17.92);
      sideG.add(inner);
      const glow = createRussianArch(2.1, 3.1, 0.16, warmArchGlowMat);
      glow.position.set(ax, 0.9, 18.18);
      glow.visible = false;
      glow.userData.isArchGlow = true;
      sideG.add(glow);
    }
    root.add(sideG);
  }

  // 两座标志性绿釉尖顶入口门廊（Крыльцо，分别位于面向红场的北西侧与西侧）
  for (const [px, pz] of [
    [9.5, 16.5],
    [16.5, 8.5],
  ] as const) {
    box(root, brickSolidMat, 6.2, 7.6, 6.2, px, 0.0, pz);
    box(root, whiteStoneMat, 6.8, 0.7, 6.8, px, 7.6, pz);
    const tent = new THREE.Mesh(new THREE.ConeGeometry(4.4, 7.2, 4), greenTileMat);
    tent.rotation.y = Math.PI / 4;
    tent.position.set(px, 8.3 + 3.6, pz);
    root.add(tent);
    addOrthodoxCross(root, goldMat, px, 15.4, pz, 0.55);
  }

  // 2. 辅助函数：围绕圆柱/八角塔身生成一圈白色火焰山墙（Kokoshniki / 俄式洋葱头装饰拱）
  const addKokoshnikRing = (
    parent: THREE.Object3D,
    count: number,
    ringRadius: number,
    y: number,
    archW: number,
    archH: number,
  ) => {
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2;
      const g = new THREE.Group();
      g.position.set(Math.sin(ang) * ringRadius, y, Math.cos(ang) * ringRadius);
      g.rotation.y = ang;
      // 圆润俄式葱形火焰拱（Kokoshnik：白石拱外廓 + 红砖深凹心）
      const outer = createRussianArch(archW * 0.96, archH, 0.38, whiteStoneMat);
      g.add(outer);
      const inner = createRussianArch(archW * 0.62, archH * 0.72, 0.44, brickDarkMat);
      inner.position.z = 0.04;
      g.add(inner);
      parent.add(g);
    }
  };

  // 3. 中央 47.5 m 圣母代祷八角尖顶主教堂（Church of the Intercession）
  const centerGroup = new THREE.Group();
  // 主八角红砖塔身（y = 6.8 ~ 25.5 m）
  const centerShaft = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 6.4, 18.8, 8), brickFacadeMat);
  centerShaft.position.y = 6.8 + 9.4;
  centerShaft.userData.keepUv = true;
  centerGroup.add(centerShaft);

  // 塔身白色八角腰线与三层层叠俄式火焰山墙（Kokoshniki）
  cyl(centerGroup, whiteStoneMat, 6.1, 6.3, 0.85, 0, 14.5, 0, 8);
  cyl(centerGroup, whiteStoneMat, 5.8, 6.0, 0.9, 0, 24.8, 0, 8);
  addKokoshnikRing(centerGroup, 8, 5.5, 25.0, 3.8, 3.4);
  addKokoshnikRing(centerGroup, 8, 4.9, 27.0, 3.2, 2.8);
  addKokoshnikRing(centerGroup, 8, 4.3, 28.6, 2.6, 2.2);

  // 高耸八棱红砖尖塔（Шатёр，y = 26.5 ~ 41.2 m）
  const tentH = 14.8;
  const centralTent = new THREE.Mesh(new THREE.ConeGeometry(5.1, tentH, 8), brickSolidMat);
  centralTent.position.y = 26.5 + tentH / 2;
  centerGroup.add(centralTent);

  // 尖塔表面三圈白石绿釉横向饰带 + 8 条金色垂脊线
  for (const frac of [0.24, 0.52, 0.76]) {
    const r = 5.1 * (1 - frac) + 0.18;
    cyl(centerGroup, frac === 0.52 ? greenTileMat : whiteStoneMat, r - 0.12, r + 0.12, 0.65, 0, 26.5 + tentH * frac, 0, 8);
  }
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const ribPts = [
      new THREE.Vector3(Math.sin(ang) * 5.05, 26.8, Math.cos(ang) * 5.05),
      new THREE.Vector3(Math.sin(ang) * 1.15, 40.8, Math.cos(ang) * 1.15),
    ];
    const rib = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ribPts), 8, 0.14, 5, false), goldMat);
    rib.userData.skipLines = true;
    centerGroup.add(rib);
  }

  // 塔顶八角采光鼓座 + 灿烂镀金洋葱头穹顶 + 东正教十字架（最高点 47.5 m）
  cyl(centerGroup, whiteStoneMat, 1.65, 1.85, 2.4, 0, 40.4, 0, 8);
  const centralDome = new THREE.Mesh(makeOnionDomeGeo(2.35, 3.4, 24), goldMat);
  centralDome.position.y = 42.4;
  centerGroup.add(centralDome);
  addOrthodoxCross(centerGroup, goldMat, 0, 45.6, 0, 0.78);
  root.add(centerGroup);

  // 4. 周围 8 座对称礼拜堂 + 第 10 座圣瓦西里礼拜堂（每座拥有独立高度、比例与标志性彩色穹顶图案）
  const domeMats: THREE.MeshStandardMaterial[] = [];

  interface ChapelSpec {
    x: number;
    z: number;
    shaftR: number;
    shaftH: number;
    drumR: number;
    drumH: number;
    domeR: number;
    domeH: number;
    pattern: DomePattern;
    colorA: string;
    colorB: string;
    accent?: string;
    sides: number;
  }

  const chapels: ChapelSpec[] = [
    // 四座大型正交八角主礼拜堂（东、西、南、北，高 ~33–36 m）
    // 北侧主礼拜堂（+Z 面向红场）：标志性蓝白螺旋条纹穹顶
    { x: 0, z: 11.4, shaftR: 4.1, shaftH: 15.2, drumR: 2.6, drumH: 4.4, domeR: 3.9, domeH: 6.2, pattern: "spiral", colorA: "#1d5ca8", colorB: "#f8fafc", accent: "#93c5fd", sides: 8 },
    // 南侧主礼拜堂（-Z）：标志性红白螺旋条纹穹顶
    { x: 0, z: -11.4, shaftR: 4.1, shaftH: 15.0, drumR: 2.6, drumH: 4.3, domeR: 3.85, domeH: 6.1, pattern: "spiral", colorA: "#c82828", colorB: "#f8fafc", accent: "#fca5a5", sides: 8 },
    // 西侧主礼拜堂（+X 靠近克里姆林宫）：绿黄菠萝菱格穹顶
    { x: 11.4, z: 0, shaftR: 4.0, shaftH: 14.6, drumR: 2.55, drumH: 4.2, domeR: 3.8, domeH: 6.0, pattern: "diamond", colorA: "#1b7a46", colorB: "#eab308", accent: "#fef08a", sides: 8 },
    // 东侧主礼拜堂（-X 靠近古姆百货）：绿白螺旋条纹穹顶
    { x: -11.4, z: 0, shaftR: 4.0, shaftH: 14.8, drumR: 2.55, drumH: 4.3, domeR: 3.85, domeH: 6.1, pattern: "spiral", colorA: "#167a48", colorB: "#f5f5f4", accent: "#86efac", sides: 8 },

    // 四座对角次礼拜堂（西北、东北、西南、东南，高 ~24–28 m，错落形成篝火升腾层次）
    // 西北角：红绿菱格穹顶
    { x: 8.6, z: 8.6, shaftR: 2.95, shaftH: 11.2, drumR: 1.95, drumH: 3.2, domeR: 2.95, domeH: 4.8, pattern: "diamond", colorA: "#c92a2a", colorB: "#1e7a48", accent: "#fde047", sides: 8 },
    // 东北角：金黄与翠绿竖肋穹顶
    { x: -8.6, z: 8.6, shaftR: 2.95, shaftH: 11.4, drumR: 1.95, drumH: 3.2, domeR: 2.95, domeH: 4.9, pattern: "vertical", colorA: "#e6aa22", colorB: "#1b7444", accent: "#fef08a", sides: 8 },
    // 西南角：红金彩釉鱼鳞穹顶
    { x: 8.6, z: -8.6, shaftR: 2.9, shaftH: 10.8, drumR: 1.9, drumH: 3.1, domeR: 2.85, domeH: 4.6, pattern: "scales", colorA: "#b91c1c", colorB: "#f59e0b", accent: "#fef3c7", sides: 8 },
    // 东南角：蓝金竖肋穹顶
    { x: -8.6, z: -8.6, shaftR: 2.9, shaftH: 11.0, drumR: 1.9, drumH: 3.1, domeR: 2.9, domeH: 4.7, pattern: "vertical", colorA: "#1d4ed8", colorB: "#f5c445", accent: "#e0f2fe", sides: 8 },

    // 第 10 座圣瓦西里礼拜堂（1588 年增建于东北外侧）：翠绿配金黄菱格小洋葱头
    { x: -12.8, z: 11.2, shaftR: 2.5, shaftH: 9.2, drumR: 1.65, drumH: 2.6, domeR: 2.45, domeH: 4.0, pattern: "diamond", colorA: "#15803d", colorB: "#facc15", accent: "#ffffff", sides: 8 },
  ];

  for (const ch of chapels) {
    const cg = new THREE.Group();
    cg.position.set(ch.x, 6.4, ch.z);

    // 红砖塔身（带拱窗纹理）
    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(ch.shaftR * 0.94, ch.shaftR * 1.04, ch.shaftH, ch.sides),
      brickFacadeMat,
    );
    shaft.position.y = ch.shaftH / 2;
    shaft.userData.keepUv = true;
    cg.add(shaft);

    // 塔身中段与顶部白石檐口环
    cyl(cg, whiteStoneMat, ch.shaftR * 1.02, ch.shaftR * 1.06, 0.55, 0, ch.shaftH * 0.48, 0, ch.sides);
    cyl(cg, whiteStoneMat, ch.shaftR * 0.98, ch.shaftR * 1.04, 0.65, 0, ch.shaftH - 0.3, 0, ch.sides);

    // 两层白色火焰山墙（Kokoshniki）
    addKokoshnikRing(cg, 8, ch.shaftR * 0.9, ch.shaftH - 0.1, ch.shaftR * 0.68, ch.shaftR * 0.62);
    addKokoshnikRing(cg, 8, ch.drumR * 1.08, ch.shaftH + 1.15, ch.drumR * 0.72, ch.drumR * 0.68);

    // 穹顶圆柱鼓座（Барабан）+ 白石窗套
    const drumY = ch.shaftH + 0.6;
    const drum = new THREE.Mesh(
      new THREE.CylinderGeometry(ch.drumR, ch.drumR * 1.04, ch.drumH, 16),
      brickFacadeMat,
    );
    drum.position.y = drumY + ch.drumH / 2;
    drum.userData.keepUv = true;
    cg.add(drum);
    cyl(cg, whiteStoneMat, ch.drumR * 1.08, ch.drumR * 1.08, 0.45, 0, drumY + ch.drumH - 0.25, 0, 16);

    // 彩色程序化洋葱头穹顶（keepUv = true！）
    const domeTex = makeOnionDomeTexture(ch.pattern, ch.colorA, ch.colorB, ch.accent);
    const domeMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: domeTex,
      roughness: 0.34,
      metalness: 0.22,
    });
    domeMats.push(domeMat);

    const domeY = drumY + ch.drumH;
    const twist = ch.pattern === "spiral" ? 3.2 : 0;
    const domeMesh = new THREE.Mesh(makeOnionDomeGeo(ch.domeR, ch.domeH, 36, twist), domeMat);
    domeMesh.position.y = domeY;
    domeMesh.userData.keepUv = true;
    cg.add(domeMesh);

    // 镀金东正教十字架
    addOrthodoxCross(cg, goldMat, 0, domeY + ch.domeH - 0.15, 0, ch.domeR / 3.9 * 0.82);

    root.add(cg);
  }

  // 5. 东南角标志性绿釉八角尖顶钟楼（Bell Tower / Колокольня，高 ~35 m）
  const bellGroup = new THREE.Group();
  bellGroup.position.set(-15.5, 0.0, -14.8);
  // 红砖白角方形底层底座（y = 0 ~ 12.2 m）
  box(bellGroup, brickSolidMat, 9.2, 12.2, 9.2, 0, 0, 0);
  box(bellGroup, whiteStoneMat, 9.8, 0.75, 9.8, 0, 11.8, 0);
  // 开放式八角钟室（8 根白石红砖柱 + 悬吊青铜古钟）
  const belfryY = 12.5;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    cyl(bellGroup, whiteStoneMat, 0.48, 0.55, 5.8, Math.sin(a) * 3.5, belfryY, Math.cos(a) * 3.5, 8);
  }
  // 钟室内悬挂的青铜大钟
  const bell = new THREE.Mesh(new THREE.ConeGeometry(1.35, 2.2, 14), bronzeMat);
  bell.position.set(0, belfryY + 2.8, 0);
  bellGroup.add(bell);
  cyl(bellGroup, whiteStoneMat, 4.1, 4.3, 0.75, 0, belfryY + 5.7, 0, 8);
  addKokoshnikRing(bellGroup, 8, 3.85, belfryY + 6.2, 2.5, 2.1);

  // 高耸孔雀绿彩釉八角尖顶（y = 18.8 ~ 30.8 m）
  const bellTent = new THREE.Mesh(new THREE.ConeGeometry(3.85, 12.0, 8), greenTileMat);
  bellTent.position.y = 18.8 + 6.0;
  bellGroup.add(bellTent);
  for (const frac of [0.28, 0.58]) {
    const r = 3.85 * (1 - frac) + 0.14;
    cyl(bellGroup, whiteStoneMat, r - 0.1, r + 0.1, 0.5, 0, 18.8 + 12.0 * frac, 0, 8);
  }
  cyl(bellGroup, whiteStoneMat, 0.95, 1.1, 1.6, 0, 30.2, 0, 8);
  const bellDome = new THREE.Mesh(makeOnionDomeGeo(1.45, 2.2, 18), goldMat);
  bellDome.position.y = 31.6;
  bellGroup.add(bellDome);
  addOrthodoxCross(bellGroup, goldMat, 0, 33.7, 0, 0.55);
  root.add(bellGroup);

  // 6. 红场前方米宁与波扎尔斯基青铜雕塑纪念碑（+Z 广场入口前）
  const monGroup = new THREE.Group();
  monGroup.position.set(0, 0.0, 24.5);
  box(monGroup, stone(0x8c7b72, 0.78, 0.08), 4.6, 0.8, 3.6, 0, 0, 0);
  box(monGroup, stone(0x7c665c, 0.72, 0.1), 3.4, 3.2, 2.4, 0, 0.8, 0);
  // 双人青铜雕像简影
  cyl(monGroup, bronzeMat, 0.52, 0.62, 2.6, -0.55, 4.0, 0, 8);
  cyl(monGroup, bronzeMat, 0.48, 0.58, 2.2, 0.6, 4.0, 0, 8);
  const h1 = new THREE.Mesh(new THREE.SphereGeometry(0.36, 8, 6), bronzeMat);
  h1.position.set(-0.55, 6.85, 0);
  const h2 = new THREE.Mesh(new THREE.SphereGeometry(0.34, 8, 6), bronzeMat);
  h2.position.set(0.6, 6.45, 0);
  monGroup.add(h1, h2);
  root.add(monGroup);

  // 7. 夜间莫斯科红场经典暖金建筑泛光照明（Three.js r184 物理光强）
  const frontLight = new THREE.PointLight(0xffcf86, 0, 68, 1.65);
  frontLight.position.set(0, 20, 24);
  const westLight = new THREE.PointLight(0xffbe6b, 0, 62, 1.65);
  westLight.position.set(22, 22, 6);
  const eastLight = new THREE.PointLight(0xffc978, 0, 62, 1.65);
  eastLight.position.set(-22, 20, -4);
  const spireLight = new THREE.PointLight(0xffe4a8, 0, 56, 1.65);
  spireLight.position.set(6, 44, 10);
  const belfryLight = new THREE.PointLight(0xffb347, 0, 36, 1.65);
  belfryLight.position.set(-15.5, 15.5, -14.8);
  root.add(frontLight, westLight, eastLight, spireLight, belfryLight);

  root.userData.setNightMode = (isNight: boolean) => {
    frontLight.intensity = isNight ? 480 : 0.0;
    westLight.intensity = isNight ? 380 : 0.0;
    eastLight.intensity = isNight ? 380 : 0.0;
    spireLight.intensity = isNight ? 320 : 0.0;
    belfryLight.intensity = isNight ? 200 : 0.0;

    brickFacadeMat.emissive.setHex(isNight ? 0xffffff : 0x000000);
    brickFacadeMat.emissiveIntensity = isNight ? 0.42 : 0.0;
    warmArchGlowMat.emissiveIntensity = isNight ? 1.85 : 0.0;
    root.traverse((o) => { if (o.userData.isArchGlow) o.visible = isNight; });
    brickSolidMat.emissive.setHex(isNight ? 0x38120a : 0x000000);
    brickSolidMat.emissiveIntensity = isNight ? 0.24 : 0.0;
    whiteStoneMat.emissive.setHex(isNight ? 0x3d3428 : 0x000000);
    whiteStoneMat.emissiveIntensity = isNight ? 0.22 : 0.0;
    greenTileMat.emissive.setHex(isNight ? 0x0b3420 : 0x000000);
    greenTileMat.emissiveIntensity = isNight ? 0.32 : 0.0;
    goldMat.emissiveIntensity = isNight ? 0.52 : 0.08;
    for (const dm of domeMats) {
      dm.emissive.setHex(isNight ? 0x2d261d : 0x000000);
      dm.emissiveIntensity = isNight ? 0.34 : 0.0;
    }
  };

  return root;
}
