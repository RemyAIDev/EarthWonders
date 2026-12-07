import * as THREE from "three";

export type SkyEnvPhase = "day" | "dawn" | "dusk" | "night";

interface SkyEnvPalette {
  zenith: THREE.Color;
  midSky: THREE.Color;
  horizon: THREE.Color;
  ground: THREE.Color;
  sunColor: THREE.Color;
  sunDir: THREE.Vector3;
  sunSize: number;
  sunBoost: number;
  cityGlow: THREE.Color;
  cityGlowStrength: number;
  cloudTint: THREE.Color;
  cloudStrength: number;
  envIntensity: number;
}

const SKY_PALETTES: Record<SkyEnvPhase, SkyEnvPalette> = {
  day: {
    zenith: new THREE.Color(0x124da8),
    midSky: new THREE.Color(0x529ce8),
    horizon: new THREE.Color(0xeaf4ff),
    ground: new THREE.Color(0x28303b),
    sunColor: new THREE.Color(0xfff9ea),
    sunDir: new THREE.Vector3(0.42, 0.72, 0.55).normalize(),
    sunSize: 0.955,
    sunBoost: 2.8,
    cityGlow: new THREE.Color(0xd2e8ff),
    cityGlowStrength: 0.35,
    cloudTint: new THREE.Color(0xffffff),
    cloudStrength: 0.28,
    envIntensity: 0.95,
  },
  dawn: {
    zenith: new THREE.Color(0x162f60),
    midSky: new THREE.Color(0x6c7fa8),
    horizon: new THREE.Color(0xffbd8a),
    ground: new THREE.Color(0x1b2333),
    sunColor: new THREE.Color(0xffe0a8),
    sunDir: new THREE.Vector3(0.84, 0.24, 0.49).normalize(),
    sunSize: 0.945,
    sunBoost: 3.1,
    cityGlow: new THREE.Color(0xff9e66),
    cityGlowStrength: 0.52,
    cloudTint: new THREE.Color(0xffd7b8),
    cloudStrength: 0.26,
    envIntensity: 0.82,
  },
  dusk: {
    zenith: new THREE.Color(0x121e4a),
    midSky: new THREE.Color(0x6b4573),
    horizon: new THREE.Color(0xff843d),
    ground: new THREE.Color(0x1d1720),
    sunColor: new THREE.Color(0xffc26b),
    sunDir: new THREE.Vector3(-0.82, 0.22, 0.53).normalize(),
    sunSize: 0.94,
    sunBoost: 3.3,
    cityGlow: new THREE.Color(0xff7e33),
    cityGlowStrength: 0.65,
    cloudTint: new THREE.Color(0xffb880),
    cloudStrength: 0.32,
    envIntensity: 0.52,
  },
  night: {
    zenith: new THREE.Color(0x040914),
    midSky: new THREE.Color(0x102242),
    horizon: new THREE.Color(0x2a4878),
    ground: new THREE.Color(0x070b12),
    sunColor: new THREE.Color(0xbcdbff),
    sunDir: new THREE.Vector3(0.52, 0.66, 0.54).normalize(),
    sunSize: 0.968,
    sunBoost: 1.35,
    cityGlow: new THREE.Color(0x7d5a34),
    cityGlowStrength: 0.48,
    cloudTint: new THREE.Color(0x4b6a99),
    cloudStrength: 0.1,
    envIntensity: 0.22,
  },
};

