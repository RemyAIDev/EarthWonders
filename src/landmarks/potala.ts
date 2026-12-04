import * as THREE from "three";
import { mapped, type SurfaceKit } from "../surfaces";
import { box, cyl, stone } from "./_shared";

/**
 * 程序化生成高原晴空金属反射贴图（赋予布达拉宫金顶真实的藏式鎏金铜瓦光泽）
 */
function makeTibetGoldEnvMap(): THREE.CanvasTexture {
  const w = 256;
  const h = 128;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;
  const grad = g.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0.0, "#1e3a8a");
  grad.addColorStop(0.35, "#60a5fa");
  grad.addColorStop(0.5, "#fef3c7");
  grad.addColorStop(0.65, "#d97706");
  grad.addColorStop(1.0, "#451a03");
  g.fillStyle = grad;
  g.fillRect(0, 0, w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 程序化生成布达拉宫藏式墙面贴图（白宫石灰白 / 红宫赭红 / 僧舍明黄 + 标志性梯形黑框藏窗 + 顶部暗褐白玛草檐带）
 */
function makeTibetanFacadeTexture(wallHex: string, friezeHex: string, windowRows = 3): {
  map: THREE.CanvasTexture;
  emissiveMap: THREE.CanvasTexture;
} {
  const w = 512;
  const h = 256;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;

  g.fillStyle = wallHex;
  g.fillRect(0, 0, w, h);

  // 微弱手工抹灰肌理
  for (let y = 0; y < h; y += 8) {
    g.fillStyle = y % 16 === 0 ? "rgba(0,0,0,0.035)" : "rgba(255,255,255,0.04)";
    g.fillRect(0, y, w, 4);
  }

  // 顶部标志性暗红褐「白玛草」墙檐带 + 细金线装饰
  g.fillStyle = friezeHex;
  g.fillRect(0, 0, w, 28);
  g.fillStyle = "#d9a94b";
  g.fillRect(0, 26, w, 4);

  const nc = document.createElement("canvas");
  nc.width = w;
  nc.height = h;
  const ng = nc.getContext("2d")!;
  ng.fillStyle = "#000000";
  ng.fillRect(0, 0, w, h);

  let seed = wallHex.charCodeAt(1) * 997 + windowRows * 131;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const rowStep = (h - 46) / windowRows;
  for (let r = 0; r < windowRows; r++) {
    const ry = 46 + r * rowStep;
    const winH = Math.min(34, rowStep * 0.56);
    for (let x = 14; x < w - 16; x += 34) {
      g.fillStyle = "#171412";
      g.beginPath();
      g.moveTo(x - 2, ry);
      g.lineTo(x + 19, ry);
      g.lineTo(x + 16, ry + winH);
      g.lineTo(x + 1, ry + winH);
      g.closePath();
      g.fill();
      g.fillStyle = "#5c1f1a";
      g.fillRect(x - 4, ry - 4, 25, 5);
      g.fillStyle = "#2b231d";
      g.fillRect(x + 4, ry + 5, 9, winH - 10);

      if (rand() < 0.34) {
        const a = 0.42 + rand() * 0.45;
        ng.fillStyle = `rgba(255, 206, 122, ${a.toFixed(2)})`;
        ng.fillRect(x + 4, ry + 6, 9, winH - 12);
      }
    }
  }

  const map = new THREE.CanvasTexture(c);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.ClampToEdgeWrapping;
  map.colorSpace = THREE.SRGBColorSpace;

  const emissiveMap = new THREE.CanvasTexture(nc);
  emissiveMap.wrapS = THREE.RepeatWrapping;
  emissiveMap.wrapT = THREE.ClampToEdgeWrapping;
  emissiveMap.colorSpace = THREE.SRGBColorSpace;

  return { map, emissiveMap };
}

/** 构造向上微收的藏式梯形碉楼体量（保留清晰立面 UV） */
function addBatteredBlock(
  parent: THREE.Object3D,
  mat: THREE.Material,
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
  taper = 0.9,
): THREE.Mesh {
  const geo = new THREE.BoxGeometry(w, h, d, 1, 1, 1);
  const pos = geo.getAttribute("position") as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    if (pos.getY(i) > 0) {
      pos.setX(i, pos.getX(i) * taper);
      pos.setZ(i, pos.getZ(i) * taper);
    }
  }
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, y + h / 2, z);
  mesh.userData.keepUv = true;
  parent.add(mesh);
  return mesh;
}

