import * as THREE from "three";
import { type SurfaceKit } from "../surfaces";
import { box, cyl, stone } from "./_shared";

/**
 * 迪拜未来博物馆外轮廓采样（Y-Z 平面）：
 * 严格贴合实景左尖右丰、微微向右上方昂起倾仰的非对称“未来之眼”轮廓
 * 总长约 112m（Z: -54 ~ +58），总高约 77m（Y: 8 ~ 77m，底部优雅嵌坐于绿丘顶部）
 */
function eyeOuterPoint(u: number): [number, number] {
  const cu = Math.cos(u);
  const su = Math.sin(u);
  // 实景“未来之眼”流线轮廓：左右两端均呈优雅收尖的杏仁椭圆弧（左端更纤细尖锐，右端略丰满但同样利落收尖）
  const asymY = 1.0 - 0.17 * cu;
  const sharpZ = Math.sign(cu) * Math.pow(Math.abs(cu), 0.86);
  const z = 57.5 * sharpZ;
  const y = 42.5 + 30.5 * su * asymY;
  return [z, y];
}

/**
 * 中央“未知未来”椭圆孔洞采样：
 * 与外环同心于 y = 42.5 m（不再下沉），保持匀称光滑的水平椭圆，并略向左偏以衬托左侧细尖鼻端与右侧厚实书法面
 */
function eyeHolePoint(u: number): [number, number] {
  const cu = Math.cos(u);
  const su = Math.sin(u);
  const z = 11.5 + 29.5 * cu;
  const y = 42.5 + 16.5 * su;
  return [z, y];
}

