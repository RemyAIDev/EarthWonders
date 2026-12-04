import * as THREE from "three";
import { type SurfaceKit } from "../surfaces";
import { box, cyl, stone } from "./_shared";

/**
 * 程序化生成迪拜波斯湾晴空—海面等距柱状环境反射贴图
 * 让帆船酒店的蓝银玻璃幕墙与白色钢骨架在阳光下呈现清透海天光泽
 */
function makeGulfSkyEnvMap(): THREE.CanvasTexture {
  const w = 512;
  const h = 256;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;

  const grad = g.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0.0, "#1d4ed8");
  grad.addColorStop(0.28, "#60a5fa");
  grad.addColorStop(0.47, "#e0f2fe");
  grad.addColorStop(0.51, "#f8fafc");
  grad.addColorStop(0.56, "#38bdf8");
  grad.addColorStop(0.76, "#0369a1");
  grad.addColorStop(1.0, "#0c4a6e");
  g.fillStyle = grad;
  g.fillRect(0, 0, w, h);

  const sun = g.createRadialGradient(w * 0.3, h * 0.24, 6, w * 0.3, h * 0.24, 110);
  sun.addColorStop(0.0, "rgba(255, 255, 255, 0.96)");
  sun.addColorStop(0.4, "rgba(224, 242, 254, 0.45)");
  sun.addColorStop(1.0, "rgba(224, 242, 254, 0.0)");
  g.fillStyle = sun;
  g.fillRect(0, 0, w, h);

  const tex = new THREE.CanvasTexture(c);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 程序化生成帆船酒店两侧翼蓝银玻璃幕墙贴图（白色水平层间带 + 蔚蓝镀膜玻璃 + 夜间柔和套房暖光）
 */
function makeWingGlassTextures(): { dayMap: THREE.CanvasTexture; nightMap: THREE.CanvasTexture } {
  const sz = 512;
  const dc = document.createElement("canvas");
  dc.width = sz;
  dc.height = sz;
  const dg = dc.getContext("2d")!;

  dg.fillStyle = "#3c73a8";
  dg.fillRect(0, 0, sz, sz);

  const nc = document.createElement("canvas");
  nc.width = sz;
  nc.height = sz;
  const ng = nc.getContext("2d")!;
  ng.fillStyle = "#000000";
  ng.fillRect(0, 0, sz, sz);

  let seed = 321321;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // 8 层双层挑高豪华套房幕墙节奏（含显著白色铝板水平腰带）
  const floors = 8;
  const fh = sz / floors;
  for (let f = 0; f < floors; f++) {
    const y0 = f * fh;
    dg.fillStyle = "#e8eef5";
    dg.fillRect(0, y0, sz, 11);
    dg.fillStyle = "rgba(18, 48, 82, 0.42)";
    dg.fillRect(0, y0 + 11, sz, 5);
    dg.fillStyle = "rgba(96, 165, 225, 0.28)";
    dg.fillRect(0, y0 + 16, sz, fh - 16);

    // 夜景：暗色玻璃幕墙内透出的稀疏暖金/柔白套房内景窗光（带竖向窗框分隔）
    for (let bay = 0; bay < 8; bay++) {
      if (rand() < 0.32) {
        const bx = bay * 64 + 6;
        const bw = rand() < 0.55 ? 52 : 24;
        const warm = rand() < 0.78;
        const alpha = 0.55 + rand() * 0.40;
        ng.fillStyle = warm
          ? `rgba(255, 222, 162, ${alpha.toFixed(2)})`
          : `rgba(218, 236, 255, ${alpha.toFixed(2)})`;
        ng.fillRect(bx, y0 + 19, bw, fh - 27);
      }
    }
  }
  for (let x = 0; x < sz; x += 32) {
    dg.fillStyle = "rgba(226, 238, 248, 0.38)";
    dg.fillRect(x, 0, 2, sz);
  }

  const dayMap = new THREE.CanvasTexture(dc);
  dayMap.wrapS = THREE.RepeatWrapping;
  dayMap.wrapT = THREE.RepeatWrapping;
  dayMap.colorSpace = THREE.SRGBColorSpace;

  const nightMap = new THREE.CanvasTexture(nc);
  nightMap.wrapS = THREE.RepeatWrapping;
  nightMap.wrapT = THREE.RepeatWrapping;
  nightMap.colorSpace = THREE.SRGBColorSpace;

  return { dayMap, nightMap };
}

