import * as THREE from "three";
import { type SurfaceKit } from "../surfaces";
import { box, stone } from "./_shared";

/**
 * 米约高架桥（Millau Viaduct / Viaduc de Millau）1:1 真实世界尺度版：
 * - 总长 2,460 m（8 跨：204 m + 6 × 342 m + 204 m），沿 +Z（北，Causse Rouge）至 -Z（南，Causse du Larzac）方向
 * - 真实 3.025% 纵坡（北低南高）与半径 20,000 m 的微弧平面线形（向西 +X 微拱）
 * - 7 座高强度混凝土桥墩（P1–P7），顶部 90 m 标志性纵向分裂为双薄壁桥肢（适应钢箱梁热胀冷缩）
 * - P2 桥墩高达 245 m + 4.2 m 梯形钢箱梁 + 87 m 白色倒 Y 形“针眼”钢索塔 = 343 m 总高
 * - 7 座索塔共 154 根（7 × 11 对）中心单索面扇形斜拉索（InstancedMesh）
 * - 塔恩河谷（Tarn Gorge）微地形护坡、河道水带与谷底多层半透明晨雾层
 * - 完整夜间照明模式（高速路面暖金灯带、7 座倒 Y 索塔与分叉桥墩冷白泛光、塔顶红色航空障碍灯）
 */
