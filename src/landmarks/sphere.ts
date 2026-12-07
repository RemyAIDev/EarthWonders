import * as THREE from "three";
import { type SurfaceKit } from "../surfaces";
import { box, cyl, stone } from "./_shared";

function makeExosphereLedTexture(): THREE.CanvasTexture {
  const w = 1024;
  const h = 512;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;

  // Deep cosmic nebula base
  const bg = g.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0.0, "#0b1938");
  bg.addColorStop(0.32, "#0ea5e9");
  bg.addColorStop(0.52, "#1d4ed8");
  bg.addColorStop(0.75, "#7c3aed");
  bg.addColorStop(1.0, "#0f172a");
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);

  // Neon light bands and sci-fi planetary atmosphere arcs
  for (let i = 0; i < 6; i++) {
    const y = h * (0.2 + i * 0.11);
    const grad = g.createLinearGradient(0, y - 24, w, y + 24);
    grad.addColorStop(0, "rgba(56, 189, 248, 0.0)");
    grad.addColorStop(0.3, "rgba(56, 189, 248, 0.72)");
    grad.addColorStop(0.55, "rgba(244, 114, 182, 0.78)");
    grad.addColorStop(0.8, "rgba(250, 204, 21, 0.65)");
    grad.addColorStop(1, "rgba(56, 189, 248, 0.0)");
    g.fillStyle = grad;
    g.fillRect(0, y - 10, w, 18);
  }

  // LED pixel matrix texture (simulating 1.2 million exterior LED pucks)
  g.fillStyle = "rgba(8, 13, 28, 0.34)";
  for (let y = 0; y < h; y += 8) {
    g.fillRect(0, y, w, 2);
  }
  for (let x = 0; x < w; x += 8) {
    g.fillRect(x, 0, 2, h);
  }

  // Bright sci-fi energy flares
  const glow = g.createRadialGradient(w * 0.5, h * 0.42, 12, w * 0.5, h * 0.42, 165);
  glow.addColorStop(0, "rgba(255, 255, 255, 0.92)");
  glow.addColorStop(0.35, "rgba(56, 189, 248, 0.68)");
  glow.addColorStop(1, "rgba(56, 189, 248, 0.0)");
  g.fillStyle = glow;
  g.fillRect(w * 0.5 - 170, h * 0.42 - 170, 340, 340);

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Sphere Las Vegas
 * True-to-scale 157 m diameter, 112 m tall spherical LED structure (Exosphere),
 * with a sunken circular plaza, Venetian pedestrian bridge, and luminous night shell.
 */
