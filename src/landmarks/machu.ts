import * as THREE from "three";
import { mapped, type SurfaceKit } from "../surfaces";
import {
  type Mat,
  box,
  gableRoofGeo,
  trapDoorGeo,
  incaHouse,
  stone,
} from "./_shared";

function terraceBand(
  parent: THREE.Object3D,
  material: Mat,
  wallMat: Mat,
  width: number,
  depth: number,
  y: number,
  z: number,
  bulge = 0,
) {
  const shape = new THREE.Shape();
  const hw = width / 2;
  const hd = depth / 2;
  shape.moveTo(-hw, -hd);
  shape.quadraticCurveTo(0, -hd - bulge, hw, -hd);
  shape.lineTo(hw, hd);
  shape.quadraticCurveTo(0, hd + bulge * 0.45, -hw, hd);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 2.35, bevelEnabled: false, curveSegments: 14 });
  geo.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.set(0, y, z);
  parent.add(mesh);

  // 沿弧形前缘增加分段印加花岗岩护坡挡墙
  const segs = 7;
  for (let s = 0; s < segs; s++) {
    const t0 = s / segs;
    const t1 = (s + 1) / segs;
    const x0 = -hw + t0 * width;
    const x1 = -hw + t1 * width;
    const zCurve = (t: number) => hd + (1 - (2 * t - 1) ** 2) * bulge * 0.45;
    const z0 = zCurve(t0);
    const z1 = zCurve(t1);
    const len = Math.hypot(x1 - x0, z1 - z0);
    const wall = new THREE.Mesh(new THREE.BoxGeometry(len + 0.35, 2.2, 0.85), wallMat);
    wall.position.set((x0 + x1) * 0.5, y + 1.1, z + (z0 + z1) * 0.5);
    wall.rotation.y = -Math.atan2(z1 - z0, x1 - x0);
    parent.add(wall);
  }
}

/**
 * 程序化生成带有机起伏岩脊的安第斯花岗岩山峰（取代原先低面数圆锥）
 */
