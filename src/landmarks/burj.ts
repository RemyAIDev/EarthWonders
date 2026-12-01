import * as THREE from "three";
import { type SurfaceKit } from "../surfaces";

/**
 * 程序化生成哈利法塔标志性玻璃幕墙与竖向不锈钢肋条纹理：
 * - 日间：银蓝反光中空玻璃 + 精细竖向拉丝不锈钢管状立柱 + 水平楼层spandrel分格
 * - 夜间：深邃夜蓝玻璃 + 纵向璀璨白金/冰蓝 LED 灯光矩阵（还原迪拜塔经典灯光秀质感）
 */
function makeBurjFacadeTexture(isNight: boolean): THREE.CanvasTexture {
  const w = 512;
  const h = 512;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;

  if (isNight) {
    const grad = g.createLinearGradient(0, 0, w, 0);
    grad.addColorStop(0, "#0a1324");
    grad.addColorStop(0.5, "#111f38");
    grad.addColorStop(1, "#0a1324");
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);
  } else {
    // 迪拜晴空下银灰-冰蓝高反光玻璃幕墙基底
    const grad = g.createLinearGradient(0, 0, w, 0);
    grad.addColorStop(0, "#8ea9c4");
    grad.addColorStop(0.35, "#b7cee3");
    grad.addColorStop(0.65, "#9bb5cf");
    grad.addColorStop(1, "#839eb9");
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);
  }

  const floorCount = 48;
  const floorH = h / floorCount;
  const colCount = 24;
  const colW = w / colCount;

  // 水平楼板层间铝合金横梁（Spandrel bands）
  for (let f = 0; f < floorCount; f++) {
    const y = f * floorH;
    g.fillStyle = isNight ? "rgba(6, 12, 24, 0.85)" : "rgba(226, 236, 245, 0.72)";
    g.fillRect(0, y, w, 1.8);

    if (isNight) {
      for (let col = 0; col < colCount; col++) {
        const hash = (col * 37 + f * 73) % 19;
        if (hash > 10) {
          g.fillStyle = hash > 15 ? "#fff1c2" : "#bae6fd";
          g.fillRect(col * colW + 3, y + 2.4, colW - 6, floorH - 3.6);
        }
      }
      // 经典横向细密白金 LED 光带（每 4 层一道）
      if (f % 4 === 0) {
        g.fillStyle = "rgba(224, 242, 254, 0.72)";
        g.fillRect(0, y + 0.5, w, 1.2);
      }
    } else {
      // 日间玻璃微弱天空反射深浅变化
      for (let col = 0; col < colCount; col++) {
        const shade = ((col * 13 + f * 7) % 5) * 0.04;
        g.fillStyle = `rgba(255, 255, 255, ${0.06 + shade})`;
        g.fillRect(col * colW + 2, y + 2, colW - 4, floorH - 3);
      }
    }
  }

  // 哈利法塔最具辨识度的竖向管状不锈钢立柱（Vertical tubular steel fins）
  for (let col = 0; col < colCount; col++) {
    const x = col * colW;
    g.fillStyle = isNight ? "rgba(148, 163, 184, 0.22)" : "rgba(241, 245, 249, 0.78)";
    g.fillRect(x, 0, 2.0, h);
    g.fillStyle = isNight ? "rgba(15, 23, 42, 0.6)" : "rgba(51, 65, 85, 0.28)";
    g.fillRect(x + 2.0, 0, 1.2, h);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1.2, 1.0);
  return tex;
}

/**
 * 机械设备层深色百叶环带纹理（对应实景中清晰可见的 6 道深灰水平机械层环带）
 */
