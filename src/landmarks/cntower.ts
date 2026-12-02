import * as THREE from "three";
import { type SurfaceKit } from "../surfaces";
import { box, cyl, stone } from "./_shared";

/**
 * 程序化生成 CN Tower 346m 主观景圆盘与 447m 太空舱的全景玻璃窗格贴图
 */
function makePodWindowTexture(isNight: boolean): THREE.CanvasTexture {
  const w = 512;
  const h = 128;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;

  g.fillStyle = isNight ? "#0f1c2e" : "#5a86ad";
  g.fillRect(0, 0, w, h);

  const cols = 32;
  const cw = w / cols;
  for (let i = 0; i < cols; i++) {
    const x = i * cw;
    if (isNight) {
      const lit = (i * 7 + 3) % 5 !== 0;
      g.fillStyle = lit ? (i % 3 === 0 ? "#ffe599" : "#ffd27a") : "#16253b";
    } else {
      const grad = g.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, "#b8d9f4");
      grad.addColorStop(0.55, "#5c8eb8");
      grad.addColorStop(1, "#3b6588");
      g.fillStyle = grad;
    }
    g.fillRect(x + 2, 8, cw - 4, h - 16);
    // 竖向铝合金窗框肋
    g.fillStyle = isNight ? "#24354d" : "#dce6f0";
    g.fillRect(x, 0, 2, h);
  }
  // 水平楼层分隔横梁
  g.fillStyle = isNight ? "#1b283b" : "#e5ebf2";
  g.fillRect(0, 0, w, 8);
  g.fillRect(0, h - 8, w, 8);
  g.fillRect(0, h * 0.5 - 3, w, 6);

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(2, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 加拿大国家电视塔（CN Tower）
 * 1:1 真实比例（总高 553.3 米）：
 * - 安大略湖畔底座裙房与弧形观光入口大厅
 * - 标志性 Y 形三翼收分混凝土主塔身（0–447m）+ 三座外挂透明玻璃观光电梯竖井与轿厢
 * - 346m 七层悬挑环形主观景圆盘（Main Pod / 360 旋转餐厅）：窗格贴图 + 底部 18 根放射状悬挑肋
 * - 447m 太空舱（SkyPod）+ 102m 红白分段广播发射钢天线
 * - 标志性 CN Tower 夜间多段垂直 LED 彩灯与圆盘暖光
 */
export function createCnTower(_kit: SurfaceKit): THREE.Group {
  const root = new THREE.Group();

  const concreteMat = stone(0xc9ced4, 0.78, 0.08);
  const concreteDark = stone(0x9ca4ae, 0.82, 0.08);
  const podWhiteMat = new THREE.MeshStandardMaterial({
    color: 0xeff3f7,
    roughness: 0.42,
    metalness: 0.16,
  });
  const podWinDayTex = makePodWindowTexture(false);
  const podWinNightTex = makePodWindowTexture(true);
  const glassMat = new THREE.MeshStandardMaterial({
    map: podWinDayTex,
    color: 0xdbeeff,
    roughness: 0.2,
    metalness: 0.35,
    emissive: 0x000000,
    emissiveIntensity: 0.0,
  });
  const shaftGlassMat = new THREE.MeshStandardMaterial({
    color: 0x7cb6de,
    roughness: 0.18,
    metalness: 0.32,
    transparent: true,
    opacity: 0.72,
    emissive: 0x1e40af,
    emissiveIntensity: 0.0,
  });
  const cabMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    emissive: 0xffe49e,
    emissiveIntensity: 0.0,
    roughness: 0.35,
    metalness: 0.3,
  });
  const antennaMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    roughness: 0.35,
    metalness: 0.55,
  });
  const antennaRedMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    roughness: 0.45,
    metalness: 0.25,
  });

  // 1. 安大略湖畔底座裙房、迎宾阶梯广场与入口玻璃挑檐
  cyl(root, stone(0x64748b, 0.9, 0.05), 40, 44, 2.2, 0, 0, 0, 28);
  cyl(root, concreteDark, 29, 32, 7.5, 0, 2.2, 0, 18);
  cyl(root, podWhiteMat, 30.5, 30.5, 1.0, 0, 9.7, 0, 18);
  // 底部环形入口玻璃裙房
  const baseGlass = cyl(root, glassMat, 26.5, 27.5, 5.2, 0, 2.2, 0, 24);
  baseGlass.userData.keepUv = true;

  // 2. 核心六边形混凝土主筒（0 -> 447m）
  cyl(root, concreteMat, 6.2, 11.4, 447, 0, 2.2, 0, 6);

  // 3. 标志性 Y 形三翼扶壁 + 三座外挂透明玻璃观光电梯竖井（0 -> 346m）
  const ledMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.0,
    roughness: 0.28,
    metalness: 0.25,
  });
  const ledWarmMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    emissive: 0xc084fc,
    emissiveIntensity: 0.0,
    roughness: 0.28,
    metalness: 0.25,
  });

  const cabHeights = [115, 225, 290];
  for (let i = 0; i < 3; i++) {
    const ang = (i / 3) * Math.PI * 2 + Math.PI / 6;
    const armGroup = new THREE.Group();
    armGroup.rotation.y = ang;

    // 分段收分混凝土翼墙（底部外伸 26m，至 336m 优雅收拢）
    const segs = 12;
    for (let s = 0; s < segs; s++) {
      const t0 = s / segs;
      const t1 = (s + 1) / segs;
      const y0 = 2.2 + t0 * 334;
      const h = (t1 - t0) * 334 + 0.6;
      const outreach = 25.5 * Math.pow(1 - t0, 1.38) + 6.4;
      const thick = 6.2 - t0 * 2.4;
      box(armGroup, concreteMat, thick, h, outreach, 0, y0, outreach * 0.5);
    }

    // 标志性外挂玻璃观光电梯竖井（嵌于三翼外缘之间）
    const shaftGroup = new THREE.Group();
    shaftGroup.rotation.y = Math.PI / 3;
    const shaftFrame = box(shaftGroup, concreteDark, 3.6, 338, 2.8, 0, 6, 8.2);
    shaftFrame.userData.skipLines = true;
    const shaftGlass = box(shaftGroup, shaftGlassMat, 2.6, 336, 1.4, 0, 7, 9.5);
    shaftGlass.userData.skipLines = true;
    // 电梯轿厢
    box(shaftGroup, cabMat, 2.2, 5.2, 1.8, 0, cabHeights[i], 9.6);
    armGroup.add(shaftGroup);

    // 沿三翼外缘的垂直 LED 灯带（下段冰蓝、上段紫罗兰）
    const ledLower = new THREE.Mesh(new THREE.BoxGeometry(1.0, 175, 1.0), ledMat);
    ledLower.position.set(0, 96, 16.2);
    ledLower.rotation.x = -0.068;
    armGroup.add(ledLower);

    const ledUpper = new THREE.Mesh(new THREE.BoxGeometry(0.95, 160, 0.95), ledWarmMat);
    ledUpper.position.set(0, 260, 9.6);
    ledUpper.rotation.x = -0.032;
    armGroup.add(ledUpper);

    root.add(armGroup);
  }

  // 4. 346m 主观景圆盘（Main Pod：底部 18 根放射悬挑肋 + 七层碟形悬挑体 + 全景窗格）
  const podY = 338;
  // 底部白色雷达罩锥面与放射结构肋
  cyl(root, podWhiteMat, 22.8, 10.6, 12.5, 0, podY, 0, 32);
  for (let r = 0; r < 18; r++) {
    const a = (r / 18) * Math.PI * 2;
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.65, 14.5, 1.8), concreteDark);
    rib.position.set(Math.cos(a) * 16.5, podY + 6.2, Math.sin(a) * 16.5);
    rib.rotation.y = -a + Math.PI / 2;
    rib.rotation.x = -0.72;
    root.add(rib);
  }
  // 下观景层与 360° 旋转餐厅玻璃环（带窗格贴图）
  const mainGlass1 = cyl(root, glassMat, 24.4, 23.0, 9.5, 0, podY + 12.5, 0, 36);
  mainGlass1.userData.keepUv = true;
  // 中腰白色结构环（EdgeWalk 室外空中漫步环道）
  cyl(root, podWhiteMat, 25.2, 24.8, 3.8, 0, podY + 22.0, 0, 36);
  // 上层玻璃观景带
  const mainGlass2 = cyl(root, glassMat, 22.2, 24.0, 6.2, 0, podY + 25.8, 0, 36);
  mainGlass2.userData.keepUv = true;
  // 圆盘顶部白色穹盖
  cyl(root, podWhiteMat, 11.4, 22.2, 7.6, 0, podY + 32.0, 0, 32);

  // 5. 447m 太空舱（SkyPod，带窗格贴图）
  cyl(root, podWhiteMat, 9.6, 6.6, 4.6, 0, 441.5, 0, 24);
  const skyGlass = cyl(root, glassMat, 9.6, 9.6, 5.2, 0, 446.1, 0, 24);
  skyGlass.userData.keepUv = true;
  cyl(root, podWhiteMat, 4.8, 9.6, 4.6, 0, 451.3, 0, 24);

  // 6. 102 米红白分段广播电视发射钢天线（456m -> 553.3m）
  const antennaSegs: Array<[number, number, number, number, THREE.Material]> = [
    [455.9, 26, 3.4, 4.6, antennaMat],
    [481.9, 22, 2.3, 3.4, antennaRedMat],
    [503.9, 22, 1.45, 2.3, antennaMat],
    [525.9, 16, 0.85, 1.45, antennaRedMat],
    [541.9, 11.4, 0.32, 0.85, antennaMat],
  ];
  for (const [y0, h, rt, rb, mat] of antennaSegs) {
    cyl(root, mat, rt, rb, h, 0, y0, 0, 12);
  }

  // 塔尖航空障碍闪光红灯
  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0xff3b30,
    emissive: 0xff2d20,
    emissiveIntensity: 0.4,
    roughness: 0.2,
  });
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(1.7, 10, 8), beaconMat);
  beacon.position.set(0, 554.0, 0);
  root.add(beacon);

  root.userData.setNightMode = (isNight: boolean) => {
    ledMat.emissiveIntensity = isNight ? 2.6 : 0.0;
    ledWarmMat.emissiveIntensity = isNight ? 2.3 : 0.0;
    glassMat.map = isNight ? podWinNightTex : podWinDayTex;
    glassMat.emissive.setHex(isNight ? 0xffc66d : 0x000000);
    glassMat.emissiveIntensity = isNight ? 0.65 : 0.0;
    glassMat.needsUpdate = true;
    shaftGlassMat.emissiveIntensity = isNight ? 0.85 : 0.0;
    cabMat.emissiveIntensity = isNight ? 1.8 : 0.0;
    beaconMat.emissiveIntensity = isNight ? 3.2 : 0.4;
  };

  return root;
}
