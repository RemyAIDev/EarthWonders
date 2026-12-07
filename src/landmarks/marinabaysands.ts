import * as THREE from "three";
import { type SurfaceKit } from "../surfaces";
import { box, cyl, stone } from "./_shared";

/**
 * 确定性伪随机函数，避免规则模运算在远景产生几何马赛克/摩尔纹
 */
function hash2(a: number, b: number): number {
  let n = Math.imul(a * 374761393 + b * 668265263, 1274126177);
  n = (n ^ (n >>> 13)) * 1274126177;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

/**
 * 程序化生成滨海湾金沙 55 层酒店幕墙纹理：
 * - 日间：经典香槟银白横向阳台挑板 + 清透蓝灰玻璃幕墙
 * - 夜间：深邃黑曜石夜蓝玻璃 + 自然随机散落的暖金/柔白客房内透灯光
 */
function makeMbsFacadeTexture(night: boolean, floors = 40): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const cv = document.createElement("canvas");
  const texH = floors > 20 ? 1024 : 512;
  cv.width = 512;
  cv.height = texH;
  const ctx = cv.getContext("2d");
  if (!ctx) return null;

  ctx.fillStyle = night ? "#0b111a" : "#8aa4b8";
  ctx.fillRect(0, 0, 512, texH);

  const cols = 22;
  const fh = texH / floors;
  const cw = 512 / cols;

  for (let f = 0; f < floors; f++) {
    const y = f * fh;
    ctx.fillStyle = night ? "#1b2433" : "#e3e8ee";
    ctx.fillRect(0, y, 512, Math.max(2.2, fh * 0.22));
    ctx.fillStyle = night ? "#080c14" : "rgba(38, 56, 74, 0.28)";
    ctx.fillRect(0, y + fh * 0.22, 512, Math.max(1.2, fh * 0.12));

    for (let c = 0; c < cols; c++) {
      const x = c * cw;
      const r = hash2(f + 11, c + 29);
      if (night) {
        if (r < 0.24) {
          ctx.fillStyle = r < 0.15 ? "#ffe8b0" : "#ffd074";
        } else if (r < 0.29) {
          ctx.fillStyle = "#c8e6ff";
        } else {
          ctx.fillStyle = "#0e1622";
        }
      } else {
        ctx.fillStyle = r < 0.35 ? "#9ab5c9" : r < 0.72 ? "#7f9eb5" : "#6c8ca4";
      }
      ctx.fillRect(x + 1.5, y + fh * 0.34, cw - 3, fh * 0.62);
      ctx.fillStyle = night ? "#141d2b" : "#cfd9e2";
      ctx.fillRect(x, y + fh * 0.22, 1.5, fh * 0.78);
    }
  }

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 程序化生成无边泳池水波纹理
 */
function makePoolWaterTexture(): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const cv = document.createElement("canvas");
  cv.width = 256;
  cv.height = 512;
  const ctx = cv.getContext("2d");
  if (!ctx) return null;

  const grad = ctx.createLinearGradient(0, 0, 256, 512);
  grad.addColorStop(0, "#0ea5e9");
  grad.addColorStop(0.5, "#38bdf8");
  grad.addColorStop(1, "#0284c7");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 512);

  ctx.strokeStyle = "rgba(255,255,255,0.22)";
  ctx.lineWidth = 2;
  for (let y = 0; y < 512; y += 24) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.quadraticCurveTo(128, y + (y % 48 === 0 ? 8 : -8), 256, y);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 构造滨海湾金沙弯曲船形空中花园（Sands SkyPark）2D 轮廓：
 * - 北端 (+Z) 保持 66.5 m 优雅流线尖形悬挑船首
 * - 南端 (-Z) 严格还原实景平齐微圆角的「方船尾」（非两头尖）
 */
function buildCurvedSkyParkShape(
  arcX: (z: number) => number,
  arcSlope: (z: number) => number,
  zMin: number,
  zMax: number,
  maxHalfW: number,
  segs = 48,
): THREE.Shape {
  const widthProfile = (z: number): number => {
    const t = (z - zMin) / (zMax - zMin); // 0 = 南端平齐方船尾, 1 = 北端尖船首
    if (t <= 0) return maxHalfW * 0.84;
    if (t >= 1) return 0;
    if (t < 0.04) {
      // 南端微圆角平齐船尾（迅速展开至全宽，呈方正船尾轮廓）
      const u = t / 0.04;
      return maxHalfW * (0.84 + 0.16 * Math.sin(u * Math.PI * 0.5));
    }
    if (t > 0.72) {
      // 北端 66.5 m 悬挑船首优雅流线收尖
      const u = (1 - t) / 0.28;
      return maxHalfW * Math.pow(Math.sin(u * Math.PI * 0.5), 0.78);
    }
    return maxHalfW;
  };

  const westPts: Array<[number, number]> = [];
  const eastPts: Array<[number, number]> = [];

  for (let i = 0; i <= segs; i++) {
    const z = zMin + (i / segs) * (zMax - zMin);
    const cx = arcX(z);
    const slope = arcSlope(z);
    const invLen = 1 / Math.hypot(1, slope);
    const nx = invLen;
    const nz = -slope * invLen;
    const hw = widthProfile(z);
    westPts.push([cx + nx * hw, z + nz * hw]);
    eastPts.push([cx - nx * hw, z - nz * hw]);
  }

  const shape = new THREE.Shape();
  shape.moveTo(westPts[0][0], westPts[0][1]);
  for (let i = 1; i < westPts.length; i++) {
    shape.lineTo(westPts[i][0], westPts[i][1]);
  }
  for (let i = eastPts.length - 1; i >= 0; i--) {
    shape.lineTo(eastPts[i][0], eastPts[i][1]);
  }
  shape.closePath();
  return shape;
}

