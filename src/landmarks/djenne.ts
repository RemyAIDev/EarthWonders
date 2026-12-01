import * as THREE from "three";
import { type SurfaceKit } from "../surfaces";

function makeBancoMudTexture(): THREE.CanvasTexture {
  const w = 512;
  const h = 512;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;

  // 萨赫勒生土泥灰（Banco）温暖赭黄基底
  const grad = g.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, "#c89d6c");
  grad.addColorStop(0.5, "#ba8c5a");
  grad.addColorStop(1, "#a67949");
  g.fillStyle = grad;
  g.fillRect(0, 0, w, h);

  // 手工抹泥肌理与细沙颗粒
  for (let i = 0; i < 6500; i++) {
    const rx = Math.random() * w;
    const ry = Math.random() * h;
    const alpha = Math.random() * 0.1;
    g.fillStyle =
      Math.random() > 0.45
        ? `rgba(245, 222, 185, ${alpha})`
        : `rgba(82, 52, 24, ${alpha})`;
    g.fillRect(rx, ry, 2.2, 2.2);
  }

  // 轻微雨季冲刷竖向泥痕
  for (let i = 0; i < 42; i++) {
    const x = Math.random() * w;
    const streakW = 3 + Math.random() * 8;
    g.fillStyle = "rgba(92, 60, 28, 0.08)";
    g.fillRect(x, 0, streakW, h);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  return tex;
}

/**
 * 27. 马里杰内大清真寺 (Great Mosque of Djenné)
 * 现存世界最大生土（泥砖）建筑，苏丹-萨赫勒建筑风格巅峰：
 * 75×75m 高架泥砖台基、三座朝向麦加的锥形尖塔（顶饰鸵鸟蛋）、
 * 密布立面的棕榈木脚手架横梁（toron）、锯齿状扶壁尖顶、屋顶陶土通风帽与西侧回廊中庭。
 */
