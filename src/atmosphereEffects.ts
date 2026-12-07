import * as THREE from "three";
import type { Wonder } from "./wonders";

/**
 * Procedurally generate an aurora gradient texture (Emerald Green -> Cyan -> Mystic Purple with smooth alpha).
 */
function makeAuroraTexture(): THREE.CanvasTexture {
  const w = 512;
  const h = 512;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;

  g.clearRect(0, 0, w, h);

  // Vertical highlight gradient
  const grad = g.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0.0, "rgba(139, 92, 246, 0.0)"); // Pale purple fading to transparent at the top
  grad.addColorStop(0.35, "rgba(56, 189, 248, 0.75)"); // Neon cyan
  grad.addColorStop(0.7, "rgba(52, 211, 153, 0.95)"); // Aurora emerald green
  grad.addColorStop(1.0, "rgba(16, 185, 129, 0.0)"); // Soft pale green feathering at the bottom

  g.fillStyle = grad;
  g.fillRect(0, 0, w, h);

  // Simulate multiple horizontal aurora curtains of light
  for (let col = 0; col < 12; col++) {
    const cx = (col / 12) * w + (Math.sin(col * 1.5) * 20);
    const radGrad = g.createRadialGradient(cx, h * 0.6, 5, cx, h * 0.6, 45);
    radGrad.addColorStop(0, "rgba(255, 255, 255, 0.45)");
    radGrad.addColorStop(1, "rgba(52, 211, 153, 0.0)");
    g.fillStyle = radGrad;
    g.fillRect(cx - 45, 0, 90, h);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(2, 1);
  return tex;
}

/**
 * Generate a soft sea fog texture.
 */
function makeFogTexture(): THREE.CanvasTexture {
  const size = 128;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const g = c.getContext("2d")!;

  const rad = g.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
  rad.addColorStop(0.0, "rgba(226, 232, 240, 0.55)");
  rad.addColorStop(0.4, "rgba(203, 213, 225, 0.35)");
  rad.addColorStop(0.8, "rgba(148, 163, 184, 0.12)");
  rad.addColorStop(1.0, "rgba(148, 163, 184, 0.0)");

  g.fillStyle = rad;
  g.fillRect(0, 0, size, size);

  return new THREE.CanvasTexture(c);
}

export class AtmosphereManager {
  private currentGroup: THREE.Group | null = null;
  private effectRoot: THREE.Group = new THREE.Group();

  // Svalbard aurora and snowflakes
  private auroraMeshes: THREE.Mesh[] = [];
  private auroraLight: THREE.PointLight | null = null;
  private snowPoints: THREE.Points | null = null;
  private snowPositions: Float32Array | null = null;
  private snowVelocities: Float32Array | null = null;

  // Golden Gate marine fog layer
  private fogGroup: THREE.Group | null = null;
  private fogPuffs: THREE.Mesh[] = [];

  private totalTime = 0;
  private isNightMode = false;

  constructor() {
    this.effectRoot.name = "AtmosphereEffectsRoot";
  }

  public setWonder(wonder: Wonder | null, landmarkGroup?: THREE.Group) {
    this.cleanup();
    this.currentGroup = landmarkGroup ?? null;

    if (!wonder || !landmarkGroup) return;

    if (wonder.id === "svalbard") {
      this.initSvalbardAurora(landmarkGroup);
      this.initSvalbardSnow(landmarkGroup);
    } else if (wonder.id === "goldengate") {
      this.initGoldenGateFog(landmarkGroup);
    }
  }

  public setNightMode(night: boolean) {
    this.isNightMode = night;
    for (const aurora of this.auroraMeshes) {
      const mat = aurora.material as THREE.MeshBasicMaterial;
      if (mat) {
        mat.opacity = night ? 0.92 : 0.35;
      }
    }
    if (this.auroraLight) {
      this.auroraLight.intensity = night ? 1.8 : 0.5;
    }
  }

