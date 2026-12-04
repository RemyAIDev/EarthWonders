import * as THREE from "three";
import { type SurfaceKit } from "../surfaces";

/**
 * 程序化生成吉隆坡热带晴空—云带—城市天际线等距柱状环境反射贴图
 * 让默迪卡 118 的多面体钻石切面玻璃幕墙在不同倾角下呈现出真实的蓝银色明暗反差与光泽
 */
function makeKLGlassEnvMap(): THREE.CanvasTexture {
  const w = 512;
  const h = 256;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;

  const grad = g.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0.0, "#1d4ed8");
  grad.addColorStop(0.18, "#3b82f6");
  grad.addColorStop(0.36, "#93c5fd");
  grad.addColorStop(0.47, "#e0f2fe");
  grad.addColorStop(0.51, "#f8fafc");
  grad.addColorStop(0.55, "#cbd5e1");
  grad.addColorStop(0.66, "#64748b");
  grad.addColorStop(0.82, "#334155");
  grad.addColorStop(1.0, "#1e293b");
  g.fillStyle = grad;
  g.fillRect(0, 0, w, h);

  // 高空日照高光斑与热带积云亮带
  const sun = g.createRadialGradient(w * 0.28, h * 0.22, 6, w * 0.28, h * 0.22, 115);
  sun.addColorStop(0.0, "rgba(255, 255, 255, 0.96)");
  sun.addColorStop(0.32, "rgba(224, 242, 254, 0.58)");
  sun.addColorStop(1.0, "rgba(224, 242, 254, 0.0)");
  g.fillStyle = sun;
  g.fillRect(0, 0, w, h);

  g.fillStyle = "rgba(255, 255, 255, 0.34)";
  for (let i = 0; i < 6; i++) {
    const cx = (i * 92 + 40) % w;
    const cy = h * (0.37 + (i % 2) * 0.05);
    g.beginPath();
    g.ellipse(cx, cy, 48 + (i % 3) * 18, 9 + (i % 2) * 5, 0, 0, Math.PI * 2);
    g.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 程序化生成默迪卡 118 钻石切面玻璃幕墙贴图（日景蓝银玻璃 + 夜景错落室内窗光）
 * 每瓦片对应 42 m × 42 m（约 10 层标准办公/酒店层高），彻底杜绝密堆积噪点
 */
function makeMerdekaFacadeTextures(): {
  dayMap: THREE.CanvasTexture;
  nightEmissiveMap: THREE.CanvasTexture;
} {
  const sz = 512;

  // 日景蓝银玻璃幕墙 + 水平层间铝板带 + 纤细竖向幕墙龙骨
  const dc = document.createElement("canvas");
  dc.width = sz;
  dc.height = sz;
  const dg = dc.getContext("2d")!;

  const baseGrad = dg.createLinearGradient(0, 0, sz, sz);
  baseGrad.addColorStop(0, "#5c8bb8");
  baseGrad.addColorStop(0.5, "#3f6e9c");
  baseGrad.addColorStop(1, "#2f5782");
  dg.fillStyle = baseGrad;
  dg.fillRect(0, 0, sz, sz);

  // 10 层水平楼板层间带（每层 ~51.2 px ≈ 4.2 m）
  const floors = 10;
  const fh = sz / floors;
  let seed = 1180118;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let f = 0; f < floors; f++) {
    const y0 = f * fh;
    // 微弱逐层玻璃反射明暗差异
    const shade = 0.92 + rand() * 0.16;
    dg.fillStyle = `rgba(${Math.round(115 * shade)}, ${Math.round(165 * shade)}, ${Math.round(215 * shade)}, 0.32)`;
    dg.fillRect(0, y0 + 10, sz, fh - 12);

    // 水平层间深色阴影铝板（Spandrel）
    dg.fillStyle = "rgba(18, 36, 58, 0.65)";
    dg.fillRect(0, y0, sz, 9);
    dg.fillStyle = "rgba(215, 232, 248, 0.36)";
    dg.fillRect(0, y0 + 9, sz, 2);
  }

  // 竖向阳极氧化银铝龙骨（每 16 px 一条 ≈ 1.3 m 幕墙分格）
  for (let x = 0; x < sz; x += 16) {
    dg.fillStyle = x % 64 === 0 ? "rgba(226, 238, 248, 0.45)" : "rgba(186, 212, 235, 0.24)";
    dg.fillRect(x, 0, x % 64 === 0 ? 2 : 1, sz);
  }

  const dayMap = new THREE.CanvasTexture(dc);
  dayMap.wrapS = THREE.RepeatWrapping;
  dayMap.wrapT = THREE.RepeatWrapping;
  dayMap.colorSpace = THREE.SRGBColorSpace;

  // 夜景室内窗光（稀疏、宽幅的写字楼/酒店整段水平灯带，保留深蓝玻璃静谧质感，不堆砌密集碎点）
  const nc = document.createElement("canvas");
  nc.width = sz;
  nc.height = sz;
  const ng = nc.getContext("2d")!;
  ng.fillStyle = "#000000";
  ng.fillRect(0, 0, sz, sz);

  for (let f = 0; f < floors; f++) {
    const y0 = f * fh;
    // 稀疏点状/短段写字楼室内窗光，在黑曜石玻璃幕墙上呈现真实摩天大楼星点内透感
    for (let col = 0; col < 16; col++) {
      if (rand() < 0.16) {
        const span = rand() < 0.68 ? 1 : rand() < 0.85 ? 2 : 3;
        const warm = rand() < 0.72;
        const alpha = 0.48 + rand() * 0.46;
        ng.fillStyle = warm
          ? `rgba(255, 224, 172, ${alpha.toFixed(2)})`
          : `rgba(204, 232, 255, ${alpha.toFixed(2)})`;
        for (let s = 0; s < span && col + s < 16; s++) {
          const wx = (col + s) * 32 + 4;
          ng.fillRect(wx, y0 + 15, 24, fh - 24);
        }
        col += span - 1;
      }
    }
  }

  const nightEmissiveMap = new THREE.CanvasTexture(nc);
  nightEmissiveMap.wrapS = THREE.RepeatWrapping;
  nightEmissiveMap.wrapT = THREE.RepeatWrapping;
  nightEmissiveMap.colorSpace = THREE.SRGBColorSpace;

  return { dayMap, nightEmissiveMap };
}