export function createGreatMosqueOfDjenne(_kit: SurfaceKit): THREE.Group {
  const group = new THREE.Group();
  group.name = "GreatMosqueOfDjenne";

  const bancoTex = makeBancoMudTexture();

  // 基础材质
  const desertSandMat = new THREE.MeshStandardMaterial({
    color: 0xd4b287,
    roughness: 0.96,
    metalness: 0.01,
  });
  const bancoMat = new THREE.MeshStandardMaterial({
    map: bancoTex,
    color: 0xc59563,
    roughness: 0.9,
    metalness: 0.02,
  });
  const bancoDarkMat = new THREE.MeshStandardMaterial({
    map: bancoTex,
    color: 0xa67848,
    roughness: 0.92,
    metalness: 0.02,
  });
  const toronWoodMat = new THREE.MeshStandardMaterial({
    color: 0x4a321c,
    roughness: 0.88,
    metalness: 0.04,
  });
  const ostrichEggMat = new THREE.MeshStandardMaterial({
    color: 0xf8f4e8,
    roughness: 0.35,
    metalness: 0.05,
  });
  const archShadowMat = new THREE.MeshStandardMaterial({
    color: 0x2d1e12,
    roughness: 0.95,
    metalness: 0.0,
    emissive: new THREE.Color(0x000000),
    emissiveIntensity: 0,
  });
  const lanternGlowMat = new THREE.MeshStandardMaterial({
    color: 0xd9a86c,
    roughness: 0.4,
    metalness: 0.1,
    emissive: new THREE.Color(0x000000),
    emissiveIntensity: 0,
  });

  // =========================================================================
  // 1. 萨赫勒沙土广场基底与 74m × 74m 高架防洪泥砖台基（高 2.8m）
  // =========================================================================
  const plaza = new THREE.Mesh(new THREE.CylinderGeometry(54, 58, 0.5, 28), desertSandMat);
  plaza.position.set(0, -0.25, 0);
  plaza.userData.skipLines = true;
  group.add(plaza);

  const plinthH = 2.8;
  // 略带收分的高架台基
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(72, plinthH, 72), bancoDarkMat);
  plaza.receiveShadow = true;
  plinth.position.set(0, plinthH / 2, 0);
  group.add(plinth);

  // 台基四周矮护墙（Parapet）
  const parapetH = 0.85;
  const addWall = (x: number, y: number, z: number, w: number, h: number, d: number, mat = bancoMat) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    group.add(m);
    return m;
  };
  addWall(0, plinthH + parapetH / 2, 35.6, 72, parapetH, 0.8);
  addWall(0, plinthH + parapetH / 2, -35.6, 72, parapetH, 0.8);
  addWall(35.6, plinthH + parapetH / 2, 0, 0.8, parapetH, 72);
  addWall(-35.6, plinthH + parapetH / 2, 0, 0.8, parapetH, 72);

  // 仪式登台石阶与圆润泥砖门柱（东西南北主入口，重点突出正立面大台阶）
  const addStaircase = (x: number, z: number, rotY: number, width = 7.4) => {
    const sg = new THREE.Group();
    sg.position.set(x, 0, z);
    sg.rotation.y = rotY;
    const steps = 7;
    for (let i = 0; i < steps; i++) {
      const sh = plinthH / steps;
      const depth = 4.6 - i * 0.58;
      const step = new THREE.Mesh(new THREE.BoxGeometry(width, sh, depth), bancoMat);
      step.position.set(0, sh * (i + 0.5), depth / 2);
      sg.add(step);
    }
    // 两侧圆锥形门柱（Pylons）
    for (const side of [-1, 1]) {
      const pylon = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 1.15, plinthH + 2.4, 10), bancoMat);
      pylon.position.set(side * (width / 2 + 0.9), (plinthH + 2.4) / 2, 1.2);
      sg.add(pylon);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.66, 1.35, 10), bancoMat);
      cap.position.set(side * (width / 2 + 0.9), plinthH + 2.4 + 0.65, 1.2);
      sg.add(cap);
    }
    group.add(sg);
  };

  // 正立面（+Z 朝向市场广场）主台阶及南北侧台阶
  addStaircase(0, 36.0, 0, 8.2);
  addStaircase(-22, 36.0, 0, 5.2);
  addStaircase(22, 36.0, 0, 5.2);
  addStaircase(0, -36.0, Math.PI, 6.4);
  addStaircase(36.0, 6.0, Math.PI / 2, 6.0);
  addStaircase(-36.0, 6.0, -Math.PI / 2, 6.0);

  // =========================================================================
  // 2. 主礼拜大殿（坐落于台基前半部 +Z 侧，面向广场展示三座标志性尖塔）
  // =========================================================================
  const hallW = 54;
  const hallD = 24;
  const hallH = 11.4;
  const hallZ = 14.0; // 正立面在 z = +26.0，与广场之间留 10m 宽阔露台

  const hallBody = new THREE.Mesh(new THREE.BoxGeometry(hallW, hallH, hallD), bancoMat);
  hallBody.position.set(0, plinthH + hallH / 2, hallZ);
  group.add(hallBody);

  // 收集全部棕榈木横梁（Toron）位置，用 InstancedMesh 高效渲染
  const toronMatrices: THREE.Matrix4[] = [];
  const pushToron = (x: number, y: number, z: number, rotY = 0, len = 1.45) => {
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0));
    const qY = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rotY);
    q.premultiply(qY);
    m.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(1, len, 1));
    toronMatrices.push(m);
  };

  // 扶壁立柱 + 顶部锥形泥尖顶（苏丹-萨赫勒锯齿状天际线）
  const addButtress = (x: number, z: number, height: number, faceRotY: number, withToron = true) => {
    const bGroup = new THREE.Group();
    bGroup.position.set(x, plinthH, z);
    bGroup.rotation.y = faceRotY;

    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 1.05, height, 8), bancoMat);
    col.position.y = height / 2;
    bGroup.add(col);

    const pinnacle = new THREE.Mesh(new THREE.ConeGeometry(0.68, 2.2, 8), bancoMat);
    pinnacle.position.y = height + 1.1;
    bGroup.add(pinnacle);

    group.add(bGroup);

    if (withToron) {
      const cos = Math.cos(faceRotY);
      const sin = Math.sin(faceRotY);
      for (let ty = 3.2; ty <= height - 1.2; ty += 1.65) {
        const localZ = 0.85;
        const wx = x + sin * localZ;
        const wz = z + cos * localZ;
        pushToron(wx, plinthH + ty, wz, faceRotY, 1.35);
      }
    }
  };

  // 正立面（z = hallZ + hallD/2 = 26）密集排列扶壁，避开三座主塔所在 X 区间
  const frontZ = hallZ + hallD / 2;
  const backZ = hallZ - hallD / 2;
  for (let bx = -26; bx <= 26; bx += 3.25) {
    const nearCenter = Math.abs(bx) < 4.2;
    const nearSideTower = Math.abs(Math.abs(bx) - 18.5) < 3.4;
    if (!nearCenter && !nearSideTower) {
      addButtress(bx, frontZ + 0.35, hallH + 0.4, 0, true);
    }
    addButtress(bx, backZ - 0.35, hallH + 0.2, Math.PI, false);
  }
  // 左右侧立面扶壁
  for (let bz = backZ + 2.5; bz <= frontZ - 2.5; bz += 3.6) {
    addButtress(hallW / 2 + 0.35, bz, hallH + 0.3, Math.PI / 2, true);
    addButtress(-hallW / 2 - 0.35, bz, hallH + 0.3, -Math.PI / 2, true);
  }

  // =========================================================================
  // 3. 三座标志性朝向塔（Qibla Towers）与鸵鸟蛋尖顶
  // =========================================================================
  const buildQiblaTower = (tx: number, tz: number, baseW: number, baseH: number, spireH: number) => {
    const tg = new THREE.Group();
    tg.position.set(tx, plinthH, tz);

    // 主塔身（收分四棱台）
    const lower = new THREE.Mesh(
      new THREE.CylinderGeometry(baseW * 0.56, baseW * 0.74, baseH, 4),
      bancoMat,
    );
    lower.rotation.y = Math.PI / 4;
    lower.position.y = baseH / 2;
    tg.add(lower);

    // 塔身正面与侧面的竖向凸肋
    for (const rx of [-baseW * 0.34, 0, baseW * 0.34]) {
      const rib = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.68, baseH + 0.8, 8), bancoMat);
      rib.position.set(rx, (baseH + 0.8) / 2, baseW * 0.44);
      tg.add(rib);
      const ribTip = new THREE.Mesh(new THREE.ConeGeometry(0.46, 1.5, 8), bancoMat);
      ribTip.position.set(rx, baseH + 0.8 + 0.75, baseW * 0.44);
      tg.add(ribTip);
    }

    // 上层收分圆锥尖塔
    const upperTier = new THREE.Mesh(
      new THREE.CylinderGeometry(baseW * 0.24, baseW * 0.44, spireH * 0.55, 8),
      bancoMat,
    );
    upperTier.position.y = baseH + spireH * 0.275;
    tg.add(upperTier);

    const spireCone = new THREE.Mesh(new THREE.ConeGeometry(baseW * 0.24, spireH * 0.52, 8), bancoMat);
    spireCone.position.y = baseH + spireH * 0.55 + spireH * 0.26;
    tg.add(spireCone);

    // 塔顶白色鸵鸟蛋圣饰（Ostrich-Egg Finial）
    const eggY = baseH + spireH * 0.84;
    const egg = new THREE.Mesh(new THREE.SphereGeometry(0.55, 12, 12), ostrichEggMat);
    egg.scale.set(0.85, 1.28, 0.85);
    egg.position.y = eggY;
    egg.userData.skipLines = true;
    tg.add(egg);

    // 四角小尖顶
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const cp = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.6, 6), bancoMat);
        cp.position.set(sx * baseW * 0.4, baseH + 0.8, sz * baseW * 0.4);
        tg.add(cp);
      }
    }

    group.add(tg);

    // 塔身正面密集棕榈木横梁（Toron）矩阵
    const rows = Math.floor((baseH - 3.2) / 1.45);
    for (let r = 0; r < rows; r++) {
      const ty = 3.0 + r * 1.45;
      const taper = 1 - (ty / baseH) * 0.22;
      const halfSpan = baseW * 0.36 * taper;
      const zOut = tz + baseW * 0.48 * taper;
      for (let c = -2; c <= 2; c++) {
        pushToron(tx + (c / 2) * halfSpan, plinthH + ty, zOut, 0, 1.55);
      }
      // 侧面也布置 Toron
      for (const side of [-1, 1]) {
        const xOut = tx + side * baseW * 0.48 * taper;
        for (const zOff of [-halfSpan * 0.6, 0, halfSpan * 0.6]) {
          pushToron(xOut, plinthH + ty, tz + zOff, side > 0 ? Math.PI / 2 : -Math.PI / 2, 1.45);
        }
      }
    }
  };

  // 中央米哈拉布主塔（高 19.6m）与左右对称侧塔（高 16.5m）
  buildQiblaTower(0, frontZ + 0.6, 6.4, 13.8, 5.8);
  buildQiblaTower(-18.5, frontZ + 0.5, 5.2, 11.8, 4.7);
  buildQiblaTower(18.5, frontZ + 0.5, 5.2, 11.8, 4.7);

  // =========================================================================
  // 4. 屋顶陶土通风孔帽阵列（Roof Ceramic Ventilation Caps）
  // =========================================================================
  const ventGeo = new THREE.CylinderGeometry(0.28, 0.36, 0.52, 8);
  const ventPositions: Array<[number, number]> = [];
  for (let vx = -22; vx <= 22; vx += 4.4) {
    for (let vz = backZ + 3; vz <= frontZ - 3; vz += 4.2) {
      ventPositions.push([vx, vz]);
    }
  }
  const ventInst = new THREE.InstancedMesh(ventGeo, bancoDarkMat, ventPositions.length);
  const dummy = new THREE.Object3D();
  ventPositions.forEach(([vx, vz], i) => {
    dummy.position.set(vx, plinthH + hallH + 0.26, vz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    ventInst.setMatrixAt(i, dummy.matrix);
  });
  ventInst.instanceMatrix.needsUpdate = true;
  group.add(ventInst);

  // =========================================================================
  // 5. 后侧围合中庭与回廊拱券（Courtyard & Arched Galleries）
  // =========================================================================
  const courtWallH = 6.2;
  const courtBackZ = -28.0;
  const courtHalfW = 27.0;

  // 三面中庭围墙
  addWall(0, plinthH + courtWallH / 2, courtBackZ, courtHalfW * 2, courtWallH, 1.4, bancoMat);
  addWall(-courtHalfW, plinthH + courtWallH / 2, (backZ + courtBackZ) / 2, 1.4, courtWallH, backZ - courtBackZ, bancoMat);
  addWall(courtHalfW, plinthH + courtWallH / 2, (backZ + courtBackZ) / 2, 1.4, courtWallH, backZ - courtBackZ, bancoMat);

  // 中庭围墙顶锯齿尖顶扶壁
  for (let cx = -26; cx <= 26; cx += 4.33) {
    addButtress(cx, courtBackZ - 0.5, courtWallH + 0.2, Math.PI, false);
  }
  for (let cz = courtBackZ + 3.5; cz <= backZ - 3.5; cz += 4.2) {
    addButtress(-courtHalfW - 0.5, cz, courtWallH + 0.2, -Math.PI / 2, false);
    addButtress(courtHalfW + 0.5, cz, courtWallH + 0.2, Math.PI / 2, false);
  }

  // 礼拜大殿面向中庭的拱门门洞 + 夜间暖光灯笼
  const archGeo = new THREE.BoxGeometry(2.4, 4.4, 0.6);
  const lanternGeo = new THREE.SphereGeometry(0.32, 8, 8);
  for (let ax = -20; ax <= 20; ax += 5.0) {
    const arch = new THREE.Mesh(archGeo, archShadowMat);
    arch.position.set(ax, plinthH + 2.2, backZ - 0.1);
    arch.userData.skipLines = true;
    group.add(arch);

    const lantern = new THREE.Mesh(lanternGeo, lanternGlowMat);
    lantern.position.set(ax, plinthH + 4.9, backZ - 0.65);
    lantern.userData.skipLines = true;
    group.add(lantern);
  }

  // 正立面主入口拱龛与夜间洗墙灯具
  for (const fx of [-10.5, 0, 10.5]) {
    const fArch = new THREE.Mesh(new THREE.BoxGeometry(2.6, 4.2, 0.55), archShadowMat);
    fArch.position.set(fx, plinthH + 2.1, frontZ + 0.22);
    fArch.userData.skipLines = true;
    group.add(fArch);
  }
  for (const lx of [-18.5, -9.2, 0, 9.2, 18.5]) {
    const uplight = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.22, 0.5), lanternGlowMat);
    uplight.position.set(lx, plinthH + 0.15, frontZ + 2.8);
    uplight.userData.skipLines = true;
    group.add(uplight);
  }

  // 实例化渲染全部棕榈木脚手架横梁（Toron）
  const toronGeo = new THREE.CylinderGeometry(0.095, 0.115, 1.0, 6);
  const toronInst = new THREE.InstancedMesh(toronGeo, toronWoodMat, toronMatrices.length);
  toronMatrices.forEach((mat, i) => toronInst.setMatrixAt(i, mat));
  toronInst.instanceMatrix.needsUpdate = true;
  group.add(toronInst);

  // =========================================================================
  // 6. 昼夜照明切换（萨赫勒沙漠夜色中的琥珀暖光回廊与尖塔洗墙光）
  // =========================================================================
  group.userData.setNightMode = (isNight: boolean) => {
    if (isNight) {
      archShadowMat.color.setHex(0xf59e0b);
      archShadowMat.emissive.setHex(0xd97706);
      archShadowMat.emissiveIntensity = 1.65;

      lanternGlowMat.color.setHex(0xfef3c7);
      lanternGlowMat.emissive.setHex(0xf59e0b);
      lanternGlowMat.emissiveIntensity = 2.6;

      bancoMat.emissive.setHex(0x451a03);
      bancoMat.emissiveIntensity = 0.28;

      ostrichEggMat.emissive.setHex(0xfde68a);
      ostrichEggMat.emissiveIntensity = 0.65;
    } else {
      archShadowMat.color.setHex(0x2d1e12);
      archShadowMat.emissive.setHex(0x000000);
      archShadowMat.emissiveIntensity = 0;

      lanternGlowMat.color.setHex(0xd9a86c);
      lanternGlowMat.emissive.setHex(0x000000);
      lanternGlowMat.emissiveIntensity = 0;

      bancoMat.emissive.setHex(0x000000);
      bancoMat.emissiveIntensity = 0;

      ostrichEggMat.emissive.setHex(0x000000);
      ostrichEggMat.emissiveIntensity = 0;
    }
  };

  return group;
}
