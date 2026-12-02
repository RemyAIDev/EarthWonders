import * as THREE from "three";
import { type SurfaceKit } from "../surfaces";
import { box, cyl, stone } from "./_shared";

function makeShardDayGlassTexture(): THREE.CanvasTexture {
  const w = 256;
  const h = 512;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;

  // 真实碎片大厦低铁超白玻璃：通透银蓝天光反射，顶部渐白
  const grad = g.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0.0, "#f2f8ff");
  grad.addColorStop(0.28, "#cfe4fa");
  grad.addColorStop(0.68, "#8fb5d9");
  grad.addColorStop(1.0, "#668bb0");
  g.fillStyle = grad;
  g.fillRect(0, 0, w, h);

  // 密集水平楼板带与空中冬日花园退台暗带
  for (let y = 0; y < h; y += 7) {
    g.fillStyle = y % 28 === 0 ? "rgba(255, 255, 255, 0.58)" : "rgba(255, 255, 255, 0.24)";
    g.fillRect(0, y, w, 1.6);
  }
  // 细密银白玻璃幕墙竖挺
  g.fillStyle = "rgba(240, 248, 255, 0.46)";
  for (let x = 0; x < w; x += 10) {
    g.fillRect(x, 0, 1.1, h);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeShardPartialRoomsNightTexture(): THREE.CanvasTexture {
  const w = 256;
  const h = 512;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;

  g.fillStyle = "#000000";
  g.fillRect(0, 0, w, h);

  let seed = 3409;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // 底部 80% 为办公/餐饮/香格里拉酒店楼层，顶部 20% 为开放式玻璃裂口塔冠
  const floors = 64;
  const cols = 16;
  const floorH = (h * 0.8) / floors;
  const colW = w / cols;

  for (let f = 0; f < floors; f++) {
    if (f === 18 || f === 33 || f === 51) continue; // 设备层暗带
    const y = h - (f + 1) * floorH;
    const prob = f >= 30 && f <= 48 ? 0.44 : 0.30; // 中部香格里拉酒店与餐厅亮灯略多
    for (let col = 0; col < cols; col++) {
      if (rand() < prob) {
        const span = rand() < 0.42 ? 2 : 1;
        const r = rand();
        g.fillStyle =
          r < 0.62
            ? "rgba(255, 212, 132, 0.96)"
            : r < 0.88
              ? "rgba(255, 245, 216, 0.92)"
              : "rgba(202, 236, 255, 0.86)";
        g.fillRect(col * colW + 1.4, y + 1.2, colW * span - 2.4, Math.max(2.0, floorH - 2.2));
        if (span === 2) col++;
      }
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 伦敦碎片大厦（The Shard）真实比例与特征重塑版（总高 309.6 米，底宽 ~58 米，高宽比 5.34:1）：
 * - 修正此前过细、上下全透缝隙的问题：主体为紧密叠瓦咬合（Shingled）的锐角玻璃金字塔体量
 * - 4 个清晰建筑收分阶梯（办公层/餐厅层/香格里拉酒店/观景层）+ 8 片外挑叠层超白玻璃“碎片”
 * - 245m 以上自然裂开为高低错落的尖锐不对称玻璃刃片（最高 309.6m）
 * - 夜间呈现真实的“部分房间暖光亮灯 + 顶部冰晶裂口光冠”。
 */
export function createTheShard(_kit: SurfaceKit): THREE.Group {
  const root = new THREE.Group();

  const plazaMat = stone(0xa8afb8, 0.86, 0.04);
  const dayTex = makeShardDayGlassTexture();
  const nightRoomsTex = makeShardPartialRoomsNightTexture();

  const shardGlassMat = new THREE.MeshStandardMaterial({
    map: dayTex,
    color: 0xdcf0ff,
    roughness: 0.2,
    metalness: 0.22,
    emissive: 0xffffff,
    emissiveMap: nightRoomsTex,
    emissiveIntensity: 0.0,
    side: THREE.DoubleSide,
  });

  const finMat = new THREE.MeshStandardMaterial({
    color: 0xf1f7fc,
    roughness: 0.28,
    metalness: 0.24,
  });

  const darkSlitMat = new THREE.MeshStandardMaterial({
    color: 0x3b526b,
    roughness: 0.45,
    metalness: 0.35,
  });

  // 1. 伦敦桥车站广场与首层玻璃裙房
  box(root, plazaMat, 82, 2.2, 82, 0, 0, 0);

  // 2. 密实内收主体玻璃金字塔内核（底半径 27.2m -> 244m 处 7.4m，彻底消除下部漏风空洞感）
  const bodyCore = new THREE.Mesh(
    new THREE.CylinderGeometry(7.2, 27.2, 242, 8, 1, false),
    shardGlassMat,
  );
  bodyCore.position.y = 2.2 + 121;
  bodyCore.rotation.y = Math.PI / 8;
  root.add(bodyCore);

  // 3. 标志性 8 片外挑叠瓦式（Shingled）玻璃“碎片”幕墙（包裹主体并向上延伸成 245–309.6m 锯齿尖塔）
  // 真实特征：底宽 ~58m（半径 ~29m），向内线性倾角约 81.5°，8 片顶部高度剧烈错落形成刀锋裂口
  const shardConfigs = [
    { a0: -0.04, a1: 0.82, h: 309.6, rBase: 29.4, rTop: 2.2 }, // 最高主尖片
    { a0: 0.74, a1: 1.60, h: 282.0, rBase: 28.8, rTop: 4.5 },
    { a0: 1.52, a1: 2.38, h: 302.5, rBase: 29.2, rTop: 2.8 }, // 次高主尖片
    { a0: 2.30, a1: 3.16, h: 266.0, rBase: 28.5, rTop: 5.8 },
    { a0: 3.08, a1: 3.96, h: 295.0, rBase: 29.1, rTop: 3.4 },
    { a0: 3.88, a1: 4.74, h: 254.0, rBase: 28.4, rTop: 6.6 },
    { a0: 4.66, a1: 5.52, h: 298.5, rBase: 29.2, rTop: 3.0 },
    { a0: 5.44, a1: 6.30, h: 274.0, rBase: 28.6, rTop: 5.2 },
  ];

  for (const sc of shardConfigs) {
    const b0x = Math.cos(sc.a0) * sc.rBase;
    const b0z = Math.sin(sc.a0) * sc.rBase;
    const b1x = Math.cos(sc.a1) * sc.rBase;
    const b1z = Math.sin(sc.a1) * sc.rBase;

    const t0x = Math.cos(sc.a0) * sc.rTop;
    const t0z = Math.sin(sc.a0) * sc.rTop;
    const t1x = Math.cos(sc.a1) * sc.rTop;
    const t1z = Math.sin(sc.a1) * sc.rTop;

    const pos = new Float32Array([
      b0x, 2.2, b0z,
      b1x, 2.2, b1z,
      t1x, 2.2 + sc.h, t1z,
      b0x, 2.2, b0z,
      t1x, 2.2 + sc.h, t1z,
      t0x, 2.2 + sc.h, t0z,
    ]);
    const vTop = sc.h / 309.6;
    const uvs = new Float32Array([
      0, 0,
      1, 0,
      0.88, vTop,
      0, 0,
      0.88, vTop,
      0.12, vTop,
    ]);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
    geo.computeVertexNormals();

    const facet = new THREE.Mesh(geo, shardGlassMat);
    root.add(facet);

    // 碎片两侧醒目的银白斜脊肋条（勾勒碎片大厦凌厉的切面轮廓）
    for (const [bx, bz, tx, tz] of [
      [b0x, b0z, t0x, t0z],
      [b1x, b1z, t1x, t1z],
    ]) {
      const curve = new THREE.LineCurve3(
        new THREE.Vector3(bx, 2.2, bz),
        new THREE.Vector3(tx, 2.2 + sc.h, tz),
      );
      const rib = new THREE.Mesh(new THREE.TubeGeometry(curve, 1, 0.48, 4, false), finMat);
      rib.userData.skipLines = true;
      root.add(rib);
    }
  }

  // 4. 标志性水平退台与冬日花园结构腰带（31层/118m、40层/152m、52层/196m、68层/242m）
  const bands: Array<[number, number]> = [
    [118, 19.6],
    [152, 16.6],
    [196, 12.8],
    [242, 8.6],
  ];
  for (const [by, br] of bands) {
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(br, br + 0.35, 1.8, 8), darkSlitMat);
    ring.position.y = by;
    ring.rotation.y = Math.PI / 8;
    root.add(ring);
  }

  // 5. 244m–309.6m 开放式塔冠内部结构与夜间水晶光束
  const crownGlowMat = new THREE.MeshStandardMaterial({
    color: 0xe6f4ff,
    emissive: 0xd0ecff,
    emissiveIntensity: 0.0,
    roughness: 0.25,
    transparent: true,
    opacity: 0.72,
  });
  const crownCore = new THREE.Mesh(new THREE.ConeGeometry(4.6, 56, 8), crownGlowMat);
  crownCore.position.set(0, 276, 0);
  crownCore.userData.skipLines = true;
  root.add(crownCore);

  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0xff3b30,
    emissive: 0xff2211,
    emissiveIntensity: 0.35,
    roughness: 0.2,
  });
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(1.1, 8, 6), beaconMat);
  beacon.position.set(0, 311.5, 0);
  beacon.userData.skipLines = true;
  root.add(beacon);

  root.userData.setNightMode = (isNight: boolean) => {
    shardGlassMat.color.setHex(isNight ? 0x1a2838 : 0xdcf0ff);
    shardGlassMat.emissiveIntensity = isNight ? 1.55 : 0.0;
    crownGlowMat.emissiveIntensity = isNight ? 1.75 : 0.0;
    crownGlowMat.opacity = isNight ? 0.78 : 0.14;
    beaconMat.emissiveIntensity = isNight ? 2.4 : 0.35;
  };

  return root;
}