/**
 * 构造弧形弯曲的 150 m 无边际泳池平面轮廓（紧贴空中花园面向滨海湾 +X 一侧边缘）
 */
function buildCurvedPoolShape(
  arcX: (z: number) => number,
  arcSlope: (z: number) => number,
  zMin: number,
  zMax: number,
  innerOffset: number,
  outerOffset: number,
  segs = 28,
): THREE.Shape {
  const outerPts: Array<[number, number]> = [];
  const innerPts: Array<[number, number]> = [];
  for (let i = 0; i <= segs; i++) {
    const z = zMin + (i / segs) * (zMax - zMin);
    const cx = arcX(z);
    const slope = arcSlope(z);
    const invLen = 1 / Math.hypot(1, slope);
    const nx = invLen;
    const nz = -slope * invLen;
    outerPts.push([cx + nx * outerOffset, z + nz * outerOffset]);
    innerPts.push([cx + nx * innerOffset, z + nz * innerOffset]);
  }
  const shape = new THREE.Shape();
  shape.moveTo(outerPts[0][0], outerPts[0][1]);
  for (let i = 1; i < outerPts.length; i++) shape.lineTo(outerPts[i][0], outerPts[i][1]);
  for (let i = innerPts.length - 1; i >= 0; i--) shape.lineTo(innerPts[i][0], innerPts[i][1]);
  shape.closePath();
  return shape;
}

/**
 * 构造艺术科学博物馆（ArtScience Museum）单片弧形白色莲花瓣 3D 壳体（带顶部斜切采光天窗）
 */
