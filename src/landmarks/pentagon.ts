import * as THREE from "three";
import { mapped, type SurfaceKit } from "../surfaces";

function makePentagonWindowTexture(isNight: boolean): THREE.CanvasTexture {
  const floors = 5;
  const cols = 24; // 搭配每 74m 一块平铺 -> 外环 281m 单边约 91 扇窗（窗距 ~3.08m，贴合实景 92~96 扇窗）
  const cellW = 32;
  const cellH = 48;
  const w = cols * cellW; // 768
  const h = floors * cellH; // 240
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;

  g.fillStyle = isNight ? "#111622" : "#c7c0b0";
  g.fillRect(0, 0, w, h);

  // 为深夜值班办公室生成非周期组团亮灯掩码（每层 1~2 组 2~3 连窗，总亮灯率约 17%）
  const litMask: boolean[][] = Array.from({ length: floors }, () => Array(cols).fill(false));
  const warmMask: boolean[][] = Array.from({ length: floors }, () => Array(cols).fill(true));
  if (isNight) {
    let seed = 5173;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let f = 0; f < floors; f++) {
      const clusters = 1 + Math.floor(rand() * 2);
      for (let cl = 0; cl < clusters; cl++) {
        const start = Math.floor(rand() * cols);
        const span = 2 + Math.floor(rand() * 2);
        const isWarm = rand() < 0.72;
        for (let k = 0; k < span; k++) {
          const ci = (start + k) % cols;
          litMask[f][ci] = true;
          warmMask[f][ci] = isWarm;
        }
      }
      // 零星单窗值班灯
      for (let i = 0; i < cols; i++) {
        if (!litMask[f][i] && rand() < 0.05) {
          litMask[f][i] = true;
          warmMask[f][i] = rand() < 0.7;
        }
      }
    }
  }

  for (let f = 0; f < floors; f++) {
    const y0 = f * cellH;
    // 印第安纳石灰岩楼层水平檐线与窗台线脚
    g.fillStyle = isNight ? "#0b0f18" : "#a8a190";
    g.fillRect(0, y0 + cellH - 6, w, 6);
    g.fillStyle = isNight ? "#182030" : "#d6d0c1";
    g.fillRect(0, y0 + 2, w, 3);

    for (let i = 0; i < cols; i++) {
      const x0 = i * cellW;
      const padX = 7;
      const padY = 10;
      const wx = x0 + padX;
      const wy = y0 + padY;
      const ww = cellW - padX * 2;
      const wh = cellH - padY - 12;

      // 深凹石灰岩窗套
      g.fillStyle = isNight ? "#080c13" : "#6c675f";
      g.fillRect(wx - 2, wy - 2, ww + 4, wh + 4);

      if (isNight) {
        if (litMask[f][i]) {
          g.fillStyle = warmMask[f][i] ? "#ffd580" : "#c8e0ff";
        } else {
          g.fillStyle = "#080c14";
        }
      } else {
        const shade = 112 + ((i * 13 + f * 19) % 26);
        g.fillStyle = `rgb(${shade - 20},${shade - 6},${shade + 12})`;
      }
      g.fillRect(wx, wy, ww, wh);

      // 经典五角大楼十字窗棂（提升中近景古典办公立面质感）
      g.fillStyle = isNight ? "rgba(10, 14, 22, 0.45)" : "rgba(218, 214, 204, 0.42)";
      g.fillRect(wx + ww * 0.5 - 1, wy, 2, wh);
      g.fillRect(wx, wy + wh * 0.48, ww, 1.5);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

export function createPentagon(kit: SurfaceKit): THREE.Group {
  const group = new THREE.Group();
  group.name = "Pentagon";

  const SIN36 = Math.sin(Math.PI / 5);
  const OUTER_SIDE = 281;
  const COURT_SIDE = 110;
  const OUTER_R = OUTER_SIDE / (2 * SIN36); // ~238.9m
  const COURT_R = COURT_SIDE / (2 * SIN36); // ~93.5m
  const BUILDING_H = 23.5;
  const BASE_H = 1.5;
  const RING_COUNT = 5;
  const LIGHT_COURT = 6.5;
  const usable = OUTER_R - COURT_R - LIGHT_COURT * (RING_COUNT - 1);
  const RING_W = usable / RING_COUNT;

  const dayWinTex = makePentagonWindowTexture(false);
  const nightWinTex = makePentagonWindowTexture(true);

  const wallMatDay = new THREE.MeshStandardMaterial({
    map: dayWinTex,
    roughness: 0.75,
    metalness: 0.05,
    side: THREE.DoubleSide,
  });
  const wallMatNight = new THREE.MeshStandardMaterial({
    map: nightWinTex,
    emissive: new THREE.Color(0xffd285),
    emissiveMap: nightWinTex,
    emissiveIntensity: 0.85,
    roughness: 0.65,
    metalness: 0.08,
    side: THREE.DoubleSide,
  });

  const roofMat = new THREE.MeshStandardMaterial({
    color: 0x6e756c,
    roughness: 0.92,
    metalness: 0.04,
  });
  const concreteMat = new THREE.MeshStandardMaterial({
    color: 0xbfb9ac,
    roughness: 0.88,
  });
  const lawnMat = mapped(kit.grass, { color: 0x3d6635, roughness: 0.95, metersPerTile: 12 });

  const ROT0 = -Math.PI / 2;
  function pXZ(radius: number, rotation = ROT0) {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i < 5; i++) {
      const a = rotation + (i * 2 * Math.PI) / 5;
      pts.push(new THREE.Vector3(Math.cos(a) * radius, 0, Math.sin(a) * radius));
    }
    return pts;
  }

  // Pentagon base slab
  function addTrapezoidSlab(
    o0: THREE.Vector3,
    o1: THREE.Vector3,
    i1: THREE.Vector3,
    i0: THREE.Vector3,
    yBottom: number,
    thickness: number,
    material: THREE.Material,
  ) {
    const y0 = yBottom;
    const y1 = yBottom + thickness;
    const verts = new Float32Array([
      o0.x, y0, o0.z, o1.x, y0, o1.z, i1.x, y0, i1.z, i0.x, y0, i0.z,
      o0.x, y1, o0.z, o1.x, y1, o1.z, i1.x, y1, i1.z, i0.x, y1, i0.z,
    ]);
    const idx = [
      0, 2, 1, 0, 3, 2, // bottom
      4, 6, 5, 4, 7, 6, // top
      0, 1, 5, 0, 5, 4, // outer
      3, 7, 6, 3, 6, 2, // inner
      0, 4, 7, 0, 7, 3, // side
      1, 2, 6, 1, 6, 5, // side
    ];
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(verts, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  }

  function addPentagonRingSlabs(
    outerR: number,
    innerR: number,
    yBottom: number,
    thickness: number,
    material: THREE.Material,
  ) {
    const outerPts = pXZ(outerR);
    const innerPts = pXZ(innerR);
    for (let s = 0; s < 5; s++) {
      const n = (s + 1) % 5;
      addTrapezoidSlab(outerPts[s], outerPts[n], innerPts[n], innerPts[s], yBottom, thickness, material);
    }
  }

  // Base platform
  addPentagonRingSlabs(OUTER_R + 6, COURT_R - 6, 0.2, BASE_H, concreteMat);

  // Courtyard lawn
  const courtLawn = new THREE.Mesh(new THREE.CircleGeometry(COURT_R - 8, 5), lawnMat);
  courtLawn.rotation.x = -Math.PI / 2;
  courtLawn.rotation.z = Math.PI / 10;
  courtLawn.position.y = BASE_H + 0.3;
  group.add(courtLawn);

  // Central pavilion in courtyard
  const centerPavilion = new THREE.Mesh(new THREE.CylinderGeometry(8, 9, 6, 5), concreteMat);
  centerPavilion.position.set(0, BASE_H + 3, 0);
  centerPavilion.rotation.y = Math.PI;
  group.add(centerPavilion);

  function addFacadeWall(
    a: THREE.Vector3,
    b: THREE.Vector3,
    y0: number,
    height: number,
    outward: number,
    uRepeat: number,
  ) {
    const mid = new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5);
    const edge = new THREE.Vector3().subVectors(b, a);
    const len = edge.length();
    const dir = edge.clone().normalize();
    let normal = new THREE.Vector3(-dir.z, 0, dir.x);
    const radial = new THREE.Vector3(mid.x, 0, mid.z).normalize();
    if (normal.dot(radial) < 0) normal.negate();
    if (outward < 0) normal.negate();

    mid.addScaledVector(normal, 0.12);

    const geo = new THREE.PlaneGeometry(len, height, 1, 1);
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
      uv.setX(i, uv.getX(i) * uRepeat);
    }
    uv.needsUpdate = true;

    const mesh = new THREE.Mesh(geo, wallMatDay);
    mesh.userData.isWall = true;
    mesh.userData.keepUv = true;
    mesh.userData.wallMatDay = wallMatDay;
    mesh.userData.wallMatNight = wallMatNight;
    mesh.position.set(mid.x, y0 + height / 2, mid.z);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  }

  // 5 Rings
  for (let r = 0; r < RING_COUNT; r++) {
    const outer = OUTER_R - r * (RING_W + LIGHT_COURT);
    const inner = outer - RING_W;

    // Roof & Floor slabs
    addPentagonRingSlabs(outer - 0.1, inner + 0.1, BASE_H + BUILDING_H, 0.6, roofMat);
    addPentagonRingSlabs(outer, inner, BASE_H, 0.4, concreteMat);

    const outPts = pXZ(outer);
    const inPts = pXZ(inner);
    const uOut = (outer * 2 * Math.sin(Math.PI / 5)) / 74;
    const uIn = (inner * 2 * Math.sin(Math.PI / 5)) / 74;

    for (let s = 0; s < 5; s++) {
      const n = (s + 1) % 5;
      // Outer facade
      addFacadeWall(outPts[s], outPts[n], BASE_H, BUILDING_H, 1, uOut);
      // Inner facade
      addFacadeWall(inPts[n], inPts[s], BASE_H, BUILDING_H, -1, uIn);
    }
  }

  // 10 Radial Corridors linking rings
  const corridorMat = concreteMat;
  for (let s = 0; s < 5; s++) {
    // 5 corner corridors
    const a = ROT0 + (s * 2 * Math.PI) / 5;
    const dir = new THREE.Vector3(Math.cos(a), 0, Math.sin(a));
    const span = OUTER_R - COURT_R;
    const midDist = (OUTER_R + COURT_R) / 2;
    const pos = dir.clone().multiplyScalar(midDist);

    const corr = new THREE.Mesh(new THREE.BoxGeometry(7, BUILDING_H * 0.9, span), corridorMat);
    corr.position.set(pos.x, BASE_H + (BUILDING_H * 0.9) / 2, pos.z);
    corr.lookAt(0, corr.position.y, 0);
    group.add(corr);

    // 5 edge midpoint corridors
    const midA = a + Math.PI / 5;
    const midDir = new THREE.Vector3(Math.cos(midA), 0, Math.sin(midA));
    const mDist = midDist * Math.cos(Math.PI / 5);
    const mPos = midDir.clone().multiplyScalar(mDist);
    const mSpan = (OUTER_R - COURT_R) * Math.cos(Math.PI / 5);
    const corrMid = new THREE.Mesh(new THREE.BoxGeometry(6, BUILDING_H * 0.9, mSpan), corridorMat);
    corrMid.position.set(mPos.x, BASE_H + (BUILDING_H * 0.9) / 2, mPos.z);
    corrMid.lookAt(0, corrMid.position.y, 0);
    group.add(corrMid);
  }

  // 中央庭院低位安全步道暖灯（沿五边形草坪环道与中心亭分布）
  const courtLampMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    emissive: new THREE.Color(0xffc970),
    emissiveIntensity: 0.0,
    roughness: 0.3,
  });
  for (let i = 0; i < 15; i++) {
    const a = ROT0 + (i / 15) * Math.PI * 2;
    const lx = Math.cos(a) * (COURT_R * 0.52);
    const lz = Math.sin(a) * (COURT_R * 0.52);
    const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 2.2, 8), courtLampMat);
    lamp.position.set(lx, BASE_H + 1.1, lz);
    lamp.userData.skipLines = true;
    group.add(lamp);
  }
  const courtWarmLight = new THREE.PointLight(0xffcb78, 0, 120, 1.7);
  courtWarmLight.position.set(0, BASE_H + 12, 0);
  group.add(courtWarmLight);

  group.userData.hasInspection = true;
  group.userData.setNightMode = (night: boolean) => {
    group.traverse((c) => {
      if ((c as THREE.Mesh).userData?.isWall) {
        (c as THREE.Mesh).material = night ? wallMatNight : wallMatDay;
      }
    });
    roofMat.color.setHex(night ? 0x242a34 : 0x6e756c);
    concreteMat.color.setHex(night ? 0x3b414c : 0xbfb9ac);
    lawnMat.color.setHex(night ? 0x16291a : 0x3d6635);
    courtLampMat.emissiveIntensity = night ? 1.85 : 0.0;
    courtWarmLight.intensity = night ? 190 : 0.0;
  };

  return group;
}

