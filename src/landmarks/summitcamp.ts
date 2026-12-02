import * as THREE from "three";
import { type SurfaceKit } from "../surfaces";
import { box, cyl, gableRoofGeo, stone } from "./_shared";

/**
 * 格陵兰峰顶科研站（Summit Camp, Greenland）
 * 坐落于海拔 3,216 米格陵兰冰盖最高穹顶的常年驻守极地科考站：
 * 标志性深红高脚钢构主楼（Big House）、亮绿科考生活楼（Green House）、
 * 白色气象雷达测地穹顶（Radome）、50 米大气通量观测塔与极地橙色野营帐篷群。
 */
export function createSummitCamp(_kit: SurfaceKit): THREE.Group {
  const root = new THREE.Group();

  const snowMat = new THREE.MeshStandardMaterial({
    color: 0xeff6ff,
    roughness: 0.88,
    metalness: 0.04,
  });
  const snowShadowMat = new THREE.MeshStandardMaterial({
    color: 0xdbeafe,
    roughness: 0.9,
    metalness: 0.04,
  });
  const bigHouseRed = new THREE.MeshStandardMaterial({
    color: 0xb91c1c, // 经典极地警示深红
    roughness: 0.45,
    metalness: 0.28,
  });
  const greenHouseMat = new THREE.MeshStandardMaterial({
    color: 0x15803d, // 经典 Green House 亮绿
    roughness: 0.48,
    metalness: 0.22,
  });
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    roughness: 0.42,
    metalness: 0.65,
  });
  const tentOrange = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    roughness: 0.72,
    metalness: 0.05,
  });
  const radomeWhite = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.32,
    metalness: 0.12,
  });
  const winMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    emissive: 0xffb347,
    emissiveIntensity: 0.05,
    roughness: 0.22,
    metalness: 0.4,
  });

  // 1. 格陵兰冰盖微起伏白雪基座
  cyl(root, snowMat, 82, 92, 2.4, 0, 0, 0, 36);
  // 雪脊堆与雪橇跑道压雪带
  box(root, snowShadowMat, 110, 0.35, 16, 0, 2.4, 38);

  const groundY = 2.4;

  // 2. 标志性红色高脚主楼（Big House，架空液压钢支腿防积雪掩埋）
  const bhX = -10;
  const bhZ = -4;
  for (const sx of [-9, -3, 3, 9]) {
    for (const sz of [-5, 5]) {
      cyl(root, steelMat, 0.42, 0.5, 4.2, bhX + sx, groundY, bhZ + sz, 8);
    }
  }
  box(root, bigHouseRed, 22, 7.6, 13, bhX, groundY + 4.2, bhZ);
  const bhRoof = new THREE.Mesh(gableRoofGeo(13.8, 22.8, 3.4), stone(0x7f1d1d, 0.55, 0.25));
  bhRoof.rotation.y = Math.PI / 2;
  bhRoof.position.set(bhX, groundY + 11.8, bhZ);
  root.add(bhRoof);
  // 主楼暖光观景窗
  for (let i = -3; i <= 3; i++) {
    box(root, winMat, 1.6, 1.8, 0.35, bhX + i * 2.8, groundY + 7.4, bhZ + 6.55);
    box(root, winMat, 1.6, 1.8, 0.35, bhX + i * 2.8, groundY + 7.4, bhZ - 6.55);
  }
  // 高架室外钢梯
  const stair = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.6, 7.2), steelMat);
  stair.position.set(bhX + 12.2, groundY + 2.2, bhZ + 5.5);
  stair.rotation.x = 0.55;
  root.add(stair);

  // 3. 亮绿色科考生活楼（Green House）
  const ghX = 24;
  const ghZ = -8;
  for (const sx of [-6, 0, 6]) {
    for (const sz of [-4, 4]) {
      cyl(root, steelMat, 0.35, 0.42, 3.2, ghX + sx, groundY, ghZ + sz, 8);
    }
  }
  box(root, greenHouseMat, 16, 6.0, 10.5, ghX, groundY + 3.2, ghZ);
  const ghRoof = new THREE.Mesh(gableRoofGeo(11.2, 16.6, 2.6), stone(0x14532d, 0.58, 0.2));
  ghRoof.rotation.y = Math.PI / 2;
  ghRoof.position.set(ghX, groundY + 9.2, ghZ);
  root.add(ghRoof);
  for (let i = -2; i <= 2; i++) {
    box(root, winMat, 1.5, 1.6, 0.35, ghX + i * 2.8, groundY + 5.6, ghZ + 5.3);
  }

  // 4. 白色卫星与气象测地雷达穹顶（Radome）
  cyl(root, steelMat, 4.5, 5.2, 3.6, -34, groundY, -16, 12);
  const dome = new THREE.Mesh(new THREE.IcosahedronGeometry(5.8, 1), radomeWhite);
  dome.position.set(-34, groundY + 7.2, -16);
  root.add(dome);

  // 5. 50 米大气边界层观测铁塔 + 顶部红色警示灯
  cyl(root, steelMat, 0.35, 1.1, 48, 34, groundY, 16, 6);
  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0xff3b30,
    emissive: 0xff2211,
    emissiveIntensity: 0.35,
    roughness: 0.2,
  });
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.95, 8, 6), beaconMat);
  beacon.position.set(34, groundY + 49.0, 16);
  beacon.userData.skipLines = true;
  root.add(beacon);

  // 6. 极地橙色夏季科考帐篷群与雪地履带车
  const tentCoords: Array<[number, number]> = [
    [-30, 14],
    [-22, 18],
    [-14, 15],
    [8, 18],
  ];
  for (const [tx, tz] of tentCoords) {
    const tent = new THREE.Mesh(new THREE.SphereGeometry(2.6, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), tentOrange);
    tent.position.set(tx, groundY, tz);
    root.add(tent);
  }

  // 夜间主楼外溢暖光
  const campGlow = new THREE.PointLight(0xffcf87, 0, 95, 1.6);
  campGlow.position.set(4, groundY + 12, 6);
  root.add(campGlow);

  root.userData.setNightMode = (isNight: boolean) => {
    winMat.emissiveIntensity = isNight ? 2.1 : 0.05;
    beaconMat.emissiveIntensity = isNight ? 2.4 : 0.35;
    campGlow.intensity = isNight ? 1.85 : 0.0;
    // 夜间雪面微压蓝冷调，避免过曝
    snowMat.color.setHex(isNight ? 0x94a3b8 : 0xeff6ff);
  };

  return root;
}