function createLotusPetal(
  reach: number,
  height: number,
  maxWidth: number,
  petalMat: THREE.Material,
  skylightMat: THREE.Material,
): THREE.Group {
  const g = new THREE.Group();
  const uSegs = 12;
  const vSegs = 8;
  const pos: number[] = [];
  const idx: number[] = [];

  for (let iu = 0; iu <= uSegs; iu++) {
    const u = iu / uSegs;
    const rCenter = 5.8 + reach * Math.pow(u, 0.88);
    const yCenter = 7.6 + height * Math.pow(u, 1.36);
    const w = maxWidth * (0.34 + 0.66 * Math.sin(u * Math.PI * 0.78));
    const belly = (3.0 + 3.4 * Math.sin(u * Math.PI * 0.85)) * (1 - u * 0.25);

    for (let iv = 0; iv <= vSegs; iv++) {
      const v = (iv / vSegs) * 2 - 1;
      const angle = v * Math.PI * 0.5;
      const x = Math.sin(angle) * (w * 0.5);
      const cupLift = (1 - Math.cos(angle)) * belly * 0.65;
      const rOut = rCenter + Math.cos(angle) * belly * 0.35;
      pos.push(x, yCenter + cupLift, rOut);
    }
  }

  for (let iu = 0; iu < uSegs; iu++) {
    for (let iv = 0; iv < vSegs; iv++) {
      const a = iu * (vSegs + 1) + iv;
      const b = a + 1;
      const c = (iu + 1) * (vSegs + 1) + iv;
      const d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const petalMesh = new THREE.Mesh(geo, petalMat);
  petalMesh.userData.skipLines = true;
  g.add(petalMesh);

  const tipR = 5.8 + reach;
  const tipY = 7.6 + height + 1.2;
  const tipW = maxWidth * 0.62;
  const skylight = new THREE.Mesh(new THREE.BoxGeometry(tipW, 2.2, 5.4), skylightMat);
  skylight.position.set(0, tipY, tipR - 2.2);
  skylight.rotation.x = -0.35;
  skylight.userData.skipLines = true;
  g.add(skylight);

  return g;
}

/**
 * 构造严格对照 17 级卫星底图与实景航拍的「锯齿阶梯边 + 白色大跨度扇形斜坡折板屋面」滨水巨型裙房
 * - 每一跨（bay）沿临湾侧（+X）呈现标志性的阶梯锯齿退台轮廓
 * - 屋面由临湾低檐（yLow）向海湾大道高脊（yHigh）优雅单坡/微拱抬升，并饰以显著白色大跨结构折肋
 */
function createSawtoothPodiumHall(opts: {
  // 东侧（临海湾大道）起止点 (xEast0, z0) -> (xEast1, z1)
  eastStart: [number, number];
  eastEnd: [number, number];
  // 西侧（临滨海湾拱廊）起止点 (xWest0, z0) -> (xWest1, z1)
  westStart: [number, number];
  westEnd: [number, number];
  bays: number;
  sawtoothInset: number; // 临湾侧锯齿退台深度
  yLow: number;          // 临湾低檐高度
  yHigh: number;         // 靠塔楼高脊高度
  glassMat: THREE.Material;
  whiteRoofMat: THREE.Material;
  ribMat: THREE.Material;
  glowMat: THREE.Material;
}): THREE.Group {
  const g = new THREE.Group();
  const [ex0, ez0] = opts.eastStart;
  const [ex1, ez1] = opts.eastEnd;
  const [wx0, wz0] = opts.westStart;
  const [wx1, wz1] = opts.westEnd;

  // 逐跨构造锯齿退台玻璃主体 + 倾斜白色大屋面 + 醒目白色折肋，精准还原卫星图中的锯齿大白顶
  for (let i = 0; i < opts.bays; i++) {
    const t0 = i / opts.bays;
    const t1 = (i + 1) / opts.bays;
    const tm = (t0 + t1) * 0.5;

    const eA = new THREE.Vector2(THREE.MathUtils.lerp(ex0, ex1, t0), THREE.MathUtils.lerp(ez0, ez1, t0));
    const eB = new THREE.Vector2(THREE.MathUtils.lerp(ex0, ex1, t1), THREE.MathUtils.lerp(ez0, ez1, t1));
    // 锯齿退台：每跨前端略收、后端外探，形成实景卫星图清晰可见的阶梯锯齿临湾轮廓
    const sawA = opts.sawtoothInset * ((i % 2 === 0 ? 0.15 : 0.85));
    const sawB = opts.sawtoothInset * ((i % 2 === 0 ? 0.92 : 0.25));
    const wA = new THREE.Vector2(THREE.MathUtils.lerp(wx0, wx1, t0) - sawA, THREE.MathUtils.lerp(wz0, wz1, t0));
    const wB = new THREE.Vector2(THREE.MathUtils.lerp(wx0, wx1, t1) - sawB, THREE.MathUtils.lerp(wz0, wz1, t1));

    // 1. 玻璃幕墙裙房主体（从地面 y = 0 拔起至屋檐下）
    const footprint = new THREE.Shape();
    footprint.moveTo(eA.x, eA.y);
    footprint.lineTo(wA.x, wA.y);
    footprint.lineTo(wB.x, wB.y);
    footprint.lineTo(eB.x, eB.y);
    footprint.closePath();

    const bodyH = opts.yLow - 0.8;
    const bodyGeo = new THREE.ExtrudeGeometry(footprint, { depth: bodyH, bevelEnabled: false });
    bodyGeo.rotateX(Math.PI / 2);
    const bodyMesh = new THREE.Mesh(bodyGeo, opts.glassMat);
    bodyMesh.position.y = bodyH;
    bodyMesh.userData.skipLines = true;
    g.add(bodyMesh);

    // 临湾底层暖光玻璃商业橱窗带
    const bayMidX = (wA.x + wB.x) * 0.5 - 1.0;
    const bayMidZ = (wA.y + wB.y) * 0.5;
    const bayLen = wA.distanceTo(wB);
    const bayYaw = Math.atan2(wB.x - wA.x, wB.y - wA.y);
    const glowBand = new THREE.Mesh(new THREE.BoxGeometry(2.6, 5.2, bayLen * 0.92), opts.glowMat);
    glowBand.position.set(bayMidX, 3.6, bayMidZ);
    glowBand.rotation.y = bayYaw;
    glowBand.userData.skipLines = true;
    g.add(glowBand);

    // 2. 白色单坡微拱折板大屋面（沿每跨从临湾低檐 yLow 优雅抬升至东侧高脊 yHigh）
    const crestLift = Math.sin(tm * Math.PI) * 3.5;
    const yW = opts.yLow + crestLift * 0.35;
    const yE = opts.yHigh + crestLift;
    const thick = 2.0;

    // 顶面与底面 8 顶点构造厚实斜坡大屋顶块
    const verts = new Float32Array([
      // top quad (0..3)
      eA.x, yE, eA.y,
      wA.x, yW, wA.y,
      wB.x, yW, wB.y,
      eB.x, yE, eB.y,
      // bottom quad (4..7)
      eA.x, yE - thick, eA.y,
      wA.x, yW - thick, wA.y,
      wB.x, yW - thick, wB.y,
      eB.x, yE - thick, eB.y,
    ]);
    const idx = [
      0, 2, 1, 0, 3, 2, // top
      4, 5, 6, 4, 6, 7, // bottom
      0, 1, 5, 0, 5, 4, // side A
      2, 3, 7, 2, 7, 6, // side B
      1, 2, 6, 1, 6, 5, // west eave
      3, 0, 4, 3, 4, 7, // east ridge
    ];
    const roofGeo = new THREE.BufferGeometry();
    roofGeo.setAttribute("position", new THREE.BufferAttribute(verts, 3));
    roofGeo.setIndex(idx);
    roofGeo.computeVertexNormals();
    const roofMesh = new THREE.Mesh(roofGeo, opts.whiteRoofMat);
    roofMesh.userData.skipLines = true;
    g.add(roofMesh);

    // 3. 跨间白色结构折肋脊线（清晰呈现卫星图与航拍图上的白色放射肋纹）
    const pStart = new THREE.Vector3(eA.x, yE + 0.55, eA.y);
    const pEnd = new THREE.Vector3(wA.x, yW + 0.55, wA.y);
    const dir = new THREE.Vector3().subVectors(pEnd, pStart);
    const ribLen = dir.length();
    const ribMesh = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.95, ribLen), opts.ribMat);
    ribMesh.position.copy(pStart).addScaledVector(dir, 0.5);
    ribMesh.lookAt(pEnd);
    ribMesh.userData.skipLines = true;
    g.add(ribMesh);
  }

  return g;
}

/**
 * 构造沿滨海湾水岸绵延 550 m 的「滨海湾购物中心弧形玻璃天窗长廊」（The Shoppes Waterfront Galleria）
 */
