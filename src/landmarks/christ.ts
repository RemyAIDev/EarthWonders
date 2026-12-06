import * as THREE from "three";
import { type SurfaceKit } from "../surfaces";
import { stone, box } from "./_shared";

/**
 * 1024×1024 科科瓦多山救世基督像「岁月风化皂石（Weathered Soapstone Tesserae）」贴图：
 * 还原里约山顶九十余年热带风雨侵蚀后的温润灰褐石色、柔和雨水垂流渍痕、局部微苔褐斑与细腻微三角皂石肌理。
 */
function makeSoapstoneMaps(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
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

  // 沉稳温润的风化灰绿米石基色（彻底告别刺眼惨白）
  ctx.fillStyle = "#b8b5a7";
  ctx.fillRect(0, 0, w, h);
  btx.fillStyle = "#808080";
  btx.fillRect(0, 0, w, h);

  let seed = 1931;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // 1. 大尺度自然侵蚀云斑（暖褐矿物斑、湿润灰青斑与日晒浅石斑）
  for (let i = 0; i < 280; i++) {
    const px = rand() * w;
    const py = rand() * h;
    const rad = 32 + rand() * 115;
    const pick = rand();
    const grad = ctx.createRadialGradient(px, py, 0, px, py, rad);
    if (pick < 0.42) {
      grad.addColorStop(0, "rgba(92, 89, 78, 0.16)"); // 深风化灰褐侵蚀
    } else if (pick < 0.72) {
      grad.addColorStop(0, "rgba(104, 108, 92, 0.14)"); // 热带山雾微绿灰苔渍
    } else {
      grad.addColorStop(0, "rgba(208, 204, 192, 0.13)"); // 日晒浅皂石露白
    }
    grad.addColorStop(1, "rgba(184, 181, 167, 0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(px, py, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  // 2. 羽化边缘的热带雨水自然冲刷流痕（柔和漫流，绝无生硬矩形条）
  for (let i = 0; i < 65; i++) {
    const sx = rand() * w;
    const sy = rand() * h;
    const rx = 14 + rand() * 28;
    const ry = 90 + rand() * 220;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.scale(1, ry / rx);
    const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
    grad.addColorStop(0, "rgba(76, 74, 62, 0.15)");
    grad.addColorStop(0.55, "rgba(90, 88, 76, 0.07)");
    grad.addColorStop(1, "rgba(184, 181, 167, 0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 3. 极细腻的皂石小三角贴片微肌理（低对比，近看可见精致马赛克拼贴与微侵蚀凹凸）
  const step = 32;
  ctx.strokeStyle = "rgba(88, 85, 76, 0.11)";
  ctx.lineWidth = 1;
  btx.strokeStyle = "rgba(96, 96, 96, 0.28)";
  btx.lineWidth = 1;
  for (let y = 0; y < h; y += step) {
    for (let x = 0; x < w; x += step) {
      const shade = Math.round(182 + (rand() - 0.5) * 14);
      ctx.fillStyle = `rgba(${shade}, ${shade - 2}, ${shade - 10}, 0.22)`;
      ctx.fillRect(x, y, step, step);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + step, y + step);
      ctx.stroke();

      const bVal = Math.round(128 + (rand() - 0.5) * 26);
      btx.fillStyle = `rgb(${bVal},${bVal},${bVal})`;
      btx.fillRect(x + 1, y + 1, step - 2, step - 2);
      btx.beginPath();
      btx.moveTo(x, y);
      btx.lineTo(x + step, y + step);
      btx.stroke();
    }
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
 * 构建救世基督像下段「多立克柱式深槽长袍（Fluted Lower Tunic）」：
 * 严格还原实景下半身笔直深邃的 Art Deco 竖向柱槽衣褶。
 */
function createFlutedTunicGeometry(height: number): THREE.BufferGeometry {
  const geo = new THREE.CylinderGeometry(1, 1, height, 48, 10, false);
  geo.translate(0, height / 2, 0);
  const pos = geo.getAttribute("position");
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    if (Math.hypot(x, z) < 0.05) continue;
    const t = THREE.MathUtils.clamp(y / height, 0, 1);
    const ang = Math.atan2(z, x);
    const rx = THREE.MathUtils.lerp(2.62, 2.45, t);
    const rz = THREE.MathUtils.lerp(1.56, 1.44, t);
    const flute = Math.cos(ang * 18) * 0.16;
    pos.setX(i, Math.cos(ang) * (rx + flute));
    pos.setZ(i, Math.sin(ang) * (rz + flute * 0.85));
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/**
 * 构建救世基督像上段「Art Deco 雕塑披风与胸肩躯干（Sculpted Upper Mantle & Torso）」：
 * 挺拔修长的黄金比例体量（28.7 m 雕像主体），胸口对角大披风折带立体分明。
 */
function createArtDecoTorsoGeometry(height: number): THREE.BufferGeometry {
  const geo = new THREE.CylinderGeometry(1, 1, height, 48, 32, false);
  geo.translate(0, height / 2, 0);
  const pos = geo.getAttribute("position");

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    if (Math.hypot(x, z) < 0.05) continue;

    const t = THREE.MathUtils.clamp(y / height, 0, 1);
    const ang = Math.atan2(z, x);
    const cosA = Math.cos(ang);
    const sinA = Math.sin(ang);

    // 挺拔利落的 Art Deco 雕塑扁平胸背体量（彻底消除臃肿桶状鼓胸，与双袖厚度自然融为一体）
    let rx: number;
    let rz: number;
    if (t < 0.82) {
      const k = t / 0.82;
      rx = THREE.MathUtils.lerp(2.72, 2.95, k);
      rz = THREE.MathUtils.lerp(1.62, 1.46, k);
    } else if (t < 0.92) {
      const k = (t - 0.82) / 0.1;
      rx = THREE.MathUtils.lerp(2.95, 2.45, k);
      rz = THREE.MathUtils.lerp(1.46, 1.24, k);
    } else {
      const k = (t - 0.92) / 0.08;
      const dome = Math.cos(k * Math.PI * 0.5);
      rx = 0.86 + (2.45 - 0.86) * dome;
      rz = 0.82 + (1.24 - 0.82) * dome;
    }

    // 1. 实景标志性「连袖 U 形垂领披风折带」（自两肩袖口向胸下优雅垂坠的克制浅浮雕）
    const frontFactor = Math.max(0, sinA);
    const uDrapeTargetT = 0.72 + Math.pow(Math.abs(cosA), 1.6) * 0.14;
    const uDrape = Math.exp(-Math.pow((t - uDrapeTargetT) / 0.075, 2)) * 0.26 * frontFactor;

    // 2. 自右胸斜向左腰、与实景航拍一致的利落 Art Deco 垂褶（克制幅度，不显鼓胀）
    const diagPhase = t - 0.42 + cosA * 0.34;
    const diagFold = Math.exp(-Math.pow(diagPhase / 0.12, 2)) * 0.16 * frontFactor * (t < 0.7 ? 1 : 0);
    const vertFolds =
      (Math.sin(ang * 12) * 0.08 + Math.cos(ang * 6 - t * 1.4) * 0.07) *
      (1 - Math.max(0, (t - 0.78) / 0.22));

    // 下摆按实景左低右高利落斜切
    let ny = y;
    if (t < 0.12) {
      const hemWeight = 1 - t / 0.12;
      ny += cosA * 1.25 * hemWeight * (0.4 + 0.6 * frontFactor);
    }

    const shoulderFade = t > 0.88 ? Math.max(0, 1 - (t - 0.88) / 0.12) : 1;
    const rAdd = (uDrape + diagFold + vertFolds) * shoulderFade;

    pos.setX(i, cosA * (rx + rAdd * 0.75));
    pos.setY(i, ny);
    pos.setZ(i, sinA * (rz + rAdd));
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/**
 * 构建救世基督像「Art Deco 垂袖几何体（Sculpted Tapered Sleeve）」：
 * 与 28.7 m 挺拔身躯严格匹配（肩部 y = 34.8 m，翼展约 28.6 m）。
 */
function createArtDecoSleeveGeometry(side: -1 | 1): THREE.BufferGeometry {
  const segsX = 18;
  const segsY = 12;
  const startX = 1.45; // 深度内嵌衔接肩胸躯干，消除生硬接缝台阶
  const len = 10.8; // |x| 从 1.45 延展至 12.25 m
  const geo = new THREE.BoxGeometry(len, 1, 1, segsX, segsY, 6);
  const pos = geo.getAttribute("position");

  for (let i = 0; i < pos.count; i++) {
    const lx = pos.getX(i);
    const ly = pos.getY(i);
    const lz = pos.getZ(i);

    const u = THREE.MathUtils.clamp((side * lx + len / 2) / len, 0, 1);
    const v = ly + 0.5;

    // 肩部与躯干肩线平顺衔接，向腕部微微优雅下倾
    const topY = 34.62 - u * 0.48;
    const botY = 28.4 + Math.pow(u, 0.84) * 3.75;
    const wy = THREE.MathUtils.lerp(botY, topY, v);

    // 厚度精准匹配扁平胸背（肩部 ~2.55 m 全厚 -> 袖口 ~1.22 m），自然过渡无断层
    const baseThick =
      THREE.MathUtils.lerp(0.88, 2.52, Math.pow(v, 0.62)) * THREE.MathUtils.lerp(1.0, 0.52, u);
    const pleatWave = Math.sin(u * Math.PI * 8) * 0.11 * (1 - v * 0.5);
    const wz = lz * (baseThick + pleatWave);

    // 顶部平滑圆拱衔接肩臂
    const archY = v > 0.78 ? Math.cos(lz * Math.PI) * 0.24 * ((v - 0.78) / 0.22) : 0;

    pos.setX(i, side * (startX + u * len));
    pos.setY(i, wy + archY);
    pos.setZ(i, wz);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/**
 * 构建精确 1:8 古典英雄比例的救世基督像头部与中分波浪长发（高约 3.6 m）：
 * 缩小原偏大头身比，保持 Art Deco 慈悲低首俯瞰面庞与无缝发冠。
 */
function createChristHeadGroup(
  soap: THREE.MeshStandardMaterial,
  soapDark: THREE.MeshStandardMaterial,
  shadow: THREE.MeshStandardMaterial,
): THREE.Group {
  const headGroup = new THREE.Group();
  // 严格对照侧面实景图：头部前探并慈悲低首约 22°，颈部顺畅衔接
  headGroup.position.set(0, 37.1, 0.72);
  headGroup.rotation.x = 0.42;
  headGroup.scale.setScalar(0.76);

  // 1. 一体化雕塑颅面与收尖胡须下颌（将下颌与胡须自然融于同一网格，绝无分离圆球感）
  const skullGeo = new THREE.SphereGeometry(1.78, 30, 26);
  const pos = skullGeo.getAttribute("position");
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    x *= 0.78;
    y *= 1.18;
    z *= 0.96;
    if (z > 0.35 && y < -0.35) {
      // 顺滑收束的 Art Deco 尖圆胡须下颌轮廓（呼应实景侧面剪影）
      const k = Math.min(1, (-y - 0.35) / 1.75);
      x *= 1 - k * 0.34;
      y -= k * 0.55;
      z += k * 0.26 * Math.max(0, 1 - Math.abs(x) / 1.1);
    }
    if (z > 0.75 && y > 0.22 && y < 0.7) {
      z += 0.14;
    }
    if (z > 0.85 && y > -0.15 && y < 0.3 && Math.abs(x) > 0.2 && Math.abs(x) < 0.82) {
      z -= 0.13;
    }
    pos.setXYZ(i, x, y, z);
  }
  pos.needsUpdate = true;
  skullGeo.computeVertexNormals();
  const skull = new THREE.Mesh(skullGeo, soap);
  skull.userData.skipLines = true;
  headGroup.add(skull);

  // 实心雕塑鼻梁（无缝嵌合面部，告别空心环缝）
  const nose = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.22, 0.92, 6), soap);
  nose.scale.set(0.85, 1.0, 1.35);
  nose.position.set(0, 0.06, 1.62);
  nose.rotation.x = -0.22;
  nose.userData.skipLines = true;
  headGroup.add(nose);

  // 柔和上唇胡须线条
  const stacheCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.54, -0.84, 1.42),
    new THREE.Vector3(-0.22, -0.7, 1.66),
    new THREE.Vector3(0, -0.66, 1.72),
    new THREE.Vector3(0.22, -0.7, 1.66),
    new THREE.Vector3(0.54, -0.84, 1.42),
  ]);
  const stache = new THREE.Mesh(new THREE.TubeGeometry(stacheCurve, 12, 0.11, 8, false), soapDark);
  stache.userData.skipLines = true;
  headGroup.add(stache);

  // 2. 实景标志性「单网格一体化后披长发斗篷（Seamless Swept-Back Hair Hood）」：
  // 完整对照侧面实景图：单一连续网格自圆润颅顶顺滑向后下延展融入肩背，彻底消除圆柱台阶与贴管断层
  const hoodGeo = new THREE.SphereGeometry(1.94, 32, 26);
  const hPos = hoodGeo.getAttribute("position");
  for (let i = 0; i < hPos.count; i++) {
    let x = hPos.getX(i);
    let y = hPos.getY(i);
    let z = hPos.getZ(i);
    x *= 0.88;
    y *= 1.1;
    z *= 1.02;
    // 前额/脸庞区域内收退让，露出端庄面部；后脑与双侧耳后顺滑向下后方拉伸成厚重披肩发瀑
    if (z > 0.45 && y < 1.35) {
      const faceMask = Math.min(1, (z - 0.45) / 1.1) * Math.min(1, (1.35 - y) / 1.4);
      z -= faceMask * 0.95;
    }
    if (y < 0.2 && z < 0.55) {
      const backWeight = Math.min(1, (0.55 - z) / 1.6);
      const downK = Math.min(1, (0.2 - y) / 2.2);
      // 顺滑向下拉长至肩背，并随低首角度向后柔和外展
      y -= downK * backWeight * 2.15;
      z -= downK * backWeight * 0.88;
      x *= 1 + downK * backWeight * 0.24;
    }
    hPos.setXYZ(i, x, y, z);
  }
  hPos.needsUpdate = true;
  hoodGeo.computeVertexNormals();
  const hairHood = new THREE.Mesh(hoodGeo, soapDark);
  hairHood.position.set(0, 0.15, -0.22);
  hairHood.userData.skipLines = true;
  headGroup.add(hairHood);

  for (const side of [-1, 1] as const) {

    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.13, 0.2), soap);
    brow.position.set(side * 0.46, 0.44, 1.62);
    brow.rotation.z = side * -0.12;
    brow.userData.skipLines = true;
    headGroup.add(brow);

    const eyeShadow = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), shadow);
    eyeShadow.scale.set(1.45, 0.38, 0.36);
    eyeShadow.position.set(side * 0.46, 0.2, 1.6);
    eyeShadow.userData.skipLines = true;
    headGroup.add(eyeShadow);
  }

  return headGroup;
}

