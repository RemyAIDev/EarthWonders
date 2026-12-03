import * as THREE from "three";
import { type SurfaceKit } from "../surfaces";
import { box, cyl, gableRoofGeo, stone } from "./_shared";

/**
 * 程序化生成极地站波纹钢板墙面贴图（垂直金属压型板沟槽 + 螺栓接缝）
 */
function makeCorrugatedMetalTexture(baseHex: string, grooveHex: string): THREE.CanvasTexture {
  const w = 256;
  const h = 256;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;

  g.fillStyle = baseHex;
  g.fillRect(0, 0, w, h);

  for (let x = 0; x < w; x += 8) {
    g.fillStyle = grooveHex;
    g.fillRect(x, 0, 2, h);
    g.fillStyle = "rgba(255, 255, 255, 0.14)";
    g.fillRect(x + 2, 0, 1.5, h);
  }
  // 水平拼接板缝
  g.fillStyle = "rgba(0, 0, 0, 0.22)";
  g.fillRect(0, h * 0.5, w, 2);

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 格陵兰峰顶科研站（Summit Camp, Greenland）
 * 坐落于海拔 3,216 米格陵兰冰盖最高穹顶的常年驻守极地科考站：
 * - 波纹钢板贴图深红高脚钢构主楼（Big House）+ 液压支腿斜撑桁架 + 高架钢梯
 * - 波纹钢板亮绿科考生活楼（Green House）+ 太阳能光伏阵
 * - 白色测地雷达穹顶（Radome）+ 50 米镂空钢桁架大气通量观测塔与多层风速传感器横臂
 * - 极地橙色野营帐篷群、红色极地雪地履带车（PistenBully）与压雪机跑道标旗
 */
export function createSummitCamp(_kit: SurfaceKit): THREE.Group {
  const root = new THREE.Group();

  const snowMat = new THREE.MeshStandardMaterial({
    color: 0xeff6ff,
    roughness: 0.85,
    metalness: 0.03,
  });
  const snowShadowMat = new THREE.MeshStandardMaterial({
    color: 0xdbeafe,
    roughness: 0.9,
    metalness: 0.02,
  });
  const bigHouseRed = new THREE.MeshStandardMaterial({
    map: makeCorrugatedMetalTexture("#b91c1c", "#7f1d1d"),
    color: 0xffffff,
    roughness: 0.5,
    metalness: 0.22,
  });
  const greenHouseMat = new THREE.MeshStandardMaterial({
    map: makeCorrugatedMetalTexture("#15803d", "#14532d"),
    color: 0xffffff,
    roughness: 0.52,
    metalness: 0.2,
  });
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    roughness: 0.45,
    metalness: 0.65,
  });
  const tentOrange = new THREE.MeshStandardMaterial({
    color: 0xea580c,
    roughness: 0.68,
    metalness: 0.05,
  });
  const radomeWhite = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.32,
    metalness: 0.14,
  });
  const solarMat = new THREE.MeshStandardMaterial({
    color: 0x1e3a8a,
    roughness: 0.25,
    metalness: 0.62,
  });
  const winMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    emissive: 0xffd27d,
    emissiveIntensity: 0.0,
    roughness: 0.22,
    metalness: 0.35,
  });

  // 1. 格陵兰冰盖微起伏白雪基座 + 压雪跑道与导航黑旗
  cyl(root, snowMat, 66, 76, 1.4, 0, 0, 0, 36);
  box(root, snowShadowMat, 96, 0.3, 18, 0, 1.32, 34);
  box(root, snowShadowMat, 36, 1.4, 10, -28, 1.2, -24);
  const flagMat = stone(0x111827, 0.85, 0.05);
  for (let i = 0; i < 6; i++) {
    const fx = -38 + i * 15;
    cyl(root, steelMat, 0.06, 0.08, 3.2, fx, 1.4, 24.5, 6);
    box(root, flagMat, 0.9, 0.55, 0.06, fx + 0.45, 4.0, 24.5);
  }

  // 2. 标志性红色高脚主楼（Big House：波纹钢板墙面 + 液压钢支腿 + X 形斜撑）
  const bhX = -10;
  const bhZ = -4;
  for (const sx of [-5.2, 0, 5.2]) {
    for (const sz of [-8.5, 0, 8.5]) {
      cyl(root, steelMat, 0.34, 0.42, 4.5, bhX + sx, 1.2, bhZ + sz, 8);
    }
  }
  // 支腿间抗风斜撑
  for (const sz of [-8.5, 8.5]) {
    const brace = new THREE.Mesh(new THREE.BoxGeometry(11.4, 0.22, 0.22), steelMat);
    brace.position.set(bhX, 3.4, bhZ + sz);
    brace.rotation.z = 0.32;
    root.add(brace);
  }
  const bhBody = box(root, bigHouseRed, 13.0, 5.4, 21.8, bhX, 5.4, bhZ);
  bhBody.userData.keepUv = true;
  const bhRoof = new THREE.Mesh(gableRoofGeo(14.2, 23.0, 3.5), stone(0x7f1d1d, 0.52, 0.28));
  bhRoof.position.set(bhX, 10.8, bhZ);
  root.add(bhRoof);
  // 屋顶烟囱与气象风向标
  cyl(root, steelMat, 0.35, 0.38, 2.8, bhX - 2.5, 13.4, bhZ - 4, 8);
  // 主楼暖光观景窗（带金属窗框）
  for (let w = 0; w < 5; w++) {
    const wz = bhZ - 7.6 + w * 3.8;
    box(root, winMat, 0.25, 1.85, 2.25, bhX + 6.55, 7.2, wz);
    box(root, winMat, 0.25, 1.85, 2.25, bhX - 6.55, 7.2, wz);
  }
  // 高架室外钢梯与入口玄关平台
  box(root, steelMat, 3.2, 0.35, 4.0, bhX + 7.8, 5.4, bhZ + 8.5);
  const stair = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.55, 7.8), steelMat);
  stair.position.set(bhX + 7.8, 3.4, bhZ + 13.6);
  stair.rotation.x = 0.58;
  root.add(stair);

  // 3. 亮绿色科考生活楼（Green House）+ 极地光伏发电阵
  const ghX = 16;
  const ghZ = -9;
  for (const sx of [-4.2, 4.2]) {
    for (const sz of [-6.0, 6.0]) {
      cyl(root, steelMat, 0.28, 0.34, 3.5, ghX + sx, 1.2, ghZ + sz, 8);
    }
  }
  const ghBody = box(root, greenHouseMat, 10.4, 4.8, 15.6, ghX, 4.4, ghZ);
  ghBody.userData.keepUv = true;
  const ghRoof = new THREE.Mesh(gableRoofGeo(11.4, 16.6, 2.6), stone(0x14532d, 0.56, 0.24));
  ghRoof.position.set(ghX, 9.2, ghZ);
  root.add(ghRoof);
  for (let w = 0; w < 3; w++) {
    box(root, winMat, 0.25, 1.65, 2.1, ghX - 5.25, 6.0, ghZ - 4.4 + w * 4.4);
  }
  // 极地倾斜光伏板阵列（面向南低角度太阳）
  for (let p = 0; p < 3; p++) {
    const panel = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.16, 2.8), solarMat);
    panel.position.set(ghX + 9.5, 3.2, ghZ - 4.5 + p * 4.5);
    panel.rotation.x = 0.62;
    root.add(panel);
    cyl(root, steelMat, 0.16, 0.2, 2.2, ghX + 9.5, 1.2, ghZ - 4.5 + p * 4.5, 6);
  }

  // 4. 白色卫星与气象测地雷达穹顶（Radome）
  cyl(root, steelMat, 5.4, 5.8, 3.4, 24, 1.2, 13, 16);
  const dome = new THREE.Mesh(new THREE.IcosahedronGeometry(5.8, 2), radomeWhite);
  dome.position.set(24, 8.2, 13);
  root.add(dome);

  // 5. 50 米镂空钢桁架大气边界层观测铁塔 + 4 层传感器横臂 + 顶灯
  const towerX = -28;
  const towerZ = 14;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      cyl(root, steelMat, 0.16, 0.22, 48, towerX + sx * 1.1, 1.2, towerZ + sz * 1.1, 6);
    }
  }
  for (let lv = 0; lv < 8; lv++) {
    const ty = 5.5 + lv * 5.6;
    box(root, steelMat, 2.4, 0.18, 2.4, towerX, ty, towerZ);
    if (lv % 2 === 1) {
      // 伸出塔外的风速/温室气体采样横臂
      box(root, steelMat, 5.6, 0.16, 0.16, towerX + 3.2, ty, towerZ);
    }
  }
  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0xff3b30,
    emissive: 0xff2d20,
    emissiveIntensity: 0.4,
    roughness: 0.2,
  });
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.95, 8, 6), beaconMat);
  beacon.position.set(towerX, 49.8, towerZ);
  root.add(beacon);

  // 6. 极地橙色夏季科考帐篷群与红色 PistenBully 雪地履带车
  const tents: Array<[number, number]> = [
    [-2, 14], [6, 16], [13, 15], [-16, 18], [3, 22],
  ];
  for (const [tx, tz] of tents) {
    const tent = new THREE.Mesh(new THREE.SphereGeometry(2.6, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), tentOrange);
    tent.position.set(tx, 1.35, tz);
    root.add(tent);
  }
  // PistenBully 雪地履带车（驾驶室 + 黑色宽履带 + 前铲雪板）
  const catX = -2;
  const catZ = 27;
  box(root, stone(0x1f2937, 0.85, 0.1), 5.8, 1.1, 1.1, catX, 1.35, catZ - 1.5);
  box(root, stone(0x1f2937, 0.85, 0.1), 5.8, 1.1, 1.1, catX, 1.35, catZ + 1.5);
  box(root, stone(0xdc2626, 0.45, 0.25), 5.2, 2.1, 2.8, catX, 2.35, catZ);
  box(root, winMat, 1.6, 1.2, 2.4, catX + 1.9, 2.9, catZ);
  box(root, steelMat, 0.5, 1.4, 4.6, catX + 3.4, 1.5, catZ);

  // 7. 极夜暖光
  const campGlow = new THREE.PointLight(0xffcf87, 0, 105, 1.5);
  campGlow.position.set(0, 12, 6);
  root.add(campGlow);

  root.userData.setNightMode = (isNight: boolean) => {
    winMat.emissiveIntensity = isNight ? 2.4 : 0.0;
    beaconMat.emissiveIntensity = isNight ? 3.2 : 0.4;
    campGlow.intensity = isNight ? 324 : 0.0;
    snowMat.color.setHex(isNight ? 0x94a3b8 : 0xeff6ff);
  };

  return root;
}