const SKY_VERTEX_SHADER = /* glsl */ `
  varying vec3 vWorldDir;
  void main() {
    vWorldDir = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const SKY_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uZenith;
  uniform vec3 uMidSky;
  uniform vec3 uHorizon;
  uniform vec3 uGround;
  uniform vec3 uSunColor;
  uniform vec3 uSunDir;
  uniform float uSunSize;
  uniform float uSunBoost;
  uniform vec3 uCityGlow;
  uniform float uCityGlowStrength;
  uniform vec3 uCloudTint;
  uniform float uCloudStrength;

  varying vec3 vWorldDir;

  void main() {
    vec3 dir = normalize(vWorldDir);
    float y = dir.y;

    vec3 col;
    if (y >= 0.0) {
      float lowMix = smoothstep(0.0, 0.24, y);
      float highMix = smoothstep(0.18, 0.85, y);
      col = mix(uHorizon, uMidSky, lowMix);
      col = mix(col, uZenith, highMix);
    } else {
      // Transition quickly to dark ground below the horizon so vertical glass facades show a crisp horizon reflection split
      float gMix = smoothstep(0.0, -0.18, y);
      col = mix(uHorizon * 0.42, uGround, gMix);
    }

    // Bright horizon glow band just above the horizon
    float horizonBand = exp(-abs(y - 0.03) * 16.0);
    col += uCityGlow * horizonBand * uCityGlowStrength;

    // Sun/moon highlight disc and surrounding atmospheric scattering halo
    float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
    float sunHalo = pow(sunDot, 8.0) * 0.36 * uSunBoost;
    float sunDisc = smoothstep(uSunSize, min(0.999, uSunSize + 0.025), sunDot) * uSunBoost;
    col += uSunColor * (sunHalo + sunDisc);

    // Crisp high-altitude striated cloud reflections to enhance specular flow on curved and angled glass facades
    float waveA = sin(dir.x * 7.5 + dir.z * 4.5) * 0.5 + 0.5;
    float waveB = cos(dir.x * 13.0 - dir.z * 9.0 + y * 5.0) * 0.5 + 0.5;
    float cloudBand = smoothstep(0.42, 0.82, waveA * 0.65 + waveB * 0.35);
    float cloudMask = smoothstep(0.08, 0.32, y) * (1.0 - smoothstep(0.58, 0.88, y));
    col += uCloudTint * cloudBand * cloudMask * uCloudStrength;

    gl_FragColor = vec4(col, 1.0);
  }
`;

const _rotMat = new THREE.Matrix4();
const _rotQuat = new THREE.Quaternion();
const _rotEuler = new THREE.Euler();

/**
 * Procedural sky environment reflection manager (powered by Three.js PMREMGenerator).
 * Lazily generates and caches 4 lightweight PMREM environment maps (dawn / noon / dusk / night),
 * and aligns the zenith to the active landmark's local ENU surface frame on the Tellux ECEF globe (`scene.environmentRotation`).
 */
export class SkyEnvironmentManager {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private pmremGenerator: THREE.PMREMGenerator | null = null;
  private envScene: THREE.Scene | null = null;
  private envGeometry: THREE.SphereGeometry | null = null;
  private envMaterial: THREE.ShaderMaterial | null = null;
  private readonly cache = new Map<SkyEnvPhase, THREE.WebGLRenderTarget>();
  private currentPhase: SkyEnvPhase | null = null;
  private disposed = false;

  constructor(renderer: THREE.WebGLRenderer, scene: THREE.Scene) {
    this.renderer = renderer;
    this.scene = scene;
    this.initGenerator();
  }