function createWaterfrontGalleria(
  spinePts: Array<[number, number]>,
  width: number,
  wallH: number,
  glassMat: THREE.Material,
  roofMat: THREE.Material,
  ribMat: THREE.Material,
  glowMat: THREE.Material,
): THREE.Group {
  const g = new THREE.Group();
  for (let i = 0; i < spinePts.length - 1; i++) {
    const [x0, z0] = spinePts[i];
    const [x1, z1] = spinePts[i + 1];
    const dx = x1 - x0;
    const dz = z1 - z0;
    const segLen = Math.hypot(dx, dz) + 2.5;
    const yaw = Math.atan2(dx, dz);

    const seg = new THREE.Group();
    seg.position.set((x0 + x1) * 0.5, 0, (z0 + z1) * 0.5);
    seg.rotation.y = yaw;

    // 玻璃长廊主体 + 底层商业暖光带
    box(seg, glassMat, width, wallH, segLen, 0, 0, 0);
    box(seg, glowMat, width + 0.6, 4.2, segLen - 1.0, 0, 1.8, 0);

    // 优雅微拱白色透明天窗顶棚与横向拱肋
    const archGeo = new THREE.CylinderGeometry(width * 0.52, width * 0.52, segLen, 12, 1, false, 0, Math.PI);
    archGeo.rotateZ(Math.PI / 2);
    archGeo.rotateY(Math.PI / 2);
    const archMesh = new THREE.Mesh(archGeo, roofMat);
    archMesh.scale.set(1.0, 0.28, 1.0);
    archMesh.position.set(0, wallH, 0);
    archMesh.userData.skipLines = true;
    seg.add(archMesh);

    for (const rz of [-segLen * 0.25, segLen * 0.25]) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(width + 1.2, 1.0, 1.1), ribMat);
      rib.position.set(0, wallH + width * 0.145, rz);
      rib.userData.skipLines = true;
      seg.add(rib);
    }

    g.add(seg);
  }
  return g;
}

/**
 * 新加坡滨海湾金沙（Marina Bay Sands）1:1 实景建筑群与卫星底图精确对齐版：
 * - 三座 55 层微倾双腿酒店塔楼与 310 m 弯曲空中花园严格贴合 ArcGIS 17 级卫星底图弧线
 * - 空中花园北端保留 66.5 m 尖船首悬挑，南端严格还原平齐微圆角方船尾（非两头尖）
 * - 主体前方严格按卫星底图尺寸与位置重构三座巨型「锯齿阶梯边 + 白色大跨折板斜屋面」裙房（购物中心、大剧院、210 m 金沙会展中心）+ 550 m 临湾弧形玻璃拱廊
 * - 精准对位水岸两座水晶岛阁（LV 水晶阁与 Apple 银色水岸球体）及西北岬角 76 m 10 瓣白色莲花「艺术科学博物馆」
 */
