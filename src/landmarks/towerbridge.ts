import * as THREE from "three";
import { type SurfaceKit } from "../surfaces";
import { archSlab, box, cyl, stone } from "./_shared";

/**
 * 程序化生成维多利亚哥特石砌立面与尖拱花窗纹理（日间波特兰石砌缝 + 夜间暖金窗格）
 */
function makeGothicStoneTexture(night: boolean): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const cv = document.createElement("canvas");
  cv.width = 512;
  cv.height = 512;
  const ctx = cv.getContext("2d");
  if (!ctx) return null;

  // 康沃尔花岗岩 / 波特兰石底色
  ctx.fillStyle = night ? "#1e1a15" : "#cfc4b2";
  ctx.fillRect(0, 0, 512, 512);

  // 细密石块水平砌缝与随机色调变化
  const rows = 24;
  const rowH = 512 / rows;
  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * 32;
    for (let x = -32; x < 544; x += 64) {
      const v = ((r * 31 + x * 7) % 19) - 9;
      if (!night) {
        const c = 204 + v;
        ctx.fillStyle = `rgb(${c + 4},${c - 4},${c - 18})`;
        ctx.fillRect(x + offset + 1, r * rowH + 1, 62, rowH - 2);
      } else {
        ctx.fillStyle = "rgba(42, 34, 24, 0.55)";
        ctx.fillRect(x + offset + 1, r * rowH + 1, 62, rowH - 2);
      }
    }
    ctx.fillStyle = night ? "rgba(10,8,6,0.45)" : "rgba(110,100,86,0.28)";
    ctx.fillRect(0, r * rowH, 512, 1.5);
  }

  // 三联维多利亚哥特尖拱花窗（四层排布）
  const floorYs = [72, 188, 304, 412];
  const colXs = [110, 256, 402];
  for (const fy of floorYs) {
    // 层间装饰石线脚
    ctx.fillStyle = night ? "#2b2319" : "#e2d9c9";
    ctx.fillRect(0, fy + 44, 512, 8);
    for (const cx of colXs) {
      // 深色哥特尖拱石框
      ctx.fillStyle = night ? "#12100d" : "#7e7568";
      ctx.beginPath();
      ctx.moveTo(cx - 28, fy + 38);
      ctx.lineTo(cx - 28, fy - 6);
      ctx.quadraticCurveTo(cx - 28, fy - 34, cx, fy - 42);
      ctx.quadraticCurveTo(cx + 28, fy - 34, cx + 28, fy - 6);
      ctx.lineTo(cx + 28, fy + 38);
      ctx.closePath();
      ctx.fill();

      // 窗玻璃（夜间暖金发光 / 日间深蓝灰反光）
      ctx.fillStyle = night ? "#ffbe55" : "#2e3c4c";
      ctx.beginPath();
      ctx.moveTo(cx - 22, fy + 34);
      ctx.lineTo(cx - 22, fy - 4);
      ctx.quadraticCurveTo(cx - 22, fy - 27, cx, fy - 34);
      ctx.quadraticCurveTo(cx + 22, fy - 27, cx + 22, fy - 4);
      ctx.lineTo(cx + 22, fy + 34);
      ctx.closePath();
      ctx.fill();

      // 哥特竖棂与横棂
      ctx.fillStyle = night ? "#3a2812" : "#bfb4a2";
      ctx.fillRect(cx - 2, fy - 34, 4, 68);
      ctx.fillRect(cx - 22, fy + 4, 44, 3);
      ctx.fillRect(cx - 22, fy - 12, 44, 2.5);
    }
  }

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 伦敦塔桥（Tower Bridge）凯旋门级精细 1:1 真实世界尺度版：
 * - 精准修正所有 box 底部锚定坐标，确保 65 m 哥特双塔、四角八角角塔与陡峭蓝灰石板尖顶层次严丝合缝
 * - 程序化维多利亚波特兰石砌缝与四层哥特尖拱花窗纹理（keepUv = true）+ 真实门洞拱券（archSlab）
 * - 44 m 高空双层钢桁架玻璃步道（含 InstancedMesh Warren 斜腹杆、蓝白雕花托架与透明玻璃壁）
 * - 标志性皇室蓝与纯白双股悬索巨链、垂直吊杆、水中船形尖端花岗岩巨墩与复古维多利亚球形路灯
 */
