import * as THREE from "three";
import { type SurfaceKit } from "../surfaces";
import { box, cyl, stone } from "./_shared";

/**
 * 东京晴空塔（Tokyo Skytree）高拟真重塑版（总高 634 米）：
 * 完整还原世界第一高塔的真实结构美学：
 * - 底部三足鼎立正三角形基座（3 根粗壮钢桁架角柱 + 底部拱形大跨度挑空）
 * - 0–495m 全高度致密“晴空塔白（#eef4f8）”三维交叉斜撑钢桁架（Diagrid InstancedMesh）
 * - 下三角向 320m 处正圆形平滑渐变的日本传统“反（Sori）”凹曲线
 * - 350m 天望甲板（倒锥形钢托裙 + 三层深蓝全景玻璃圆鼓）
 * - 450m 天望回廊（标志性外挑螺旋玻璃空中步道）
 * - 495–634m 阶梯圆筒广播发射塔尖 + 夜间“粹（水蓝）/ 雅（江户紫）”主题灯光。
 */
export function createTokyoSkytree(_kit: SurfaceKit): THREE.Group {
  const root = new THREE.Group();

  const skytreeWhite = new THREE.MeshStandardMaterial({
    color: 0xeef4f8, // 明亮通透的晴空塔白
    roughness: 0.34,
    metalness: 0.18,
  });
  const trussSilver = new THREE.MeshStandardMaterial({
    color: 0xdce6ee,
    roughness: 0.36,
    metalness: 0.28,
  });
  const deckGlassMat = new THREE.MeshStandardMaterial({
    color: 0x26486e,
    roughness: 0.18,
    metalness: 0.38,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.04,
  });
  const coreLightMat = new THREE.MeshStandardMaterial({
    color: 0xd8eef8,
    emissive: 0x38bdf8, // 夜间“粹”隅田川水蓝心柱光
    emissiveIntensity: 0.04,
    roughness: 0.3,
  });

  // 1. 晴空街道裙房（Solamachi）底座
  box(root, stone(0xd4dce4, 0.86, 0.06), 104, 4.0, 82, 0, 0, 0);
  box(root, skytreeWhite, 58, 14, 48, 0, 4.0, 0);

  // 2. 内部“心柱”钢筋混凝土减震核心筒（0 -> 495m）
  cyl(root, coreLightMat, 4.2, 7.2, 495, 0, 4.0, 0, 18);

  // 3. 精确下三角 -> 上圆渐变轮廓函数（带日本刀“反 Sori”优雅凹曲率）
  const ringNodes = 18; // 18 等分（3 的倍数，精确对齐正三角形 3 个顶角 k = 0, 6, 12）
  const sampleProfile = (y: number, k: number): THREE.Vector3 => {
    const a = (k / ringNodes) * Math.PI * 2;
    // 真实晴空塔半径收分曲线：底座半径 ~38m，至 340m 处收拢至 ~13.5m，上方至 495m 收至 ~7.5m
    const baseR =
      y <= 345
        ? 13.5 + 24.5 * Math.pow(1 - y / 345, 1.55)
        : 7.5 + 6.0 * Math.pow(1 - (y - 345) / 150, 1.15);
    // 三角形谐波（底座强三角 -> 320m 完全变为正圆）
    const triFactor = Math.max(0, 1 - y / 320);
    const r = baseR * (1 + 0.25 * triFactor * triFactor * Math.cos(3 * a));
    return new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r);
  };

  // 4. 构建致密三维钢桁架网壳（水平环箍 + X 形交叉斜撑 Diagrid，全部合并至单次 InstancedMesh）
  // 下塔身 4m -> 342m（24 层），上塔身 364m -> 495m（10 层）
  const strutList: Array<{ p0: THREE.Vector3; p1: THREE.Vector3; radius: number }> = [];

  const addLatticeBand = (yStart: number, yEnd: number, layers: number, baseThick: number) => {
    for (let i = 0; i < layers; i++) {
      const y0 = yStart + (i / layers) * (yEnd - yStart);
      const y1 = yStart + ((i + 1) / layers) * (yEnd - yStart);
      const tScale = 1 - (y0 / 500) * 0.42;
      const rHoop = baseThick * 0.72 * tScale;
      const rDiag = baseThick * 0.82 * tScale;

      for (let k = 0; k < ringNodes; k++) {
        const kNext = (k + 1) % ringNodes;
        const p00 = sampleProfile(y0, k);
        const p10 = sampleProfile(y0, kNext);
        const p01 = sampleProfile(y1, k);
        const p11 = sampleProfile(y1, kNext);

        // 水平环梁
        strutList.push({ p0: p01, p1: p11, radius: rHoop });
        // 交叉斜撑（真正形成晴空塔标志性的白色菱形/三角形钢网结构！）
        strutList.push({ p0: p00, p1: p11, radius: rDiag });
        strutList.push({ p0: p10, p1: p01, radius: rDiag });
      }
    }
  };

  addLatticeBand(4, 336, 22, 0.68);
  addLatticeBand(364, 442, 6, 0.52);
  addLatticeBand(458, 495, 4, 0.44);

  // 将所有桁架杆件写入高效 InstancedMesh
  const unitCyl = new THREE.CylinderGeometry(1, 1, 1, 5);
  const latticeInst = new THREE.InstancedMesh(unitCyl, skytreeWhite, strutList.length);
  const dummy = new THREE.Object3D();
  const up = new THREE.Vector3(0, 1, 0);
  const dir = new THREE.Vector3();

  strutList.forEach((s, idx) => {
    dir.subVectors(s.p1, s.p0);
    const len = dir.length();
    dummy.position.addVectors(s.p0, s.p1).multiplyScalar(0.5);
    dummy.quaternion.setFromUnitVectors(up, dir.normalize());
    dummy.scale.set(s.radius, len, s.radius);
    dummy.updateMatrix();
    latticeInst.setMatrixAt(idx, dummy.matrix);
  });
  latticeInst.instanceMatrix.needsUpdate = true;
  root.add(latticeInst);

  // 5. 底部三足鼎立巨型三角主柱（0 -> 340m，强化正三角形三棱视觉骨架）
  for (const cornerK of [0, 6, 12]) {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 24; i++) {
      const y = 4 + (i / 24) * 332;
      pts.push(sampleProfile(y, cornerK));
    }
    const legGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 28, 1.45, 7, false);
    const leg = new THREE.Mesh(legGeo, skytreeWhite);
    leg.userData.skipLines = true;
    root.add(leg);
  }

  // 6. 350m 天望甲板（Tembo Deck：倒锥形白色钢托裙 + 三层深蓝全景玻璃圆鼓 + 白色结构环）
  cyl(root, skytreeWhite, 23.8, 13.8, 12.0, 0, 326, 0, 36); // 下部外扩托裙
  cyl(root, skytreeWhite, 24.4, 24.4, 2.2, 0, 338, 0, 36);
  cyl(root, deckGlassMat, 24.0, 24.0, 16.5, 0, 340.2, 0, 36); // 三层全景玻璃观景鼓
  // 观景鼓中间细白结构腰带
  cyl(root, skytreeWhite, 24.5, 24.5, 1.4, 0, 347.5, 0, 36);
  cyl(root, skytreeWhite, 24.6, 24.6, 2.4, 0, 356.7, 0, 36);
  cyl(root, skytreeWhite, 13.6, 23.6, 6.0, 0, 359.1, 0, 36); // 顶部收口盖

  // 7. 450m 天望回廊（Tembo Galleria：标志性外挑玻璃管环）
  cyl(root, skytreeWhite, 15.6, 11.4, 4.5, 0, 440, 0, 32);
  cyl(root, deckGlassMat, 16.0, 15.8, 9.5, 0, 444.5, 0, 32);
  cyl(root, skytreeWhite, 10.6, 15.6, 4.5, 0, 454.0, 0, 32);

  // 8. 495–634m 阶梯圆筒广播发射天线（Gain Tower）
  cyl(root, skytreeWhite, 5.2, 7.6, 48, 0, 495, 0, 18);
  cyl(root, trussSilver, 3.2, 4.8, 46, 0, 543, 0, 16);
  cyl(root, skytreeWhite, 0.65, 2.6, 45, 0, 589, 0, 12);

  // 夜间“雅”之江户紫装饰光环（天望甲板与回廊眉灯）
  const accentRingMat = new THREE.MeshStandardMaterial({
    color: 0xc084fc,
    emissive: 0xa855f7,
    emissiveIntensity: 0.04,
    roughness: 0.2,
  });
  for (const [ry, rr] of [
    [339, 24.9],
    [358, 24.9],
    [444, 16.4],
    [455, 16.4],
  ]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(rr, 0.72, 6, 42), accentRingMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = ry;
    ring.userData.skipLines = true;
    root.add(ring);
  }

  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0xff3b30,
    emissive: 0xff2211,
    emissiveIntensity: 0.35,
    roughness: 0.2,
  });
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(1.7, 8, 6), beaconMat);
  beacon.position.set(0, 635.2, 0);
  beacon.userData.skipLines = true;
  root.add(beacon);

  root.userData.setNightMode = (isNight: boolean) => {
    coreLightMat.emissiveIntensity = isNight ? 1.65 : 0.04;
    deckGlassMat.emissiveIntensity = isNight ? 1.45 : 0.04;
    accentRingMat.emissiveIntensity = isNight ? 1.9 : 0.04;
    skytreeWhite.emissive.setHex(isNight ? 0x162d47 : 0x000000);
    skytreeWhite.emissiveIntensity = isNight ? 0.26 : 0.0;
    beaconMat.emissiveIntensity = isNight ? 2.4 : 0.35;
  };

  return root;
}