export function createMillauViaduct(_kit: SurfaceKit): THREE.Group {
  const root = new THREE.Group();

  // 真实 1:1 尺度参数（单位：米）
  const halfLen = 1230; // 全长 2,460 m: z ∈ [-1230 (South), +1230 (North)]
  const radiusR = 20000; // 真实平面微弧半径 20,000 m
  const deckWidth = 32.05; // 双向四车道 + 应急车道总宽 32.05 m
  const deckDepth = 4.2; // 梯形钢箱梁中心梁高 4.2 m
  const pylonHeight = 87.0; // 索塔高度 87 m（38 m 倒 Y 腿 + 49 m 主塔身）

  // 平面曲线偏移（中跨向西 +X 微微拱起 ~37.8 m，两端归零）
  const curveX = (z: number): number => {
    const u = z / halfLen;
    const maxBow = (halfLen * halfLen) / (2 * radiusR); // ≈ 37.82 m
    return maxBow * (1 - u * u);
  };
  const curveSlopeDXDZ = (z: number): number => {
    const maxBow = (halfLen * halfLen) / (2 * radiusR);
    return (-2 * maxBow * z) / (halfLen * halfLen);
  };

  // 真实 3.025% 纵坡：北端 (+1230) 较低，南端 (-1230) 较高
  // 令最深谷底 P2 (z = +684) 处桥面底标高 = 245 m，塔顶标高 ≈ 245 + 4.2 + 87 = 336.2 m
  const grade = 0.03025;
  const p2Z = 684;
  const deckY = (z: number): number => 245.0 + (p2Z - z) * grade;

  // 7 座桥墩位置与真实净高（从北 P1 到南 P7）
  const piers = [
    { name: "P1", z: 1026, height: 94.5 },
    { name: "P2", z: 684, height: 245.0 },
    { name: "P3", z: 342, height: 221.0 },
    { name: "P4", z: 0, height: 144.2 },
    { name: "P5", z: -342, height: 136.4 },
    { name: "P6", z: -684, height: 111.9 },
    { name: "P7", z: -1026, height: 77.6 },
  ];

  // 材质定义
  const concreteMat = stone(0xd4d1c8, 0.82, 0.04); // B60 高性能浅暖灰混凝土桥墩
  const concreteDarkMat = stone(0x8e8c84, 0.88, 0.05); // 墩顶支座与伸缩缝阴影
  const steelDeckMat = new THREE.MeshStandardMaterial({
    color: 0xdce4ec, // 亮银白流线型钢箱梁外腹板与整流翼缘
    roughness: 0.42,
    metalness: 0.46,
  });
  const pylonMat = new THREE.MeshStandardMaterial({
    color: 0xeef2f6, // 标志性纯白钢索塔
    roughness: 0.36,
    metalness: 0.34,
  });
  const cableMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.28,
    metalness: 0.35,
  });
  const windScreenMat = new THREE.MeshStandardMaterial({
    color: 0xbfd7ea,
    roughness: 0.22,
    metalness: 0.15,
    transparent: true,
    opacity: 0.46,
    side: THREE.DoubleSide,
  });
  const abutmentMat = stone(0xb7b3a8, 0.9, 0.03);

  const riverMat = new THREE.MeshStandardMaterial({
    color: 0x2f5d6a,
    roughness: 0.24,
    metalness: 0.18,
  });

  // 路面 Canvas 纹理（双向四车道 + 中央分隔带 + 白色虚线）
  let roadTexture: THREE.CanvasTexture | null = null;
  if (typeof document !== "undefined") {
    const cv = document.createElement("canvas");
    cv.width = 256;
    cv.height = 512;
    const ctx = cv.getContext("2d");
    if (ctx) {
      ctx.fillStyle = "#363b42";
      ctx.fillRect(0, 0, 256, 512);
      // 细微沥青颗粒
      for (let i = 0; i < 900; i++) {
        const rx = (i * 73) % 256;
        const ry = (i * 137) % 512;
        ctx.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.06)";
        ctx.fillRect(rx, ry, 2, 2);
      }
      // 中央拉索锚固分隔带
      ctx.fillStyle = "#8a929a";
      ctx.fillRect(114, 0, 28, 512);
      ctx.fillStyle = "#c4ccd4";
      ctx.fillRect(112, 0, 3, 512);
      ctx.fillRect(141, 0, 3, 512);
      // 外侧应急车道实线
      ctx.fillStyle = "#e8edf2";
      ctx.fillRect(24, 0, 4, 512);
      ctx.fillRect(228, 0, 4, 512);
      // 双向行车道虚线
      for (let y = 0; y < 512; y += 64) {
        ctx.fillRect(68, y + 10, 3, 30);
        ctx.fillRect(185, y + 10, 3, 30);
      }
      roadTexture = new THREE.CanvasTexture(cv);
      roadTexture.wrapS = THREE.ClampToEdgeWrapping;
      roadTexture.wrapT = THREE.RepeatWrapping;
      roadTexture.repeat.set(1, 28);
      roadTexture.colorSpace = THREE.SRGBColorSpace;
    }
  }
  const roadMat = new THREE.MeshStandardMaterial({
    color: roadTexture ? 0xffffff : 0x3b4048,
    map: roadTexture,
    roughness: 0.84,
    metalness: 0.08,
  });

  // 1. 塔恩河谷微地形（河道 + 两端高原台地护坡，令各高度桥墩自然落地）
  // 塔恩河（位于北端 P1–P2 之间谷底，约 z ≈ +820）
  const riverPts = [
    new THREE.Vector3(-480, 1.2, 680),
    new THREE.Vector3(-180, 1.2, 770),
    new THREE.Vector3(60, 1.2, 835),
    new THREE.Vector3(280, 1.2, 910),
    new THREE.Vector3(520, 1.2, 990),
  ];
  const riverCurve = new THREE.CatmullRomCurve3(riverPts);
  const riverGeo = new THREE.TubeGeometry(riverCurve, 28, 22, 6, false);
  riverGeo.scale(1, 0.06, 1);
  const riverMesh = new THREE.Mesh(riverGeo, riverMat);
  riverMesh.userData.skipLines = true;
  root.add(riverMesh);

  // 北桥台（Causse Rouge，z = +1230）与南桥台（Causse du Larzac，z = -1230）混凝土重力式桥台
  for (const [endZ, dir] of [
    [halfLen, 1],
    [-halfLen, -1],
  ] as const) {
    const ey = deckY(endZ);
    const ex = curveX(endZ);
    const yaw = Math.atan(curveSlopeDXDZ(endZ));
    const abut = new THREE.Group();
    abut.position.set(ex, 0, endZ);
    abut.rotation.y = yaw;
    // 落地式阶梯混凝土桥台柱与侧翼挡墙（直接落至卫星地形表面 y=0，无突兀假山锥）
    box(abut, abutmentMat, deckWidth + 6, ey + 2, 26, 0, (ey + 2) / 2, dir * 13);
    box(abut, concreteDarkMat, deckWidth + 10, 12, 34, 0, 6, dir * 15);
    box(abut, roadMat, deckWidth - 2, 1.4, 34, 0, ey + deckDepth + 0.1, dir * 17);
    root.add(abut);
  }

  // 2. 分段微弧 + 3.025% 纵坡梯形流线型钢箱梁桥面与透明防风屏障
  const deckSegs = 48;
  const dz = (halfLen * 2) / deckSegs;
  const roadGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.0,
    roughness: 0.35,
  });

  // 梯形钢箱梁截面（宽 32.05m，底宽 10m，高 4.2m）
  const boxShape = new THREE.Shape();
  boxShape.moveTo(-deckWidth / 2, deckDepth);
  boxShape.lineTo(deckWidth / 2, deckDepth);
  boxShape.lineTo(deckWidth / 2 - 2.2, deckDepth - 1.3);
  boxShape.lineTo(5.6, 0);
  boxShape.lineTo(-5.6, 0);
  boxShape.lineTo(-deckWidth / 2 + 2.2, deckDepth - 1.3);
  boxShape.closePath();

  const segExtrudeGeo = new THREE.ExtrudeGeometry(boxShape, {
    depth: dz + 0.8,
    bevelEnabled: false,
    steps: 1,
  });
  segExtrudeGeo.translate(0, 0, -(dz + 0.8) / 2);

  const roadStripGeo = new THREE.PlaneGeometry(deckWidth - 1.6, dz + 0.6);
  roadStripGeo.rotateX(-Math.PI / 2);

  for (let i = 0; i < deckSegs; i++) {
    const z0 = -halfLen + i * dz;
    const z1 = z0 + dz;
    const zm = (z0 + z1) / 2;
    const xm = curveX(zm);
    const ym = deckY(zm);
    const yaw = Math.atan(curveSlopeDXDZ(zm));
    const pitch = Math.atan(grade); // +Z 向下倾（北低南高）

    const segGroup = new THREE.Group();
    segGroup.position.set(xm, ym, zm);
    segGroup.rotation.order = "YXZ";
    segGroup.rotation.y = yaw;
    segGroup.rotation.x = pitch;

    const girder = new THREE.Mesh(segExtrudeGeo, steelDeckMat);
    segGroup.add(girder);

    const road = new THREE.Mesh(roadStripGeo, roadMat);
    road.position.y = deckDepth + 0.14;
    road.userData.keepUv = true;
    road.userData.skipLines = true;
    segGroup.add(road);

    // 两侧 3 米高透明防风屏障 + 夜间暖金灯带
    for (const sx of [-1, 1]) {
      // 外侧亮白整流翼缘护栏
      const fairing = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.25, dz + 0.5), pylonMat);
      fairing.position.set(sx * (deckWidth / 2 - 0.2), deckDepth - 0.2, 0);
      fairing.userData.skipLines = true;
      segGroup.add(fairing);

      const screen = new THREE.Mesh(new THREE.BoxGeometry(0.45, 3.2, dz + 0.4), windScreenMat);
      screen.position.set(sx * (deckWidth / 2 - 0.55), deckDepth + 1.6, 0);
      screen.userData.skipLines = true;
      segGroup.add(screen);

      const lightStrip = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.7, dz + 0.3), roadGlowMat);
      lightStrip.position.set(sx * (deckWidth / 2 - 1.5), deckDepth + 0.65, 0);
      lightStrip.userData.skipLines = true;
      segGroup.add(lightStrip);
    }

    root.add(segGroup);
  }

  // 3. 七座标志性混凝土桥墩（下段单柱收分 + 顶部 90 m 纵向双肢分叉）与 87 m 白色倒 Y 形钢索塔
  const beaconMats: THREE.MeshStandardMaterial[] = [];
  const cableData: Array<{ p0: THREE.Vector3; p1: THREE.Vector3 }> = [];

  for (const pier of piers) {
    const pz = pier.z;
    const px = curveX(pz);
    const py = deckY(pz); // 桥面底标高
    const groundY = 0;
    const yaw = Math.atan(curveSlopeDXDZ(pz));

    const pierGroup = new THREE.Group();
    pierGroup.position.set(px, 0, pz);
    pierGroup.rotation.y = yaw;

    // 混凝土扩大基础台
    box(pierGroup, concreteDarkMat, 22, 6, 16, 0, groundY + 1, 0);

    // 桥墩主体：真实米约高架桥顶部 90 m 纵向分裂为双薄壁桥肢（若总高不足 95 m 则按比例分叉）
    const splitH = 90;
    const splitBaseY = py - splitH;
    const lowerH = Math.max(0, splitBaseY - groundY);

    if (lowerH > 2) {
      // 下段渐缩多边形混凝土空心主墩（沿 X 较宽、沿 Z 较纤细，横截面略带菱形倒角）
      const lowerGeo = new THREE.CylinderGeometry(1.0, 1.38, lowerH, 6);
      lowerGeo.scale(10.8, 1, 6.4);
      const lowerMesh = new THREE.Mesh(lowerGeo, concreteMat);
      lowerMesh.position.set(0, groundY + lowerH / 2, 0);
      pierGroup.add(lowerMesh);

      // 墩身垂直凹槽装饰筋（增强高耸视觉层次）
      for (const sx of [-1, 1]) {
        box(pierGroup, concreteDarkMat, 1.4, lowerH, 2.2, sx * 9.8, groundY + lowerH / 2, 0);
      }
    }

    // 上段 90 m 标志性纵向双薄壁分叉桥肢（Y 字形向桥面两侧展开，中间留出通透“针眼”缝隙）
    const bladeSegs = 6;
    const segH = splitH / bladeSegs;
    for (const sz of [-1, 1]) {
      for (let k = 0; k < bladeSegs; k++) {
        const t0 = k / bladeSegs;
        const t1 = (k + 1) / bladeSegs;
        const tm = (t0 + t1) / 2;
        const yCenter = splitBaseY + tm * splitH;
        // 越接近桥面，双肢纵向间距越宽（从 1.6m 柔和张开至 4.8m），横向收窄
        const zOffset = sz * (1.6 + 3.2 * Math.pow(tm, 0.85));
        const bladeW = 18.2 - 4.6 * tm;
        const bladeThick = 3.2 - 0.7 * tm;
        box(pierGroup, concreteMat, bladeW, segH + 0.35, bladeThick, 0, yCenter, zOffset);
      }
      // 墩顶球形支座横梁
      box(pierGroup, concreteDarkMat, 14.8, 2.8, 3.6, 0, py - 1.4, sz * 4.8);
    }

    // 4. 桥面之上 87 m 白色倒 Y 形钢索塔（38 m 分叉腿 + 49 m 纤细主塔尖）
    const pylonBaseY = py + deckDepth;
    const legH = 38.0;
    const mastH = pylonHeight - legH; // 49.0 m

    // 倒 Y 形双分叉钢腿（沿 Z 纵向展开，形成经典“倒针眼”造型）
    for (const sz of [-1, 1]) {
      const legBottomZ = sz * 5.2;
      const legTopZ = sz * 0.9;
      const dx = 0;
      const dy = legH;
      const dzLeg = legTopZ - legBottomZ;
      const legLen = Math.hypot(dy, dzLeg);
      const legMesh = new THREE.Mesh(new THREE.BoxGeometry(4.2, legLen, 3.0), pylonMat);
      legMesh.position.set(dx, pylonBaseY + legH / 2, (legBottomZ + legTopZ) / 2);
      legMesh.rotation.x = Math.atan2(dzLeg, dy);
      pierGroup.add(legMesh);
    }

    // 上段 49 m 渐缩白色钢主塔身（菱形/六边形截面向塔尖收分）
    const mastGeo = new THREE.CylinderGeometry(0.85, 2.85, mastH, 6);
    mastGeo.scale(1.2, 1, 1.65);
    const mastMesh = new THREE.Mesh(mastGeo, pylonMat);
    mastMesh.position.set(0, pylonBaseY + legH + mastH / 2, 0);
    pierGroup.add(mastMesh);

    // 塔顶红色航空障碍警示灯
    const bMat = new THREE.MeshStandardMaterial({
      color: 0xff3b30,
      emissive: 0xff2211,
      emissiveIntensity: 0.4,
      roughness: 0.25,
    });
    beaconMats.push(bMat);
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(1.45, 10, 8), bMat);
    beacon.position.set(0, pylonBaseY + pylonHeight + 1.4, 0);
    beacon.userData.skipLines = true;
    pierGroup.add(beacon);

    root.add(pierGroup);

    // 5. 收集 11 对扇形斜拉索世界坐标（7 座塔 × 11 对 = 154 根真实斜拉索！）
    const pairs = 11;
    for (let j = 0; j < pairs; j++) {
      const frac = j / (pairs - 1); // 0 = 最短近索，1 = 最长远索
      const anchorY = pylonBaseY + 42.0 + frac * 31.0; // 索塔锚固高度：桥面以上 42 m – 73 m
      const spanDist = 30.0 + frac * 124.0; // 桥面锚固距塔：30 m – 154 m

      for (const side of [-1, 1]) {
        const targetZ = pz + side * spanDist;
        if (Math.abs(targetZ) > halfLen - 14) continue;
        const p0 = new THREE.Vector3(px, anchorY, pz);
        const p1 = new THREE.Vector3(curveX(targetZ), deckY(targetZ) + deckDepth + 0.5, targetZ);
        cableData.push({ p0, p1 });
      }
    }
  }

  // InstancedMesh 批量渲染全部 154 根扇形斜拉索
  const cableGeo = new THREE.CylinderGeometry(0.58, 0.58, 1, 5);
  const cableInst = new THREE.InstancedMesh(cableGeo, cableMat, cableData.length);
  cableInst.userData.skipLines = true;
  const dummy = new THREE.Object3D();
  const upVec = new THREE.Vector3(0, 1, 0);
  const dirVec = new THREE.Vector3();
  const midVec = new THREE.Vector3();

  cableData.forEach(({ p0, p1 }, idx) => {
    dirVec.subVectors(p1, p0);
    const len = dirVec.length();
    midVec.addVectors(p0, p1).multiplyScalar(0.5);
    dummy.position.copy(midVec);
    dummy.quaternion.setFromUnitVectors(upVec, dirVec.normalize());
    dummy.scale.set(1, len, 1);
    dummy.updateMatrix();
    cableInst.setMatrixAt(idx, dummy.matrix);
  });
  cableInst.instanceMatrix.needsUpdate = true;
  root.add(cableInst);

  // 6. 塔恩河谷多层半透明晨雾云带（谷底 30 m–95 m 漂浮云雾，突出“云端之桥”标志性视觉）
  let mistTexture: THREE.CanvasTexture | null = null;
  if (typeof document !== "undefined") {
    const cv = document.createElement("canvas");
    cv.width = 256;
    cv.height = 256;
    const ctx = cv.getContext("2d");
    if (ctx) {
      const grad = ctx.createRadialGradient(128, 128, 10, 128, 128, 124);
      grad.addColorStop(0, "rgba(244, 248, 255, 0.58)");
      grad.addColorStop(0.5, "rgba(232, 240, 250, 0.26)");
      grad.addColorStop(1, "rgba(225, 236, 248, 0.0)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 256, 256);
      mistTexture = new THREE.CanvasTexture(cv);
      mistTexture.colorSpace = THREE.SRGBColorSpace;
    }
  }
  const mistMat = new THREE.MeshBasicMaterial({
    color: 0xf4f8ff,
    map: mistTexture,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const mistLayers = [
    { x: -45, y: 42, z: 640, sx: 620, sz: 720 },
    { x: 55, y: 68, z: 460, sx: 680, sz: 680 },
    { x: -20, y: 94, z: 260, sx: 580, sz: 620 },
    { x: 35, y: 58, z: 820, sx: 540, sz: 560 },
    { x: -30, y: 80, z: -80, sx: 560, sz: 640 },
    { x: 40, y: 108, z: 520, sx: 520, sz: 580 },
  ];
  for (const m of mistLayers) {
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(m.sx, m.sz), mistMat);
    plane.rotation.x = -Math.PI / 2;
    plane.position.set(m.x, m.y, m.z);
    plane.userData.keepUv = true;
    plane.userData.skipLines = true;
    root.add(plane);
  }

  // 7. 完整夜间照明模式
  root.userData.setNightMode = (isNight: boolean) => {
    roadGlowMat.emissiveIntensity = isNight ? 2.2 : 0.0;
    pylonMat.emissive.setHex(isNight ? 0xbbe0ff : 0x000000);
    pylonMat.emissiveIntensity = isNight ? 0.52 : 0.0;
    concreteMat.emissive.setHex(isNight ? 0x647a94 : 0x000000);
    concreteMat.emissiveIntensity = isNight ? 0.22 : 0.0;
    cableMat.emissive.setHex(isNight ? 0x93c5fd : 0x000000);
    cableMat.emissiveIntensity = isNight ? 0.38 : 0.0;
    mistMat.color.setHex(isNight ? 0x7a96b8 : 0xf4f8ff);
    mistMat.opacity = isNight ? 0.24 : 0.46;
    for (const bm of beaconMats) {
      bm.emissiveIntensity = isNight ? 3.0 : 0.4;
    }
  };

  return root;
}