  private initGenerator(): void {
    try {
      if (typeof this.renderer.getContext !== "function") return;
      const gl = this.renderer.getContext();
      if (!gl) return;
      this.pmremGenerator = new THREE.PMREMGenerator(this.renderer);
      this.pmremGenerator.compileEquirectangularShader();

      this.envScene = new THREE.Scene();
      this.envGeometry = new THREE.SphereGeometry(20, 40, 24);
      const p = SKY_PALETTES.day;
      this.envMaterial = new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        uniforms: {
          uZenith: { value: p.zenith.clone() },
          uMidSky: { value: p.midSky.clone() },
          uHorizon: { value: p.horizon.clone() },
          uGround: { value: p.ground.clone() },
          uSunColor: { value: p.sunColor.clone() },
          uSunDir: { value: p.sunDir.clone() },
          uSunSize: { value: p.sunSize },
          uSunBoost: { value: p.sunBoost },
          uCityGlow: { value: p.cityGlow.clone() },
          uCityGlowStrength: { value: p.cityGlowStrength },
          uCloudTint: { value: p.cloudTint.clone() },
          uCloudStrength: { value: p.cloudStrength },
        },
        vertexShader: SKY_VERTEX_SHADER,
        fragmentShader: SKY_FRAGMENT_SHADER,
      });
      const dome = new THREE.Mesh(this.envGeometry, this.envMaterial);
      this.envScene.add(dome);
    } catch {
      this.pmremGenerator = null;
    }
  }

  public get phase(): SkyEnvPhase | null {
    return this.currentPhase;
  }

  /**
   * Rotate the PMREM sky dome's +Y zenith axis to align with the active landmark's local ENU surface normal on the Tellux globe.
   * Fixes tilted or inverted sky reflections for mid/low-latitude and Southern Hemisphere landmarks in ECEF coordinates.
   */
  public setSurfaceAlignment(surfaceMatrix: THREE.Matrix4 | null): void {
    if (this.disposed) return;
    const envRot = (this.scene as THREE.Scene & { environmentRotation?: THREE.Euler }).environmentRotation;
    if (!envRot || typeof envRot.setFromQuaternion !== "function") return;

    if (!surfaceMatrix) {
      envRot.set(0, 0, 0);
      return;
    }

    _rotMat.extractRotation(surfaceMatrix);
    _rotQuat.setFromRotationMatrix(_rotMat);
    _rotEuler.setFromQuaternion(_rotQuat, "XYZ");
    envRot.copy(_rotEuler);
  }

  public setPhase(phase: SkyEnvPhase): void {
    if (this.disposed || !this.pmremGenerator || !this.envScene || !this.envMaterial) return;
    if (this.currentPhase === phase) return;

    let rt = this.cache.get(phase);
    if (!rt) {
      const palette = SKY_PALETTES[phase];
      const u = this.envMaterial.uniforms;
      (u.uZenith.value as THREE.Color).copy(palette.zenith);
      (u.uMidSky.value as THREE.Color).copy(palette.midSky);
      (u.uHorizon.value as THREE.Color).copy(palette.horizon);
      (u.uGround.value as THREE.Color).copy(palette.ground);
      (u.uSunColor.value as THREE.Color).copy(palette.sunColor);
      (u.uSunDir.value as THREE.Vector3).copy(palette.sunDir);
      u.uSunSize.value = palette.sunSize;
      u.uSunBoost.value = palette.sunBoost;
      (u.uCityGlow.value as THREE.Color).copy(palette.cityGlow);
      u.uCityGlowStrength.value = palette.cityGlowStrength;
      (u.uCloudTint.value as THREE.Color).copy(palette.cloudTint);
      u.uCloudStrength.value = palette.cloudStrength;

      try {
        rt = this.pmremGenerator.fromScene(this.envScene, 0.02);
        this.cache.set(phase, rt);
      } catch {
        return;
      }
    }

    this.scene.environment = rt.texture;
    if ("environmentIntensity" in this.scene) {
      (this.scene as THREE.Scene & { environmentIntensity: number }).environmentIntensity =
        SKY_PALETTES[phase].envIntensity;
    }
    this.currentPhase = phase;
  }

  public dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    if (this.scene.environment) {
      this.scene.environment = null;
    }
    const envRot = (this.scene as THREE.Scene & { environmentRotation?: THREE.Euler }).environmentRotation;
    envRot?.set(0, 0, 0);
    for (const rt of this.cache.values()) {
      rt.dispose();
    }
    this.cache.clear();
    this.envGeometry?.dispose();
    this.envMaterial?.dispose();
    this.pmremGenerator?.dispose();
    this.envGeometry = null;
    this.envMaterial = null;
    this.pmremGenerator = null;
    this.envScene = null;
  }
}

export function getSkyEnvIntensity(phase: SkyEnvPhase): number {
  return SKY_PALETTES[phase].envIntensity;
}
