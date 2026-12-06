import * as THREE from "three";
import { type SurfaceKit } from "../surfaces";

/**
 * 程序化生成哈利法塔标志性玻璃幕墙与竖向不锈钢肋条纹理：
 * - 日间：银蓝反光中空玻璃 + 精细竖向拉丝不锈钢管状立柱 + 水平楼层spandrel分格
 * - 夜间：深邃夜蓝玻璃 + 纵向璀璨白金/冰蓝 LED 灯光矩阵（还原迪拜塔经典灯光秀质感）
 */
function makeBurjFacadeTexture(isNight: boolean): THREE.CanvasTexture {
  // 按 finishSurfaces() 默认 7m×7m 世界空间平铺尺度设计：
  // 1 块纹理 = 2 层楼（每层 3.5m）× 5 扇竖向玻璃单元（每扇 1.4m），彻底消除旧版 48 层挤压噪点，呈现真实玻璃幕墙质感
  const w = 512;
  const h = 512;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;

  const floorCount = 2;
  const floorH = h / floorCount;
  const colCount = 5;
  const colW = w / colCount;

  if (isNight) {
    // 夜间深邃幽蓝反光玻璃基底
    const bg = g.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, "#070e1c");
    bg.addColorStop(0.5, "#0d1a30");
    bg.addColorStop(1, "#081122");
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
  } else {
    // 日间银蓝高反光中空玻璃基底（带自然天空渐变反射）
    const bg = g.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, "#9bc2e4");
    bg.addColorStop(0.35, "#d2eafc");
    bg.addColorStop(0.68, "#a8cde8");
    bg.addColorStop(1, "#89b2d6");
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
  }

  for (let f = 0; f < floorCount; f++) {
    const y = f * floorH;
    const spandrelH = 38;
    const glassY = y + spandrelH;
    const glassH = floorH - spandrelH - 8;

    // 水平楼板层间铝合金百叶窗裙带（Spandrel band）
    g.fillStyle = isNight ? "#060c18" : "#6c849c";
    g.fillRect(0, y, w, spandrelH);
    g.fillStyle = isNight ? "rgba(186, 230, 253, 0.22)" : "rgba(226, 238, 248, 0.72)";
    g.fillRect(0, y + spandrelH - 5, w, 4);

    for (let col = 0; col < colCount; col++) {
      const x = col * colW + 9;
      const paneW = colW - 18;

      if (isNight) {
        // 真实摩天楼夜景：约 25% 室内窗口零星点亮暖白/冷白灯光，其余保持深暗玻璃反射
        const hash = (col * 17 + f * 31) % 11;
        if (hash === 2 || hash === 6 || hash === 9) {
          const warm = hash === 2;
          const wg = g.createLinearGradient(x, glassY, x, glassY + glassH);
          wg.addColorStop(0, warm ? "rgba(255, 236, 179, 0.85)" : "rgba(219, 240, 255, 0.78)");
          wg.addColorStop(1, warm ? "rgba(251, 191, 108, 0.42)" : "rgba(147, 197, 253, 0.32)");
          g.fillStyle = wg;
          g.fillRect(x + 3, glassY + 6, paneW - 6, glassH - 12);
        } else {
          // 未亮灯窗格的微弱城市夜空冷反光
          g.fillStyle = "rgba(30, 58, 95, 0.24)";
          g.fillRect(x + 2, glassY + 4, paneW - 4, glassH - 8);
        }
      } else {
        // 日间玻璃面板：清透斜向天空高光反射 + 细微单片色差
        const paneGrad = g.createLinearGradient(x, glassY, x + paneW, glassY + glassH);
        const shift = ((col * 7 + f * 13) % 3) * 0.06;
        paneGrad.addColorStop(0, `rgba(214, 236, 252, ${0.42 + shift})`);
        paneGrad.addColorStop(0.45, `rgba(128, 173, 212, ${0.22 + shift})`);
        paneGrad.addColorStop(1, `rgba(74, 112, 150, ${0.36 + shift})`);
        g.fillStyle = paneGrad;
        g.fillRect(x, glassY, paneW, glassH);

        // 玻璃镜面斜切反光高光带
        g.fillStyle = "rgba(255, 255, 255, 0.42)";
        g.beginPath();
        g.moveTo(x, glassY + glassH * 0.22);
        g.lineTo(x + paneW * 0.65, glassY);
        g.lineTo(x + paneW, glassY);
        g.lineTo(x + paneW * 0.35, glassY + glassH * 0.28);
        g.closePath();
        g.fill();
      }
    }

    // 夜间每两层一道克制精致的银白横向轮廓 LED 细光条
    if (isNight && f === 0) {
      g.fillStyle = "rgba(224, 242, 254, 0.72)";
      g.fillRect(0, y + spandrelH * 0.48, w, 5);
    }
  }

  // 哈利法塔标志性竖向管状不锈钢立柱（Tubular stainless steel vertical fins）
  for (let col = 0; col < colCount; col++) {
    const x = col * colW;
    g.fillStyle = isNight ? "rgba(148, 163, 184, 0.24)" : "rgba(238, 244, 250, 0.92)";
    g.fillRect(x, 0, 5, h);
    g.fillStyle = isNight ? "rgba(8, 14, 26, 0.85)" : "rgba(45, 62, 82, 0.42)";
    g.fillRect(x + 5, 0, 4, h);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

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

  const glassMatDay = new THREE.MeshPhysicalMaterial({
    map: dayFacadeTex,
    color: 0xeaf4ff,
    metalness: 0.42,
    roughness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    reflectivity: 1.0,
    envMapIntensity: 1.85,
  });
  const glassMatNight = new THREE.MeshPhysicalMaterial({
    map: nightFacadeTex,
    color: 0x121d2e,
    emissive: new THREE.Color(0xf0f7ff),
    emissiveMap: nightFacadeTex,
    emissiveIntensity: 1.08,
    metalness: 0.18,
    roughness: 0.16,
    clearcoat: 0.95,
    clearcoatRoughness: 0.1,
  });

  const mechMatDay = new THREE.MeshStandardMaterial({
    map: mechDayTex,
    color: 0x9aaec2,
    metalness: 0.58,
    roughness: 0.28,
    envMapIntensity: 1.35,
  });
  const mechMatNight = new THREE.MeshStandardMaterial({
    map: mechNightTex,
    color: 0x162235,
    emissive: new THREE.Color(0x93c5fd),
    emissiveMap: mechNightTex,
    emissiveIntensity: 0.52,
    metalness: 0.42,
    roughness: 0.32,
  });

  const trimMatDay = new THREE.MeshStandardMaterial({
    color: 0xe6edf5,
    metalness: 0.72,
    roughness: 0.15,
    envMapIntensity: 1.5,
  });
  const trimMatNight = new THREE.MeshStandardMaterial({
    color: 0xdbeafe,
    emissive: new THREE.Color(0xe0f2fe),
    emissiveIntensity: 0.68,
    metalness: 0.45,
    roughness: 0.22,
  });

  const spireMatDay = new THREE.MeshStandardMaterial({
    color: 0xecf2f8,
    metalness: 0.76,
    roughness: 0.14,
    envMapIntensity: 1.55,
  });
  const spireMatNight = new THREE.MeshStandardMaterial({
    color: 0xdbeafe,
    emissive: new THREE.Color(0xcbdcf5),
    emissiveIntensity: 0.62,
    metalness: 0.5,
    roughness: 0.22,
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
  // 去除外围多余大圆盘基座，三叶玻璃裙楼直接落位地表（y = 0）

  // 标志性三叶裙楼玻璃展厅（贴合三翼方向展开）
  const wingAngles = [0, (2 * Math.PI) / 3, (4 * Math.PI) / 3];
  wingAngles.forEach((ang, wi) => {
    const yOff = wi * 0.04;
    const pavShape = createWingLobeShape(64, 17);
    const pavGeo = new THREE.ExtrudeGeometry(pavShape, { depth: 16.5 + yOff, bevelEnabled: false });
    pavGeo.rotateX(-Math.PI / 2);
    const pav = new THREE.Mesh(pavGeo, glassMatDay);
    pav.position.y = 0.0;
    pav.rotation.y = ang;
    wallMeshes.push(pav);
    group.add(pav);

    const pavRoof = new THREE.Mesh(
      new THREE.ExtrudeGeometry(createWingLobeShape(65, 17.6), { depth: 1.1, bevelEnabled: false }).rotateX(-Math.PI / 2),
      trimMatDay,
    );
    pavRoof.position.y = 16.52 + yOff;
    pavRoof.rotation.y = ang;
    trimMeshes.push(pavRoof);
    group.add(pavRoof);
  });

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

  // 沿三翼圆弧鼻端中脊布置分层竖向 LED 媒体光条（白昼隐藏融入幕墙，仅夜景显现并脉动）
  const spineLedBands: Array<{ mat: THREE.MeshStandardMaterial; phase: number }> = [];
  const spineLedMeshes: THREE.Mesh[] = [];
  const spineTrackReach = [56.0, 56.0, 56.0];
  for (let t = 0; t < totalTiers; t++) {
    const yBottom = startY + t * stepH;
    const setbackWing = t % 3;
    const progress = t / totalTiers;
    const shrinkFactor = progress < 0.45 ? 4.4 : progress < 0.78 ? 3.5 : 2.2;
    spineTrackReach[setbackWing] = Math.max(8.2, spineTrackReach[setbackWing] - shrinkFactor);

    const bandMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      emissive: new THREE.Color(0xbae6fd),
      emissiveIntensity: 0.0,
      roughness: 0.25,
      metalness: 0.5,
    });
    spineLedBands.push({ mat: bandMat, phase: t / totalTiers });

    for (let w = 0; w < 3; w++) {
      const ang = wingAngles[w];
      const noseR = spineTrackReach[w] + 0.35;
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.65, stepH * 0.88, 0.85), bandMat);
      strip.position.set(Math.cos(ang) * noseR, yBottom + stepH * 0.5, -Math.sin(ang) * noseR);
      strip.rotation.y = ang;
      strip.visible = false;
      strip.userData.skipLines = true;
      spineLedMeshes.push(strip);
      group.add(strip);
    }
  }

  let burjAnimTime = 0;
  const coolWhite = new THREE.Color(0xf0f9ff);
  const iceBlue = new THREE.Color(0x38bdf8);

  const updateBurjLeds = () => {
    for (const band of spineLedBands) {
      // 自下而上缓慢流动的冰蓝/冷白双波脉动
      const wave = 0.5 + 0.5 * Math.sin((band.phase * 2.4 - burjAnimTime * 0.42) * Math.PI * 2);
      const shimmer = 0.5 + 0.5 * Math.sin((band.phase * 5.0 - burjAnimTime * 0.75) * Math.PI * 2);
      band.mat.emissive.copy(iceBlue).lerp(coolWhite, wave * 0.75);
      band.mat.emissiveIntensity = 0.35 + wave * 1.45 + shimmer * 0.35;
    }
    beaconMat.emissiveIntensity = 2.6 + 1.1 * (0.5 + 0.5 * Math.sin(burjAnimTime * 3.2));
  };

  group.userData.hasInspection = true;
  group.userData.setNightMode = (night: boolean) => {
    for (const m of wallMeshes) m.material = night ? glassMatNight : glassMatDay;
    for (const m of mechMeshes) m.material = night ? mechMatNight : mechMatDay;
    for (const m of trimMeshes) m.material = night ? trimMatNight : trimMatDay;
    for (const m of spireMeshes) m.material = night ? spireMatNight : spireMatDay;
    for (const strip of spineLedMeshes) strip.visible = night;
    if (night) {
      updateBurjLeds();
    } else {
      for (const band of spineLedBands) band.mat.emissiveIntensity = 0.0;
      beaconMat.emissiveIntensity = 1.4;
    }
  };

  group.userData.updateAnimation = (dt: number, isNight: boolean) => {
    if (!isNight) return;
    burjAnimTime += dt;
    updateBurjLeds();
  };

  return group;
}
