import * as THREE from "three";
import { type SurfaceKit } from "../surfaces";
import { box, cyl, stone } from "./_shared";

/**
 * 东京晴空塔（Tokyo Skytree）三项深度精修版（总高 634 米）：
 * 1. 主体钢架结构与走势：宽大 68m 等边三足鼎立基座（三大粗壮角柱 + 底部拱形挑空）
 *    以传统日本刀“反（Sori）”凹曲线收分至 300m 处正圆，采用晴空塔真实的大尺度三角桁架网壳（12 节点菱形/人字斜撑 + 清晰间隔环梁），
 *    与内部独立“心柱”留出明显结构空隙。
 * 2. 两层观景台真实造型：
 *    - 350m 天望甲板（Tembo Deck）：倒梯形肋状白钢托裙 + 三层阶梯微倾全景深蓝玻璃圆鼓 + 挑出白色环檐；
 *    - 450m 天望回廊（Tembo Galleria）：真实外挂于圆柱塔身外侧、自 444m 螺旋爬升至 452m 的斜向玻璃空中长廊管！
 * 3. 上部塔尖（495–634m Gain Tower）：分段式广电发射阵列圆筒 + 7 层环形检修平台 + 顶部红白避雷针尖。
 */
/**
 * 生成晴空塔核心筒竖向无缝循环渐变贴图（粹 Iki 淡蓝 → 雅 Miyabi 江户紫 → 帜 Nobori 暖橘 → 粹），
 * 夜间通过滚动 UV offset.y 实现塔身自下而上的平滑渐变彩光过渡。
 */