/** 程序化生成特氟龙玻璃纤维风帆幕墙（水平张拉横肋 + 夜间经典蓝紫渐变洗墙光） */
function makeSailTextures(): { dayMap: THREE.CanvasTexture; nightMap: THREE.CanvasTexture } {
  const w = 256;
  const h = 512;
  const dc = document.createElement("canvas");
  dc.width = w;
  dc.height = h;
  const dg = dc.getContext("2d")!;
  dg.fillStyle = "#ffffff";
  dg.fillRect(0, 0, w, h);
  // 12 道标志性白色水平钢索加劲肋
  for (let i = 0; i < 12; i++) {
    const y = Math.round((i / 12) * h);
    dg.fillStyle = "rgba(186, 194, 204, 0.42)";
    dg.fillRect(0, y, w, 3);
    dg.fillStyle = "rgba(255, 255, 255, 0.96)";
    dg.fillRect(0, y + 3, w, 3);
  }

  const nc = document.createElement("canvas");
  nc.width = w;
  nc.height = h;
  const ng = nc.getContext("2d")!;
  const grad = ng.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0.0, "#38bdf8");
  grad.addColorStop(0.35, "#2563eb");
  grad.addColorStop(0.7, "#4f46e5");
  grad.addColorStop(1.0, "#0284c7");
  ng.fillStyle = grad;
  ng.fillRect(0, 0, w, h);
  for (let i = 0; i < 12; i++) {
    const y = Math.round((i / 12) * h);
    ng.fillStyle = "rgba(15, 23, 42, 0.45)";
    ng.fillRect(0, y, w, 5);
  }

  const dayMap = new THREE.CanvasTexture(dc);
  dayMap.colorSpace = THREE.SRGBColorSpace;
  const nightMap = new THREE.CanvasTexture(nc);
  nightMap.colorSpace = THREE.SRGBColorSpace;
  return { dayMap, nightMap };
}

/** 构造带方向与外径的白色钢结构斜撑杆 */
function addStrut(
  parent: THREE.Object3D,
  mat: THREE.Material,
  a: THREE.Vector3,
  b: THREE.Vector3,
  r: number,
) {
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = dir.length();
  if (len < 0.05) return;
  const mid = new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5);
  const geo = new THREE.CylinderGeometry(r, r, len, 8);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.copy(mid);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  parent.add(mesh);
}

/**
 * 迪拜帆船酒店（Burj Al Arab · 阿联酋迪拜）
 * 1:1 实测尺度（建筑总高 321 m，210 m 悬挑停机坪，200 m Al Muntaha 空中悬臂餐厅）：
 * - 独立三角形人工岛基座（低矮贴合 17 级卫星底图）+ 跨海弧形引桥（通往朱美拉海滩）
 * - 双弧鼓胀白色特氟龙玻璃纤维风帆幕墙 + 两翼 V 形蓝银镀膜玻璃套房塔身
 * - 极具辨识度的外部白色 V/X 形巨型钢结构外骨骼桁架与直刺 321 m 的中央白色钢桅杆
 */
