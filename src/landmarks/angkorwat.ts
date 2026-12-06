import * as THREE from "three";
import { mapped, type SurfaceKit } from "../surfaces";
import { box, cyl } from "./_shared";

/**
 * 程序化生成高棉风化砂岩柱廊与浮雕墙面贴图（阳光暖灰砂岩 + 石砌层缝 + 柱廊阴影开间）
 */
function makeKhmerGalleryTexture(): THREE.CanvasTexture {
  const w = 512;
  const h = 256;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;

  g.fillStyle = "#b5a995";
  g.fillRect(0, 0, w, h);

  // 水平砂岩石块砌筑层与热带风化斑纹
  for (let y = 0; y < h; y += 22) {
    g.fillStyle = y % 44 === 0 ? "rgba(84, 76, 65, 0.22)" : "rgba(210, 198, 178, 0.18)";
    g.fillRect(0, y, w, 10);
    g.fillStyle = "rgba(56, 50, 42, 0.34)";
    g.fillRect(0, y, w, 2);
  }
  // 柱廊暗影开间节奏（白日清晰可见的石柱与阴影）
  for (let x = 0; x < w; x += 32) {
    g.fillStyle = "rgba(38, 33, 27, 0.52)";
    g.fillRect(x + 9, 58, 14, h - 94);
    g.fillStyle = "rgba(222, 212, 194, 0.32)";
    g.fillRect(x + 2, 48, 7, h - 82);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 构建巴坎顶层圣殿标志性的 5 座饱满莲花苞尖塔（Prasat Lotus-Bud Tower）
 * 对照航拍原图：饱满 10 重叠涩莲瓣轮廓 + 十字折角基座 + 顶部细尖莲蕾
 */
function buildLotusTower(
  parent: THREE.Object3D,
  sandstone: THREE.Material,
  roofStone: THREE.Material,
  doorGlow: THREE.Material,
  x: number,
  y: number,
  z: number,
  baseW: number,
  totalH: number,
) {
  const g = new THREE.Group();
  g.position.set(x, y, z);

  // 十字折角神龛底座 + 四向拱门暗龛
  const baseH = totalH * 0.24;
  box(g, sandstone, baseW, baseH, baseW * 0.72, 0, 0, 0);
  box(g, sandstone, baseW * 0.72, baseH, baseW, 0, 0, 0);
  box(g, roofStone, baseW * 1.08, baseH * 0.14, baseW * 0.78, 0, baseH * 0.88, 0);
  box(g, roofStone, baseW * 0.78, baseH * 0.14, baseW * 1.08, 0, baseH * 0.88, 0);

  const doorW = baseW * 0.24;
  const doorH = baseH * 0.56;
  box(g, doorGlow, doorW, doorH, 0.6, 0, baseH * 0.08, baseW * 0.5 + 0.05);
  box(g, doorGlow, doorW, doorH, 0.6, 0, baseH * 0.08, -(baseW * 0.5 + 0.05));
  box(g, doorGlow, 0.6, doorH, doorW, baseW * 0.5 + 0.05, baseH * 0.08, 0);
  box(g, doorGlow, 0.6, doorH, doorW, -(baseW * 0.5 + 0.05), baseH * 0.08, 0);

  // 10 重叠涩莲花苞塔身（中段圆润饱满，向上优雅收拢成莲苞）
  const tiers = 10;
  let curY = baseH;
  const spireH = totalH - baseH - totalH * 0.08;
  for (let i = 0; i < tiers; i++) {
    const t = i / tiers;
    // 饱满莲花苞收分曲线（比普通金字塔更鼓、更具高棉雕塑感）
    const profile = Math.pow(1 - t * 0.84, 0.62);
    const w = baseW * 0.9 * profile;
    const h = (spireH / tiers) * (1.06 - t * 0.16);
    const mat = i % 2 === 0 ? sandstone : roofStone;
    box(g, mat, w, h, w * 0.76, 0, curY, 0);
    box(g, mat, w * 0.76, h, w, 0, curY, 0);
    // 叠涩檐口与四角莲瓣翘饰
    const eaveW = w * 1.08;
    box(g, roofStone, eaveW, h * 0.25, eaveW * 0.72, 0, curY + h * 0.75, 0);
    box(g, roofStone, eaveW * 0.72, h * 0.25, eaveW, 0, curY + h * 0.75, 0);
    curY += h;
  }

  // 莲蕾宝顶（Lotus-Bud Finial）
  const finialH = totalH * 0.09;
  cyl(g, roofStone, baseW * 0.05, baseW * 0.16, finialH * 0.6, 0, curY, 0, 8);
  cyl(g, sandstone, 0.2, baseW * 0.06, finialH * 0.55, 0, curY + finialH * 0.52, 0, 8);

  parent.add(g);
}

/**
 * 构建第二层回廊四角特有的「残缺平顶石塔」（对照实景与航拍原图：非完整尖塔，而是 4 层阶梯平顶石墩）
 */
function buildTruncatedCornerTower(
  parent: THREE.Object3D,
  sandstone: THREE.Material,
  roofStone: THREE.Material,
  x: number,
  y: number,
  z: number,
  baseW: number,
  totalH: number,
) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  const steps = 4;
  let curY = 0;
  for (let i = 0; i < steps; i++) {
    const t = i / steps;
    const w = baseW * (1 - t * 0.28);
    const h = (totalH / steps) * (1.15 - t * 0.2);
    box(g, i % 2 === 0 ? sandstone : roofStone, w, h, w * 0.78, 0, curY, 0);
    box(g, i % 2 === 0 ? sandstone : roofStone, w * 0.78, Math.max(0.2, h - 0.04), w, 0, curY, 0);
    curY += h;
  }
  parent.add(g);
}

/**
 * 构建第三层外回廊低矮十字重檐门楼（Gopura：对照航拍原图，为十字形阶梯歇山屋顶，无高耸莲花尖塔）
 */
function buildCruciformGopura(
  parent: THREE.Object3D,
  sandstone: THREE.Material,
  roofStone: THREE.Material,
  x: number,
  y: number,
  z: number,
  span: number,
  h: number,
) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  box(g, sandstone, span, h * 0.58, span * 0.44, 0, 0, 0);
  box(g, sandstone, span * 0.44, h * 0.58 - 0.04, span, 0, 0, 0);
  box(g, roofStone, span * 0.92, h * 0.24, span * 0.36, 0, h * 0.58, 0);
  box(g, roofStone, span * 0.36, h * 0.24 - 0.04, span * 0.92, 0, h * 0.58, 0);
  box(g, roofStone, span * 0.46, h * 0.22, span * 0.46, 0, h * 0.82, 0);
  parent.add(g);
}

