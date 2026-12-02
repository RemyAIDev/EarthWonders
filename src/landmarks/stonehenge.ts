import * as THREE from "three";
import { type SurfaceKit } from "../surfaces";
import { stone } from "./_shared";

/**
 * 程序化生成索尔兹伯里风化萨森巨石与地衣苔藓纹理（告别纯色方盒积木感）
 */
function makeSarsenStoneTexture(): THREE.CanvasTexture {
  const w = 512;
  const h = 512;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;

  const grad = g.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0.0, "#9c988c");
  grad.addColorStop(0.45, "#878478");
  grad.addColorStop(1.0, "#68665c");
  g.fillStyle = grad;
  g.fillRect(0, 0, w, h);

  // 粗粒硅质砂岩斑驳风化肌理
  let s = 301;
  const rand = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
  for (let i = 0; i < 420; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const r = 3 + rand() * 14;
    const bright = rand() > 0.5;
    g.fillStyle = bright ? "rgba(210, 206, 192, 0.14)" : "rgba(55, 54, 48, 0.16)";
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  }

  // 标志性英国灰绿/浅黄地衣与苔藓斑块（Lichen Patches）
  for (let i = 0; i < 75; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const rx = 5 + rand() * 18;
    const ry = 4 + rand() * 12;
    g.fillStyle = rand() > 0.45 ? "rgba(138, 152, 108, 0.28)" : "rgba(182, 174, 122, 0.22)";
    g.beginPath();
    g.ellipse(x, y, rx, ry, rand() * Math.PI, 0, Math.PI * 2);
    g.fill();
  }

  // 垂直雨水蚀痕与风化裂纹
  for (let v = 0; v < 24; v++) {
    const x = rand() * w;
    g.fillStyle = "rgba(42, 42, 38, 0.18)";
    g.fillRect(x, 0, 1.5 + rand() * 2.5, h);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 构建自然风化、带微倒角与有机凹凸起伏的巨石几何体（取代生硬直角 BoxGeometry）
 */
function makeWeatheredMonolithGeo(
  w: number,
  h: number,
  d: number,
  seed: number,
  taperTop = 0.08,
): THREE.BufferGeometry {
  const geo = new THREE.BoxGeometry(w, h, d, 4, 6, 3);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    const hFrac = (y + h / 2) / h; // 0..1
    const edgeFactor = Math.abs(x / (w * 0.5)) * Math.abs(z / (d * 0.5));
    // 顶部轻微风化收窄与棱角微倒圆
    const taper = 1 - hFrac * taperTop - edgeFactor * 0.08;
    const n1 = Math.sin(y * 1.4 + x * 2.1 + seed * 3.1) * 0.09;
    const n2 = Math.cos(y * 1.9 - z * 2.5 + seed * 5.3) * 0.08;
    const nY = Math.sin(x * 2.3 + z * 2.7 + seed * 1.7) * 0.06;
    x = x * taper + n1 * w * 0.38;
    z = z * taper + n2 * d * 0.42;
    y = y + (hFrac > 0.85 ? nY * h * 0.25 : 0);
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * 巨石阵（Stonehenge）
 * 英国威尔特郡索尔兹伯里平原新石器时代巨石天文环阵：
 * - 外围微起伏草丘、环形土堤与壕沟（Henge）
 * - 30 柱风化萨森巨石外环 + 贴合圆环曲率的弧形石过梁（保留东北完整、西南风化缺口）
 * - 威尔士蓝砂岩内环与马蹄阵
 * - 中央 5 座高大三石塔马蹄阵（Trilithons）与祭坛石
 * - 精确对齐夏至日出方位（东北 ~50°）的踵石（Heel Stone）与夜间柔和考古地灯
 */
export function createStonehenge(_kit: SurfaceKit): THREE.Group {
  const root = new THREE.Group();

  const sarsenTex = makeSarsenStoneTexture();
  const turfMat = stone(0x4b6e39, 0.96, 0.02);
  const ditchMat = stone(0x3f5e30, 0.97, 0.02);
  const sarsenMat = new THREE.MeshStandardMaterial({
    map: sarsenTex,
    color: 0xb2aea2,
    roughness: 0.92,
    metalness: 0.03,
    emissive: 0x000000,
    emissiveIntensity: 0.0,
  });
  const sarsenDark = new THREE.MeshStandardMaterial({
    map: sarsenTex,
    color: 0x8e8a7f,
    roughness: 0.94,
    metalness: 0.03,
    emissive: 0x000000,
    emissiveIntensity: 0.0,
  });
  const bluestoneMat = new THREE.MeshStandardMaterial({
    map: sarsenTex,
    color: 0x62707a,
    roughness: 0.9,
    metalness: 0.05,
    emissive: 0x000000,
    emissiveIntensity: 0.0,
  });

  // 1. 索尔兹伯里平原微隆草丘 + 环形土堤与壕沟
  const baseDisc = new THREE.Mesh(new THREE.CylinderGeometry(52, 56, 1.2, 48), turfMat);
  baseDisc.position.set(0, 0.4, 0);
  baseDisc.userData.skipLines = true;
  root.add(baseDisc);

  const bankRing = new THREE.Mesh(new THREE.TorusGeometry(46, 2.2, 10, 56), ditchMat);
  bankRing.rotation.x = Math.PI / 2;
  bankRing.scale.set(1, 1, 0.42);
  bankRing.position.set(0, 1.0, 0);
  bankRing.userData.skipLines = true;
  root.add(bankRing);

  // 2. 外圈风化萨森巨石环（半径 16.5m，共 30 个柱位）
  const outerR = 16.5;
  const standingSet = new Set([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 15, 16, 21, 22, 26, 27, 28, 29]);
  const lintelSet = new Set([0, 1, 2, 3, 4, 5, 6, 7, 27, 28, 29]);

  for (let i = 0; i < 30; i++) {
    const a = (i / 30) * Math.PI * 2;
    const x = Math.cos(a) * outerR;
    const z = Math.sin(a) * outerR;

    if (standingSet.has(i)) {
      const h = 4.15 + (i % 3) * 0.14;
      const geo = makeWeatheredMonolithGeo(2.15, h, 1.2, 10 + i, 0.1);
      const upright = new THREE.Mesh(geo, i % 3 === 0 ? sarsenDark : sarsenMat);
      upright.position.set(x, 1.0 + h / 2, z);
      upright.rotation.y = -a + Math.PI / 2;
      upright.userData.keepUv = true;
      upright.userData.skipLines = true;
      root.add(upright);
    } else if (i % 2 === 0) {
      // 倒塌半埋的风化巨石
      const fGeo = makeWeatheredMonolithGeo(2.0, 0.95, 3.8, 50 + i, 0.05);
      const fallen = new THREE.Mesh(fGeo, sarsenDark);
      fallen.position.set(x * 1.06, 1.2, z * 1.06);
      fallen.rotation.y = -a + 0.35;
      fallen.userData.keepUv = true;
      fallen.userData.skipLines = true;
      root.add(fallen);
    }

    if (lintelSet.has(i) && standingSet.has((i + 1) % 30)) {
      const aNext = ((i + 1) / 30) * Math.PI * 2;
      const aMid = (a + aNext) / 2;
      const lx = Math.cos(aMid) * outerR;
      const lz = Math.sin(aMid) * outerR;
      // 微弯曲过梁贴合外圆弧线
      const lGeo = makeWeatheredMonolithGeo(3.55, 0.88, 1.28, 90 + i, 0.04);
      const lintel = new THREE.Mesh(lGeo, sarsenMat);
      lintel.position.set(lx, 1.0 + 4.35 + 0.44, lz);
      lintel.rotation.y = -aMid + Math.PI / 2;
      lintel.userData.keepUv = true;
      lintel.userData.skipLines = true;
      root.add(lintel);
    }
  }

  // 3. 内圈威尔士蓝砂岩环（半径 12.2m，自然风化细柱）
  for (let i = 0; i < 24; i++) {
    if (i % 5 === 3) continue;
    const a = (i / 24) * Math.PI * 2 + 0.1;
    const h = 1.95 + (i % 4) * 0.24;
    const bGeo = makeWeatheredMonolithGeo(0.95, h, 0.72, 140 + i, 0.16);
    const bs = new THREE.Mesh(bGeo, bluestoneMat);
    bs.position.set(Math.cos(a) * 12.2, 1.0 + h / 2, Math.sin(a) * 12.2);
    bs.rotation.y = -a + Math.PI / 2;
    bs.userData.keepUv = true;
    bs.userData.skipLines = true;
    root.add(bs);
  }

  // 4. 中央 5 座巨型三石塔马蹄阵（Trilithons，开口朝东北夏至日出方位）
  const trilithonAngles = [1.55, 2.25, 3.05, 3.85, 4.55];
  const trilithonHeights = [6.2, 6.9, 7.6, 6.8, 6.1];
  trilithonAngles.forEach((ang, idx) => {
    const r = 7.4;
    const h = trilithonHeights[idx];
    const g = new THREE.Group();
    g.position.set(Math.cos(ang) * r, 1.0, Math.sin(ang) * r);
    g.rotation.y = -ang + Math.PI / 2;

    const leftU = new THREE.Mesh(makeWeatheredMonolithGeo(2.2, h, 1.4, 200 + idx * 3, 0.1), sarsenMat);
    leftU.position.set(-1.35, h / 2, 0);
    leftU.userData.keepUv = true;
    leftU.userData.skipLines = true;
    g.add(leftU);

    const rH = idx === 2 ? h * 0.72 : h;
    const rightU = new THREE.Mesh(makeWeatheredMonolithGeo(2.2, rH, 1.4, 201 + idx * 3, 0.1), sarsenDark);
    rightU.position.set(1.35, rH / 2, 0);
    rightU.userData.keepUv = true;
    rightU.userData.skipLines = true;
    g.add(rightU);

    if (idx !== 2) {
      const topL = new THREE.Mesh(makeWeatheredMonolithGeo(5.0, 1.18, 1.48, 202 + idx * 3, 0.05), sarsenMat);
      topL.position.set(0, h + 0.56, 0);
      topL.userData.keepUv = true;
      topL.userData.skipLines = true;
      g.add(topL);
    } else {
      const fallenL = new THREE.Mesh(makeWeatheredMonolithGeo(4.4, 1.0, 1.38, 215, 0.05), sarsenDark);
      fallenL.position.set(0.6, 0.5, 2.3);
      fallenL.rotation.y = 0.25;
      fallenL.userData.keepUv = true;
      fallenL.userData.skipLines = true;
      g.add(fallenL);
    }
    root.add(g);
  });

  // 中央祭坛石（Altar Stone）
  const altar = new THREE.Mesh(makeWeatheredMonolithGeo(4.6, 0.65, 1.18, 230, 0.04), bluestoneMat);
  altar.position.set(-1.5, 1.25, 0.4);
  altar.rotation.y = 0.72;
  altar.userData.keepUv = true;
  altar.userData.skipLines = true;
  root.add(altar);

  // 5. 夏至日出踵石（Heel Stone，距圆心 38m，精确对齐夏至轴线）
  const solsticeAng = Math.PI * 0.25;
  const heel = new THREE.Mesh(makeWeatheredMonolithGeo(2.6, 5.1, 2.3, 250, 0.22), sarsenMat);
  heel.position.set(Math.cos(solsticeAng) * 38, 3.4, -Math.sin(solsticeAng) * 38);
  heel.rotation.z = -0.14;
  heel.userData.keepUv = true;
  heel.userData.skipLines = true;
  root.add(heel);

  // 6. 夜间柔和考古暖地灯（勾勒风化三石塔剪影）
  const nightLamp = new THREE.PointLight(0xffd28a, 0, 72, 1.65);
  nightLamp.position.set(0, 6.5, 0);
  root.add(nightLamp);

  const axisMarkerMat = new THREE.MeshStandardMaterial({
    color: 0xffd27d,
    emissive: 0xffb347,
    emissiveIntensity: 0.0,
    roughness: 0.4,
  });
  const axisBar = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.14, 34), axisMarkerMat);
  axisBar.position.set(Math.cos(solsticeAng) * 19, 1.08, -Math.sin(solsticeAng) * 19);
  axisBar.rotation.y = -solsticeAng + Math.PI / 2;
  axisBar.visible = false;
  root.add(axisBar);

  root.userData.setNightMode = (isNight: boolean) => {
    nightLamp.intensity = isNight ? 3.2 : 0.0;
    axisBar.visible = isNight;
    axisMarkerMat.emissiveIntensity = isNight ? 1.6 : 0.0;
    sarsenMat.emissive.setHex(isNight ? 0x3b2c1a : 0x000000);
    sarsenMat.emissiveIntensity = isNight ? 0.28 : 0.0;
    sarsenDark.emissive.setHex(isNight ? 0x2c2012 : 0x000000);
    sarsenDark.emissiveIntensity = isNight ? 0.22 : 0.0;
    bluestoneMat.emissive.setHex(isNight ? 0x1c2530 : 0x000000);
    bluestoneMat.emissiveIntensity = isNight ? 0.22 : 0.0;
  };

  return root;
}