/** 轻量级棱脊结构杆累加器：合并全部钻石折面金属肋与夜间 LED 轮廓灯带为单个 Draw Call */
class RidgeAccumulator {
  private positions: number[] = [];
  private normals: number[] = [];
  private indices: number[] = [];
  private static readonly BASE_BOX = new THREE.BoxGeometry(1, 1, 1);
  private static readonly UP = new THREE.Vector3(0, 1, 0);

  addSegment(a: THREE.Vector3, b: THREE.Vector3, width: number, depth = width) {
    const dir = new THREE.Vector3().subVectors(b, a);
    const len = dir.length();
    if (len < 0.05) return;
    dir.multiplyScalar(1 / len);
    const mid = new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5);
    const q = new THREE.Quaternion().setFromUnitVectors(RidgeAccumulator.UP, dir);
    const m = new THREE.Matrix4().compose(mid, q, new THREE.Vector3(1, 1, 1));
    const nm = new THREE.Matrix3().getNormalMatrix(m);

    const base = RidgeAccumulator.BASE_BOX;
    const pos = base.getAttribute("position") as THREE.BufferAttribute;
    const norm = base.getAttribute("normal") as THREE.BufferAttribute;
    const idx = base.getIndex()!;
    const offset = this.positions.length / 3;
    const v = new THREE.Vector3();
    const n = new THREE.Vector3();

    for (let i = 0; i < pos.count; i++) {
      v.set(pos.getX(i) * width, pos.getY(i) * len, pos.getZ(i) * depth).applyMatrix4(m);
      this.positions.push(v.x, v.y, v.z);
      n.set(norm.getX(i), norm.getY(i), norm.getZ(i)).applyMatrix3(nm).normalize();
      this.normals.push(n.x, n.y, n.z);
    }
    for (let i = 0; i < idx.count; i++) {
      this.indices.push(offset + idx.getX(i));
    }
  }

  toMesh(mat: THREE.Material): THREE.Mesh {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(this.positions, 3));
    geo.setAttribute("normal", new THREE.Float32BufferAttribute(this.normals, 3));
    geo.setIndex(this.indices);
    return new THREE.Mesh(geo, mat);
  }
}

