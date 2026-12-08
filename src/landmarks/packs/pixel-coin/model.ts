import * as THREE from "three";
import { box, cyl, stone } from "../../_shared";
import type { SurfaceKit } from "../../../surfaces";

/**
 * Procedural 512x512 retro pixel-brick CanvasTexture for the stepped monument pedestal.
 */
function createPixelBrickTexture(): THREE.CanvasTexture {
  const size = 512;
  const cv = document.createElement("canvas");
  cv.width = size;
  cv.height = size;
  const ctx = cv.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#4a2414";
    ctx.fillRect(0, 0, size, size);

    const rows = 8;
    const cols = 4;
    const rowH = size / rows;
    const colW = size / cols;
    const mortar = 6;

    for (let r = 0; r < rows; r++) {
      const offset = (r % 2) * (colW * 0.5);
      for (let c = -1; c <= cols; c++) {
        const x = c * colW + offset + mortar * 0.5;
        const y = r * rowH + mortar * 0.5;
        const w = colW - mortar;
        const h = rowH - mortar;

        // Warm terracotta base with subtle pixel-art shading
        const tone = ((r * 7 + c * 13) & 3) * 5;
        ctx.fillStyle = `rgb(${204 + tone}, ${102 + Math.floor(tone * 0.6)}, ${52 + Math.floor(tone * 0.4)})`;
        ctx.fillRect(x, y, w, h);

        // Top & left crisp pixel highlight
        ctx.fillStyle = "rgba(255, 224, 178, 0.34)";
        ctx.fillRect(x, y, w, 6);
        ctx.fillRect(x, y, 6, h);

        // Bottom & right pixel shadow
        ctx.fillStyle = "rgba(74, 28, 12, 0.42)";
        ctx.fillRect(x, y + h - 7, w, 7);
        ctx.fillRect(x + w - 7, y, 7, h);
      }
    }
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Procedural 3D model for the Akihabara Golden Pixel Coin.
 * - 1:1 meter scale, Y-up, ground plane at y = 0
 * - Exposes both `setNightMode(isNight)` and `updateAnimation(dt, isNight)`
 */
export default function createLandmark(_kit: SurfaceKit): THREE.Group {
  const root = new THREE.Group();

  // Materials
  const slateMat = stone(0x303642, 0.88, 0.08);
  const trimGoldMat = new THREE.MeshStandardMaterial({
    color: 0xf5b82e,
    roughness: 0.28,
    metalness: 0.82,
    emissive: 0x000000,
    emissiveIntensity: 0,
  });
  const brickTex = createPixelBrickTexture();
  const brickMat = new THREE.MeshStandardMaterial({
    map: brickTex,
    roughness: 0.82,
    metalness: 0.05,
  });
  const coinRimMat = new THREE.MeshStandardMaterial({
    color: 0xffcf40,
    roughness: 0.2,
    metalness: 0.9,
    emissive: 0x000000,
    emissiveIntensity: 0,
  });
  const coinFaceMat = new THREE.MeshStandardMaterial({
    color: 0xf4b626,
    roughness: 0.26,
    metalness: 0.86,
    emissive: 0x000000,
    emissiveIntensity: 0,
  });
  const coinEmbossMat = new THREE.MeshStandardMaterial({
    color: 0xffe478,
    roughness: 0.16,
    metalness: 0.92,
    emissive: 0x000000,
    emissiveIntensity: 0,
  });
  const uplightMat = new THREE.MeshStandardMaterial({
    color: 0xfff0b3,
    roughness: 0.25,
    metalness: 0.1,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.22,
  });
  const sparkleMat = new THREE.MeshStandardMaterial({
    color: 0xfff2a6,
    roughness: 0.2,
    metalness: 0.3,
    emissive: 0xffd24c,
    emissiveIntensity: 0.35,
  });

  // 1. Stepped Plaza Plinth & Retro Pixel-Brick Pedestal (y = 0 .. 10.16 m; box/cyl y is bottom-anchored)
  box(root, slateMat, 24.0, 1.2, 24.0, 0, 0, 0);
  box(root, uplightMat, 20.8, 0.22, 20.8, 0, 1.2, 0);
  box(root, slateMat, 19.6, 0.45, 19.6, 0, 1.42, 0);

  const brickBlock = box(root, brickMat, 16.0, 7.2, 16.0, 0, 1.87, 0);
  brickBlock.userData.keepUv = true;

  // Gold corner rivets & top cornice lip
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      box(root, trimGoldMat, 1.25, 1.25, 1.25, sx * 7.62, 2.35, sz * 7.62);
      box(root, trimGoldMat, 1.25, 1.25, 1.25, sx * 7.62, 7.35, sz * 7.62);
    }
  }
  box(root, slateMat, 17.4, 0.65, 17.4, 0, 9.07, 0);
  cyl(root, trimGoldMat, 5.8, 6.2, 0.28, 0, 9.72, 0, 36);
  cyl(root, uplightMat, 4.9, 4.9, 0.16, 0, 10.0, 0, 36);

  // 2. Floating, Spinning & Bouncing Monumental Golden Coin (centered at y = 22.5 m)
  const coinPivot = new THREE.Group();
  const baseCoinY = 22.5;
  coinPivot.position.set(0, baseCoinY, 0);
  root.add(coinPivot);

  // Outer cylindrical coin body (standing upright, facing +/-Z)
  const outerDisc = new THREE.Mesh(new THREE.CylinderGeometry(9.2, 9.2, 2.8, 48), coinRimMat);
  outerDisc.rotation.x = Math.PI / 2;
  coinPivot.add(outerDisc);

  // Slightly recessed inner coin face
  const innerFace = new THREE.Mesh(new THREE.CylinderGeometry(7.6, 7.6, 2.95, 48), coinFaceMat);
  innerFace.rotation.x = Math.PI / 2;
  coinPivot.add(innerFace);

  // Sculpted front & back bezel rings
  for (const sz of [-1, 1]) {
    const bezel = new THREE.Mesh(new THREE.TorusGeometry(8.35, 0.78, 16, 48), coinRimMat);
    bezel.position.z = sz * 1.12;
    coinPivot.add(bezel);
  }

  // Milled coin edge ridges (24 ticks around the rim)
  const ridgeGeo = new THREE.BoxGeometry(0.42, 0.9, 2.96);
  for (let i = 0; i < 24; i++) {
    const angle = (i / 24) * Math.PI * 2;
    const ridge = new THREE.Mesh(ridgeGeo, coinEmbossMat);
    ridge.position.set(Math.cos(angle) * 9.22, Math.sin(angle) * 9.22, 0);
    ridge.rotation.z = angle;
    coinPivot.add(ridge);
  }

  // Classic embossed vertical center bar centered on both front & back faces (box y is bottom-anchored)
  box(coinPivot, coinEmbossMat, 2.5, 9.6, 3.65, 0, -4.8, 0);
  box(coinPivot, trimGoldMat, 3.2, 10.3, 3.22, 0, -5.15, 0);

  // 3. Twelve Orbiting & Rising Pixel Sparkles
  interface SparkleEntry {
    mesh: THREE.Mesh;
    radius: number;
    angleOffset: number;
    phase: number;
    speed: number;
    baseY: number;
  }
  const sparkles: SparkleEntry[] = [];
  const sparkleGeo = new THREE.BoxGeometry(1.05, 1.05, 1.05);
  for (let i = 0; i < 12; i++) {
    const mesh = new THREE.Mesh(sparkleGeo, sparkleMat);
    const angleOffset = (i / 12) * Math.PI * 2;
    const radius = 11.2 + (i % 3) * 1.8;
    const baseY = 14.5 + (i % 4) * 4.5;
    mesh.position.set(Math.cos(angleOffset) * radius, baseY, Math.sin(angleOffset) * radius);
    root.add(mesh);
    sparkles.push({
      mesh,
      radius,
      angleOffset,
      phase: i * 0.65,
      speed: 0.75 + (i % 3) * 0.22,
      baseY,
    });
  }

  // Night mode lifecycle hook
  root.userData.setNightMode = (isNight: boolean) => {
    coinRimMat.emissive.setHex(isNight ? 0xb45309 : 0x000000);
    coinRimMat.emissiveIntensity = isNight ? 0.55 : 0;
    coinFaceMat.emissive.setHex(isNight ? 0x92400e : 0x000000);
    coinFaceMat.emissiveIntensity = isNight ? 0.42 : 0;
    coinEmbossMat.emissive.setHex(isNight ? 0xf59e0b : 0x000000);
    coinEmbossMat.emissiveIntensity = isNight ? 0.85 : 0;
    trimGoldMat.emissive.setHex(isNight ? 0xb45309 : 0x000000);
    trimGoldMat.emissiveIntensity = isNight ? 0.45 : 0;
    uplightMat.emissiveIntensity = isNight ? 2.1 : 0.22;
    sparkleMat.emissiveIntensity = isNight ? 2.2 : 0.35;
  };

  // Continuous arcade spin + buoyant hop animation hook
  let elapsed = 0;
  root.userData.updateAnimation = (dt: number, _isNight: boolean) => {
    elapsed += Math.min(dt, 0.1);
    const hop = Math.abs(Math.sin(elapsed * 2.15));
    coinPivot.position.y = baseCoinY + hop * 3.2;
    coinPivot.rotation.y = elapsed * 1.25;
    coinPivot.rotation.z = Math.sin(elapsed * 2.15) * 0.06;

    for (const s of sparkles) {
      const a = s.angleOffset + elapsed * s.speed;
      const lift = ((elapsed * 1.8 + s.phase) % 12) - 4;
      s.mesh.position.set(Math.cos(a) * s.radius, s.baseY + lift * 0.55, Math.sin(a) * s.radius);
      s.mesh.rotation.y = elapsed * 1.9 + s.phase;
      s.mesh.rotation.x = elapsed * 1.3 + s.phase;
      const pulse = 0.65 + 0.45 * Math.sin(elapsed * 3.6 + s.phase);
      s.mesh.scale.setScalar(pulse);
    }
  };

  return root;
}