function makeAndeanPeakGeo(
  radius: number,
  height: number,
  radialSegs = 28,
  heightSegs = 14,
  seed = 1,
): THREE.BufferGeometry {
  const geo = new THREE.ConeGeometry(radius, height, radialSegs, heightSegs, false);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const hFrac = (y + height / 2) / height; // 0 at base, 1 at peak
    const ang = Math.atan2(z, x);
    // 顶部保留陡峭棱峰，中下部叠加多频安第斯山脊褶皱
    const ridge =
      Math.sin(ang * 3 + seed * 1.7 + hFrac * 2.4) * 0.16 +
      Math.cos(ang * 5 - seed * 2.3 + hFrac * 3.1) * 0.09 +
      Math.sin(ang * 7 + hFrac * 5.0) * 0.04;
    const scale = (1 + ridge) * (1 - Math.pow(hFrac, 1.8) * 0.12);
    // 略带椭圆脊背拉长，贴合真实华纳比丘险峻孤峰轮廓
    pos.setX(i, x * scale * 1.12);
    pos.setZ(i, z * scale * 0.88);
    if (hFrac > 0.88) {
      // 山顶微偏峰脊，避免死板数学尖点
      pos.setX(i, pos.getX(i) + (hFrac - 0.88) * 14);
    }
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * 马丘比丘（Machu Picchu）：
 * - 顶点置换重塑的安第斯险峰华纳比丘（Huayna Picchu）与陡峭基岩山脊
 * - 10 层弧形印加花岗岩农业梯田、中央圣广场草坪与石砌阶梯
 * - 太阳神庙（Torreón）弧形巨石墙与梯形观星窗、三窗神庙、拴日石（Intihuatana）与印加茅草石屋群
 * - 云雾森林植被点缀（InstancedMesh）与静谧星夜柔和暖光
 */
export function createMachuPicchu(kit: SurfaceKit) {
  const root = new THREE.Group();

  const grass = mapped(kit.grass, { roughness: 0.96, metersPerTile: 9, bumpScale: 0.22 });
  const grass2 = mapped(kit.grass, { color: 0xbdd896, roughness: 0.95, metersPerTile: 8, bumpScale: 0.2 });
  const rock = mapped(kit.machu, { roughness: 0.9, metersPerTile: 4.0, bumpScale: 0.58 });
  const rockLight = mapped(kit.machu, { color: 0xd2cfc4, roughness: 0.86, metersPerTile: 3.6, bumpScale: 0.45 });
  const roof = mapped(kit.thatch, { roughness: 0.9, metersPerTile: 2.4, bumpScale: 0.5 });
  const dark = mapped(kit.machu, { color: 0x3a3a30, roughness: 0.96, metersPerTile: 3.0 });
  const peakMat = mapped(kit.machu, { color: 0x677c58, roughness: 0.95, metersPerTile: 12, bumpScale: 0.65 });
  const peakCliffMat = mapped(kit.machu, { color: 0x7a7d72, roughness: 0.94, metersPerTile: 10, bumpScale: 0.7 });

  // 1. 有机起伏的主城花岗岩基岩山台
  const baseGeo = new THREE.CylinderGeometry(54, 72, 20, 22, 4);
  const bPos = baseGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < bPos.count; i++) {
    const x = bPos.getX(i);
    const y = bPos.getY(i);
    const z = bPos.getZ(i);
    const ang = Math.atan2(z, x);
    const n = 1 + Math.sin(ang * 4 + y * 0.12) * 0.08 + Math.cos(ang * 3 - y * 0.1) * 0.06;
    bPos.setX(i, x * n * 1.15);
    bPos.setZ(i, z * n * 0.88);
  }
  baseGeo.computeVertexNormals();
  const citadelBase = new THREE.Mesh(baseGeo, rock);
  citadelBase.position.set(0, 9.6, -4);
  citadelBase.userData.skipLines = true;
  root.add(citadelBase);

  // 2. 10 层弧形石砌印加农业梯田（+Z 南侧山坡层层叠落）
  for (let i = 0; i < 10; i++) {
    terraceBand(
      root,
      i % 2 === 0 ? grass : grass2,
      i % 3 === 0 ? rockLight : rock,
      118 - i * 6.4,
      15.5,
      i * 2.05,
      44 - i * 4.4,
      9 - i * 0.8,
    );
  }
  // 主城中央圣广场绿茵草坪与石阶步道
  box(root, grass, 58, 1.0, 34, 0, 19.2, 0);
  box(root, rockLight, 3.2, 0.35, 34, -2, 20.1, 10);

  // 3. 印加石屋群（精确落位在台地高程之上）
  incaHouse(root, rockLight, roof, dark, 14, 10, 6.8, -26, 12, 0.1, 19.4);
  incaHouse(root, rock, roof, dark, 11, 9, 6.2, -10, 18, -0.16, 15.6);
  incaHouse(root, rockLight, roof, dark, 16, 11, 7.4, 14, 12, 0.2, 19.8);
  incaHouse(root, rock, roof, dark, 10, 8, 5.8, 30, 18, -0.26, 15.6);
  incaHouse(root, rockLight, roof, dark, 12, 9, 6.4, 6, -4, 0.08, 20.2);
  incaHouse(root, rock, roof, dark, 9, 7.5, 5.4, -34, 24, 0.38, 13.4);
  incaHouse(root, rockLight, roof, dark, 13, 10, 6.6, -18, -10, -0.12, 20.2);
  incaHouse(root, rock, roof, dark, 8.5, 7.5, 5.2, 26, -8, 0.28, 19.8);
  incaHouse(root, rock, roof, dark, 11, 8.5, 6, -4, 22, 0.05, 13.4);
  incaHouse(root, rockLight, roof, dark, 12, 9, 6.2, 18, 4, -0.1, 20.2);
  incaHouse(root, rock, roof, dark, 10, 8, 5.8, -14, 6, 0.16, 20.2);
  incaHouse(root, rock, roof, dark, 9, 8, 5.4, 4, 8, -0.2, 20.2);
  // 守卫小屋（Guardhouse，经典明信片俯瞰点）
  incaHouse(root, rockLight, roof, dark, 11, 7.5, 5.6, -24, 34, 0.22, 11.4);

  // 4. 太阳神庙（Temple of the Sun / Torreón，标志性半圆形精准砌石弧墙 + 双观星窗）
  const sun = new THREE.Group();
  const curve = new THREE.Mesh(
    new THREE.CylinderGeometry(6.4, 6.9, 7.6, 26, 1, false, 0, Math.PI * 1.25),
    rockLight,
  );
  curve.position.set(0, 3.8, 0);
  sun.add(curve);
  for (const ang of [-0.45, 0.45]) {
    const win = new THREE.Mesh(trapDoorGeo(1.75, 1.15, 2.35, 0.65), dark);
    win.position.set(Math.sin(ang) * 6.5, 3.4, -Math.cos(ang) * 6.5);
    win.rotation.y = -ang;
    sun.add(win);
  }
  box(sun, rock, 8.5, 2.4, 8.5, 0, 0, 1.5);
  sun.position.set(-8, 19.4, -22);
  root.add(sun);

  // 5. 三窗神庙（Temple of the Three Windows）
  const three = new THREE.Group();
  box(three, rockLight, 16.4, 7.4, 1.9, 0, 0, 0);
  for (const x of [-5.2, 0, 5.2]) {
    const w = new THREE.Mesh(trapDoorGeo(2.6, 1.75, 3.6, 0.6), dark);
    w.position.set(x, 1.7, -0.75);
    three.add(w);
  }
  const threeRoof = new THREE.Mesh(gableRoofGeo(17.4, 8.2, 5.2), roof);
  threeRoof.position.set(0, 7.4, 2.5);
  three.add(threeRoof);
  three.position.set(10, 19.4, -20);
  root.add(three);

  // 6. 拴日石天文祭坛（Intihuatana）
  const inti = new THREE.Group();
  box(inti, rock, 14.5, 2.2, 14.5, 0, 0, 0);
  box(inti, rockLight, 10.4, 2.0, 10.4, 0, 2.2, 0);
  box(inti, rock, 6.8, 1.6, 6.8, 0, 4.2, 0);
  // 拴日石雕凿基座与四向日晷石柱
  box(inti, rockLight, 2.6, 1.8, 2.6, 0, 5.8, 0);
  box(inti, rockLight, 0.95, 1.7, 0.95, 0, 7.6, 0);
  inti.position.set(8, 19.4, -6);
  root.add(inti);

  // 7. 顶点置换重塑的华纳比丘（Huayna Picchu）与安第斯云峰群
  const huayna = new THREE.Group();
  const mainPeak = new THREE.Mesh(makeAndeanPeakGeo(44, 136, 30, 16, 3), peakMat);
  mainPeak.position.set(0, 66, 0);
  mainPeak.userData.skipLines = true;
  huayna.add(mainPeak);

  const rockFace = new THREE.Mesh(makeAndeanPeakGeo(28, 92, 22, 12, 7), peakCliffMat);
  rockFace.position.set(-18, 44, 12);
  rockFace.userData.skipLines = true;
  huayna.add(rockFace);

  const eastShoulder = new THREE.Mesh(makeAndeanPeakGeo(26, 76, 20, 10, 11), peakMat);
  eastShoulder.position.set(22, 36, 10);
  eastShoulder.userData.skipLines = true;
  huayna.add(eastShoulder);

  const saddle = new THREE.Mesh(makeAndeanPeakGeo(22, 42, 18, 8, 15), peakCliffMat);
  saddle.position.set(-6, 19, 32);
  saddle.userData.skipLines = true;
  huayna.add(saddle);

  huayna.position.set(10, 0, -86);
  root.add(huayna);

  // 8. 安第斯高山云雾林灌木点缀（InstancedMesh）
  const foliageMat = stone(0x2d5428, 0.94, 0.02);
  const foliageGeo = new THREE.DodecahedronGeometry(2.6, 1);
  const foliageCount = 48;
  const foliageInst = new THREE.InstancedMesh(foliageGeo, foliageMat, foliageCount);
  const fDummy = new THREE.Object3D();
  let seed = 606;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < foliageCount; i++) {
    const a = (i / foliageCount) * Math.PI * 2;
    const r = 48 + rand() * 34;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r - 12;
    const s = 0.7 + rand() * 0.9;
    fDummy.position.set(x, 6 + rand() * 14, z);
    fDummy.scale.set(s * 1.2, s * 0.85, s * 1.2);
    fDummy.updateMatrix();
    foliageInst.setMatrixAt(i, fDummy.matrix);
  }
  foliageInst.instanceMatrix.needsUpdate = true;
  foliageInst.userData.skipLines = true;
  root.add(foliageInst);

  // 9. 静谧星夜模式（安第斯月光 + 圣广场/太阳神庙柔和考古暖灯）
  const plazaWarm = new THREE.PointLight(0xffcb7d, 0, 130, 1.4);
  plazaWarm.position.set(0, 32, -8);
  const moonRim = new THREE.PointLight(0x9ec5ff, 0, 240, 1.25);
  moonRim.position.set(18, 128, -56);
  root.add(plazaWarm, moonRim);

  root.userData.setNightMode = (isNight: boolean) => {
    plazaWarm.intensity = isNight ? 3.2 : 0.0;
    moonRim.intensity = isNight ? 2.4 : 0.0;
    rockLight.emissive.setHex(isNight ? 0x3b2c1a : 0x000000);
    rockLight.emissiveIntensity = isNight ? 0.32 : 0.0;
    rock.emissive.setHex(isNight ? 0x2a2014 : 0x000000);
    rock.emissiveIntensity = isNight ? 0.24 : 0.0;
    peakMat.emissive.setHex(isNight ? 0x162234 : 0x000000);
    peakMat.emissiveIntensity = isNight ? 0.28 : 0.0;
  };

  return root;
}