function createFutureTorusGeometry(
  radialSegments = 160,
  tubularSegments = 72,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const ringPts: THREE.Vector3[][] = [];
  const uArcDist: number[] = [0];
  let prevMid = new THREE.Vector3();

  for (let i = 0; i <= radialSegments; i++) {
    const u = (i / radialSegments) * Math.PI * 2;
    const cu = Math.cos(u);
    const [zOut, yOut] = eyeOuterPoint(u);
    const [zIn, yIn] = eyeHolePoint(u);

    const mz = (zOut + zIn) * 0.5;
    const my = (yOut + yIn) * 0.5;
    const hz = (zOut - zIn) * 0.5;
    const hy = (yOut - yIn) * 0.5;

    // 右侧腹壁更厚实（约 36m），左侧细拱略收薄（约 25m），呈现雕塑级流线过渡
    const halfD = 18.2 - 6.8 * cu;

    const mid = new THREE.Vector3(0, my, mz);
    if (i > 0) {
      uArcDist.push(uArcDist[i - 1] + mid.distanceTo(prevMid));
    }
    prevMid = mid;

    const slice: THREE.Vector3[] = [];
    for (let j = 0; j <= tubularSegments; j++) {
      const v = (j / tubularSegments) * Math.PI * 2;
      const cv = Math.cos(v);
      const sv = Math.sin(v);
      // 略带超椭圆饱满感（n≈1.85），既保持镜面圆润又让前后正立面展现舒展的巨幅书法展示面
      const sgnC = Math.sign(cv);
      const sgnS = Math.sign(sv);
      const radialFactor = sgnC * Math.pow(Math.abs(cv), 0.94);
      const depthFactor = sgnS * Math.pow(Math.abs(sv), 0.88);
      const py = my + radialFactor * hy;
      const pz = mz + radialFactor * hz;
      const px = depthFactor * halfD;
      slice.push(new THREE.Vector3(px, py, pz));
    }
    ringPts.push(slice);
  }

  const totalU = Math.max(uArcDist[uArcDist.length - 1], 1);
  const uTiles = 2.0; // 降低重复频次，让每段阿拉伯书法在实景尺度下真正大气磅礴（15~28m 级）
  const vTiles = 2.0;

  for (let i = 0; i <= radialSegments; i++) {
    const uCoord = (uArcDist[i] / totalU) * uTiles;
    const slice = ringPts[i];

    const vArc: number[] = [0];
    for (let j = 1; j <= tubularSegments; j++) {
      vArc.push(vArc[j - 1] + slice[j].distanceTo(slice[j - 1]));
    }
    const totalV = Math.max(vArc[vArc.length - 1], 1);

    for (let j = 0; j <= tubularSegments; j++) {
      const p = slice[j];
      positions.push(p.x, p.y, p.z);
      uvs.push(uCoord, (vArc[j] / totalV) * vTiles);
    }
  }

  for (let i = 0; i < radialSegments; i++) {
    for (let j = 0; j < tubularSegments; j++) {
      const a = i * (tubularSegments + 1) + j;
      const b = (i + 1) * (tubularSegments + 1) + j;
      const c = (i + 1) * (tubularSegments + 1) + (j + 1);
      const d = i * (tubularSegments + 1) + (j + 1);
      indices.push(a, d, b);
      indices.push(b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * 绘制仿芦苇笔（Qalam）粗细顿挫变化的巨幅阿拉伯三体行草（Thuluth）窗带：
 * 结合真实迪拜酋长名言阿拉伯语文本 + 巨幅交织弧笔、长竖笔（Alif/Lam）、月牙弯钩与菱形音符点
 */
function drawMonumentalArabicCalligraphy(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  mode: "day" | "night-diff" | "night-emissive" | "roughness" | "bump",
): void {
  const isRough = mode === "roughness";
  const isBump = mode === "bump";
  const isEmissive = mode === "night-emissive";

  const glassFill =
    mode === "day"
      ? "#151d28"
      : mode === "night-diff"
        ? "#182438"
        : isEmissive
          ? "#e6f6ff"
          : isRough
            ? "#121212" // 玻璃窗极其光滑
            : "#1c1c1c"; // 玻璃窗内凹

  const rimStroke =
    mode === "day"
      ? "#f8fafc"
      : mode === "night-diff"
        ? "#64748b"
        : isEmissive
          ? "#ffffff"
          : isRough
            ? "#444444"
            : "#ffffff";

  // 1. 先绘制真实阿拉伯语巨幅诗句（迪拜未来博物馆立面铭文，大字号交错叠压）
  const quotes = [
    "لن نعيش مئات السنين ولكن يمكن أن نبدع شيئاً يستمر لمئات السنين",
    "المستقبل سيكون لمن يستطيع تخيله وتصميمه وتنفيذه",
    "إن الابتكار ليس ترفاً فكرياً بل هو سر بقاء وتجدد الدول والشعوب",
    "المستقبل لا يُنتظر بل يُصنع اليوم بالخيال والإرادة",
  ];

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  ctx.lineCap = "round";

  const bands = 4;
  const bandH = h / bands;

  for (let b = 0; b < bands; b++) {
    const cy = (b + 0.5) * bandH;
    const text = quotes[b % quotes.length];
    const fontSize = b % 2 === 0 ? 116 : 104;
    ctx.font = `700 ${fontSize}px "Amiri", "Geeza Pro", "Traditional Arabic", "Noto Naskh Arabic", serif`;

    // 环绕无缝平铺（在 -w, 0, +w 均绘制以消除横向接缝）
    for (const shiftX of [-w, 0, w]) {
      const xPos = w * 0.5 + ((b * 370) % w) - w * 0.5 + shiftX;

      if (mode === "day") {
        // 银色金属倒角窗框高光
        ctx.strokeStyle = rimStroke;
        ctx.lineWidth = 6.5;
        ctx.strokeText(text, xPos, cy);
      } else if (isEmissive) {
        // 夜间仅从阿拉伯书法窗内透出温润香槟暖光，不外溢刺眼白边
        ctx.shadowColor = "rgba(255, 224, 150, 0.45)";
        ctx.shadowBlur = 6;
      }

      ctx.fillStyle = glassFill;
      ctx.fillText(text, xPos, cy);
    }
  }

  // 2. 叠加实景标志性的巨幅粗细顿挫矢量行草笔锋（保证任意系统字体缺失时仍有极强迪拜未来博物馆辨识度）
  const drawQalamStroke = (
    pts: Array<[number, number, number]>, // [x, y, width]
    shiftX: number,
  ) => {
    for (let i = 0; i < pts.length - 1; i++) {
      const [x0, y0, w0] = pts[i];
      const [x1, y1, w1] = pts[i + 1];
      const mx = (x0 + x1) * 0.5 + shiftX;
      const my = (y0 + y1) * 0.5;
      const lw = (w0 + w1) * 0.5;

      if (mode === "day") {
        ctx.strokeStyle = "rgba(248, 250, 252, 0.85)";
        ctx.lineWidth = lw + 5.5;
        ctx.beginPath();
        ctx.moveTo(x0 + shiftX, y0);
        ctx.quadraticCurveTo(mx, my - 10, x1 + shiftX, y1);
        ctx.stroke();
      } else if (isEmissive) {
        ctx.strokeStyle = "rgba(255, 226, 165, 0.72)";
        ctx.lineWidth = lw * 0.88;
        ctx.shadowColor = "rgba(255, 214, 130, 0.4)";
        ctx.shadowBlur = 5;
        ctx.beginPath();
        ctx.moveTo(x0 + shiftX, y0);
        ctx.quadraticCurveTo(mx, my - 10, x1 + shiftX, y1);
        ctx.stroke();
        ctx.shadowBlur = 0;
      }

      ctx.strokeStyle = isEmissive ? "#ffe8b6" : glassFill;
      ctx.lineWidth = isEmissive ? lw * 0.68 : lw;
      ctx.beginPath();
      ctx.moveTo(x0 + shiftX, y0);
      ctx.quadraticCurveTo(mx, my - 10, x1 + shiftX, y1);
      ctx.stroke();
    }
  };

  // 4 组横跨多行的巨幅三体行草（Sweeping crescent bowls + tall diagonal Alif/Lam strokes）
  const clusters = 6;
  const clusterW = w / clusters;
  for (let b = 0; b < bands; b++) {
    const baseY = (b + 0.5) * bandH;
    for (let c = 0; c < clusters; c++) {
      const ox = c * clusterW + (b % 2) * (clusterW * 0.45);
      const tilt = ((c * 3 + b * 2) % 3 - 1) * 24;

      for (const wrapX of [-w, 0, w]) {
        // 宽厚新月形底碗（Nun / Sin / Ya sweeping bowl）
        drawQalamStroke(
          [
            [ox + 18, baseY - 22 + tilt, 10],
            [ox + clusterW * 0.28, baseY + 52 + tilt, 28],
            [ox + clusterW * 0.65, baseY + 38 + tilt, 24],
            [ox + clusterW * 0.94, baseY - 34 + tilt, 9],
          ],
          wrapX,
        );

        // 凌厉斜立长竖笔（Alif / Lam slicing across bands）
        drawQalamStroke(
          [
            [ox + clusterW * 0.36, baseY - 96, 18],
            [ox + clusterW * 0.33, baseY - 12, 22],
            [ox + clusterW * 0.29, baseY + 62, 11],
          ],
          wrapX,
        );

        // 交织圆润字首环（Waw / Mim / Qaf loop）
        const lx = ox + clusterW * 0.68 + wrapX;
        const ly = baseY - 36 + tilt * 0.5;
        const r = 24 + ((c + b) % 3) * 6;
        if (mode === "day") {
          ctx.strokeStyle = "rgba(248, 250, 252, 0.85)";
          ctx.lineWidth = 20;
          ctx.beginPath();
          ctx.arc(lx, ly, r, 0.15 * Math.PI, 1.72 * Math.PI);
          ctx.stroke();
        }
        ctx.strokeStyle = isEmissive ? "#ffe8b6" : glassFill;
        ctx.lineWidth = isEmissive ? 11 : 14;
        ctx.beginPath();
        ctx.arc(lx, ly, r, 0.15 * Math.PI, 1.72 * Math.PI);
        ctx.stroke();

        // 经典菱形音符点（Nuqta diamonds，成对或三点成群）
        const dotCount = (c + b) % 3 === 0 ? 2 : 1;
        for (let d = 0; d < dotCount; d++) {
          const dx = ox + clusterW * 0.5 + d * 24 + wrapX;
          const dy = baseY + ((c + b) % 2 === 0 ? -68 : 74);
          const dr = 10.5;
          ctx.fillStyle = isEmissive ? "#ffe8b6" : glassFill;
          ctx.beginPath();
          ctx.moveTo(dx, dy - dr);
          ctx.lineTo(dx + dr * 1.15, dy);
          ctx.lineTo(dx, dy + dr);
          ctx.lineTo(dx - dr * 1.15, dy);
          ctx.closePath();
          ctx.fill();
        }
      }
    }
  }

  // 3. 日间玻璃窗内叠加微妙的楼层剪影横线，增加建筑真实纵深感
  if (mode === "day" && !isBump) {
    ctx.strokeStyle = "rgba(180, 198, 218, 0.14)";
    ctx.lineWidth = 2;
    for (let y = 32; y < h; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
  }
}

function drawStainlessPanelGrid(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  strokeStyle: string,
  lineWidth = 1.6,
): void {
  // 1,024 块菱形斜交（Diagrid）特种不锈钢复合板分格接缝
  ctx.strokeStyle = strokeStyle;
  ctx.lineWidth = lineWidth;
  const stepX = 64;
  const stepY = 96;
  for (let y = -stepY; y <= h + stepY; y += stepY) {
    for (let x = -stepX; x <= w + stepX; x += stepX) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + stepX * 0.5, y + stepY);
      ctx.lineTo(x + stepX, y);
      ctx.stroke();
    }
  }
}

function makeMuseumTexturePack(): {
  diffDay: THREE.CanvasTexture;
  diffNight: THREE.CanvasTexture;
  emissiveNight: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const w = 2048;
  const h = 1024;

  const build = (mode: "day" | "night-diff" | "night-emissive" | "roughness" | "bump") => {
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d")!;

    if (mode === "day") {
      // 模拟迪拜晴空下不锈钢镜面柔和天光过渡（顶部冷银天光 + 中腹亮铬高光 + 底部沙漠微暖反射）
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0.0, "#eef3f8");
      bg.addColorStop(0.25, "#d8e0ea");
      bg.addColorStop(0.5, "#f1f4f8");
      bg.addColorStop(0.75, "#cfd6de");
      bg.addColorStop(1.0, "#e6dfd5");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);
      drawStainlessPanelGrid(ctx, w, h, "rgba(71, 85, 105, 0.24)", 1.3);
      drawMonumentalArabicCalligraphy(ctx, w, h, "day");
    } else if (mode === "night-diff") {
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, "#101827");
      bg.addColorStop(0.5, "#1b263b");
      bg.addColorStop(1, "#0d1421");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);
      drawStainlessPanelGrid(ctx, w, h, "rgba(148, 163, 184, 0.16)", 1.2);
      drawMonumentalArabicCalligraphy(ctx, w, h, "night-diff");
    } else if (mode === "night-emissive") {
      ctx.fillStyle = "#000000";
      ctx.fillRect(0, 0, w, h);
      drawMonumentalArabicCalligraphy(ctx, w, h, "night-emissive");
    } else if (mode === "roughness") {
      // 不锈钢板材细腻拉丝（~0.24），书法玻璃窗更低粗糙度镜面（~0.08）
      ctx.fillStyle = "#424242";
      ctx.fillRect(0, 0, w, h);
      drawStainlessPanelGrid(ctx, w, h, "#787878", 1.8);
      drawMonumentalArabicCalligraphy(ctx, w, h, "roughness");
    } else {
      // 凹凸贴图：不锈钢板微凸，分格缝与书法窗带微凹
      ctx.fillStyle = "#d8d8d8";
      ctx.fillRect(0, 0, w, h);
      drawStainlessPanelGrid(ctx, w, h, "#969696", 2.0);
      drawMonumentalArabicCalligraphy(ctx, w, h, "bump");
    }

    const tex = new THREE.CanvasTexture(canvas);
    if (mode === "day" || mode === "night-diff" || mode === "night-emissive") {
      tex.colorSpace = THREE.SRGBColorSpace;
    }
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    return tex;
  };

  return {
    diffDay: build("day"),
    diffNight: build("night-diff"),
    emissiveNight: build("night-emissive"),
    roughnessMap: build("roughness"),
    bumpMap: build("bump"),
  };
}

