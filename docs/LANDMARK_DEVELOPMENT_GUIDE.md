**Language**: **English** | [简体中文](LANDMARK_DEVELOPMENT_GUIDE.zh-CN.md) | [日本語](LANDMARK_DEVELOPMENT_GUIDE.ja.md)

# EarthWonders Landmark Development Guide

This guide explains how to build, test, and contribute a self-contained 3D landmark pack to **EarthWonders** using the standardized **Landmark Pack SDK** (`src/landmarks/pack.ts`).

## 1. Architecture Overview

Every community-contributed landmark lives in its own isolated directory:

```text
src/landmarks/packs/<id>/
├── manifest.ts   # Metadata, coordinates, camera, locales, hotspots, optional photo
└── model.ts      # Procedural Three.js 3D model builder (lazy-loaded Vite chunk)
```

At build and runtime, Vite's `import.meta.glob` automatically discovers all packs under `src/landmarks/packs/*/`:

- **`manifest.ts`** is eagerly collected and automatically merged into `WONDERS`, `LANDMARK_HOTSPOTS`, `REFERENCE_PHOTOS`, `i18n`, and `preview.html`.
- **`model.ts`** is **lazily code-split** into its own chunk so adding new landmarks never bloats initial page load.
- **Automatic post-processing**: Every pack's `THREE.Group` is automatically wrapped with `withMeterUvs(id, builder)` (applying 7 m meter-scale UVs to procedural surfaces that do not set `mesh.userData.keepUv = true`, plus architectural wireframe overlay support).

You do **not** need to modify `src/wonders.ts`, `src/landmarks/index.ts`, `src/hotspots.ts`, `src/data/referencePhotos.ts`, `src/i18n/`, or any unit test counts.

## 2. Scaffolding a New Landmark

Run the built-in CLI scaffolder:

```bash
npm run new-landmark -- my-landmark-id
```

Naming rules for `<id>`:
- Lowercase alphanumeric characters and hyphens only (`^[a-z0-9][a-z0-9-]{1,47}$`).
- Must match the folder name `src/landmarks/packs/<id>/` and must not collide with any existing landmark ID.

## 3. Authoring `manifest.ts`

Use `defineLandmarkPack(...)` from `../../packTypes` for full TypeScript autocomplete and schema validation:

| Field | Required | Description |
| --- | --- | --- |
| `id` | Yes | Unique slug matching the pack folder name |
| `category` | Yes | `"ancient"` \| `"megastructure"` \| `"skyline"` \| `"infrastructure"` \| `"scifi"` |
| `color` | Yes | Hex accent color (`#rrggbb`) used on markers and cards |
| `longitude` / `latitude` | Yes | WGS84 center coordinates (`[-180, 180]`, `[-90, 90]`) |
| `flyDistance` / `flyHeading` / `flyPitch` / `flyDuration` | Yes | Initial globe flight camera parameters (meters & degrees) |
| `labelHeight` | Yes | Altitude (meters) of the floating 3D globe label |
| `lookHeight` / `modelHeight` / `modelHeading` | No | Optional camera target altitude, terrain elevation offset, and true bearing (degrees) of local `+Z` (`0°` = North, `90°` = East, `180°` = South) |
| `hasInspection` | No | Defaults to `true` (enables wireframe & night-mode inspector controls) |
| `previewFrame` | No | Optional `{ pos, look }` camera framing for `preview.html` |
| `author` | No | Optional `{ name, url }` contributor credit |
| `locales.en` | Yes | Required English `name`, `place`, `completed`, `blurb` (>= 15 chars), optional `specs` |
| `locales["zh-CN"]` / `locales.ja` | No | Optional partial or full translations; omitted fields gracefully fall back to English |
| `photo` | No | Optional real-world reference photo (`image`, `page`, `credit`, `alt`) under an open license |
| `hotspots` | No | Optional 3D inspection hotspots (`category` uses English keys: `"wonder"`, `"engineering"`, `"history"`, `"secret"`, `"archaeology"`, `"military"`) |

## 4. Authoring `model.ts`

