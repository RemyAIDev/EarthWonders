import * as THREE from "three";
import { type SurfaceKit } from "../surfaces";
import { box, cyl, stone } from "./_shared";

function makeExosphereLedTexture(): THREE.CanvasTexture {
  const w = 1024;
  const h = 512;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;

  // 深邃宇宙星云底色
  const bg = g.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0.0, "#0b1938");
  bg.addColorStop(0.32, "#0ea5e9");
  bg.addColorStop(0.52, "#1d4ed8");
  bg.addColorStop(0.75, "#7c3aed");
  bg.addColorStop(1.0, "#0f172a");
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);

  // 霓虹光带与科幻地球大气弧线
  for (let i = 0; i < 6; i++) {
    const y = h * (0.2 + i * 0.11);
    const grad = g.createLinearGradient(0, y - 24, w, y + 24);
    grad.addColorStop(0, "rgba(56, 189, 248, 0.0)");
    grad.addColorStop(0.3, "rgba(56, 189, 248, 0.72)");
    grad.addColorStop(0.55, "rgba(244, 114, 182, 0.78)");
    grad.addColorStop(0.8, "rgba(250, 204, 21, 0.65)");
    grad.addColorStop(1, "rgba(56, 189, 248, 0.0)");
    g.fillStyle = grad;
    g.fillRect(0, y - 10, w, 18);
  }

  // LED 像素点阵网格质感（模拟 120 万颗外球面 LED 冰球灯）
  g.fillStyle = "rgba(8, 13, 28, 0.34)";
  for (let y = 0; y < h; y += 8) {
    g.fillRect(0, y, w, 2);
  }
  for (let x = 0; x < w; x += 8) {
    g.fillRect(x, 0, 2, h);
  }

  // 高亮科幻能量光斑
  const glow = g.createRadialGradient(w * 0.5, h * 0.42, 12, w * 0.5, h * 0.42, 165);
  glow.addColorStop(0, "rgba(255, 255, 255, 0.92)");
  glow.addColorStop(0.35, "rgba(56, 189, 248, 0.68)");
  glow.addColorStop(1, "rgba(56, 189, 248, 0.0)");
  g.fillStyle = glow;
  g.fillRect(w * 0.5 - 170, h * 0.42 - 170, 340, 340);

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 拉斯维加斯球形剧场（Sphere Las Vegas）
 * 真实比例：直径 157 米、高 112 米的全球最大球形 LED 建筑（Exosphere），
 * 搭配外围环形下沉广场、威尼斯人连廊桥与夜间全亮科幻发光球壳。
 */
export function createSphereLasVegas(_kit: SurfaceKit): THREE.Group {
  const root = new THREE.Group();

  const plazaMat = stone(0x2a2f3a, 0.85, 0.14);
  const podiumMat = new THREE.MeshStandardMaterial({
    color: 0x1e2430,
    roughness: 0.55,
    metalness: 0.45,
  });
  const bridgeMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.35,
    metalness: 0.65,
  });

  // 1. 建筑广场与环形底座
  cyl(root, plazaMat, 96, 102, 2.4, 0, 0, 0, 48);
  cyl(root, podiumMat, 74, 78, 8.0, 0, 2.2, 0, 48);

  // 2. 157m 直径 Exosphere 巨型球形 LED 主体（半径 78.5m，顶高 ~112m）
  const ledTex = makeExosphereLedTexture();
  const sphereMat = new THREE.MeshStandardMaterial({
    map: ledTex,
    emissiveMap: ledTex,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.38, // 白天仍清晰可见的超高亮户外 LED
    roughness: 0.28,
    metalness: 0.32,
  });

  // 球心高度 33.5m，顶部 33.5 + 78.5 = 112m，底部稳固嵌入广场台座
  const sphereGeo = new THREE.SphereGeometry(78.5, 48, 32, 0, Math.PI * 2, 0, Math.PI * 0.65);
  const sphereMesh = new THREE.Mesh(sphereGeo, sphereMat);
  sphereMesh.position.set(0, 33.5, 0);
  sphereMesh.userData.skipLines = true;
  sphereMesh.userData.keepUv = true;
  root.add(sphereMesh);

  // 轻微外露的测地线结构环（强化球体空间尺度感）
  const cageMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.4,
    metalness: 0.8,
    wireframe: true,
    transparent: true,
    opacity: 0.22,
  });
  const cageMesh = new THREE.Mesh(
    new THREE.SphereGeometry(78.9, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.64),
    cageMat,
  );
  cageMesh.position.set(0, 33.5, 0);
  cageMesh.userData.skipLines = true;
  root.add(cageMesh);

  // 3. 通往威尼斯人度假村的高架玻璃连廊与主入口雨棚
  box(root, bridgeMat, 12, 6.5, 46, -68, 8.5, 42);
  box(root, podiumMat, 32, 6.0, 18, 0, 3.0, 74);

  // 广场环形霓虹灯带
  const rimGlowMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.35,
    roughness: 0.2,
  });
  const rimRing = new THREE.Mesh(new THREE.TorusGeometry(77, 0.75, 8, 64), rimGlowMat);
  rimRing.rotation.x = Math.PI / 2;
  rimRing.position.y = 10.4;
  rimRing.userData.skipLines = true;
  root.add(rimRing);

  const nightLight = new THREE.PointLight(0x38bdf8, 0, 260, 1.4);
  nightLight.position.set(0, 118, 0);
  root.add(nightLight);

  root.userData.setNightMode = (isNight: boolean) => {
    sphereMat.emissiveIntensity = isNight ? 1.38 : 0.38;
    rimGlowMat.emissiveIntensity = isNight ? 1.9 : 0.35;
    nightLight.intensity = isNight ? 2.4 : 0.0;
  };

  return root;
}
