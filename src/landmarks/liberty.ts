import * as THREE from "three";
import { type SurfaceKit } from "../surfaces";
import { stone, box, cyl } from "./_shared";

/**
 * 1024×1024 斯托尼克里克粗凿花岗岩（Stony Creek Granite）同步漫反射 + 凹凸贴图：
 * 还原伍德堡 11 角星形要塞与理查德·莫里斯·亨特古典花岗岩基座的粗犷粗凿石砌块与风雨色晕
 */
function makeHuntGraniteMaps(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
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

  ctx.fillStyle = "#b0a89c";
  ctx.fillRect(0, 0, w, h);
  btx.fillStyle = "#828282";
  btx.fillRect(0, 0, w, h);

  // 舒展柔和的大尺度花岗岩砌石（低色差、浅灰缝，远看沉稳大气不杂乱）
  const rows = 9;
  const rowH = h / rows;
  for (let r = 0; r < rows; r++) {
    const y = r * rowH;
    const cols = 4 + (r % 2);
    const colW = w / cols;
    const off = (r % 2) * (colW * 0.45);
    for (let col = -1; col <= cols; col++) {
      const seed = (r * 23 + col * 37 + 80) % 21;
      const delta = (seed - 10) * 0.55;
      const tone = 178 + delta;
      ctx.fillStyle = `rgb(${Math.round(tone)}, ${Math.round(tone - 7)}, ${Math.round(tone - 15)})`;
      ctx.fillRect(col * colW + off + 2, y + 2, colW - 4, rowH - 4);

      const bv = Math.round(134 + delta * 1.3);
      btx.fillStyle = `rgb(${bv},${bv},${bv})`;
      btx.fillRect(col * colW + off + 2, y + 2, colW - 4, rowH - 4);
    }
    ctx.fillStyle = "rgba(78, 72, 62, 0.14)";
    ctx.fillRect(0, y, w, 2);
    btx.fillStyle = "#626262";
    btx.fillRect(0, y, w, 2.2);
  }

  // 柔和海风风化云斑
  let seed = 3191;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 120; i++) {
    const px = rand() * w;
    const py = rand() * h;
    const rad = 40 + rand() * 110;
    const grad = ctx.createRadialGradient(px, py, 0, px, py, rad);
    grad.addColorStop(0, rand() > 0.5 ? "rgba(86, 80, 72, 0.07)" : "rgba(212, 206, 196, 0.07)");
    grad.addColorStop(1, "rgba(176, 168, 156, 0)");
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
 * 512×512 自由女神像氧化铜绿（Verdigris Patina）同步漫反射 + 锤锻铜皮凹凸贴图：
 * 还原标志性柔和海蓝绿铜锈、竖向雨水氧化深痕与铆接铜板微肌理
 */
function makeVerdigrisCopperMaps(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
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

  ctx.fillStyle = "#77bca6";
  ctx.fillRect(0, 0, w, h);
  btx.fillStyle = "#808080";
  btx.fillRect(0, 0, w, h);

  // 有机斑驳氧化铜绿肌理（柔和径向水渍与微弱竖向雨水漫流，杜绝规则网格感）
  let seed = 4817;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 420; i++) {
    const px = rand() * w;
    const py = rand() * h;
    const rad = 14 + rand() * 52;
    const light = rand() > 0.45;
    const grad = ctx.createRadialGradient(px, py, 0, px, py, rad);
    grad.addColorStop(0, light ? "rgba(154, 222, 202, 0.14)" : "rgba(48, 106, 88, 0.14)");
    grad.addColorStop(1, "rgba(119, 188, 166, 0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(px, py, rad, 0, Math.PI * 2);
    ctx.fill();

    const bGrad = btx.createRadialGradient(px, py, 0, px, py, rad);
    bGrad.addColorStop(0, light ? "rgba(156, 156, 156, 0.16)" : "rgba(104, 104, 104, 0.16)");
    bGrad.addColorStop(1, "rgba(128, 128, 128, 0)");
    btx.fillStyle = bGrad;
    btx.beginPath();
    btx.arc(px, py, rad, 0, Math.PI * 2);
    btx.fill();
  }

  // 柔和竖向雨水氧化渐变（无硬边）
  for (let i = 0; i < 36; i++) {
    const sx = rand() * w;
    const sw = 18 + rand() * 34;
    const g = ctx.createLinearGradient(sx, 0, sx + sw, 0);
    const dark = rand() > 0.45;
    const col = dark ? "rgba(48, 102, 86, 0.14)" : "rgba(156, 224, 206, 0.12)";
    g.addColorStop(0, "rgba(119, 188, 166, 0)");
    g.addColorStop(0.5, col);
    g.addColorStop(1, "rgba(119, 188, 166, 0)");
    ctx.fillStyle = g;
    ctx.fillRect(sx, 0, sw, h);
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
 * 构建连续雕塑感古罗马长袍（Stola & Palla Drapery）：
 * 通过参数化径向波纹衣褶 + 斜向披肩褶皱 + Contrapposto 前迈重心，
 * 彻底告别生硬拼接圆柱，呈现真实雕塑感自由女神立像体态（y = 0 ~ totalH）。
 */
function createSculptedRobeGeometry(totalH: number): THREE.BufferGeometry {
  const heightSegs = 28;
  const radialSegs = 36;
  const geo = new THREE.CylinderGeometry(1, 1, totalH, radialSegs, heightSegs, false);
  geo.translate(0, totalH / 2, 0);

  const pos = geo.getAttribute("position");
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const r0 = Math.hypot(x, z);
    if (r0 < 0.05) continue;

    const t = THREE.MathUtils.clamp(y / totalH, 0, 1); // 0 = 裙底 (y=47.8m), 1 = 肩部 (y=76.4m)
    const ang = Math.atan2(z, x);

    // 1. 优雅古典人体轮廓收分（宽大裙摆 -> 收腰 -> 丰盈披肩胸肩）
    let rx: number;
    let rz: number;
    if (t < 0.45) {
      const k = t / 0.45;
      rx = THREE.MathUtils.lerp(5.1, 3.25, Math.pow(k, 0.85));
      rz = THREE.MathUtils.lerp(4.4, 2.75, Math.pow(k, 0.85));
    } else if (t < 0.78) {
      const k = (t - 0.45) / 0.33;
      rx = THREE.MathUtils.lerp(3.25, 2.75, k);
      rz = THREE.MathUtils.lerp(2.75, 2.25, k);
    } else if (t < 0.89) {
      const k = (t - 0.78) / 0.11;
      rx = THREE.MathUtils.lerp(2.75, 3.05, Math.sin(k * Math.PI * 0.5));
      rz = THREE.MathUtils.lerp(2.25, 1.98, k);
    } else {
      // 顶部圆润收肩至颈根，彻底消除生硬水平截断面
      const k = (t - 0.89) / 0.11;
      const dome = Math.cos(k * Math.PI * 0.5);
      rx = 1.05 + (3.05 - 1.05) * dome;
      rz = 1.02 + (1.98 - 1.02) * dome;
    }

    // 2. 14 道深邃垂直古典长袍褶皱 + 中段斜向披肩折带（Palla Mantle）
    const verticalFolds = Math.sin(ang * 14 + t * 1.4) * (0.28 * (1 - t * 0.45));
    const secondaryFolds = Math.cos(ang * 7 - t * 2.2) * 0.16;
    const mantleBand = Math.exp(-Math.pow((t - 0.56 - Math.sin(ang) * 0.12) / 0.13, 2)) * 0.48;
    const shoulderFade = t > 0.88 ? Math.max(0, 1 - (t - 0.88) / 0.12) : 1;
    const foldAmp = (verticalFolds + secondaryFolds + mantleBand) * shoulderFade;

    // 3. Contrapposto 古典微曲重心（右脚微后撤、左膝微前迈）
    const swayX = Math.sin(t * Math.PI) * -0.22;
    const swayZ = (1 - t) * 0.32;

    const nx = Math.cos(ang) * (rx + foldAmp) + swayX;
    const nz = Math.sin(ang) * (rz + foldAmp * 0.85) + swayZ;
    pos.setX(i, nx);
    pos.setZ(i, nz);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/**
 * 构建 24K 纯金雕塑火焰（LatheGeometry 饱满卷曲火舌）
 */
function createSculptedFlameGeometry(): THREE.LatheGeometry {
  const pts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.85, 0.35),
    new THREE.Vector2(1.18, 1.15),
    new THREE.Vector2(1.05, 2.05),
    new THREE.Vector2(0.76, 3.05),
    new THREE.Vector2(0.45, 4.05),
    new THREE.Vector2(0.18, 4.85),
    new THREE.Vector2(0.0, 5.35),
  ];
  const geo = new THREE.LatheGeometry(pts, 18);
  const pos = geo.getAttribute("position");
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const t = y / 5.35;
    // 顶部火舌向海风方向优雅微卷
    pos.setX(i, pos.getX(i) + Math.sin(t * Math.PI * 1.3) * 0.24 * t);
    pos.setZ(i, pos.getZ(i) + Math.cos(t * Math.PI) * 0.12 * t);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/**
 * 自由女神像（Statue of Liberty · 美国纽约自由岛）
 * 严格对照实景航拍图精细重构（总高 93.0 m）：
 * - 伍德堡 11 角星形花岗岩要塞（Fort Wood）：粗凿花岗岩凹凸贴图 + 顶缘石胸墙 + 标志性白色对称大台阶露台
 * - 理查德·莫里斯·亨特古典花岗岩基座：粗凿台基 + 四向三联深凹古典柱廊壁龛 + 悬挑观景阳台 + 40 枚州盾徽阁楼
 * - 雕塑感氧化铜绿自由女神像：连续参数化深褶古罗马长袍 + 斜披肩 + 精细面容与希腊发髻 + 25 扇瞭望窗七芒星王冠 + 高擎 24K 镀金雕塑火炬与《独立宣言》法典
 */
export function createStatueOfLiberty(_kit: SurfaceKit) {
  const root = new THREE.Group();
  root.name = "StatueOfLiberty";

  const { map: granMap, bumpMap: granBump } = makeHuntGraniteMaps();
  const { map: copMap, bumpMap: copBump } = makeVerdigrisCopperMaps();

  const fortStone = new THREE.MeshStandardMaterial({
    map: granMap,
    bumpMap: granBump,
    bumpScale: 0.48,
    color: 0xbab3a6,
    roughness: 0.88,
    metalness: 0.02,
  });
  fortStone.userData.metersPerTile = 20.0;

  const pedestalBase = new THREE.MeshStandardMaterial({
    map: granMap,
    bumpMap: granBump,
    bumpScale: 0.42,
    color: 0xcbc1b0,
    roughness: 0.82,
    metalness: 0.02,
  });
  pedestalBase.userData.metersPerTile = 15.0;

  const terraceWhite = new THREE.MeshStandardMaterial({
    map: granMap,
    bumpMap: granBump,
    bumpScale: 0.22,
    color: 0xe6e2d8, // 实景伍德堡顶部标志性浅灰白石大台阶与观景平台
    roughness: 0.78,
    metalness: 0.02,
  });
  terraceWhite.userData.metersPerTile = 18.0;

  const pedestalTrim = stone(0xd2c8b8, 0.72);
  const pedestalShadow = stone(0x362f28, 0.94);
  const bronzePlinth = stone(0x3a352e, 0.72, 0.28);

  const copperDay = new THREE.MeshStandardMaterial({
    map: copMap,
    bumpMap: copBump,
    bumpScale: 0.55,
    color: 0x89d1bc,
    roughness: 0.58,
    metalness: 0.22,
  });
  copperDay.userData.metersPerTile = 6.0;

  const copperDark = new THREE.MeshStandardMaterial({
    map: copMap,
    bumpMap: copBump,
    bumpScale: 0.45,
    color: 0x5ca490,
    roughness: 0.68,
    metalness: 0.16,
  });
  const copperHighlight = new THREE.MeshStandardMaterial({
    map: copMap,
    bumpMap: copBump,
    bumpScale: 0.4,
    color: 0x9bdfcc,
    roughness: 0.52,
    metalness: 0.26,
  });

  const torchGoldDay = new THREE.MeshStandardMaterial({
    color: 0xffd23f,
    roughness: 0.2,
    metalness: 0.94,
    emissive: 0xffaa00,
    emissiveIntensity: 0.35,
  });
  const torchGoldNight = new THREE.MeshStandardMaterial({
    color: 0xffe066,
    roughness: 0.14,
    metalness: 0.96,
    emissive: 0xffb703,
    emissiveIntensity: 1.9,
  });

  // 1. 伍德堡 11 角星形花岗岩要塞（Fort Wood 11-Pointed Star Bastion, y = 0 ~ 8.8 m）
  const starShape = new THREE.Shape();
  const numPoints = 11;
  const outerR = 48.0;
  const innerR = 30.5;
  const totalVertices = numPoints * 2;
  for (let i = 0; i <= totalVertices; i++) {
    const theta = (i / totalVertices) * Math.PI * 2 - Math.PI / 2;
    const r = i % 2 === 0 ? outerR : innerR;
    const px = Math.cos(theta) * r;
    const pz = Math.sin(theta) * r;
    if (i === 0) starShape.moveTo(px, pz);
    else starShape.lineTo(px, pz);
  }
  const fortGeo = new THREE.ExtrudeGeometry(starShape, {
    depth: 8.6,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: 0.65,
    bevelThickness: 0.55,
  });
  const fortUv = fortGeo.getAttribute("uv");
  if (fortUv) {
    for (let i = 0; i < fortUv.count; i++) {
      fortUv.setXY(i, fortUv.getX(i) / 20.0, fortUv.getY(i) / 20.0);
    }
    fortUv.needsUpdate = true;
  }
  fortGeo.rotateX(Math.PI / 2);
  const fortMesh = new THREE.Mesh(fortGeo, fortStone);
  fortMesh.userData.keepUv = true;
  fortMesh.position.set(0, 8.6, 0);
  root.add(fortMesh);

  // 伍德堡顶部标志性浅灰白石星形观景平台 + 入口对称双翼大台阶（严格还原实景航拍图！）
  box(root, terraceWhite, 34.0, 2.2, 34.0, 0, 8.65, 0);
  box(root, pedestalTrim, 34.8, 0.38, 34.8, 0, 10.85, 0);
  // 南北两侧标志性白色对称折返大台阶（对应实景图底座正前方白色阶梯墙）
  for (const sz of [-1, 1]) {
    box(root, terraceWhite, 22.0, 2.0, 4.2, 0, 8.7, sz * 18.8);
    box(root, pedestalShadow, 2.4, 1.8, 0.5, 0, 8.75, sz * 20.8);
    for (const sx of [-1, 1]) {
      for (let st = 0; st < 6; st++) {
        box(root, terraceWhite, 1.4, 0.36, 2.6, sx * (5.2 + st * 1.1), 8.75 + (5 - st) * 0.32, sz * 18.8);
      }
    }
  }

  // 伍德堡角堡夜间仰射投光灯
  const floodlights: THREE.SpotLight[] = [];
  for (const [fx, fy, fz] of [
    [-24, 9.4, -24],
    [24, 9.4, -24],
    [-24, 9.4, 24],
    [24, 9.4, 24],
  ] as const) {
    const spot = new THREE.SpotLight(0xffecd1, 0, 115, 0.58, 0.45, 1.2);
    spot.position.set(fx, fy, fz);
    spot.target.position.set(0, 64, 0);
    root.add(spot, spot.target);
    floodlights.push(spot);
    cyl(root, bronzePlinth, 0.42, 0.52, 0.65, fx, fy - 0.15, fz, 6);
  }

  // 2. 理查德·莫里斯·亨特古典花岗岩基座（Hunt Pedestal, y = 11.2 ~ 46.8 m）
  // A. 粗凿花岗岩阶梯基台（y = 11.2 ~ 20.6 m）
  box(root, pedestalBase, 25.4, 4.4, 25.4, 0, 11.2, 0);
  box(root, pedestalTrim, 26.2, 0.75, 26.2, 0, 15.6, 0);
  box(root, pedestalBase, 22.8, 4.0, 22.8, 0, 16.35, 0);
  box(root, pedestalTrim, 23.6, 0.75, 23.6, 0, 20.35, 0);

  // 四方对称古典入口山墙门斗
  for (const rot of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
    const pGrp = new THREE.Group();
    box(pGrp, pedestalBase, 7.8, 5.2, 2.0, 0, 11.25, 12.6);
    box(pGrp, pedestalShadow, 3.6, 4.2, 0.45, 0, 11.25, 13.55);
    const pedGeo = new THREE.ConeGeometry(4.8, 1.85, 3);
    pedGeo.rotateY(Math.PI / 6);
    const ped = new THREE.Mesh(pedGeo, pedestalTrim);
    ped.scale.set(1, 1, 0.25);
    ped.position.set(0, 17.3, 12.7);
    pGrp.add(ped);
    pGrp.rotation.y = rot;
    root.add(pGrp);
  }

  // B. 中层微收分花岗岩柱廊塔身（y = 21.1 ~ 35.8 m，四面还原实景标志性「三联深凹柱廊壁龛」）
  const midH = 14.7;
  const midTower = new THREE.Mesh(new THREE.CylinderGeometry(8.4, 9.8, midH, 4), pedestalBase);
  midTower.rotation.y = Math.PI / 4;
  midTower.position.set(0, 21.1 + midH / 2, 0);
  root.add(midTower);

  // 四面三联深凹壁龛 + 4 根古典花岗岩壁柱与上下线脚（严格还原实景图基座中段！）
  for (const rot of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
    const wGrp = new THREE.Group();
    // 三道深凹阴影长窗龛
    for (const nx of [-3.1, 0, 3.1]) {
      const niche = box(wGrp, pedestalShadow, 1.95, 10.6, 0.55, nx, 22.8, 6.45);
      niche.userData.skipLines = true;
    }
    // 4 根古典凸起柱墩与柱头
    for (const px of [-4.7, -1.55, 1.55, 4.7]) {
      box(wGrp, pedestalTrim, 1.1, 11.6, 0.9, px, 22.2, 6.6);
      box(wGrp, pedestalTrim, 1.45, 0.55, 1.15, px, 33.8, 6.65);
    }
    // 上方过梁与挑出檐口
    box(wGrp, pedestalTrim, 12.6, 0.95, 1.35, 0, 34.4, 6.6);
    wGrp.rotation.y = rot;
    root.add(wGrp);
  }

  // C. 悬挑观景阳台 + 顶层 40 枚州盾徽阁楼（y = 35.8 ~ 46.8 m）
  box(root, pedestalTrim, 17.6, 1.1, 17.6, 0, 35.8, 0);
  // 阳台四周精细护栏
  box(root, bronzePlinth, 17.8, 0.85, 0.25, 0, 36.9, 8.65);
  box(root, bronzePlinth, 17.8, 0.85, 0.25, 0, 36.9, -8.65);
  box(root, bronzePlinth, 0.25, 0.85, 17.8, 8.65, 36.9, 0);
  box(root, bronzePlinth, 0.25, 0.85, 17.8, -8.65, 36.9, 0);

  box(root, pedestalBase, 14.8, 7.2, 14.8, 0, 36.9, 0);
  for (const rot of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
    const sGrp = new THREE.Group();
    for (const sx of [-4.6, -2.3, 0, 2.3, 4.6]) {
      const shield = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 0.35, 12), pedestalTrim);
      shield.rotation.x = Math.PI / 2;
      shield.position.set(sx, 40.8, 7.55);
      shield.userData.skipLines = true;
      sGrp.add(shield);
    }
    sGrp.rotation.y = rot;
    root.add(sGrp);
  }
  box(root, pedestalTrim, 13.8, 1.1, 13.8, 0, 44.1, 0);
  box(root, bronzePlinth, 11.4, 1.5, 11.4, 0, 45.2, 0);

  // 3. 雕塑感自由女神像主体（Statue Sculpture, y = 46.7 ~ 93.0 m）
  const statueGroup = new THREE.Group();

  // A. 铜像底座与脚下断裂铁链（Broken Shackles, y = 46.7 ~ 47.9 m）
  box(statueGroup, copperDark, 9.4, 1.15, 9.4, 0, 46.7, 0);
  for (const [cx, cy, cz, rx, ry] of [
    [1.6, 47.95, 2.4, Math.PI / 3, 0.2],
    [2.5, 47.8, 2.8, 0.4, Math.PI / 4],
    [-1.8, 47.9, 2.2, Math.PI / 2.5, -0.5],
  ] as const) {
    const link = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.18, 6, 12), bronzePlinth);
    link.position.set(cx, cy, cz);
    link.rotation.set(rx, ry, 0);
    link.userData.skipLines = true;
    statueGroup.add(link);
  }

  // B. 连续参数化深褶古罗马长袍与斜披肩（y = 47.8 ~ 76.4 m）
  const robeMesh = new THREE.Mesh(createSculptedRobeGeometry(28.6), copperDay);
  robeMesh.position.set(0, 47.8, 0);
  robeMesh.userData.skipLines = true;
  statueGroup.add(robeMesh);

  // 柔和古典肩部披帛过渡（自然内嵌衔接长袍与双臂，无机械球关节感）
  for (const [sx, sy, sz] of [
    [-1.95, 73.8, 0.05],
    [1.92, 73.7, 0.08],
  ] as const) {
    const sh = new THREE.Mesh(new THREE.SphereGeometry(1.12, 14, 12), copperDay);
    sh.scale.set(1.15, 0.72, 1.02);
    sh.position.set(sx, sy, sz);
    sh.userData.skipLines = true;
    statueGroup.add(sh);
  }

  // C. 颈部、古典端庄面容与希腊卷曲发髻（y = 76.0 ~ 82.8 m）
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 1.15, 2.4, 14), copperDay);
  neck.position.set(-0.1, 77.2, 0.15);
  neck.userData.skipLines = true;
  statueGroup.add(neck);

  const head = new THREE.Mesh(new THREE.SphereGeometry(1.62, 16, 14), copperHighlight);
  head.scale.set(0.88, 1.16, 1.04);
  head.position.set(-0.1, 79.85, 0.25);
  head.userData.skipLines = true;
  statueGroup.add(head);

  const chignon = new THREE.Mesh(new THREE.SphereGeometry(1.12, 10, 10), copperDark);
  chignon.position.set(-0.1, 79.6, -1.18);
  chignon.userData.skipLines = true;
  statueGroup.add(chignon);

  for (const sx of [-0.95, 0.95]) {
    const hair = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.36, 2.8, 8), copperDark);
    hair.position.set(-0.1 + sx, 77.6, 0.18);
    hair.rotation.z = -sx * 0.2;
    hair.userData.skipLines = true;
    statueGroup.add(hair);
  }

  // D. 七芒星日芒王冠与 25 扇瞭望视窗（y = 80.7 ~ 85.4 m）
  const diadem = new THREE.Mesh(new THREE.CylinderGeometry(1.74, 1.66, 0.95, 20, 1, true), copperDay);
  diadem.position.set(-0.1, 81.25, 0.25);
  diadem.userData.skipLines = true;
  statueGroup.add(diadem);

  const windowBand = new THREE.Mesh(new THREE.CylinderGeometry(1.78, 1.78, 0.34, 25, 1, true), pedestalShadow);
  windowBand.position.set(-0.1, 81.18, 0.25);
  windowBand.userData.skipLines = true;
  statueGroup.add(windowBand);

  // 七道放射利芒（微仰向外放射，呼应实景七大洲七大洋剪影）
  for (const deg of [-75, -50, -25, 0, 25, 50, 75]) {
    const rad = (deg * Math.PI) / 180;
    const rayGeo = new THREE.ConeGeometry(0.3, 3.9, 4);
    rayGeo.rotateX(Math.PI / 2);
    const ray = new THREE.Mesh(rayGeo, copperHighlight);
    ray.position.set(-0.1 + Math.sin(rad) * 1.55, 81.8, 0.25 + Math.cos(rad) * 1.55);
    ray.rotation.y = rad;
    ray.rotation.x = -0.32;
    ray.userData.skipLines = true;
    statueGroup.add(ray);
  }

  // E. 左臂怀抱《独立宣言》法典石板（Tabula Ansata, +X 侧）
  const leftArmCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(2.5, 74.6, 0.1),
    new THREE.Vector3(3.2, 70.6, 0.7),
    new THREE.Vector3(2.6, 68.8, 2.0),
  ]);
  const leftArm = new THREE.Mesh(new THREE.TubeGeometry(leftArmCurve, 12, 0.82, 10, false), copperDay);
  leftArm.userData.skipLines = true;
  statueGroup.add(leftArm);

  const tablet = new THREE.Mesh(new THREE.BoxGeometry(2.05, 4.35, 0.56), copperHighlight);
  tablet.position.set(2.7, 70.9, 2.05);
  tablet.rotation.set(0.18, -0.42, -0.14);
  statueGroup.add(tablet);
  const tabletInset = new THREE.Mesh(new THREE.BoxGeometry(1.7, 3.85, 0.08), copperDark);
  tabletInset.position.set(2.63, 70.9, 2.34);
  tabletInset.rotation.set(0.18, -0.42, -0.14);
  tabletInset.userData.skipLines = true;
  statueGroup.add(tabletInset);

  // F. 右臂高擎 24K 镀金火炬（严格对照实景侧面剪影：右臂整体向前倾约 22°，火炬位于面部前方）
  const rightArmCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-2.05, 74.2, 0.2),
    new THREE.Vector3(-2.32, 79.4, 2.15),
    new THREE.Vector3(-2.4, 84.5, 4.25),
  ]);
  const rightArm = new THREE.Mesh(new THREE.TubeGeometry(rightArmCurve, 16, 0.82, 12, false), copperDay);
  rightArm.userData.skipLines = true;
  statueGroup.add(rightArm);

  // 贴合上臂自然垂坠的古典长袍袖管（同色铜绿，上收下垂自然衔接肩部与肘部）
  const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.42, 3.4, 14), copperDay);
  sleeve.position.set(-2.16, 76.05, 0.92);
  sleeve.rotation.set(0.36, 0, 0.05);
  sleeve.userData.skipLines = true;
  statueGroup.add(sleeve);

  const hand = new THREE.Mesh(new THREE.SphereGeometry(0.8, 10, 10), copperDay);
  hand.position.set(-2.4, 84.6, 4.25);
  hand.userData.skipLines = true;
  statueGroup.add(hand);

  // 火炬观光厅与 24K 镀金雕塑火炬总成（锚定于右拳前上方）
  const torchGroup = new THREE.Group();
  torchGroup.position.set(-2.4, 84.65, 4.45);
  torchGroup.rotation.x = 0.06; // 随手臂微前倾

  // 1. 拳下火炬下柄与底部球饰（Pommel，精准避开前倾前臂）
  const lowerHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.22, 1.55, 12), copperDark);
  lowerHandle.position.set(0, -0.95, 0.12);
  lowerHandle.rotation.x = -0.18;
  lowerHandle.userData.skipLines = true;
  torchGroup.add(lowerHandle);
  const pommel = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), copperHighlight);
  pommel.position.set(0, -1.75, 0.26);
  pommel.userData.skipLines = true;
  torchGroup.add(pommel);

  // 2. 拳上火炬立柱与一体化车削古典承托杯座（平滑线脚外展至观景台底，彻底杜绝尖刺毛刺）
  const cupPts = [
    new THREE.Vector2(0.46, 0.15),
    new THREE.Vector2(0.54, 0.55),
    new THREE.Vector2(0.66, 0.95),
    new THREE.Vector2(0.58, 1.15),
    new THREE.Vector2(0.76, 1.45),
    new THREE.Vector2(1.18, 1.85),
    new THREE.Vector2(1.62, 2.22),
    new THREE.Vector2(1.92, 2.42),
  ];
  const cupGeo = new THREE.LatheGeometry(cupPts, 24);
  const cupMesh = new THREE.Mesh(cupGeo, copperDay);
  cupMesh.userData.skipLines = true;
  torchGroup.add(cupMesh);

  const cupRing = new THREE.Mesh(new THREE.TorusGeometry(0.64, 0.08, 8, 20), copperHighlight);
  cupRing.rotation.x = Math.PI / 2;
  cupRing.position.set(0, 1.12, 0);
  cupRing.userData.skipLines = true;
  torchGroup.add(cupRing);

  // 3. 环形火炬观光厅露台与镂空护栏（Observation Gallery Deck & Balustrade）
  const galleryDeck = new THREE.Mesh(new THREE.CylinderGeometry(1.98, 1.88, 0.3, 20), copperHighlight);
  galleryDeck.position.set(0, 2.55, 0);
  galleryDeck.userData.skipLines = true;
  torchGroup.add(galleryDeck);

  const topRail = new THREE.Mesh(new THREE.TorusGeometry(1.92, 0.08, 8, 24), copperHighlight);
  topRail.rotation.x = Math.PI / 2;
  topRail.position.set(0, 3.38, 0);
  topRail.userData.skipLines = true;
  torchGroup.add(topRail);

  const midRail = new THREE.Mesh(new THREE.TorusGeometry(1.9, 0.055, 6, 24), copperDark);
  midRail.rotation.x = Math.PI / 2;
  midRail.position.set(0, 2.98, 0);
  midRail.userData.skipLines = true;
  torchGroup.add(midRail);

  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 0.78, 6), copperDark);
    post.position.set(Math.sin(a) * 1.9, 2.98, Math.cos(a) * 1.9);
    post.userData.skipLines = true;
    torchGroup.add(post);
  }

  // 4. 观光厅中心圆柱瞭望灯座（带 8 扇深凹观景窗格与顶部挑檐环）
  const lanternCore = new THREE.Mesh(new THREE.CylinderGeometry(1.06, 1.12, 1.65, 16), copperDay);
  lanternCore.position.set(0, 3.48, 0);
  lanternCore.userData.skipLines = true;
  torchGroup.add(lanternCore);

  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.92, 0.14), pedestalShadow);
    win.position.set(Math.sin(a) * 1.06, 3.55, Math.cos(a) * 1.06);
    win.rotation.y = a;
    win.userData.skipLines = true;
    torchGroup.add(win);
  }

  const flameCollar = new THREE.Mesh(new THREE.CylinderGeometry(1.28, 1.08, 0.34, 16), copperHighlight);
  flameCollar.position.set(0, 4.35, 0);
  flameCollar.userData.skipLines = true;
  torchGroup.add(flameCollar);

  // 5. 24K 纯金雕塑火舌（自火炬观光厅顶缘腾起）
  const flameMesh = new THREE.Mesh(createSculptedFlameGeometry(), torchGoldDay);
  flameMesh.position.set(0, 4.45, 0);
  flameMesh.userData.isTorchFlame = true;
  flameMesh.userData.skipLines = true;
  torchGroup.add(flameMesh);

  const flameCore = new THREE.Mesh(
    new THREE.SphereGeometry(0.68, 10, 10),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.88 }),
  );
  flameCore.position.set(0, 6.45, 0);
  flameCore.visible = false;
  flameCore.userData.skipLines = true;
  torchGroup.add(flameCore);

  const torchLight = new THREE.PointLight(0xffb833, 0.8, 70, 1.2);
  torchLight.position.set(0, 7.2, 0);
  torchLight.userData.isTorchLight = true;
  torchGroup.add(torchLight);

  statueGroup.add(torchGroup);

  root.add(statueGroup);

  // 皇冠 25 扇瞭望小窗夜间暖微光
  const crownWinMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    emissive: new THREE.Color(0xffe09a),
    emissiveIntensity: 0.0,
    roughness: 0.25,
  });
  for (let i = 0; i < 11; i++) {
    const a = -0.88 + (i / 10) * 1.76;
    const cw = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.26, 0.14), crownWinMat);
    cw.position.set(-0.1 + Math.sin(a) * 1.62, 81.18, 0.25 + Math.cos(a) * 1.62);
    cw.rotation.y = a;
    cw.userData.skipLines = true;
    statueGroup.add(cw);
  }

  // 底座与星形要塞定向暖白仰射光
  const statueTarget = new THREE.Object3D();
  statueTarget.position.set(0, 66, 0);
  root.add(statueTarget);
  const upSpots: THREE.SpotLight[] = [];
  for (const [ux, uy, uz] of [
    [-18, 18, 22],
    [18, 18, 22],
    [0, 18, -24],
  ] as const) {
    const sp = new THREE.SpotLight(0xfff1dc, 0, 145, 0.56, 0.55, 1.45);
    sp.position.set(ux, uy, uz);
    sp.target = statueTarget;
    root.add(sp);
    upSpots.push(sp);
  }

  // 4. 昼夜模式切换
  root.userData.setNightMode = (night: boolean) => {
    flameMesh.material = night ? torchGoldNight : torchGoldDay;
    flameCore.visible = night;
    torchLight.intensity = night ? 950 : 0.8;
    crownWinMat.emissiveIntensity = night ? 2.2 : 0.0;
    for (const spot of floodlights) spot.intensity = night ? 280 : 0;
    for (const up of upSpots) up.intensity = night ? 920 : 0;
  };

  return root;
}
