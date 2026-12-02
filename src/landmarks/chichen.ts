import * as THREE from "three";
import { mapped, type SurfaceKit } from "../surfaces";
import {
  box,
  cyl,
  frustumGeo,
  addPyramidArrisFeatures,
  serpentHead,
  stone,
} from "./_shared";

/**
 * 奇琴伊察 · 库库尔坎羽蛇神金字塔（El Castillo）、大球场、武士神庙柱廊与蜗牛天文台
 * - 9 层精细收分玛雅石台 + 每层凹入镶板、檐口线脚与圆角砌石过渡
 * - 四面 91 级精细阶梯（共 364 级 + 顶台 = 365 天）+ 斜坡护墙（Alfardas）与北侧羽蛇神头
 * - 顶层神殿精细浮雕额枋、三门廊柱、羽蛇神门楣与雕刻屋冠（Roof Comb）
 * - 周边犹加敦热带丛林树冠群（InstancedMesh）与武士神庙千柱廊
 * - 夜景模式（Kukulkan Nights 玛雅声光秀）：暖金与翡翠绿泛光勾勒九层阶梯与羽蛇投影
 */
export function createChichenItza(kit: SurfaceKit) {
  const root = new THREE.Group();

  const lime = mapped(kit.chichen, { roughness: 0.88, metersPerTile: 3.6, bumpScale: 0.45 });
  const limeLight = mapped(kit.chichen, { color: 0xf2dcb4, roughness: 0.84, metersPerTile: 3.2, bumpScale: 0.35 });
  const dark = mapped(kit.chichen, { color: 0xa67a4e, roughness: 0.92, metersPerTile: 3.2, bumpScale: 0.4 });
  const accent = mapped(kit.chichen, { color: 0xe6c48c, roughness: 0.86, metersPerTile: 3.4, bumpScale: 0.38 });
  const comb = mapped(kit.chichen, { color: 0xd4a060, roughness: 0.88, metersPerTile: 3.0 });
  const chamberMat = stone(0x231a12, 0.96, 0.02);
  const turfMat = mapped(kit.grass, { color: 0x4b6e35, roughness: 0.96, metersPerTile: 12, bumpScale: 0.25 });
  const plazaMat = mapped(kit.chichen, { color: 0xcab895, roughness: 0.94, metersPerTile: 8, bumpScale: 0.25 });

  // 1. 犹加敦大广场草坪与石灰岩仪仗地面
  const lawn = new THREE.Mesh(new THREE.CylinderGeometry(165, 175, 0.8, 36), turfMat);
  lawn.position.set(-22, -0.45, -10);
  lawn.userData.skipLines = true;
  root.add(lawn);

  const plaza = new THREE.Mesh(new THREE.BoxGeometry(82, 0.35, 82), plazaMat);
  plaza.position.set(0, -0.05, 0);
  plaza.userData.skipLines = true;
  root.add(plaza);

  // 2. 库库尔坎金字塔主体（9 层收分梯台 + 凹入玛雅矩形镶板 + 檐口线脚）
  let y = 0;
  let size = 55.3;
  const tierH = 2.65;
  for (let i = 0; i < 9; i++) {
    const next = size - 4.35;
    const layer = new THREE.Mesh(frustumGeo(size, next + 0.45, tierH), i % 2 === 0 ? lime : accent);
    layer.position.y = y;
    root.add(layer);

    // 顶部檐口压顶石条
    const cornice = new THREE.Mesh(frustumGeo(next + 0.72, next + 0.55, 0.26), limeLight);
    cornice.position.y = y + tierH - 0.24;
    cornice.userData.skipLines = true;
    root.add(cornice);

    // 四面经典三联凹入镶板（Recessed Mayan Panels）
    const half = size / 2;
    const panelW = Math.max(2.2, (size - 12.5) * 0.19);
    for (const yaw of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
      const panel = new THREE.Group();
      for (const side of [-1, 1]) {
        const px = side * (half * 0.54);
        box(panel, dark, panelW, 1.55, 0.36, px, y + 0.48, -half + 0.22);
        box(panel, limeLight, panelW * 0.78, 1.05, 0.44, px, y + 0.72, -half + 0.16);
      }
      panel.rotation.y = yaw;
      root.add(panel);
    }

    y += tierH;
    size = next;
  }

  // 四角通天大脊线与棱角过渡
  addPyramidArrisFeatures(root, 55.3, y, 0, 0x2c271e, 0x9a8462);

  // 3. 顶层库库尔坎神殿（三层收分台座 + 浮雕额枋 + 羽蛇柱门廊 + 雕刻屋冠）
  const topY = y;
  box(root, limeLight, 15.2, 0.6, 15.2, 0, topY, 0);
  box(root, lime, 13.8, 6.2, 13.8, 0, topY + 0.6, 0);
  // 神殿中部腰线与上檐双层线脚（Puuc / Toltec 风格雕带）
  box(root, accent, 14.3, 0.45, 14.3, 0, topY + 4.4, 0);
  box(root, dark, 14.1, 1.15, 14.1, 0, topY + 4.85, 0);
  box(root, limeLight, 14.6, 0.55, 14.6, 0, topY + 6.0, 0);

  // 四面幽暗神殿门洞与雕刻石门框
  for (const yaw of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
    const door = new THREE.Group();
    box(door, limeLight, 4.4, 4.6, 0.9, 0, topY + 0.6, -6.75);
    box(door, chamberMat, 3.2, 3.9, 1.4, 0, topY + 0.6, -6.55);
    door.rotation.y = yaw;
    root.add(door);
  }
  // 北侧主入口双羽蛇石柱（Serpent Columns）
  for (const sx of [-1.25, 1.25]) {
    cyl(root, accent, 0.42, 0.5, 4.1, sx, topY + 0.6, -6.85, 10);
    box(root, limeLight, 1.05, 0.42, 1.05, sx, topY + 4.65, -6.85);
  }
  // 镂空装饰屋冠（Roof Comb / Merlons）
  box(root, comb, 13.4, 1.6, 1.6, 0, topY + 6.55, 0);
  for (let i = 0; i < 9; i++) {
    box(root, comb, 0.95, 2.2, 1.1, -5.6 + i * 1.4, topY + 8.15, 0);
  }

  // 4. 四面 91 级精细仪仗阶梯 + 连续倾斜护墙（Alfardas）+ 北侧羽蛇神头
  // 阶梯自底端 (z = -29.2, y = 0) 向上延伸至顶台边缘 (z = -6.4, y = topY)，右手系下绕 X 轴需负旋 (-stairPitch)
  const stairZ0 = -29.2;
  const stairZ1 = -6.4;
  const stairRun = stairZ1 - stairZ0; // 22.8m
  const stairRise = topY; // 23.85m
  const stairLen = Math.hypot(stairRise, stairRun);
  const stairPitch = Math.atan2(stairRise, stairRun);
  const stairMidZ = (stairZ0 + stairZ1) * 0.5;
  const stairMidY = stairRise * 0.5;

  for (const dir of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
    const stair = new THREE.Group();
    // 阶梯斜坡实体底板（紧贴台阶下方，杜绝底部镂空漏光）
    const rampGeo = new THREE.BoxGeometry(8.6, 1.4, stairLen);
    const ramp = new THREE.Mesh(rampGeo, lime);
    ramp.position.set(0, stairMidY - 0.55, stairMidZ + 0.35);
    ramp.rotation.x = -stairPitch;
    ramp.userData.skipLines = true;
    stair.add(ramp);

    // 46 道高密石阶（InstancedMesh 极省性能）
    const stepCount = 46;
    const stepGeo = new THREE.BoxGeometry(8.4, 0.54, 0.85);
    const stepInst = new THREE.InstancedMesh(stepGeo, dark, stepCount);
    const sDummy = new THREE.Object3D();
    for (let i = 0; i < stepCount; i++) {
      const t = i / (stepCount - 1);
      sDummy.position.set(0, 0.27 + t * (stairRise - 0.3), stairZ0 + t * stairRun);
      sDummy.updateMatrix();
      stepInst.setMatrixAt(i, sDummy.matrix);
    }
    stepInst.instanceMatrix.needsUpdate = true;
    stair.add(stepInst);

    // 两侧连续斜坡护墙（Alfardas）——与阶梯同倾角平行贴合
    for (const sx of [-1, 1]) {
      const alfGeo = new THREE.BoxGeometry(1.15, 2.0, stairLen + 0.6);
      const alf = new THREE.Mesh(alfGeo, limeLight);
      alf.position.set(sx * 4.75, stairMidY + 0.25, stairMidZ);
      alf.rotation.x = -stairPitch;
      stair.add(alf);
    }

    if (dir === 0) {
      // 羽蛇神头仅设于北侧主阶梯底端，且吻部朝北（-Z）向外
      serpentHead(stair, dark, -4.75, -30.5, Math.PI);
      serpentHead(stair, dark, 4.75, -30.5, Math.PI);
    }
    stair.rotation.y = dir;
    root.add(stair);
  }

  // 5. 大球场（Great Ball Court，位于库库尔坎西北方 -X, -Z）
  const court = new THREE.Group();
  // 两侧垂直高墙 + 底部斜坡长凳（Sloped Benches）+ 美洲虎神庙
  for (const sx of [-1, 1]) {
    box(court, lime, 10.5, 8.4, 96, sx * 22, 0, 0);
    box(court, limeLight, 11.2, 0.7, 97, sx * 22, 8.4, 0);
    box(court, accent, 3.6, 2.2, 92, sx * 15.2, 0, 0);
  }
  // 北南两端神殿（North & South Temples）
  box(court, accent, 38, 2.4, 10, 0, 0, -51);
  box(court, lime, 14, 5.2, 7.5, 0, 2.4, -52);
  box(court, chamberMat, 5.5, 3.4, 1.5, 0, 2.4, -48.5);
  box(court, accent, 38, 2.4, 10, 0, 0, 51);
  box(court, lime, 18, 4.6, 7.5, 0, 2.4, 52);
  // 东墙南端美洲虎神庙（Temple of the Jaguars）
  box(court, lime, 11, 7.5, 12, 22, 8.4, 38);
  box(court, chamberMat, 4.2, 4.2, 1.5, 16.8, 9.2, 38);
  // 两侧石雕球环
  const ringL = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.28, 8, 16), limeLight);
  ringL.position.set(-16.2, 6.4, 0);
  ringL.rotation.y = Math.PI / 2;
  const ringR = ringL.clone();
  ringR.position.x = 16.2;
  court.add(ringL, ringR);
  court.position.set(-118, 0, -88);
  root.add(court);

  // 6. 蜗牛天文台（El Caracol，位于西南侧）
  const caracol = new THREE.Group();
  box(caracol, lime, 30, 3.4, 30, 0, 0, 0);
  box(caracol, accent, 22, 2.4, 22, 0, 3.4, 0);
  cyl(caracol, limeLight, 8.8, 9.6, 12.2, 0, 5.8, 0, 24);
  cyl(caracol, accent, 9.4, 9.4, 0.65, 0, 17.8, 0, 24);
  cyl(caracol, lime, 6.8, 7.2, 6.8, 0, 18.4, 0, 20);
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(7.2, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.52),
    lime,
  );
  dome.position.set(0, 25.0, 0);
  caracol.add(dome);
  box(caracol, chamberMat, 3.0, 4.2, 1.2, 0, 6.2, -9.4);
  box(caracol, chamberMat, 2.0, 2.4, 1.1, 3.2, 20.0, -6.5);
  caracol.position.set(-72, 0, 58);
  root.add(caracol);

  // 7. 武士神庙与千柱廊（Temple of the Warriors，位于东侧 -X）
  const warriors = new THREE.Group();
  for (let t = 0; t < 4; t++) {
    const s = 34 - t * 4.4;
    box(warriors, t % 2 === 0 ? lime : accent, s, 2.4, s, 0, t * 2.4, 0);
  }
  box(warriors, limeLight, 14, 5.0, 12, 0, 9.6, 0);
  box(warriors, chamberMat, 5.2, 3.6, 1.4, -7.1, 9.6, 0);
  // 前方千柱群（InstancedMesh 36 根方柱）
  const colGeo = new THREE.BoxGeometry(0.95, 3.8, 0.95);
  const colInst = new THREE.InstancedMesh(colGeo, limeLight, 36);
  const cDummy = new THREE.Object3D();
  let cIdx = 0;
  for (let gx = 0; gx < 6; gx++) {
    for (let gz = 0; gz < 6; gz++) {
      cDummy.position.set(-22 - gx * 3.4, 1.9, -12 + gz * 4.8);
      cDummy.updateMatrix();
      colInst.setMatrixAt(cIdx++, cDummy.matrix);
    }
  }
  colInst.instanceMatrix.needsUpdate = true;
  warriors.add(colInst);
  warriors.position.set(-96, 0, 6);
  root.add(warriors);

  // 8. 犹加敦热带丛林树冠外环（InstancedMesh，营造丛林古遗迹氛围）
  const treeMat = stone(0x274d24, 0.92, 0.02);
  const treeGeo = new THREE.DodecahedronGeometry(4.8, 1);
  const treeCount = 72;
  const treeInst = new THREE.InstancedMesh(treeGeo, treeMat, treeCount);
  const tDummy = new THREE.Object3D();
  let seed = 505;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < treeCount; i++) {
    const a = (i / treeCount) * Math.PI * 2 + (rand() - 0.5) * 0.14;
    const r = 74 + rand() * 78;
    const tx = Math.cos(a) * r - 18;
    const tz = Math.sin(a) * r - 10;
    const sc = 0.85 + rand() * 0.95;
    tDummy.position.set(tx, 3.4 * sc, tz);
    tDummy.scale.set(sc * 1.15, sc * 0.85, sc * 1.15);
    tDummy.rotation.y = rand() * Math.PI * 2;
    tDummy.updateMatrix();
    treeInst.setMatrixAt(i, tDummy.matrix);
  }
  treeInst.instanceMatrix.needsUpdate = true;
  treeInst.userData.skipLines = true;
  root.add(treeInst);

  // 9. 夜间模式（Kukulkan Nights 玛雅声光秀暖金/翡翠泛光）
  const northLight = new THREE.PointLight(0xffb454, 0, 140, 1.35);
  northLight.position.set(0, 14, -44);
  const westLight = new THREE.PointLight(0xffa040, 0, 130, 1.4);
  westLight.position.set(42, 16, 0);
  const crownLight = new THREE.PointLight(0xffe0a6, 0, 95, 1.45);
  crownLight.position.set(0, topY + 14, -12);
  root.add(northLight, westLight, crownLight);

  root.userData.setNightMode = (isNight: boolean) => {
    northLight.intensity = isNight ? 4.4 : 0.0;
    westLight.intensity = isNight ? 3.2 : 0.0;
    crownLight.intensity = isNight ? 2.6 : 0.0;

    lime.emissive.setHex(isNight ? 0x422a10 : 0x000000);
    lime.emissiveIntensity = isNight ? 0.28 : 0.0;
    accent.emissive.setHex(isNight ? 0x4c3012 : 0x000000);
    accent.emissiveIntensity = isNight ? 0.32 : 0.0;
    limeLight.emissive.setHex(isNight ? 0x5c3c16 : 0x000000);
    limeLight.emissiveIntensity = isNight ? 0.38 : 0.0;
    comb.emissive.setHex(isNight ? 0x563510 : 0x000000);
    comb.emissiveIntensity = isNight ? 0.34 : 0.0;
  };

  return root;
}