function makeMechanicalBandTexture(isNight: boolean): THREE.CanvasTexture {
  const w = 256;
  const h = 128;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;

  g.fillStyle = isNight ? "#0b1322" : "#3a495c";
  g.fillRect(0, 0, w, h);

  for (let y = 0; y < h; y += 8) {
    g.fillStyle = isNight ? "rgba(148, 163, 184, 0.25)" : "rgba(203, 213, 225, 0.35)";
    g.fillRect(0, y, w, 2);
  }
  if (isNight) {
    g.fillStyle = "#e0f2fe";
    g.fillRect(0, h * 0.45, w, 4);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/**
 * 构建带圆弧鼻端（Rounded Nose）的单翼标准二维截面（沿 +X 伸展）
 */
function createWingLobeShape(reach: number, halfWidth: number): THREE.Shape {
  const s = new THREE.Shape();
  const r = Math.min(halfWidth, reach * 0.45);
  const straightLen = Math.max(1.5, reach - r);
  // 从核心区向 +X 伸展并以半圆弧鼻端收口（模拟蜘蛛兰花瓣曲线）
  s.moveTo(0, -halfWidth);
  s.lineTo(straightLen, -halfWidth * 0.88);
  s.absarc(straightLen, 0, r * 0.88, -Math.PI / 2, Math.PI / 2, false);
  s.lineTo(0, halfWidth);
  s.closePath();
  return s;
}

/**
 * 11. 迪拜哈利法塔 (Burj Khalifa · 828m) 高精度实景重构：
 * - 严格按真实纤细长宽比校准：底部三翼尖端距中心 ~56m（而非旧版过胖的 100m）
 * - 27 级顺时针螺旋三叶阶梯退台（Tier 1~27，自下而上各翼逐级收分至 585m）
 * - 真实 6 道深灰双层机械设备环带（17 / 40 / 73 / 109 / 136 / 155 层）
 * - 555m "At The Top SKY" 云端观景台挑空玻璃环
 * - 585m~828m 三段式细长伸缩钢塔尖 + 多层航空障碍红灯
 * - 底层弧形玻璃裙楼与哈利法塔湖滨景观台地
 */
export function createBurjKhalifa(_kit: SurfaceKit): THREE.Group {
  const group = new THREE.Group();
  group.name = "BurjKhalifa";

  const dayFacadeTex = makeBurjFacadeTexture(false);
  const nightFacadeTex = makeBurjFacadeTexture(true);
  const mechDayTex = makeMechanicalBandTexture(false);
  const mechNightTex = makeMechanicalBandTexture(true);

  const glassMatDay = new THREE.MeshStandardMaterial({
    map: dayFacadeTex,
    color: 0xdbeafe,
    metalness: 0.34,
    roughness: 0.24,
    emissive: new THREE.Color(0x28384a),
    emissiveIntensity: 0.22,
  });
  const glassMatNight = new THREE.MeshStandardMaterial({
    map: nightFacadeTex,
    color: 0x1e293b,
    emissive: new THREE.Color(0x7dd3fc),
    emissiveMap: nightFacadeTex,
    emissiveIntensity: 1.55,
    metalness: 0.28,
    roughness: 0.28,
  });

  const mechMatDay = new THREE.MeshStandardMaterial({
    map: mechDayTex,
    color: 0x64748b,
    metalness: 0.45,
    roughness: 0.42,
  });
  const mechMatNight = new THREE.MeshStandardMaterial({
    map: mechNightTex,
    color: 0x1e293b,
    emissive: new THREE.Color(0x38bdf8),
    emissiveMap: mechNightTex,
    emissiveIntensity: 1.2,
    metalness: 0.35,
    roughness: 0.35,
  });

  const trimMatDay = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    metalness: 0.55,
    roughness: 0.22,
  });
  const trimMatNight = new THREE.MeshStandardMaterial({
    color: 0xf0f9ff,
    emissive: new THREE.Color(0xe0f2fe),
    emissiveIntensity: 1.35,
    metalness: 0.3,
    roughness: 0.25,
  });

  const spireMatDay = new THREE.MeshStandardMaterial({
    color: 0xe8eff7,
    metalness: 0.62,
    roughness: 0.2,
  });
  const spireMatNight = new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    emissive: new THREE.Color(0x93c5fd),
    emissiveIntensity: 1.1,
    metalness: 0.4,
    roughness: 0.25,
  });

  const podiumStoneMat = new THREE.MeshStandardMaterial({
    color: 0xd6cfc4,
    roughness: 0.82,
    metalness: 0.06,
  });
  const parkGrassMat = new THREE.MeshStandardMaterial({
    color: 0x4b7a38,
    roughness: 0.9,
  });
  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0xff204e,
    emissive: new THREE.Color(0xff1744),
    emissiveIntensity: 2.2,
    roughness: 0.2,
  });

  const wallMeshes: THREE.Mesh[] = [];
  const mechMeshes: THREE.Mesh[] = [];
  const trimMeshes: THREE.Mesh[] = [];
  const spireMeshes: THREE.Mesh[] = [];

  // =========================================================================
  // 1. 哈利法塔底层多层次裙楼与扇形湖滨景观基座
  // =========================================================================
  const basePlaza = new THREE.Mesh(new THREE.CylinderGeometry(86, 94, 4.5, 36), podiumStoneMat);
  basePlaza.position.y = 2.25;
  basePlaza.userData.skipLines = true;
  group.add(basePlaza);

  // 环绕裙楼的绿色生态公园扇区
  const parkRing = new THREE.Mesh(new THREE.CylinderGeometry(82, 84, 0.8, 36), parkGrassMat);
  parkRing.position.y = 4.6;
  parkRing.userData.skipLines = true;
  group.add(parkRing);

  // 标志性三叶裙楼玻璃展厅（贴合三翼方向展开）
  const wingAngles = [0, (2 * Math.PI) / 3, (4 * Math.PI) / 3];
  for (const ang of wingAngles) {
    const pavShape = createWingLobeShape(64, 17);
    const pavGeo = new THREE.ExtrudeGeometry(pavShape, { depth: 12, bevelEnabled: false });
    pavGeo.rotateX(-Math.PI / 2);
    const pav = new THREE.Mesh(pavGeo, glassMatDay);
    pav.position.y = 4.5;
    pav.rotation.y = ang;
    wallMeshes.push(pav);
    group.add(pav);

    const pavRoof = new THREE.Mesh(
      new THREE.ExtrudeGeometry(createWingLobeShape(65, 17.6), { depth: 1.1, bevelEnabled: false }).rotateX(-Math.PI / 2),
      trimMatDay,
    );
    pavRoof.position.y = 16.5;
    pavRoof.rotation.y = ang;
    trimMeshes.push(pavRoof);
    group.add(pavRoof);
  }

  // =========================================================================
  // 2. 六边形中央核心筒（Buttressed Hexagonal Core: 0m -> 585m）
  // =========================================================================
  const coreLower = new THREE.Mesh(new THREE.CylinderGeometry(11.5, 16.5, 390, 6), glassMatDay);
  coreLower.position.y = 16 + 390 / 2;
  wallMeshes.push(coreLower);
  group.add(coreLower);

  const coreUpper = new THREE.Mesh(new THREE.CylinderGeometry(6.8, 11.5, 195, 6), glassMatDay);
  coreUpper.position.y = 406 + 195 / 2;
  wallMeshes.push(coreUpper);
  group.add(coreUpper);

  // =========================================================================
  // 3. 27 级真实螺旋三翼阶梯退台（按真实比例 56m -> 8.5m 优雅收分）
  //    每级单翼独立退缩，形成迪拜塔经典不对称旋转剪影
  // =========================================================================
  const wingReach = [56.0, 56.0, 56.0];
  const wingHalfW = [11.8, 11.8, 11.8];
  const totalTiers = 27;
  const startY = 16.0;
  const endY = 586.0;
  const stepH = (endY - startY) / totalTiers; // ~21.1m per spiral tier

  // 真实 6 道深灰机械设备层位置（对应 17 / 40 / 73 / 109 / 136 / 155 层）
  const mechTierIndices = new Set([2, 6, 11, 16, 21, 25]);

  for (let t = 0; t < totalTiers; t++) {
    const yBottom = startY + t * stepH;
    const isMechBand = mechTierIndices.has(t);

    // 顺时针螺旋：每一级让当前轮到的翼退缩一段，呈现极具动感的阶梯层次
    const setbackWing = t % 3;
    const progress = t / totalTiers;
    const shrinkFactor = progress < 0.45 ? 4.4 : progress < 0.78 ? 3.5 : 2.2;
    wingReach[setbackWing] = Math.max(8.2, wingReach[setbackWing] - shrinkFactor);
    wingHalfW[setbackWing] = Math.max(4.4, wingHalfW[setbackWing] - (progress < 0.5 ? 0.68 : 0.46));

    for (let w = 0; w < 3; w++) {
      const ang = wingAngles[w];
      const reach = wingReach[w];
      const hw = wingHalfW[w];

      // 若是机械设备层，在顶部分出 4.8m 深色百叶机械环带
      const mainH = isMechBand ? stepH - 4.8 : stepH;
      const lobeShape = createWingLobeShape(reach, hw);
      const wingGeo = new THREE.ExtrudeGeometry(lobeShape, { depth: mainH, bevelEnabled: false });
      wingGeo.rotateX(-Math.PI / 2);
      const wingMesh = new THREE.Mesh(wingGeo, glassMatDay);
      wingMesh.position.y = yBottom;
      wingMesh.rotation.y = ang;
      wallMeshes.push(wingMesh);
      group.add(wingMesh);

      if (isMechBand) {
        const mechGeo = new THREE.ExtrudeGeometry(createWingLobeShape(reach + 0.15, hw + 0.1), {
          depth: 4.8,
          bevelEnabled: false,
        });
        mechGeo.rotateX(-Math.PI / 2);
        const mechMesh = new THREE.Mesh(mechGeo, mechMatDay);
        mechMesh.position.y = yBottom + mainH;
        mechMesh.rotation.y = ang;
        mechMeshes.push(mechMesh);
        group.add(mechMesh);
      }

      // 仅在刚发生退缩的翼顶添加纤薄的银白退台屋顶压顶与夜间轮廓灯带
      if (w === setbackWing && t > 0) {
        const capGeo = new THREE.ExtrudeGeometry(createWingLobeShape(reach + 0.4, hw + 0.3), {
          depth: 1.0,
          bevelEnabled: false,
        });
        capGeo.rotateX(-Math.PI / 2);
        const capMesh = new THREE.Mesh(capGeo, trimMatDay);
        capMesh.position.y = yBottom;
        capMesh.rotation.y = ang;
        trimMeshes.push(capMesh);
        group.add(capMesh);
      }
    }
  }

  // 555m "At The Top SKY" 云端观景台发光环形挑檐
  const skyDeckRing = new THREE.Mesh(new THREE.CylinderGeometry(11.6, 11.2, 2.2, 18), trimMatDay);
  skyDeckRing.position.y = 555;
  trimMeshes.push(skyDeckRing);
  group.add(skyDeckRing);

  // =========================================================================
  // 4. 586m -> 828m 四段式细长伸缩钢塔尖（Telescopic Spire & Aviation Beacons）
  // =========================================================================
  const spireSegments: Array<[number, number, number, number, number]> = [
    // [rTop, rBottom, height, yBottom, radialSegs]
    [5.6, 8.2, 46, 586, 9],
    [3.8, 5.6, 54, 632, 9],
    [2.1, 3.8, 62, 686, 12],
    [0.45, 2.1, 80, 748, 12], // 顶至精确 828m
  ];
  for (const [rTop, rBot, h, yBot, segs] of spireSegments) {
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, h, segs), spireMatDay);
    seg.position.y = yBot + h / 2;
    spireMeshes.push(seg);
    group.add(seg);

    // 塔尖段间金属收口环
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(rBot + 0.35, rBot + 0.35, 1.4, segs), trimMatDay);
    ring.position.y = yBot + 0.7;
    trimMeshes.push(ring);
    group.add(ring);
  }

  // 塔尖顶端及中段高空航空障碍红灯
  for (const [by, br] of [
    [686, 1.4],
    [748, 1.3],
    [829.2, 2.2],
  ]) {
    const bMesh = new THREE.Mesh(new THREE.SphereGeometry(br, 10, 10), beaconMat);
    bMesh.position.set(0, by, 0);
    bMesh.userData.skipLines = true;
    group.add(bMesh);
  }

  group.userData.hasInspection = true;
  group.userData.setNightMode = (night: boolean) => {
    for (const m of wallMeshes) m.material = night ? glassMatNight : glassMatDay;
    for (const m of mechMeshes) m.material = night ? mechMatNight : mechMatDay;
    for (const m of trimMeshes) m.material = night ? trimMatNight : trimMatDay;
    for (const m of spireMeshes) m.material = night ? spireMatNight : spireMatDay;
    beaconMat.emissiveIntensity = night ? 3.2 : 1.6;
  };

  return group;
}
