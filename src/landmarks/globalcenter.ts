import * as THREE from "three";
import { type SurfaceKit } from "../surfaces";

/**
 * 成都新世纪环球中心实景波浪檐口高度曲线（四面统一：中间高、两头翘）：
 * - u = 0（立面中点）：约 82 m 饱满波峰
 * - |u| = 0.5（中翼波谷）：约 69.4 m 优雅波谷
 * - |u| = 1.0（四角飞檐）：约 100 m 高高上翘的展翅尖角
 */
function eaveWaveY(u: number): number {
  const a = Math.min(1, Math.abs(u));
  const w = 0.5 + 0.5 * Math.cos(a * Math.PI * 2);
  return 66.0 + 16.0 * w + 18.0 * Math.pow(a, 2.4);
}

/**
 * 生成日间银蓝菱形斜交网壳玻璃幕墙贴图（还原实景斜向菱格结构光影 + 18 层水平楼板）
 */
function makeGlobalCenterDayTexture(): THREE.CanvasTexture {
  const w = 1024;
  const h = 512;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;

  // 晴空银蓝反光中空玻璃基底
  const bg = g.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0.0, "#b8d6ea");
  bg.addColorStop(0.45, "#7fa9c9");
  bg.addColorStop(1.0, "#567e9e");
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);

  // 18 层清晰水平楼层横挺与反光玻璃带
  const floors = 18;
  const fh = h / floors;
  for (let f = 0; f < floors; f++) {
    const y = f * fh;
    g.fillStyle = "rgba(236, 244, 250, 0.72)";
    g.fillRect(0, y, w, 3.2);
    g.fillStyle = "rgba(26, 52, 78, 0.24)";
    g.fillRect(0, y + 3.2, w, 2.0);
  }

  // 疏朗竖向玻璃幕墙分格线
  g.fillStyle = "rgba(230, 240, 248, 0.36)";
  for (let x = 0; x < w; x += 24) {
    g.fillRect(x, 0, 1.5, h);
  }

  // 标志性建筑外立面大尺度斜向菱形钢结构肌理（Diagrid shadow bands）
  g.strokeStyle = "rgba(38, 62, 86, 0.34)";
  g.lineWidth = 4.5;
  const step = 128;
  for (let x = -h; x < w + h; x += step) {
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x + h, h);
    g.stroke();

    g.beginPath();
    g.moveTo(x + h, 0);
    g.lineTo(x, h);
    g.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = 4;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 生成北/南/西三面夜间写字楼与洲际酒店稀疏室内窗光贴图：
 * - 深邃黑曜石玻璃基底
 * - 克制稀疏的办公套间与酒店客房暖白/香槟灯火（约 12~14% 亮灯率，绝不密集杂乱）
 */
