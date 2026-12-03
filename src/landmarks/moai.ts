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
 * 复活节岛摩艾石像群（Ahu Tongariki）真实比例精修版：
 * - 还原实景低矮贴地的玄武岩祭祀石台（仅高 1.6 m、宽 4.6 m，前方薄层缓坡海卵石地面，彻底告别厚重混凝土舞台感）
 * - 15 座高矮自然起伏的摩艾按实景紧凑肩并肩一字排开（总宽约 64 m，带细微间距与朝向自然变化），凸显 6–8.8 m 石像本身的巍峨修长比例
 * - 雕塑级倒角侧脸轮廓、深邃眼窝、第 11 号标志性红火山渣发髻（Pukao）及物理光强星夜照明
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
    color: 0x3b352d,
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

  // 1. 实景比例的低矮贴地 Ahu 祭祀石台（主台仅高 1.6 m、宽 4.6 m、长 68 m，轻盈衬托高大石像）
  const platformTopY = 1.6;
  const mainAhu = new THREE.Mesh(new THREE.BoxGeometry(4.6, platformTopY, 68), basaltMat);
  mainAhu.position.set(0, platformTopY / 2, 0);
  mainAhu.userData.keepUv = true;
  root.add(mainAhu);

  // 两侧低矮自然延伸翼台（高仅 0.95 m）
  for (const sz of [-1, 1]) {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.95, 13), basaltMat);
    wing.position.set(0.2, 0.475, sz * 40.5);
    wing.userData.keepUv = true;
    root.add(wing);
  }
  // 前方（+X 内陆侧）极薄贴地海卵石缓坡（Poro Apron，几乎与草地平齐）
  const apron = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.28, 66), pebbleMat);
  apron.position.set(5.2, 0.36, 0);
  apron.rotation.z = -0.1;
  root.add(apron);

  // 2. 雕塑级摩艾头部侧影 ExtrudeGeometry（面向 +X 内陆）
  const headProfile = new THREE.Shape();
  headProfile.moveTo(-0.78, 0.0);
  headProfile.lineTo(0.86, 0.0);
  headProfile.lineTo(0.95, 0.28);
  headProfile.lineTo(0.82, 0.42);
  headProfile.lineTo(0.94, 0.56);
  headProfile.lineTo(0.80, 0.72);
  headProfile.lineTo(1.18, 0.88);
  headProfile.lineTo(1.02, 1.88);
  headProfile.lineTo(0.76, 1.98);
  headProfile.lineTo(1.08, 2.26);
  headProfile.lineTo(0.82, 2.58);
  headProfile.lineTo(-0.56, 2.66);
  headProfile.lineTo(-0.76, 2.15);
  headProfile.lineTo(-0.78, 0.0);
  headProfile.closePath();

  const sculptedHeadGeo = new THREE.ExtrudeGeometry(headProfile, {
    depth: 1.52,
    bevelEnabled: true,
    bevelThickness: 0.2,
    bevelSize: 0.16,
    bevelSegments: 2,
  });
  sculptedHeadGeo.translate(0, 0, -0.76);

  // 3. 单座雕塑级摩艾石像
  const buildMoai = (height: number, widthScale: number, hasPukao: boolean, warmStone: boolean) => {
    const g = new THREE.Group();
    const mat = warmStone ? tuffWarmMat : tuffMat;
    const h = height;
    const w = widthScale;

    box(g, basaltMat, 2.4 * w, 0.28, 2.7 * w, 0, 0, 0);

    const torsoH = h * 0.53;
    const torsoPts = [
      new THREE.Vector2(1.36 * w, 0),
      new THREE.Vector2(1.42 * w, torsoH * 0.25),
      new THREE.Vector2(1.32 * w, torsoH * 0.62),
      new THREE.Vector2(1.18 * w, torsoH * 0.88),
      new THREE.Vector2(0.88 * w, torsoH),
    ];
    const torso = new THREE.Mesh(new THREE.LatheGeometry(torsoPts, 12), mat);
    torso.scale.set(0.74, 1.0, 1.22);
    torso.position.set(0, 0.28, 0);
    torso.userData.keepUv = true;
    g.add(torso);

    box(g, mat, 0.4 * w, 0.26 * w, 2.15 * w, 0.78 * w, 0.28 + torsoH * 0.86, 0);

    for (const sz of [-1, 1]) {
      box(g, mat, 0.48 * w, torsoH * 0.66, 0.44 * w, 0.12 * w, 0.28 + torsoH * 0.16, sz * 1.42 * w);
      box(g, mat, 0.34 * w, 0.36 * w, 1.08 * w, 0.88 * w, 0.28 + torsoH * 0.16, sz * 0.68 * w);
    }

    const headBaseY = 0.28 + torsoH - 0.12;
    const headTargetH = h * 0.43;
    const headScaleY = headTargetH / 2.66;
    const headGroup = new THREE.Group();
    headGroup.position.set(0.1 * w, headBaseY, 0);
    headGroup.rotation.z = -0.05;

    const headMesh = new THREE.Mesh(sculptedHeadGeo, mat);
    headMesh.scale.set(w * 0.94, headScaleY, w * 0.94);
    headMesh.userData.keepUv = true;
    headGroup.add(headMesh);

    for (const sz of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.27 * w, 8, 6), eyeSocketMat);
      eye.scale.set(0.6, 0.78, 1.25);
      eye.position.set(0.82 * w, 1.98 * headScaleY, sz * 0.43 * w);
      eye.userData.skipLines = true;
      headGroup.add(eye);
      box(headGroup, mat, 0.4 * w, 1.12 * headScaleY, 0.22 * w, -0.04 * w, 0.75 * headScaleY, sz * 0.92 * w);
    }

    if (hasPukao) {
      cyl(headGroup, scoriaRedMat, 1.02 * w, 1.14 * w, 1.38 * w, -0.02 * w, headTargetH + 0.06, 0, 14);
      cyl(headGroup, scoriaRedMat, 0.5 * w, 0.62 * w, 0.44 * w, -0.02 * w, headTargetH + 1.44 * w, 0, 10);
    }

    g.add(headGroup);
    return g;
  };

  // 4. 按实景紧凑肩并肩排布的 15 座摩艾（间距 ~4.1 m，带自然起伏与高矮差异，总排宽约 60 m）
  const moaiSpecs: Array<{ z: number; h: number; w: number; pukao: boolean; warm: boolean; yaw: number }> = [
    { z: -29.8, h: 5.9, w: 0.88, pukao: false, warm: false, yaw: 0.04 },
    { z: -25.6, h: 6.7, w: 0.94, pukao: false, warm: true, yaw: -0.02 },
    { z: -21.2, h: 7.4, w: 0.98, pukao: false, warm: false, yaw: 0.02 },
    { z: -17.0, h: 6.4, w: 0.9, pukao: false, warm: false, yaw: -0.03 },
    { z: -12.6, h: 7.9, w: 1.04, pukao: false, warm: true, yaw: 0.02 },
    { z: -8.3, h: 7.0, w: 0.96, pukao: false, warm: false, yaw: 0.0 },
    { z: -3.8, h: 8.8, w: 1.12, pukao: false, warm: true, yaw: -0.02 }, // 86 吨最高主像
    { z: 0.7, h: 7.5, w: 0.98, pukao: false, warm: false, yaw: 0.02 },
    { z: 4.9, h: 6.8, w: 0.94, pukao: false, warm: true, yaw: -0.01 },
    { z: 9.1, h: 7.2, w: 0.96, pukao: false, warm: false, yaw: 0.03 },
    { z: 13.4, h: 7.1, w: 0.98, pukao: true, warm: true, yaw: 0.0 },    // 第 11 号标志性红顶髻像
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

  // 遗址前方散落红岩发髻与孤立旅行摩艾
  cyl(root, scoriaRedMat, 1.05, 1.18, 1.4, 18, 0, -15, 12);
  cyl(root, scoriaRedMat, 0.98, 1.1, 1.28, 22, 0, 19, 12);
  const loneMoai = buildMoai(5.4, 0.86, false, true);
  loneMoai.position.set(30, 0, -24);
  loneMoai.rotation.y = -0.35;
  root.add(loneMoai);

  // 5. 夜间南太平洋星空低角度暖琥珀考古照明（Three.js r184 物理光强）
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

  const warmSouth = new THREE.PointLight(0xffb454, 0, 85, 1.4);
  warmSouth.position.set(14, 8, -20);
  const warmCenter = new THREE.PointLight(0xffc26b, 0, 85, 1.4);
  warmCenter.position.set(14, 9, 0);
  const warmNorth = new THREE.PointLight(0xffb454, 0, 85, 1.4);
  warmNorth.position.set(14, 8, 20);
  const oceanMoonRim = new THREE.PointLight(0x7dd3fc, 0, 110, 1.4);
  oceanMoonRim.position.set(-18, 15, 0);
  root.add(warmSouth, warmCenter, warmNorth, oceanMoonRim);

  root.userData.setNightMode = (isNight: boolean) => {
    warmSouth.intensity = isNight ? 880 : 0.0;
    warmCenter.intensity = isNight ? 1050 : 0.0;
    warmNorth.intensity = isNight ? 880 : 0.0;
    oceanMoonRim.intensity = isNight ? 680 : 0.0;
    uplightPodMat.emissiveIntensity = isNight ? 2.3 : 0.0;

    tuffMat.emissive.setHex(isNight ? 0x4b351e : 0x000000);
    tuffMat.emissiveIntensity = isNight ? 0.24 : 0.0;
    tuffWarmMat.emissive.setHex(isNight ? 0x573e23 : 0x000000);
    tuffWarmMat.emissiveIntensity = isNight ? 0.26 : 0.0;
    scoriaRedMat.emissive.setHex(isNight ? 0x5e2314 : 0x000000);
    scoriaRedMat.emissiveIntensity = isNight ? 0.42 : 0.0;
    basaltMat.emissive.setHex(isNight ? 0x261f18 : 0x000000);
    basaltMat.emissiveIntensity = isNight ? 0.2 : 0.0;
  };

  return root;
}