  /**
   * Svalbard aurora canopy: two gently undulating aurora curtains suspended in the Arctic night sky.
   */
  private initSvalbardAurora(parent: THREE.Group) {
    const auroraTex = makeAuroraTexture();
    const auroraMat = new THREE.MeshBasicMaterial({
      map: auroraTex,
      transparent: true,
      opacity: this.isNightMode ? 0.92 : 0.35,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    // Two staggered curved aurora curtains spanning above the Plataberget ridge behind the vault (y = 26m..65m, z = -55m..-95m)
    const configs = [
      { rTop: 68, rBottom: 85, h: 42, y: 34, z: -55, rotY: -0.15 },
      { rTop: 85, rBottom: 105, h: 56, y: 44, z: -75, rotY: 0.18 },
    ];

    for (const cfg of configs) {
      const geo = new THREE.CylinderGeometry(cfg.rTop, cfg.rBottom, cfg.h, 36, 4, true, -Math.PI / 2.8, (Math.PI * 2) / 2.8);
      const mesh = new THREE.Mesh(geo, auroraMat);
      mesh.position.set(0, cfg.y, cfg.z);
      mesh.rotation.y = cfg.rotY;
      mesh.userData.baseY = cfg.y;
      mesh.userData.baseRotY = cfg.rotY;
      mesh.userData.skipLines = true;
      parent.add(mesh);
      this.auroraMeshes.push(mesh);
    }

    const auroraLight = new THREE.PointLight(0x34d399, this.isNightMode ? 1.8 : 0.5, 180, 1.2);
    auroraLight.position.set(0, 38, -50);
    parent.add(auroraLight);
    this.auroraLight = auroraLight;
  }

  /**
   * Svalbard snowfall particle system (350 drifting snowflakes).
   */
  private initSvalbardSnow(parent: THREE.Group) {
    const count = 350;
    const positions = new Float32Array(count * 3);
    const velocities = new Float32Array(count * 3);

    for (let i = 0; i < count; i++) {
      // Distributed across the seed vault valley: x[-70, 70], y[2, 70], z[-80, 80]
      positions[i * 3 + 0] = (Math.random() - 0.5) * 140;
      positions[i * 3 + 1] = Math.random() * 70 + 2;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 160;

      velocities[i * 3 + 0] = (Math.random() - 0.5) * 0.8; // Gentle horizontal breeze
      velocities[i * 3 + 1] = -(Math.random() * 1.5 + 1.2); // Steady downward drift
      velocities[i * 3 + 2] = (Math.random() - 0.5) * 0.8;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));

    const snowCanvas = document.createElement("canvas");
    snowCanvas.width = 64;
    snowCanvas.height = 64;
    const sctx = snowCanvas.getContext("2d");
    if (sctx) {
      const grad = sctx.createRadialGradient(32, 32, 2, 32, 32, 30);
      grad.addColorStop(0.0, "rgba(255, 255, 255, 1.0)");
      grad.addColorStop(0.45, "rgba(241, 245, 249, 0.85)");
      grad.addColorStop(1.0, "rgba(241, 245, 249, 0.0)");
      sctx.fillStyle = grad;
      sctx.fillRect(0, 0, 64, 64);
    }
    const snowTex = new THREE.CanvasTexture(snowCanvas);

    const mat = new THREE.PointsMaterial({
      color: 0xf8fafc,
      map: snowTex,
      size: 1.8,
      transparent: true,
      opacity: 0.88,
      alphaTest: 0.04,
      depthWrite: false,
    });

    const points = new THREE.Points(geo, mat);
    points.userData.skipLines = true;
    parent.add(points);

    this.snowPoints = points;
    this.snowPositions = positions;
    this.snowVelocities = velocities;
  }

  /**
   * San Francisco Golden Gate Strait drifting low-altitude marine fog (Karl the Fog).
   */
  private initGoldenGateFog(parent: THREE.Group) {
    this.fogGroup = new THREE.Group();
    const fogTex = makeFogTexture();
    const fogMat = new THREE.MeshBasicMaterial({
      map: fogTex,
      transparent: true,
      opacity: 0.38,
      depthWrite: false,
      blending: THREE.NormalBlending,
      side: THREE.DoubleSide,
    });

    // Distribute 45 fog wisps across the lower-mid strait (y = 12m..48m, x = -80m..80m, z = -580m..580m)
    const puffCount = 42;
    for (let i = 0; i < puffCount; i++) {
      const size = 65 + Math.random() * 50;
      const plane = new THREE.Mesh(new THREE.PlaneGeometry(size, size), fogMat);
      plane.rotation.x = -Math.PI / 2; // Lay flat above the water surface
      plane.position.set(
        (Math.random() - 0.5) * 150,
        14 + Math.random() * 32, // Drift beneath the bridge deck (67m)
        (Math.random() - 0.5) * 1100
      );
      plane.userData.speedX = 0.8 + Math.random() * 1.2; // Drift from west to east
      plane.userData.skipLines = true;
      this.fogGroup.add(plane);
      this.fogPuffs.push(plane);
    }

    parent.add(this.fogGroup);
  }

  /**
   * Update weather and atmospheric animations each frame (called in renderLoop).
   */
  public update(dt: number) {
    this.totalTime += dt;

    // 1. Aurora wave breathing animation (oscillate around base pose to prevent cumulative drift over long sessions)
    if (this.auroraMeshes.length > 0) {
      for (let i = 0; i < this.auroraMeshes.length; i++) {
        const mesh = this.auroraMeshes[i];
        const baseY = typeof mesh.userData.baseY === "number" ? mesh.userData.baseY : mesh.position.y;
        const baseRotY = typeof mesh.userData.baseRotY === "number" ? mesh.userData.baseRotY : mesh.rotation.y;
        mesh.rotation.y = baseRotY + Math.sin(this.totalTime * 0.4 + i) * 0.04;
        mesh.position.y = baseY + Math.sin(this.totalTime * 0.6 + i) * 1.4;
      }
    }

    // 2. Svalbard snowflake particle fall
    if (this.snowPoints && this.snowPositions && this.snowVelocities) {
      const count = this.snowPositions.length / 3;
      for (let i = 0; i < count; i++) {
        this.snowPositions[i * 3 + 0] += this.snowVelocities[i * 3 + 0] * dt;
        this.snowPositions[i * 3 + 1] += this.snowVelocities[i * 3 + 1] * dt * 4;
        this.snowPositions[i * 3 + 2] += this.snowVelocities[i * 3 + 2] * dt;

        // Wrap back to the top upon reaching the ground
        if (this.snowPositions[i * 3 + 1] <= 1.0) {
          this.snowPositions[i * 3 + 1] = 68.0;
          this.snowPositions[i * 3 + 0] = (Math.random() - 0.5) * 140;
          this.snowPositions[i * 3 + 2] = (Math.random() - 0.5) * 160;
        }
      }
      this.snowPoints.geometry.attributes.position.needsUpdate = true;
    }

    // 3. Golden Gate low-altitude marine fog drift
    if (this.fogPuffs.length > 0) {
      for (const puff of this.fogPuffs) {
        puff.position.x += puff.userData.speedX * dt * 6.0;
        // Reset to the western Pacific inflow after drifting out of the bay
        if (puff.position.x > 90) {
          puff.position.x = -90;
        }
      }
    }
  }

  public dispose() {
    this.cleanup();
    this.currentGroup = null;
  }

  private disposeObjectResources(roots: Array<THREE.Object3D | null | undefined>) {
    const geometries = new Set<THREE.BufferGeometry>();
    const materials = new Set<THREE.Material>();
    const textures = new Set<THREE.Texture>();

    for (const root of roots) {
      if (!root) continue;
      root.traverse((node) => {
        const renderable = node as THREE.Object3D & {
          geometry?: THREE.BufferGeometry;
          material?: THREE.Material | THREE.Material[];
        };
        if (renderable.geometry) {
          geometries.add(renderable.geometry);
        }
        if (renderable.material) {
          const matList = Array.isArray(renderable.material) ? renderable.material : [renderable.material];
          for (const mat of matList) {
            materials.add(mat);
            const withMap = mat as THREE.Material & { map?: THREE.Texture | null };
            if (withMap.map) textures.add(withMap.map);
          }
        }
      });
    }

    for (const tex of textures) tex.dispose();
    for (const mat of materials) mat.dispose();
    for (const geo of geometries) geo.dispose();
  }

  private cleanup() {
    for (const aurora of this.auroraMeshes) {
      this.currentGroup?.remove(aurora);
    }
    if (this.auroraLight) {
      this.currentGroup?.remove(this.auroraLight);
      this.auroraLight.dispose();
    }
    if (this.snowPoints) {
      this.currentGroup?.remove(this.snowPoints);
    }
    if (this.fogGroup) {
      this.currentGroup?.remove(this.fogGroup);
    }

    this.disposeObjectResources([
      ...this.auroraMeshes,
      this.snowPoints,
      this.fogGroup,
    ]);

    this.auroraMeshes = [];
    this.auroraLight = null;
    this.snowPoints = null;
    this.snowPositions = null;
    this.snowVelocities = null;
    this.fogGroup = null;
    this.fogPuffs = [];
  }
}