/** 将两个环之间的四边形网格按指定对角线拆分为平面着色的钻石三角切面，并计算按米缩放的幕墙 UV */
function buildFacetedShellGeometry(
  rings: THREE.Vector3[][],
  diagModes: number[],
  uvTileMeters = 42,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const ab = new THREE.Vector3();
  const ac = new THREE.Vector3();
  const triN = new THREE.Vector3();

  const pushOutwardTri = (
    a: THREE.Vector3,
    b: THREE.Vector3,
    c: THREE.Vector3,
    u0: number,
    u1: number,
    u2: number,
    cx: number,
    cz: number,
  ) => {
    ab.subVectors(b, a);
    ac.subVectors(c, a);
    triN.crossVectors(ab, ac);
    const mx = (a.x + b.x + c.x) / 3 - cx;
    const mz = (a.z + b.z + c.z) / 3 - cz;
    // 确保每个三角面法线严格朝向塔体外侧，彻底杜绝背面剔除镂空
    if (triN.x * mx + triN.z * mz < 0) {
      positions.push(a.x, a.y, a.z, c.x, c.y, c.z, b.x, b.y, b.z);
      uvs.push(u0 / uvTileMeters, a.y / uvTileMeters, u2 / uvTileMeters, c.y / uvTileMeters, u1 / uvTileMeters, b.y / uvTileMeters);
    } else {
      positions.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
      uvs.push(u0 / uvTileMeters, a.y / uvTileMeters, u1 / uvTileMeters, b.y / uvTileMeters, u2 / uvTileMeters, c.y / uvTileMeters);
    }
  };

  for (let r = 0; r < rings.length - 1; r++) {
    const bot = rings[r];
    const top = rings[r + 1];
    const n = bot.length;
    let cx = 0;
    let cz = 0;
    for (let k = 0; k < n; k++) {
      cx += (bot[k].x + top[k].x) / (2 * n);
      cz += (bot[k].z + top[k].z) / (2 * n);
    }
    let arcAcc = 0;

    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      const b0 = bot[i];
      const b1 = bot[j];
      const t0 = top[i];
      const t1 = top[j];
      const segW = b0.distanceTo(b1);
      const uA = arcAcc;
      const uB = arcAcc + segW;
      arcAcc = uB;

      // 交错对角线剖分，再现默迪卡 118 宋吉锦（Songket）大型钻石三角折面节奏
      const flip = ((i + diagModes[r]) % 2) === 0;
      if (flip) {
        pushOutwardTri(b0, b1, t1, uA, uB, uB, cx, cz);
        pushOutwardTri(b0, t1, t0, uA, uB, uA, cx, cz);
      } else {
        pushOutwardTri(b0, b1, t0, uA, uB, uA, cx, cz);
        pushOutwardTri(b1, t1, t0, uB, uB, uA, cx, cz);
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  return geo;
}

/**
 * 默迪卡 118（Merdeka 118 / Menara Merdeka 118）
 * 马来西亚吉隆坡 · 建筑总高 678.9 米（世界第二高楼、东南亚第一高楼）：
 * - 1:1 实测尺度：518.2 m 钻石多面体玻璃主塔（118 层）+ 160.7 m 偏心不对称棱面尖塔（源自 1957 年独立宣言手势）
 * - 多层 8 节点折纸切面壳体（平面着色 + 热带天空环境反射贴图），呈现邻面冷暖蓝银折射层次
 * - 8.4 km 建筑棱脊 LED 轮廓灯带、顶层双层全景玻璃观景台、偏心尖塔 566 m 观景段与贴地三角折面大堂雨棚
 */
export function createMerdeka118(_kit: SurfaceKit): THREE.Group {
  const root = new THREE.Group();
  root.name = "merdeka118";

  const envMap = makeKLGlassEnvMap();
  const { dayMap, nightEmissiveMap } = makeMerdekaFacadeTextures();

  // 主体钻石切面玻璃幕墙材质（挂接吉隆坡晴空环境贴图，邻面呈现清晰晶莹反光）
  const glassMat = new THREE.MeshPhysicalMaterial({
    map: dayMap,
    emissiveMap: nightEmissiveMap,
    emissive: new THREE.Color(0xfff1d6),
    emissiveIntensity: 0.0,
    color: 0xffffff,
    roughness: 0.15,
    metalness: 0.34,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    envMap,
    envMapIntensity: 1.42,
    flatShading: true,
  });

  // 顶层观景台及机械百叶深色玻璃带
  const skyDeckMat = new THREE.MeshPhysicalMaterial({
    color: 0x3b6b99,
    emissive: new THREE.Color(0xdbeafe),
    emissiveIntensity: 0.0,
    roughness: 0.12,
    metalness: 0.36,
    clearcoat: 1.0,
    envMap,
    envMapIntensity: 1.5,
  });

  // 偏心尖塔深蓝银折面钢铝外壳
  const spireFacetMat = new THREE.MeshPhysicalMaterial({
    color: 0x4b6a88,
    roughness: 0.24,
    metalness: 0.62,
    clearcoat: 0.65,
    envMap,
    envMapIntensity: 1.35,
    flatShading: true,
  });

  // 阳极氧化铝棱脊 & 夜间 8.4 km 建筑轮廓 LED 灯带
  const ridgeMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.28,
    metalness: 0.72,
    emissive: new THREE.Color(0xe0f2fe),
    emissiveIntensity: 0.0,
  });

  // 底部入口折面大堂雨棚（深灰蓝低反射玻璃 + 洞石基座）
  const canopyMat = new THREE.MeshPhysicalMaterial({
    color: 0x2a4563,
    roughness: 0.18,
    metalness: 0.35,
    clearcoat: 0.9,
    envMap,
    envMapIntensity: 1.25,
    flatShading: true,
  });

  // 1. 构造 7 层 8 顶点钻石折纸截面环（y = 0 ~ 518.2 m）
  // 坐标系（modelHeading = 22°）：+Z = NNE，-X = ESE（偏心尖塔位于 ESE 侧，南向正视图中尖塔居右）
  // 8 顶点顺序（逆时针）：0:SE(-,+?), 实际按方位角遍历：
  // idx 0: ( -1, -1 ) S-E 角, 1: ( 0, -1 ) S 边中脊, 2: ( +1, -1 ) S-W 角, 3: ( +1, 0 ) W 边中脊,
  //     4: ( +1, +1 ) N-W 角, 5: ( 0, +1 ) N 边中脊, 6: ( -1, +1 ) N-E 角, 7: ( -1, 0 ) E 边中脊
  interface RingSpec {
    y: number;
    hx: number; // X 半宽
    hz: number; // Z 半深
    midPushX: number; // E/W 中脊外凸/内收（造就立体三角折面）
    midPushZ: number; // N/S 中脊外凸/内收
    shiftX: number; // 轻微重心收分偏移
    shiftZ: number;
    twist: number; // 极细微钻石棱角扭转
  }

  const ringSpecs: RingSpec[] = [
    // 地面底座：稳健菱形扩张，直接植根 y = 0 卫星地表
    { y: 0.0,   hx: 37.0, hz: 35.0, midPushX: 3.8,  midPushZ: 3.5,  shiftX: 0.0,  shiftZ: 0.0,  twist: 0.0 },
    // 下段巨幅三角切面转折（y = 142 m）
    { y: 142.0, hx: 30.8, hz: 29.2, midPushX: -1.6, midPushZ: 3.4,  shiftX: -0.6, shiftZ: 0.3,  twist: 0.02 },
    // 中腰标志性收束折线（y = 264 m）
    { y: 264.0, hx: 27.6, hz: 26.2, midPushX: 3.6,  midPushZ: -1.8, shiftX: -1.0, shiftZ: 0.5,  twist: -0.02 },
    // 中上段最醒目的钻石凸肩（y = 382 m，对应实景高位外挑折角）
    { y: 382.0, hx: 29.6, hz: 25.8, midPushX: -1.6, midPushZ: 3.8,  shiftX: -0.8, shiftZ: 0.4,  twist: 0.02 },
    // 顶部观景塔冠肩线（y = 514 m）
    { y: 514.0, hx: 23.2, hz: 20.8, midPushX: 2.0,  midPushZ: 1.6,  shiftX: -0.4, shiftZ: 0.2,  twist: 0.0 },
  ];

  const rings: THREE.Vector3[][] = ringSpecs.map((rs) => {
    const raw: Array<[number, number]> = [
      [-rs.hx, -rs.hz],
      [0, -(rs.hz + rs.midPushZ)],
      [rs.hx, -rs.hz],
      [rs.hx + rs.midPushX, 0],
      [rs.hx, rs.hz],
      [0, rs.hz + rs.midPushZ],
      [-rs.hx, rs.hz],
      [-(rs.hx + rs.midPushX), 0],
    ];
    const ct = Math.cos(rs.twist);
    const st = Math.sin(rs.twist);
    return raw.map(([px, pz]) => {
      const rx = px * ct - pz * st + rs.shiftX;
      const rz = px * st + pz * ct + rs.shiftZ;
      return new THREE.Vector3(rx, rs.y, rz);
    });
  });

  // 顶部塔冠不对称斜切（西侧保持 518.2 m 平顶观景冠，东侧微挑至 522 m 承接偏心尖塔）
  const crownRing = rings[rings.length - 1].map((v) => {
    const dy = v.x < -10 ? 7.5 : v.x > 10 ? 4.2 : 1.5;
    return new THREE.Vector3(v.x * 0.96, v.y + dy, v.z * 0.96);
  });
  rings.push(crownRing);

  const diagModes = [0, 1, 0, 1, 0];
  const shellGeo = buildFacetedShellGeometry(rings, diagModes, 64);
  const shellMesh = new THREE.Mesh(shellGeo, glassMat);
  shellMesh.userData.keepUv = true;
  shellMesh.userData.skipLines = true;
  root.add(shellMesh);

  // 顶部封盖（不对称多边形折面屋顶）
  const capPositions: number[] = [];
  const capCenter = new THREE.Vector3(-1.0, 518.2, 0.2);
  for (let i = 0; i < crownRing.length; i++) {
    const a = crownRing[i];
    const b = crownRing[(i + 1) % crownRing.length];
    capPositions.push(capCenter.x, capCenter.y, capCenter.z, b.x, b.y, b.z, a.x, a.y, a.z);
  }
  const capGeo = new THREE.BufferGeometry();
  capGeo.setAttribute("position", new THREE.Float32BufferAttribute(capPositions, 3));
  capGeo.computeVertexNormals();
  const capMesh = new THREE.Mesh(capGeo, spireFacetMat);
  capMesh.userData.skipLines = true;
  root.add(capMesh);

  // 2. 顶部双层全景玻璃观景带（The View at 118，位于西侧冠部 y = 502 ~ 515 m）
  const obsBand = new THREE.Mesh(new THREE.BoxGeometry(24.5, 9.2, 34.0), skyDeckMat);
  obsBand.position.set(10.8, 509.5, 0.2);
  obsBand.userData.skipLines = true;
  root.add(obsBand);

  // 3. 8.4 km 建筑棱脊骨架与夜间星光 LED 轮廓灯带（沿 4 条主转角脊、斜向折痕与水平腰线）
  const ridgeAcc = new RidgeAccumulator();
  for (let r = 0; r < rings.length - 1; r++) {
    const bot = rings[r];
    const top = rings[r + 1];
    const n = bot.length;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      // 4 条主棱角竖脊（偶数索引）更粗，中脊较纤细
      const isCorner = i % 2 === 0;
      ridgeAcc.addSegment(bot[i], top[i], isCorner ? 0.58 : 0.36);

      // 关键建筑腰线（第 2、4、6 环与塔冠顶缘）
      if (r === 1 || r === 2 || r === 3) {
        ridgeAcc.addSegment(bot[i], bot[j], 0.44);
      }
      if (r === rings.length - 2) {
        ridgeAcc.addSegment(top[i], top[j], 0.55);
      }

      // 标志性斜向钻石折痕（每个大立面呈现清晰 X / V 字宋吉锦几何线条）
      const flip = ((i + diagModes[r]) % 2) === 0;
      if (flip) {
        ridgeAcc.addSegment(bot[i], top[j], 0.38);
      } else {
        ridgeAcc.addSegment(bot[j], top[i], 0.38);
      }
    }
  }
  const ridgeMesh = ridgeAcc.toMesh(ridgeMat);
  ridgeMesh.userData.skipLines = true;
  root.add(ridgeMesh);

  // 4. 160.7 m 偏心不对称棱面尖塔（y = 510 ~ 678.9 m，坐落于 ESE 侧 x = -13.5, z = 2.5）
  // 造型致敬马来西亚首任首相东姑阿都拉曼 1957 年高举右手的独立手势
  const spX = -13.5;
  const spZ = 2.5;
  const spireRingSpecs: Array<[number, number, number, number]> = [
    // [y, rx, rz, twist]
    [508.0, 8.6, 7.4, 0.0],
    [536.0, 5.8, 5.2, 0.14],
    [566.0, 4.6, 4.1, 0.0],   // 566 m 尖塔内部最高观景层微凸段
    [602.0, 3.1, 2.8, 0.22],
    [642.0, 1.8, 1.6, 0.0],
    [678.9, 0.48, 0.48, 0.0], // 678.9 m 建筑结构顶点
  ];
  const spireRings: THREE.Vector3[][] = spireRingSpecs.map(([y, rx, rz, tw]) => {
    const pts: THREE.Vector3[] = [];
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2 + tw;
      const mod = k % 2 === 0 ? 1.0 : 0.78;
      pts.push(new THREE.Vector3(spX + Math.cos(a) * rx * mod, y, spZ + Math.sin(a) * rz * mod));
    }
    return pts;
  });
  const spireGeo = buildFacetedShellGeometry(spireRings, [0, 1, 0, 1, 0], 24);
  const spireMesh = new THREE.Mesh(spireGeo, spireFacetMat);
  spireMesh.userData.skipLines = true;
  root.add(spireMesh);

  // 尖塔 3 条主棱脊灯带
  const spireRidgeAcc = new RidgeAccumulator();
  for (let r = 0; r < spireRings.length - 1; r++) {
    for (const k of [0, 2, 4]) {
      spireRidgeAcc.addSegment(spireRings[r][k], spireRings[r + 1][k], 0.42);
    }
  }
  const spireRidgeMesh = spireRidgeAcc.toMesh(ridgeMat);
  spireRidgeMesh.userData.skipLines = true;
  root.add(spireRidgeMesh);

  // 678.9 m 塔尖航空障碍红灯
  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0xff3b30,
    emissive: new THREE.Color(0xff2d20),
    emissiveIntensity: 0.35,
    roughness: 0.2,
  });
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(1.15, 10, 8), beaconMat);
  beacon.position.set(spX, 679.4, spZ);
  beacon.userData.skipLines = true;
  root.add(beacon);

  // 5. 底层贴地三角折面大堂雨棚（直接坐落于 y = 0 卫星地表，无任何人工大底盘）
  const lobbyBase: THREE.Vector3[] = [
    new THREE.Vector3(24, 0, -28),
    new THREE.Vector3(54, 0, -14),
    new THREE.Vector3(46, 0, 22),
    new THREE.Vector3(18, 0, 24),
  ];
  const lobbyTop: THREE.Vector3[] = [
    new THREE.Vector3(28, 22, -16),
    new THREE.Vector3(38, 17, -6),
    new THREE.Vector3(34, 18, 12),
    new THREE.Vector3(22, 24, 14),
  ];
  const lobbyGeo = buildFacetedShellGeometry([lobbyBase, lobbyTop], [0], 24);
  const lobbyMesh = new THREE.Mesh(lobbyGeo, canopyMat);
  lobbyMesh.userData.skipLines = true;
  root.add(lobbyMesh);

  // 大堂雨棚顶盖
  const lCapPos = [
    lobbyTop[0].x, lobbyTop[0].y, lobbyTop[0].z,
    lobbyTop[1].x, lobbyTop[1].y, lobbyTop[1].z,
    lobbyTop[2].x, lobbyTop[2].y, lobbyTop[2].z,
    lobbyTop[0].x, lobbyTop[0].y, lobbyTop[0].z,
    lobbyTop[2].x, lobbyTop[2].y, lobbyTop[2].z,
    lobbyTop[3].x, lobbyTop[3].y, lobbyTop[3].z,
  ];
  const lCapGeo = new THREE.BufferGeometry();
  lCapGeo.setAttribute("position", new THREE.Float32BufferAttribute(lCapPos, 3));
  lCapGeo.computeVertexNormals();
  canopyMat.side = THREE.DoubleSide;
  const lCapMesh = new THREE.Mesh(lCapGeo, canopyMat);
  lCapMesh.userData.skipLines = true;
  root.add(lCapMesh);

  // 6. 夜间模式：关闭外部泛光灯，纯暗黑玻璃楼体 + 稀疏内部星点窗光 + 顶层观景台内透 + 克制棱脊 LED
  root.userData.setNightMode = (isNight: boolean) => {
    glassMat.color.setHex(isNight ? 0x0e1622 : 0xffffff);
    glassMat.emissiveIntensity = isNight ? 1.35 : 0.0;
    glassMat.envMapIntensity = isNight ? 0.10 : 1.42;
    skyDeckMat.color.setHex(isNight ? 0x121d2b : 0x3b6b99);
    skyDeckMat.emissiveIntensity = isNight ? 0.65 : 0.0;
    skyDeckMat.envMapIntensity = isNight ? 0.14 : 1.5;
    spireFacetMat.color.setHex(isNight ? 0x16202e : 0x4b6a88);
    spireFacetMat.envMapIntensity = isNight ? 0.14 : 1.35;
    canopyMat.color.setHex(isNight ? 0x0f1824 : 0x2a4563);
    canopyMat.envMapIntensity = isNight ? 0.12 : 1.25;
    ridgeMat.emissiveIntensity = isNight ? 0.85 : 0.0;
    beaconMat.emissiveIntensity = isNight ? 3.5 : 0.35;
  };

  return root;
}