function makeSkytreeVerticalGradientTexture(): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = 16;
  c.height = 256;
  const g = c.getContext("2d");
  if (!g) return null;
  const grad = g.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0.0, "#38bdf8");   // 粹 Iki：隅田川淡青蓝
  grad.addColorStop(0.33, "#a855f7");  // 雅 Miyabi：江户雅紫
  grad.addColorStop(0.66, "#f97316");  // 帜 Nobori：吉祥暖橘
  grad.addColorStop(1.0, "#38bdf8");   // 无缝回环至粹
  g.fillStyle = grad;
  g.fillRect(0, 0, 16, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 0.72); // 同屏同时呈现约 2~3 段色彩的竖向自然渐变
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createTokyoSkytree(_kit: SurfaceKit): THREE.Group {
  const root = new THREE.Group();

  const skytreeWhite = new THREE.MeshStandardMaterial({
    color: 0xeef5fa, // 晴空塔白（白瓷淡蓝）
    roughness: 0.34,
    metalness: 0.18,
  });
  const trussSteel = new THREE.MeshStandardMaterial({
    color: 0xdbe6ef,
    roughness: 0.36,
    metalness: 0.28,
  });
  const panelGrey = new THREE.MeshStandardMaterial({
    color: 0xc2d0dc,
    roughness: 0.42,
    metalness: 0.32,
  });
  const antennaRed = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    roughness: 0.4,
    metalness: 0.25,
  });
  const deckGlassMat = new THREE.MeshStandardMaterial({
    color: 0x1e3f66,
    roughness: 0.16,
    metalness: 0.36,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.04,
  });
  const coreGradTex = makeSkytreeVerticalGradientTexture();
  const coreLightMat = new THREE.MeshStandardMaterial({
    color: 0xd8eef8,
    emissive: 0xffffff,
    emissiveMap: coreGradTex ?? undefined,
    emissiveIntensity: 0.04,
    roughness: 0.3,
  });

  // 1. 晴空街道裙房底座（Solamachi）
  box(root, stone(0xd4dce4, 0.86, 0.05), 108, 4.0, 86, 0, 0, 0);
  box(root, skytreeWhite, 60, 11, 52, 0, 4.0, 0);

  // 2. 内部独立“心柱”钢筋混凝土抗震核心筒（直径 ~9m，与外部钢桁架清晰分离，承载竖向渐变投射光）
  const coreMesh = cyl(root, coreLightMat, 4.0, 5.4, 492, 0, 4.0, 0, 20);
  coreMesh.userData.keepUv = true;

  // 3. 真实晴空塔下三角 -> 300m 正圆轮廓（24 等分高密钢网，对齐 3 大三角顶角 k = 0, 8, 16）
  const nodes = 24;
  const sampleProfile = (y: number, k: number): THREE.Vector3 => {
    const a = (k / nodes) * Math.PI * 2;
    // 真实“反（Sori）”凹曲线：0m 基座外接半径 ~36m -> 150m 约 19m -> 325m 约 10.6m -> 495m 约 6.8m
    const baseR =
      y <= 330
        ? 10.6 + 25.4 * Math.pow(1 - y / 330, 1.85)
        : 6.8 + 3.8 * Math.pow(1 - Math.min(1, (y - 330) / 165), 1.1);
    // 0m 强等边三角形 -> 300m 彻底化为正圆
    const triBlend = Math.max(0, 1 - y / 300);
    const r = baseR * (1 + 0.28 * triBlend * triBlend * Math.cos(3 * a));
    return new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r);
  };

  // 4. 加密精密钢管桁架网壳（24 环向节点 × 加密层距 + 双向菱形交叉斜撑 + 纵肋 + 内环径向拉杆，单 InstancedMesh 高性能渲染）
  const struts: Array<{ p0: THREE.Vector3; p1: THREE.Vector3; r: number }> = [];

  const buildDiagrid = (yStart: number, yEnd: number, tiers: number, baseR: number) => {
    for (let i = 0; i < tiers; i++) {
      const y0 = yStart + (i / tiers) * (yEnd - yStart);
      const y1 = yStart + ((i + 1) / tiers) * (yEnd - yStart);
      const scale = 1 - (y0 / 540) * 0.44;
      const rRing = baseR * 0.72 * scale;
      const rDiag = baseR * 0.78 * scale;
      const rSubDiag = baseR * 0.56 * scale;

      for (let k = 0; k < nodes; k++) {
        const kNext = (k + 1) % nodes;
        const p00 = sampleProfile(y0, k);
        const p10 = sampleProfile(y0, kNext);
        const p01 = sampleProfile(y1, k);
        const p11 = sampleProfile(y1, kNext);

        // 每层水平环梁
        struts.push({ p0: p01, p1: p11, r: rRing });
        // 加密双向 X 形交叉斜撑（主斜撑 + 次斜撑形成饱满致密的晴空塔白色立体桁架网）
        const primaryForward = (i + k) % 2 === 0;
        struts.push({
          p0: p00,
          p1: p11,
          r: primaryForward ? rDiag : rSubDiag,
        });
        struts.push({
          p0: p10,
          p1: p01,
          r: primaryForward ? rSubDiag : rDiag,
        });
        // 全周纵向钢管柱（三大主棱加粗、次棱中等、其余节点细肋）
        const colFactor = k % 8 === 0 ? 1.55 : k % 4 === 0 ? 1.05 : 0.68;
        struts.push({ p0: p00, p1: p01, r: rDiag * colFactor });

        // 每 4 层在 6 处对称节点增加连接内部“心柱”的径向水平抗震连杆，增强立体透视层次
        if (i % 4 === 2 && k % 4 === 0) {
          const coreR = 4.6;
          const a = (k / nodes) * Math.PI * 2;
          const corePt = new THREE.Vector3(Math.cos(a) * coreR, y1, Math.sin(a) * coreR);
          struts.push({ p0: corePt, p1: p01, r: rSubDiag * 0.85 });
        }
      }
    }
  };

  // 底部三足鼎立 4–326m（34 层高密桁架）、中部 364–440m（10 层）、上部 458–495m（6 层）
  buildDiagrid(4, 326, 34, 0.56);
  buildDiagrid(364, 440, 10, 0.44);
  buildDiagrid(458, 495, 6, 0.38);

  // 底部三足之间拱形大跨度加强斜撑（树根状落地三脚架特征）
  for (const cornerK of [0, 8, 16]) {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 20; i++) {
      pts.push(sampleProfile(4 + (i / 20) * 322, cornerK));
    }
    const megaLeg = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 1.55, 8, false),
      skytreeWhite,
    );
    megaLeg.userData.skipLines = true;
    root.add(megaLeg);
  }

  const unitCyl = new THREE.CylinderGeometry(1, 1, 1, 6);
  const latticeNightMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
  });
  const latticeInst = new THREE.InstancedMesh<THREE.BufferGeometry, THREE.Material>(unitCyl, skytreeWhite, struts.length);
  const strutHeights = new Float32Array(struts.length);
  const dummy = new THREE.Object3D();
  const up = new THREE.Vector3(0, 1, 0);
  const dir = new THREE.Vector3();
  const initWhite = new THREE.Color(0xffffff);
  struts.forEach((s, idx) => {
    dir.subVectors(s.p1, s.p0);
    const len = dir.length();
    const midY = (s.p0.y + s.p1.y) * 0.5;
    strutHeights[idx] = Math.max(0, Math.min(1, midY / 495));
    dummy.position.addVectors(s.p0, s.p1).multiplyScalar(0.5);
    dummy.quaternion.setFromUnitVectors(up, dir.normalize());
    dummy.scale.set(s.r, len, s.r);
    dummy.updateMatrix();
    latticeInst.setMatrixAt(idx, dummy.matrix);
    latticeInst.setColorAt(idx, initWhite);
  });
  latticeInst.instanceMatrix.needsUpdate = true;
  if (latticeInst.instanceColor) latticeInst.instanceColor.needsUpdate = true;
  root.add(latticeInst);

  // 5. 350m 第一观景台：天望甲板（Tembo Deck — 真实三层微外扩倒梯形玻璃鼓 + 肋状白托裙 + 挑出白环檐）
  // 倒锥肋状钢托裙（324m -> 339m，由塔身 r=10.6m 优雅外扩至 r=18.2m）
  cyl(root, skytreeWhite, 18.2, 10.8, 15.0, 0, 324, 0, 36);
  // 托裙底部放射状钢肋（12 条）
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * Math.PI * 2;
    const ribCurve = new THREE.LineCurve3(
      new THREE.Vector3(Math.cos(a) * 10.8, 324, Math.sin(a) * 10.8),
      new THREE.Vector3(Math.cos(a) * 18.6, 339, Math.sin(a) * 18.6),
    );
    const rib = new THREE.Mesh(new THREE.TubeGeometry(ribCurve, 1, 0.55, 5, false), trussSteel);
    rib.userData.skipLines = true;
    root.add(rib);
  }
  // 340F / 345F / 350F 三层微外倾全景玻璃环 + 突出白色结构环檐
  cyl(root, skytreeWhite, 18.9, 18.4, 1.6, 0, 339.0, 0, 36);
  cyl(root, deckGlassMat, 19.3, 18.5, 5.0, 0, 340.6, 0, 36); // 340层
  cyl(root, skytreeWhite, 19.8, 19.4, 1.4, 0, 345.6, 0, 36);
  cyl(root, deckGlassMat, 20.2, 19.6, 5.2, 0, 347.0, 0, 36); // 345层
  cyl(root, skytreeWhite, 20.6, 20.2, 1.4, 0, 352.2, 0, 36);
  cyl(root, deckGlassMat, 20.8, 20.3, 5.4, 0, 353.6, 0, 36); // 350层（最宽）
  // 顶部收口白色设备平台冠
  cyl(root, skytreeWhite, 20.8, 21.1, 2.2, 0, 359.0, 0, 36);
  cyl(root, skytreeWhite, 12.2, 19.2, 3.8, 0, 361.2, 0, 36);

  // 6. 450m 第二观景台：天望回廊（Tembo Galleria — 真实外挂螺旋上升玻璃长廊管！）
  // 核心圆柱支撑段（440–458m）
  cyl(root, skytreeWhite, 9.2, 9.6, 18.0, 0, 440, 0, 28);
  // 标志性斜向螺旋玻璃管环（沿外周 r=12.4m 从 443.5m 螺旋攀升至 453.5m）
  const spiralPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 40; i++) {
    const u = i / 40;
    const ang = u * Math.PI * 2.15;
    const y = 443.5 + u * 9.5;
    spiralPts.push(new THREE.Vector3(Math.cos(ang) * 12.2, y, Math.sin(ang) * 12.2));
  }
  const galleriaTube = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(spiralPts), 48, 2.65, 10, false),
    deckGlassMat,
  );
  galleriaTube.userData.skipLines = true;
  root.add(galleriaTube);
  // 玻璃管上下白色包边环与顶层 451.2m Sorakara 观景台白顶盖
  cyl(root, skytreeWhite, 13.8, 13.8, 1.4, 0, 441.5, 0, 32);
  cyl(root, skytreeWhite, 13.6, 13.8, 1.8, 0, 454.5, 0, 32);
  cyl(root, skytreeWhite, 8.2, 13.2, 3.2, 0, 456.3, 0, 28);

  // 7. 495–634m 真实广电发射塔尖（Gain Tower：底座环台 + 分段面板天线鼓 + 7 道检修圆环 + 红白避雷针）
  // 495m Gain Tower 转换圆台
  cyl(root, skytreeWhite, 7.6, 8.4, 4.5, 0, 493.5, 0, 24);
  // 下段数字电视发射阵列筒（498–566m，白/浅灰交替天线模块）
  cyl(root, skytreeWhite, 4.9, 5.6, 68, 0, 498, 0, 18);
  for (const ry of [512, 528, 544, 560]) {
    cyl(root, panelGrey, 6.1, 6.1, 1.6, 0, ry, 0, 24);
  }
  // 上段 VHF/UHF 细长天线筒（566–614m）
  cyl(root, panelGrey, 3.0, 4.2, 48, 0, 566, 0, 16);
  for (const ry of [578, 592, 606]) {
    cyl(root, skytreeWhite, 4.3, 4.3, 1.3, 0, ry, 0, 20);
  }
  // 614–634m 塔尖避雷针（红白警示分段涂装）
  cyl(root, antennaRed, 1.6, 2.4, 6.5, 0, 614, 0, 12);
  cyl(root, skytreeWhite, 0.9, 1.6, 6.5, 0, 620.5, 0, 12);
  cyl(root, antennaRed, 0.35, 0.9, 7.0, 0, 627.0, 0, 10);

  // 双观景台独立眉灯环（350m 天望甲板与 450m 天望回廊各自响应所在高度的渐变色彩）
  const lowerRingMat = new THREE.MeshStandardMaterial({
    color: 0xc084fc,
    emissive: 0xa855f7,
    emissiveIntensity: 0.04,
    roughness: 0.2,
  });
  const upperRingMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.04,
    roughness: 0.2,
  });
  for (const [ry, rr, mat] of [
    [339.5, 19.2, lowerRingMat],
    [359.8, 21.3, lowerRingMat],
    [442.2, 14.2, upperRingMat],
    [455.2, 14.0, upperRingMat],
  ] as Array<[number, number, THREE.MeshStandardMaterial]>) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(rr, 0.65, 6, 42), mat);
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

  // 东京晴空塔标志性「粹（浅蓝）→ 雅（江户紫）→ 帜（暖橘）」塔身上下竖向渐变缓慢流动光效
  const themeColors = [
    new THREE.Color(0x38bdf8), // 粹 Iki：隅田川淡青蓝
    new THREE.Color(0xa855f7), // 雅 Miyabi：江户雅紫
    new THREE.Color(0xf97316), // 帜 Nobori：吉祥暖橘
  ];
  const darkMetalBase = new THREE.Color(0x1b2638);
  const sampleColor = new THREE.Color();
  const strutColor = new THREE.Color();
  let animTime = 0;

  const sampleHeightColor = (hNorm: number, timeSec: number, out: THREE.Color) => {
    // 沿塔高展开约 0.72 个完整三色周期，使塔底、塔腰与塔顶同时呈现自然柔和的多色竖向过渡
    const u = hNorm * 0.72 - timeSec * 0.045;
    const wrapped = ((u % 1.0) + 1.0) % 1.0;
    const scaled = wrapped * themeColors.length;
    const i0 = Math.floor(scaled) % themeColors.length;
    const i1 = (i0 + 1) % themeColors.length;
    const f = scaled - Math.floor(scaled);
    const smooth = f * f * (3 - 2 * f);
    return out.copy(themeColors[i0]).lerp(themeColors[i1], smooth);
  };

  const applyVerticalGradient = () => {
    if (coreGradTex) {
      coreGradTex.offset.y = -((animTime * 0.045) % 1.0);
    }
    // 逐层按高度为外围钢桁架着色，保留暗夜钢构质感与上下柔和渐变光晕
    for (let idx = 0; idx < strutHeights.length; idx++) {
      const h = strutHeights[idx];
      sampleHeightColor(h, animTime, sampleColor);
      // 底层略深、中上部投射光稍亮，与核心筒形成层次反差
      const glowMix = 0.42 + h * 0.24;
      strutColor.copy(darkMetalBase).lerp(sampleColor, glowMix);
      latticeInst.setColorAt(idx, strutColor);
    }
    if (latticeInst.instanceColor) latticeInst.instanceColor.needsUpdate = true;

    // 350m 与 450m 双观景台眉灯分别跟随各自高度的渐变色彩
    sampleHeightColor(0.70, animTime, sampleColor);
    lowerRingMat.emissive.copy(sampleColor);
    sampleHeightColor(0.90, animTime, sampleColor);
    upperRingMat.emissive.copy(sampleColor);
    skytreeWhite.emissive.copy(sampleColor);
  };

  root.userData.setNightMode = (isNight: boolean) => {
    latticeInst.material = isNight ? latticeNightMat : skytreeWhite;
    if (isNight) {
      applyVerticalGradient();
    } else {
      for (let idx = 0; idx < strutHeights.length; idx++) {
        latticeInst.setColorAt(idx, initWhite);
      }
      if (latticeInst.instanceColor) latticeInst.instanceColor.needsUpdate = true;
    }
    coreLightMat.emissiveIntensity = isNight ? 1.85 : 0.04;
    deckGlassMat.emissive.setHex(isNight ? 0xf8fafc : 0x000000);
    deckGlassMat.emissiveIntensity = isNight ? 1.35 : 0.04;
    lowerRingMat.emissiveIntensity = isNight ? 2.0 : 0.04;
    upperRingMat.emissiveIntensity = isNight ? 2.0 : 0.04;
    skytreeWhite.color.setHex(isNight ? 0x263242 : 0xedf2f7);
    skytreeWhite.emissiveIntensity = isNight ? 0.22 : 0.0;
    beaconMat.emissiveIntensity = isNight ? 3.2 : 0.35;
  };

  root.userData.updateAnimation = (dt: number, isNight: boolean) => {
    if (!isNight) return;
    animTime += dt;
    applyVerticalGradient();
  };

  return root;
}
