import * as THREE from "three";
import { type SurfaceKit } from "../surfaces";
import { box, cyl, stone } from "./_shared";

/**
 * 加拿大国家电视塔（CN Tower）
 * 1:1 真实比例（总高 553.3 米）：
 * 标志性 Y 形三翼收分混凝土主塔身（0–447m）、玻璃电梯竖井、
 * 346m 处七层悬挑环形主观景圆盘（Main Pod / 360 旋转餐厅）、
 * 447m 太空舱（SkyPod）以及 102m 广播发射钢天线。
 */
export function createCnTower(_kit: SurfaceKit): THREE.Group {
  const root = new THREE.Group();

  const concreteMat = stone(0xd6d3cc, 0.82, 0.05);
  const concreteDark = stone(0xb8b5ae, 0.86, 0.05);
  const podWhiteMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    roughness: 0.38,
    metalness: 0.18,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x4a7aa8,
    roughness: 0.22,
    metalness: 0.28,
    emissive: 0xfbbf24,
    emissiveIntensity: 0.0,
  });
  const antennaMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.35,
    metalness: 0.72,
  });
  const antennaRedMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    roughness: 0.42,
    metalness: 0.35,
  });

  // 1. 安大略湖畔底座裙房广场
  cyl(root, stone(0x9ca3af, 0.88), 44, 48, 2.5, 0, 0, 0, 32);
  cyl(root, concreteDark, 26, 32, 10, 0, 2.5, 0, 12);

  // 2. 核心六边形混凝土筒（0 -> 447m）
  cyl(root, concreteMat, 6.4, 11.2, 447, 0, 2.5, 0, 6);

  // 3. 标志性 Y 形三翼扶壁结构（间隔 120°，底部向外延伸 26m，至 340m 优雅收拢）
  const finLedMats: THREE.MeshStandardMaterial[] = [];
  const finSegments = 18;
  const finTotalH = 342;
  const segH = finTotalH / finSegments;

  for (let arm = 0; arm < 3; arm++) {
    const angle = (arm * Math.PI * 2) / 3;
    const armGroup = new THREE.Group();
    armGroup.rotation.y = angle;

    for (let s = 0; s < finSegments; s++) {
      const t = s / finSegments;
      const reach = 24 * Math.pow(1 - t, 1.32) + 4.5;
      const thick = 5.4 * (1 - t * 0.48);
      const y = 2.5 + s * segH;
      box(armGroup, concreteMat, thick, segH + 0.4, reach, 0, y, reach / 2);
    }

    // 沿三翼外缘的标志性 CN Tower 夜间 LED 垂直灯带
    const ledMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: arm === 0 ? 0x38bdf8 : arm === 1 ? 0xa855f7 : 0x2dd4bf,
      emissiveIntensity: 0.05,
      roughness: 0.2,
    });
    finLedMats.push(ledMat);
    const ledStrip = new THREE.Mesh(new THREE.BoxGeometry(0.9, 326, 0.9), ledMat);
    ledStrip.position.set(0, 170, 9.2);
    ledStrip.rotation.x = -0.048;
    ledStrip.userData.skipLines = true;
    armGroup.add(ledStrip);

    root.add(armGroup);
  }

  // 4. 346m 主观景圆盘（Main Pod：七层碟形悬挑体 + 全景玻璃幕墙 + 白色雷达罩环）
  const podY = 338;
  // 底部白色雷达罩锥面
  cyl(root, podWhiteMat, 27.5, 11.5, 9.5, 0, podY, 0, 36);
  // 下观景层与 360° 旋转餐厅玻璃环
  cyl(root, glassMat, 28.2, 27.8, 9.0, 0, podY + 9.5, 0, 36);
  // 中腰白色结构环
  cyl(root, podWhiteMat, 29.0, 29.0, 3.2, 0, podY + 18.5, 0, 36);
  // 上层玻璃观景带
  cyl(root, glassMat, 26.8, 28.0, 6.2, 0, podY + 21.7, 0, 36);
  // 圆盘顶部穹盖
  cyl(root, podWhiteMat, 11.0, 27.2, 7.5, 0, podY + 27.9, 0, 36);

  // 5. 447m 太空舱（SkyPod）
  cyl(root, podWhiteMat, 10.2, 7.2, 4.0, 0, 443, 0, 24);
  cyl(root, glassMat, 10.4, 10.4, 5.2, 0, 447, 0, 24);
  cyl(root, podWhiteMat, 5.2, 10.2, 4.0, 0, 452.2, 0, 24);

  // 6. 102 米广播电视发射钢天线（456m -> 553.3m，红白分段涂装）
  const mastSegs = [
    { y0: 456, h: 28, r0: 3.4, r1: 2.5, red: false },
    { y0: 484, h: 24, r0: 2.5, r1: 1.8, red: true },
    { y0: 508, h: 24, r0: 1.8, r1: 1.1, red: false },
    { y0: 532, h: 21.3, r0: 1.1, r1: 0.4, red: true },
  ];
  for (const ms of mastSegs) {
    cyl(root, ms.red ? antennaRedMat : antennaMat, ms.r1, ms.r0, ms.h, 0, ms.y0, 0, 12);
  }

  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0xff3b30,
    emissive: 0xff2211,
    emissiveIntensity: 0.35,
    roughness: 0.2,
  });
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(1.6, 8, 6), beaconMat);
  beacon.position.set(0, 554.5, 0);
  beacon.userData.skipLines = true;
  root.add(beacon);

  root.userData.setNightMode = (isNight: boolean) => {
    glassMat.emissiveIntensity = isNight ? 1.55 : 0.0;
    for (const lm of finLedMats) {
      lm.emissiveIntensity = isNight ? 1.95 : 0.05;
    }
    podWhiteMat.emissive.setHex(isNight ? 0x1e3a5f : 0x000000);
    podWhiteMat.emissiveIntensity = isNight ? 0.28 : 0.0;
    beaconMat.emissiveIntensity = isNight ? 2.4 : 0.35;
  };

  return root;
}