/** 构造布达拉宫红宫顶部的汉藏合璧鎏金歇山金顶（Golden Dharma Roof） */
function addGoldenRoof(
  parent: THREE.Object3D,
  goldMat: THREE.Material,
  redMat: THREE.Material,
  x: number,
  y: number,
  z: number,
  w: number,
  d: number,
  h: number,
) {
  box(parent, redMat, w * 0.88, h * 0.42, d * 0.88, x, y, z);
  const roofGeo = new THREE.ConeGeometry(Math.max(w, d) * 0.74, h * 0.9, 4);
  roofGeo.rotateY(Math.PI / 4);
  const roof = new THREE.Mesh(roofGeo, goldMat);
  roof.scale.set(w / Math.max(w, d), 1, d / Math.max(w, d));
  roof.position.set(x, y + h * 0.86, z);
  parent.add(roof);
  cyl(parent, goldMat, 0.28, 0.65, 2.4, x, y + h * 1.25, z, 8);
  cyl(parent, goldMat, 0.18, 0.45, 1.5, x - w * 0.3, y + h * 1.15, z, 6);
  cyl(parent, goldMat, 0.18, 0.45, 1.5, x + w * 0.3, y + h * 1.15, z, 6);
}

/**
 * 布达拉宫（Potala Palace · 中国西藏拉萨红山）
 * 严格对照药王山正面全景实景重构「西高东低、依崖拔起、层叠倾泻」的真实上下落差（总高 ~122 m）：
 * - 坐标系（modelHeading = 10°）：面向正北主立面时，+X = 西（左高峭壁），-X = 东（右低阶梯跌落），-Z = 南（布达拉宫广场）
 * - 陡峭雄浑的玛布日山（红山，西高 64 m 向东缓降至 18 m）
 * - 最西端峭壁标志性「纯白圆柱角楼」与高位西白宫 -> 正中宏伟连绵的「纯白无窗实心巨墙」
 * - 巨墙之上陡然拔起的巍峨赭红「红宫」（y = 74 ~ 118 m）+ 东侧明黄高楼（强巴康）+ 集中连片鎏金金顶
 * - 东翼白宫沿山脊大幅阶梯跌落（88 m -> 64 m -> 42 m）+ 贯穿南坡陡崖的大落差白色「之字形」仪仗石阶
 */