export function createSphereLasVegas(_kit: SurfaceKit): THREE.Group {
  const root = new THREE.Group();

  const plazaMat = stone(0x2a2f3a, 0.85, 0.14);
  const podiumMat = new THREE.MeshStandardMaterial({
    color: 0x1e2430,
    roughness: 0.55,
    metalness: 0.45,
  });
  const bridgeMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.35,
    metalness: 0.65,
  });

  // 1. Plaza and circular base
  cyl(root, plazaMat, 96, 102, 2.4, 0, 0, 0, 48);
  cyl(root, podiumMat, 74, 78, 8.0, 0, 2.2, 0, 48);

  // 2. 157 m diameter Exosphere LED dome (radius 78.5 m, apex ~112 m)
  const ledTex = makeExosphereLedTexture();
  const sphereMat = new THREE.MeshStandardMaterial({
    map: ledTex,
    emissiveMap: ledTex,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.38, // Ultra-bright outdoor LEDs clearly visible in daylight
    roughness: 0.28,
    metalness: 0.32,
  });

  // Sphere center at y=33.5 m, apex at 33.5 + 78.5 = 112 m, base embedded in plaza plinth
  const sphereGeo = new THREE.SphereGeometry(78.5, 48, 32, 0, Math.PI * 2, 0, Math.PI * 0.65);
  const sphereMesh = new THREE.Mesh(sphereGeo, sphereMat);
  sphereMesh.position.set(0, 33.5, 0);
  sphereMesh.userData.skipLines = true;
  sphereMesh.userData.keepUv = true;
  root.add(sphereMesh);

  // Subtle exposed geodesic structural rings to accentuate spherical scale
  const cageMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.4,
    metalness: 0.8,
    wireframe: true,
    transparent: true,
    opacity: 0.22,
  });
  const cageMesh = new THREE.Mesh(
    new THREE.SphereGeometry(78.9, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.64),
    cageMat,
  );
  cageMesh.position.set(0, 33.5, 0);
  cageMesh.userData.skipLines = true;
  root.add(cageMesh);

  // 3. Elevated glass pedestrian bridge to The Venetian and main entrance canopy
  box(root, bridgeMat, 12, 6.5, 46, -68, 8.5, 42);
  box(root, podiumMat, 32, 6.0, 18, 0, 3.0, 74);

  // Circular plaza neon strip
  const rimGlowMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.35,
    roughness: 0.2,
  });
  const rimRing = new THREE.Mesh(new THREE.TorusGeometry(77, 0.75, 8, 64), rimGlowMat);
  rimRing.rotation.x = Math.PI / 2;
  rimRing.position.y = 10.4;
  rimRing.userData.skipLines = true;
  root.add(rimRing);

  // Subtle low warm-white plaza bollards
  const plazaLampMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    emissive: new THREE.Color(0xfde68a),
    emissiveIntensity: 0.0,
    roughness: 0.3,
  });
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const bollard = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.4, 2.2, 8), plazaLampMat);
    bollard.position.set(Math.cos(a) * 90, 3.4, Math.sin(a) * 90);
    bollard.userData.skipLines = true;
    root.add(bollard);
  }

  const nightLight = new THREE.PointLight(0x38bdf8, 0, 220, 1.5);
  nightLight.position.set(0, 118, 0);
  root.add(nightLight);

  // Slowly cycling Exosphere nebula and geometric color shifts
  const exoPalette = [
    new THREE.Color(0xe0f2fe), // Ice-blue nebula
    new THREE.Color(0xf5d0fe), // Neon magenta
    new THREE.Color(0xfef08a), // Solar corona gold
    new THREE.Color(0x99f6e4), // Aurora teal
  ];
  const exoTint = new THREE.Color(0xffffff);
  let sphereTime = 0;

  const updateSphereExo = () => {
    ledTex.offset.x = (sphereTime * 0.028) % 1.0;
    const cycle = (sphereTime / 5.5) % exoPalette.length;
    const i0 = Math.floor(cycle);
    const i1 = (i0 + 1) % exoPalette.length;
    const f = cycle - i0;
    const smooth = f * f * (3 - 2 * f);
    exoTint.copy(exoPalette[i0]).lerp(exoPalette[i1], smooth);
    sphereMat.emissive.copy(exoTint);
    rimGlowMat.emissive.copy(exoTint);
    nightLight.color.copy(exoTint);
  };

  root.userData.setNightMode = (isNight: boolean) => {
    if (isNight) {
      updateSphereExo();
    } else {
      sphereMat.emissive.setHex(0xffffff);
      rimGlowMat.emissive.setHex(0x38bdf8);
    }
    sphereMat.emissiveIntensity = isNight ? 1.42 : 0.38;
    rimGlowMat.emissiveIntensity = isNight ? 1.8 : 0.35;
    plazaLampMat.emissiveIntensity = isNight ? 1.35 : 0.0;
    plazaMat.color.setHex(isNight ? 0x161b24 : 0x2a2f3a);
    nightLight.intensity = isNight ? 620 : 0.0;
  };

  root.userData.updateAnimation = (dt: number, isNight: boolean) => {
    if (!isNight) return;
    sphereTime += dt;
    updateSphereExo();
  };

  return root;
}
