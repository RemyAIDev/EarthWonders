import * as THREE from "three";
import { type SurfaceKit } from "../surfaces";
import { box, cyl, stone } from "./_shared";

function makeShardDayGlassTexture(): THREE.CanvasTexture {
  const w = 256;
  const h = 512;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;

  // 碎片大厦标志性浅银蓝超白玻璃渐变（低铁通透，顶部映照伦敦淡蓝天光）
  const grad = g.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0.0, "#eef6ff");
  grad.addColorStop(0.35, "#c5dff8");
  grad.addColorStop(0.72, "#8db7dc");
  grad.addColorStop(1.0, "#648cb0");
  g.fillStyle = grad;
  g.fillRect(0, 0, w, h);

  // 细密水平楼层带与浅银白玻璃竖挺
  for (let y = 0; y < h; y += 8) {
    g.fillStyle = y % 32 === 0 ? "rgba(255, 255, 255, 0.52)" : "rgba(255, 255, 255, 0.22)";
    g.fillRect(0, y, w, 1.8);
  }
  g.fillStyle = "rgba(241, 248, 255, 0.42)";
  for (let x = 0; x < w; x += 12) {
    g.fillRect(x, 0, 1.2, h);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeShardPartialRoomsNightTexture(): THREE.CanvasTexture {
  const w = 256;
  const h = 512;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;

  // 纯黑底色：未开灯房间在夜间保持深邃玻璃暗面
  g.fillStyle = "#000000";
  g.fillRect(0, 0, w, h);

  // 确定性伪随机生成真实“部分房间亮灯”效果（办公层 + 香格里拉酒店层 + 观景层）
  let seed = 3409;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // 自下而上 62 个有效楼层（顶部 16% 为开放式塔冠，不画房间）
  const floors = 62;
  const cols = 16;
  const floorH = (h * 0.84) / floors;
  const colW = w / cols;

  for (let f = 0; f < floors; f++) {
    // 跳过设备层（暗带）
    if (f === 18 || f === 34 || f === 50) continue;
    const y = h - (f + 1) * floorH;
    const floorLitProb = f < 26 ? 0.34 : f < 46 ? 0.42 : 0.26; // 酒店与餐厅层亮灯略密

    for (let col = 0; col < cols; col++) {
      if (rand() < floorLitProb) {
        const span = rand() < 0.45 ? 2 : 1; // 部分连片办公室/套房同时亮灯
        const warmRoll = rand();
        g.fillStyle =
          warmRoll < 0.62
            ? "rgba(255, 214, 138, 0.95)" // 暖琥珀酒店/居家灯光
            : warmRoll < 0.88
              ? "rgba(255, 244, 214, 0.92)" // 柔和暖白办公灯
              : "rgba(205, 236, 255, 0.88)"; // 少量冷白办公灯
        g.fillRect(col * colW + 1.5, y + 1.4, colW * span - 2.5, Math.max(2.2, floorH - 2.6));
        if (span === 2) col++;
      }
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 伦敦碎片大厦（The Shard）高拟真重塑版（总高 309.6 米）：
 * 严格还原伦佐·皮亚诺纤细锐利的金字塔锥度（底部半径 ~22.5m，长宽比 ~1:6.9）、
 * 8 片高度错落的不对称超白浅蓝玻璃碎片、每片边缘的白色结构玻璃肋、
 * 顶部开放式锯齿玻璃裂口，以及夜间真实的“部分房间暖光亮灯 + 顶部冰晶光冠”效果。
 */
export function createTheShard(_kit: SurfaceKit): THREE.Group {
  const root = new THREE.Group();

  const plazaMat = stone(0xa8afb8, 0.86, 0.04);
  const dayTex = makeShardDayGlassTexture();
  const nightRoomsTex = makeShardPartialRoomsNightTexture();

  const shardGlassMat = new THREE.MeshStandardMaterial({
    map: dayTex,
    color: 0xdbeeff,
    roughness: 0.22,
    metalness: 0.24, // 低金属度确保白昼呈清透银蓝色而非发黑
    emissive: 0xffffff,
    emissiveMap: nightRoomsTex,
    emissiveIntensity: 0.0,
    side: THREE.DoubleSide,
  });

  const finMat = new THREE.MeshStandardMaterial({
    color: 0xeaf2fa,
    roughness: 0.3,
    metalness: 0.25,
  });

  const coreMat = new THREE.MeshStandardMaterial({
    color: 0xd6e0ea,
    roughness: 0.55,
    metalness: 0.15,
  });

  // 1. 伦敦桥枢纽基座与低层玻璃裙房
  box(root, plazaMat, 72, 2.2, 72, 0, 0, 0);
  cyl(root, coreMat, 21.5, 23.5, 16, 0, 2.2, 0, 8);

  // 2. 内部退台混凝土核心筒（仅至 245m，上方为开放式透明玻璃裂口）
  cyl(root, coreMat, 4.6, 18.2, 244, 0, 2.2, 0, 8);

  // 3. 8 片纤细锐利、高度错落的不对称倾斜玻璃碎片（总高 309.6m）
  // 实景特征：并非等宽八棱锥，而是由几组宽窄略异的锐角玻璃立面拼接，顶部锯齿裂口鲜明
  const shardAngles = [0, 0.72, 1.54, 2.38, 3.16, 3.92, 4.72, 5.52, Math.PI * 2];
  const shardHeights = [309.6, 286, 303, 272, 294, 258, 299, 278];
  const baseRadius = 22.8; // 纤细真实的 1:6.8 高宽比（原 31.5m 过胖）

  for (let i = 0; i < 8; i++) {
    const h = shardHeights[i];
    const gap = 0.042; // 碎片之间的标志性通风竖缝
    const a0 = shardAngles[i] + gap;
    const a1 = shardAngles[i + 1] - gap;
    const rTop = 2.6 + (309.6 - h) * 0.068;

    const b0x = Math.cos(a0) * baseRadius;
    const b0z = Math.sin(a0) * baseRadius;
    const b1x = Math.cos(a1) * baseRadius;
    const b1z = Math.sin(a1) * baseRadius;

    const t0x = Math.cos(a0) * rTop;
    const t0z = Math.sin(a0) * rTop;
    const t1x = Math.cos(a1) * rTop;
    const t1z = Math.sin(a1) * rTop;

    // 碎片玻璃面（两个三角形，UV 保持垂直对齐房间贴图）
    const pos = new Float32Array([
      b0x, 2.2, b0z,
      b1x, 2.2, b1z,
      t1x, 2.2 + h, t1z,
      b0x, 2.2, b0z,
      t1x, 2.2 + h, t1z,
      t0x, 2.2 + h, t0z,
    ]);
    const vTop = h / 309.6;
    const uvs = new Float32Array([
      0, 0,
      1, 0,
      0.92, vTop,
      0, 0,
      0.92, vTop,
      0.08, vTop,
    ]);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
    geo.computeVertexNormals();

    const facet = new THREE.Mesh(geo, shardGlassMat);
    root.add(facet);

    // 每片玻璃两侧的白色结构边缘肋条（勾勒出碎片大厦标志性的锐利银白折线）
    for (const [bx, bz, tx, tz] of [
      [b0x, b0z, t0x, t0z],
      [b1x, b1z, t1x, t1z],
    ]) {
      const curve = new THREE.LineCurve3(
        new THREE.Vector3(bx, 2.2, bz),
        new THREE.Vector3(tx, 2.2 + h, tz),
      );
      const rib = new THREE.Mesh(new THREE.TubeGeometry(curve, 1, 0.38, 4, false), finMat);
      rib.userData.skipLines = true;
      root.add(rib);
    }
  }

  // 4. 顶部开放式裂口内的水晶光冠（夜间轻柔点亮，突出碎片顶端轮廓）
  const crownGlowMat = new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    emissive: 0xcbe8ff,
    emissiveIntensity: 0.0,
    roughness: 0.25,
    transparent: true,
    opacity: 0.72,
  });
  const crownCore = new THREE.Mesh(new THREE.ConeGeometry(3.4, 52, 8), crownGlowMat);
  crownCore.position.set(0, 278, 0);
  crownCore.userData.skipLines = true;
  root.add(crownCore);

  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0xff3b30,
    emissive: 0xff2211,
    emissiveIntensity: 0.35,
    roughness: 0.2,
  });
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(1.0, 8, 6), beaconMat);
  beacon.position.set(0, 311.2, 0);
  beacon.userData.skipLines = true;
  root.add(beacon);

  root.userData.setNightMode = (isNight: boolean) => {
    // 夜间压暗玻璃底色，仅让随机亮灯的房间与顶部水晶冠发光
    shardGlassMat.color.setHex(isNight ? 0x1a2838 : 0xdbeeff);
    shardGlassMat.emissiveIntensity = isNight ? 1.55 : 0.0;
    crownGlowMat.emissiveIntensity = isNight ? 1.65 : 0.0;
    crownGlowMat.opacity = isNight ? 0.78 : 0.15;
    beaconMat.emissiveIntensity = isNight ? 2.4 : 0.35;
  };

  return root;
}
