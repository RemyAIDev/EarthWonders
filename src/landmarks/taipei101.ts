import * as THREE from "three";
import { type SurfaceKit } from "../surfaces";
import { box, cyl, frustumGeo, stone } from "./_shared";

function makeTaipeiDayTexture(): THREE.CanvasTexture {
  const w = 256;
  const h = 256;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;

  // 台北 101 标志性明亮翡翠蓝绿玻璃幕墙（避免金属度过高导致发黑）
  const grad = g.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, "#6cc4be");
  grad.addColorStop(0.5, "#4fa7a5");
  grad.addColorStop(1, "#3b8d8f");
  g.fillStyle = grad;
  g.fillRect(0, 0, w, h);

  // 水平浅银铝板层间带与高反光玻璃窗格
  for (let y = 0; y < h; y += 32) {
    g.fillStyle = "rgba(226, 244, 244, 0.55)";
    g.fillRect(0, y, w, 5);
    g.fillStyle = "rgba(186, 238, 240, 0.35)";
    g.fillRect(0, y + 6, w, 12);
    g.fillStyle = "rgba(26, 78, 84, 0.25)";
    g.fillRect(0, y + 26, w, 4);
  }
  // 垂直银灰竖挺网格
  g.fillStyle = "rgba(226, 240, 242, 0.48)";
  for (let x = 0; x < w; x += 16) {
    g.fillRect(x, 0, 2, h);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeTaipeiNightTexture(): THREE.CanvasTexture {
  const w = 256;
  const h = 256;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;

  g.fillStyle = "#000000";
  g.fillRect(0, 0, w, h);

  // 夜间写字楼随机亮灯楼层与局部房间暖白/冷白灯光
  let seed = 101;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let row = 0; row < 8; row++) {
    const y = row * 32 + 7;
    for (let col = 0; col < 16; col++) {
      if (rand() < 0.42) {
        const warm = rand() < 0.72;
        g.fillStyle = warm ? "rgba(255, 224, 150, 0.92)" : "rgba(186, 236, 255, 0.85)";
        g.fillRect(col * 16 + 2, y, 12, 16);
      }
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 台北 101（Taipei 101）明亮玉绿重塑版（总高 508 米）：
 * 修正高金属度发黑问题，采用通透翡翠蓝绿低金属度幕墙、浅银铝框收口、
 * 25 层斜收基座、8 节倒梯形竹节收分塔身、四角外挑双巨柱、祥云如意与铜钱圆雕、
 * 观景台塔冠与 60m 塔尖，夜间呈现局部办公室亮灯与翡翠眉灯。
 */
export function createTaipei101(_kit: SurfaceKit): THREE.Group {
  const root = new THREE.Group();

  const dayTex = makeTaipeiDayTexture();
  const nightTex = makeTaipeiNightTexture();
  const glassMat = new THREE.MeshStandardMaterial({
    map: dayTex,
    color: 0xb7ece8,
    roughness: 0.34,
    metalness: 0.22, // 低金属度确保无 envMap 时保持通透明亮的翡翠蓝绿
    emissive: 0xffffff,
    emissiveMap: nightTex,
    emissiveIntensity: 0.0,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0xd9e6e8,
    roughness: 0.36,
    metalness: 0.32,
  });
  const ruyiMat = new THREE.MeshStandardMaterial({
    color: 0x9cd8cc,
    roughness: 0.35,
    metalness: 0.28,
  });
  const plazaMat = stone(0xcfd4d8, 0.85, 0.05);

  // 1. 信义区广场与东侧购物中心裙楼
  box(root, plazaMat, 96, 2.5, 96, 0, 0, 0);
  const podiumGlass = box(root, glassMat, 36, 28, 56, 38, 2.5, 0);
  podiumGlass.userData.keepUv = true;
  box(root, trimMat, 37, 1.8, 57, 38, 30.5, 0);

  // 2. 25 层斜向内收基座（2.5 -> 115.5m，底宽 54m 收至 42m）
  const baseGeo = frustumGeo(54, 42, 113);
  const baseMesh = new THREE.Mesh(baseGeo, glassMat);
  baseMesh.position.y = 2.5;
  baseMesh.userData.keepUv = true;
  root.add(baseMesh);

  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      box(root, trimMat, 4.4, 113, 4.4, sx * 21.8, 2.5, sz * 21.8);
    }
  }

  // 3. 标志性 8 节倒梯形竹节塔身（115.5m -> 391.5m）
  const rimGlowMats: THREE.MeshStandardMaterial[] = [];
  const segH = 34.5;
  const startY = 115.5;

  for (let i = 0; i < 8; i++) {
    const y0 = startY + i * segH;
    const segGeo = frustumGeo(37.5, 45.6, segH - 1.4);
    const segMesh = new THREE.Mesh(segGeo, glassMat);
    segMesh.position.y = y0;
    segMesh.userData.keepUv = true;
    root.add(segMesh);

    // 亮银/翡翠檐口压顶框（白昼清晰勾勒每节倒梯形轮廓，夜间亮起招牌眉灯）
    const glowMat = new THREE.MeshStandardMaterial({
      color: 0xd1fae5,
      emissive: 0x34d399,
      emissiveIntensity: 0.04,
      roughness: 0.28,
      metalness: 0.2,
    });
    rimGlowMats.push(glowMat);
    box(root, glowMat, 46.8, 1.8, 46.8, 0, y0 + segH - 1.8, 0);

    // 四面祥云如意饰件（Ruyi）
    for (let side = 0; side < 4; side++) {
      const a = (side * Math.PI) / 2;
      const ruyi = new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.72, 6, 12, Math.PI), ruyiMat);
      ruyi.position.set(Math.sin(a) * 23.4, y0 + segH - 3.2, Math.cos(a) * 23.4);
      ruyi.rotation.y = a;
      ruyi.userData.skipLines = true;
      root.add(ruyi);
    }
  }

  // 26 层四面巨型古钱币圆雕
  for (let side = 0; side < 4; side++) {
    const a = (side * Math.PI) / 2;
    const coin = new THREE.Mesh(new THREE.TorusGeometry(7.0, 1.4, 8, 20), ruyiMat);
    coin.position.set(Math.sin(a) * 22.0, startY - 3.8, Math.cos(a) * 22.0);
    coin.rotation.y = a;
    root.add(coin);
  }

  // 4. 91 层观景台与阶梯塔冠（391.5m -> 449m）
  const crownLower = box(root, glassMat, 33, 24, 33, 0, 391.5, 0);
  crownLower.userData.keepUv = true;
  box(root, trimMat, 34, 1.4, 34, 0, 415.0, 0);
  const crownUpper = box(root, glassMat, 24, 18, 24, 0, 416.0, 0);
  crownUpper.userData.keepUv = true;
  box(root, trimMat, 15, 15, 15, 0, 434.0, 0);

  // 5. 60 米纤细钢塔尖（449m -> 508m）
  cyl(root, trimMat, 0.55, 3.2, 59, 0, 449, 0, 12);
  const peakBeaconMat = new THREE.MeshStandardMaterial({
    color: 0xff3b30,
    emissive: 0xff2211,
    emissiveIntensity: 0.35,
    roughness: 0.2,
  });
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(1.5, 8, 6), peakBeaconMat);
  beacon.position.set(0, 508.5, 0);
  beacon.userData.skipLines = true;
  root.add(beacon);

  root.userData.setNightMode = (isNight: boolean) => {
    glassMat.emissiveIntensity = isNight ? 1.15 : 0.0;
    glassMat.color.setHex(isNight ? 0x3b6c70 : 0xb7ece8);
    for (const gm of rimGlowMats) {
      gm.emissiveIntensity = isNight ? 1.7 : 0.04;
    }
    peakBeaconMat.emissiveIntensity = isNight ? 2.4 : 0.35;
  };

  return root;
}
