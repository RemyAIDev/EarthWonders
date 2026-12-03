import * as THREE from "three";
import { type SurfaceKit } from "../surfaces";
import { box, cyl } from "./_shared";

/**
 * 程序化生成拉诺拉拉库（Rano Raraku）风化火山凝灰岩纹理
 */
function makeVolcanicTuffTexture(warmTint: boolean): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const cv = document.createElement("canvas");
  cv.width = 256;
  cv.height = 256;
  const ctx = cv.getContext("2d");
  if (!ctx) return null;

  ctx.fillStyle = warmTint ? "#b7a78e" : "#9f947f";
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 650; i++) {
    const x = (i * 97 + 13) % 256;
    const y = (i * 151 + 29) % 256;
    const r = 1 + (i % 4);
    if (i % 7 === 0) {
      ctx.fillStyle = "rgba(186, 166, 118, 0.34)";
    } else if (i % 3 === 0) {
      ctx.fillStyle = "rgba(72, 65, 56, 0.22)";
    } else {
      ctx.fillStyle = "rgba(224, 214, 195, 0.22)";
    }
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 程序化生成阿胡玄武岩干砌石台纹理
 */
function makeBasaltMasonryTexture(): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const cv = document.createElement("canvas");
  cv.width = 512;
  cv.height = 128;
  const ctx = cv.getContext("2d");
  if (!ctx) return null;

  ctx.fillStyle = "#504c45";
  ctx.fillRect(0, 0, 512, 128);

  const rows = 3;
  const rh = 128 / rows;
  for (let r = 0; r < rows; r++) {
    let x = -(r % 2) * 28;
    let idx = 0;
    while (x < 512) {
      const bw = 48 + ((r * 19 + idx * 31) % 30);
      const shade = 92 + ((r * 23 + idx * 17) % 26);
      ctx.fillStyle = `rgb(${shade + 6},${shade + 2},${shade - 6})`;
      ctx.fillRect(x + 2, r * rh + 2, bw - 4, rh - 4);
      x += bw;
      idx++;
    }
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(5, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 复活节岛摩艾石像群（Ahu Tongariki）整石一体雕塑版：
 * - 还原真实火山凝灰岩整石雕凿感：躯干、微前倾的粗壮颈部与长方形巨头连成一体（单块连续 ExtrudeGeometry 侧影 + 圆浑肩腹），绝无“身体上硬堆一颗头”的割裂感
 * - 黄金头身比例：头部占总高 ~40%、头宽约为肩宽的 ~68%，粗厚颈部自锁骨斜向前上方托起前探方下颌
 * - 精准雕刻平直前挑厚眉脊、深陷阴影眼窝、细长微凹高鼻梁、底端外展卷曲鼻翼、低位紧抿薄唇与高耸扁耳
 * - 低矮贴地 1.6 m 玄武岩 Ahu 石台 + 15 座紧凑肩并肩排布的摩艾（含第 11 号红火山渣发髻 Pukao）
 */
export function createMoaiTongariki(_kit: SurfaceKit): THREE.Group {
  const root = new THREE.Group();

  const tuffTexA = makeVolcanicTuffTexture(false);
  const tuffTexB = makeVolcanicTuffTexture(true);
  const basaltTex = makeBasaltMasonryTexture();

  const tuffMat = new THREE.MeshStandardMaterial({
    color: tuffTexA ? 0xffffff : 0x9f947f,
    map: tuffTexA,
    roughness: 0.9,
    metalness: 0.03,
  });
  const tuffWarmMat = new THREE.MeshStandardMaterial({
    color: tuffTexB ? 0xffffff : 0xb7a78e,
    map: tuffTexB,
    roughness: 0.88,
    metalness: 0.03,
  });
  const eyeSocketMat = new THREE.MeshStandardMaterial({
    color: 0x352f27,
    roughness: 0.96,
  });
  const basaltMat = new THREE.MeshStandardMaterial({
    color: basaltTex ? 0xffffff : 0x6a655c,
    map: basaltTex,
    roughness: 0.92,
    metalness: 0.04,
  });
  const scoriaRedMat = new THREE.MeshStandardMaterial({
    color: 0x9e4330,
    roughness: 0.9,
    metalness: 0.03,
  });
  const pebbleMat = new THREE.MeshStandardMaterial({
    color: 0x7c7669,
    roughness: 0.96,
  });

  // 1. 低矮贴地 Ahu 祭祀石台（高 1.6 m、宽 4.6 m、长 68 m）
  const platformTopY = 1.6;
  const mainAhu = new THREE.Mesh(new THREE.BoxGeometry(4.6, platformTopY, 68), basaltMat);
  mainAhu.position.set(0, platformTopY / 2, 0);
  mainAhu.userData.keepUv = true;
  root.add(mainAhu);

  for (const sz of [-1, 1]) {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.95, 13), basaltMat);
    wing.position.set(0.2, 0.475, sz * 40.5);
    wing.userData.keepUv = true;
    root.add(wing);
  }
  const apron = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.28, 66), pebbleMat);
  apron.position.set(5.2, 0.36, 0);
  apron.rotation.z = -0.1;
  root.add(apron);

  // 2. 整石一体摩艾主轮廓 ExtrudeGeometry（归一化总高 10.0 单位，面向 +X）：
  //    背部自腰底至后脑形成一整面微微前倾的连续石背，前侧由圆腹 -> 胸膛 -> 前倾粗颈 -> 锐利前探下颌 -> 面颊 -> 额顶一气呵成！
  const monolithProfile = new THREE.Shape();
  monolithProfile.moveTo(-0.88, 0.0);    // 底部后背
  monolithProfile.lineTo(0.92, 0.0);     // 底部前腹
  monolithProfile.lineTo(1.02, 1.8);     // 微凸圆腹
  monolithProfile.lineTo(0.86, 4.4);     // 胸膛上收
  monolithProfile.lineTo(0.68, 5.15);    // 锁骨与粗颈根部（微微向内收）
  monolithProfile.lineTo(0.86, 5.95);    // 粗壮前倾颈部顺势托起下颌底（+X 前倾！）
  monolithProfile.lineTo(1.16, 6.18);    // 硬朗前探方下颌底缘
  monolithProfile.lineTo(1.06, 6.72);    // 下巴与唇面
  monolithProfile.lineTo(0.94, 7.2);     // 脸颊平面
  monolithProfile.lineTo(0.86, 8.75);    // 眼窝凹面
  monolithProfile.lineTo(0.98, 9.65);    // 微微后倾高额头
  monolithProfile.lineTo(-0.14, 10.0);   // 平直微斜头顶
  monolithProfile.lineTo(-0.56, 9.2);    // 后脑斜收
  monolithProfile.lineTo(-0.64, 6.2);    // 颈背与躯干连成一体连续石面
  monolithProfile.lineTo(-0.88, 0.0);
  monolithProfile.closePath();

  // 头身一体核心宽度 1.34（加倒角 ~1.58，相对肩宽 ~2.32 约占 68%，饱满而不笨重！）
  const monolithGeo = new THREE.ExtrudeGeometry(monolithProfile, {
    depth: 1.32,
    bevelEnabled: true,
    bevelThickness: 0.14,
    bevelSize: 0.12,
    bevelSegments: 2,
  });
  monolithGeo.translate(0, 0, -0.66);

  // 3. 构建单座整石一体摩艾石像
  const buildMoai = (height: number, widthScale: number, hasPukao: boolean, warmStone: boolean) => {
    const g = new THREE.Group();
    const mat = warmStone ? tuffWarmMat : tuffMat;
    const h = height;
    const w = widthScale;
    const sy = h / 10.0; // 将 10 单位归一化轮廓缩放至真实米高

    // 3.1 整石一体主石身（躯干 + 前倾粗颈 + 巨头完全连为一块！）
    const core = new THREE.Mesh(monolithGeo, mat);
    core.scale.set(w * 0.88, sy, w * 0.96);
    core.userData.keepUv = true;
    g.add(core);

    // 3.2 两侧浑厚肩胛与躯干侧腹（自然包裹躯干下半段 y = 0 ~ 5.25，向粗颈平顺斜收）
    const shoulderH = 5.25 * sy;
    const shoulderPts = [
      new THREE.Vector2(1.16 * w, 0),
      new THREE.Vector2(1.22 * w, shoulderH * 0.35),
      new THREE.Vector2(1.15 * w, shoulderH * 0.78),
      new THREE.Vector2(0.86 * w, shoulderH),
    ];
    const sideMass = new THREE.Mesh(new THREE.LatheGeometry(shoulderPts, 14), mat);
    sideMass.scale.set(0.68, 1.0, 1.04);
    sideMass.position.set(0.02 * w, 0, 0);
    sideMass.userData.keepUv = true;
    g.add(sideMass);

    // 贴身雕刻上臂与伸向圆腹的修长前臂/手指
    for (const sz of [-1, 1]) {
      box(g, mat, 0.38 * w, 3.6 * sy, 0.3 * w, 0.08 * w, 0.9 * sy, sz * 1.18 * w);
      box(g, mat, 0.24 * w, 0.42 * sy, 0.9 * w, 0.78 * w, 0.95 * sy, sz * 0.56 * w);
    }

    // 3.3 一体化巨头上的标志性摩艾五官（全部精确定位在归一化 y ∈ [6.18, 10.0] 头部区间）
    // 平直前挑厚眉脊（横贯额头下缘，遮蔽眼窝）
    box(g, mat, 0.48 * w, 0.34 * sy, 1.48 * w, 0.92 * w, 8.85 * sy, 0);

    // 眉脊正下方深陷眼窝阴影
    for (const sz of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.22 * w, 8, 6), eyeSocketMat);
      eye.scale.set(0.55, 0.72, 1.25);
      eye.position.set(0.86 * w, 8.66 * sy, sz * 0.38 * w);
      eye.userData.skipLines = true;
      g.add(eye);
    }

    // 经典细长微凹高鼻梁（自眉心向下斜伸至宽鼻翼）
    const noseBridge = new THREE.Mesh(new THREE.CylinderGeometry(0.14 * w, 0.25 * w, 1.55 * sy, 6), mat);
    noseBridge.scale.set(1.3, 1.0, 0.88);
    noseBridge.position.set(1.02 * w, 8.05 * sy, 0);
    noseBridge.rotation.z = 0.14;
    g.add(noseBridge);

    // 鼻底外展卷曲鼻翼
    box(g, mat, 0.34 * w, 0.28 * sy, 0.76 * w, 1.1 * w, 7.22 * sy, 0);
    for (const sz of [-1, 1]) {
      const nostril = new THREE.Mesh(new THREE.SphereGeometry(0.16 * w, 8, 6), mat);
      nostril.scale.set(0.9, 0.85, 0.8);
      nostril.position.set(1.05 * w, 7.3 * sy, sz * 0.34 * w);
      g.add(nostril);
    }

    // 低位紧抿凸出薄唇与唇缝阴影
    box(g, mat, 0.26 * w, 0.18 * sy, 0.68 * w, 0.98 * w, 6.68 * sy, 0);
    box(g, eyeSocketMat, 0.08 * w, 0.06 * sy, 0.58 * w, 1.05 * w, 6.66 * sy, 0);

    // 细长扁平矩形垂耳（贴于头颅两侧）
    for (const sz of [-1, 1]) {
      box(g, mat, 0.26 * w, 1.35 * sy, 0.14 * w, 0.12 * w, 7.25 * sy, sz * 0.74 * w);
    }

    // 普纳保红火山渣发髻（Pukao）
    if (hasPukao) {
      cyl(g, scoriaRedMat, 0.92 * w, 1.04 * w, 1.28 * w, 0.28 * w, h + 0.02, 0, 14);
      cyl(g, scoriaRedMat, 0.44 * w, 0.56 * w, 0.42 * w, 0.28 * w, h + 1.28 * w, 0, 10);
    }

    return g;
  };

  // 4. 15 座紧凑肩并肩排布的摩艾（含 8.8 m 主像与第 11 号红顶髻像）
  const moaiSpecs: Array<{ z: number; h: number; w: number; pukao: boolean; warm: boolean; yaw: number }> = [
    { z: -29.8, h: 5.9, w: 0.88, pukao: false, warm: false, yaw: 0.04 },
    { z: -25.6, h: 6.7, w: 0.94, pukao: false, warm: true, yaw: -0.02 },
    { z: -21.2, h: 7.4, w: 0.98, pukao: false, warm: false, yaw: 0.02 },
    { z: -17.0, h: 6.4, w: 0.9, pukao: false, warm: false, yaw: -0.03 },
    { z: -12.6, h: 7.9, w: 1.04, pukao: false, warm: true, yaw: 0.02 },
    { z: -8.3, h: 7.0, w: 0.96, pukao: false, warm: false, yaw: 0.0 },
    { z: -3.8, h: 8.8, w: 1.12, pukao: false, warm: true, yaw: -0.02 },
    { z: 0.7, h: 7.5, w: 0.98, pukao: false, warm: false, yaw: 0.02 },
    { z: 4.9, h: 6.8, w: 0.94, pukao: false, warm: true, yaw: -0.01 },
    { z: 9.1, h: 7.2, w: 0.96, pukao: false, warm: false, yaw: 0.03 },
    { z: 13.4, h: 7.1, w: 0.98, pukao: true, warm: true, yaw: 0.0 },
    { z: 17.7, h: 6.4, w: 0.92, pukao: false, warm: false, yaw: -0.02 },
    { z: 21.8, h: 6.2, w: 0.9, pukao: false, warm: true, yaw: 0.01 },
    { z: 25.9, h: 6.7, w: 0.94, pukao: false, warm: false, yaw: -0.03 },
    { z: 30.0, h: 5.8, w: 0.86, pukao: false, warm: true, yaw: 0.03 },
  ];

  for (const spec of moaiSpecs) {
    const m = buildMoai(spec.h, spec.w, spec.pukao, spec.warm);
    m.position.set(0, platformTopY, spec.z);
    m.rotation.y = spec.yaw;
    root.add(m);
  }

  // 前方散落红岩发髻与孤立旅行摩艾
  cyl(root, scoriaRedMat, 0.9, 1.02, 1.25, 18, 0, -15, 12);
  cyl(root, scoriaRedMat, 0.82, 0.94, 1.15, 22, 0, 19, 12);
  const loneMoai = buildMoai(5.4, 0.86, false, true);
  loneMoai.position.set(30, 0, -24);
  loneMoai.rotation.y = -0.35;
  root.add(loneMoai);

  // 5. 夜间南太平洋星空低角度暖琥珀考古照明
  const uplightPodMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xffa726,
    emissiveIntensity: 0.0,
    roughness: 0.25,
  });
  for (const lz of [-26, -13, 0, 13, 26]) {
    const pod = new THREE.Mesh(new THREE.SphereGeometry(0.36, 8, 6), uplightPodMat);
    pod.position.set(5.4, 0.55, lz);
    pod.userData.skipLines = true;
    root.add(pod);
  }

  const warmSouth = new THREE.PointLight(0xd9b88c, 0, 65, 1.75);
  warmSouth.position.set(14, 8, -20);
  const warmCenter = new THREE.PointLight(0xe0c49a, 0, 65, 1.75);
  warmCenter.position.set(14, 9, 0);
  const warmNorth = new THREE.PointLight(0xd9b88c, 0, 65, 1.75);
  warmNorth.position.set(14, 8, 20);
  const oceanMoonRim = new THREE.PointLight(0x8eaac7, 0, 90, 1.75);
  oceanMoonRim.position.set(-18, 15, 0);
  root.add(warmSouth, warmCenter, warmNorth, oceanMoonRim);

  root.userData.setNightMode = (isNight: boolean) => {
    warmSouth.intensity = isNight ? 135 : 0.0;
    warmCenter.intensity = isNight ? 160 : 0.0;
    warmNorth.intensity = isNight ? 135 : 0.0;
    oceanMoonRim.intensity = isNight ? 110 : 0.0;
    uplightPodMat.emissiveIntensity = isNight ? 1.1 : 0.0;

    tuffMat.emissive.setHex(isNight ? 0x1e1d1c : 0x000000);
    tuffMat.emissiveIntensity = isNight ? 0.08 : 0.0;
    tuffWarmMat.emissive.setHex(isNight ? 0x221e1a : 0x000000);
    tuffWarmMat.emissiveIntensity = isNight ? 0.09 : 0.0;
    scoriaRedMat.emissive.setHex(isNight ? 0x291712 : 0x000000);
    scoriaRedMat.emissiveIntensity = isNight ? 0.12 : 0.0;
    basaltMat.emissive.setHex(isNight ? 0x161617 : 0x000000);
    basaltMat.emissiveIntensity = isNight ? 0.06 : 0.0;
  };

  return root;
}