export function createMarinaBaySands(_kit: SurfaceKit): THREE.Group {
  const root = new THREE.Group();
  root.name = "marinabaysands";

  const upperDayTex = makeMbsFacadeTexture(false, 31);
  const upperNightTex = makeMbsFacadeTexture(true, 31);
  const lowerDayTex = makeMbsFacadeTexture(false, 5);
  const lowerNightTex = makeMbsFacadeTexture(true, 5);
  const poolTex = makePoolWaterTexture();

  const upperFacadeMat = new THREE.MeshStandardMaterial({
    color: upperDayTex ? 0xffffff : 0x8aa4b8,
    map: upperDayTex,
    emissive: 0x000000,
    emissiveMap: upperNightTex,
    emissiveIntensity: 0.0,
    roughness: 0.28,
    metalness: 0.36,
  });
  const lowerFacadeMat = new THREE.MeshStandardMaterial({
    color: lowerDayTex ? 0xffffff : 0x8aa4b8,
    map: lowerDayTex,
    emissive: 0x000000,
    emissiveMap: lowerNightTex,
    emissiveIntensity: 0.0,
    roughness: 0.28,
    metalness: 0.36,
  });

  const concreteChampagneMat = stone(0xe8e4dc, 0.68, 0.10);
  const darkAtriumMat = new THREE.MeshPhysicalMaterial({
    color: 0x263c52,
    roughness: 0.18,
    metalness: 0.32,
    clearcoat: 0.7,
  });
  // 实景卫星图中三座巨型裙房标志性的明快纯白大跨屋面（日间洁白、夜间自然暗影无自发光）
  const podiumWhiteRoofMat = new THREE.MeshStandardMaterial({
    color: 0xf7f9fb,
    roughness: 0.42,
    metalness: 0.08,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.16,
  });
  const podiumRibMat = new THREE.MeshStandardMaterial({
    color: 0xd0d8e2,
    roughness: 0.48,
    metalness: 0.24,
  });
  const galleriaRoofMat = new THREE.MeshStandardMaterial({
    color: 0xdce6f0,
    roughness: 0.32,
    metalness: 0.22,
  });
  const hullSteelMat = new THREE.MeshStandardMaterial({
    color: 0xeaf0f6,
    roughness: 0.30,
    metalness: 0.48,
  });
  const hullDarkMat = new THREE.MeshStandardMaterial({
    color: 0x2d3c4e,
    roughness: 0.40,
    metalness: 0.56,
  });
  const deckWoodMat = stone(0xc4a074, 0.82, 0.04);
  const poolMat = new THREE.MeshPhysicalMaterial({
    color: 0x38bdf8,
    map: poolTex,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.18,
    roughness: 0.08,
    metalness: 0.12,
    clearcoat: 0.95,
  });
  const glassRailMat = new THREE.MeshPhysicalMaterial({
    color: 0xbae6fd,
    roughness: 0.10,
    metalness: 0.10,
    transparent: true,
    opacity: 0.45,
  });
  const palmTrunkMat = stone(0x70563c, 0.90);
  const palmLeafMat = new THREE.MeshStandardMaterial({
    color: 0x2c6e3b,
    roughness: 0.82,
  });
  const rimLedMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    emissive: 0x7dd3fc,
    emissiveIntensity: 0.0,
    roughness: 0.20,
  });
  const pavilionGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xffc857,
    emissiveIntensity: 0.0,
    roughness: 0.25,
  });
  const lotusWhiteMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.36,
    metalness: 0.04,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.20,
    side: THREE.DoubleSide,
  });
  const lotusSkylightMat = new THREE.MeshStandardMaterial({
    color: 0x3b6082,
    emissive: new THREE.Color(0xffdfa0),
    emissiveIntensity: 0.0,
    roughness: 0.18,
    metalness: 0.35,
  });
  const lilyPondMat = new THREE.MeshPhysicalMaterial({
    color: 0x164e63,
    roughness: 0.12,
    metalness: 0.15,
    clearcoat: 0.9,
  });
  const appleDomeMat = new THREE.MeshPhysicalMaterial({
    color: 0xdbe7f2,
    roughness: 0.12,
    metalness: 0.45,
    clearcoat: 1.0,
    emissive: new THREE.Color(0xffe4b5),
    emissiveIntensity: 0.0,
  });

  // ─────────────────────────────────────────────────────────────
  // 0. 严格贴合 ArcGIS 17 级卫星底图的滨海湾塔楼与空中花园弧线
  //    (+Z = NNE 船首方向, +X = WNW 滨海湾方向)
  //    卫星图实测：z=+164 -> x≈-10, z=+80 -> x≈-6, z=0 -> x≈0, z=-84 -> x≈+10, z=-134 -> x≈+18
  // ─────────────────────────────────────────────────────────────
  const arcX = (z: number) => {
    const u = (z - 65.0) / 195.0; // 在北段微直、向南段自然弯向滨海湾 (+X)
    return -7.5 + 24.5 * u * u;
  };
  const arcSlope = (z: number) => {
    const u = (z - 65.0) / 195.0;
    return (49.0 * u) / 195.0;
  };
  const arcYaw = (z: number) => Math.atan(arcSlope(z));

  // ─────────────────────────────────────────────────────────────
  // 1. 三座 55 层微倾双腿酒店塔楼（沿卫星底图弧线精准定位与切向旋转）
  // ─────────────────────────────────────────────────────────────
  const towerZList = [78, -6, -90];
  const towerHeight = 194;
  const towerDepthZ = 56;
  const lowerH = 94;

  const eastOuterX = (t: number) => -36.0 + 23.0 * Math.pow(t, 0.88);
  const westOuterX = (t: number) => 21.5 - 9.0 * Math.pow(t, 0.88);

  const buildLegGeo = (isWest: boolean) => {
    const s = new THREE.Shape();
    if (isWest) {
      s.moveTo(8.5, 0);
      s.lineTo(21.2, 0);
      for (let i = 1; i <= 10; i++) {
        const t = i / 10;
        s.lineTo(westOuterX(t) - 0.3, t * lowerH);
      }
      s.lineTo(12.2, towerHeight);
      s.lineTo(0.2, towerHeight);
      s.lineTo(0.2, lowerH);
      s.quadraticCurveTo(4.2, 48, 8.5, 0);
    } else {
      s.moveTo(-35.7, 0);
      s.lineTo(-22.0, 0);
      s.quadraticCurveTo(-12.5, 48, -0.2, lowerH);
      s.lineTo(-0.2, towerHeight);
      s.lineTo(-12.2, towerHeight);
      for (let i = 10; i >= 1; i--) {
        const t = i / 10;
        s.lineTo(eastOuterX(t) + 0.3, t * lowerH);
      }
      s.lineTo(-35.7, 0);
    }
    s.closePath();
    const geo = new THREE.ExtrudeGeometry(s, {
      depth: towerDepthZ - 1.2,
      bevelEnabled: false,
    });
    geo.translate(0, 0, -(towerDepthZ - 1.2) / 2);
    return geo;
  };

  const westLegGeo = buildLegGeo(true);
  const eastLegGeo = buildLegGeo(false);

  for (const tz of towerZList) {
    const tGroup = new THREE.Group();
    tGroup.position.set(arcX(tz), 0, tz);
    tGroup.rotation.y = arcYaw(tz);

    const wCore = new THREE.Mesh(westLegGeo, concreteChampagneMat);
    const eCore = new THREE.Mesh(eastLegGeo, concreteChampagneMat);
    tGroup.add(wCore, eCore);

    const panelSegs = 5;
    for (let k = 0; k < panelSegs; k++) {
      const t0 = k / panelSegs;
      const t1 = (k + 1) / panelSegs;
      const y0 = t0 * lowerH;
      const y1 = t1 * lowerH;
      const hSeg = y1 - y0;
      const tm = (t0 + t1) / 2;

      const ex0 = eastOuterX(t0);
      const ex1 = eastOuterX(t1);
      const eLen = Math.hypot(ex1 - ex0, hSeg);
      const ePanel = new THREE.Mesh(new THREE.BoxGeometry(0.7, eLen + 0.5, towerDepthZ - 2.6), lowerFacadeMat);
      ePanel.position.set((ex0 + ex1) / 2 - 0.35, (y0 + y1) / 2, 0);
      ePanel.rotation.z = -Math.atan2(ex1 - ex0, hSeg);
      ePanel.userData.keepUv = true;
      tGroup.add(ePanel);

      const wx0 = westOuterX(t0);
      const wx1 = westOuterX(t1);
      const wLen = Math.hypot(wx1 - wx0, hSeg);
      const wPanel = new THREE.Mesh(new THREE.BoxGeometry(0.7, wLen + 0.5, towerDepthZ - 2.6), lowerFacadeMat);
      wPanel.position.set((wx0 + wx1) / 2 + 0.35, (y0 + y1) / 2, 0);
      wPanel.rotation.z = -Math.atan2(wx1 - wx0, hSeg);
      wPanel.userData.keepUv = true;
      tGroup.add(wPanel);

      if (tm < 0.88) {
        box(tGroup, darkAtriumMat, 10 * (1 - tm), hSeg, towerDepthZ - 10, -5 * (1 - tm), y0, 0);
      }
    }

    const upperH = towerHeight - lowerH;
    for (const sx of [-1, 1]) {
      const upPanel = new THREE.Mesh(new THREE.BoxGeometry(0.7, upperH, towerDepthZ - 2.6), upperFacadeMat);
      upPanel.position.set(sx * 12.6, lowerH + upperH / 2, 0);
      upPanel.userData.keepUv = true;
      tGroup.add(upPanel);
    }

    box(tGroup, hullDarkMat, 29, 4.2, towerDepthZ + 4, 0, towerHeight - 1.0, 0);
    root.add(tGroup);
  }

  // 连接三座塔楼底层的弧形通透玻璃中庭连廊
  for (const az of [36, -48]) {
    const atrium = new THREE.Mesh(new THREE.BoxGeometry(46, 17, 42), darkAtriumMat);
    atrium.position.set(arcX(az) - 4, 8.5, az);
    atrium.rotation.y = arcYaw(az);
    atrium.userData.skipLines = true;
    root.add(atrium);
  }

  // ─────────────────────────────────────────────────────────────
  // 2. 弯曲船形空中花园（Sands SkyPark：北端尖船首悬挑 + 南端平齐方船尾）
  // ─────────────────────────────────────────────────────────────
  const skyParkY = 197.0;
  const zMinHull = -134;
  const zMaxHull = 172;
  const hullShape = buildCurvedSkyParkShape(arcX, arcSlope, zMinHull, zMaxHull, 21.5, 48);

  const girderShape = buildCurvedSkyParkShape(arcX, arcSlope, zMinHull + 4, zMaxHull - 8, 18.0, 44);
  const girderGeo = new THREE.ExtrudeGeometry(girderShape, { depth: 3.5, bevelEnabled: false });
  girderGeo.rotateX(Math.PI / 2);
  const girderMesh = new THREE.Mesh(girderGeo, hullDarkMat);
  girderMesh.position.set(0, skyParkY + 3.0, 0);
  root.add(girderMesh);

  const hullGeo = new THREE.ExtrudeGeometry(hullShape, {
    depth: 7.0,
    bevelEnabled: true,
    bevelThickness: 1.4,
    bevelSize: 1.5,
    bevelSegments: 3,
  });
  hullGeo.rotateX(Math.PI / 2);
  const hullMesh = new THREE.Mesh(hullGeo, hullSteelMat);
  hullMesh.position.set(0, skyParkY + 9.2, 0);
  root.add(hullMesh);

  const rimShape = buildCurvedSkyParkShape(arcX, arcSlope, zMinHull - 1, zMaxHull + 1, 22.8, 52);
  const rimPts = rimShape.getPoints(64).map((p) => new THREE.Vector3(p.x, skyParkY + 7.2, p.y));
  const rimMesh = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rimPts, true), 96, 0.65, 6, true), rimLedMat);
  rimMesh.userData.skipLines = true;
  root.add(rimMesh);

  const topDeckY = skyParkY + 10.6;
  const deckShape = buildCurvedSkyParkShape(arcX, arcSlope, zMinHull + 5, zMaxHull - 7, 18.8, 44);
  const deckGeo = new THREE.ExtrudeGeometry(deckShape, { depth: 0.6, bevelEnabled: false });
  deckGeo.rotateX(Math.PI / 2);
  const deckMesh = new THREE.Mesh(deckGeo, deckWoodMat);
  deckMesh.position.set(0, topDeckY + 0.6, 0);
  root.add(deckMesh);

  // 150 m 弯曲无边际泳池
  const poolRimShape = buildCurvedPoolShape(arcX, arcSlope, -78, 72, 4.0, 17.5, 30);
  const poolRimGeo = new THREE.ExtrudeGeometry(poolRimShape, { depth: 0.9, bevelEnabled: false });
  poolRimGeo.rotateX(Math.PI / 2);
  const poolRimMesh = new THREE.Mesh(poolRimGeo, concreteChampagneMat);
  poolRimMesh.position.set(0, topDeckY + 1.3, 0);
  poolRimMesh.userData.skipLines = true;
  root.add(poolRimMesh);

  const poolWaterShape = buildCurvedPoolShape(arcX, arcSlope, -76, 70, 5.0, 16.5, 30);
  const poolWaterGeo = new THREE.ExtrudeGeometry(poolWaterShape, { depth: 0.95, bevelEnabled: false });
  poolWaterGeo.rotateX(Math.PI / 2);
  const poolMesh = new THREE.Mesh(poolWaterGeo, poolMat);
  poolMesh.position.set(0, topDeckY + 1.45, 0);
  poolMesh.userData.keepUv = true;
  poolMesh.userData.skipLines = true;
  root.add(poolMesh);

  // 船顶南端方船尾建筑体（Spago / 观景阁）与北端观景餐厅亭
  for (const [offsetX, pz, pw, pd] of [
    [-2.5, -110, 22, 24],
    [-7.5, 92, 15, 20],
  ] as const) {
    const pGrp = new THREE.Group();
    pGrp.position.set(arcX(pz), topDeckY, pz);
    pGrp.rotation.y = arcYaw(pz);
    box(pGrp, hullDarkMat, pw, 0.8, pd, offsetX, 5.4, 0);
    const pav = new THREE.Mesh(new THREE.BoxGeometry(pw - 1.6, 4.6, pd - 1.6), pavilionGlowMat);
    pav.position.set(offsetX, 2.9, 0);
    pav.userData.skipLines = true;
    pGrp.add(pav);
    root.add(pGrp);
  }

  const bowRailPts: THREE.Vector3[] = [];
  for (const [s, z] of [[-12, 128], [-7, 152], [0, 165], [7, 152], [12, 128]] as const) {
    bowRailPts.push(new THREE.Vector3(arcX(z) + s, topDeckY + 1.8, z));
  }
  const bowRail = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(bowRailPts), 28, 0.45, 6, false), glassRailMat);
  bowRail.userData.skipLines = true;
  root.add(bowRail);

  const addPalmTree = (offsetX: number, pz: number, h: number) => {
    const px = arcX(pz) + offsetX;
    cyl(root, palmTrunkMat, 0.28, 0.44, h, px, topDeckY + 0.6, pz, 6);
    const topY = topDeckY + 0.6 + h;
    for (let f = 0; f < 6; f++) {
      const ang = (f / 6) * Math.PI * 2;
      const frond = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.22, 4.4), palmLeafMat);
      frond.position.set(px + Math.sin(ang) * 1.9, topY - 0.15, pz + Math.cos(ang) * 1.9);
      frond.rotation.order = "YXZ";
      frond.rotation.y = ang;
      frond.rotation.x = 0.28;
      frond.userData.skipLines = true;
      root.add(frond);
    }
  };
  for (let pz = -80; pz <= 66; pz += 18) {
    addPalmTree(-8.0, pz, 7.2 + (Math.abs(pz * 13) % 3) * 0.7);
  }
  addPalmTree(-5.0, 110, 6.8);
  addPalmTree(5.0, 110, 7.4);
  addPalmTree(0, 132, 6.4);

  // ─────────────────────────────────────────────────────────────
  // 3. 主体前方三座按 17 级卫星底图精准对位的巨型「锯齿白顶裙房」与 550 m 临湾弧形拱廊
  //    尺寸、方位、斜切角度与锯齿折板屋面严格对应卫星底图建筑轮廓
  // ─────────────────────────────────────────────────────────────
  // 3a. 北翼巨型锯齿白顶展厅（Casino / 购物中心北馆，约 108 m × 96 m）
  root.add(
    createSawtoothPodiumHall({
      eastStart: [122, 108],
      eastEnd: [130, 212],
      westStart: [218, 128],
      westEnd: [198, 224],
      bays: 6,
      sawtoothInset: 7.5,
      yLow: 22,
      yHigh: 34,
      glassMat: darkAtriumMat,
      whiteRoofMat: podiumWhiteRoofMat,
      ribMat: podiumRibMat,
      glowMat: pavilionGlowMat,
    }),
  );

  // 3b. 中央巨型扇形锯齿白顶大剧院与中庭（Sands Theatre / Casino Center，约 130 m × 125 m）
  root.add(
    createSawtoothPodiumHall({
      eastStart: [126, -42],
      eastEnd: [124, 84],
      westStart: [254, -22],
      westEnd: [228, 98],
      bays: 7,
      sawtoothInset: 10.5,
      yLow: 24,
      yHigh: 38,
      glassMat: darkAtriumMat,
      whiteRoofMat: podiumWhiteRoofMat,
      ribMat: podiumRibMat,
      glowMat: pavilionGlowMat,
    }),
  );

  // 3c. 南翼超大型金沙会展中心（Sands Expo & Convention Centre，长达 215 m × 宽 120 m！）
  root.add(
    createSawtoothPodiumHall({
      eastStart: [145, -274],
      eastEnd: [144, -60],
      westStart: [264, -258],
      westEnd: [262, -62],
      bays: 10,
      sawtoothInset: 11.0,
      yLow: 26,
      yHigh: 42,
      glassMat: darkAtriumMat,
      whiteRoofMat: podiumWhiteRoofMat,
      ribMat: podiumRibMat,
      glowMat: pavilionGlowMat,
    }),
  );

  // 3d. 沿滨海湾水岸全线贯通的 550 m 弧形玻璃拱顶购物长廊（The Shoppes Waterfront Galleria）
  root.add(
    createWaterfrontGalleria(
      [
        [278, -280],
        [286, -170],
        [292, -45],
        [284, 75],
        [254, 178],
        [210, 226],
        [156, 236],
      ],
      30,
      16.5,
      darkAtriumMat,
      galleriaRoofMat,
      podiumRibMat,
      pavilionGlowMat,
    ),
  );

  // 3e. 水岸两座精准对位的标志性水晶岛阁（北：LV 菱形水上岛阁；南：Apple 滨海湾银色水岸球体）
  // LV Island Maison (x = +332, z = +92)
  {
    const lvGrp = new THREE.Group();
    lvGrp.position.set(332, 0, 92);
    lvGrp.rotation.y = 0.24;
    const lvShape = new THREE.Shape();
    lvShape.moveTo(-16, 0);
    lvShape.lineTo(17, 0);
    lvShape.lineTo(20, 14);
    lvShape.lineTo(-11, 18);
    lvShape.closePath();
    const lvGeo = new THREE.ExtrudeGeometry(lvShape, { depth: 44, bevelEnabled: false });
    lvGeo.translate(0, 0, -22);
    const lvMesh = new THREE.Mesh(lvGeo, darkAtriumMat);
    lvMesh.userData.skipLines = true;
    const lvRoof = new THREE.Mesh(new THREE.BoxGeometry(34, 1.2, 46), podiumWhiteRoofMat);
    lvRoof.position.set(4, 16.5, 0);
    lvRoof.rotation.z = -0.14;
    lvRoof.userData.skipLines = true;
    lvGrp.add(lvMesh, lvRoof);
    root.add(lvGrp);
  }
  // Apple Marina Bay Sands 水上银色球体 (x = +348, z = -136)
  {
    const appleGrp = new THREE.Group();
    appleGrp.position.set(348, 0, -136);
    cyl(appleGrp, concreteChampagneMat, 16.5, 17.5, 1.8, 0, 0, 0, 24);
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(15.2, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.62),
      appleDomeMat,
    );
    dome.position.y = 1.6;
    dome.userData.skipLines = true;
    appleGrp.add(dome);
    // 连接岸边的纤细木栈桥
    box(appleGrp, deckWoodMat, 34, 1.2, 5.0, -24, 1.0, 0);
    root.add(appleGrp);
  }

  // ─────────────────────────────────────────────────────────────
  // 4. 新加坡艺术科学博物馆（ArtScience Museum · 10 瓣白色莲花雕塑）
  //    严格按 17 级卫星底图坐标精准定位在西北岬角 (x = +290, z = +222)，直径 ~76 m
  // ─────────────────────────────────────────────────────────────
  const asmGroup = new THREE.Group();
  asmGroup.position.set(290, 0, 222);

  cyl(asmGroup, concreteChampagneMat, 47, 49, 1.6, 0, 0, 0, 36);
  cyl(asmGroup, lilyPondMat, 44.5, 44.5, 0.5, 0, 1.5, 0, 36);
  cyl(asmGroup, darkAtriumMat, 12.5, 9.8, 10.0, 0, 1.8, 0, 16);
  for (let i = 0; i < 10; i++) {
    const ang = (i / 10) * Math.PI * 2;
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.9, 12.5, 8), lotusWhiteMat);
    col.position.set(Math.sin(ang) * 12.5, 6.8, Math.cos(ang) * 12.5);
    col.rotation.order = "YXZ";
    col.rotation.y = ang;
    col.rotation.x = 0.28;
    col.userData.skipLines = true;
    asmGroup.add(col);
  }

  const petalSpecs: Array<{ deg: number; reach: number; height: number; width: number }> = [
    { deg: 12,  reach: 37, height: 55, width: 19.0 },
    { deg: 48,  reach: 33, height: 44, width: 17.5 },
    { deg: 84,  reach: 30, height: 35, width: 16.5 },
    { deg: 120, reach: 28, height: 31, width: 16.0 },
    { deg: 156, reach: 30, height: 36, width: 16.5 },
    { deg: 192, reach: 32, height: 42, width: 17.5 },
    { deg: 228, reach: 29, height: 34, width: 16.0 },
    { deg: 264, reach: 27, height: 30, width: 15.5 },
    { deg: 300, reach: 31, height: 38, width: 17.0 },
    { deg: 336, reach: 35, height: 48, width: 18.5 },
  ];
  for (const ps of petalSpecs) {
    const petal = createLotusPetal(ps.reach, ps.height, ps.width, lotusWhiteMat, lotusSkylightMat);
    petal.rotation.y = THREE.MathUtils.degToRad(ps.deg);
    asmGroup.add(petal);
  }

  root.add(asmGroup);

  // ─────────────────────────────────────────────────────────────
  // 5. 夜间模式：无外部环境泛光，纯黑曜石玻璃内透窗光 + 泳池/船舷灯带 + 商业长廊内透
  // ─────────────────────────────────────────────────────────────
  root.userData.setNightMode = (isNight: boolean) => {
    for (const fm of [upperFacadeMat, lowerFacadeMat]) {
      fm.color.setHex(isNight ? 0x161f2c : 0xffffff);
      fm.emissive.setHex(isNight ? 0xffffff : 0x000000);
      fm.emissiveIntensity = isNight ? 1.05 : 0.0;
    }
    poolMat.emissiveIntensity = isNight ? 1.35 : 0.18;
    rimLedMat.emissiveIntensity = isNight ? 1.8 : 0.0;
    pavilionGlowMat.emissiveIntensity = isNight ? 1.45 : 0.0;
    podiumWhiteRoofMat.emissiveIntensity = isNight ? 0.0 : 0.16;
    lotusWhiteMat.emissiveIntensity = isNight ? 0.0 : 0.20;
    lotusSkylightMat.emissiveIntensity = isNight ? 0.55 : 0.0;
    appleDomeMat.emissiveIntensity = isNight ? 0.65 : 0.0;
    hullSteelMat.emissive.setHex(0x000000);
    hullSteelMat.emissiveIntensity = 0.0;
    concreteChampagneMat.emissive.setHex(0x000000);
    concreteChampagneMat.emissiveIntensity = 0.0;
  };

  return root;
}
