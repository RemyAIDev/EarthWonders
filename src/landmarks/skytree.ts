import * as THREE from "three";
import { type SurfaceKit } from "../surfaces";
import { box, cyl, stone } from "./_shared";

/**
 * 东京晴空塔（Tokyo Skytree）
 * 1:1 真实比例（总高 634 米，世界第一高塔）：
 * 传统日本蓝白“晴空塔白（Skytree White）”涂装，底部正三角形断面平滑渐变为
 * 320m 处正圆形断面（そり与むくり传统曲率美学）、内置“心柱”抗震核心、
 * 350m 天望甲板（Tembo Deck）、450m 天望回廊（Tembo Galleria）与 634m 广播塔尖，
 * 夜间点亮标志性“粹（蓝青）/ 雅（江户紫）”主题灯光。
 */
export function createTokyoSkytree(_kit: SurfaceKit): THREE.Group {
  const root = new THREE.Group();

  const skytreeWhite = new THREE.MeshStandardMaterial({
    color: 0xe6eff5, // 晴空塔白（白瓷淡蓝）
    roughness: 0.32,
    metalness: 0.45,
  });
  const trussSteel = new THREE.MeshStandardMaterial({
    color: 0xcbd8e3,
    roughness: 0.35,
    metalness: 0.62,
  });
  const deckGlassMat = new THREE.MeshStandardMaterial({
    color: 0x1e3a5f,
    roughness: 0.14,
    metalness: 0.82,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.05,
  });
  const coreLightMat = new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    emissive: 0x38bdf8, // 夜间“粹”之隅田川水蓝核心光柱
    emissiveIntensity: 0.04,
    roughness: 0.25,
  });

  // 1. 晴空街道裙房基座（Solamachi）
  box(root, stone(0xcbd5e1, 0.85, 0.08), 96, 4.0, 74, 0, 0, 0);
  box(root, skytreeWhite, 52, 16, 44, 0, 4.0, 0);

  // 2. 内部“心柱”减震核心筒（0 -> 495m，夜间散发“粹”水蓝光芒）
  cyl(root, coreLightMat, 4.8, 7.6, 495, 0, 4.0, 0, 16);

  // 3. 下三角 -> 上圆渐变钢桁架外筒（0 -> 495m，24 层水平环箍 + 18 条曲面主肋）
  const levels = 24;
  const maxBodyH = 495;
  const ringSegs = 18;

  // 计算高度 t ∈ [0, 1] 处，第 k 方位角的 (x, z) 轮廓点（底部三角形 -> 顶部圆形）
  const sampleProfile = (t: number, k: number): [number, number] => {
    const a = (k / ringSegs) * Math.PI * 2;
    const baseR = 38 * Math.pow(1 - t * 0.78, 1.25) + 7.2;
    // 三角形谐波调制 cos(3a)，随高度平滑衰减至 0（320m 以上成为正圆）
    const triBlend = Math.max(0, 1 - t / 0.68);
    const r = baseR * (1 + 0.24 * triBlend * Math.cos(3 * a));
    return [Math.cos(a) * r, Math.sin(a) * r];
  };

  // 构建 18 条纵向渐变主钢管肋（TubeGeometry 流畅表现下三角上圆曲线）
  for (let k = 0; k < ringSegs; k++) {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= levels; i++) {
      const t = i / levels;
      const y = 4.0 + t * (maxBodyH - 4.0);
      const [x, z] = sampleProfile(t, k);
      pts.push(new THREE.Vector3(x, y, z));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const ribRadius = k % 6 === 0 ? 1.15 : 0.62; // 三角顶角主柱更粗壮
    const ribGeo = new THREE.TubeGeometry(curve, 28, ribRadius, 6, false);
    const rib = new THREE.Mesh(ribGeo, k % 6 === 0 ? skytreeWhite : trussSteel);
    rib.userData.skipLines = true;
    root.add(rib);
  }

  // 每层水平环箍（InstancedMesh 直线段闭合）
  const hoopSegments: Array<{ p0: THREE.Vector3; p1: THREE.Vector3 }> = [];
  for (let i = 1; i < levels; i++) {
    const t = i / levels;
    const y = 4.0 + t * (maxBodyH - 4.0);
    for (let k = 0; k < ringSegs; k++) {
      const [x0, z0] = sampleProfile(t, k);
      const [x1, z1] = sampleProfile(t, (k + 1) % ringSegs);
      hoopSegments.push({
        p0: new THREE.Vector3(x0, y, z0),
        p1: new THREE.Vector3(x1, y, z1),
      });
    }
  }
  const hoopGeo = new THREE.CylinderGeometry(0.45, 0.45, 1, 5);
  const hoopInst = new THREE.InstancedMesh(hoopGeo, trussSteel, hoopSegments.length);
  const dummy = new THREE.Object3D();
  const up = new THREE.Vector3(0, 1, 0);
  const dir = new THREE.Vector3();
  hoopSegments.forEach((seg, idx) => {
    dir.subVectors(seg.p1, seg.p0);
    const len = dir.length();
    dummy.position.addVectors(seg.p0, seg.p1).multiplyScalar(0.5);
    dummy.quaternion.setFromUnitVectors(up, dir.normalize());
    dummy.scale.set(1, len, 1);
    dummy.updateMatrix();
    hoopInst.setMatrixAt(idx, dummy.matrix);
  });
  hoopInst.instanceMatrix.needsUpdate = true;
  root.add(hoopInst);

  // 4. 350m 天望甲板（Tembo Deck，三层悬挑玻璃环）
  cyl(root, skytreeWhite, 22.5, 16.5, 6.0, 0, 340, 0, 36);
  cyl(root, deckGlassMat, 23.2, 22.8, 12.0, 0, 346, 0, 36);
  cyl(root, skytreeWhite, 16.5, 22.5, 6.0, 0, 358, 0, 36);

  // 5. 450m 天望回廊（Tembo Galleria，螺旋观景玻璃管环）
  cyl(root, skytreeWhite, 14.2, 12.2, 4.0, 0, 443, 0, 32);
  cyl(root, deckGlassMat, 14.8, 14.6, 8.5, 0, 447, 0, 32);
  cyl(root, skytreeWhite, 11.2, 14.2, 4.0, 0, 455.5, 0, 32);

  // 6. 广播发射天线（495m -> 634m，阶梯圆筒收分）
  cyl(root, skytreeWhite, 4.4, 6.2, 55, 0, 495, 0, 16);
  cyl(root, skytreeWhite, 2.4, 4.0, 45, 0, 550, 0, 14);
  cyl(root, trussSteel, 0.55, 2.0, 39, 0, 595, 0, 12);

  // 夜间“雅”之紫色装饰光环（天望甲板与回廊眉灯）
  const accentRingMat = new THREE.MeshStandardMaterial({
    color: 0xc084fc,
    emissive: 0xa855f7,
    emissiveIntensity: 0.05,
    roughness: 0.2,
  });
  for (const ry of [345, 359, 446, 456]) {
    const rr = ry < 400 ? 23.6 : 15.2;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(rr, 0.7, 6, 40), accentRingMat);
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
    coreLightMat.emissiveIntensity = isNight ? 1.55 : 0.04;
    deckGlassMat.emissiveIntensity = isNight ? 1.45 : 0.05;
    accentRingMat.emissiveIntensity = isNight ? 1.9 : 0.05;
    beaconMat.emissiveIntensity = isNight ? 2.4 : 0.35;
  };

  return root;
}