/**
 * 覆土三层生态起伏绿丘（带细腻起伏草坪纹理与非对称坡度）
 */
function createSculptedGreenMoundGeometry(): THREE.BufferGeometry {
  const radialSegs = 72;
  const ringSegs = 26;
  const radiusZ = 88.0;
  const radiusX = 58.0;
  const peakH = 21.8;

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let r = 0; r <= ringSegs; r++) {
    const t = r / ringSegs;
    const baseY = Math.max(0, peakH * Math.pow(Math.cos(t * Math.PI * 0.5), 1.32));
    const rx = t * radiusX;
    const rz = t * radiusZ;

    for (let s = 0; s <= radialSegs; s++) {
      const a = (s / radialSegs) * Math.PI * 2;
      // 柔和的有机丘陵起伏，更贴近实景中略带波浪形的绿化台地
      const undulation = Math.sin(a * 3.0 + 0.6) * 1.15 * Math.sin(t * Math.PI);
      const y = Math.max(0, baseY + undulation);
      positions.push(Math.cos(a) * rx, y, Math.sin(a) * rz);
      uvs.push(s / radialSegs, t);
    }
  }

  for (let r = 0; r < ringSegs; r++) {
    for (let s = 0; s < radialSegs; s++) {
      const a = r * (radialSegs + 1) + s;
      const b = (r + 1) * (radialSegs + 1) + s;
      const c = (r + 1) * (radialSegs + 1) + (s + 1);
      const d = r * (radialSegs + 1) + (s + 1);
      indices.push(a, d, b);
      indices.push(b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * 嵌入绿丘坡面的标志性白色抛物线玻璃长廊拱口（带竖向玻璃幕墙竖梃）
 */
function createEmbeddedHillsideArch(
  width: number,
  height: number,
  rimDepth: number,
  frameMat: THREE.Material,
  glassMat: THREE.Material,
  mullionMat: THREE.Material,
): THREE.Group {
  const g = new THREE.Group();
  const outerR = width * 0.5;
  const shape = new THREE.Shape();
  shape.moveTo(-outerR, 0);
  shape.absarc(0, 0, outerR, Math.PI, 0, true);
  shape.lineTo(outerR - 0.9, 0);
  shape.absarc(0, 0, outerR - 0.9, 0, Math.PI, false);
  shape.closePath();

  const rimGeo = new THREE.ExtrudeGeometry(shape, { depth: rimDepth, bevelEnabled: false });
  rimGeo.translate(0, 0, -rimDepth * 0.5);
  rimGeo.scale(1.0, height / outerR, 1.0);
  const rim = new THREE.Mesh(rimGeo, frameMat);
  rim.rotation.y = Math.PI / 2;
  g.add(rim);

  const paneShape = new THREE.Shape();
  paneShape.moveTo(-(outerR - 0.8), 0);
  paneShape.absarc(0, 0, outerR - 0.8, Math.PI, 0, true);
  paneShape.closePath();
  const paneGeo = new THREE.ShapeGeometry(paneShape, 28);
  paneGeo.scale(1.0, height / outerR, 1.0);
  const pane = new THREE.Mesh(paneGeo, glassMat);
  pane.rotation.y = Math.PI / 2;
  pane.position.x = rimDepth * 0.18;
  pane.userData.isLobbyGlass = true;
  pane.userData.skipLines = true;
  g.add(pane);

  // 竖向幕墙铝梃，还原实景弧拱内的玻璃分隔感
  const mullionCount = Math.max(4, Math.floor(width / 3.4));
  for (let i = 1; i < mullionCount; i++) {
    const t = (i / mullionCount) * 2 - 1; // -1 .. 1
    const zLocal = t * (outerR - 1.2);
    const maxY = Math.sqrt(Math.max(0.01, 1 - t * t)) * (height - 0.8);
    const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.28, maxY, 0.2), mullionMat);
    mullion.position.set(rimDepth * 0.24, maxY * 0.5, zLocal);
    mullion.userData.skipLines = true;
    g.add(mullion);
  }
  return g;
}

/**
 * 真实多羽叶迪拜海枣棕榈树（替代旧版简陋圆锥）
 */
function addDubaiDatePalm(
  parent: THREE.Group,
  trunkMat: THREE.Material,
  frondMat: THREE.Material,
  x: number,
  y: number,
  z: number,
  height = 8.5,
): void {
  const palm = new THREE.Group();
  palm.position.set(x, y, z);

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.42, height, 8), trunkMat);
  trunk.position.y = height * 0.5;
  trunk.userData.skipLines = true;
  palm.add(trunk);

  const frondCount = 9;
  for (let i = 0; i < frondCount; i++) {
    const ang = (i / frondCount) * Math.PI * 2;
    const frond = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.14, 3.6), frondMat);
    frond.position.set(Math.sin(ang) * 1.45, height + 0.15, Math.cos(ang) * 1.45);
    frond.rotation.set(0.32, ang, 0);
    frond.userData.skipLines = true;
    palm.add(frond);
  }
  parent.add(palm);
}


