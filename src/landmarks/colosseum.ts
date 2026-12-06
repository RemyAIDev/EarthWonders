import * as THREE from "three";
import { mapped, type SurfaceKit } from "../surfaces";
import {
  stone,
  box,
  archSlab,
  ring,
  partialRing,
  extrudeY,
} from "./_shared";

/**
 * 1024×1024 古罗马石灰华（Travertine）同步漫反射 + 凹凸贴图：
 * - 大块干砌石灰华石材层理与暖米黄/浅灰自然色差
 * - 斗兽场标志性的中世纪铁栓撬洞（Clamp Holes）与檐下雨水黑灰风化斑驳
 */
function makeRomanTravertineMaps(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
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

  ctx.fillStyle = "#cbb898";
  ctx.fillRect(0, 0, w, h);
  btx.fillStyle = "#888888";
  btx.fillRect(0, 0, w, h);

  // 1. 古罗马大型石灰华切石层理
  const rows = 16;
  const rowH = h / rows;
  for (let r = 0; r < rows; r++) {
    const y = r * rowH;
    const cols = 6 + (r % 2);
    const colW = w / cols;
    const off = (r % 2) * (colW * 0.45);
    for (let col = -1; col <= cols; col++) {
      const seed = (r * 23 + col * 37 + 90) % 21;
      const base = 198 + (seed - 10) * 2.4;
      ctx.fillStyle = `rgb(${Math.round(base)}, ${Math.round(base - 17)}, ${Math.round(base - 40)})`;
      ctx.fillRect(col * colW + off, y, colW - 2, rowH - 2);

      const bv = 136 + (seed - 10) * 2.5;
      btx.fillStyle = `rgb(${Math.round(bv)},${Math.round(bv)},${Math.round(bv)})`;
      btx.fillRect(col * colW + off, y, colW - 2, rowH - 2);
    }
    // 水平干砌灰缝
    ctx.fillStyle = "rgba(72, 58, 42, 0.42)";
    ctx.fillRect(0, y, w, 2.5);
    btx.fillStyle = "#343434";
    btx.fillRect(0, y, w, 3);
  }

  // 2. 罗马斗兽场独有特征：中世纪盗挖青铜/铁质连接栓留下的深色方孔（Clamp Holes）
  for (let i = 0; i < 65; i++) {
    const hx = ((i * 157 + 41) % 980) + 20;
    const hy = ((i * 97 + 19) % 980) + 20;
    const hw = 7 + (i % 4) * 2.5;
    const hh = 7 + ((i + 1) % 3) * 2.5;
    ctx.fillStyle = "rgba(42, 34, 26, 0.72)";
    ctx.fillRect(hx, hy, hw, hh);
    btx.fillStyle = "#161616";
    btx.fillRect(hx, hy, hw, hh);
  }

  // 3. 千年烟熏与雨水垂流风化斑驳（非均匀）
  for (let i = 0; i < 34; i++) {
    const sx = ((i * 113 + 29) % 970) + 15;
    const sy = (i * 79) % 520;
    const sw = 20 + (i % 5) * 12;
    const sh = 160 + (i % 6) * 75;
    const grad = ctx.createLinearGradient(sx, sy, sx, sy + sh);
    grad.addColorStop(0, "rgba(62, 54, 44, 0.34)");
    grad.addColorStop(0.55, "rgba(78, 68, 56, 0.16)");
    grad.addColorStop(1, "rgba(78, 68, 56, 0.0)");
    ctx.fillStyle = grad;
    ctx.fillRect(sx, sy, sw, sh);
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
 * 512×512 古罗马砖混凝灰岩（Opus Latericium / Roman Brick & Tuff）同步漫反射 + 凹凸贴图：
 * 用于瓦拉迪尔/斯泰恩砖砌斜撑扶壁、南侧残破内环砖墙、看台放射状砖骨与地下迷宫（Hypogeum）
 */
function makeRomanBrickTuffMaps(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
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

  ctx.fillStyle = "#b8a892";
  ctx.fillRect(0, 0, w, h);
  btx.fillStyle = "#808080";
  btx.fillRect(0, 0, w, h);

  // 细密古罗马扁红砖水平砌筑层
  const rows = 36;
  const rowH = h / rows;
  for (let r = 0; r < rows; r++) {
    const y = r * rowH;
    const cols = 8;
    const colW = w / cols;
    const off = (r % 2) * (colW * 0.5);
    for (let col = -1; col <= cols; col++) {
      const seed = (r * 17 + col * 29 + 50) % 17;
      const red = 186 + (seed - 8) * 2.2;
      const grn = 168 + (seed - 8) * 2.0;
      const blu = 144 + (seed - 8) * 1.8;
      ctx.fillStyle = `rgb(${Math.round(red)}, ${Math.round(grn)}, ${Math.round(blu)})`;
      ctx.fillRect(col * colW + off, y, colW - 2, rowH - 2);

      const bv = 132 + (seed - 8) * 3;
      btx.fillStyle = `rgb(${bv},${bv},${bv})`;
      btx.fillRect(col * colW + off, y, colW - 2, rowH - 2);
    }
    ctx.fillStyle = "rgba(92, 80, 66, 0.34)";
    ctx.fillRect(0, y, w, 2);
    btx.fillStyle = "#2c2c2c";
    btx.fillRect(0, y, w, 2);
  }

  // 局部凝灰岩风化暗斑与微量地中海石缝苔痕
  for (let i = 0; i < 18; i++) {
    const mx = (i * 83 + 25) % 480;
    const my = (i * 67 + 40) % 480;
    const mr = 24 + (i % 4) * 14;
    const grad = ctx.createRadialGradient(mx, my, 4, mx, my, mr);
    grad.addColorStop(0, i % 3 === 0 ? "rgba(62, 68, 44, 0.36)" : "rgba(52, 42, 34, 0.34)");
    grad.addColorStop(1, "rgba(52, 42, 34, 0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(mx, my, mr, 0, Math.PI * 2);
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

function intactOuter(i: number, count: number): boolean {
  const t = i / count;
  // 北侧完整的四层壮丽拱券弧面 (t 沿 0° ~ 180° 分布，对应 z <= 0 北半球)
  return t <= 0.50 || t >= 0.99;
}

/**
 * 罗马斗兽场（Colosseum · 意大利罗马）
 * 对照实景照片与考古测绘按高精标准重构：
 * - 北侧完整 48.5 m 四层石灰华叠柱拱廊：1~3 层 123 孔真穿孔拱门 + 柱础/柱头（多立克/爱奥尼/科林斯）+ 2/3 层拱内石栏 + 挑出多级檐口
 * - 第四层阁楼实墙：40 组科林斯扁壁柱 + 交替方窗暗龛 + 檐下 240 处遮阳帆布（Velarium）石牛腿托座
 * - 东西断口 19 世纪瓦拉迪尔（Valadier）与斯泰恩（Stern）台阶式红砖巨型斜撑扶壁
 * - 南侧坍塌废墟：参差高低残破内圈真穿孔拱墙（14~31 m）+ 18 道裸露放射状砖石承重残垣
 * - 内部角斗场：东半侧复原木沙地面与围场高台（Podium）+ 西半侧完整同心椭圆+中轴地下角斗室（Hypogeum）砖石迷宫
 * - 夜间：每孔真穿孔拱洞内透出实景级暖琥珀洗拱光，日间自动隐藏光源片层保持 100% 透空
 */
export function createColosseum(kit: SurfaceKit) {
  const root = new THREE.Group();
  root.name = "colosseum";

  const { map: travMap, bumpMap: travBump } = makeRomanTravertineMaps();
  const { map: brickMap, bumpMap: brickBump } = makeRomanBrickTuffMaps();

  const travertine = new THREE.MeshStandardMaterial({
    map: travMap,
    bumpMap: travBump,
    bumpScale: 1.35,
    color: 0xe6d7bc,
    roughness: 0.84,
    metalness: 0.02,
  });
  travertine.userData.metersPerTile = 9.0;

  const trim = new THREE.MeshStandardMaterial({
    map: travMap,
    bumpMap: travBump,
    bumpScale: 0.95,
    color: 0xd9c5a2,
    roughness: 0.86,
    metalness: 0.02,
  });
  trim.userData.metersPerTile = 7.5;

  const seatMat = new THREE.MeshStandardMaterial({
    map: brickMap,
    bumpMap: brickBump,
    bumpScale: 0.85,
    color: 0xd8cbb6, // 柔和日晒古罗马淡暖灰看台石阶（与洞石外墙自然过渡）
    roughness: 0.88,
    metalness: 0.02,
  });
  seatMat.userData.metersPerTile = 7.0;

  const brickSpurMat = new THREE.MeshStandardMaterial({
    map: brickMap,
    bumpMap: brickBump,
    bumpScale: 1.15,
    color: 0xd0bca2, // 实景风化粉橘灰砖色（仅比石灰华略暖略深，绝不突兀发红）
    roughness: 0.9,
    metalness: 0.02,
  });
  brickSpurMat.userData.metersPerTile = 6.0;

  const ruinBrickMat = new THREE.MeshStandardMaterial({
    map: brickMap,
    bumpMap: brickBump,
    bumpScale: 1.2,
    color: 0xcfc0a9, // 南侧风化残垣与地下迷宫凝灰岩砖石（与洞石高度和谐统一）
    roughness: 0.9,
    metalness: 0.02,
  });
  ruinBrickMat.userData.metersPerTile = 6.5;

  const voidMat = stone(0x231913, 0.98);
  const sand = mapped(kit.arena, { color: 0xdcc296, roughness: 0.94, metersPerTile: 8, bumpScale: 0.25 });
  const woodRailMat = stone(0x6b5139, 0.9);

  // 1. 北侧外墙基础台座（0 ~ 1.6 m）+ 后退内圈回廊承重墙（形成 6 m 深真实通透环廊）
  const a0 = -0.02 * Math.PI;
  const a1 = 1.00 * Math.PI;
  root.add(new THREE.Mesh(extrudeY(partialRing(96.6, 80.6, 87.4, 72.4, a0, a1, 56), 1.6), trim));
  // 后退内圈回廊墙（错开顶面 0.05 m 避免与上层看台共面）
  root.add(new THREE.Mesh(extrudeY(partialRing(85.8, 71.2, 76.4, 63.2, a0, a1, 48), 33.4), travertine));

  // 2. 南侧坍塌废墟内环（16 段参差高低砖石残墙 + 顶部风化断块 + 真实穿孔内圈拱洞）
  const southSegs = 16;
  const southHeightProfile = [
    30.5, 27.2, 24.4, 21.8, 18.4, 16.5, 19.2, 15.2,
    14.6, 17.6, 16.2, 19.6, 23.2, 25.6, 28.2, 31.0,
  ];
  for (let s = 0; s < southSegs; s++) {
    const sa0 = Math.PI + (s / southSegs) * Math.PI;
    const sa1 = Math.PI + ((s + 1) / southSegs) * Math.PI + 0.004;
    const sh = southHeightProfile[s];
    const segMat = travertine;
    const segMesh = new THREE.Mesh(extrudeY(partialRing(87.4, 72.4, 79.6, 65.8, sa0, sa1, 6), sh), segMat);
    root.add(segMesh);

    // 残墙顶部参差砖石断垣（错开高度防共面闪烁）
    const capH = 1.5 + ((s * 7) % 3) * 1.15;
    const capMesh = new THREE.Mesh(
      extrudeY(partialRing(86.4, 71.4, 81.4, 67.4, sa0 + 0.025, sa1 - 0.025, 4), capH),
      ruinBrickMat,
    );
    capMesh.position.y = sh + 0.02;
    root.add(capMesh);

    // 南侧外露的真实圆拱暗洞（使用实心圆拱截面而非反色拱框，严格按残墙高度生成）
    const southArchShape = new THREE.Shape();
    southArchShape.moveTo(-1.95, 0);
    southArchShape.lineTo(-1.95, 4.7);
    southArchShape.absarc(0, 4.7, 1.95, Math.PI, 0, true);
    southArchShape.lineTo(1.95, 0);
    southArchShape.closePath();
    const southArchGeo = new THREE.ExtrudeGeometry(southArchShape, { depth: 0.65, bevelEnabled: false, curveSegments: 14 });
    southArchGeo.translate(0, 0, -0.32);

    for (const archY of [1.6, 13.0, 23.6]) {
      if (archY + 6.9 > sh) continue;
      for (const frac of [0.27, 0.73]) {
        const aa = sa0 + frac * (sa1 - sa0);
        const ax = Math.cos(aa) * 87.35;
        const az = -Math.sin(aa) * 72.35;
        const aMesh = new THREE.Mesh(southArchGeo, voidMat);
        aMesh.position.set(ax, archY, az);
        aMesh.lookAt(0, archY, 0);
        aMesh.userData.skipLines = true;
        root.add(aMesh);
      }
    }
  }

  // 3. 东西两侧著名的 19 世纪斯泰恩（Stern，东）与瓦拉迪尔（Valadier，西）阶梯式巨型红砖斜撑扶壁
  const buildButtress = (sideX: number) => {
    const g = new THREE.Group();
    const s = sideX; // +1 = 东侧 Stern, -1 = 西侧 Valadier
    // 主三角砖砌斜撑体
    const geo = new THREE.BufferGeometry();
    const xOut = s * 95.8;
    const xIn = s * 89.8;
    const pts = s > 0
      ? new Float32Array([
          xOut, 0, -2.5, xOut, 48.0, -2.5, xOut, 0, 13.5,
          xIn, 0, -2.5, xIn, 48.0, -2.5, xIn, 0, 13.5,
          xOut, 0, -2.5, xIn, 0, -2.5, xOut, 48.0, -2.5,
          xIn, 0, -2.5, xIn, 48.0, -2.5, xOut, 48.0, -2.5,
          xOut, 48.0, -2.5, xIn, 48.0, -2.5, xOut, 0, 13.5,
          xIn, 48.0, -2.5, xIn, 0, 13.5, xOut, 0, 13.5,
        ])
      : new Float32Array([
          xOut, 0, -2.5, xOut, 0, 13.5, xOut, 48.0, -2.5,
          xIn, 0, -2.5, xIn, 0, 13.5, xIn, 48.0, -2.5,
          xOut, 0, -2.5, xOut, 48.0, -2.5, xIn, 0, -2.5,
          xIn, 0, -2.5, xOut, 48.0, -2.5, xIn, 48.0, -2.5,
          xOut, 48.0, -2.5, xOut, 0, 13.5, xIn, 48.0, -2.5,
          xIn, 48.0, -2.5, xOut, 0, 13.5, xIn, 0, 13.5,
        ]);
    geo.setAttribute("position", new THREE.BufferAttribute(pts, 3));
    geo.computeVertexNormals();
    g.add(new THREE.Mesh(geo, brickSpurMat));

    // 扶壁中段三层石灰华水平系梁腰线（还原实景红砖与白石灰华交错加固特征）
    for (const [by, bzSpan] of [
      [11.4, 12.0],
      [23.2, 8.2],
      [35.0, 4.4],
    ] as const) {
      box(g, trim, 6.4, 0.72, bzSpan, s * 92.8, by, -2.5 + bzSpan * 0.5);
    }
    root.add(g);
  };
  buildButtress(1);
  buildButtress(-1);

  // 4. 北侧第四层阁楼实墙（36.2 m ~ 48.5 m）+ 4 道多级经典挑出檐口
  const attic = new THREE.Mesh(extrudeY(partialRing(96.4, 80.4, 90.2, 74.6, a0, a1, 48), 12.1), travertine);
  attic.position.y = 36.2;
  root.add(attic);

  for (const [cy, ch, pad] of [
    [11.4, 0.85, 1.0],
    [23.2, 0.85, 1.0],
    [35.0, 1.15, 1.2],
    [47.8, 0.95, 1.35],
  ] as const) {
    const cornice = new THREE.Mesh(
      extrudeY(partialRing(96.4 + pad, 80.4 + pad, 94.4, 78.4, a0, a1, 48), ch),
      trim,
    );
    cornice.position.y = cy;
    root.add(cornice);
  }

  // 5. 看台废墟分层（Podium + 下层环场看台 + 北侧残存上层看台 + 南侧 18 道放射状砖石承重骨骼）
  const podium = new THREE.Mesh(extrudeY(ring(38.2, 29.2, 33.4, 25.4, 52), 4.6), trim);
  podium.position.y = 0.0;
  root.add(podium);

  // 底层残存低矮看台阶梯（6 级更细腻的阶梯层次）
  const lowCavea = [
    { ox: 43, oz: 34, ix: 38.2, iz: 29.2, y: 2.2, h: 2.4 },
    { ox: 48.5, oz: 39, ix: 43, iz: 34, y: 4.5, h: 2.3 },
    { ox: 54.5, oz: 44, ix: 48.5, iz: 39, y: 6.7, h: 2.3 },
    { ox: 60.5, oz: 49, ix: 54.5, iz: 44, y: 8.9, h: 2.2 },
    { ox: 66.5, oz: 53.8, ix: 60.5, iz: 49, y: 10.9, h: 2.1 },
  ];
  for (const step of lowCavea) {
    const mesh = new THREE.Mesh(extrudeY(ring(step.ox, step.oz, step.ix, step.iz, 48), step.h), seatMat);
    mesh.position.y = step.y;
    root.add(mesh);
  }

  // 北半侧残存高层看台（南侧大面积坍塌裸露放射状砖骨）
  const northUpperCavea = [
    { ox: 72.5, oz: 59.2, ix: 65.5, iz: 53.0, y: 12.8, h: 3.0 },
    { ox: 78.2, oz: 64.2, ix: 71.5, iz: 58.2, y: 15.7, h: 3.1 },
    { ox: 83.5, oz: 68.8, ix: 77.2, iz: 63.2, y: 18.7, h: 3.3 },
    { ox: 88.2, oz: 72.8, ix: 82.5, iz: 67.8, y: 21.9, h: 3.6 },
  ];
  for (const step of northUpperCavea) {
    const mesh = new THREE.Mesh(
      extrudeY(partialRing(step.ox, step.oz, step.ix, step.iz, -0.05 * Math.PI, 1.05 * Math.PI, 44), step.h),
      seatMat,
    );
    mesh.position.y = step.y;
    root.add(mesh);
  }

  // 南半侧裸露的 20 道放射状砖石承重拱墙残垣（带高度错落废墟轮廓）
  for (let i = 0; i < 20; i++) {
    const a = Math.PI + ((i + 0.5) / 20) * Math.PI;
    const rx = Math.cos(a);
    const rz = -Math.sin(a);
    const wallLen = 27.5;
    const wallH = 10.8 + ((i * 5) % 4) * 1.9;
    const radWall = new THREE.Mesh(new THREE.BoxGeometry(1.45, wallH, wallLen), ruinBrickMat);
    radWall.position.set(rx * 66, wallH / 2 + 2.0, rz * 53);
    radWall.lookAt(0, wallH / 2 + 2.0, 0);
    radWall.userData.skipLines = true;
    root.add(radWall);
  }

  // 6. 精细地下角斗士迷宫与猛兽升降井（Hypogeum：同心椭圆石廊 + 中轴主通道 + 间隔兽笼墙）
  const hypogeumH = 3.7;
  // 3 圈嵌套椭圆地下砖石隔墙（仅在西半侧及中轴展露，真实还原航拍图标志性椭圆迷宫纹理）
  for (const [rx, rz, thick, hOff] of [
    [29.5, 21.5, 1.0, 0.0],
    [22.5, 16.0, 0.95, -0.04],
    [15.2, 10.6, 0.9, -0.08],
  ] as const) {
    const hRing = new THREE.Mesh(
      extrudeY(partialRing(rx, rz, rx - thick, rz - thick, Math.PI * 0.48, Math.PI * 1.52, 36), hypogeumH + hOff),
      ruinBrickMat,
    );
    hRing.position.y = 0.0;
    hRing.userData.skipLines = true;
    root.add(hRing);
  }
  // 中轴东西主通道与南北横隔兽笼墙
  box(root, ruinBrickMat, 60, hypogeumH - 0.1, 0.95, -2, 0, -2.8);
  box(root, ruinBrickMat, 60, hypogeumH - 0.1, 0.95, -2, 0, 2.8);
  for (let ix = -4; ix <= 0; ix++) {
    box(root, ruinBrickMat, 0.85, hypogeumH - 0.14, 38 - Math.abs(ix) * 3.5, ix * 6.4 - 1.5, 0, 0);
  }

  // 东半侧复原木结构沙土地面（x > 0，带外缘木护栏，西半侧完整裸露地下椭圆迷宫）
  const floorShape = new THREE.Shape();
  floorShape.moveTo(0, -24.8);
  floorShape.absellipse(0, 0, 33.4, 24.8, -Math.PI / 2, Math.PI / 2, false, 0);
  floorShape.lineTo(0, -24.8);
  const floorGeo = new THREE.ShapeGeometry(floorShape, 36);
  floorGeo.rotateX(-Math.PI / 2);
  const floor = new THREE.Mesh(floorGeo, sand);
  floor.position.y = 3.92;
  root.add(floor);
  // 东半侧舞台断口木质护栏
  box(root, woodRailMat, 0.45, 1.05, 49.0, 0.2, 3.92, 0);

  // 7. 北侧 1~3 层精修真镂空洞石叠柱拱廊（每层 41 孔真通透拱门 + 古典附壁半柱/柱础/柱头 + 2/3 层拱内石栏 + 夜间暖琥珀洗拱光）
  const dummy = new THREE.Object3D();
  const piercedArchGeo = archSlab(4.2, 8.2, 3.8, 1.7);
  const archGlowMat = new THREE.MeshStandardMaterial({
    color: 0x3b2412,
    emissive: new THREE.Color(0xff9c3b),
    emissiveIntensity: 0.0,
    roughness: 0.75,
  });
  const archGlowGeo = new THREE.BoxGeometry(5.2, 8.2, 0.45);
  const pierGeo = new THREE.CylinderGeometry(0.54, 0.62, 10.6, 10);
  const capGeo = new THREE.BoxGeometry(1.55, 0.65, 1.55);
  const sillGeo = new THREE.BoxGeometry(4.1, 1.15, 0.85);

  const levels = [
    { y: 1.6, count: 80, rx: 94.0, rz: 78.2, hasParapet: false },
    { y: 13.4, count: 80, rx: 94.0, rz: 78.2, hasParapet: true },
    { y: 25.2, count: 80, rx: 93.8, rz: 78.0, hasParapet: true },
  ];
  let total = 0;
  let parapetTotal = 0;
  for (const level of levels) {
    for (let i = 0; i < level.count; i++) {
      if (!intactOuter(i, level.count)) continue;
      total += 1;
      if (level.hasParapet) parapetTotal += 1;
    }
  }

  const piercedWallInst = new THREE.InstancedMesh(piercedArchGeo, travertine, total);
  const frames = new THREE.InstancedMesh(pierGeo, trim, total);
  const capitals = new THREE.InstancedMesh(capGeo, trim, total * 2); // 柱头 + 柱础
  const parapets = new THREE.InstancedMesh(sillGeo, trim, parapetTotal);
  const archGlowInst = new THREE.InstancedMesh(archGlowGeo, archGlowMat, total);
  archGlowInst.visible = false; // 日间完全隐藏，保证每个拱洞 100% 透空通透！
  archGlowInst.userData.skipLines = true;
  capitals.userData.skipLines = true;

  let n = 0;
  let pn = 0;
  for (const level of levels) {
    for (let i = 0; i < level.count; i++) {
      if (!intactOuter(i, level.count)) continue;
      const a = (i / level.count) * Math.PI * 2;
      const x = Math.cos(a) * level.rx;
      const z = -Math.sin(a) * level.rz;

      // 真实镂空拱券外墙单元
      dummy.position.set(x, level.y, z);
      dummy.lookAt(0, level.y, 0);
      dummy.updateMatrix();
      piercedWallInst.setMatrixAt(n, dummy.matrix);

      // 拱间古典附壁半柱（多立克/爱奥尼/科林斯叠柱）+ 柱础与柱头
      const colA = a + Math.PI / level.count;
      const cx = Math.cos(colA) * (level.rx + 1.88);
      const cz = -Math.sin(colA) * (level.rz + 1.88);
      dummy.position.set(cx, level.y + 5.5, cz);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      frames.setMatrixAt(n, dummy.matrix);

      // 柱头与柱础
      dummy.position.set(cx, level.y + 10.85, cz);
      dummy.lookAt(0, level.y + 10.85, 0);
      dummy.updateMatrix();
      capitals.setMatrixAt(n * 2, dummy.matrix);

      dummy.position.set(cx, level.y + 0.35, cz);
      dummy.lookAt(0, level.y + 0.35, 0);
      dummy.updateMatrix();
      capitals.setMatrixAt(n * 2 + 1, dummy.matrix);

      // 二、三层拱洞底部低矮石栏杆（还原实景图二、三层拱内石栏细节）
      if (level.hasParapet) {
        dummy.position.set(Math.cos(a) * (level.rx + 0.4), level.y + 0.6, -Math.sin(a) * (level.rz + 0.4));
        dummy.lookAt(0, level.y + 0.6, 0);
        dummy.updateMatrix();
        parapets.setMatrixAt(pn++, dummy.matrix);
      }

      // 拱洞内部暖琥珀洗拱光源面（仅夜间点亮）
      dummy.position.set(Math.cos(a) * (level.rx - 2.9), level.y + 4.2, -Math.sin(a) * (level.rz - 2.9));
      dummy.lookAt(0, level.y + 4.1, 0);
      dummy.updateMatrix();
      archGlowInst.setMatrixAt(n, dummy.matrix);
      n += 1;
    }
  }
  piercedWallInst.instanceMatrix.needsUpdate = true;
  frames.instanceMatrix.needsUpdate = true;
  capitals.instanceMatrix.needsUpdate = true;
  parapets.instanceMatrix.needsUpdate = true;
  archGlowInst.instanceMatrix.needsUpdate = true;
  root.add(piercedWallInst, frames, capitals, parapets, archGlowInst);

  // 8. 第四层阁楼古典扁壁柱 + 交替方窗暗龛 + 檐下 120 处遮阳帆布（Velarium）石牛腿托座
  const pilasterGeo = new THREE.BoxGeometry(1.15, 11.4, 0.75);
  const corbelGeo = new THREE.BoxGeometry(0.65, 1.35, 1.15);
  const winGeo = new THREE.BoxGeometry(2.4, 3.1, 0.7);
  const atticPilasters: THREE.Matrix4[] = [];
  const atticCorbels: THREE.Matrix4[] = [];
  const atticWindows: THREE.Matrix4[] = [];

  for (let i = 0; i < 80; i++) {
    if (!intactOuter(i, 80)) continue;
    const a = (i / 80) * Math.PI * 2;
    // 科林斯扁壁柱
    const pa = a + Math.PI / 80;
    dummy.position.set(Math.cos(pa) * 96.45, 42.1, -Math.sin(pa) * 80.45);
    dummy.lookAt(0, 42.1, 0);
    dummy.updateMatrix();
    atticPilasters.push(dummy.matrix.clone());

    // 交替方形阁楼窗洞（隔跨开窗，符合罗马斗兽场真实立面韵律）
    if (i % 2 === 0 && i > 0 && i < 40) {
      dummy.position.set(Math.cos(a) * 96.35, 41.2, -Math.sin(a) * 80.35);
      dummy.lookAt(0, 41.2, 0);
      dummy.updateMatrix();
      atticWindows.push(dummy.matrix.clone());
    }

    // 每跨 3 处遮阳帆布（Velarium）石牛腿托座（紧贴第四层顶檐下方 y = 45.8 m）
    for (const sub of [-0.28, 0, 0.28]) {
      const ca = a + (sub * Math.PI * 2) / 80;
      dummy.position.set(Math.cos(ca) * 96.65, 45.8, -Math.sin(ca) * 80.65);
      dummy.lookAt(0, 45.8, 0);
      dummy.updateMatrix();
      atticCorbels.push(dummy.matrix.clone());
    }
  }

  const pilInst = new THREE.InstancedMesh(pilasterGeo, trim, atticPilasters.length);
  atticPilasters.forEach((m, idx) => pilInst.setMatrixAt(idx, m));
  pilInst.instanceMatrix.needsUpdate = true;

  const corbInst = new THREE.InstancedMesh(corbelGeo, trim, atticCorbels.length);
  atticCorbels.forEach((m, idx) => corbInst.setMatrixAt(idx, m));
  corbInst.instanceMatrix.needsUpdate = true;
  corbInst.userData.skipLines = true;

  const winInst = new THREE.InstancedMesh(winGeo, voidMat, atticWindows.length);
  atticWindows.forEach((m, idx) => winInst.setMatrixAt(idx, m));
  winInst.instanceMatrix.needsUpdate = true;
  winInst.userData.skipLines = true;

  root.add(pilInst, corbInst, winInst);

  // 9. 夜间照明：北侧 123 孔真镂空拱洞暖琥珀内透洗拱光 + 角斗场暖光，南侧残垣保持零自发光交由冷月光过渡
  const nightArenaLight = new THREE.PointLight(0xff9a38, 0, 145, 1.55);
  nightArenaLight.position.set(0, 15, -6);
  const nightNorthL = new THREE.PointLight(0xffb45c, 0, 175, 1.4);
  nightNorthL.position.set(-88, 26, -68);
  const nightNorthR = new THREE.PointLight(0xffb45c, 0, 175, 1.4);
  nightNorthR.position.set(88, 26, -68);
  root.add(nightArenaLight, nightNorthL, nightNorthR);

  root.userData.hasInspection = true;
  root.userData.setNightMode = (night: boolean) => {
    archGlowInst.visible = night;
    archGlowMat.emissiveIntensity = night ? 1.65 : 0.0;
    travertine.emissive.setHex(night ? 0x3b2109 : 0x000000);
    travertine.emissiveIntensity = night ? 0.05 : 0.0;
    trim.emissive.setHex(night ? 0x45270b : 0x000000);
    trim.emissiveIntensity = night ? 0.06 : 0.0;
    for (const mat of [seatMat, sand, brickSpurMat, ruinBrickMat]) {
      mat.emissive.setHex(0x000000);
      mat.emissiveIntensity = 0.0;
    }
    nightArenaLight.intensity = night ? 440 : 0;
    nightNorthL.intensity = night ? 920 : 0;
    nightNorthR.intensity = night ? 920 : 0;
  };

  return root;
}