export function createBurjAlArab(_kit: SurfaceKit): THREE.Group {
  const root = new THREE.Group();
  root.name = "burjalarab";

  const envMap = makeGulfSkyEnvMap();
  const wingTex = makeWingGlassTextures();
  const sailTex = makeSailTextures();

  // 纯白建筑钢结构外骨骼：日间加入微弱漫反射白光补偿以消除无 GI 阴影发灰，夜间严格归零无自发光
  const whiteSteel = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.34,
    metalness: 0.02,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.24,
  });
  const wingGlassMat = new THREE.MeshPhysicalMaterial({
    map: wingTex.dayMap,
    emissiveMap: wingTex.nightMap,
    emissive: new THREE.Color(0xffe6b8),
    emissiveIntensity: 0.0,
    color: 0xffffff,
    roughness: 0.14,
    metalness: 0.32,
    clearcoat: 1.0,
    envMap,
    envMapIntensity: 1.45,
    side: THREE.DoubleSide,
  });
  // 纯白特氟龙玻璃纤维风帆幕墙：日间洁白通透，夜间严格无自发光、不泛蓝
  const sailMat = new THREE.MeshStandardMaterial({
    map: sailTex.dayMap,
    color: 0xffffff,
    roughness: 0.48,
    metalness: 0.0,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.20,
    side: THREE.DoubleSide,
  });
  const islandStone = stone(0xd6cbb8, 0.88, 0.04);
  const helipadDeckMat = stone(0x526358, 0.78, 0.12);

  // 坐标系（modelHeading = 315°）：
  // +Z = 西北（背朝波斯湾，中央白色钢桅杆一侧），-Z = 东南（面向朱美拉海滩与跨海弯桥，鼓胀白帆一侧）
  // 1. 直接植根于 17 级卫星影像中的真实三角形人工岛（y = 0），去除冗余人工底盘

  // 2. 通往朱美拉海滩的跨海微弯引桥（深灰沥青路面 + 哑光白石两侧护栏 + 桥灯，沿 -Z 东南向延伸 ~255 m）
  const asphaltMat = stone(0x373e47, 0.92, 0.04);
  const parapetMat = stone(0xe5e2da, 0.84, 0.04);
  const bridgeLampMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: new THREE.Color(0xffcf7a),
    emissiveIntensity: 0.0,
    roughness: 0.3,
  });
  const bridgeSegs = 14;
  for (let i = 0; i < bridgeSegs; i++) {
    const t0 = i / bridgeSegs;
    const t1 = (i + 1) / bridgeSegs;
    const z0 = -32 - t0 * 232;
    const z1 = -32 - t1 * 232;
    const x0 = Math.sin(t0 * Math.PI * 0.85) * 26;
    const x1 = Math.sin(t1 * Math.PI * 0.85) * 26;
    const dx = x1 - x0;
    const dz = z1 - z0;
    const len = Math.hypot(dx, dz) + 0.8;
    const segGrp = new THREE.Group();
    segGrp.position.set((x0 + x1) / 2, 3.6, (z0 + z1) / 2);
    segGrp.rotation.y = Math.atan2(dx, dz);
    // 混凝土桥箱 + 深灰沥青路面 + 中央标线 + 两侧哑光护栏
    const girder = new THREE.Mesh(new THREE.BoxGeometry(11.4, 1.2, len), parapetMat);
    girder.position.y = -0.3;
    const road = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.22, len), asphaltMat);
    road.position.y = 0.36;
    const median = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.26, len * 0.7), parapetMat);
    median.position.y = 0.38;
    const curbL = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.05, len), parapetMat);
    curbL.position.set(-5.15, 0.65, 0);
    const curbR = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.05, len), parapetMat);
    curbR.position.set(5.15, 0.65, 0);
    segGrp.add(girder, road, median, curbL, curbR);
    if (i % 2 === 1) {
      for (const sx of [-5.15, 5.15]) {
        const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.48, 6, 6), bridgeLampMat);
        lamp.position.set(sx, 2.2, 0);
        lamp.userData.skipLines = true;
        segGrp.add(lamp);
      }
      cyl(root, islandStone, 1.1, 1.35, 3.6, x0, 0, z0, 8);
    }
    root.add(segGrp);
  }

  // 3. 帆船酒店核心形体参数曲线（y = 3.4 ~ 256 m 帆顶，中央钢桅杆直冲 321 m）
  const baseY = 0.0;
  const sailTopY = 256.0;
  const steps = 22;

  // 风帆前缘（-Z 侧）优雅外鼓曲线，两侧翼半宽（X）随高度优雅收分
  const sailFrontZ = (t: number) => -28.0 - Math.sin(t * Math.PI * 0.94) * 34.0 + t * 28.0;
  const wingEdgeX = (t: number) => 33.0 * Math.pow(1 - t * 0.86, 0.72) + 2.8;
  const wingEdgeZ = (t: number) => -12.0 - Math.sin(t * Math.PI * 0.92) * 18.0 + t * 20.0;
  const spineZ = (t: number) => 24.0 - t * 14.0;

  // 构造双弧鼓胀风帆正面（-Z 侧）：中央为白色特氟龙中庭帆幕，左右两翼包覆蓝银套房玻璃幕墙（对照实景）
  const buildSailBand = (
    sMin: number,
    sMax: number,
    uSegs: number,
    mat: THREE.Material,
    uvScaleU: number,
    uvScaleV: number,
  ) => {
    const pos: number[] = [];
    const uv: number[] = [];
    const idx: number[] = [];
    for (let iy = 0; iy <= steps; iy++) {
      const t = iy / steps;
      const y = baseY + t * (sailTopY - baseY);
      const wx = wingEdgeX(t);
      const wz = wingEdgeZ(t);
      const fz = sailFrontZ(t);
      for (let ix = 0; ix <= uSegs; ix++) {
        const u = ix / uSegs;
        const s = sMin + u * (sMax - sMin);
        const px = s * wx;
        const pz = wz + (fz - wz) * Math.cos(s * Math.PI * 0.5);
        pos.push(px, y, pz);
        uv.push(u * uvScaleU, t * uvScaleV);
      }
    }
    for (let iy = 0; iy < steps; iy++) {
      for (let ix = 0; ix < uSegs; ix++) {
        const a = iy * (uSegs + 1) + ix;
        const b = a + 1;
        const c = (iy + 1) * (uSegs + 1) + ix;
        const d = c + 1;
        idx.push(a, c, b, b, c, d);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, mat);
    mesh.userData.keepUv = true;
    mesh.userData.skipLines = true;
    root.add(mesh);
  };

  // 中央白色特氟龙玻璃纤维风帆幕墙（覆盖 180 m 中庭，s ∈ [-0.48, +0.48]）
  buildSailBand(-0.48, 0.48, 8, sailMat, 1.0, 1.0);
  // 船帆正面左右两侧的蓝银套房玻璃翼面（与侧翼套房无缝衔接，日景湛蓝通透、夜景透出内部套房窗光）
  buildSailBand(-1.0, -0.48, 4, wingGlassMat, 0.85, 4.5);
  buildSailBand(0.48, 1.0, 4, wingGlassMat, 0.85, 4.5);

  // 分隔中央白帆与两侧正面玻璃翼的白色竖向收边肋条
  for (const sEdge of [-0.48, 0.48]) {
    for (let iy = 0; iy < steps; iy++) {
      const t0 = iy / steps;
      const t1 = (iy + 1) / steps;
      const p0 = new THREE.Vector3(
        sEdge * wingEdgeX(t0),
        baseY + t0 * (sailTopY - baseY),
        wingEdgeZ(t0) + (sailFrontZ(t0) - wingEdgeZ(t0)) * Math.cos(sEdge * Math.PI * 0.5) - 0.35,
      );
      const p1 = new THREE.Vector3(
        sEdge * wingEdgeX(t1),
        baseY + t1 * (sailTopY - baseY),
        wingEdgeZ(t1) + (sailFrontZ(t1) - wingEdgeZ(t1)) * Math.cos(sEdge * Math.PI * 0.5) - 0.35,
      );
      addStrut(root, whiteSteel, p0, p1, 0.72);
    }
  }

  // 4. 左右两翼 V 形蓝银镀膜玻璃幕墙 + 独立脱开于主楼外围的白色巨型外骨骼钢结构框架
  const exoFrontPt = (side: number, t: number) =>
    new THREE.Vector3(
      side * (wingEdgeX(t) + 6.8 * (1 - t * 0.32)),
      baseY + t * (sailTopY - baseY),
      wingEdgeZ(t) - 3.4 * (1 - t * 0.25),
    );
  const exoBackPt = (side: number, t: number) =>
    new THREE.Vector3(
      side * (9.6 * (1 - t * 0.30)),
      baseY + t * (sailTopY - baseY),
      spineZ(t) + 5.2 * (1 - t * 0.25),
    );

  for (const side of [-1, 1]) {
    const wPos: number[] = [];
    const wUv: number[] = [];
    const wIdx: number[] = [];
    for (let iy = 0; iy <= steps; iy++) {
      const t = iy / steps;
      const y = baseY + t * (sailTopY - baseY);
      const ex = side * wingEdgeX(t);
      const ez = wingEdgeZ(t);
      const sx = side * (4.2 * (1 - t * 0.35));
      const sz = spineZ(t);
      wPos.push(ex, y, ez, sx, y, sz);
      wUv.push(0, t * 4.5, 1.5, t * 4.5);
    }
    for (let iy = 0; iy < steps; iy++) {
      const a = iy * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      if (side > 0) wIdx.push(a, c, b, b, c, d);
      else wIdx.push(a, b, c, b, d, c);
    }
    const wGeo = new THREE.BufferGeometry();
    wGeo.setAttribute("position", new THREE.Float32BufferAttribute(wPos, 3));
    wGeo.setAttribute("uv", new THREE.Float32BufferAttribute(wUv, 2));
    wGeo.setIndex(wIdx);
    wGeo.computeVertexNormals();
    const wMesh = new THREE.Mesh(wGeo, wingGlassMat);
    wMesh.userData.keepUv = true;
    wMesh.userData.skipLines = true;
    root.add(wMesh);

    // 外围脱开式白色弧形主拱脊（悬挑立于主体玻璃外立面之外 ~5-7 m，顶部优雅收合至中央钢桅杆）
    for (let iy = 0; iy < steps; iy++) {
      const t0 = iy / steps;
      const t1 = (iy + 1) / steps;
      addStrut(root, whiteSteel, exoFrontPt(side, t0), exoFrontPt(side, t1), 1.55);
      addStrut(root, whiteSteel, exoBackPt(side, t0), exoBackPt(side, t1), 1.15);
    }
    // 弧形主拱脊顶部跨越塔冠汇入中央白色钢桅杆（还原标志性双弧穹顶轮廓）
    const archTopStart = exoFrontPt(side, 1.0);
    const archTopMid = new THREE.Vector3(side * 4.2, sailTopY + 18.0, 2.0);
    const archTopEnd = new THREE.Vector3(0, sailTopY + 30.0, 11.5);
    addStrut(root, whiteSteel, archTopStart, archTopMid, 1.45);
    addStrut(root, whiteSteel, archTopMid, archTopEnd, 1.30);

    // 外围巨型白色 V/X 形钢结构外骨骼斜撑桁架（独立悬浮于玻璃幕墙外围，通过水平拉结杆与主楼相连）
    const braceLevels = [0.05, 0.34, 0.64, 0.94];
    for (let k = 0; k < braceLevels.length; k++) {
      const tk = braceLevels[k];
      const yk = baseY + tk * (sailTopY - baseY);
      const bodyFront = new THREE.Vector3(side * wingEdgeX(tk), yk, wingEdgeZ(tk));
      const bodyBack = new THREE.Vector3(side * (4.2 * (1 - tk * 0.35)), yk, spineZ(tk));
      // 水平拉结支撑杆（连接外围外骨骼与酒店主体玻璃幕墙，清晰展现悬空架离层次）
      addStrut(root, whiteSteel, exoFrontPt(side, tk), bodyFront, 0.85);
      addStrut(root, whiteSteel, exoBackPt(side, tk), bodyBack, 0.80);
    }
    for (let k = 0; k < braceLevels.length - 1; k++) {
      const ta = braceLevels[k];
      const tb = braceLevels[k + 1];
      const frontA = exoFrontPt(side, ta);
      const frontB = exoFrontPt(side, tb);
      const backA = exoBackPt(side, ta);
      const backB = exoBackPt(side, tb);
      addStrut(root, whiteSteel, frontA, backB, 1.15);
      addStrut(root, whiteSteel, backA, frontB, 1.15);
      addStrut(root, whiteSteel, frontB, backB, 0.92);
    }
  }

  // 5. 后部中央白色钢桅杆主脊（y = 3.4 ~ 321 m，塔尖直刺 321 m 云霄）
  const spineCore = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 5.8, sailTopY - baseY, 12), whiteSteel);
  spineCore.position.set(0, (baseY + sailTopY) / 2, 18.0);
  root.add(spineCore);

  // 顶部 65 m 标志性白色流线帆桅尖塔（y = 256 ~ 321 m）
  cyl(root, whiteSteel, 1.4, 3.4, 34, 0, 255, 11.5, 12);
  cyl(root, whiteSteel, 0.32, 1.4, 32, 0, 289, 11.5, 10);

  // 塔冠顶盖与斜拉拉索
  const capMesh = new THREE.Mesh(new THREE.BoxGeometry(10, 4.5, 22), whiteSteel);
  capMesh.position.set(0, sailTopY - 2, 4);
  root.add(capMesh);

  // 6. 210 m 悬挑圆形停机坪（Helipad：直径 24 m，悬挑于白色风帆正上方 -Z 侧）
  const heliY = 210.0;
  const heliZ = -42.0;
  cyl(root, whiteSteel, 12.6, 11.8, 1.8, 0, heliY - 1.8, heliZ, 24);
  cyl(root, helipadDeckMat, 11.4, 11.4, 0.35, 0, heliY, heliZ, 24);
  // 白色停机坪 "H" 标志
  box(root, whiteSteel, 1.1, 0.2, 7.6, -2.6, heliY + 0.32, heliZ);
  box(root, whiteSteel, 1.1, 0.2, 7.6, 2.6, heliY + 0.32, heliZ);
  box(root, whiteSteel, 5.2, 0.2, 1.1, 0, heliY + 0.32, heliZ);
  // 停机坪下方斜向钢支柱
  addStrut(root, whiteSteel, new THREE.Vector3(-6, heliY - 1.4, heliZ + 2), new THREE.Vector3(-8, heliY - 22, -16), 0.78);
  addStrut(root, whiteSteel, new THREE.Vector3(6, heliY - 1.4, heliZ + 2), new THREE.Vector3(8, heliY - 22, -16), 0.78);

  // 7. 200 m 悬臂 Al Muntaha 空中餐厅（横向贯通 58 m，双端悬挑于高空之上）
  const skyPod = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 3.6, 58, 12), wingGlassMat);
  skyPod.rotation.z = Math.PI / 2;
  skyPod.scale.set(1.0, 1.0, 1.6);
  skyPod.position.set(0, 200.0, 12.0);
  root.add(skyPod);
  box(root, whiteSteel, 60, 1.2, 10.5, 0, 203.6, 12.0);
  box(root, whiteSteel, 56, 1.2, 9.6, 0, 195.8, 12.0);

  // 8. 321 m 塔尖航空红灯与停机坪夜间轮廓灯
  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0xff3b30,
    emissive: new THREE.Color(0xff2d20),
    emissiveIntensity: 0.35,
    roughness: 0.2,
  });
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.95, 8, 6), beaconMat);
  beacon.position.set(0, 321.5, 11.5);
  beacon.userData.skipLines = true;
  root.add(beacon);

  // 9. 夜间模式：纯内透光源（暗黑玻璃幕墙 + 稀疏套房内景窗光 + 航空红灯 + 跨海桥灯），不使用外部泛光灯
  root.userData.setNightMode = (isNight: boolean) => {
    whiteSteel.emissiveIntensity = isNight ? 0.0 : 0.24;
    sailMat.emissiveIntensity = isNight ? 0.0 : 0.20;
    wingGlassMat.color.setHex(isNight ? 0x0e1520 : 0xffffff);
    wingGlassMat.emissiveIntensity = isNight ? 1.35 : 0.0;
    wingGlassMat.envMapIntensity = isNight ? 0.12 : 1.45;
    beaconMat.emissiveIntensity = isNight ? 3.5 : 0.35;
    bridgeLampMat.emissiveIntensity = isNight ? 2.4 : 0.0;
  };

  return root;
}