Export a default function `createLandmark(kit: SurfaceKit): THREE.Group` (or named export `createLandmark`):

### Coordinate & Scale Conventions
- **Scale**: `1 Three.js unit = 1 meter` (1:1 real-world architectural proportions).
- **Axes & Cardinal Orientation**: Right-handed Y-up; ground plane rests at **`y = 0`**. In Tellux's `cartographicToMatrix4` frame when `modelHeading = H`:
  - `+Z` points to true bearing `H` (`0°` North, `90°` East, `180°` South, `270°` West), `-Z` to `(H + 180°) % 360°`, `+X` to `(H - 90° + 360°) % 360°`, and `-X` to `(H + 90°) % 360°`.
  - At default `modelHeading: 0`: **`+Z` = North**, **`-Z` = South**, **`+X` = West**, **`-X` = East**. If you author in standard screen-space (`+X` = East, `+Z` = South), set `modelHeading: 180`.
  - See [Design & Acceptance Standards](DESIGN_AND_ACCEPTANCE_STANDARDS.md) for full satellite-alignment and modeling rules.
- **Shared Helpers**: Reuse `box`, `cyl`, `stone`, `gold`, `column`, `archSlab`, `extrudeY` from `../../_shared` and shared PBR textures from `kit: SurfaceKit`.
- **Custom UV Protection**: If you generate a procedural `CanvasTexture` mapped to normalized `[0, 1]` UVs, set `mesh.userData.keepUv = true` so `finishSurfaces` does not overwrite your UV mapping with meter-scale tiling.

### Lifecycle Hooks
Attach optional runtime hooks to `root.userData`:

```ts
// Required when hasInspection !== false
root.userData.setNightMode = (isNight: boolean) => {
  facadeMat.emissive.setHex(isNight ? 0x2b4568 : 0x000000);
  facadeMat.emissiveIntensity = isNight ? 0.5 : 0;
};

// Optional per-frame animation (e.g. rotating radar, beacon pulse, moving water)
root.userData.updateAnimation = (dt: number, isNight: boolean) => {
  // dt is delta time in seconds
};
```

### Geometry & Performance Budgets
- Keep triangle count within **250,000 triangles** (enforced by `tests/landmarks_loaders.test.ts`; aim for `< 80,000` for smooth mobile WebGL).
- Avoid Z-fighting on overlapping terraces, roofs, or glass facades (offset coplanar surfaces by `>= 0.05 m` or use hollow fascia geometry).
- Ensure hotspot coordinates `[x, y, z]` sit accurately on or near the corresponding 3D mesh feature.

## 5. Preview, Validate & Submit

1. **Isolated Preview Sandbox**:
   ```bash
   npm run dev
   ```
   Inspect `http://localhost:5173/preview.html?id=<id>&time=day` and `time=night`.
2. **Globe & Scale Comparison**:
   Verify geographic alignment and rotation on `http://localhost:5173/` and real-world proportions on `http://localhost:5173/compare.html`.
3. **Run Automated Gates**:
   ```bash
   npm test
   npm run build
   ```
   Automated tests validate your manifest schema, ID uniqueness, English locale completeness, dynamic model loading, finite 3D bounding box, night-mode toggle safety, and triangle budget.
4. **Open a Pull Request**:
   Attach daytime and nighttime preview screenshots and complete the PR checklist.

## 6. Reference Example & Stability Notes

- **Live Reference Pack**: See [`src/landmarks/packs/pixel-coin/`](../src/landmarks/packs/pixel-coin/) (`manifest.ts` + `model.ts`) for a real, animated, trilingual pack verified in production.
- **Stable Identity (`id` vs `index`)**: Always use `id` for deep links, hotspots, and external references. Sidebar numbering (`index`) is dynamically assigned in alphabetical `id` order for packs to avoid merge conflicts.
- **Runtime Isolation & SDK Compatibility**: Invalid or colliding packs are skipped with a `console.error` at startup rather than crashing the site. Built-in landmarks always take precedence on ID collision. Set `sdkVersion: 1` in `manifest.ts`; `SurfaceKit` fields are evolved in a backward-compatible manner.
