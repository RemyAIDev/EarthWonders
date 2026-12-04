import * as THREE from "three";
import { mapped, type SurfaceKit } from "../surfaces";
import {
  stone,
  box,
  cyl,
  archSlab,
  ring,
  partialRing,
  extrudeY,
} from "./_shared";

function intactOuter(i: number, count: number) {
  const t = i / count;
  // 北侧完整的四层壮丽拱券弧面 (t 沿 0° ~ 180° 分布，对应 z <= 0 北半球)
  return t <= 0.50 || t >= 0.99;
}

/**
 * 罗马斗兽场（Colosseum · 意大利罗马）
 * 严格还原现存世界遗产废墟形态：
 * - 北侧完整保留四层 48.5 m 洞石叠柱拱券外墙 + 第四层阁楼与遮阳帆布桅座
 * - 东西断口矗立 19 世纪斯泰恩（Stern）与瓦拉迪尔（Valadier）巨型三角砖砌斜撑扶壁
 * - 南侧外墙大面积坍塌缺失，仅余参差残破的内圈砖石拱墙（14~28 m 不等）与坍塌露骨的放射状看台残基
 * - 内部完整展露东半侧复原木沙角斗地面与西半侧深邃地下角斗室（Hypogeum）石墙迷宫
 */
export function createColosseum(kit: SurfaceKit) {
  const root = new THREE.Group();
  root.name = "colosseum";

  const travertine = mapped(kit.colosseum, {
    color: 0xf2e3c8,
    roughness: 0.82,
    metersPerTile: 4.2,
    bumpScale: 0.55,
  });
  const trim = mapped(kit.colosseum, { color: 0xe6cfa8, roughness: 0.85, metersPerTile: 4 });
  const seatMat = mapped(kit.colosseum, { color: 0xd9b896, roughness: 0.9, metersPerTile: 5 });
  const brickSpurMat = mapped(kit.colosseum, { color: 0xd6b48e, roughness: 0.90, metersPerTile: 4.0 });
  const ruinBrickMat = mapped(kit.colosseum, { color: 0xdec4a2, roughness: 0.92, metersPerTile: 4.2 });
  const voidMat = stone(0x281a12, 0.98);
  const sand = mapped(kit.arena, { color: 0xe5c898, roughness: 0.94, metersPerTile: 8, bumpScale: 0.2 });

  // 1. 北侧完整三层拱廊 + 第四层阁楼（仅覆盖北半弧 a ∈ [-0.02π, 1.00π]，总高 48.5 m）
  const a0 = -0.02 * Math.PI;
  const a1 = 1.00 * Math.PI;
  root.add(new THREE.Mesh(extrudeY(partialRing(96, 80, 88, 73, a0, a1, 56), 38.0), travertine));

  // 北侧内圈高墙（承接北看台与北外墙，保持完整高度 ~32 m）
  root.add(new THREE.Mesh(extrudeY(partialRing(88, 73, 76, 63, a0, a1, 48), 32.0), travertine));

  // 2. 南侧坍塌废墟轮廓：外墙完全缺失，仅存参差不齐、高低起伏的残破内圈砖石拱墙（14 m ~ 29 m）
  //    通过 16 段不等高残墙弧段 + 锯齿状残破顶缘，彻底消除「完整体育场」观感
  const southSegs = 16;
  const southHeightProfile = [
    30.5, 27.0, 24.5, 22.0, 18.5, 16.5, 19.0, 15.0,
    14.5, 17.5, 16.0, 19.5, 23.0, 25.5, 28.0, 31.0,
  ];
  for (let s = 0; s < southSegs; s++) {
    const sa0 = Math.PI + (s / southSegs) * Math.PI;
    const sa1 = Math.PI + ((s + 1) / southSegs) * Math.PI + 0.008;
    const sh = southHeightProfile[s];
    const mat = travertine;
    const segMesh = new THREE.Mesh(extrudeY(partialRing(87.5, 72.5, 79.5, 65.8, sa0, sa1, 6), sh), mat);
    root.add(segMesh);

    // 残墙顶部参差断块（模拟坍塌后的风化残垣轮廓）
    const midA = (sa0 + sa1) * 0.5;
    const capH = 1.4 + ((s * 7) % 3) * 1.1;
    const capMesh = new THREE.Mesh(
      extrudeY(partialRing(86.8, 71.8, 81.2, 67.2, sa0 + 0.03, sa1 - 0.03, 4), capH),
      ruinBrickMat,
    );
    capMesh.position.y = sh;
    root.add(capMesh);

    // 南侧外露的残破砖石拱窗洞（仅在对应高度存在的楼层生成，绝不悬空）
    const dummyArch = new THREE.Object3D();
    for (const archY of [1.8, 13.0, 23.5]) {
      if (archY + 6.5 > sh) continue;
      for (const frac of [0.28, 0.72]) {
        const aa = sa0 + frac * (sa1 - sa0);
        const ax = Math.cos(aa) * 87.2;
        const az = -Math.sin(aa) * 72.2;
        const aMesh = new THREE.Mesh(archSlab(3.9, 6.6, 2.4, 0.95), voidMat);
        aMesh.position.set(ax, archY, az);
        aMesh.lookAt(0, archY, 0);
        root.add(aMesh);
        void dummyArch;
      }
    }
    void midA;
  }

  // 3. 东西两侧著名的斯泰恩 (Stern) 与瓦拉迪尔 (Valadier) 19世纪砖砌大三角斜撑扶壁
  const eastSpurGeo = new THREE.BufferGeometry();
  const eastSpurPts = new Float32Array([
    95.5, 0, -3,   95.5, 48.5, -3,   95.5, 0, 12,
    90.0, 0, -3,   90.0, 48.5, -3,   90.0, 0, 12,
    95.5, 0, -3,   90.0, 0, -3,      95.5, 48.5, -3,
    90.0, 0, -3,   90.0, 48.5, -3,   95.5, 48.5, -3,
    95.5, 48.5, -3, 90.0, 48.5, -3,  95.5, 0, 12,
    90.0, 48.5, -3, 90.0, 0, 12,     95.5, 0, 12,
  ]);
  eastSpurGeo.setAttribute("position", new THREE.BufferAttribute(eastSpurPts, 3));
  eastSpurGeo.computeVertexNormals();
  root.add(new THREE.Mesh(eastSpurGeo, brickSpurMat));

  const westSpurGeo = new THREE.BufferGeometry();
  const westSpurPts = new Float32Array([
    -95.5, 0, -3,   -95.5, 0, 12,   -95.5, 48.5, -3,
    -90.0, 0, -3,   -90.0, 0, 12,   -90.0, 48.5, -3,
    -95.5, 0, -3,   -95.5, 48.5, -3, -90.0, 0, -3,
    -90.0, 0, -3,   -95.5, 48.5, -3, -90.0, 48.5, -3,
    -95.5, 48.5, -3, -95.5, 0, 12,   -90.0, 48.5, -3,
    -90.0, 48.5, -3, -95.5, 0, 12,   -90.0, 0, 12,
  ]);
  westSpurGeo.setAttribute("position", new THREE.BufferAttribute(westSpurPts, 3));
  westSpurGeo.computeVertexNormals();
  root.add(new THREE.Mesh(westSpurGeo, brickSpurMat));

  // 4. 北侧第四层阁楼实墙与檐口 (38.0m ~ 48.5m，含阁楼总高精准 48.5 米)
  const attic = new THREE.Mesh(extrudeY(partialRing(96.8, 80.8, 90, 74.5, a0, a1, 44), 10.5), trim);
  attic.position.y = 38.0;
  root.add(attic);

  for (const y of [11.2, 22.8, 34.8]) {
    const cornice = new THREE.Mesh(extrudeY(partialRing(97.2, 81.2, 95, 79, a0, a1, 44), 0.7), trim);
    cornice.position.y = y;
    root.add(cornice);
  }

  // 5. 看台废墟分层：
  //    - 底层环场矮石台（Podium）环绕角斗场
  //    - 北半侧保留较高残存看台（至 ~24 m），南半侧大幅坍塌降低（仅至 ~11 m）并裸露放射状砖砌承重隔墙
  const podium = new THREE.Mesh(extrudeY(ring(38, 29, 33.5, 25.5, 48), 4.6), trim);
  podium.position.y = 1.2;
  root.add(podium);

  // 底层残存低矮看台（全周残存至 ~10 m）
  const lowCavea = [
    { ox: 46, oz: 37, ix: 38, iz: 29, y: 2.0, h: 3.4 },
    { ox: 56, oz: 45, ix: 46, iz: 37, y: 5.2, h: 3.6 },
    { ox: 66, oz: 53.5, ix: 56, iz: 45, y: 8.6, h: 3.2 },
  ];
  for (const step of lowCavea) {
    const mesh = new THREE.Mesh(extrudeY(ring(step.ox, step.oz, step.ix, step.iz, 48), step.h), seatMat);
    mesh.position.y = step.y;
    root.add(mesh);
  }

  // 上层看台仅残存于北半侧（partialRing，南侧大面积坍塌！）
  const northUpperCavea = [
    { ox: 74, oz: 60.5, ix: 64, iz: 52, y: 11.8, h: 4.0 },
    { ox: 82, oz: 67.5, ix: 72, iz: 59, y: 15.8, h: 4.4 },
    { ox: 88, oz: 72.5, ix: 80, iz: 65.5, y: 20.2, h: 4.8 },
  ];
  for (const step of northUpperCavea) {
    const mesh = new THREE.Mesh(
      extrudeY(partialRing(step.ox, step.oz, step.ix, step.iz, -0.05 * Math.PI, 1.05 * Math.PI, 40), step.h),
      seatMat,
    );
    mesh.position.y = step.y;
    root.add(mesh);
  }

  // 南半侧裸露的 18 道放射状砖石承重拱墙残垣（对应实景坍塌看台下方露出的砖石骨骼！）
  for (let i = 0; i < 18; i++) {
    const a = Math.PI + ((i + 0.5) / 18) * Math.PI;
    const rx = Math.cos(a);
    const rz = -Math.sin(a);
    const wallLen = 28;
    const wallH = 10.5 + ((i * 5) % 4) * 1.8;
    const radWall = new THREE.Mesh(new THREE.BoxGeometry(1.5, wallH, wallLen), ruinBrickMat);
    radWall.position.set(rx * 66, wallH / 2 + 2.0, rz * 53);
    radWall.lookAt(0, wallH / 2 + 2.0, 0);
    radWall.userData.skipLines = true;
    root.add(radWall);
  }

  // 6. 地宫角斗士通道与猛兽升降井 (Hypogeum Subterranean Labyrinth)
  for (let ix = -4; ix <= 4; ix++) {
    box(root, ruinBrickMat, 0.9, 3.8, 44, ix * 6.4, 0, 0);
  }
  for (let iz = -3; iz <= 3; iz++) {
    box(root, ruinBrickMat, 56, 3.8, 0.9, 0, 0, iz * 6.2);
  }

  // 角斗场地面：东侧重建木结构沙土地面 (x > 0)，西侧完全裸露地下迷宫 (x < 0)
  const floorShape = new THREE.Shape();
  floorShape.moveTo(0, -23);
  floorShape.absellipse(0, 0, 35, 23, -Math.PI / 2, Math.PI / 2, false, 0);
  floorShape.lineTo(0, -23);
  const floorGeo = new THREE.ShapeGeometry(floorShape, 32);
  floorGeo.rotateX(-Math.PI / 2);
  const floor = new THREE.Mesh(floorGeo, sand);
  floor.position.y = 3.9;
  root.add(floor);

  // 7. 北侧完整的 1~3 层叠柱式拱门与立柱 (Doric, Ionic, Corinthian tiers on North facade)
  const dummy = new THREE.Object3D();
  const archGeo = archSlab(4.2, 7.6, 3.2, 1.0);
  const levels = [
    { y: 1.8, count: 80, rx: 95.5, rz: 79.5 },
    { y: 13.0, count: 80, rx: 95.5, rz: 79.5 },
    { y: 24.4, count: 76, rx: 95.3, rz: 79.3 },
  ];
  let total = 0;
  for (const level of levels) {
    for (let i = 0; i < level.count; i++) if (intactOuter(i, level.count)) total += 1;
  }
  const arches = new THREE.InstancedMesh(archGeo, voidMat, total);
  const frames = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.48, 0.55, 11.5, 8), trim, total);
  let n = 0;
  for (const level of levels) {
    for (let i = 0; i < level.count; i++) {
      if (!intactOuter(i, level.count)) continue;
      const a = (i / level.count) * Math.PI * 2;
      const x = Math.cos(a) * level.rx;
      const z = -Math.sin(a) * level.rz;
      dummy.position.set(x, level.y, z);
      dummy.lookAt(0, level.y, 0);
      dummy.updateMatrix();
      arches.setMatrixAt(n, dummy.matrix);
      dummy.position.set(x * 0.993, level.y + 4.8, z * 0.993);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      frames.setMatrixAt(n, dummy.matrix);
      n += 1;
    }
  }
  root.add(arches);
  root.add(frames);

  // 8. 第四层遮阳帆布（Velarium）木桅杆石制插座与窗孔（仅北侧完整外墙）
  for (let i = 0; i < 40; i++) {
    if (!intactOuter(i, 40)) continue;
    const a = (i / 40) * Math.PI * 2;
    const x = Math.cos(a) * 93.6;
    const z = -Math.sin(a) * 77.6;
    if (i % 2 === 0) {
      box(root, voidMat, 2.4, 3.2, 1.2, x, 40.5, z);
    } else {
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.35, 0.35, 16), trim);
      disc.rotation.z = Math.PI / 2;
      disc.position.set(Math.cos(a) * 96.2, 43.2, -Math.sin(a) * 80.2);
      disc.lookAt(0, 43.2, 0);
      root.add(disc);
    }
  }

  for (let i = 0; i < 24; i++) {
    if (!intactOuter(i, 24)) continue;
    const a = (i / 24) * Math.PI * 2;
    cyl(root, trim, 0.32, 0.38, 5.5, Math.cos(a) * 94, 48.0, -Math.sin(a) * 78, 8);
  }

  // 9. 夜间古罗马遗址暖琥珀探照与拱券内透光
  const nightArenaLight = new THREE.PointLight(0xff9e3d, 0, 155, 1.55);
  nightArenaLight.position.set(0, 14, 0);
  root.add(nightArenaLight);
  const nightNorthLight = new THREE.PointLight(0xffb45c, 0, 140, 1.55);
  nightNorthLight.position.set(0, 26, -68);
  root.add(nightNorthLight);

  root.userData.hasInspection = true;
  root.userData.setNightMode = (night: boolean) => {
    const amber = night ? 0x8f5014 : 0x000000;
    const brickGlow = night ? 0x7a3214 : 0x000000;
    for (const mat of [travertine, trim, seatMat, sand]) {
      mat.emissive.setHex(amber);
      mat.emissiveIntensity = night ? 0.18 : 0;
    }
    for (const bmat of [brickSpurMat, ruinBrickMat]) {
      bmat.emissive.setHex(brickGlow);
      bmat.emissiveIntensity = night ? 0.16 : 0;
    }
    nightArenaLight.intensity = night ? 520 : 0;
    nightNorthLight.intensity = night ? 460 : 0;
  };

  return root;
}