/**
 * 程序化生成迪拜晴空-地平线-暖沙地景等距柱状反射贴图（Equirectangular EnvMap），
 * 让高金属度（metalness: 0.88）拉丝不锈钢环面在无全局 HDRI 时也能呈现真实镜面金属光泽与天际反射带
 */
function makeDubaiStainlessEnvMap(): THREE.CanvasTexture {
  const w = 512;
  const h = 256;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;

  // 上半球：迪拜晴空淡蓝至地平线高亮银白反射带；下半球：暖灰沙色与绿丘漫反射
  const grad = g.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0.0, "#7ea6d0");
  grad.addColorStop(0.28, "#b9d4ec");
  grad.addColorStop(0.45, "#eef5fc");
  grad.addColorStop(0.50, "#ffffff"); // 锐利地平线高光反射带
  grad.addColorStop(0.54, "#d8d2c6");
  grad.addColorStop(0.70, "#8f8a7d");
  grad.addColorStop(0.86, "#5b694f"); // 绿丘柔和反光
  grad.addColorStop(1.0, "#3b4238");
  g.fillStyle = grad;
  g.fillRect(0, 0, w, h);

  // 叠加迪拜烈日高光斑与两侧都市玻璃大厦柔和反射柱，强化曲面金属流动光泽
  const sun = g.createRadialGradient(w * 0.28, h * 0.26, 4, w * 0.28, h * 0.26, 72);
  sun.addColorStop(0, "rgba(255, 253, 245, 1.0)");
  sun.addColorStop(0.35, "rgba(255, 248, 232, 0.65)");
  sun.addColorStop(1, "rgba(255, 248, 232, 0.0)");
  g.fillStyle = sun;
  g.fillRect(0, 0, w, h);

  for (const [bx, bw, alpha] of [
    [0.12, 0.04, 0.22],
    [0.58, 0.05, 0.26],
    [0.74, 0.03, 0.20],
    [0.86, 0.06, 0.24],
  ]) {
    g.fillStyle = `rgba(255, 255, 255, ${alpha})`;
    g.fillRect(w * bx, h * 0.34, w * bw, h * 0.22);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.needsUpdate = true;
  return tex;
}