/**
 * 构建指定中心偏移的矩形柱廊回廊（带双坡弧形高棉石瓦屋脊）
 */
function buildGalleryRing(
  parent: THREE.Object3D,
  wallMat: THREE.Material,
  roofMat: THREE.Material,
  cx: number,
  cz: number,
  sizeX: number,
  sizeZ: number,
  baseY: number,
  wallH: number,
  thick: number,
) {
  const hx = sizeX / 2;
  const hz = sizeZ / 2;
  for (const sz of [cz - hz, cz + hz]) {
    const wall = box(parent, wallMat, sizeX, wallH, thick, cx, baseY, sz);
    wall.userData.keepUv = true;
    box(parent, roofMat, sizeX + 1.0, wallH * 0.34, thick * 0.74, cx, baseY + wallH, sz);
    box(parent, roofMat, sizeX + 0.4, wallH * 0.22, thick * 0.4, cx, baseY + wallH * 1.32, sz);
  }
  for (const sx of [cx - hx, cx + hx]) {
    const wall = box(parent, wallMat, thick, wallH, sizeZ - thick * 2, sx, baseY, cz);
    wall.userData.keepUv = true;
    box(parent, roofMat, thick * 0.74, wallH * 0.34, sizeZ - thick * 1.4, sx, baseY + wallH, cz);
    box(parent, roofMat, thick * 0.4, wallH * 0.22, sizeZ - thick * 1.6, sx, baseY + wallH * 1.32, cz);
  }
}