export function createPotalaPalace(kit: SurfaceKit): THREE.Group {
  const root = new THREE.Group();
  root.name = "potala";

  const goldEnv = makeTibetGoldEnvMap();
  const whiteTex = makeTibetanFacadeTexture("#f3f0e9", "#3b1f1b", 2);
  const redTex = makeTibetanFacadeTexture("#8b2822", "#2b1210", 4);
  const yellowTex = makeTibetanFacadeTexture("#cc8c27", "#422116", 3);

  const whitePalaceMat = new THREE.MeshStandardMaterial({
    map: whiteTex.map,
    emissiveMap: whiteTex.emissiveMap,
    emissive: new THREE.Color(0xffd08a),
    emissiveIntensity: 0.0,
    roughness: 0.84,
    metalness: 0.02,
  });
  const redPalaceMat = new THREE.MeshStandardMaterial({
    map: redTex.map,
    emissiveMap: redTex.emissiveMap,
    emissive: new THREE.Color(0xffc478),
    emissiveIntensity: 0.0,
    roughness: 0.82,
    metalness: 0.04,
  });
  const yellowPalaceMat = new THREE.MeshStandardMaterial({
    map: yellowTex.map,
    emissiveMap: yellowTex.emissiveMap,
    emissive: new THREE.Color(0xffcf82),
    emissiveIntensity: 0.0,
    roughness: 0.82,
    metalness: 0.03,
  });

  const whiteWallPlain = stone(0xf0ece2, 0.86, 0.02);
  const redWallPlain = stone(0x7c241e, 0.84, 0.04);
  const rockMat = mapped(kit.colosseum, { color: 0x82705c, roughness: 0.94, bumpScale: 0.48, metersPerTile: 8 });
  const rockDarkMat = mapped(kit.colosseum, { color: 0x5c4f41, roughness: 0.96, bumpScale: 0.5, metersPerTile: 7 });
  const goldRoofMat = new THREE.MeshPhysicalMaterial({
    color: 0xf4c44e,
    roughness: 0.2,
    metalness: 0.88,
    clearcoat: 0.65,
    envMap: goldEnv,
    envMapIntensity: 1.55,
  });

  // 1. 玛布日山（红山陡崖）：真实呈现「西高陡峭、东低缓降」的高差山脊（y = 0 ~ 66 m）
  const hillNodes: Array<[number, number, number, number, number, number]> = [
    // [x (+X=西左, -X=东右), z, rTop, rBot, height, scaleZ]
    [82, 8, 38, 78, 62, 0.62],     // 西侧高耸峭壁（托举圆柱角楼与高位西白宫）
    [22, 12, 54, 102, 66, 0.56],   // 中央主峰（托举红宫与白宫巨墙）
    [-36, 10, 48, 92, 52, 0.58],   // 中东山肩（托举东白宫中上段）
    [-88, 12, 36, 76, 36, 0.6],    // 东坡跌落段
    [-132, 14, 24, 54, 22, 0.62],  // 最东端山脚缓坡
    [122, 10, 22, 56, 46, 0.64],   // 西崖外侧岩脊
  ];
  for (let i = 0; i < hillNodes.length; i++) {
    const [hx, hz, rt, rb, hh, sz] = hillNodes[i];
    const geo = new THREE.CylinderGeometry(rt, rb, hh, 8);
    geo.rotateY(i * 0.55);
    const mound = new THREE.Mesh(geo, i % 2 === 0 ? rockMat : rockDarkMat);
    mound.scale.set(1.0, 1.0, sz);
    mound.position.set(hx, hh / 2, hz);
    mound.userData.skipLines = true;
    root.add(mound);
  }

  // 2. 西侧峭壁高区（+X 左侧）：标志性「纯白圆柱角楼」+ 高位西白宫（与红宫几乎等高连成雄伟西翼）
  // 实景最左端醒目的纯白圆柱碉楼
  cyl(root, whiteWallPlain, 10.5, 11.8, 38, 98, 62, 12, 18);
  cyl(root, redWallPlain, 10.7, 10.7, 2.6, 98, 98.5, 12, 18);
  // 西白宫高崖主楼（紧贴峭壁边缘，双层黑框窗廊 + 下方纯白高墙）
  addBatteredBlock(root, whiteWallPlain, 56, 20, 32, 74, 54, -4, 0.91);
  addBatteredBlock(root, whitePalaceMat, 54, 16, 30, 74, 72, -3, 0.92);
  addBatteredBlock(root, whiteWallPlain, 32, 18, 22, 112, 46, 2, 0.9);
  addBatteredBlock(root, whitePalaceMat, 28, 12, 20, 86, 86, 8, 0.93);

  // 3. 正中宏伟连绵的「纯白无窗实心巨墙」（德央厦高台下墙，x = -46 ~ +44，高耸纯白极富压迫感）
  addBatteredBlock(root, whiteWallPlain, 96, 34, 34, -2, 42, -18, 0.9);
  // 巨墙顶端的双层黑框窗白宫廊院
  addBatteredBlock(root, whitePalaceMat, 92, 14, 28, -2, 74, -16, 0.92);
  // 正中前凸高台塔楼（白宫中轴突出的黑窗高层体量，对应实景照片中段醒目凸起）
  addBatteredBlock(root, whiteWallPlain, 24, 36, 16, -24, 42, -26, 0.92);
  addBatteredBlock(root, whitePalaceMat, 22, 18, 14, -24, 76, -24, 0.93);

  // 4. 居高统领全宫的巍峨赭红「红宫」（Potrang Marpo：自白宫巨墙之上陡然拔起至 y = 117 m！）
  addBatteredBlock(root, redPalaceMat, 74, 42, 42, 22, 74, 8, 0.9);
  addBatteredBlock(root, redPalaceMat, 56, 16, 34, 24, 102, 10, 0.93);
  // 红宫东侧紧邻的标志性明黄高楼（强巴康，高耸醒目）
  addBatteredBlock(root, yellowPalaceMat, 24, 30, 28, -24, 76, 4, 0.92);
  // 红宫西侧衔接明黄小殿
  addBatteredBlock(root, yellowPalaceMat, 18, 20, 24, 64, 82, 8, 0.92);

  // 5. 红宫屋脊集中连片的 7 座鎏金铜瓦歇山金顶（y = 114 ~ 125 m，熠熠生辉）
  addGoldenRoof(root, goldRoofMat, redWallPlain, 22, 116, 10, 20, 15, 8.6);  // 中央主金顶（五世达赖灵塔殿）
  addGoldenRoof(root, goldRoofMat, redWallPlain, 2, 114, 10, 15, 12, 7.0);
  addGoldenRoof(root, goldRoofMat, redWallPlain, 42, 114, 10, 15, 12, 7.0);
  addGoldenRoof(root, goldRoofMat, redWallPlain, 56, 110, 8, 13, 10, 6.0);
  addGoldenRoof(root, goldRoofMat, redWallPlain, 22, 110, -4, 14, 10, 6.2);
  addGoldenRoof(root, goldRoofMat, redWallPlain, -24, 105, 4, 13, 10, 5.8);  // 明黄强巴康金顶
  addGoldenRoof(root, goldRoofMat, redWallPlain, -58, 88, -6, 11, 9, 4.8);   // 东白宫日光殿金顶

  // 6. 东翼白宫大幅阶梯跌落群（-X 右侧：顺山脊自 88 m -> 64 m -> 42 m -> 24 m 逐级倾泻）
  // 东白宫上段
  addBatteredBlock(root, whiteWallPlain, 52, 28, 36, -64, 38, -8, 0.9);
  addBatteredBlock(root, whitePalaceMat, 48, 16, 32, -64, 64, -7, 0.92);
  addBatteredBlock(root, whitePalaceMat, 28, 12, 24, -56, 78, -4, 0.93);
  // 东白宫中下段大幅跌落
  addBatteredBlock(root, whiteWallPlain, 38, 22, 28, -104, 24, -10, 0.9);
  addBatteredBlock(root, whitePalaceMat, 34, 14, 24, -104, 44, -9, 0.92);
  // 最东端山脚白楼（东大门/雪城延伸）
  addBatteredBlock(root, whiteWallPlain, 30, 14, 22, -134, 10, -14, 0.92);
  addBatteredBlock(root, whitePalaceMat, 26, 10, 18, -134, 22, -13, 0.93);

  // 7. 贯穿南坡陡崖的大落差白色「之字形」仪仗石阶（贴崖斜切，西高东低、阶梯垛口分明）
  // 第一折（最宏伟的上段斜墙石阶：自东下 x = -96, y = 16 斜切攀升至西上 x = +52, y = 66）
  for (let i = 0; i < 18; i++) {
    const t = i / 17;
    const sx = -96 + t * 148;
    const sy = 16 + t * 50;
    const sz = -44 + t * 22;
    box(root, whiteWallPlain, 11.5, 16, 4.4, sx, sy - 14, sz);
  }
  // 第二折（中下段反向折返石阶：自中坡 x = +16, y = 38 向东斜降至山脚 x = -118, y = 10）
  for (let i = 0; i < 15; i++) {
    const t = i / 14;
    const sx = 16 - t * 134;
    const sy = 38 - t * 28;
    const sz = -36 - t * 18;
    box(root, whiteWallPlain, 12.0, 14, 4.2, sx, sy - 12, sz);
  }
  // 山腰石阶转折处点缀的明黄与白色小殿群（对应实景南坡腰部建筑层次）
  addBatteredBlock(root, yellowPalaceMat, 22, 13, 14, -42, 26, -34, 0.92);
  addBatteredBlock(root, whitePalaceMat, 26, 12, 14, -14, 20, -40, 0.92);

  // 8. 夜间高原暖金宫墙投光（还原拉萨布达拉宫广场夜景的庄严金白红层次）
  const southMainLight = new THREE.PointLight(0xffdca0, 0, 260, 1.65);
  southMainLight.position.set(0, 72, -82);
  const redCrownLight = new THREE.PointLight(0xffcf82, 0, 190, 1.65);
  redCrownLight.position.set(22, 124, -26);
  const eastLight = new THREE.PointLight(0xffe4b8, 0, 190, 1.65);
  eastLight.position.set(-84, 62, -62);
  root.add(southMainLight, redCrownLight, eastLight);

  root.userData.setNightMode = (isNight: boolean) => {
    southMainLight.intensity = isNight ? 580 : 0.0;
    redCrownLight.intensity = isNight ? 440 : 0.0;
    eastLight.intensity = isNight ? 360 : 0.0;
    whitePalaceMat.emissiveIntensity = isNight ? 0.95 : 0.0;
    redPalaceMat.emissiveIntensity = isNight ? 1.05 : 0.0;
    yellowPalaceMat.emissiveIntensity = isNight ? 0.95 : 0.0;
    goldRoofMat.envMapIntensity = isNight ? 0.85 : 1.55;
    goldRoofMat.emissive.setHex(isNight ? 0x5c3e0c : 0x000000);
    goldRoofMat.emissiveIntensity = isNight ? 0.44 : 0.0;
    whiteWallPlain.emissive.setHex(isNight ? 0x262118 : 0x000000);
    whiteWallPlain.emissiveIntensity = isNight ? 0.14 : 0.0;
  };

  return root;
}
