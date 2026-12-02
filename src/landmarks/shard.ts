import * as THREE from "three";
import { type SurfaceKit } from "../surfaces";
import { box, cyl, stone } from "./_shared";

function makeShardGlassTexture(): THREE.CanvasTexture {
  const w = 256;
  const h = 512;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;

  const grad = g.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, "#dbeafe");
  grad.addColorStop(0.45, "#93c5fd");
  grad.addColorStop(1, "#475569");
  g.fillStyle = grad;
  g.fillRect(0, 0, w, h);

  // 水平楼板带与细密玻璃竖挺
  g.fillStyle = "rgba(255, 255, 255, 0.25)";
  for (let y = 0; y < h; y += 12) {
    g.fillRect(0, y, w, 3);
  }
  g.fillStyle = "rgba(30, 41, 59, 0.28)";
  for (let x = 0; x < w; x += 16) {
    g.fillRect(x, 0, 1.5, h);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 伦敦碎片大厦（The Shard）
 * 伦佐·皮亚诺（Renzo Piano）设计，1:1 真实比例（总高 309.6 米）：
 * 8 片略微错落、向中心倾斜收敛的超白玻璃“碎片”幕墙，
 * 顶部留出标志性开放式锯齿玻璃裂口与呼吸式内部核心筒。
 */
export function createTheShard(_kit: SurfaceKit): THREE.Group {
  const root = new THREE.Group();

  const plazaMat = stone(0x9ca3af, 0.86, 0.05);
  const glassTex = makeShardGlassTexture();
  const shardGlassMat = new THREE.MeshStandardMaterial({
    map: glassTex,
    color: 0xcfe8ff,
    roughness: 0.14,
    metalness: 0.78,
    emissive: 0x0c2440,
    emissiveIntensity: 0.0,
    side: THREE.DoubleSide,
  });
  const coreMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.52,
    metalness: 0.2,
    emissive: 0xfde68a,
    emissiveIntensity: 0.0,
  });

  // 1. 伦敦桥火车站广场基座
  box(root, plazaMat, 82, 2.2, 82, 0, 0, 0);

  // 2. 内部阶梯收分混凝土/办公核心筒（240m，提供实体层次与夜间暖光内透）
  cyl(root, coreMat, 6.2, 24.5, 248, 0, 2.2, 0, 8);

  // 3. 标志性 8 面倾斜玻璃碎片（错落高度 252m ~ 309.6m，顶部开放裂口）
  const shardHeights = [309.6, 286, 302, 272, 294, 260, 298, 278];
  const baseRadius = 31.5;
  const topRadius = 3.8;

  for (let i = 0; i < 8; i++) {
    const h = shardHeights[i];
    const a0 = (i / 8) * Math.PI * 2 + 0.035;
    const a1 = ((i + 1) / 8) * Math.PI * 2 - 0.035; // 刻意保留碎片之间的通风缝隙
    const rTop = topRadius + (309.6 - h) * 0.095;

    const b0x = Math.cos(a0) * baseRadius;
    const b0z = Math.sin(a0) * baseRadius;
    const b1x = Math.cos(a1) * baseRadius;
    const b1z = Math.sin(a1) * baseRadius;

    const t0x = Math.cos(a0) * rTop;
    const t0z = Math.sin(a0) * rTop;
    const t1x = Math.cos(a1) * rTop;
    const t1z = Math.sin(a1) * rTop;

    const pos = new Float32Array([
      b0x, 2.2, b0z,
      b1x, 2.2, b1z,
      t1x, 2.2 + h, t1z,
      b0x, 2.2, b0z,
      t1x, 2.2 + h, t1z,
      t0x, 2.2 + h, t0z,
    ]);
    const uvs = new Float32Array([
      0, 0,
      1, 0,
      0.85, 1,
      0, 0,
      0.85, 1,
      0.15, 1,
    ]);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
    geo.computeVertexNormals();

    const facet = new THREE.Mesh(geo, shardGlassMat);
    root.add(facet);
  }

  // 4. 顶部开放裂口内的夜间水晶光冠（模拟碎片大厦经典白色光束塔冠）
  const crownGlowMat = new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    emissive: 0xbae6fd,
    emissiveIntensity: 0.05,
    roughness: 0.2,
    transparent: true,
    opacity: 0.85,
  });
  const crownCore = new THREE.Mesh(new THREE.ConeGeometry(4.8, 56, 8), crownGlowMat);
  crownCore.position.set(0, 274, 0);
  crownCore.userData.skipLines = true;
  root.add(crownCore);

  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0xff3b30,
    emissive: 0xff2211,
    emissiveIntensity: 0.35,
    roughness: 0.2,
  });
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(1.1, 8, 6), beaconMat);
  beacon.position.set(0, 311.2, 0);
  beacon.userData.skipLines = true;
  root.add(beacon);

  root.userData.setNightMode = (isNight: boolean) => {
    shardGlassMat.emissive.setHex(isNight ? 0x1e3a5f : 0x0c2440);
    shardGlassMat.emissiveIntensity = isNight ? 0.42 : 0.0;
    coreMat.emissiveIntensity = isNight ? 0.65 : 0.0;
    crownGlowMat.emissiveIntensity = isNight ? 2.1 : 0.05;
    beaconMat.emissiveIntensity = isNight ? 2.4 : 0.35;
  };

  return root;
}