/**
 * 构建精准校准姿态的「救世基督降福圣手」：
 * 掌心自然向前微倾（迎向里约城与世人），五指舒展修长并带自然柔和微弯，拇指斜向前上方张开。
 */
function createBlessingHand(side: -1 | 1, soap: THREE.MeshStandardMaterial): THREE.Group {
  const handGroup = new THREE.Group();
  // 紧密衔接手腕，无拼接缝隙
  handGroup.position.set(side * 13.18, 33.8, 0.05);
  handGroup.rotation.set(0.12, side * 0.06, side * -0.04);

  // 饱满雕塑感掌体（对照实景特写：端庄厚实、自然圆润）
  const palmGeo = new THREE.SphereGeometry(0.68, 16, 12);
  const palm = new THREE.Mesh(palmGeo, soap);
  palm.scale.set(1.22, 0.88, 0.42);
  palm.position.set(side * 0.42, 0, 0);
  palm.userData.skipLines = true;
  handGroup.add(palm);

  // 四指紧密并拢、平直舒展并向掌心方向微微柔和内扣（完全还原实景特写降福手势）
  const fingerSpecs = [
    { y: 0.3, len: 1.12, thick: 0.125 },
    { y: 0.1, len: 1.24, thick: 0.13 },
    { y: -0.1, len: 1.15, thick: 0.125 },
    { y: -0.29, len: 0.94, thick: 0.115 },
  ];
  for (const fc of fingerSpecs) {
    const fCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.82, fc.y, 0.0),
      new THREE.Vector3(side * (0.82 + fc.len * 0.55), fc.y - 0.02, 0.1),
      new THREE.Vector3(side * (0.82 + fc.len), fc.y - 0.06, 0.24),
    ]);
    const finger = new THREE.Mesh(new THREE.TubeGeometry(fCurve, 10, fc.thick, 8, false), soap);
    finger.userData.skipLines = true;
    handGroup.add(finger);

    const tip = new THREE.Mesh(new THREE.SphereGeometry(fc.thick * 0.96, 8, 6), soap);
    tip.position.set(side * (0.82 + fc.len), fc.y - 0.06, 0.24);
    tip.userData.skipLines = true;
    handGroup.add(tip);
  }

  // 拇指轻靠于食指上方自然微曲（不再大角度上翘）
  const thumbCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(side * 0.22, 0.36, 0.08),
    new THREE.Vector3(side * 0.62, 0.54, 0.22),
    new THREE.Vector3(side * 1.02, 0.52, 0.32),
  ]);
  const thumb = new THREE.Mesh(new THREE.TubeGeometry(thumbCurve, 8, 0.135, 8, false), soap);
  thumb.userData.skipLines = true;
  handGroup.add(thumb);

  const thumbTip = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), soap);
  thumbTip.position.set(side * 1.02, 0.52, 0.32);
  thumbTip.userData.skipLines = true;
  handGroup.add(thumbTip);

  return handGroup;
}