function makeGlobalCenterNightOfficeTexture(): THREE.CanvasTexture {
  const w = 1024;
  const h = 512;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;

  g.fillStyle = "#040811";
  g.fillRect(0, 0, w, h);

  let seed = 141414;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const floors = 18;
  const fh = h / floors;
  const cols = 48;
  const cw = w / cols;

  for (let f = 1; f < floors - 1; f++) {
    const y = f * fh;
    // 约 35% 楼层整层熄灯，营造真实深夜写字楼明暗层次
    if (rand() < 0.35) continue;

    // 每层仅点亮 2~4 处零星办公套间或客房（每处 1~3 窗宽，整体亮灯率 ~12%）
    const suites = 2 + Math.floor(rand() * 3);
    for (let s = 0; s < suites; s++) {
      const startCol = Math.floor(rand() * cols);
      const span = 1 + Math.floor(rand() * 3);
      const toneRoll = rand();
      const colStr =
        toneRoll < 0.65
          ? "rgba(255, 224, 166, 0.85)"
          : toneRoll < 0.90
            ? "rgba(255, 244, 214, 0.78)"
            : "rgba(210, 234, 255, 0.68)";
      g.fillStyle = colStr;
      for (let k = 0; k < span; k++) {
        const col = (startCol + k) % cols;
        g.fillRect(col * cw + 3, y + 7, cw - 6, fh - 13);
      }
    }
  }

  // 黑色楼板层间带与竖挺遮挡，保持干净建筑比例
  g.fillStyle = "#040811";
  for (let f = 0; f < floors; f++) {
    g.fillRect(0, f * fh, w, 6);
  }
  for (let col = 0; col < cols; col++) {
    g.fillRect(Math.round(col * cw), 0, 2.5, h);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = 4;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 生成东面天府大道主立面覆盖整幅幕墙的巨型 LED 媒体灯光秀贴图：
 * - 深邃夜蓝/靛紫动态媒体画布 + 流光海浪光带 + 醒目「I❤️CD」城市地标媒体字样 + LED 点阵栅格
 */
function makeEastLedScreenTexture(): THREE.CanvasTexture {
  const w = 1024;
  const h = 512;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;

  // 深夜城市蓝紫媒体基底
  const bg = g.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0.0, "#050b1d");
  bg.addColorStop(0.28, "#0f1e4f");
  bg.addColorStop(0.55, "#1d2b73");
  bg.addColorStop(0.80, "#102157");
  bg.addColorStop(1.0, "#050b1d");
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);

  // 动态流光波浪光带（呼应海洋主题与波浪屋顶）
  for (let band = 0; band < 4; band++) {
    g.beginPath();
    const baseY = h * (0.28 + band * 0.16);
    g.moveTo(0, baseY);
    for (let x = 0; x <= w; x += 32) {
      const wave = Math.sin((x / w) * Math.PI * 4 + band * 1.1) * 28;
      g.lineTo(x, baseY + wave);
    }
    g.strokeStyle =
      band % 2 === 0 ? "rgba(56, 189, 248, 0.58)" : "rgba(168, 85, 247, 0.48)";
    g.lineWidth = 10 - band * 1.5;
    g.stroke();
  }

  // 璀璨光点星河
  let seed = 8899;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 90; i++) {
    const px = rand() * w;
    const py = rand() * h * 0.85;
    const r = 2 + rand() * 5;
    const rad = g.createRadialGradient(px, py, 0, px, py, r * 3);
    rad.addColorStop(0, "rgba(224, 242, 254, 0.88)");
    rad.addColorStop(1, "rgba(56, 189, 248, 0.0)");
    g.fillStyle = rad;
    g.fillRect(px - r * 3, py - r * 3, r * 6, r * 6);
  }

  // 东立面巨型 LED 媒体字样「I ❤️ CD」（针对 500m×75m 超宽幕墙做水平压缩预补偿，确保立体渲染后字形与红心比例完美端正）
  const drawScaledText = (text: string, cx: number, cy: number) => {
    g.save();
    g.translate(cx, cy);
    g.scale(0.38, 1.0);
    g.font = "bold 148px sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.shadowColor = "#38bdf8";
    g.shadowBlur = 20;
    g.fillStyle = "rgba(240, 249, 255, 0.96)";
    g.fillText(text, 0, 0);
    g.restore();
  };
  drawScaledText("I", w * 0.21, h * 0.48);
  drawScaledText("CD", w * 0.76, h * 0.48);

  // 矢量发光红心（同步水平压缩预补偿，呈现饱满端正红心）
  g.save();
  g.translate(w * 0.30, h * 0.475);
  g.scale(0.38, 1.0);
  const hs = 70;
  g.shadowColor = "#ff2d55";
  g.shadowBlur = 26;
  g.fillStyle = "#ff2d55";
  g.beginPath();
  g.moveTo(0, hs * 0.78);
  g.bezierCurveTo(-hs * 1.15, hs * 0.08, -hs * 1.05, -hs * 0.85, 0, -hs * 0.3);
  g.bezierCurveTo(hs * 1.05, -hs * 0.85, hs * 1.15, hs * 0.08, 0, hs * 0.78);
  g.closePath();
  g.fill();
  g.restore();

  // 建筑立面水平 LED 灯条栅格质感（使巨幕真实贴合玻璃幕墙楼层）
  g.fillStyle = "rgba(4, 9, 22, 0.42)";
  for (let y = 0; y < h; y += 8) {
    g.fillRect(0, y, w, 3);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = 4;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 生成两层裙楼白色水平挑檐窗带贴图
 */
function makePodiumTexture(isNight: boolean): THREE.CanvasTexture {
  const w = 512;
  const h = 128;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;

  g.fillStyle = isNight ? "#0d1320" : "#eef2f6";
  g.fillRect(0, 0, w, h);

  // 上下两层商业裙楼窗带（夜间约 34% 商铺与门厅非周期亮灯，消除机械 67% 过亮重复感）
  let pSeed = 8842;
  const pRand = () => {
    pSeed = (pSeed * 16807) % 2147483647;
    return (pSeed - 1) / 2147483646;
  };
  for (const wy of [22, 74]) {
    g.fillStyle = isNight ? "#111927" : "#26496b";
    g.fillRect(0, wy, w, 34);
    for (let x = 0; x < w; x += 32) {
      if (isNight) {
        const r = pRand();
        if (r < 0.34) {
          g.fillStyle = r < 0.24 ? "rgba(255, 222, 162, 0.78)" : "rgba(202, 228, 255, 0.62)";
        } else {
          g.fillStyle = "#080d16";
        }
        g.fillRect(x + 2.5, wy + 4, 27, 26);
      } else {
        g.fillStyle = "rgba(186, 224, 248, 0.35)";
        g.fillRect(x + 2.5, wy + 2, 26, 28);
      }
    }
  }
  // 洁白水平楼层压顶条
  g.fillStyle = isNight ? "#263144" : "#ffffff";
  g.fillRect(0, 0, w, 16);
  g.fillRect(0, 56, w, 16);
  g.fillRect(0, 112, w, 16);

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(6, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 14. 成都新世纪环球中心（New Century Global Center）高精度实景重构：
 * 1. 四面从地面两层裙楼起向外倾斜外扩的巨型倒梯形玻璃幕墙（352×452m 底座外扩至 410×510m 檐口）
 * 2. 四面统一「中间高、两头翘」海鸥展翅波浪屋顶（中峰 82m / 波谷 69m / 四角上翘 100m）+ 5 层叠级白色流线屋顶边沿
 * 3. 东侧天府大道「母螃蟹腹部」宽圆拱形横百叶主入口壳体（宽 96m × 高 52m，饱满外鼓并与倾斜幕墙自然融合）
 * 4. 夜间：东立面整幅巨型 LED 媒体幕墙流动光影 + 北/南/西三面稀疏写字楼房间窗光 + 5 层屋顶檐口冰蓝流线轮廓灯
 * 5. 中央镂空室内天堂岛海洋乐园玻璃筒拱苍穹（含白色空间网架拱肋、造浪池与黄金沙滩）
 */
export function createChengduGlobalCenter(_kit: SurfaceKit): THREE.Group {
  const group = new THREE.Group();
  group.name = "ChengduGlobalCenter";

  // 真实世界尺度（单位：米）：
  // -X 东面天府大道（长 500m 沿 Z），+X 西面益州大道，+Z 北面锦城大道，-Z 南面锦城湖（宽 400m 沿 X）
  const PODIUM_H = 14.0;
  const BASE_HX = 176.0;        // 底部东西半宽（总宽 352m）
  const BASE_HZ = 226.0;        // 底部南北半长（总长 452m）
  const MID_TOP_HX = 190.0;     // 中央大面檐口东西半宽（外倾仅 +14m，与地面夹角较陡 ~77°）
  const MID_TOP_HZ = 240.0;     // 中央大面檐口南北半长（外倾仅 +14m，与地面夹角较陡 ~77°）
  const CORNER_TOP_HX = 218.0;  // 四角翼面飞檐东西半宽（大幅外挑 +42m，与地面夹角较缓 ~64°）
  const CORNER_TOP_HZ = 268.0;  // 四角翼面飞檐南北半长（大幅外挑 +42m，与地面夹角较缓 ~64°）
  const U_FOLD = 0.46;          // 三折面顶部折线转折点（位于波谷附近）

  const ATRIUM_HX = 78.0; // 中央中庭东西半宽（156m）
  const ATRIUM_HZ = 122.0; // 中央中庭南北半长（244m）

  const dayFacadeTex = makeGlobalCenterDayTexture();
  const nightOfficeTex = makeGlobalCenterNightOfficeTexture();
  const eastLedTex = makeEastLedScreenTexture();
  const podiumDayTex = makePodiumTexture(false);
  const podiumNightTex = makePodiumTexture(true);

  // 外倾玻璃幕墙在正午挑檐阴影下补充柔和天光反射基底，还原实景晴空银蓝玻璃质感
  const wallMatDay = new THREE.MeshPhysicalMaterial({
    map: dayFacadeTex,
    color: 0xf4f8fc,
    emissive: new THREE.Color(0x6b9bc2),
    emissiveMap: dayFacadeTex,
    emissiveIntensity: 0.42,
    roughness: 0.22,
    metalness: 0.18,
    clearcoat: 0.85,
    clearcoatRoughness: 0.12,
  });
  const wallMatNightOffice = new THREE.MeshStandardMaterial({
    map: nightOfficeTex,
    color: 0x0b1220,
    emissive: new THREE.Color(0xffffff),
    emissiveMap: nightOfficeTex,
    emissiveIntensity: 1.15,
    roughness: 0.28,
    metalness: 0.28,
  });
  const eastWallMatNightLed = new THREE.MeshStandardMaterial({
    map: eastLedTex,
    color: 0x0b1428,
    emissive: new THREE.Color(0xffffff),
    emissiveMap: eastLedTex,
    emissiveIntensity: 1.25,
    roughness: 0.24,
    metalness: 0.22,
  });

  const podiumMatDay = new THREE.MeshStandardMaterial({
    map: podiumDayTex,
    roughness: 0.45,
    metalness: 0.08,
  });
  const podiumMatNight = new THREE.MeshStandardMaterial({
    map: podiumNightTex,
    color: 0x162032,
    emissive: new THREE.Color(0xffe4a8),
    emissiveMap: podiumNightTex,
    emissiveIntensity: 0.65,
    roughness: 0.45,
    metalness: 0.1,
  });

  const whiteTrimMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.28,
    metalness: 0.1,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    color: 0xd8e2ec,
    roughness: 0.48,
    metalness: 0.14,
    side: THREE.DoubleSide,
  });
  const eaveDarkNightMat = new THREE.MeshStandardMaterial({
    color: 0x222c3c,
    roughness: 0.35,
    metalness: 0.22,
  });
  const eaveLedNightMat = new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    emissive: new THREE.Color(0x60a5fa),
    emissiveIntensity: 1.15,
    roughness: 0.22,
    metalness: 0.15,
  });

  // =========================================================================
  // 1. 底层两层洁白水平挑檐裙楼基座（y = 0 ~ 14 m）
  // =========================================================================
  const podiumMesh = new THREE.Mesh(
    new THREE.BoxGeometry(BASE_HX * 2, PODIUM_H, BASE_HZ * 2),
    podiumMatDay,
  );
  podiumMesh.position.set(0, PODIUM_H / 2, 0);
  podiumMesh.userData.keepUv = true;
  podiumMesh.userData.skipLines = true;
  group.add(podiumMesh);

  // =========================================================================
  // 2. 四面三折面外倾玻璃幕墙（中间陡峭大面 ~77° + 两侧角上缓倾飞翼面 ~64° + 清晰直线折痕边界）
  // =========================================================================
  // 沿任意立面 u ∈ [-1, 1] 计算顶部檐口外扩点：
  // - |u| <= U_FOLD：位于中间较陡大面顶沿（外扩至 midOut）
  // - |u| >  U_FOLD：位于两侧角上较缓飞翼面顶沿（线性大角度外挑至 cornerOut）
  const sampleTopEdgePoint = (
    u: number,
    outDir: THREE.Vector3,
    alongDir: THREE.Vector3,
    midOut: number,
    cornerOut: number,
    cornerAlong: number,
    yOffset = 0,
    expand = 0,
  ): THREE.Vector3 => {
    const a = Math.abs(u);
    const wingT = a <= U_FOLD ? 0 : (a - U_FOLD) / (1 - U_FOLD);
    const outDist = THREE.MathUtils.lerp(midOut, cornerOut, wingT) + expand;
    const alongDist = u * (cornerAlong + expand);
    return new THREE.Vector3(
      outDir.x * outDist + alongDir.x * alongDist,
      eaveWaveY(u) + yOffset,
      outDir.z * outDist + alongDir.z * alongDist,
    );
  };

  // 构建带清晰直线折痕边界的三折面幕墙（三个独立子面不共用折线法线，产生实景锐利折面光影交界）
  const buildThreeFacetFacade = (
    outDir: THREE.Vector3,
    alongDir: THREE.Vector3,
    baseOut: number,
    baseAlong: number,
    midOut: number,
    cornerOut: number,
    cornerAlong: number,
    uTiles: number,
    mat: THREE.Material,
  ): THREE.Mesh => {
    const positions: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];

    const pushTri = (
      p0: THREE.Vector3, uv0: [number, number],
      p1: THREE.Vector3, uv1: [number, number],
      p2: THREE.Vector3, uv2: [number, number],
    ) => {
      const baseIdx = positions.length / 3;
      positions.push(p0.x, p0.y, p0.z, p1.x, p1.y, p1.z, p2.x, p2.y, p2.z);
      uvs.push(uv0[0], uv0[1], uv1[0], uv1[1], uv2[0], uv2[1]);
      indices.push(baseIdx, baseIdx + 1, baseIdx + 2);
    };

    const botPt = (u: number) =>
      new THREE.Vector3(
        outDir.x * baseOut + alongDir.x * (u * baseAlong),
        PODIUM_H,
        outDir.z * baseOut + alongDir.z * (u * baseAlong),
      );

    // (A) 中间较陡主面（底边 u ∈ [-1, +1] -> 顶边 u ∈ [-U_FOLD, +U_FOLD]，左右边界为严格笔直斜线！）
    const centerSegs = 28;
    const rows = 4;
    const cStart = positions.length / 3;
    for (let r = 0; r <= rows; r++) {
      const vf = r / rows;
      for (let i = 0; i <= centerSegs; i++) {
        const s = i / centerSegs;
        const uBot = s * 2 - 1;
        const uTop = THREE.MathUtils.lerp(-U_FOLD, U_FOLD, s);
        const pb = botPt(uBot);
        const pt = sampleTopEdgePoint(uTop, outDir, alongDir, midOut, cornerOut, cornerAlong);
        const px = THREE.MathUtils.lerp(pb.x, pt.x, vf);
        const py = THREE.MathUtils.lerp(pb.y, pt.y, vf);
        const pz = THREE.MathUtils.lerp(pb.z, pt.z, vf);
        const uTex = ((THREE.MathUtils.lerp(uBot, uTop, vf) + 1) * 0.5) * uTiles;
        positions.push(px, py, pz);
        uvs.push(uTex, vf);
      }
    }
    const cStride = centerSegs + 1;
    for (let r = 0; r < rows; r++) {
      for (let i = 0; i < centerSegs; i++) {
        const a = cStart + r * cStride + i;
        const b = a + 1;
        const c = a + cStride;
        const d = c + 1;
        indices.push(a, b, d, a, d, c);
      }
    }

    // (B) 左侧与右侧角上较缓飞翼三角折面（以裙楼底角为顶点，向顶沿 U_FOLD..±1 扇形外挑！）
    const wingSegs = 14;
    for (const side of [-1, 1]) {
      const pCornerBot = botPt(side);
      const uCornerTex = ((side + 1) * 0.5) * uTiles;
      for (let i = 0; i < wingSegs; i++) {
        const t0 = i / wingSegs;
        const t1 = (i + 1) / wingSegs;
        // 保持与中央面一致的逆时针外法向绕序
        const u0 = side < 0
          ? THREE.MathUtils.lerp(-1, -U_FOLD, t0)
          : THREE.MathUtils.lerp(U_FOLD, 1, t0);
        const u1 = side < 0
          ? THREE.MathUtils.lerp(-1, -U_FOLD, t1)
          : THREE.MathUtils.lerp(U_FOLD, 1, t1);
        const pt0 = sampleTopEdgePoint(u0, outDir, alongDir, midOut, cornerOut, cornerAlong);
        const pt1 = sampleTopEdgePoint(u1, outDir, alongDir, midOut, cornerOut, cornerAlong);
        const ut0 = ((u0 + 1) * 0.5) * uTiles;
        const ut1 = ((u1 + 1) * 0.5) * uTiles;
        pushTri(pCornerBot, [uCornerTex, 0], pt1, [ut1, 1], pt0, [ut0, 1]);
      }

      // 沿直线折痕边界（裙楼底角 -> 顶沿 ±U_FOLD）增设精致银白结构折脊线，清晰标示三面直线边界
      const pFoldTop = sampleTopEdgePoint(side * U_FOLD, outDir, alongDir, midOut, cornerOut, cornerAlong);
      const creaseGeo = new THREE.TubeGeometry(new THREE.LineCurve3(pCornerBot, pFoldTop), 1, 0.72, 6, false);
      const creaseMesh = new THREE.Mesh(creaseGeo, whiteTrimMat);
      creaseMesh.userData.skipLines = true;
      group.add(creaseMesh);
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();

    const mesh = new THREE.Mesh(geo, mat);
    mesh.userData.keepUv = true;
    mesh.userData.skipLines = true;
    group.add(mesh);
    return mesh;
  };

  // 四条高耸外挑的转角大脊柱（从裙楼四角直抵 100m 上翘飞檐尖角）
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const pBot = new THREE.Vector3(sx * BASE_HX, PODIUM_H, sz * BASE_HZ);
      const pTop = new THREE.Vector3(sx * CORNER_TOP_HX, eaveWaveY(1), sz * CORNER_TOP_HZ);
      const cornerRib = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.LineCurve3(pBot, pTop), 1, 1.05, 6, false),
        whiteTrimMat,
      );
      cornerRib.userData.skipLines = true;
      group.add(cornerRib);
    }
  }

  // 东立面 (-X，面向天府大道)：alongDir = +Z
  const eastFacade = buildThreeFacetFacade(
    new THREE.Vector3(-1, 0, 0),
    new THREE.Vector3(0, 0, 1),
    BASE_HX, BASE_HZ, MID_TOP_HX, CORNER_TOP_HX, CORNER_TOP_HZ,
    1.0,
    wallMatDay,
  );
  const eastWallMatDay = wallMatDay.clone();
  const eastDayTex = dayFacadeTex.clone();
  eastDayTex.needsUpdate = true;
  eastDayTex.repeat.set(4, 1);
  eastWallMatDay.map = eastDayTex;
  eastWallMatDay.emissiveMap = eastDayTex;
  eastFacade.material = eastWallMatDay;

  // 北立面 (+Z)：alongDir = +X
  const northFacade = buildThreeFacetFacade(
    new THREE.Vector3(0, 0, 1),
    new THREE.Vector3(1, 0, 0),
    BASE_HZ, BASE_HX, MID_TOP_HZ, CORNER_TOP_HZ, CORNER_TOP_HX,
    3.2,
    wallMatDay,
  );
  // 西立面 (+X)：alongDir = -Z
  const westFacade = buildThreeFacetFacade(
    new THREE.Vector3(1, 0, 0),
    new THREE.Vector3(0, 0, -1),
    BASE_HX, BASE_HZ, MID_TOP_HX, CORNER_TOP_HX, CORNER_TOP_HZ,
    4.0,
    wallMatDay,
  );
  // 南立面 (-Z)：alongDir = -X
  const southFacade = buildThreeFacetFacade(
    new THREE.Vector3(0, 0, -1),
    new THREE.Vector3(-1, 0, 0),
    BASE_HZ, BASE_HX, MID_TOP_HZ, CORNER_TOP_HZ, CORNER_TOP_HX,
    3.2,
    wallMatDay,
  );
  const sideFacades = [northFacade, westFacade, southFacade];

  // =========================================================================
  // 3. 屋顶边沿 5 层叠级波浪白色流线挑檐（严密贴合三折面外挑檐口轮廓）
  // =========================================================================
  const buildPerimeterLoop = (
    expandXZ: number,
    yOffset: number,
    segsX = 36,
    segsZ = 44,
  ): THREE.Vector3[] => {
    const pts: THREE.Vector3[] = [];
    // 东沿 (-X, along +Z)
    for (let i = 0; i < segsZ; i++) {
      const u = (i / segsZ) * 2 - 1;
      pts.push(sampleTopEdgePoint(u, new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 0, 1), MID_TOP_HX, CORNER_TOP_HX, CORNER_TOP_HZ, yOffset, expandXZ));
    }
    // 北沿 (+Z, along +X)
    for (let i = 0; i < segsX; i++) {
      const u = (i / segsX) * 2 - 1;
      pts.push(sampleTopEdgePoint(u, new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0), MID_TOP_HZ, CORNER_TOP_HZ, CORNER_TOP_HX, yOffset, expandXZ));
    }
    // 西沿 (+X, along -Z)
    for (let i = 0; i < segsZ; i++) {
      const u = (i / segsZ) * 2 - 1;
      pts.push(sampleTopEdgePoint(u, new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0, -1), MID_TOP_HX, CORNER_TOP_HX, CORNER_TOP_HZ, yOffset, expandXZ));
    }
    // 南沿 (-Z, along -X)
    for (let i = 0; i < segsX; i++) {
      const u = (i / segsX) * 2 - 1;
      pts.push(sampleTopEdgePoint(u, new THREE.Vector3(0, 0, -1), new THREE.Vector3(-1, 0, 0), MID_TOP_HZ, CORNER_TOP_HZ, CORNER_TOP_HX, yOffset, expandXZ));
    }
    return pts;
  };

  // 构建 5 层逐级微外挑的扁平流线白色屋顶边沿（实景 5 层叠级挑檐，四角锐利上翘）
  const eaveLayerMeshes: Array<{ mesh: THREE.Mesh; isLed: boolean }> = [];
  for (let layer = 0; layer < 5; layer++) {
    const expand = 1.2 + layer * 1.15;
    const yOff = -2.2 + layer * 2.55;
    const loopPts = buildPerimeterLoop(expand, yOff, 36, 44);
    const nPts = loopPts.length;
    const bandH = layer === 4 ? 1.8 : 1.45;
    const bandDepth = 3.2;

    // 用分段直边扁平带精确构筑，保持四角尖锐飞檐而不被样条圆滑化
    const positions: number[] = [];
    const indices: number[] = [];
    for (let i = 0; i < nPts; i++) {
      const p = loopPts[i];
      // 向内收 3.2m 作为底面宽度
      const inX = p.x - Math.sign(p.x) * bandDepth;
      const inZ = p.z - Math.sign(p.z) * bandDepth;
      // 0: outer bottom, 1: outer top, 2: inner top, 3: inner bottom
      positions.push(
        p.x, p.y - bandH * 0.5, p.z,
        p.x, p.y + bandH * 0.5, p.z,
        inX, p.y + bandH * 0.5, inZ,
        inX, p.y - bandH * 0.5, inZ,
      );
    }
    for (let i = 0; i < nPts; i++) {
      const next = (i + 1) % nPts;
      const a = i * 4;
      const b = next * 4;
      // 外立面
      indices.push(a, b, b + 1, a, b + 1, a + 1);
      // 顶面
      indices.push(a + 1, b + 1, b + 2, a + 1, b + 2, a + 2);
      // 底面
      indices.push(a + 3, b + 3, b, a + 3, b, a);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();

    const mesh = new THREE.Mesh(geo, whiteTrimMat);
    mesh.userData.skipLines = true;
    group.add(mesh);
    // 夜间第 1、3、5 层亮起实景经典冰蓝流线屋顶光带，第 2、4 层保持深暗层次
    eaveLayerMeshes.push({ mesh, isLed: layer === 0 || layer === 2 || layer === 4 });
  }

  // =========================================================================
  // 4. 环形曲面大屋顶（从外圈波浪檐口平滑斜向收敛至中央中庭天井）
  // =========================================================================
  const outerRoofLoop = buildPerimeterLoop(0.8, 0.2, 36, 44);
  const innerRoofLoop: THREE.Vector3[] = [];
  for (const p of outerRoofLoop) {
    const scaleX = Math.abs(p.x) > 1 ? ATRIUM_HX / (CORNER_TOP_HX + 0.8) : 1;
    const scaleZ = Math.abs(p.z) > 1 ? ATRIUM_HZ / (CORNER_TOP_HZ + 0.8) : 1;
    // 按比例映射至中央矩形中庭边沿（y = 66m）
    const ix = THREE.MathUtils.clamp(p.x * scaleX, -ATRIUM_HX, ATRIUM_HX);
    const iz = THREE.MathUtils.clamp(p.z * scaleZ, -ATRIUM_HZ, ATRIUM_HZ);
    innerRoofLoop.push(new THREE.Vector3(ix, 66.0, iz));
  }
  const roofPositions: number[] = [];
  const roofIndices: number[] = [];
  const nLoop = outerRoofLoop.length;
  for (let i = 0; i < nLoop; i++) {
    const po = outerRoofLoop[i];
    const pi = innerRoofLoop[i];
    roofPositions.push(po.x, po.y, po.z, pi.x, pi.y, pi.z);
  }
  for (let i = 0; i < nLoop; i++) {
    const next = (i + 1) % nLoop;
    const a = i * 2;
    const b = next * 2;
    roofIndices.push(a, b, b + 1, a, b + 1, a + 1);
  }
  const roofGeo = new THREE.BufferGeometry();
  roofGeo.setAttribute("position", new THREE.Float32BufferAttribute(roofPositions, 3));
  roofGeo.setIndex(roofIndices);
  roofGeo.computeVertexNormals();
  const roofMesh = new THREE.Mesh(roofGeo, roofMat);
  roofMesh.userData.skipLines = true;
  group.add(roofMesh);

  // =========================================================================
  // 5. 中央天堂岛海洋乐园玻璃筒拱苍穹 + 空间网架拱肋 + 造浪池与沙滩
  // =========================================================================
  const glassVaultMatDay = new THREE.MeshPhysicalMaterial({
    color: 0x5cc4f5,
    roughness: 0.16,
    metalness: 0.22,
    opacity: 0.78,
    transparent: true,
    side: THREE.DoubleSide,
  });
  const glassVaultMatNight = new THREE.MeshStandardMaterial({
    color: 0x102033,
    emissive: new THREE.Color(0x164e63),
    emissiveIntensity: 0.22,
    roughness: 0.24,
    metalness: 0.30,
    opacity: 0.74,
    transparent: true,
    side: THREE.DoubleSide,
  });

  const domeGeo = new THREE.CylinderGeometry(ATRIUM_HX, ATRIUM_HX, ATRIUM_HZ * 2, 36, 8, true, -Math.PI / 2, Math.PI);
  domeGeo.rotateX(-Math.PI / 2);
  domeGeo.scale(1.0, 0.46, 1.0);
  domeGeo.translate(0, 66.0, 0);
  const glassVault = new THREE.Mesh(domeGeo, glassVaultMatDay);
  glassVault.userData.skipLines = true;
  group.add(glassVault);

  const tympanumShape = new THREE.Shape();
  tympanumShape.moveTo(-ATRIUM_HX, 0);
  tympanumShape.absarc(0, 0, ATRIUM_HX, Math.PI, 0, false);
  tympanumShape.lineTo(-ATRIUM_HX, 0);
  const tympanumGeo = new THREE.ShapeGeometry(tympanumShape);
  tympanumGeo.scale(1.0, 0.46, 1.0);
  const vaultMeshes: THREE.Mesh[] = [glassVault];
  for (const side of [-1, 1]) {
    const tympanum = new THREE.Mesh(tympanumGeo, glassVaultMatDay);
    tympanum.position.set(0, 66.0, side * ATRIUM_HZ);
    tympanum.userData.skipLines = true;
    vaultMeshes.push(tympanum);
    group.add(tympanum);
  }

  for (let rz = -100; rz <= 100; rz += 25) {
    const ribGeo = new THREE.CylinderGeometry(ATRIUM_HX + 0.6, ATRIUM_HX + 0.6, 1.4, 36, 1, true, -Math.PI / 2, Math.PI);
    ribGeo.rotateX(-Math.PI / 2);
    ribGeo.scale(1.0, 0.465, 1.0);
    ribGeo.translate(0, 66.0, rz);
    const rib = new THREE.Mesh(ribGeo, whiteTrimMat);
    rib.userData.skipLines = true;
    group.add(rib);
  }

  // 室内造浪池与黄金沙滩
  const pool = new THREE.Mesh(
    new THREE.BoxGeometry(92, 1.5, 150),
    new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.14, metalness: 0.2 }),
  );
  pool.position.set(0, 0.8, -16);
  group.add(pool);

  const beach = new THREE.Mesh(
    new THREE.BoxGeometry(110, 1.2, 46),
    new THREE.MeshStandardMaterial({ color: 0xfde047, roughness: 0.92 }),
  );
  beach.position.set(0, 0.6, 76);
  group.add(beach);

  // =========================================================================
  // 6. 东侧天府大道主入口 —— 「母螃蟹腹部」宽圆拱形横百叶壳体
  //    宽 98 m × 高 52 m，自地面宽大圆润外鼓（向外凸出 ~20 m），向上优雅弧收融入倾斜东立面
  // =========================================================================
  const crabGroup = new THREE.Group();
  const crabRows = 18;
  const crabCols = 24;
  const crabMaxH = 52.0;
  const crabBaseHalfZ = 49.0; // 底部宽 98m
  const crabMaxOutX = 21.0;   // 向东（-X）外鼓 21m

  // 倾斜东立面在高度 y 处的基准 X 坐标（y=0..14 在 -BASE_HX，y=14..82 线性外扩至 -TOP_HX）
  const eastWallXAtY = (y: number): number => {
    if (y <= PODIUM_H) return -BASE_HX;
    const t = Math.min(1, (y - PODIUM_H) / (eaveWaveY(0) - PODIUM_H));
    return THREE.MathUtils.lerp(-BASE_HX, -MID_TOP_HX, t);
  };

  // 母螃蟹腹部半宽轮廓函数（底部宽圆、中段丰满微收、顶部圆拱收尖）
  const crabHalfWidthAtV = (v: number): number => {
    // v ∈ [0, 1]：0 为地面，1 为拱顶
    return crabBaseHalfZ * Math.pow(Math.max(0, 1 - Math.pow(v, 1.65)), 0.58);
  };

  const crabPositions: number[] = [];
  const crabIndices: number[] = [];
  for (let r = 0; r <= crabRows; r++) {
    const v = r / crabRows;
    const y = v * crabMaxH;
    const halfW = crabHalfWidthAtV(v);
    const wallX = eastWallXAtY(y);
    // 向东外鼓深度随高度圆润收敛至 0（顶部严密嵌入倾斜东幕墙）
    const bulgeDepth = crabMaxOutX * Math.pow(Math.cos(v * Math.PI * 0.5), 0.72);
    for (let c = 0; c <= crabCols; c++) {
      const s = c / crabCols; // 0 .. 1
      const theta = (s - 0.5) * Math.PI; // -π/2 .. +π/2
      const z = Math.sin(theta) * halfW;
      const x = wallX - Math.cos(theta) * bulgeDepth;
      crabPositions.push(x, y, z);
    }
  }
  const cStride = crabCols + 1;
  for (let r = 0; r < crabRows; r++) {
    for (let c = 0; c < crabCols; c++) {
      const a = r * cStride + c;
      const b = a + 1;
      const d = (r + 1) * cStride + c + 1;
      const e = (r + 1) * cStride + c;
      crabIndices.push(a, b, d, a, d, e);
    }
  }
  const crabShellGeo = new THREE.BufferGeometry();
  crabShellGeo.setAttribute("position", new THREE.Float32BufferAttribute(crabPositions, 3));
  crabShellGeo.setIndex(crabIndices);
  crabShellGeo.computeVertexNormals();

  const crabGlassMatDay = new THREE.MeshPhysicalMaterial({
    color: 0x8ec5e8,
    roughness: 0.18,
    metalness: 0.25,
    clearcoat: 0.9,
    side: THREE.DoubleSide,
  });
  const crabGlassMatNight = new THREE.MeshStandardMaterial({
    color: 0x172538,
    emissive: new THREE.Color(0xffdfa6),
    emissiveIntensity: 0.34,
    roughness: 0.28,
    metalness: 0.2,
    side: THREE.DoubleSide,
  });
  const crabShellMesh = new THREE.Mesh<THREE.BufferGeometry, THREE.Material>(crabShellGeo, crabGlassMatDay);
  crabShellMesh.userData.skipLines = true;
  crabGroup.add(crabShellMesh);

  // 母螃蟹腹部壳体表面标志性密排水平洁白百叶肋条（16 道水平弧肋，完美还原实景壳体横纹！）
  for (let r = 1; r <= 15; r++) {
    const v = r / 16;
    const y = v * crabMaxH;
    const halfW = crabHalfWidthAtV(v);
    const wallX = eastWallXAtY(y);
    const bulgeDepth = crabMaxOutX * Math.pow(Math.cos(v * Math.PI * 0.5), 0.72) + 0.65;
    if (halfW < 3.0) continue;
    const ribPts: THREE.Vector3[] = [];
    for (let k = 0; k <= 20; k++) {
      const theta = (k / 20 - 0.5) * Math.PI;
      ribPts.push(new THREE.Vector3(wallX - Math.cos(theta) * bulgeDepth, y, Math.sin(theta) * halfW));
    }
    const ribGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ribPts), 24, 0.62, 6, false);
    const ribMesh = new THREE.Mesh(ribGeo, whiteTrimMat);
    ribMesh.userData.skipLines = true;
    crabGroup.add(ribMesh);
  }

  // 主入口底层暖光迎宾门廊光带（地面拱门透出柔和暖白迎宾灯）
  const entryGlowMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    emissive: new THREE.Color(0xffe0a3),
    emissiveIntensity: 0.0,
    roughness: 0.25,
  });
  const entryPortal = new THREE.Mesh(new THREE.BoxGeometry(2.4, 8.5, 42), entryGlowMat);
  entryPortal.position.set(-BASE_HX - crabMaxOutX + 1.2, 4.25, 0);
  entryPortal.userData.skipLines = true;
  crabGroup.add(entryPortal);
  group.add(crabGroup);

  // 东侧天府大道迎宾前广场微地景
  const plazaMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.85 });
  const eastPlaza = new THREE.Mesh(new THREE.BoxGeometry(58, 0.7, 360), plazaMat);
  eastPlaza.position.set(-BASE_HX - 32, 0.35, 0);
  eastPlaza.userData.skipLines = true;
  group.add(eastPlaza);

  // =========================================================================
  // 7. 昼夜切换与东立面巨型 LED 媒体幕墙动态流动光效
  // =========================================================================
  let ledAnimTime = 0;

  group.userData.hasInspection = true;
  group.userData.setNightMode = (night: boolean) => {
    eastFacade.material = night ? eastWallMatNightLed : eastWallMatDay;
    for (const sf of sideFacades) {
      sf.material = night ? wallMatNightOffice : wallMatDay;
    }
    podiumMesh.material = night ? podiumMatNight : podiumMatDay;
    crabShellMesh.material = night ? crabGlassMatNight : crabGlassMatDay;
    for (const vm of vaultMeshes) {
      vm.material = night ? glassVaultMatNight : glassVaultMatDay;
    }
    for (const item of eaveLayerMeshes) {
      item.mesh.material = night
        ? item.isLed
          ? eaveLedNightMat
          : eaveDarkNightMat
        : whiteTrimMat;
    }
    roofMat.color.setHex(night ? 0x162030 : 0xd8e2ec);
    plazaMat.color.setHex(night ? 0x1a2230 : 0x64748b);
    whiteTrimMat.color.setHex(night ? 0x3b485c : 0xf8fafc);
    entryGlowMat.emissiveIntensity = night ? 1.85 : 0.0;
  };

  group.userData.updateAnimation = (dt: number, isNight: boolean) => {
    if (!isNight) return;
    ledAnimTime += dt;
    // 东立面 LED 巨幕缓慢呼吸微闪，模拟真实城市地标媒体立面质感
    const pulse = 0.92 + 0.14 * Math.sin(ledAnimTime * 1.1);
    eastWallMatNightLed.emissiveIntensity = 1.25 * pulse;
    eaveLedNightMat.emissiveIntensity = 1.05 + 0.20 * Math.sin(ledAnimTime * 0.8);
  };

  return group;
}
