import * as THREE from "three";
import { mapped, type SurfaceKit } from "../surfaces";
import { box, cyl, stone } from "./_shared";

/**
 * 雅典帕特农神庙 (Parthenon · Acropolis of Athens) — 实景破损现状高精度重构：
 * - 去除厚重多余的岩石底座，三阶彭特利库斯大理石台基（Crepidoma）直接贴地（y = 0 ~ 1.65m）
 * - 还原 1687 年爆炸与两千年风化后的真实遗址现状：
 *   · 无屋顶（露天开放式遗址）
 *   · 东西两立面 8 柱立挺，西山花局部残存、东山花仅留两角残片
 *   · 北侧柱廊大体修复完好（仅中东段局部缺损），南侧柱廊中段多柱折断或仅存柱基，倒塌的凹槽大理石柱鼓散落台面
 *   · 内殿（Cella / Naos）呈露天高低错落残垣，保留雅典娜神像空基座
 * - 夜间采用雅典卫城标志性柔和暖金建筑仰射灯光
 */
export function createParthenon(kit: SurfaceKit): THREE.Group {
  const root = new THREE.Group();
  root.name = "Parthenon";

  // 彭特利库斯蜜糖金风化大理石材质体系
  const marbleMain = mapped(kit.marble, { color: 0xe6d6bc, roughness: 0.72, bumpScale: 0.2, metersPerTile: 3.5 });
  const marbleWarm = mapped(kit.colosseum, { color: 0xd9c29f, roughness: 0.78, bumpScale: 0.26, metersPerTile: 3.5 });
  const marbleWeathered = mapped(kit.colosseum, { color: 0xc2ab89, roughness: 0.86, bumpScale: 0.34, metersPerTile: 3.0 });
  const marbleDark = stone(0x8c7a61, 0.9, 0.04);
  const triglyphMat = stone(0xb8a383, 0.82, 0.04);

  // =========================================================================
  // 1. 三阶大理石柱基台座（Crepidoma，直接贴地 y = 0 ~ 1.65m，真实尺寸 69.5m × 31.0m）
  // =========================================================================
  const len = 69.5;
  const wid = 31.0;
  box(root, marbleWeathered, len + 3.0, 0.55, wid + 3.0, 0, 0.0, 0);
  box(root, marbleWarm, len + 1.5, 0.55, wid + 1.5, 0, 0.55, 0);
  box(root, marbleMain, len, 0.55, wid, 0, 1.1, 0);
  const stylobateY = 1.65;

  // =========================================================================
  // 2. 8 × 17 外围多立克柱廊（按真实破损现状区分完整柱、折断残柱与柱基）
  // =========================================================================
  const colH = 10.4;
  const xSpan = 65.4;
  const zSpan = 27.6;
  const colsX = 17;
  const colsZ = 8;
  const colX = (i: number) => -xSpan / 2 + (i / (colsX - 1)) * xSpan;
  const colZ = (j: number) => -zSpan / 2 + (j / (colsZ - 1)) * zSpan;

  const addDoricColumn = (x: number, z: number, intactRatio: number, isCorner = false) => {
    const rBot = isCorner ? 0.98 : 0.94;
    const rTopFull = isCorner ? 0.76 : 0.73;

    if (intactRatio <= 0.05) {
      // 仅留轻微风化的圆形柱础痕迹
      cyl(root, marbleWeathered, rBot * 0.98, rBot * 1.02, 0.25, x, stylobateY, z, 14);
      return;
    }

    const actualH = colH * intactRatio;
    const rTop = rBot + (rTopFull - rBot) * intactRatio;
    const mat = intactRatio < 0.95 ? marbleWeathered : marbleMain;

    // 20 槽多立克收分柱身（16 棱拟合凹槽光影）
    cyl(root, mat, rTop, rBot, actualH, x, stylobateY, z, 16);

    if (intactRatio >= 0.99) {
      // 完整柱顶：颈环 + 倒圆台柱头（Echinus）+ 方形冠板（Abacus）
      cyl(root, marbleWarm, rTop * 1.32, rTop * 0.98, 0.42, x, stylobateY + actualH - 0.1, z, 16);
      box(root, marbleMain, rBot * 2.15, 0.38, rBot * 2.15, x, stylobateY + actualH + 0.3, z);
    } else {
      // 折断残柱顶部：不规则斜切风化断口鼓石
      const fracDrum = new THREE.Mesh(
        new THREE.CylinderGeometry(rTop * 0.88, rTop * 1.02, 0.55, 12),
        marbleWeathered,
      );
      fracDrum.position.set(x, stylobateY + actualH + 0.18, z);
      fracDrum.rotation.set(0.14, (x + z) * 0.5, -0.1);
      root.add(fracDrum);
    }
  };

  // 南侧（j = 7）真实破损映射：1687年火药库爆炸造成中段大缺口与多根折断残柱
  const southRatios: Record<number, number> = {
    6: 0.62,
    7: 0.18,
    8: 0.04,
    9: 0.14,
    10: 0.46,
    11: 0.72,
  };
  // 北侧（j = 0）大体修复完好，仅中东段 2 根保留残损过渡
  const northRatios: Record<number, number> = {
    10: 0.58,
    11: 0.38,
  };

  for (let i = 0; i < colsX; i++) {
    for (let j = 0; j < colsZ; j++) {
      if (i > 0 && i < colsX - 1 && j > 0 && j < colsZ - 1) continue;
      const isCorner = (i === 0 || i === colsX - 1) && (j === 0 || j === colsZ - 1);
      let ratio = 1.0;
      if (j === colsZ - 1 && i in southRatios) ratio = southRatios[i];
      if (j === 0 && i in northRatios) ratio = northRatios[i];
      addDoricColumn(colX(i), colZ(j), ratio, isCorner);
    }
  }

  // =========================================================================
  // 3. 残断檐部（过梁 Architrave + 三槽排档檐壁 Frieze + 挑檐 Cornice）
  // =========================================================================
  const entabY = stylobateY + colH + 0.68; // 12.73m

  const addEntablatureSegmentX = (xStart: number, xEnd: number, z: number, withCornice = true) => {
    const segLen = xEnd - xStart;
    const cx = (xStart + xEnd) / 2;
    // 过梁 Architrave
    box(root, marbleMain, segLen, 1.35, 1.85, cx, entabY, z);
    // 三槽排档檐壁 Frieze
    box(root, marbleWarm, segLen - 0.15, 1.32, 1.72, cx, entabY + 1.35, z);
    // 三槽雕饰块（Triglyphs）
    const step = 2.05;
    for (let tx = xStart + 0.9; tx < xEnd - 0.8; tx += step) {
      box(root, triglyphMat, 0.55, 1.24, 1.84, tx, entabY + 1.38, z);
    }
    if (withCornice) {
      box(root, marbleMain, segLen + 0.4, 0.58, 2.35, cx, entabY + 2.67, z);
    }
  };

  const addEntablatureSegmentZ = (zStart: number, zEnd: number, x: number, withCornice = true) => {
    const segLen = zEnd - zStart;
    const cz = (zStart + zEnd) / 2;
    box(root, marbleMain, 1.85, 1.35, segLen, x, entabY, cz);
    box(root, marbleWarm, 1.72, 1.32, segLen - 0.15, x, entabY + 1.35, cz);
    const step = 1.98;
    for (let tz = zStart + 0.9; tz < zEnd - 0.8; tz += step) {
      box(root, triglyphMat, 1.84, 1.24, 0.55, x, entabY + 1.38, tz);
    }
    if (withCornice) {
      box(root, marbleMain, 2.35, 0.58, segLen + 0.4, x, entabY + 2.67, cz);
    }
  };

  // 西立面（x = -32.7）与东立面（x = +32.7）檐部完整保留
  addEntablatureSegmentZ(-zSpan / 2 - 0.95, zSpan / 2 + 0.95, colX(0), true);
  addEntablatureSegmentZ(-zSpan / 2 - 0.95, zSpan / 2 + 0.95, colX(colsX - 1), true);

  // 北侧檐部：在 i = 10..11 缺口处断开
  addEntablatureSegmentX(colX(0) - 0.95, colX(9) + 0.85, colZ(0), true);
  addEntablatureSegmentX(colX(12) - 0.85, colX(colsX - 1) + 0.95, colZ(0), true);

  // 南侧檐部：在 i = 6..11 爆炸大缺口处完全断开
  addEntablatureSegmentX(colX(0) - 0.95, colX(5) + 0.8, colZ(colsZ - 1), true);
  addEntablatureSegmentX(colX(12) - 0.8, colX(colsX - 1) + 0.95, colZ(colsZ - 1), false);

  // =========================================================================
  // 4. 破损东西山花（Ruined West & East Pediments — 绝无完整屋顶！）
  // =========================================================================
  const pedBaseY = entabY + 3.25; // 15.98m
  const pedHalfW = zSpan / 2 + 1.1; // 14.9m
  const pedH = 3.65;

  // A. 西山花（x = colX(0)）：左半边与中段大体保存，顶部尖端与最右檐角破损残缺
  const westPedShape = new THREE.Shape();
  westPedShape.moveTo(-pedHalfW, 0);
  westPedShape.lineTo(-1.8, pedH * 0.88);
  westPedShape.lineTo(0.8, pedH * 0.72);
  westPedShape.lineTo(3.4, pedH * 0.55);
  westPedShape.lineTo(7.2, pedH * 0.36);
  westPedShape.lineTo(11.6, pedH * 0.16);
  westPedShape.lineTo(pedHalfW - 1.2, 0);
  westPedShape.closePath();

  const westPedGeo = new THREE.ExtrudeGeometry(westPedShape, { depth: 1.55, bevelEnabled: false });
  westPedGeo.rotateY(Math.PI / 2);
  const westPedMesh = new THREE.Mesh(westPedGeo, marbleWarm);
  westPedMesh.position.set(colX(0) - 0.78, pedBaseY, 0);
  root.add(westPedMesh);

  // 西山花左侧残存斜挑檐（Raking Cornice）
  const leftRakeLen = Math.hypot(pedHalfW - 1.6, pedH * 0.88);
  const leftRakeAng = Math.atan2(pedH * 0.88, pedHalfW - 1.6);
  const westRake = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.45, leftRakeLen), marbleMain);
  westRake.position.set(colX(0), pedBaseY + (pedH * 0.88) / 2 + 0.22, -(pedHalfW + 1.6) / 2);
  westRake.rotation.x = -leftRakeAng;
  root.add(westRake);

  // B. 东山花（x = colX(16)）：中央山墙早已坍塌，仅保留南北两端标志性残角三角石块
  for (const side of [-1, 1] as const) {
    const cornerShape = new THREE.Shape();
    cornerShape.moveTo(side * pedHalfW, 0);
    cornerShape.lineTo(side * (pedHalfW - 5.4), pedH * 0.34);
    cornerShape.lineTo(side * (pedHalfW - 6.8), pedH * 0.12);
    cornerShape.lineTo(side * (pedHalfW - 7.4), 0);
    cornerShape.closePath();

    const cGeo = new THREE.ExtrudeGeometry(cornerShape, { depth: 1.55, bevelEnabled: false });
    cGeo.rotateY(Math.PI / 2);
    const cMesh = new THREE.Mesh(cGeo, marbleWeathered);
    cMesh.position.set(colX(colsX - 1) - 0.78, pedBaseY, 0);
    root.add(cMesh);
  }

  // =========================================================================
  // 5. 露天破损内殿残垣（Ruined Open-Air Cella / Naos）与空雅典娜基座
  // =========================================================================
  // 西侧前廊（Opisthodomos）内列柱：6 柱中 4 柱较完整、2 柱折断
  const innerZSpan = 19.6;
  for (let k = 0; k < 6; k++) {
    const iz = -innerZSpan / 2 + (k / 5) * innerZSpan;
    const ratioW = k === 2 ? 0.65 : k === 4 ? 0.5 : 0.94;
    const hW = 9.2 * ratioW;
    cyl(root, marbleWarm, 0.64, 0.8, hW, -24.2, stylobateY, iz, 14);
    if (ratioW > 0.9) {
      box(root, marbleMain, 1.75, 0.34, 1.75, -24.2, stylobateY + hW, iz);
    }
  }

  // 西内殿隔墙残垣（保留较高门框残段，形成阶梯状风化轮廓）
  box(root, marbleWarm, 1.4, 7.6, 6.2, -19.5, stylobateY, -6.9);
  box(root, marbleWarm, 1.4, 7.2, 6.2, -19.5, stylobateY, 6.9);
  box(root, marbleWeathered, 1.35, 3.4, 2.2, -19.5, stylobateY, -2.9);
  box(root, marbleWeathered, 1.35, 2.8, 2.2, -19.5, stylobateY, 2.9);

  // 北内殿墙残垣（阶梯状破损，高 3.0m ~ 6.4m）
  box(root, marbleWarm, 12.0, 6.2, 1.35, -13.0, stylobateY, -9.8);
  box(root, marbleWeathered, 11.5, 4.4, 1.35, -1.2, stylobateY, -9.8);
  box(root, marbleWeathered, 9.5, 2.6, 1.35, 9.5, stylobateY, -9.8);
  box(root, marbleWarm, 7.2, 4.8, 1.35, 18.2, stylobateY, -9.8);

  // 南内殿墙残垣（受爆炸影响严重，仅余低矮石墙残段 1.8m ~ 4.2m）
  box(root, marbleWarm, 10.5, 4.5, 1.35, -13.8, stylobateY, 9.8);
  box(root, marbleWeathered, 7.5, 1.9, 1.35, -4.6, stylobateY, 9.8);
  box(root, marbleWeathered, 8.0, 2.2, 1.35, 16.5, stylobateY, 9.8);

  // 东侧内殿门墙残墩
  box(root, marbleWeathered, 1.4, 4.6, 5.4, 21.8, stylobateY, -7.2);
  box(root, marbleWeathered, 1.4, 3.8, 5.4, 21.8, stylobateY, 7.2);

  // 雅典娜·帕特农神像空石基座（原 12m 黄金象牙神像已佚，留存石砌台基遗迹）
  box(root, marbleDark, 7.4, 0.7, 4.8, 2.5, stylobateY, 0);
  box(root, marbleWeathered, 6.2, 0.55, 3.8, 2.5, stylobateY + 0.7, 0);

  // =========================================================================
  // 6. 散落台面的倒塌大理石柱鼓与碎石残块（真实考古遗址感）
  // =========================================================================
  const fallenDrums: Array<[number, number, number, number, number]> = [
    // [x, z, radius, height, rotY]
    [-2.5, 11.4, 0.86, 1.15, 0.45],
    [0.8, 12.1, 0.82, 1.25, 1.12],
    [4.4, 11.2, 0.88, 1.05, -0.32],
    [7.5, 12.6, 0.78, 1.1, 0.82],
    [2.2, 7.6, 0.76, 0.95, 2.1],
    [8.2, -11.4, 0.84, 1.15, -0.65],
    [11.0, -11.8, 0.78, 1.0, 0.38],
  ];
  for (const [fx, fz, fr, fh, rotY] of fallenDrums) {
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(fr, fr * 1.04, fh, 14), marbleWeathered);
    drum.position.set(fx, stylobateY + fr * 0.92, fz);
    drum.rotation.set(Math.PI / 2 - 0.08, rotY, 0.12);
    root.add(drum);
  }
  // 散落矩形大理石残块
  const rubbleBlocks: Array<[number, number, number, number, number, number]> = [
    [-0.8, 8.8, 2.1, 0.75, 1.1, 0.25],
    [5.8, 8.2, 1.8, 0.65, 1.05, -0.4],
    [12.2, 6.4, 2.3, 0.8, 1.15, 0.18],
    [10.2, -8.2, 1.9, 0.7, 0.95, -0.22],
  ];
  for (const [rx, rz, rw, rh, rd, ry] of rubbleBlocks) {
    const blk = new THREE.Mesh(new THREE.BoxGeometry(rw, rh, rd), marbleWeathered);
    blk.position.set(rx, stylobateY + rh / 2, rz);
    blk.rotation.y = ry;
    root.add(blk);
  }

  // =========================================================================
  // 7. 夜间雅典卫城底部多向暖金擦墙仰射光（雕刻多立克柱廊凹槽与三角山花剪影）
  // =========================================================================
  const templeTarget = new THREE.Object3D();
  templeTarget.position.set(0, stylobateY + 8.5, 0);
  root.add(templeTarget);

  const grazeSpots: THREE.SpotLight[] = [];
  const spotCoords: Array<[number, number, number]> = [
    [-40, 2.2, 22],
    [40, 2.2, 22],
    [-40, 2.2, -22],
    [40, 2.2, -22],
  ];
  for (const [lx, ly, lz] of spotCoords) {
    const sp = new THREE.SpotLight(0xffcc7a, 0, 115, 0.65, 0.55, 1.5);
    sp.position.set(lx, ly, lz);
    sp.target = templeTarget;
    root.add(sp);
    grazeSpots.push(sp);
  }

  root.userData.setNightMode = (isNight: boolean) => {
    for (const sp of grazeSpots) {
      sp.intensity = isNight ? 1150 : 0;
    }
    // 取消大理石均匀自发光，依靠底部擦墙仰射光塑造经典卫城明暗对比
    marbleMain.emissive.setHex(isNight ? 0x241a0d : 0x000000);
    marbleMain.emissiveIntensity = isNight ? 0.03 : 0.0;
    marbleWarm.emissive.setHex(0x000000);
    marbleWarm.emissiveIntensity = 0.0;
    marbleWeathered.emissive.setHex(0x000000);
    marbleWeathered.emissiveIntensity = 0.0;
  };

  return root;
}