export function createMuseumOfTheFuture(kit: SurfaceKit): THREE.Group {
  const root = new THREE.Group();
  root.name = "futuremuseum";

  const grassMat = stone(0x4a7c32, 0.92, 0.0);
  const darkFoliageMat = stone(0x365e24, 0.9, 0.0);
  const plazaStone = stone(0xdcd6cb, 0.84, 0.04);
  const concreteTrim = stone(0xf1f5f9, 0.46, 0.12);
  const darkStoneWall = stone(0x6e655a, 0.86, 0.06);
  const mullionMat = stone(0x334155, 0.4, 0.65);

  const texPack = makeMuseumTexturePack();

  // 主体拉丝不锈钢 + 巨幅凹凸阿拉伯书法窗材质（清漆高光呈现真实金属反光，夜间自然柔和）
  const dubaiEnvMap = makeDubaiStainlessEnvMap();

  const eggMatDay = new THREE.MeshPhysicalMaterial({
    map: texPack.diffDay,
    roughnessMap: texPack.roughnessMap,
    bumpMap: texPack.bumpMap,
    bumpScale: 0.28,
    envMap: dubaiEnvMap,
    envMapIntensity: 1.55,
    color: 0xf8fafc,
    roughness: 0.26,
    metalness: 0.88,
    clearcoat: 0.55,
    clearcoatRoughness: 0.12,
  });
  const eggMatNight = new THREE.MeshPhysicalMaterial({
    map: texPack.diffNight,
    roughnessMap: texPack.roughnessMap,
    bumpMap: texPack.bumpMap,
    bumpScale: 0.28,
    color: 0x64748b,
    roughness: 0.24,
    envMap: dubaiEnvMap,
    envMapIntensity: 0.28,
    metalness: 0.72,
    clearcoat: 0.5,
    clearcoatRoughness: 0.14,
    emissiveMap: texPack.emissiveNight,
    emissive: new THREE.Color(0xffdfa0),
    emissiveIntensity: 1.05,
  });

  const lobbyGlassDay = new THREE.MeshStandardMaterial({
    color: 0x355372,
    roughness: 0.18,
    metalness: 0.28,
    side: THREE.DoubleSide,
  });
  const lobbyGlassNight = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xfbbf24,
    emissiveIntensity: 1.15,
    roughness: 0.18,
    side: THREE.DoubleSide,
  });

  // 1. 左侧干挂石材挡土翼台与格栅柱廊（对应实景左下侧建筑群基座）
  const terraceWall = box(root, darkStoneWall, 24, 11.5, 22, 42, 0, 76);
  terraceWall.userData.skipLines = true;
  for (let lz = 46; lz <= 66; lz += 3.2) {
    const fin = box(root, concreteTrim, 2.2, 7.6, 0.55, 44, 0, lz);
    fin.userData.skipLines = true;
  }

  // 2. 连续曲面覆土三层生态绿丘
  const moundGeo = createSculptedGreenMoundGeometry();
  const mound = new THREE.Mesh(moundGeo, grassMat);
  mound.userData.skipLines = true;
  mound.userData.keepUv = true;
  mound.position.set(0, 0, 3.0);
  root.add(mound);

  // 绿丘坡面标志性白色混凝土斜坡步道压顶带与双层玻璃拱口
  for (const side of [1, -1]) {
    // 左侧较高主入口抛物线玻璃大拱
    const mainArch = createEmbeddedHillsideArch(24.0, 9.2, 4.2, concreteTrim, lobbyGlassDay, mullionMat);
    mainArch.position.set(side * 37.5, 0, 18.0);
    mainArch.rotation.z = side * 0.16;
    if (side < 0) mainArch.rotation.y = Math.PI;
    root.add(mainArch);

    // 右侧上坡宽扁椭圆观景玻璃廊拱（实景右侧中坡经典弧形白边玻璃廊）
    const upperArch = createEmbeddedHillsideArch(28.0, 6.4, 3.8, concreteTrim, lobbyGlassDay, mullionMat);
    upperArch.position.set(side * 35.5, 5.2, -22.0);
    upperArch.rotation.z = side * 0.18;
    if (side < 0) upperArch.rotation.y = Math.PI;
    root.add(upperArch);

    // 右下坡底嵌入式地下通道口（实景右下角简洁方形通道口）
    const underpassFrame = box(root, concreteTrim, 3.2, 4.6, 13.5, side * 49.0, 0, -28.0);
    underpassFrame.userData.skipLines = true;
    const underpassVoid = box(root, lobbyGlassDay, 3.5, 3.8, 11.8, side * 49.1, 0, -28.0);
    underpassVoid.userData.isLobbyGlass = true;
    underpassVoid.userData.skipLines = true;

    // 沿坡面优雅斜升的白色混凝土景观步道护栏带
    const rampRibbon = box(root, concreteTrim, 1.2, 0.9, 54.0, side * 43.0, 4.2, -4.0);
    rampRibbon.rotation.x = -0.14;
    rampRibbon.userData.skipLines = true;
  }

  // 3. 主体高精度非对称“未来之眼”不锈钢环形体（左窄右丰，巨幅凹凸阿拉伯书法窗带）
  const eggGeo = createFutureTorusGeometry(160, 72);
  const eggMesh = new THREE.Mesh(eggGeo, eggMatDay);
  eggMesh.userData.keepUv = true;
  eggMesh.castShadow = true;
  eggMesh.receiveShadow = true;
  root.add(eggMesh);

  // 4. 真实海枣棕榈列阵与丘顶本地阿联酋耐旱乔灌木（Ghaf / 刺槐）
  const trunkMat = stone(0x7c5c3e, 0.9, 0.02);
  const palmCoords: Array<[number, number, number]> = [
    [51, 0, 44], [50, 0, 32], [49, 0, 22], [51, 0, 4], [53, 0, -6], [54, 0, -38],
    [-48, 0, 40], [-49, 0, 18], [-49, 0, -28],
  ];
  for (const [px, py, pz] of palmCoords) {
    addDubaiDatePalm(root, trunkMat, darkFoliageMat, px, py, pz, 8.2 + ((Math.abs(px + pz) % 3) * 0.8));
  }

  // 绿丘右侧脊线上的耐旱乔木球冠（贴合实景右侧丘顶树冠）
  const crestTrees: Array<[number, number, number, number]> = [
    [26, 13.8, -42, 3.2],
    [22, 14.5, -50, 3.6],
    [16, 14.2, -58, 3.0],
    [-24, 13.8, -44, 3.1],
  ];
  for (const [tx, ty, tz, tr] of crestTrees) {
    const canopy = new THREE.Mesh(new THREE.DodecahedronGeometry(tr, 1), darkFoliageMat);
    canopy.position.set(tx, ty + tr * 0.55, tz);
    canopy.scale.set(1.15, 0.78, 1.15);
    canopy.userData.skipLines = true;
    root.add(canopy);
  }

  // 5. 谢赫扎耶德路外侧迪拜地铁高架桥与全封闭未来感行人天桥连廊
  const bridge = box(root, plazaStone, 11.5, 2.6, 192.0, 94.0, 8.5, 0);
  bridge.userData.skipLines = true;
  for (let bz = -72; bz <= 72; bz += 24.0) {
    cyl(root, concreteTrim, 0.78, 0.95, 8.5, 94.0, 0, bz, 12);
  }
  const bridgeDeckTrim = box(root, concreteTrim, 12.2, 0.65, 192.0, 94.0, 11.1, 0);
  bridgeDeckTrim.userData.skipLines = true;

  // 地铁站接入未来博物馆的流线型玻璃金属空中连廊
  const pedTube = box(root, concreteTrim, 32.0, 3.9, 5.4, 70.0, 9.2, 70.0);
  pedTube.userData.skipLines = true;
  const pedGlass = box(root, lobbyGlassDay, 28.0, 2.2, 5.65, 70.0, 10.0, 70.0);
  pedGlass.userData.isLobbyGlass = true;
  pedGlass.userData.skipLines = true;

  // 6. 昼夜灯光联动（夜间柔和暖金洗墙仰射金属外壳 + 淡月光勾勒曲面轮廓）
  const voidLight = new THREE.PointLight(0xdbe8ff, 0, 130, 1.65);
  voidLight.position.set(-18, 52.0, 18.0);
  root.add(voidLight);

  // 绿丘步道极克制暖黄低位地灯，避免绿丘夜间过亮
  const pathLampMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    emissive: new THREE.Color(0xfbbf24),
    emissiveIntensity: 0.0,
    roughness: 0.3,
  });
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 1.4 - 0.5;
    const bx = Math.cos(a) * 58;
    const bz = Math.sin(a) * 44 + 3.0;
    const bollard = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 1.1, 8), pathLampMat);
    bollard.position.set(bx, 1.2, bz);
    bollard.userData.skipLines = true;
    root.add(bollard);
  }

  const hillSpot = new THREE.PointLight(0xffd28a, 0, 75, 1.8);
  hillSpot.position.set(42.0, 12.0, 12.0);
  root.add(hillSpot);

  void kit;
  root.userData.hasInspection = true;
  root.userData.setNightMode = (night: boolean) => {
    eggMesh.material = night ? eggMatNight : eggMatDay;
    grassMat.color.setHex(night ? 0x112115 : 0x4a7c32);
    pathLampMat.emissiveIntensity = night ? 1.4 : 0.0;
    root.traverse((c) => {
      const m = c as THREE.Mesh;
      if (m.userData?.isLobbyGlass) {
        m.material = night ? lobbyGlassNight : lobbyGlassDay;
      }
    });
    voidLight.intensity = night ? 260 : 0.0;
    hillSpot.intensity = night ? 75 : 0.0;
  };

  return root;
}