export function createTowerBridge(_kit: SurfaceKit): THREE.Group {
  const root = new THREE.Group();

  const gothicDayTex = makeGothicStoneTexture(false);
  const gothicNightTex = makeGothicStoneTexture(true);

  const towerFacadeMat = new THREE.MeshStandardMaterial({
    color: gothicDayTex ? 0xffffff : 0xc9bda9,
    map: gothicDayTex,
    emissive: 0x000000,
    emissiveMap: gothicNightTex,
    emissiveIntensity: 0.0,
    roughness: 0.82,
    metalness: 0.04,
  });

  const stoneMain = stone(0xcbbda8, 0.84, 0.04);
  const stoneTrim = stone(0xe4dccd, 0.76, 0.04);
  const stoneShadow = stone(0x8e8474, 0.88, 0.04);
  const pierGranite = stone(0x7c7871, 0.9, 0.05);
  const roofSlate = new THREE.MeshStandardMaterial({
    color: 0x35495c,
    roughness: 0.52,
    metalness: 0.24,
  });
  const towerBlue = new THREE.MeshStandardMaterial({
    color: 0x1e74bd,
    roughness: 0.38,
    metalness: 0.48,
  });
  const bridgeWhite = new THREE.MeshStandardMaterial({
    color: 0xf4f7fb,
    roughness: 0.42,
    metalness: 0.22,
  });
  const goldAccent = new THREE.MeshStandardMaterial({
    color: 0xe0b14e,
    roughness: 0.3,
    metalness: 0.78,
  });
  const roadMat = new THREE.MeshStandardMaterial({
    color: 0x313740,
    roughness: 0.86,
    metalness: 0.1,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x9cd0ee,
    roughness: 0.14,
    metalness: 0.12,
    transparent: true,
    opacity: 0.58,
  });

  const walkwayGlowMat = new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.0,
    roughness: 0.25,
  });
  const chainLedMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0x93c5fd,
    emissiveIntensity: 0.0,
    roughness: 0.2,
  });
  const lampGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfffbeb,
    emissive: 0xffc857,
    emissiveIntensity: 0.0,
    roughness: 0.2,
  });

  // 1:1 真实工程尺度（单位：米；注意 box() 的 y 参数为底面标高！）
  const deckY = 10.5;
  const towerZ = 38.5;
  const abutZ = 122.0;
  const walkwayY = 43.5;
  const deckW = 18.4;
  const chainX = 9.5;

  // 1. 两侧固定悬索边跨与中央双叶开启桥面（含蓝白主梁、装饰圆花饰板与双侧人行道）
  const buildDeckSpan = (zCenter: number, len: number, isBascule: boolean) => {
    box(root, roadMat, deckW - 3.0, 0.8, len, 0, deckY, zCenter);
    // 两侧人行道石板
    for (const sx of [-1, 1]) {
      box(root, stoneTrim, 1.8, 0.95, len, sx * (deckW / 2 - 0.9), deckY, zCenter);
    }
    // 下部皇室蓝钢箱主梁与白色装饰镶边
    box(root, towerBlue, deckW + 0.8, 2.2, len, 0, deckY - 2.2, zCenter);
    for (const sx of [-1, 1]) {
      box(root, bridgeWhite, 0.35, 0.38, len, sx * (deckW / 2 + 0.45), deckY - 0.5, zCenter);
      box(root, bridgeWhite, 0.35, 0.38, len, sx * (deckW / 2 + 0.45), deckY - 2.1, zCenter);
      // 维多利亚蓝白栏杆与金色扶手顶条
      box(root, towerBlue, 0.42, 1.25, len, sx * (deckW / 2 + 0.1), deckY + 0.9, zCenter);
      box(root, bridgeWhite, 0.52, 0.22, len, sx * (deckW / 2 + 0.1), deckY + 2.15, zCenter);
      if (isBascule) {
        box(root, goldAccent, 0.25, 0.16, len, sx * (deckW / 2 + 0.35), deckY - 1.3, zCenter);
      }
    }
    // 车行道白色虚线
    for (let dz = -len / 2 + 3; dz < len / 2 - 2; dz += 7) {
      box(root, bridgeWhite, 0.28, 0.08, 3.2, 0, deckY + 0.82, zCenter + dz);
    }
  };

  buildDeckSpan(-84, 74, false);
  buildDeckSpan(84, 74, false);
  buildDeckSpan(-15.5, 30.2, true);
  buildDeckSpan(15.5, 30.2, true);
  box(root, bridgeWhite, deckW + 0.4, 0.24, 0.5, 0, deckY + 0.85, 0);

  // 2. 两座 65 m 维多利亚哥特主塔（严格按底面标高逐层叠筑）
  const buildMainTower = (tz: number) => {
    const g = new THREE.Group();
    g.position.set(0, 0, tz);

    // 2.1 水中花岗岩船形巨型桥墩（主体至 9.1m，上接挑檐至 10.5m，杜绝顶面共面闪烁）
    box(g, pierGranite, 30, 9.1, 16.5, 0, 0, 0);
    box(g, stoneShadow, 31.4, 1.4, 17.8, 0, 9.1, 0);
    box(g, stoneTrim, 32.4, 0.9, 18.6, 0, 10.5, 0);
    // 东西两端破冰船形尖端分水墩（Cutwaters）
    for (const sx of [-1, 1]) {
      const cw = new THREE.Mesh(new THREE.CylinderGeometry(7.8, 8.6, 9.06, 3), pierGranite);
      cw.rotation.y = sx > 0 ? Math.PI / 6 : -Math.PI / 6;
      cw.position.set(sx * 16.8, 4.53, 0);
      g.add(cw);
      const cwCap = new THREE.Mesh(new THREE.ConeGeometry(8.1, 2.2, 3), stoneTrim);
      cwCap.rotation.y = sx > 0 ? Math.PI / 6 : -Math.PI / 6;
      cwCap.position.set(sx * 16.8, 11.6, 0);
      g.add(cwCap);
    }

    // 2.2 车行拱门底层（y = 11.4 ~ 25.0 m）：两侧厚重门柱 + 真实哥特拱券过梁（archSlab）
    for (const sx of [-1, 1]) {
      box(g, stoneMain, 5.4, 13.6, 13.4, sx * 8.6, 11.4, 0);
      box(g, stoneTrim, 5.9, 0.7, 14.0, sx * 8.6, 11.4, 0);
      box(g, stoneTrim, 5.9, 0.7, 14.0, sx * 8.6, 24.3, 0);
    }
    // 南北门洞真实尖拱立面（archSlab）
    for (const sz of [-1, 1]) {
      const portal = new THREE.Mesh(archSlab(11.8, 13.6, 1.8, 2.8, true), stoneMain);
      portal.position.set(0, 11.4, sz * 5.8);
      g.add(portal);
    }
    // 拱门顶装饰石檐口与皇室纹章金饰带（y = 25.0 ~ 27.6 m）
    box(g, stoneMain, 22.8, 1.8, 13.8, 0, 25.0, 0);
    box(g, stoneTrim, 23.8, 0.9, 14.8, 0, 26.8, 0);
    for (const sz of [-1, 1]) {
      box(g, goldAccent, 3.2, 1.3, 0.35, 0, 25.2, sz * 7.05);
    }

    // 2.3 主塔身中段四层哥特立面（y = 27.7 ~ 50.2 m，高 22.5 m，带程序化石砌与尖拱花窗贴图）
    const bodyGeo = new THREE.BoxGeometry(20.6, 22.5, 12.6);
    const bodyMesh = new THREE.Mesh(bodyGeo, towerFacadeMat);
    bodyMesh.position.set(0, 27.7 + 22.5 / 2, 0);
    bodyMesh.userData.keepUv = true;
    g.add(bodyMesh);

    // 塔身腰线装饰檐口与顶层垛口挑檐（y = 33.4, 39.2, 44.8, 50.2 m）
    for (const ly of [33.4, 39.2, 44.8]) {
      box(g, stoneTrim, 21.4, 0.6, 13.4, 0, ly, 0);
    }
    // 顶部外挑哥特挑檐与雉堞女墙（y = 50.0 ~ 52.4 m）
    box(g, stoneShadow, 21.8, 0.7, 13.8, 0, 49.8, 0);
    box(g, stoneTrim, 22.8, 1.1, 14.6, 0, 50.5, 0);
    for (let mx = -9.6; mx <= 9.6; mx += 2.4) {
      for (const sz of [-1, 1]) {
        box(g, stoneTrim, 1.2, 1.1, 0.8, mx, 51.6, sz * 6.9);
      }
    }

    // 2.4 四角八角形维多利亚角塔（底面 y = 11.4 m 直通 53.0 m，顶部承接尖帽与金顶针）
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const tx = sx * 10.3;
        const tzCorner = sz * 6.3;
        cyl(g, stoneTrim, 2.0, 2.35, 41.6, tx, 11.4, tzCorner, 8);
        // 角塔横向装饰环带
        for (const ry of [26.8, 39.2, 50.5, 52.4]) {
          cyl(g, stoneMain, 2.35, 2.45, 0.75, tx, ry, tzCorner, 8);
        }
        // 陡峭深青灰八角尖顶（y = 53.0 ~ 62.6 m）
        const spire = new THREE.Mesh(new THREE.ConeGeometry(2.35, 9.6, 8), roofSlate);
        spire.position.set(tx, 53.0 + 4.8, tzCorner);
        g.add(spire);
        // 金色圆球与避雷尖针（至 65.4 m）
        cyl(g, goldAccent, 0.1, 0.22, 2.8, tx, 62.4, tzCorner, 6);
      }
    }

    // 2.5 主塔陡峭维多利亚双坡石板大屋顶（y = 51.6 ~ 63.6 m）与屋顶老虎窗 + 金色屋脊皇冠
    const roofGeo = new THREE.ConeGeometry(13.2, 12.2, 4);
    roofGeo.rotateY(Math.PI / 4);
    roofGeo.scale(1.06, 1.0, 0.64);
    const roof = new THREE.Mesh(roofGeo, roofSlate);
    roof.position.set(0, 51.6 + 6.1, 0);
    g.add(roof);

    // 屋顶老虎窗（Dormer Windows）
    for (const sz of [-1, 1]) {
      for (const dx of [-3.6, 3.6]) {
        box(g, stoneTrim, 1.8, 2.4, 2.2, dx, 53.0, sz * 4.4);
        const dCap = new THREE.Mesh(new THREE.ConeGeometry(1.35, 1.8, 4), roofSlate);
        dCap.rotation.y = Math.PI / 4;
        dCap.position.set(dx, 56.3, sz * 4.4);
        g.add(dCap);
      }
    }
    // 金色屋脊雕花冠饰
    box(g, goldAccent, 8.2, 0.55, 0.55, 0, 63.5, 0);
    for (const sx of [-1, 1]) {
      cyl(g, goldAccent, 0.1, 0.2, 3.2, sx * 3.6, 63.8, 0, 6);
    }

    root.add(g);
  };

  buildMainTower(-towerZ);
  buildMainTower(towerZ);

  // 3. 44 m 高空双层钢桁架玻璃步道（含 Warren 交叉斜腹杆 InstancedMesh）
  const diagMatrices: THREE.Matrix4[] = [];
  const tmpObj = new THREE.Object3D();
  for (const sx of [-1, 1]) {
    const wx = sx * 6.0;
    const spanLen = towerZ * 2 - 12;
    box(root, towerBlue, 3.6, 0.9, spanLen, wx, walkwayY - 0.9, 0);
    box(root, bridgeWhite, 3.7, 0.28, spanLen, wx, walkwayY, 0);
    box(root, towerBlue, 3.8, 0.75, spanLen, wx, walkwayY + 3.4, 0);
    box(root, glassMat, 3.2, 3.2, spanLen, wx, walkwayY + 0.2, 0);

    // 夜间内部发光通廊芯
    const core = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.8, spanLen - 2), walkwayGlowMat);
    core.position.set(wx, walkwayY + 1.8, 0);
    core.userData.skipLines = true;
    root.add(core);

    // 桁架竖杆与斜撑
    const bays = 12;
    const bayLen = spanLen / bays;
    for (let b = 0; b <= bays; b++) {
      const z = -spanLen / 2 + b * bayLen;
      box(root, bridgeWhite, 3.7, 4.1, 0.26, wx, walkwayY - 0.2, z);
      if (b < bays) {
        const zMid = z + bayLen / 2;
        const dir = b % 2 === 0 ? 1 : -1;
        for (const side of [-1, 1]) {
          tmpObj.position.set(wx + side * 1.75, walkwayY + 1.8, zMid);
          tmpObj.rotation.set(dir * Math.atan2(3.4, bayLen), 0, 0);
          tmpObj.scale.set(1, 1, Math.hypot(bayLen, 3.4));
          tmpObj.updateMatrix();
          diagMatrices.push(tmpObj.matrix.clone());
        }
      }
    }
  }
  const diagGeo = new THREE.BoxGeometry(0.18, 0.22, 1);
  const diagInst = new THREE.InstancedMesh(diagGeo, towerBlue, diagMatrices.length);
  diagMatrices.forEach((m, i) => diagInst.setMatrixAt(i, m));
  diagInst.instanceMatrix.needsUpdate = true;
  root.add(diagInst);

  // 4. 两岸维多利亚哥特锚碇矮塔（z = ±122 m，精确底面标高）
  for (const sz of [-1, 1]) {
    const az = sz * abutZ;
    box(root, pierGranite, 26, 10.5, 14, 0, 0, az);
    box(root, stoneTrim, 27.2, 0.8, 15.0, 0, 10.5, az);
    for (const sx of [-1, 1]) {
      box(root, stoneMain, 4.6, 16.5, 10.2, sx * 9.0, 11.3, az);
      box(root, stoneTrim, 5.2, 0.7, 10.8, sx * 9.0, 27.4, az);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(3.7, 6.8, 4), roofSlate);
      cap.rotation.y = Math.PI / 4;
      cap.position.set(sx * 9.0, 28.1 + 3.4, az);
      root.add(cap);
      cyl(root, goldAccent, 0.08, 0.16, 2.2, sx * 9.0, 34.8, az, 6);
    }
    const abutPortal = new THREE.Mesh(archSlab(13.4, 15.2, 2.2, 2.4, true), stoneMain);
    abutPortal.position.set(0, 11.3, az);
    root.add(abutPortal);
    box(root, stoneTrim, 23.2, 0.85, 11.0, 0, 26.6, az);
  }

  // 5. 双股皇室蓝巨型悬索钢链 + 白色垂直吊杆 + 夜间链灯
  const suspItems: Array<{ x: number; y0: number; y1: number; z: number }> = [];
  const ledItems: Array<{ x: number; y: number; z: number }> = [];

  for (const sz of [-1, 1]) {
    const zTower = sz * (towerZ + 6.0);
    const zAbut = sz * (abutZ - 4.0);
    const yTower = 44.2;
    const yAbut = 25.8;
    const sag = 11.8;
    const chainY = (t: number) => yTower * (1 - t) + yAbut * t - sag * 4 * t * (1 - t);

    for (const sx of [-1, 1]) {
      const cx = sx * chainX;
      // 双股上下叠合巨型钢链（还原真实双层眼杆悬链厚度）
      for (const dyOff of [0, 1.35]) {
        const pts: THREE.Vector3[] = [];
        const steps = 22;
        for (let i = 0; i <= steps; i++) {
          const t = i / steps;
          const z = zTower + (zAbut - zTower) * t;
          pts.push(new THREE.Vector3(cx, chainY(t) + dyOff, z));
        }
        const curve = new THREE.CatmullRomCurve3(pts);
        const chainMesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 26, 0.58, 8, false), dyOff === 0 ? towerBlue : bridgeWhite);
        chainMesh.userData.skipLines = true;
        root.add(chainMesh);
      }

      for (let i = 2; i <= 20; i += 2) {
        const t = i / 22;
        const z = zTower + (zAbut - zTower) * t;
        const cy = chainY(t);
        suspItems.push({ x: cx, y0: deckY + 1.1, y1: cy, z });
        ledItems.push({ x: cx, y: cy + 2.0, z });
      }
    }
  }

  const suspInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.24, 0.24, 1, 6), bridgeWhite, suspItems.length);
  suspItems.forEach((s, idx) => {
    const h = Math.max(1, s.y1 - s.y0);
    tmpObj.position.set(s.x, s.y0 + h / 2, s.z);
    tmpObj.rotation.set(0, 0, 0);
    tmpObj.scale.set(1, h, 1);
    tmpObj.updateMatrix();
    suspInst.setMatrixAt(idx, tmpObj.matrix);
  });
  suspInst.instanceMatrix.needsUpdate = true;
  root.add(suspInst);

  const ledInst = new THREE.InstancedMesh(new THREE.SphereGeometry(0.62, 8, 6), chainLedMat, ledItems.length);
  ledItems.forEach((p, idx) => {
    tmpObj.position.set(p.x, p.y, p.z);
    tmpObj.rotation.set(0, 0, 0);
    tmpObj.scale.set(1, 1, 1);
    tmpObj.updateMatrix();
    ledInst.setMatrixAt(idx, tmpObj.matrix);
  });
  ledInst.instanceMatrix.needsUpdate = true;
  ledInst.userData.skipLines = true;
  root.add(ledInst);

  // 维多利亚复古路灯柱与暖光球灯
  for (let z = -112; z <= 112; z += 16) {
    if (Math.abs(Math.abs(z) - towerZ) < 11) continue;
    for (const sx of [-1, 1]) {
      const lx = sx * (deckW / 2 - 0.15);
      cyl(root, towerBlue, 0.14, 0.2, 4.0, lx, deckY + 1.2, z, 6);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.55, 8, 6), lampGlowMat);
      bulb.position.set(lx, deckY + 5.5, z);
      bulb.userData.skipLines = true;
      root.add(bulb);
    }
  }

  // 6. 夜间景观照明（柔和泰晤士河夜景，避免主塔与幕墙过曝）
  const northTowerLight = new THREE.PointLight(0xffd699, 0, 140, 1.65);
  northTowerLight.position.set(24, 40, towerZ);
  const southTowerLight = new THREE.PointLight(0xffd699, 0, 140, 1.65);
  southTowerLight.position.set(24, 40, -towerZ);
  const centerBlueLight = new THREE.PointLight(0x7cb8ff, 0, 130, 1.65);
  centerBlueLight.position.set(0, 32, 0);
  root.add(northTowerLight, southTowerLight, centerBlueLight);

  root.userData.setNightMode = (isNight: boolean) => {
    northTowerLight.intensity = isNight ? 860 : 0.0;
    southTowerLight.intensity = isNight ? 860 : 0.0;
    centerBlueLight.intensity = isNight ? 680 : 0.0;
    towerFacadeMat.emissive.setHex(isNight ? 0xffdfa8 : 0x000000);
    towerFacadeMat.emissiveIntensity = isNight ? 0.34 : 0.0;
    walkwayGlowMat.emissiveIntensity = isNight ? 0.92 : 0.0;
    // 强化悬链白灯串项链质感与维多利亚路灯对比
    chainLedMat.emissiveIntensity = isNight ? 1.95 : 0.0;
    lampGlowMat.emissiveIntensity = isNight ? 1.65 : 0.0;
    stoneMain.emissive.setHex(isNight ? 0x2b1e10 : 0x000000);
    stoneMain.emissiveIntensity = isNight ? 0.10 : 0.0;
    stoneTrim.emissive.setHex(isNight ? 0x362614 : 0x000000);
    stoneTrim.emissiveIntensity = isNight ? 0.12 : 0.0;
    // 增强蓝白开启桥面夜间辨识度
    towerBlue.emissive.setHex(isNight ? 0x1d68a8 : 0x000000);
    towerBlue.emissiveIntensity = isNight ? 0.34 : 0.0;
  };

  return root;
}
