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
  envIntensity: number;
}

const SKY_PALETTES: Record<SkyEnvPhase, SkyEnvPalette> = {
  day: {
    zenith: new THREE.Color(0x2866bd),
    midSky: new THREE.Color(0x6da8e8),
    horizon: new THREE.Color(0xd6e9ff),
    ground: new THREE.Color(0x4c545f),
    sunColor: new THREE.Color(0xfff7e6),
    sunDir: new THREE.Vector3(0.42, 0.78, 0.46).normalize(),
    sunSize: 0.965,
    sunBoost: 1.35,
    cityGlow: new THREE.Color(0x88b4e6),
    cityGlowStrength: 0.08,
    envIntensity: 0.85,
  },
  dawn: {
    zenith: new THREE.Color(0x1f3d6e),
    midSky: new THREE.Color(0x637fa8),
    horizon: new THREE.Color(0xf6ba8c),
    ground: new THREE.Color(0x2d3544),
    sunColor: new THREE.Color(0xffe1b0),
    sunDir: new THREE.Vector3(0.84, 0.22, 0.49).normalize(),
    sunSize: 0.955,
    sunBoost: 1.55,
    cityGlow: new THREE.Color(0xf2a679),
    cityGlowStrength: 0.16,
    envIntensity: 0.95,
  },
  dusk: {
    zenith: new THREE.Color(0x192a54),
    midSky: new THREE.Color(0x5c4b73),
    horizon: new THREE.Color(0xf28c4b),
    ground: new THREE.Color(0x2b2329),
    sunColor: new THREE.Color(0xffc982),
    sunDir: new THREE.Vector3(-0.82, 0.2, 0.54).normalize(),
    sunSize: 0.95,
    sunBoost: 1.65,
    cityGlow: new THREE.Color(0xf09352),
    cityGlowStrength: 0.22,
    envIntensity: 0.98,
  },
  night: {
    zenith: new THREE.Color(0x070e1d),
    midSky: new THREE.Color(0x12233f),
    horizon: new THREE.Color(0x243b61),
    ground: new THREE.Color(0x0b1019),
    sunColor: new THREE.Color(0xa9cbf7),
    sunDir: new THREE.Vector3(0.52, 0.68, 0.51).normalize(),
    sunSize: 0.975,
    sunBoost: 0.72,
    cityGlow: new THREE.Color(0x523c26),
    cityGlowStrength: 0.28,
    envIntensity: 0.52,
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

  varying vec3 vWorldDir;

  void main() {
    vec3 dir = normalize(vWorldDir);
    float y = dir.y;

    vec3 col;
    if (y >= 0.0) {
      float lowMix = smoothstep(0.0, 0.32, y);
      float highMix = smoothstep(0.22, 0.92, y);
      col = mix(uHorizon, uMidSky, lowMix);
      col = mix(col, uZenith, highMix);
    } else {
      float gMix = smoothstep(0.0, -0.35, y);
      col = mix(uHorizon * 0.62, uGround, gMix);
    }

    // 贴近地平线的城市/云层辉光带，让竖直玻璃幕墙能映出清晰的地平线层次
    float horizonBand = exp(-abs(y - 0.02) * 14.0);
    col += uCityGlow * horizonBand * uCityGlowStrength;

    // 柔和太阳/月亮高光斑与大气晕轮
    float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
    float sunHalo = pow(sunDot, 10.0) * 0.28 * uSunBoost;
    float sunDisc = smoothstep(uSunSize, min(0.999, uSunSize + 0.025), sunDot) * uSunBoost;
    col += uSunColor * (sunHalo + sunDisc);

    // 轻微高空云带明暗纹理，避免镜面反射过于呆板
    float cloudStripe = sin(dir.x * 9.0 + dir.z * 6.0) * 0.5 + 0.5;
    float cloudMask = smoothstep(0.12, 0.45, y) * (1.0 - smoothstep(0.55, 0.9, y));
    col += vec3(0.045, 0.055, 0.07) * cloudStripe * cloudMask;

    gl_FragColor = vec4(col, 1.0);
  }
`;

/**
 * 程序化天空环境反射管理器（基于 Three.js PMREMGenerator）。
 * 按晨曦 / 正午 / 黄昏 / 夜景懒生成并缓存 4 张轻量 PMREM 环境贴图，
 * 显著增强玻璃幕墙、不锈钢屋顶与金属构件的真实天空反射质感，零外部 HDRI 网络开销。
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
      this.envGeometry = new THREE.SphereGeometry(20, 32, 20);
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

      try {
        rt = this.pmremGenerator.fromScene(this.envScene, 0.035);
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
