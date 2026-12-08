import * as THREE from "three";
import { SkyEnvironmentManager, type SkyEnvPhase } from "./envReflection";
import { loadLandmarkBuilder, PACK_PREVIEW_FRAMES } from "./landmarks";
import { loadSurfaceKit } from "./surfaces";
import { WONDERS } from "./wonders";

const params = new URLSearchParams(window.location.search);
const id = params.get("id") ?? "giza";
const rawTime = params.get("time");
const envPhase: SkyEnvPhase =
  rawTime === "dawn" || rawTime === "dusk" || rawTime === "night" ? rawTime : "day";
const wonder = WONDERS.find((item) => item.id === id) ?? WONDERS[0];

const stage = document.getElementById("stage") as HTMLElement;
const label = document.getElementById("label") as HTMLElement;
label.textContent = `${wonder.index} ${wonder.nameZh} · loading textures`;

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(stage.clientWidth, stage.clientHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = envPhase === "night" ? 1.05 : 1.15;
stage.append(renderer.domElement);

const scene = new THREE.Scene();
const bgColor =
  envPhase === "night" ? 0x0a1120 : envPhase === "dusk" ? 0x2a2335 : envPhase === "dawn" ? 0x243047 : 0x1c2230;
scene.background = new THREE.Color(bgColor);

const skyEnv = new SkyEnvironmentManager(renderer, scene);
skyEnv.setPhase(envPhase);

const camera = new THREE.PerspectiveCamera(42, stage.clientWidth / stage.clientHeight, 0.5, 6500);
const sun = new THREE.DirectionalLight(
  envPhase === "dusk" ? 0xffb878 : envPhase === "dawn" ? 0xffdfc0 : envPhase === "night" ? 0xa6c8ff : 0xfff2dc,
  envPhase === "night" ? 0.88 : envPhase === "dusk" || envPhase === "dawn" ? 1.65 : 2.1,
);
sun.position.set(40, 90, 120);
scene.add(sun);
if (envPhase === "night") {
  const starRim = new THREE.DirectionalLight(0x688ec9, 0.28);
  starRim.position.set(-140, 85, -110);
  scene.add(starRim);
}
scene.add(
  new THREE.HemisphereLight(
    envPhase === "night" ? 0x476ea8 : 0xb8d4ff,
    envPhase === "night" ? 0x0c1322 : 0x4a3a28,
    envPhase === "night" ? 0.34 : 0.85,
  ),
);
scene.add(new THREE.AmbientLight(0xffffff, envPhase === "night" ? 0.14 : 0.28));

scene.fog = new THREE.Fog(bgColor, 1800, 5600);

const ground = new THREE.Mesh(
  new THREE.CircleGeometry(1800, 48),
  new THREE.MeshStandardMaterial({ color: 0x2a3140, roughness: 0.95 }),
);
ground.rotation.x = -Math.PI / 2;
ground.position.y = -0.4;
scene.add(ground);

const FRAMES: Record<string, { pos: [number, number, number]; look: [number, number, number] }> = {
  giza: { pos: [155, 72, 195], look: [0, 42, 0] },
  wall: { pos: [168, 78, 196], look: [8, 20, -12] },
  petra: { pos: [2, 30, -82], look: [0, 24, 0] },
  colosseum: { pos: [175, 78, 155], look: [0, 26, 0] },
  chichen: { pos: [72, 46, 92], look: [-18, 10, -10] },
  machu: { pos: [70, 42, 78], look: [0, 18, 2] },
  taj: { pos: [86, 48, 108], look: [0, 28, 0] },
  christ: { pos: [26, 22, 34], look: [0, 24, 0] },
  pentagon: { pos: [320, 160, 320], look: [0, 12, 0] },
  fast: { pos: [380, 280, 380], look: [0, 80, 0] },
  burj: { pos: [540, 560, 860], look: [0, 415, 0] },
  apple: { pos: [340, 180, 340], look: [0, 15, 0] },
  sydney: { pos: [118, 70, 128], look: [-15, 28, -15] },
  globalcenter: { pos: [-380, 210, 310], look: [0, 55, 0] },
  hzmb: { pos: [420, 180, 260], look: [0, 25, 0] },
  goldengate: { pos: [1080, 360, 960], look: [0, 85, 0] },
  svalbard: { pos: [24, 16, 36], look: [0, 8, 4] },
  liberty: { pos: [65, 55, 75], look: [0, 48, 0] },
  defense: { pos: [140, 95, 175], look: [0, 55, 0] },
  eiffel: { pos: [280, 190, 330], look: [0, 155, 0] },
  parthenon: { pos: [68, 38, 85], look: [0, 12, 0] },
  futuremuseum: { pos: [128, 36, 52], look: [0, 36, 0] },
  sagrada: { pos: [150, 110, 170], look: [0, 85, 0] },
  himeji: { pos: [88, 46, 102], look: [0, 26, 0] },
  triomphe: { pos: [74, 34, 88], look: [0, 24, 0] },
  elisabeth: { pos: [48, 22, 54], look: [0, 7, 0] },
  djenne: { pos: [54, 28, 72], look: [0, 11, 10] },
};

void (async () => {
  const kit = await loadSurfaceKit();
  const build = await loadLandmarkBuilder(wonder.id);
  if (!build) {
    label.textContent = `missing builder ${wonder.id}`;
    return;
  }
  const group = build(kit);
  const setNightMode = group.userData?.setNightMode as ((on: boolean) => void) | undefined;
  const updateAnimation = group.userData?.updateAnimation as ((dt: number, isNight: boolean) => void) | undefined;
  if (envPhase === "night" && typeof setNightMode === "function") {
    setNightMode(true);
  }
  scene.add(group);
  const frame = PACK_PREVIEW_FRAMES[wonder.id] ?? FRAMES[wonder.id];
  if (frame) {
    camera.position.set(...frame.pos);
    camera.lookAt(...frame.look);
  } else {
    const box = new THREE.Box3().setFromObject(group);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const radius = Math.max(size.x, size.y, size.z, 20);
    camera.position.set(center.x + radius * 0.95, center.y + radius * 0.45, center.z + radius * 1.15);
    camera.lookAt(center);
  }
  label.textContent = `${wonder.index} ${wonder.nameZh} · ${wonder.nameEn}`;
  label.dataset.ready = "1";
  (window as any).__preview = { camera, scene, group, skyEnv };
  let lastTs = performance.now();
  const tick = (now: number) => {
    const dt = Math.min(0.1, (now - lastTs) / 1000);
    lastTs = now;
    if (typeof updateAnimation === "function") {
      updateAnimation(dt, envPhase === "night");
    }
    renderer.render(scene, camera);
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
})().catch((err) => {
  label.textContent = err instanceof Error ? err.message : String(err);
});

window.addEventListener("resize", () => {
  camera.aspect = stage.clientWidth / stage.clientHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(stage.clientWidth, stage.clientHeight);
});

window.addEventListener("pagehide", () => {
  skyEnv.dispose();
});