/**
 * 里约热内卢救世基督像（Christ the Redeemer · 巴西科科瓦多山）
 * 严格按实景 30 m 雕像 / 8 m 深灰礼拜堂基座的真实英雄比例重构：
 * - 岁月侵蚀温润风化皂石贴图（雨水流痕 + 微苔褐斑 + 细腻微三角马赛克）
 * - 紧凑克制的科科瓦多山顶弧形观景露台、正面阶梯与深炭灰八角礼拜堂基座
 * - 1:8 古典比例慈悲低首头部、18 槽柱式下袍、Art Deco 胸前对角大披风、凌厉垂袖与校准姿态降福圣手
 */
export function createChrist(_kit: SurfaceKit) {
  const root = new THREE.Group();
  root.name = "ChristTheRedeemer";

  const { map: soapMap, bumpMap: soapBump } = makeSoapstoneMaps();

  const soap = new THREE.MeshStandardMaterial({
    map: soapMap,
    bumpMap: soapBump,
    bumpScale: 0.45,
    color: 0xc8c5b8, // 温润岁月风化石灰调（非刺眼纯白）
    roughness: 0.76,
    metalness: 0.02,
  });
  soap.userData.metersPerTile = 8.5;

  const soapDark = new THREE.MeshStandardMaterial({
    map: soapMap,
    bumpMap: soapBump,
    bumpScale: 0.42,
    color: 0xaeaba0,
    roughness: 0.82,
    metalness: 0.02,
  });
  soapDark.userData.metersPerTile = 8.5;

  const shadow = stone(0x7c796f, 0.9);
  const darkPedestal = stone(0x282724, 0.8, 0.08);
  const darkPedTrim = stone(0x3e3c38, 0.76, 0.08);
  const plazaStone = stone(0xa8a397, 0.86);
  const parapetStone = stone(0xbdb8ac, 0.82);
  const rock = stone(0x5c5951, 0.94);

  // =========================================================================
  // 1. 紧凑比例的科科瓦多山顶岩基、弧形观景平台与正面礼仪阶梯（y = 0 ~ 4.4 m）
  // =========================================================================
  const mountainBase = new THREE.Mesh(new THREE.CylinderGeometry(16.8, 21.5, 2.8, 16), rock);
  mountainBase.position.set(0, 1.4, 0);
  mountainBase.userData.skipLines = true;
  root.add(mountainBase);

  const plazaCyl = new THREE.Mesh(new THREE.CylinderGeometry(13.8, 14.4, 1.6, 28), plazaStone);
  plazaCyl.position.set(0, 3.6, 0);
  root.add(plazaCyl);

  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    if (Math.cos(a) > 0.88) continue;
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.36, 1.0, 0.36), parapetStone);
    post.position.set(Math.sin(a) * 13.4, 4.9, Math.cos(a) * 13.4);
    post.rotation.y = a;
    post.userData.skipLines = true;
    root.add(post);

    const aMid = a + Math.PI / 24;
    if (Math.cos(aMid) <= 0.88) {
      const seg = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.82, 0.24), parapetStone);
      seg.position.set(Math.sin(aMid) * 13.4, 4.82, Math.cos(aMid) * 13.4);
      seg.rotation.y = aMid;
      seg.userData.skipLines = true;
      root.add(seg);
    }
  }

  for (let s = 0; s < 7; s++) {
    const sy = 4.25 - s * 0.4;
    const sz = 13.4 + s * 1.05;
    box(root, plazaStone, 6.2, 0.44, 1.15, 0, sy - 0.44, sz);
  }
  box(root, plazaStone, 7.2, 1.5, 3.8, 0, 0.3, 21.8);
  for (const sx of [-3.3, 3.3]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.2, 9.2), parapetStone);
    rail.position.set(sx, 3.6, 17.0);
    rail.rotation.x = 0.34;
    root.add(rail);
  }

  // =========================================================================
  // 2. 精准缩小的深炭灰八角切角礼拜堂基座（y = 4.4 ~ 11.8 m，高 7.4 m，宽 9.4 m）
  // =========================================================================
  const pedGeo = new THREE.CylinderGeometry(4.55, 4.95, 6.4, 8);
  pedGeo.rotateY(Math.PI / 8);
  const pedMesh = new THREE.Mesh(pedGeo, darkPedestal);
  pedMesh.position.set(0, 7.6, 0);
  root.add(pedMesh);

  const pedFootGeo = new THREE.CylinderGeometry(5.15, 5.35, 0.65, 8);
  pedFootGeo.rotateY(Math.PI / 8);
  const pedFoot = new THREE.Mesh(pedFootGeo, darkPedTrim);
  pedFoot.position.set(0, 4.72, 0);
  root.add(pedFoot);

  const pedCapGeo = new THREE.CylinderGeometry(4.95, 4.7, 0.6, 8);
  pedCapGeo.rotateY(Math.PI / 8);
  const pedCap = new THREE.Mesh(pedCapGeo, darkPedTrim);
  pedCap.position.set(0, 11.1, 0);
  root.add(pedCap);

  // 雕像脚下双层风化皂石台座（y = 11.4 ~ 12.2 m）
  box(root, soapDark, 6.6, 0.45, 5.4, 0, 11.4, 0);
  box(root, soap, 5.6, 0.38, 4.6, 0, 11.85, 0);

  // 后侧圣母小堂深凹入口 & 正面简洁铜牌
  box(root, darkPedTrim, 2.8, 3.8, 0.55, 0, 4.7, -4.6);
  box(root, stone(0x161412, 0.96), 1.9, 3.1, 0.35, 0, 4.7, -4.78);
  box(root, darkPedTrim, 2.7, 1.65, 0.18, 0, 7.2, 4.5);

  // =========================================================================
  // 3. 救世基督像雕塑本体（y = 12.2 ~ 39.2 m，雕像高 27 m，与底座形成 3.7:1 真实英雄比例）
  // =========================================================================
  // A. 下段 18 槽多立克柱式长袍（y = 12.2 ~ 22.0 m）
  const lowerTunic = new THREE.Mesh(createFlutedTunicGeometry(9.8), soap);
  lowerTunic.position.set(0, 12.2, 0);
  lowerTunic.userData.skipLines = true;
  root.add(lowerTunic);

  for (const fx of [-0.95, 0.95]) {
    const foot = new THREE.Mesh(new THREE.SphereGeometry(0.62, 10, 8), soap);
    foot.scale.set(0.85, 0.52, 1.5);
    foot.position.set(fx, 12.42, 1.38);
    foot.userData.skipLines = true;
    root.add(foot);
  }

  // B. 上段 Art Deco 对角大披风与胸肩躯干（微前倾 2°，营造慈悲俯瞰姿态）
  const upperTorso = new THREE.Mesh(createArtDecoTorsoGeometry(15.2), soap);
  upperTorso.position.set(0, 20.4, 0);
  upperTorso.rotation.x = 0.035;
  upperTorso.userData.skipLines = true;
  root.add(upperTorso);

  // 胸口上方圣心浅浮雕（精准贴合扁平胸面）
  const heart = new THREE.Mesh(new THREE.SphereGeometry(0.46, 12, 10), soapDark);
  heart.scale.set(0.92, 1.15, 0.34);
  heart.position.set(0, 32.35, 1.82);
  heart.userData.skipLines = true;
  root.add(heart);



  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 1.05, 2.5, 16), soap);
  neck.position.set(0, 35.62, 0.52);
  neck.rotation.x = 0.32;
  neck.userData.skipLines = true;
  root.add(neck);

  // C. 左右 Art Deco 垂袖、前臂与降福圣手（以肩部为轴微微向前合拢 ~7°、微下垂，呈现温柔拥抱世人的怀抱感）
  for (const side of [-1, 1] as const) {
    const armPivot = new THREE.Group();
    const pivotX = side * 2.25;
    const pivotY = 34.2;
    armPivot.position.set(pivotX, pivotY, 0.32);
    // side=+1 (+X 臂) 绕 Y 负旋转向 +Z 前拥；side=-1 (-X 臂) 绕 Y 正旋转向 +Z 前拥
    armPivot.rotation.set(0.03, side * -0.125, side * -0.025);

    const sleeveGeo = createArtDecoSleeveGeometry(side);
    sleeveGeo.translate(-pivotX, -pivotY, 0);
    const sleeveMesh = new THREE.Mesh(sleeveGeo, soap);
    sleeveMesh.userData.skipLines = true;
    armPivot.add(sleeveMesh);

    const cuffRim = new THREE.Mesh(new THREE.BoxGeometry(0.3, 2.28, 1.12), soapDark);
    cuffRim.position.set(side * 12.2 - pivotX, 33.12 - pivotY, 0);
    cuffRim.userData.skipLines = true;
    armPivot.add(cuffRim);

    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.54, 1.25, 14), soap);
    forearm.rotation.z = side * (Math.PI / 2);
    forearm.position.set(side * 12.72 - pivotX, 33.82 - pivotY, 0.04);
    forearm.userData.skipLines = true;
    armPivot.add(forearm);

    const hand = createBlessingHand(side, soap);
    hand.position.x -= pivotX;
    hand.position.y -= pivotY;
    armPivot.add(hand);

    root.add(armPivot);
  }

  // D. 1:8 英雄比例慈悲低首头部与波浪长发
  root.add(createChristHeadGroup(soap, soapDark, shadow));

  // =========================================================================
  // 4. 科科瓦多山顶标志性夜间投光灯、圣母小堂暖光与露台地灯
  // =========================================================================
  const chapelGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfde68a,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.0,
    roughness: 0.3,
  });
  const chapelPane = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.7, 0.18), chapelGlowMat);
  chapelPane.position.set(0, 6.2, -4.92);
  chapelPane.userData.skipLines = true;
  root.add(chapelPane);

  const uplightLensMat = new THREE.MeshStandardMaterial({
    color: 0xfffbeb,
    emissive: 0xffd27d,
    emissiveIntensity: 0.0,
    roughness: 0.2,
  });
  for (const [ux, uz] of [
    [-3.1, 2.8],
    [3.1, 2.8],
    [-3.1, -2.8],
    [3.1, -2.8],
  ] as const) {
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.18, 10), uplightLensMat);
    lens.position.set(ux, 11.45, uz);
    lens.userData.skipLines = true;
    root.add(lens);
  }

  const statueTarget = new THREE.Object3D();
  statueTarget.position.set(0, 31, 0);
  root.add(statueTarget);

  const upSpotL = new THREE.SpotLight(0xffe9c7, 0, 95, 0.58, 0.6, 1.6);
  upSpotL.position.set(-10, 12.2, 10);
  upSpotL.target = statueTarget;

  const upSpotR = new THREE.SpotLight(0xffe9c7, 0, 95, 0.58, 0.6, 1.6);
  upSpotR.position.set(10, 12.2, 10);
  upSpotR.target = statueTarget;

  const backRim = new THREE.PointLight(0x9fbce0, 0, 85, 1.75);
  backRim.position.set(0, 30, -18);
  const chapelLight = new THREE.PointLight(0xffc980, 0, 36, 1.8);
  chapelLight.position.set(0, 7.2, -9);
  root.add(upSpotL, upSpotR, backRim, chapelLight);

  root.userData.setNightMode = (isNight: boolean) => {
    upSpotL.intensity = isNight ? 360 : 0.0;
    upSpotR.intensity = isNight ? 360 : 0.0;
    backRim.intensity = isNight ? 130 : 0.0;
    chapelLight.intensity = isNight ? 55 : 0.0;
    chapelGlowMat.emissiveIntensity = isNight ? 0.65 : 0.0;
    uplightLensMat.emissiveIntensity = isNight ? 1.15 : 0.0;
    soap.emissive.setHex(isNight ? 0x262018 : 0x000000);
    soap.emissiveIntensity = isNight ? 0.06 : 0.0;
    soapDark.emissive.setHex(0x000000);
    soapDark.emissiveIntensity = 0.0;
    rock.emissive.setHex(0x000000);
    rock.emissiveIntensity = 0.0;
  };

  return root;
}
