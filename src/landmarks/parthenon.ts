import * as THREE from "three";
import { mapped, type SurfaceKit } from "../surfaces";
import { box, cyl, stone } from "./_shared";

/**
 * 1024×1024 彭特利库斯蜜糖金大理石（Pentelic Marble）同步漫反射 + 凹凸贴图：
 * - 古希腊精准干砌大理石砌块层理与标志性蜜糖暖金氧化铁色晕
 * - 地中海两千年风化斑驳、微裂纹与局部灰褐水渍
 */
function makePentelicMarbleMaps(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const w = 1024;
  const h = 1024;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;

  const b = document.createElement("canvas");
  b.width = w;
  b.height = h;
  const btx = b.getContext("2d")!;

  ctx.fillStyle = "#dfd0b3";
  ctx.fillRect(0, 0, w, h);
  btx.fillStyle = "#848484";
  btx.fillRect(0, 0, w, h);

  // 1. 柔和精密大块干砌大理石（低色差，避免生硬棋盘格感）
  const rows = 8;
  const rowH = h / rows;
  for (let r = 0; r < rows; r++) {
    const y = r * rowH;
    const cols = 4 + (r % 2);
    const colW = w / cols;
    const off = (r % 2) * (colW * 0.42);
    for (let col = -1; col <= cols; col++) {
      const seed = (r * 19 + col * 31 + 70) % 19;
      const delta = (seed - 9) * 0.5;
      const base = 221 + delta;
      ctx.fillStyle = `rgb(${Math.round(base)}, ${Math.round(base - 15)}, ${Math.round(base - 38)})`;
      ctx.fillRect(col * colW + off, y, colW - 1.5, rowH - 1.5);

      const bv = 132 + delta * 1.4;
      btx.fillStyle = `rgb(${Math.round(bv)},${Math.round(bv)},${Math.round(bv)})`;
      btx.fillRect(col * colW + off, y, colW - 1.5, rowH - 1.5);
    }
    ctx.fillStyle = "rgba(116, 98, 74, 0.13)";
    ctx.fillRect(0, y, w, 1.8);
    btx.fillStyle = "#646464";
    btx.fillRect(0, y, w, 2);
  }

  // 2. 柔和的彭特利库斯蜜金氧化云斑与自然风化渐变
  let seed = 2107;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 180; i++) {
    const px = rand() * w;
    const py = rand() * h;
    const rad = 36 + rand() * 110;
    const warm = rand() > 0.42;
    const grad = ctx.createRadialGradient(px, py, 0, px, py, rad);
    grad.addColorStop(0, warm ? "rgba(196, 152, 92, 0.08)" : "rgba(112, 100, 82, 0.08)");
    grad.addColorStop(1, "rgba(223, 208, 179, 0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(px, py, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  const map = new THREE.CanvasTexture(c);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;

  const bumpMap = new THREE.CanvasTexture(b);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;

  return { map, bumpMap };
}

/**
 * 512×512 帕特农多立克石柱专用柱鼓大理石贴图：
 * 真实石柱由 10~11 块整圆彭特利库斯大理石柱鼓叠砌而成，无竖向砖缝，仅保留柔和蜜金云斑与极浅水平柱鼓接缝
 */
function makePentelicColumnMaps(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const w = 512;
  const h = 512;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;

  const b = document.createElement("canvas");
  b.width = w;
  b.height = h;
  const btx = b.getContext("2d")!;

  ctx.fillStyle = "#e2d3b8";
  ctx.fillRect(0, 0, w, h);
  btx.fillStyle = "#828282";
  btx.fillRect(0, 0, w, h);

  // 柔和有机氧化云斑（绝无规则方块色差）
  let seed = 8841;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 160; i++) {
    const px = rand() * w;
    const py = rand() * h;
    const rad = 24 + rand() * 78;
    const warm = rand() > 0.45;
    const grad = ctx.createRadialGradient(px, py, 0, px, py, rad);
    grad.addColorStop(0, warm ? "rgba(198, 158, 102, 0.08)" : "rgba(118, 106, 88, 0.07)");
    grad.addColorStop(1, "rgba(226, 211, 184, 0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(px, py, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  // 10 道极细、极柔和的水平柱鼓叠砌微缝
  const drums = 10;
  for (let d = 1; d < drums; d++) {
    const y = (d / drums) * h;
    ctx.fillStyle = "rgba(122, 104, 78, 0.13)";
    ctx.fillRect(0, y, w, 1.5);
    btx.fillStyle = "#6c6c6c";
    btx.fillRect(0, y, w, 1.5);
  }

  const map = new THREE.CanvasTexture(c);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;

  const bumpMap = new THREE.CanvasTexture(b);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;

  return { map, bumpMap };
}

/**
 * 512×256 多立克三槽板与排档间饰浮雕贴图（Triglyphs & Metopes）：
 * 同步漫反射 + 高对比凹凸深度图，清晰呈现三道竖向刻槽与排档间神话浮雕
 */
function makeDoricFriezeMaps(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const w = 512;
  const h = 256;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;

  const b = document.createElement("canvas");
  b.width = w;
  b.height = h;
  const btx = b.getContext("2d")!;

  ctx.fillStyle = "#cbb694";
  ctx.fillRect(0, 0, w, h);
  btx.fillStyle = "#787878";
  btx.fillRect(0, 0, w, h);

  // 顶部与底部装饰带（Taenia / Regula）
  ctx.fillStyle = "#dfd0b4";
  ctx.fillRect(0, 0, w, 24);
  ctx.fillRect(0, h - 22, w, 22);
  btx.fillStyle = "#dcdcdc";
  btx.fillRect(0, 0, w, 24);
  btx.fillRect(0, h - 22, w, 22);

  // 2 组完整的「三槽板 Triglyph + 排档间饰 Metope」循环
  const unitW = w / 2;
  for (let u = 0; u < 2; u++) {
    const ux = u * unitW;
    // A. 三槽板（Triglyph：左半 96px，三条深凿竖槽）
    const tw = 92;
    ctx.fillStyle = "#d9c7a8";
    ctx.fillRect(ux + 4, 24, tw, h - 46);
    btx.fillStyle = "#cccccc";
    btx.fillRect(ux + 4, 24, tw, h - 46);
    for (let g = 0; g < 3; g++) {
      const gx = ux + 16 + g * 26;
      ctx.fillStyle = "rgba(74, 60, 44, 0.72)";
      ctx.fillRect(gx, 32, 12, h - 62);
      btx.fillStyle = "#222222";
      btx.fillRect(gx, 32, 12, h - 62);
    }

    // B. 排档间饰（Metope：凹入方框内雕神话人物/半人马浮雕剪影）
    const mx = ux + tw + 12;
    const mw = unitW - tw - 20;
    ctx.fillStyle = "#b8a382";
    ctx.fillRect(mx, 28, mw, h - 54);
    btx.fillStyle = "#565656";
    btx.fillRect(mx, 28, mw, h - 54);

    // 浮雕动态人物/马匹剪影
    ctx.fillStyle = "#ded0b4";
    btx.fillStyle = "#dedede";
    const cx = mx + mw * 0.5;
    const cy = h * 0.52;
    for (const [dx, dy, rx, ry, rot] of [
      [-24, -18, 12, 12, 0],
      [-18, 14, 16, 36, 0.25],
      [20, -12, 14, 14, 0],
      [18, 18, 22, 30, -0.22],
      [0, 6, 34, 14, -0.35],
    ] as const) {
      ctx.beginPath();
      ctx.ellipse(cx + dx, cy + dy, rx, ry, rot, 0, Math.PI * 2);
      ctx.fill();
      btx.beginPath();
      btx.ellipse(cx + dx, cy + dy, rx, ry, rot, 0, Math.PI * 2);
      btx.fill();
    }
  }

  const map = new THREE.CanvasTexture(c);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.ClampToEdgeWrapping;
  map.colorSpace = THREE.SRGBColorSpace;

  const bumpMap = new THREE.CanvasTexture(b);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.ClampToEdgeWrapping;

  return { map, bumpMap };
}

/**
 * 构建真实 20 凹槽多立克收分柱身（含古典卷杀 Entasis 微弧鼓肚与真实凹槽棱线光影）：
 * 底面位于 y = 0，顶面位于 y = height
 */
function createFlutedDoricColumnGeometry(
  rTop: number,
  rBot: number,
  height: number,
  flutes = 20,
  heightSegs = 6,
): THREE.BufferGeometry {
  const radialSegs = flutes * 2; // 每道凹槽由「尖棱 + 凹谷」构成，形成真实 20 槽锯齿高光
  const geo = new THREE.CylinderGeometry(rTop, rBot, height, radialSegs, heightSegs, false);
  geo.translate(0, height / 2, 0);
  const pos = geo.getAttribute("position");
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const r = Math.hypot(x, z);
    if (r < 0.05) continue; // 跳过上下端盖中心点
    const t = THREE.MathUtils.clamp(y / Math.max(0.01, height), 0, 1);
    // 古希腊多立克经典微弧收分（Entasis：中段微鼓 +2.4%）
    const entasis = 1.0 + Math.sin(t * Math.PI) * 0.024;
    const ang = Math.atan2(z, x);
    // 20 道锋利凹槽（凹谷向内凹入 4.8%）
    const fluteWave = Math.abs(Math.sin(ang * (flutes * 0.5)));
    const fluteScale = 1.0 - 0.048 * (1.0 - fluteWave);
    const s = entasis * fluteScale;
    pos.setX(i, x * s);
    pos.setZ(i, z * s);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/**
 * 多立克柱头光滑弧面钟形圆盘（Echinus）+ 颈环（Annulets）
 */
function createDoricEchinusGeometry(rNeck: number, rTop: number, height: number): THREE.LatheGeometry {
  const pts = [
    new THREE.Vector2(rNeck * 0.96, 0),
    new THREE.Vector2(rNeck * 1.04, height * 0.14),
    new THREE.Vector2(rNeck * 1.0, height * 0.24),
    new THREE.Vector2(rNeck * 1.12, height * 0.48),
    new THREE.Vector2(rTop * 0.94, height * 0.78),
    new THREE.Vector2(rTop, height * 0.95),
    new THREE.Vector2(rTop * 0.98, height),
  ];
  const geo = new THREE.LatheGeometry(pts, 24);
  geo.computeVertexNormals();
  return geo;
}

/**
 * 雅典帕特农神庙 (Parthenon · Acropolis of Athens) — 实景破损现状高精度重构：
 * - 1024×1024 彭特利库斯蜜糖金大理石 + 512×256 三槽板/排档间饰浮雕双同步凹凸贴图
 * - 真实 20 凹槽 + 古典微弧收分（Entasis）多立克柱身 + 车削弧面 Echinus 柱头与冠板
 * - 严格还原 1687 年爆炸后的露天遗迹现状：西山花残存浮雕雕像、东山花双残角、南柱廊大缺口与倒塌 20 槽柱鼓
 * - 内殿（Cella）高低错落风化残垣与雅典娜空石基座，零 Z-fighting
 */
export function createParthenon(kit: SurfaceKit): THREE.Group {
  const root = new THREE.Group();
  root.name = "Parthenon";

  const { map: marbleMap, bumpMap: marbleBump } = makePentelicMarbleMaps();
  const { map: colMap, bumpMap: colBump } = makePentelicColumnMaps();
  const { map: friezeMap, bumpMap: friezeBump } = makeDoricFriezeMaps();

  const marbleMain = new THREE.MeshStandardMaterial({
    map: marbleMap,
    bumpMap: marbleBump,
    bumpScale: 0.5,
    color: 0xefe2ca,
    roughness: 0.78,
    metalness: 0.02,
  });
  marbleMain.userData.metersPerTile = 12.0;

  const marbleCol = new THREE.MeshStandardMaterial({
    map: colMap,
    bumpMap: colBump,
    bumpScale: 0.35,
    color: 0xede0c8,
    roughness: 0.78,
    metalness: 0.02,
  });
  marbleCol.userData.metersPerTile = 10.5;

  const marbleColWeathered = new THREE.MeshStandardMaterial({
    map: colMap,
    bumpMap: colBump,
    bumpScale: 0.4,
    color: 0xd5c2a4,
    roughness: 0.84,
    metalness: 0.02,
  });
  marbleColWeathered.userData.metersPerTile = 10.5;

  const marbleWarm = new THREE.MeshStandardMaterial({
    map: marbleMap,
    bumpMap: marbleBump,
    bumpScale: 0.55,
    color: 0xe4d2b4,
    roughness: 0.8,
    metalness: 0.02,
  });
  marbleWarm.userData.metersPerTile = 11.5;

  const marbleWeathered = new THREE.MeshStandardMaterial({
    map: marbleMap,
    bumpMap: marbleBump,
    bumpScale: 0.58,
    color: 0xd2be9e,
    roughness: 0.85,
    metalness: 0.02,
  });
  marbleWeathered.userData.metersPerTile = 11.0;

  const friezeMat = new THREE.MeshStandardMaterial({
    map: friezeMap,
    bumpMap: friezeBump,
    bumpScale: 1.5,
    color: 0xe5d3b5,
    roughness: 0.82,
    metalness: 0.02,
  });
  friezeMat.userData.metersPerTile = 4.2;

  const marbleDark = mapped(kit.colosseum, { color: 0x8d7b63, roughness: 0.92, metersPerTile: 5 });
  const triglyphMat = stone(0xc6b190, 0.84, 0.03);

  // =========================================================================
  // 1. 三阶彭特利库斯大理石柱基台座（Crepidoma，y = 0 ~ 1.65 m，69.5 m × 31.0 m）
  // =========================================================================
  const len = 69.5;
  const wid = 31.0;
  box(root, marbleWeathered, len + 3.0, 0.55, wid + 3.0, 0, 0.0, 0);
  box(root, marbleWarm, len + 1.5, 0.55, wid + 1.5, 0, 0.55, 0);
  box(root, marbleMain, len, 0.55, wid, 0, 1.1, 0);
  const stylobateY = 1.65;

  // =========================================================================
  // 2. 8 × 17 外围真实 20 凹槽多立克柱廊（共享几何体复用，高性能）
  // =========================================================================
  const colH = 10.4;
  const xSpan = 65.4;
  const zSpan = 27.6;
  const colsX = 17;
  const colsZ = 8;
  const colX = (i: number) => -xSpan / 2 + (i / (colsX - 1)) * xSpan;
  const colZ = (j: number) => -zSpan / 2 + (j / (colsZ - 1)) * zSpan;

  const fullColGeo = createFlutedDoricColumnGeometry(0.73, 0.94, colH, 20, 6);
  const cornerColGeo = createFlutedDoricColumnGeometry(0.76, 0.98, colH, 20, 6);
  const fullEchinusGeo = createDoricEchinusGeometry(0.73, 0.98, 0.46);
  const cornerEchinusGeo = createDoricEchinusGeometry(0.76, 1.03, 0.46);

  const addDoricColumn = (x: number, z: number, intactRatio: number, isCorner = false) => {
    const rBot = isCorner ? 0.98 : 0.94;
    const rTopFull = isCorner ? 0.76 : 0.73;

    if (intactRatio <= 0.05) {
      cyl(root, marbleWeathered, rBot * 0.98, rBot * 1.02, 0.25, x, stylobateY, z, 16);
      return;
    }

    if (intactRatio >= 0.99) {
      const colMesh = new THREE.Mesh(isCorner ? cornerColGeo : fullColGeo, marbleCol);
      colMesh.position.set(x, stylobateY, z);
      colMesh.userData.skipLines = true;
      root.add(colMesh);

      const ech = new THREE.Mesh(isCorner ? cornerEchinusGeo : fullEchinusGeo, marbleCol);
      ech.position.set(x, stylobateY + colH - 0.06, z);
      ech.userData.skipLines = true;
      root.add(ech);

      box(root, marbleMain, rBot * 2.16, 0.36, rBot * 2.16, x, stylobateY + colH + 0.36, z);
    } else {
      const actualH = colH * intactRatio;
      const rTop = rBot + (rTopFull - rBot) * intactRatio;
      const brokenGeo = createFlutedDoricColumnGeometry(rTop, rBot, actualH, 20, 4);
      const colMesh = new THREE.Mesh(brokenGeo, marbleColWeathered);
      colMesh.position.set(x, stylobateY, z);
      colMesh.userData.skipLines = true;
      root.add(colMesh);

      // 折断残柱顶部斜切风化柱鼓
      const fracDrum = new THREE.Mesh(
        createFlutedDoricColumnGeometry(rTop * 0.9, rTop * 1.01, 0.52, 20, 1),
        marbleColWeathered,
      );
      fracDrum.position.set(x, stylobateY + actualH - 0.08, z);
      fracDrum.rotation.set(0.14, (x + z) * 0.5, -0.1);
      fracDrum.userData.skipLines = true;
      root.add(fracDrum);
    }
  };

  // 南侧（j = 7）1687 年爆炸破损缺口；北侧（j = 0）大体修复完好仅中东段局部缺损
  const southRatios: Record<number, number> = { 6: 0.62, 7: 0.18, 8: 0.04, 9: 0.14, 10: 0.46, 11: 0.72 };
  const northRatios: Record<number, number> = { 10: 0.58, 11: 0.38 };

  for (let i = 0; i < colsX; i++) {
    for (let j = 0; j < colsZ; j++) {
      if (i > 0 && i < colsX - 1 && j > 0 && j < colsZ - 1) continue;
      const isCorner = (i === 0 || i === colsX - 1) && (j === 0 || j === colsZ - 1);
      let ratio = 1.0;
      if (j === colsZ - 1 && i in southRatios) ratio = southRatios[i];
      if (j === 0 && i in northRatios) ratio = northRatios[i];
      addDoricColumn(colX(i), colZ(j), ratio, isCorner);
    }
  }

  // =========================================================================
  // 3. 残断多立克檐部（过梁 Architrave + 雕刻三槽排档檐壁 Frieze + 挑檐 Cornice）
  // =========================================================================
  const entabY = stylobateY + colH + 0.72; // 12.77 m

  const addEntablatureSegmentX = (xStart: number, xEnd: number, z: number, withCornice = true) => {
    const segLen = xEnd - xStart;
    const cx = (xStart + xEnd) / 2;
    box(root, marbleMain, segLen, 1.32, 1.85, cx, entabY, z);
    box(root, friezeMat, segLen - 0.16, 1.32, 1.74, cx, entabY + 1.32, z);
    // 立体凸出三槽雕饰块（Triglyphs）
    for (let tx = xStart + 0.95; tx < xEnd - 0.8; tx += 2.08) {
      box(root, triglyphMat, 0.52, 1.24, 1.86, tx, entabY + 1.36, z);
    }
    if (withCornice) {
      box(root, marbleMain, segLen + 0.35, 0.58, 2.38, cx, entabY + 2.64, z);
    }
  };

  const addEntablatureSegmentZ = (zStart: number, zEnd: number, x: number, withCornice = true) => {
    const segLen = zEnd - zStart;
    const cz = (zStart + zEnd) / 2;
    // 东西向微降 0.03 m 彻底避免与南北檐部转角共面 Z-fighting
    box(root, marbleMain, 1.85, 1.29, segLen, x, entabY, cz);
    box(root, friezeMat, 1.74, 1.29, segLen - 0.16, x, entabY + 1.32, cz);
    for (let tz = zStart + 0.95; tz < zEnd - 0.8; tz += 2.0) {
      box(root, triglyphMat, 1.86, 1.22, 0.52, x, entabY + 1.36, tz);
    }
    if (withCornice) {
      box(root, marbleMain, 2.38, 0.55, segLen + 0.35, x, entabY + 2.64, cz);
    }
  };

  // 西立面与东立面檐部完整保留
  addEntablatureSegmentZ(-zSpan / 2 - 0.95, zSpan / 2 + 0.95, colX(0), true);
  addEntablatureSegmentZ(-zSpan / 2 - 0.95, zSpan / 2 + 0.95, colX(colsX - 1), true);
  // 北侧檐部与南侧檐部按真实遗址缺口断开
  addEntablatureSegmentX(colX(0) - 0.95, colX(9) + 0.85, colZ(0), true);
  addEntablatureSegmentX(colX(12) - 0.85, colX(colsX - 1) + 0.95, colZ(0), true);
  addEntablatureSegmentX(colX(0) - 0.95, colX(5) + 0.8, colZ(colsZ - 1), true);
  addEntablatureSegmentX(colX(12) - 0.8, colX(colsX - 1) + 0.95, colZ(colsZ - 1), false);

  // =========================================================================
  // 4. 破损东西山花（带残存山花圆雕群像与斜挑檐）
  // =========================================================================
  const pedBaseY = entabY + 3.22;
  const pedHalfW = zSpan / 2 + 1.1;
  const pedH = 3.7;

  // A. 西山花（左半边与中段保存，右侧残缺，檐台上立有风化山花群雕残像）
  const westPedShape = new THREE.Shape();
  westPedShape.moveTo(-pedHalfW, 0);
  westPedShape.lineTo(-1.8, pedH * 0.88);
  westPedShape.lineTo(0.8, pedH * 0.72);
  westPedShape.lineTo(3.4, pedH * 0.55);
  westPedShape.lineTo(7.2, pedH * 0.36);
  westPedShape.lineTo(11.6, pedH * 0.16);
  westPedShape.lineTo(pedHalfW - 1.2, 0);
  westPedShape.closePath();

  const scaleWorldUvs = (geo: THREE.BufferGeometry, metersPerTile = 7.0) => {
    const uv = geo.getAttribute("uv");
    if (!uv) return;
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, uv.getX(i) / metersPerTile, uv.getY(i) / metersPerTile);
    }
    uv.needsUpdate = true;
  };

  const westPedGeo = new THREE.ExtrudeGeometry(westPedShape, { depth: 1.5, bevelEnabled: false });
  scaleWorldUvs(westPedGeo, 7.0);
  westPedGeo.rotateY(Math.PI / 2);
  const westPedMesh = new THREE.Mesh(westPedGeo, marbleWarm);
  westPedMesh.userData.keepUv = true;
  westPedMesh.position.set(colX(0) - 0.75, pedBaseY, 0);
  root.add(westPedMesh);

  // 西山花南侧完好斜挑檐（Raking Cornice，严格贴合 rotateY(π/2) 后 z ∈ [+1.8, +pedHalfW] 的山花斜边）
  const leftRakeLen = Math.hypot(pedHalfW - 1.8, pedH * 0.88) + 0.4;
  const leftRakeAng = Math.atan2(pedH * 0.88, pedHalfW - 1.8);
  const westRake = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.45, leftRakeLen), marbleMain);
  westRake.position.set(colX(0), pedBaseY + (pedH * 0.88) / 2 + 0.22, (pedHalfW + 1.8) / 2);
  westRake.rotation.x = leftRakeAng;
  root.add(westRake);

  // 西山花檐台上残存古典神像圆雕残躯（雅典娜与波塞冬之争遗址雕塑感）
  for (const [sz, sh, sr] of [
    [9.2, 1.35, 0.42],
    [6.2, 1.85, 0.48],
    [3.1, 2.35, 0.52],
    [0.4, 2.1, 0.48],
    [-2.8, 1.55, 0.42],
  ] as const) {
    const statue = new THREE.Mesh(new THREE.CylinderGeometry(sr * 0.72, sr, sh, 8), marbleMain);
    statue.position.set(colX(0) - 1.0, pedBaseY + sh / 2, sz);
    statue.rotation.z = 0.08;
    statue.userData.skipLines = true;
    root.add(statue);
  }

  // B. 东山花：仅保留南北两端标志性残角三角石块
  for (const side of [-1, 1] as const) {
    const cornerShape = new THREE.Shape();
    cornerShape.moveTo(side * pedHalfW, 0);
    cornerShape.lineTo(side * (pedHalfW - 5.4), pedH * 0.34);
    cornerShape.lineTo(side * (pedHalfW - 6.8), pedH * 0.12);
    cornerShape.lineTo(side * (pedHalfW - 7.4), 0);
    cornerShape.closePath();

    const cGeo = new THREE.ExtrudeGeometry(cornerShape, { depth: 1.5, bevelEnabled: false });
    scaleWorldUvs(cGeo, 6.5);
    cGeo.rotateY(Math.PI / 2);
    const cMesh = new THREE.Mesh(cGeo, marbleWeathered);
    cMesh.userData.keepUv = true;
    cMesh.position.set(colX(colsX - 1) - 0.75, pedBaseY, 0);
    root.add(cMesh);
  }

  // =========================================================================
  // 5. 露天破损内殿残垣（Cella / Naos）与空雅典娜基座
  // =========================================================================
  const innerZSpan = 19.6;
  for (let k = 0; k < 6; k++) {
    const iz = -innerZSpan / 2 + (k / 5) * innerZSpan;
    const ratioW = k === 2 ? 0.65 : k === 4 ? 0.5 : 0.94;
    const hW = 9.2 * ratioW;
    const inCol = new THREE.Mesh(createFlutedDoricColumnGeometry(0.64, 0.8, hW, 18, 4), marbleCol);
    inCol.position.set(-24.2, stylobateY, iz);
    inCol.userData.skipLines = true;
    root.add(inCol);
    if (ratioW > 0.9) {
      box(root, marbleMain, 1.75, 0.34, 1.75, -24.2, stylobateY + hW, iz);
    }
  }

  // 西内殿隔墙残垣
  box(root, marbleWarm, 1.4, 7.6, 6.2, -19.5, stylobateY, -6.9);
  box(root, marbleWarm, 1.4, 7.2, 6.2, -19.5, stylobateY, 6.9);
  box(root, marbleWeathered, 1.35, 3.4, 2.2, -19.5, stylobateY, -2.9);
  box(root, marbleWeathered, 1.35, 2.8, 2.2, -19.5, stylobateY, 2.9);

  // 北内殿墙残垣（阶梯状风化轮廓）
  box(root, marbleWarm, 12.0, 6.2, 1.35, -13.0, stylobateY, -9.8);
  box(root, marbleWeathered, 11.5, 4.4, 1.35, -1.2, stylobateY, -9.8);
  box(root, marbleWeathered, 9.5, 2.6, 1.35, 9.5, stylobateY, -9.8);
  box(root, marbleWarm, 7.2, 4.8, 1.35, 18.2, stylobateY, -9.8);

  // 南内殿墙残垣
  box(root, marbleWarm, 10.5, 4.5, 1.35, -13.8, stylobateY, 9.8);
  box(root, marbleWeathered, 7.5, 1.9, 1.35, -4.6, stylobateY, 9.8);
  box(root, marbleWeathered, 8.0, 2.2, 1.35, 16.5, stylobateY, 9.8);

  // 东侧内殿门墙残墩
  box(root, marbleWeathered, 1.4, 4.6, 5.4, 21.8, stylobateY, -7.2);
  box(root, marbleWeathered, 1.4, 3.8, 5.4, 21.8, stylobateY, 7.2);

  // 雅典娜·帕特农神像空石基座
  box(root, marbleDark, 7.4, 0.7, 4.8, 2.5, stylobateY, 0);
  box(root, marbleWeathered, 6.2, 0.55, 3.8, 2.5, stylobateY + 0.7, 0);

  // =========================================================================
  // 6. 散落台面的倒塌 20 凹槽大理石柱鼓与考古石块
  // =========================================================================
  const drumGeo = createFlutedDoricColumnGeometry(0.84, 0.86, 1.15, 20, 1);
  const fallenDrums: Array<[number, number, number, number]> = [
    [-2.5, 11.4, 1.0, 0.45],
    [0.8, 12.1, 0.96, 1.12],
    [4.4, 11.2, 1.04, -0.32],
    [7.5, 12.6, 0.92, 0.82],
    [2.2, 7.6, 0.9, 2.1],
    [8.2, -11.4, 0.98, -0.65],
    [11.0, -11.8, 0.92, 0.38],
  ];
  for (const [fx, fz, sc, rotY] of fallenDrums) {
    const drum = new THREE.Mesh(drumGeo, marbleWeathered);
    drum.scale.setScalar(sc);
    drum.position.set(fx, stylobateY + 0.84 * sc, fz);
    drum.rotation.set(Math.PI / 2 - 0.06, rotY, 0.1);
    drum.userData.skipLines = true;
    root.add(drum);
  }

  const rubbleBlocks: Array<[number, number, number, number, number, number]> = [
    [-0.8, 8.8, 2.1, 0.75, 1.1, 0.25],
    [5.8, 8.2, 1.8, 0.65, 1.05, -0.4],
    [12.2, 6.4, 2.3, 0.8, 1.15, 0.18],
    [10.2, -8.2, 1.9, 0.7, 0.95, -0.22],
    [-38.5, 14.5, 2.4, 0.85, 1.3, 0.55],
    [-36.8, -12.8, 1.9, 0.75, 1.15, -0.35],
  ];
  for (const [rx, rz, rw, rh, rd, ry] of rubbleBlocks) {
    const baseY = Math.abs(rx) > 35 ? 0 : stylobateY;
    const blk = new THREE.Mesh(new THREE.BoxGeometry(rw, rh, rd), marbleWeathered);
    blk.position.set(rx, baseY + rh / 2, rz);
    blk.rotation.y = ry;
    root.add(blk);
  }

  // =========================================================================
  // 7. 夜间雅典卫城多向暖金擦墙仰射光
  // =========================================================================
  const templeTarget = new THREE.Object3D();
  templeTarget.position.set(0, stylobateY + 8.5, 0);
  root.add(templeTarget);

  const grazeSpots: THREE.SpotLight[] = [];
  for (const [lx, ly, lz] of [
    [-40, 2.2, 22],
    [40, 2.2, 22],
    [-40, 2.2, -22],
    [40, 2.2, -22],
  ] as const) {
    const sp = new THREE.SpotLight(0xffcc7a, 0, 115, 0.65, 0.55, 1.5);
    sp.position.set(lx, ly, lz);
    sp.target = templeTarget;
    root.add(sp);
    grazeSpots.push(sp);
  }

  root.userData.setNightMode = (isNight: boolean) => {
    for (const sp of grazeSpots) sp.intensity = isNight ? 1180 : 0;
    marbleMain.emissive.setHex(isNight ? 0x241a0d : 0x000000);
    marbleMain.emissiveIntensity = isNight ? 0.03 : 0.0;
    for (const m of [marbleWarm, marbleWeathered, friezeMat]) {
      m.emissive.setHex(0x000000);
      m.emissiveIntensity = 0.0;
    }
  };

  return root;
}
