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
function makeMbsFacadeTexture(night: boolean, floors = 32): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const cv = document.createElement("canvas");
  cv.width = 512;
  cv.height = 512;
  const ctx = cv.getContext("2d");
  if (!ctx) return null;

  ctx.fillStyle = night ? "#0b111a" : "#8aa4b8";
  ctx.fillRect(0, 0, 512, 512);

  const cols = 18;
  const fh = 512 / floors;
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
 * 构造滨海湾金沙弯曲船形空中花园（Sands SkyPark）的 2D 平面轮廓（沿弧线 arcX(z) 优雅弯曲）
 * 注意：ExtrudeGeometry 沿 Z 挤出后 rotateX(Math.PI / 2) 会把 shape.y 映射到世界 +Z
 */
function buildCurvedSkyParkShape(
  arcX: (z: number) => number,
  arcSlope: (z: number) => number,
  zMin: number,
  zMax: number,
  maxHalfW: number,
  segs = 44,
): THREE.Shape {
  const widthProfile = (z: number): number => {
    const t = (z - zMin) / (zMax - zMin); // 0 = 南端船尾 (-146), 1 = 北端悬挑船首 (+194)
    if (t <= 0 || t >= 1) return 0;
    if (t < 0.14) {
      // 南端圆润船尾收束
      const u = t / 0.14;
      return maxHalfW * Math.sin(u * Math.PI * 0.5);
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
    // 垂直于弧线切向 (slope, 1) 的法向：朝向滨海湾 (+X) 侧为 (1, -slope) * invLen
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
  const uSegs = 12; // 沿花瓣根部到瓣尖
  const vSegs = 8;  // 沿花瓣横截面弧度

  const pos: number[] = [];
  const idx: number[] = [];

  // 外壳曲率：从中心环底座 (r = 5.5, y = 7.5) 向外向上优雅舒展，形成雕塑感汤匙状莲瓣
  for (let iu = 0; iu <= uSegs; iu++) {
    const u = iu / uSegs; // 0 = 根部, 1 = 瓣尖
    const rCenter = 5.2 + reach * Math.pow(u, 0.88);
    const yCenter = 7.2 + height * Math.pow(u, 1.38);
    // 宽度在中部最饱满，根部与瓣尖微收
    const w = maxWidth * (0.34 + 0.66 * Math.sin(u * Math.PI * 0.78));
    // 莲瓣厚度（背腹弧度）
    const belly = (2.8 + 3.2 * Math.sin(u * Math.PI * 0.85)) * (1 - u * 0.25);

    for (let iv = 0; iv <= vSegs; iv++) {
      const v = (iv / vSegs) * 2 - 1; // -1..1
      const angle = v * Math.PI * 0.5;
      // 横向弧形截面：两侧微翘、腹部饱满圆润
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

  // 瓣尖标志性斜切采光玻璃天窗（对应实景每个手指尖端的长方玻璃采光面）
  const tipR = 5.2 + reach;
  const tipY = 7.2 + height + 1.2;
  const tipW = maxWidth * 0.62;
  const skylight = new THREE.Mesh(new THREE.BoxGeometry(tipW, 2.2, 5.2), skylightMat);
  skylight.position.set(0, tipY, tipR - 2.2);
  skylight.rotation.x = -0.35;
  skylight.userData.skipLines = true;
  g.add(skylight);

  return g;
}

/**
 * 构造滨海湾金沙前方的大型波浪弧顶/斜切玻璃滨水展厅裙房（非方正雕塑体量）
 */
function createSculptedWaterfrontHall(
  lengthZ: number,
  widthX: number,
  wallH: number,
  archRise: number,
  ribCount: number,
  glassMat: THREE.Material,
  roofMat: THREE.Material,
  trimMat: THREE.Material,
  glowMat: THREE.Material,
  withMasts = false,
): THREE.Group {
  const g = new THREE.Group();

  // 1. 梯形外倾雕塑玻璃幕墙主体（顶部宽于底部，告别呆板方盒）
  const bodyShape = new THREE.Shape();
  bodyShape.moveTo(-widthX * 0.45, 0);
  bodyShape.lineTo(widthX * 0.46, 0);
  bodyShape.lineTo(widthX * 0.52, wallH);
  bodyShape.lineTo(-widthX * 0.50, wallH);
  bodyShape.closePath();
  const bodyGeo = new THREE.ExtrudeGeometry(bodyShape, { depth: lengthZ, bevelEnabled: false });
  bodyGeo.translate(0, 0, -lengthZ / 2);
  const bodyMesh = new THREE.Mesh(bodyGeo, glassMat);
  bodyMesh.userData.skipLines = true;
  g.add(bodyMesh);

  // 底层通透暖光商业长廊灯带
  const lobbyBand = new THREE.Mesh(new THREE.BoxGeometry(widthX * 0.96, 5.2, lengthZ - 2), glowMat);
  lobbyBand.position.set(1.2, 4.0, 0);
  lobbyBand.userData.skipLines = true;
  g.add(lobbyBand);

  // 2. 大跨度弯曲悬挑波浪弧形屋面（带出挑檐口）
  const roofShape = new THREE.Shape();
  const rx = widthX * 0.58;
  const rSegs = 16;
  roofShape.moveTo(-rx, 0);
  for (let i = 0; i <= rSegs; i++) {
    const t = i / rSegs;
    const x = -rx + t * rx * 2;
    const y = archRise * Math.sin(t * Math.PI) + 1.8;
    roofShape.lineTo(x, y);
  }
  roofShape.lineTo(rx, 0);
  roofShape.lineTo(rx * 0.92, -1.2);
  for (let i = rSegs; i >= 0; i--) {
    const t = i / rSegs;
    const x = -rx * 0.92 + t * rx * 1.84;
    const y = archRise * 0.72 * Math.sin(t * Math.PI);
    roofShape.lineTo(x, y);
  }
  roofShape.closePath();

  const roofGeo = new THREE.ExtrudeGeometry(roofShape, { depth: lengthZ + 8, bevelEnabled: false });
  roofGeo.translate(0, wallH, -(lengthZ + 8) / 2);
  const roofMesh = new THREE.Mesh(roofGeo, roofMat);
  roofMesh.userData.skipLines = true;
  g.add(roofMesh);

  // 3. 紧贴弧形屋面的白色拱形结构肋骨（沿屋顶弧度贴合，展现流畅曲线建筑结构）
  const archPts: THREE.Vector3[] = [];
  for (let s = 0; s <= 12; s++) {
    const t = s / 12;
    const ax = -rx + t * rx * 2;
    const ay = wallH + archRise * Math.sin(t * Math.PI) + 2.2;
    archPts.push(new THREE.Vector3(ax, ay, 0));
  }
  const ribCurve = new THREE.CatmullRomCurve3(archPts);
  const ribGeo = new THREE.TubeGeometry(ribCurve, 16, 0.52, 6, false);
  for (let i = 0; i < ribCount; i++) {
    const tz = -lengthZ / 2 + (i / Math.max(1, ribCount - 1)) * lengthZ;
    const rib = new THREE.Mesh(ribGeo, trimMat);
    rib.position.set(0, 0, tz);
    rib.userData.skipLines = true;
    g.add(rib);
  }

  // 4. 可选：标志性白色斜拉桅杆（对应实景购物中心中庭玻璃顶的白色人字形拉索桅杆）
  if (withMasts) {
    for (const mz of [-lengthZ * 0.34, lengthZ * 0.34]) {
      cyl(g, trimMat, 0.55, 0.95, 16, widthX * 0.38, wallH + 1.0, mz, 8);
      const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 22, 6), trimMat);
      strut.position.set(widthX * 0.14, wallH + 11.5, mz);
      strut.rotation.z = Math.PI / 3.1;
      strut.userData.skipLines = true;
      g.add(strut);
    }
  }

  return g;
}

/**
 * 新加坡滨海湾金沙（Marina Bay Sands）1:1 实景建筑群精修版：
 * - 三座 55 层微倾双腿酒店塔楼沿滨海湾弧线环绕排列（非平行直线）
 * - 340 m 弧形弯曲船形空中花园（Sands SkyPark）与同步弯曲的 150 m 无边际泳池、北端 66.5 m 悬挑船首
 * - 塔楼前方三座大型雕塑感波浪弧顶滨水裙房（滨海湾购物中心、金沙大剧院、金沙会展中心）+ 水岸斜切水晶岛阁
 * - 北端水岸标志性 10 瓣白色莲花造型「艺术科学博物馆」（ArtScience Museum）及倒影莲花池
 */
export function createMarinaBaySands(_kit: SurfaceKit): THREE.Group {
  const root = new THREE.Group();
  root.name = "marinabaysands";

  const upperDayTex = makeMbsFacadeTexture(false, 28);
  const upperNightTex = makeMbsFacadeTexture(true, 28);
  const lowerDayTex = makeMbsFacadeTexture(false, 8);
  const lowerNightTex = makeMbsFacadeTexture(true, 8);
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
  const podiumRoofMat = new THREE.MeshStandardMaterial({
    color: 0xd8dee6,
    roughness: 0.42,
    metalness: 0.32,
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
  // 艺术科学博物馆纯白纤维增强复合莲瓣材质（日间洁白雕塑质感，夜间不自发光保持自然暗影）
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

  // ─────────────────────────────────────────────────────────────
  // 0. 滨海湾环绕弧线数学定义（+Z = 北/船首, +X = 西/滨海湾水岸）
  //    三座塔楼与 340 m 空中花园均沿此凹向滨海湾的优雅弧线排布
  // ─────────────────────────────────────────────────────────────
  const zCenter = -4.0;
  const arcCoeff = 22.0 / (145.0 * 145.0); // 145 m 处弧线向滨海湾 (+X) 弯曲 22 m
  const arcX = (z: number) => arcCoeff * (z - zCenter) * (z - zCenter);
  const arcSlope = (z: number) => 2 * arcCoeff * (z - zCenter);
  const arcYaw = (z: number) => Math.atan(arcSlope(z));

  // ─────────────────────────────────────────────────────────────
  // 1. 三座 55 层微倾双腿酒店塔楼（沿滨海湾弧线呈放射状优雅环绕排列）
  // ─────────────────────────────────────────────────────────────
  const towerZList = [84, -4, -92];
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

    // 塔顶承载弯曲空中花园的深灰钢箱转换支座
    box(tGroup, hullDarkMat, 29, 4.2, towerDepthZ + 4, 0, towerHeight - 1.0, 0);
    root.add(tGroup);
  }

  // 连接三座塔楼底层的弧形通透玻璃中庭连廊（沿弧线分段贴合地面 y = 0）
  for (const az of [40, -48]) {
    const atrium = new THREE.Mesh(new THREE.BoxGeometry(46, 17, 44), darkAtriumMat);
    atrium.position.set(arcX(az) - 4, 8.5, az);
    atrium.rotation.y = arcYaw(az);
    atrium.userData.skipLines = true;
    root.add(atrium);
  }

  // ─────────────────────────────────────────────────────────────
  // 2. 340 m 弧形弯曲船形空中花园（Sands SkyPark，同步沿弧线弯曲，北端 +Z 悬挑 66.5 m）
  // ─────────────────────────────────────────────────────────────
  const skyParkY = 197.0;
  const zMinHull = -146;
  const zMaxHull = 194;
  const hullShape = buildCurvedSkyParkShape(arcX, arcSlope, zMinHull, zMaxHull, 23.0, 48);

  const girderShape = buildCurvedSkyParkShape(arcX, arcSlope, zMinHull + 6, zMaxHull - 8, 19.2, 44);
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

  // 船舷轮廓发光灯带（紧贴弯曲船舷外缘）
  const rimShape = buildCurvedSkyParkShape(arcX, arcSlope, zMinHull - 1, zMaxHull + 1, 24.4, 52);
  const rimPts = rimShape.getPoints(64).map((p) => new THREE.Vector3(p.x, skyParkY + 7.2, p.y));
  const rimMesh = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rimPts, true), 96, 0.65, 6, true), rimLedMat);
  rimMesh.userData.skipLines = true;
  root.add(rimMesh);

  const topDeckY = skyParkY + 10.6;
  const deckShape = buildCurvedSkyParkShape(arcX, arcSlope, zMinHull + 8, zMaxHull - 8, 20.0, 44);
  const deckGeo = new THREE.ExtrudeGeometry(deckShape, { depth: 0.6, bevelEnabled: false });
  deckGeo.rotateX(Math.PI / 2);
  const deckMesh = new THREE.Mesh(deckGeo, deckWoodMat);
  deckMesh.position.set(0, topDeckY + 0.6, 0);
  root.add(deckMesh);

  // 150 m 弯曲无边际泳池（紧贴弯曲船体西侧 +X 临湾边缘）
  const poolRimShape = buildCurvedPoolShape(arcX, arcSlope, -78, 76, 4.2, 18.6, 30);
  const poolRimGeo = new THREE.ExtrudeGeometry(poolRimShape, { depth: 0.9, bevelEnabled: false });
  poolRimGeo.rotateX(Math.PI / 2);
  const poolRimMesh = new THREE.Mesh(poolRimGeo, concreteChampagneMat);
  poolRimMesh.position.set(0, topDeckY + 1.3, 0);
  poolRimMesh.userData.skipLines = true;
  root.add(poolRimMesh);

  const poolWaterShape = buildCurvedPoolShape(arcX, arcSlope, -76, 74, 5.2, 17.6, 30);
  const poolWaterGeo = new THREE.ExtrudeGeometry(poolWaterShape, { depth: 0.95, bevelEnabled: false });
  poolWaterGeo.rotateX(Math.PI / 2);
  const poolMesh = new THREE.Mesh(poolWaterGeo, poolMat);
  poolMesh.position.set(0, topDeckY + 1.45, 0);
  poolMesh.userData.keepUv = true;
  poolMesh.userData.skipLines = true;
  root.add(poolMesh);

  // 船顶两端观景餐厅亭（随弧线居中排布）
  for (const [offsetX, pz, pw, pd] of [
    [-9.0, -106, 15, 22],
    [-9.0, 96, 14, 18],
  ] as const) {
    const pGrp = new THREE.Group();
    pGrp.position.set(arcX(pz), topDeckY, pz);
    pGrp.rotation.y = arcYaw(pz);
    box(pGrp, hullDarkMat, pw, 0.7, pd, offsetX, 5.2, 0);
    const pav = new THREE.Mesh(new THREE.BoxGeometry(pw - 1.6, 4.4, pd - 1.6), pavilionGlowMat);
    pav.position.set(offsetX, 2.8, 0);
    pav.userData.skipLines = true;
    pGrp.add(pav);
    root.add(pGrp);
  }

  // 船首弯曲透明玻璃观景护栏
  const bowRailPts: THREE.Vector3[] = [];
  for (const [s, z] of [[-13, 142], [-8, 172], [0, 186], [8, 172], [13, 142]] as const) {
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
  for (let pz = -86; pz <= 76; pz += 18) {
    addPalmTree(-8.5, pz, 7.2 + (Math.abs(pz * 13) % 3) * 0.7);
  }
  addPalmTree(-5.5, 118, 6.8);
  addPalmTree(5.5, 118, 7.4);
  addPalmTree(0, 142, 6.4);

  // ─────────────────────────────────────────────────────────────
  // 3. 主体前方三座大型雕塑感非方正滨水建筑群（购物中心、大剧院、金沙会展中心）
  //    体量大幅增强，采用起伏波浪弧顶 + 外倾玻璃幕墙 + 白色斜拉桅杆，贴合滨海湾弧线
  // ─────────────────────────────────────────────────────────────
  // 3a. 北翼滨海湾购物中心北馆（正对 1 号塔楼前方，z = +92，独立收分无穿插）
  const shoppesNorth = createSculptedWaterfrontHall(
    72, 64, 20, 11.5, 6, darkAtriumMat, podiumRoofMat, hullSteelMat, pavilionGlowMat, true,
  );
  shoppesNorth.position.set(arcX(92) + 74, 0, 92);
  shoppesNorth.rotation.y = arcYaw(92);
  root.add(shoppesNorth);

  // 3b. 中央金沙大剧院与购物中心中庭（正对 2 号塔楼前方，z = +4）
  const shoppesCenter = createSculptedWaterfrontHall(
    76, 68, 22, 13.0, 6, darkAtriumMat, podiumRoofMat, hullSteelMat, pavilionGlowMat, true,
  );
  shoppesCenter.position.set(arcX(4) + 74, 0, 4);
  shoppesCenter.rotation.y = arcYaw(4);
  root.add(shoppesCenter);

  // 3c. 南翼巨型金沙会展中心（Sands Expo & Convention Centre，正对 3 号塔楼并向南延展，z = -110）
  const expoSouth = createSculptedWaterfrontHall(
    118, 76, 26, 15.0, 10, darkAtriumMat, podiumRoofMat, hullSteelMat, pavilionGlowMat, false,
  );
  expoSouth.position.set(arcX(-110) + 76, 0, -110);
  expoSouth.rotation.y = arcYaw(-110);
  root.add(expoSouth);

  // 3d. 滨海湾水岸两座标志性斜切菱形水晶岛阁（Crystal Pavilions，突出于水岸前沿）
  for (const [cz, yawExtra] of [[18, 0.14], [-136, -0.18]] as const) {
    const cGrp = new THREE.Group();
    cGrp.position.set(arcX(cz) + 124, 0, cz);
    cGrp.rotation.y = arcYaw(cz) + yawExtra;
    const cShape = new THREE.Shape();
    cShape.moveTo(-14, 0);
    cShape.lineTo(15, 0);
    cShape.lineTo(18, 15);
    cShape.lineTo(-10, 19);
    cShape.closePath();
    const cGeo = new THREE.ExtrudeGeometry(cShape, { depth: 34, bevelEnabled: false });
    cGeo.translate(0, 0, -17);
    const cMesh = new THREE.Mesh(cGeo, darkAtriumMat);
    cMesh.userData.skipLines = true;
    const cTrim = new THREE.Mesh(new THREE.BoxGeometry(30, 1.0, 35), hullSteelMat);
    cTrim.position.set(4, 17.5, 0);
    cTrim.rotation.z = -0.14;
    cTrim.userData.skipLines = true;
    cGrp.add(cMesh, cTrim);
    root.add(cGrp);
  }

  // ─────────────────────────────────────────────────────────────
  // 4. 新加坡艺术科学博物馆（ArtScience Museum · 标志性 10 瓣白色莲花雕塑）
  //    位于北端悬挑船首前方的滨海湾水岸岬角，座落于圆形莲花倒影池之上
  // ─────────────────────────────────────────────────────────────
  const asmGroup = new THREE.Group();
  asmGroup.position.set(arcX(182) + 88, 0, 182);

  // 圆形倒影莲花池基座与中央钢构斜交网格底座
  cyl(asmGroup, concreteChampagneMat, 36, 37.5, 1.6, 0, 0, 0, 32);
  cyl(asmGroup, lilyPondMat, 34, 34, 0.5, 0, 1.5, 0, 32);
  cyl(asmGroup, darkAtriumMat, 11.5, 9.0, 9.5, 0, 1.8, 0, 16);
  // 中央托起 10 片莲瓣的白色底座环柱
  for (let i = 0; i < 10; i++) {
    const ang = (i / 10) * Math.PI * 2;
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.85, 12, 8), lotusWhiteMat);
    col.position.set(Math.sin(ang) * 11.5, 6.5, Math.cos(ang) * 11.5);
    col.rotation.order = "YXZ";
    col.rotation.y = ang;
    col.rotation.x = 0.28;
    col.userData.skipLines = true;
    asmGroup.add(col);
  }

  // 10 片高低错落的标志性白色莲花瓣（北/西北侧主花瓣高达 58 m，向四周呈优雅非对称绽放）
  const petalSpecs: Array<{ deg: number; reach: number; height: number; width: number }> = [
    { deg: 10,  reach: 34, height: 52, width: 17.5 }, // 最高标志性翘起主花瓣
    { deg: 46,  reach: 31, height: 42, width: 16.5 },
    { deg: 82,  reach: 28, height: 34, width: 15.5 },
    { deg: 118, reach: 26, height: 30, width: 15.0 },
    { deg: 154, reach: 28, height: 35, width: 15.5 },
    { deg: 190, reach: 30, height: 40, width: 16.5 },
    { deg: 226, reach: 27, height: 32, width: 15.0 },
    { deg: 262, reach: 25, height: 28, width: 14.5 },
    { deg: 298, reach: 29, height: 36, width: 16.0 },
    { deg: 334, reach: 32, height: 46, width: 17.0 },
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
    lotusWhiteMat.emissiveIntensity = isNight ? 0.0 : 0.20;
    lotusSkylightMat.emissiveIntensity = isNight ? 0.55 : 0.0;
    hullSteelMat.emissive.setHex(0x000000);
    hullSteelMat.emissiveIntensity = 0.0;
    concreteChampagneMat.emissive.setHex(0x000000);
    concreteChampagneMat.emissiveIntensity = 0.0;
  };

  return root;
}
