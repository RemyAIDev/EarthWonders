import * as THREE from "three";
import { type SurfaceKit } from "../surfaces";
import { box, cyl, frustumGeo, stone } from "./_shared";

function makeBambooGlassTexture(): THREE.CanvasTexture {
  const w = 256;
  const h = 256;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;

  const grad = g.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, "#1c5a5e");
  grad.addColorStop(0.5, "#247074");
  grad.addColorStop(1, "#18474c");
  g.fillStyle = grad;
  g.fillRect(0, 0, w, h);

  // 幕墙水平楼层带与细密竖挺
  g.fillStyle = "rgba(186, 230, 253, 0.24)";
  for (let y = 0; y < h; y += 16) {
    g.fillRect(0, y, w, 6);
  }
  g.fillStyle = "rgba(15, 23, 42, 0.38)";
  for (let x = 0; x < w; x += 16) {
    g.fillRect(x, 0, 2, h);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 台北 101（Taipei 101）
 * 1:1 真实比例（总高 508 米）：
 * 25 层斜收基座（0–113m）+ 标志性 8 节倒梯形竹节收分塔身（113–391m）
 * + 每节四角祥云如意纹饰（Ruyi）与巨型铜钱纹圆盘 + 观景台皇冠（391–449m）+ 60m 塔尖。
 */
export function createTaipei101(_kit: SurfaceKit): THREE.Group {
  const root = new THREE.Group();

  const glassTex = makeBambooGlassTexture();
  const glassMat = new THREE.MeshStandardMaterial({
    map: glassTex,
    color: 0x5ea8a7, // 经典蓝绿翡翠玻璃幕墙
    roughness: 0.2,
    metalness: 0.72,
    emissive: 0x0b2c32,
    emissiveIntensity: 0.0,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0xb8c7cc,
    roughness: 0.32,
    metalness: 0.75,
  });
  const ruyiMat = new THREE.MeshStandardMaterial({
    color: 0x7cb8a8,
    roughness: 0.35,
    metalness: 0.65,
  });
  const plazaMat = stone(0xc8ccd0, 0.85, 0.06);

  // 1. 信义区裙房与广场台基
  box(root, plazaMat, 92, 2.5, 92, 0, 0, 0);
  // 东侧裙楼购物中心
  box(root, glassMat, 36, 26, 56, 38, 2.5, 0);

  // 2. 25 层斜向内收基座（0 -> 113m，底宽 54m 收至 42m）
  const baseGeo = frustumGeo(54, 42, 113);
  const baseMesh = new THREE.Mesh(baseGeo, glassMat);
  baseMesh.position.y = 2.5;
  root.add(baseMesh);

  // 基座四面外倾装饰巨柱
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      box(root, trimMat, 4.2, 113, 4.2, sx * 21.5, 2.5, sz * 21.5);
    }
  }

  // 3. 标志性 8 节倒梯形竹节塔身（115.5m -> 391.5m，每节高 34.5m，下窄 38m 上宽 45m）
  const rimGlowMats: THREE.MeshStandardMaterial[] = [];
  const segH = 34.5;
  const startY = 115.5;

  for (let i = 0; i < 8; i++) {
    const y0 = startY + i * segH;
    // 倒梯形竹节主体（下窄上宽）
    const segGeo = frustumGeo(37.5, 45.2, segH - 1.2);
    const segMesh = new THREE.Mesh(segGeo, glassMat);
    segMesh.position.y = y0;
    root.add(segMesh);

    // 每节顶部的收口檐框 + 夜间七彩/翠绿发光眉灯
    const glowMat = new THREE.MeshStandardMaterial({
      color: 0xa7f3d0,
      emissive: 0x34d399,
      emissiveIntensity: 0.05,
      roughness: 0.25,
    });
    rimGlowMats.push(glowMat);
    box(root, glowMat, 46.2, 1.5, 46.2, 0, y0 + segH - 1.6, 0);

    // 四面标志性祥云如意饰件（Ruyi）
    for (let side = 0; side < 4; side++) {
      const a = (side * Math.PI) / 2;
      const ruyi = new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.65, 6, 12, Math.PI), ruyiMat);
      ruyi.position.set(Math.sin(a) * 23.0, y0 + segH - 3.0, Math.cos(a) * 23.0);
      ruyi.rotation.y = a;
      ruyi.userData.skipLines = true;
      root.add(ruyi);
    }
  }

  // 基座顶部四面巨型古钱币圆雕（26层位置）
  for (let side = 0; side < 4; side++) {
    const a = (side * Math.PI) / 2;
    const coin = new THREE.Mesh(new THREE.TorusGeometry(6.8, 1.35, 8, 20), ruyiMat);
    coin.position.set(Math.sin(a) * 21.8, startY - 4, Math.cos(a) * 21.8);
    coin.rotation.y = a;
    root.add(coin);
  }

  // 4. 91层露天观景台与阶梯状塔冠（391.5m -> 449m）
  box(root, glassMat, 33, 24, 33, 0, 391.5, 0);
  box(root, trimMat, 24, 18, 24, 0, 415.5, 0);
  box(root, trimMat, 15, 15.5, 15, 0, 433.5, 0);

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
    glassMat.emissive.setHex(isNight ? 0x164e63 : 0x0b2c32);
    glassMat.emissiveIntensity = isNight ? 0.52 : 0.0;
    for (const gm of rimGlowMats) {
      gm.emissiveIntensity = isNight ? 1.75 : 0.05;
    }
    peakBeaconMat.emissiveIntensity = isNight ? 2.4 : 0.35;
  };

  return root;
}