/**
 * 吴哥窟（Angkor Wat · 柬埔寨暹粒）
 * 严格对照多角度航拍俯瞰图与 17 级卫星底图重构真实「偏心嵌套」格局（modelHeading = 0，+X = 西，-X = 东）：
 * - 第三层外回廊（215 × 187 m，中心偏西 x = +20 m），四角与四门为真实低矮十字重檐门楼（无虚构尖塔），中庭直露草坪
 * - 西侧十字千佛回廊（Preah Poan，x = +66 ~ +127 m）无缝贯通第三层与第二层西门，围合出标志性的 4 座下沉方庭
 * - 第二层中回廊（116 × 100 m，中心 x = +8 m）四角为实景特征的残缺平顶石塔（而非尖塔）
 * - 顶层巴坎圣殿（60 × 60 m，中心 x = 0）陡峭三级高台之上屹立五座饱满 10 重叠涩莲花苞尖塔（中央主塔 65 m）
 * - 西门前十字迎宾平台、210 m 娜迦石堤与内外四座藏经阁全部直接贴合 y = 0 卫星底图
 */
export function createAngkorWat(kit: SurfaceKit): THREE.Group {
  const root = new THREE.Group();
  root.name = "angkorwat";

  const galleryTex = makeKhmerGalleryTexture();
  galleryTex.repeat.set(8, 1);

  // 对照阳光航拍实景：采用明亮温润的浅灰褐风化砂岩 + 深灰褐石瓦屋顶
  const sandstone = mapped(kit.colosseum, {
    color: 0xc2b6a2,
    roughness: 0.85,
    bumpScale: 0.3,
    metersPerTile: 6,
  });
  const roofStone = mapped(kit.colosseum, {
    color: 0x877d6e,
    roughness: 0.9,
    bumpScale: 0.34,
    metersPerTile: 5,
  });
  const warmPlinth = mapped(kit.colosseum, {
    color: 0xb6a994,
    roughness: 0.86,
    bumpScale: 0.26,
    metersPerTile: 7,
  });
  const galleryWallMat = new THREE.MeshStandardMaterial({
    map: galleryTex,
    color: 0xe6dfd2,
    roughness: 0.88,
    metalness: 0.03,
  });
  const doorGlowMat = new THREE.MeshStandardMaterial({
    color: 0x2b241d,
    emissive: new THREE.Color(0xffb85c),
    emissiveIntensity: 0.0,
    roughness: 0.8,
  });

  // 1. 第三层外回廊（Outer Gallery：215 m × 187 m，中心偏西 x = +20 m -> 覆盖 x ∈ [-87.5, +127.5]）
  const g3X = 20;
  buildGalleryRing(root, warmPlinth, warmPlinth, g3X, 0, 217, 189, 0, 2.0, 9.2);
  buildGalleryRing(root, galleryWallMat, roofStone, g3X, 0, 215, 187, 2.0, 5.8, 6.2);

  // 第三层回廊四方十字重檐门楼与四角亭（对照航拍：低矮重檐，无尖塔）
  buildCruciformGopura(root, sandstone, roofStone, g3X + 107.5, 2.0, 0, 26, 13.5); // 西主门楼
  buildCruciformGopura(root, sandstone, roofStone, g3X - 107.5, 2.0, 0, 20, 11.5); // 东门楼
  buildCruciformGopura(root, sandstone, roofStone, g3X, 2.0, 93.5, 20, 11.5);      // 北门楼
  buildCruciformGopura(root, sandstone, roofStone, g3X, 2.0, -93.5, 20, 11.5);     // 南门楼
  for (const sx of [g3X - 107.5, g3X + 107.5]) {
    for (const sz of [-93.5, 93.5]) {
      buildCruciformGopura(root, sandstone, roofStone, sx, 2.0, sz, 15, 10.5);
    }
  }

  // 外院西南/西北双藏经阁（坐落于第三层与第二层之间宽阔西侧草坪南北两侧，对应航拍图清晰位置）
  for (const sz of [-64, 64]) {
    box(root, warmPlinth, 18, 1.8, 12, 96, 0, sz);
    box(root, sandstone, 15, 4.8, 9.4, 96, 1.8, sz);
    box(root, roofStone, 16, 2.2, 7.2, 96, 6.6, sz);
  }

  // 2. 西侧十字千佛回廊（Cruciform Cloister / Preah Poan：无缝桥接第三层西门 x = 127.5 与第二层西门 x = 66）
  const cloisterX = 96.5;
  buildGalleryRing(root, warmPlinth, warmPlinth, cloisterX, 0, 62, 46, 0, 3.2, 5.5);
  buildGalleryRing(root, galleryWallMat, roofStone, cloisterX, 0, 60, 44, 3.2, 4.8, 4.2);
  // 内部十字交汇柱廊，围合出 4 座经典下沉方庭
  box(root, sandstone, 60, 4.8, 5.2, cloisterX, 3.2, 0);
  box(root, roofStone, 60, 2.0, 3.6, cloisterX, 8.0, 0);
  box(root, sandstone, 5.2, 4.8, 44, cloisterX, 3.2, 0);
  box(root, roofStone, 3.6, 2.0, 44, cloisterX, 8.0, 0);

  // 3. 第二层中回廊（Second Enclosure：116 m × 100 m，中心微偏西 x = +8 m -> x ∈ [-50, +66]）
  const g2X = 8;
  box(root, warmPlinth, 118, 6.0, 102, g2X, 0, 0);
  buildGalleryRing(root, galleryWallMat, roofStone, g2X, 0, 114, 98, 6.0, 6.2, 5.6);

  // 第二层四角标志性「残缺平顶石塔」（对照实景与航拍：平顶阶梯残塔，突出中央五座莲花塔）
  for (const sx of [g2X - 57, g2X + 57]) {
    for (const sz of [-49, 49]) {
      buildTruncatedCornerTower(root, sandstone, roofStone, sx, 6.0, sz, 11.5, 16.5);
    }
  }
  buildCruciformGopura(root, sandstone, roofStone, g2X + 57, 6.0, 0, 18, 12.5);
  buildCruciformGopura(root, sandstone, roofStone, g2X - 57, 6.0, 0, 16, 11.5);

  // 第二层西侧庭院内南北双小藏经阁
  for (const sz of [-30, 30]) {
    box(root, warmPlinth, 13, 1.8, 9.5, 45, 6.0, sz);
    box(root, sandstone, 11, 4.4, 7.6, 45, 7.8, sz);
    box(root, roofStone, 12, 2.0, 5.8, 45, 12.2, sz);
  }

  // 4. 顶层巴坎圣殿高台（Bakan Upper Terrace：60 m × 60 m，居中 x = 0，三级陡峭高台抬升至 y = 19.5 m）
  box(root, roofStone, 68, 4.5, 68, 0, 6.0, 0);
  box(root, sandstone, 64, 4.5, 64, 0, 10.5, 0);
  box(root, roofStone, 60, 4.5, 60, 0, 15.0, 0);
  buildGalleryRing(root, galleryWallMat, roofStone, 0, 0, 56, 56, 19.5, 5.2, 4.2);

  // 巴坎圣殿十字内廊
  box(root, sandstone, 54, 4.8, 5.2, 0, 19.5, 0);
  box(root, roofStone, 54, 1.8, 3.6, 0, 24.3, 0);
  box(root, sandstone, 5.2, 4.8, 54, 0, 19.5, 0);
  box(root, roofStone, 3.6, 1.8, 54, 0, 24.3, 0);

  // 12 座陡峭高棉天梯（每面三道或中轴主阶）
  for (const [dx, dz, rot] of [
    [35, 0, 0],
    [-35, 0, Math.PI],
    [0, 35, Math.PI / 2],
    [0, -35, -Math.PI / 2],
  ] as const) {
    const stGrp = new THREE.Group();
    for (let s = 0; s < 10; s++) {
      box(stGrp, warmPlinth, 1.4, 1.35, 7.4, s * 1.15 - 5.2, 6.0 + (9 - s) * 1.35, 0);
    }
    stGrp.position.set(dx, 0, dz);
    stGrp.rotation.y = rot;
    root.add(stGrp);
  }

  // 5. 五座核心须弥山莲花苞尖塔（Quincunx：全场唯一 5 座完整莲花尖塔，中央 65 m + 四角 48 m）
  buildLotusTower(root, sandstone, roofStone, doorGlowMat, 0, 19.5, 0, 18.8, 45.5); // 65.0 m
  for (const sx of [-28, 28]) {
    for (const sz of [-28, 28]) {
      buildLotusTower(root, sandstone, roofStone, doorGlowMat, sx, 19.5, sz, 13.6, 28.5); // 48.0 m
    }
  }

  // 6. 西门前十字迎宾石台（Cruciform Terrace）+ 210 m 长轴石堤 + 莲花池西侧双外院藏经阁
  box(root, warmPlinth, 24, 1.8, 28, 146, 0, 0);
  box(root, warmPlinth, 32, 1.8, 14, 146, 0, 0);
  box(root, warmPlinth, 210, 1.25, 11.2, 260, 0, 0);
  box(root, roofStone, 210, 0.7, 0.85, 260, 1.25, 5.2);
  box(root, roofStone, 210, 0.7, 0.85, 260, 1.25, -5.2);
  for (const sz of [-44, 44]) {
    box(root, warmPlinth, 22, 1.8, 15, 288, 0, sz);
    box(root, sandstone, 18, 5.4, 11.5, 288, 1.8, sz);
    box(root, roofStone, 19, 2.2, 8.6, 288, 7.2, sz);
  }

  // 7. 低位暖琥珀擦墙光聚焦中央须弥山五座莲花塔与西石堤，外围回廊保持暗影剪影
  const meruTarget = new THREE.Object3D();
  meruTarget.position.set(0, 38, 0);
  root.add(meruTarget);

  const meruSpotW = new THREE.SpotLight(0xffa947, 0, 165, 0.56, 0.55, 1.5);
  meruSpotW.position.set(62, 10, 18);
  meruSpotW.target = meruTarget;

  const meruSpotS = new THREE.SpotLight(0xffb55a, 0, 155, 0.56, 0.55, 1.55);
  meruSpotS.position.set(22, 10, -58);
  meruSpotS.target = meruTarget;

  const causewayLight = new THREE.PointLight(0xffb357, 0, 105, 1.7);
  causewayLight.position.set(160, 10, 0);
  root.add(meruSpotW, meruSpotS, causewayLight);

  root.userData.setNightMode = (isNight: boolean) => {
    meruSpotW.intensity = isNight ? 1450 : 0.0;
    meruSpotS.intensity = isNight ? 1100 : 0.0;
    causewayLight.intensity = isNight ? 320 : 0.0;
    doorGlowMat.emissiveIntensity = isNight ? 1.75 : 0.0;
    // 取消砂岩与外围回廊自发光，确保外围回廊留暗形成神秘剪影
    for (const m of [sandstone, roofStone, galleryWallMat]) {
      m.emissive.setHex(0x000000);
      m.emissiveIntensity = 0.0;
    }
  };

  return root;
}
