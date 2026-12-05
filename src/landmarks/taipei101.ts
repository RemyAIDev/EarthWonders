import * as THREE from "three";
import { type SurfaceKit } from "../surfaces";
import { box, cyl, frustumGeo, stone } from "./_shared";

/**
 * 程序化生成台北 101 白昼翡翠蓝绿玻璃幕墙贴图（1 节标准 8 层竹节：512×512，28 列竖挺 × 8 层水平窗带）
 */
function makeTaipeiDayTexture(floors = 8, cols = 28): THREE.CanvasTexture {
  const w = 512;
  const h = floors >= 16 ? 1024 : 512;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;

  // 提亮标志性清透浅蓝绿低铁玻璃渐变（还原晴空下明亮玉绿质感）
  const grad = g.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, "#86dfd8");
  grad.addColorStop(0.5, "#64c4c0");
  grad.addColorStop(1, "#4ea8aa");
  g.fillStyle = grad;
  g.fillRect(0, 0, w, h);

  const floorH = h / floors;
  const bayW = w / cols;

  for (let row = 0; row < floors; row++) {
    const y0 = row * floorH;
    // 层间铝板 spandrel（约占层高 30%）
    g.fillStyle = "rgba(218, 240, 240, 0.52)";
    g.fillRect(0, y0, w, floorH * 0.22);
    g.fillStyle = "rgba(32, 82, 88, 0.28)";
    g.fillRect(0, y0 + floorH * 0.22, w, floorH * 0.08);
    // 玻璃视觉区微微天光反光带
    g.fillStyle = "rgba(196, 244, 244, 0.24)";
    g.fillRect(0, y0 + floorH * 0.34, w, floorH * 0.36);
  }

  // 细密银白竖挺（28 列，远近皆有建筑比例感）
  g.fillStyle = "rgba(226, 242, 244, 0.42)";
  for (let col = 0; col < cols; col++) {
    g.fillRect(Math.round(col * bayW), 0, 1.5, h);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 程序化生成台北 101 夜间“写字楼成片局部亮灯”贴图：
 * - 按真实楼层比例（每节 8 层 / 基座 24 层，每面 28 窗格）绘制水平窄长办公窗带；
 * - 模拟真实摩天楼“按办公套间连续亮灯”（3~9 格连片暖白/香槟光，约 28% 亮灯率），
 *   配合清晰的层间暗带与细竖挺分隔，远看即能一眼辨认出真实亮灯楼层，避免零碎色块感。
 */
function makeTaipeiNightTexture(floors = 8, cols = 28, seedInit = 101): THREE.CanvasTexture {
  const w = 512;
  const h = floors >= 16 ? 1024 : 512;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;

  // 未亮灯区域为纯黑（emissiveMap 黑色不自发光，保留深翠玻璃基底）
  g.fillStyle = "#000000";
  g.fillRect(0, 0, w, h);

  let seed = seedInit;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const floorH = h / floors;
  const bayW = w / cols;

  for (let row = 0; row < floors; row++) {
    const y0 = row * floorH;
    // 每层玻璃可视窗带位于层高 34% ~ 82%（上下留出清晰黑色结构层间带）
    const winY = y0 + floorH * 0.34;
    const winH = floorH * 0.46;

    // 约 25% 楼层整层暗灯（空置/下班楼层），增强真实写字楼层次感
    if (rand() < 0.24) continue;

    // 在该楼层生成 1~3 段连续亮灯的办公套间（每段 3~8 格宽）
    const suiteCount = 1 + Math.floor(rand() * 2.5);
    for (let s = 0; s < suiteCount; s++) {
      const startCol = Math.floor(rand() * cols);
      const span = 3 + Math.floor(rand() * 6); // 3~8 连续窗格
      const toneRoll = rand();
      // 统一协调的真实写字楼室内色温：柔和暖白、香槟暖黄、少量中性白光
      const baseColor =
        toneRoll < 0.55
          ? [255, 224, 172]
          : toneRoll < 0.85
            ? [255, 240, 210]
            : [232, 242, 250];
      const suiteBright = 0.62 + rand() * 0.32;

      for (let k = 0; k < span; k++) {
        const col = (startCol + k) % cols;
        // 同套间内单窗格亮度微弱起伏（模拟窗帘/隔断）
        const cellBright = suiteBright * (0.82 + rand() * 0.24);
        const x = col * bayW + 1.5;
        const cw = Math.max(2, bayW - 3.0);

        // 室内顶部天花板灯带略亮、下部微暗的垂直渐变
        const winGrad = g.createLinearGradient(0, winY, 0, winY + winH);
        winGrad.addColorStop(
          0,
          `rgba(${baseColor[0]}, ${baseColor[1]}, ${baseColor[2]}, ${Math.min(0.95, cellBright).toFixed(2)})`,
        );
        winGrad.addColorStop(
          1,
          `rgba(${Math.round(baseColor[0] * 0.78)}, ${Math.round(baseColor[1] * 0.76)}, ${Math.round(baseColor[2] * 0.74)}, ${(cellBright * 0.65).toFixed(2)})`,
        );
        g.fillStyle = winGrad;
        g.fillRect(x, winY, cw, winH);
      }
    }

    // 极微弱的室内走廊漫反射余辉，防止暗层完全死黑同时不抢主窗光
    g.fillStyle = "rgba(180, 215, 212, 0.04)";
    g.fillRect(0, winY, w, winH);
  }

  // 用深色细竖挺和层间梁切出清晰建筑网格，确保远看仍是干净的水平楼层窗带
  g.fillStyle = "#000000";
  for (let col = 0; col < cols; col++) {
    g.fillRect(Math.round(col * bayW), 0, 2, h);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 台北 101（Taipei 101）明亮玉绿重塑版（总高 508 米）：
 * 采用按区域真实楼层比例匹配的翡翠蓝绿幕墙与成片写字楼夜间窗光（基座 24 层、
 * 每节竹节 8 层、塔冠 6 层），配合浅银铝框收口、四角外挑双巨柱、祥云如意与铜钱圆雕、
 * 观景台塔冠与 60m 塔尖。
 */
export function createTaipei101(_kit: SurfaceKit): THREE.Group {
  const root = new THREE.Group();

  // 1) 标准 8 层竹节幕墙材质（34.5m 高 × 45.6m 宽，每层 ~4.3m）
  const segDayTex = makeTaipeiDayTexture(8, 28);
  const segNightTex = makeTaipeiNightTexture(8, 28, 101);
  const segGlassMat = new THREE.MeshStandardMaterial({
    map: segDayTex,
    color: 0xd2f8f5,
    roughness: 0.34,
    metalness: 0.22,
    emissive: 0xffffff,
    emissiveMap: segNightTex,
    emissiveIntensity: 0.0,
  });

  // 2) 25 层斜收基座幕墙材质（113m 高 × 54m 宽，24 层精确匹配单层 ~4.5m 比例）
  const baseDayTex = makeTaipeiDayTexture(24, 30);
  const baseNightTex = makeTaipeiNightTexture(24, 30, 307);
  const baseGlassMat = new THREE.MeshStandardMaterial({
    map: baseDayTex,
    color: 0xd2f8f5,
    roughness: 0.34,
    metalness: 0.22,
    emissive: 0xffffff,
    emissiveMap: baseNightTex,
    emissiveIntensity: 0.0,
  });

  // 3) 东侧裙楼与顶部观景台幕墙材质（6 层比例，约 4.2m/层）
  const crownDayTex = makeTaipeiDayTexture(6, 22);
  const crownNightTex = makeTaipeiNightTexture(6, 22, 509);
  const crownGlassMat = new THREE.MeshStandardMaterial({
    map: crownDayTex,
    color: 0xd2f8f5,
    roughness: 0.34,
    metalness: 0.22,
    emissive: 0xffffff,
    emissiveMap: crownNightTex,
    emissiveIntensity: 0.0,
  });

  const allGlassMats = [segGlassMat, baseGlassMat, crownGlassMat];

  const trimMat = new THREE.MeshStandardMaterial({
    color: 0xd9e6e8,
    roughness: 0.36,
    metalness: 0.32,
  });
  const ruyiMat = new THREE.MeshStandardMaterial({
    color: 0x9cd8cc,
    roughness: 0.35,
    metalness: 0.28,
  });
  const plazaMat = stone(0xcfd4d8, 0.85, 0.05);

  // 1. 信义区广场与东侧购物中心裙楼
  box(root, plazaMat, 96, 2.5, 96, 0, 0, 0);
  const podiumGlass = box(root, crownGlassMat, 36, 28, 56, 38, 2.5, 0);
  podiumGlass.userData.keepUv = true;
  box(root, trimMat, 37, 1.8, 57, 38, 30.5, 0);

  // 2. 25 层斜向内收基座（2.5 -> 115.5m，底宽 54m 收至 42m）
  const baseGeo = frustumGeo(54, 42, 113);
  const baseMesh = new THREE.Mesh(baseGeo, baseGlassMat);
  baseMesh.position.y = 2.5;
  baseMesh.userData.keepUv = true;
  root.add(baseMesh);

  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      box(root, trimMat, 4.4, 113, 4.4, sx * 21.8, 2.5, sz * 21.8);
    }
  }

  // 3. 标志性 8 节倒梯形竹节塔身（115.5m -> 391.5m）
  const rimGlowMats: THREE.MeshStandardMaterial[] = [];
  const segH = 34.5;
  const startY = 115.5;

  for (let i = 0; i < 8; i++) {
    const y0 = startY + i * segH;
    const segGeo = frustumGeo(37.5, 45.6, segH - 1.4);
    // 每节交替微偏水平相位，避免 8 节竹节亮灯图案完全机械复制
    const segMat = i % 2 === 0 ? segGlassMat : segGlassMat.clone();
    if (i % 2 === 1) {
      const altNight = makeTaipeiNightTexture(8, 28, 101 + i * 73);
      segMat.emissiveMap = altNight;
      allGlassMats.push(segMat);
    }
    const segMesh = new THREE.Mesh(segGeo, segMat);
    segMesh.position.y = y0;
    segMesh.userData.keepUv = true;
    root.add(segMesh);

    // 亮银/翡翠檐口压顶框（白昼清晰勾勒每节倒梯形轮廓，夜间亮起招牌翡翠眉灯）
    const glowMat = new THREE.MeshStandardMaterial({
      color: 0xd1fae5,
      emissive: 0x34d399,
      emissiveIntensity: 0.04,
      roughness: 0.28,
      metalness: 0.2,
    });
    rimGlowMats.push(glowMat);
    box(root, glowMat, 46.8, 1.8, 46.8, 0, y0 + segH - 1.8, 0);

    // 四面祥云如意饰件（Ruyi）
    for (let side = 0; side < 4; side++) {
      const a = (side * Math.PI) / 2;
      const ruyi = new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.72, 6, 12, Math.PI), ruyiMat);
      ruyi.position.set(Math.sin(a) * 23.4, y0 + segH - 3.2, Math.cos(a) * 23.4);
      ruyi.rotation.y = a;
      ruyi.userData.skipLines = true;
      root.add(ruyi);
    }
  }

  // 26 层四面巨型古钱币圆雕
  for (let side = 0; side < 4; side++) {
    const a = (side * Math.PI) / 2;
    const coin = new THREE.Mesh(new THREE.TorusGeometry(7.0, 1.4, 8, 20), ruyiMat);
    coin.position.set(Math.sin(a) * 22.0, startY - 3.8, Math.cos(a) * 22.0);
    coin.rotation.y = a;
    root.add(coin);
  }

  // 4. 91 层观景台与阶梯塔冠（391.5m -> 449m）
  const crownLower = box(root, crownGlassMat, 33, 24, 33, 0, 391.5, 0);
  crownLower.userData.keepUv = true;
  box(root, trimMat, 34, 1.4, 34, 0, 415.0, 0);
  const crownUpper = box(root, crownGlassMat, 24, 18, 24, 0, 416.0, 0);
  crownUpper.userData.keepUv = true;
  box(root, trimMat, 15, 15, 15, 0, 434.0, 0);

  // 5. 60 米纤细钢塔尖（449m -> 508m）
  cyl(root, trimMat, 0.55, 3.2, 59, 0, 449, 0, 12);
  const peakBeaconMat = new THREE.MeshStandardMaterial({
    color: 0xff3b30,
    emissive: 0xff2211,
    emissiveIntensity: 0.35,
    roughness: 0.2,
  });
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(1.5, 8, 6), peakBeaconMat);
  beacon.position.set(0, 508.5, 0);
  beacon.userData.skipLines = true;
  root.add(beacon);

  // 塔冠每日七彩色系眉灯环（周一红 -> 周日紫慢变循环）
  const crownGlowMat = new THREE.MeshStandardMaterial({
    color: 0xd1fae5,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.0,
    roughness: 0.25,
    metalness: 0.2,
  });
  for (const [cy, cw] of [
    [415.6, 34.4],
    [434.2, 24.4],
    [448.6, 15.6],
  ]) {
    const cRing = box(root, crownGlowMat, cw, 1.3, cw, 0, cy, 0);
    cRing.userData.skipLines = true;
  }

  // 台北 101 经典七彩每日眉灯色系缓慢循环
  const taipeiPalette = [
    new THREE.Color(0xf43f5e), // 红
    new THREE.Color(0xf97316), // 橙
    new THREE.Color(0xfacc15), // 黄
    new THREE.Color(0x34d399), // 绿
    new THREE.Color(0x38bdf8), // 蓝
    new THREE.Color(0x6366f1), // 靛
    new THREE.Color(0xa855f7), // 紫
  ];
  const crownColor = new THREE.Color(0x34d399);
  let tpAnimTime = 0;

  const updateTaipeiCrown = () => {
    const cycle = (tpAnimTime / 4.5) % taipeiPalette.length;
    const i0 = Math.floor(cycle);
    const i1 = (i0 + 1) % taipeiPalette.length;
    const f = cycle - i0;
    const smooth = f * f * (3 - 2 * f);
    crownColor.copy(taipeiPalette[i0]).lerp(taipeiPalette[i1], smooth);
    crownGlowMat.emissive.copy(crownColor);
    for (let i = 0; i < rimGlowMats.length; i++) {
      // 八节竹节斗拱边缘柔和微光，上节呼应塔冠色系
      const mix = 0.25 + (i / 7) * 0.55;
      rimGlowMats[i].emissive.setHex(0x6ee7b7).lerp(crownColor, mix);
    }
  };

  root.userData.setNightMode = (isNight: boolean) => {
    for (const gm of allGlassMats) {
      gm.emissiveIntensity = isNight ? 1.12 : 0.0;
      gm.color.setHex(isNight ? 0x132b31 : 0xd2f8f5);
    }
    if (isNight) updateTaipeiCrown();
    for (const rm of rimGlowMats) {
      rm.emissiveIntensity = isNight ? 1.15 : 0.04;
    }
    crownGlowMat.emissiveIntensity = isNight ? 1.85 : 0.0;
    peakBeaconMat.emissiveIntensity = isNight ? 2.8 : 0.35;
  };

  root.userData.updateAnimation = (dt: number, isNight: boolean) => {
    if (!isNight) return;
    tpAnimTime += dt;
    updateTaipeiCrown();
  };

  return root;
}
