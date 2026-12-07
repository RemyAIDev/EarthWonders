# EarthWonders 3D Landmark Design & Acceptance Standards

**English** | [简体中文](./DESIGN_AND_ACCEPTANCE_STANDARDS.zh-CN.md) | [日本語](./DESIGN_AND_ACCEPTANCE_STANDARDS.ja.md)

This document codifies the core engineering standards distilled while building and refining all **51 global architectural wonders** in EarthWonders. Use it for both **existing landmark audits** and **new landmark acceptance reviews**.

---

## 1. Grounding & Satellite Imagery Alignment

1. **Uniform Grounding (`y = 0`)**
   - The Tellux globe renders a smooth WGS84 ellipsoid. All landmark models sit directly at `y = 0` (no floating `modelHeight` offsets) so footprints align cleanly with underlying satellite imagery.
2. **No Oversized Artificial Discs or Redundant Slabs**
   - Avoid giant circular grass/desert discs, thick gray rock plinths, or extraneous plaza slabs; buildings, megaliths, radio dishes, and runways should root directly into ArcGIS World Imagery.
   - Horizontal features such as runways and canals use ultra-thin grounded profiles (`0.2–0.5 m`) to avoid slab clipping or obscuring surrounding terrain.
3. **1:1 True Metric Scale & True Bearing Alignment**
   - Primary dimensions, courtyard spacing, and `modelHeading` true bearings must be verified against architectural data and satellite footprints.
   - Coordinate convention in Tellux's right-handed `cartographicToMatrix4` frame (`+Y` up) when `modelHeading = H`:
     - `+Z` points to true bearing `H` (`0°` North, `90°` East, `180°` South, `270°` West);
     - `-Z` points to `(H + 180°) % 360°`;
     - `+X` points to `(H - 90° + 360°) % 360°`;
     - `-X` points to `(H + 90°) % 360°`.

---

## 2. Architectural Authenticity

4. **Model Ruins in Their True Current State**
   - Historical ruins derive their visual identity from weathered silhouettes, roofless stone walls, and preserved fragments rather than speculative brand-new reconstructions (e.g., the Parthenon's post-1687 roofless colonnade; Machu Picchu's roofless polygonal granite ruins stepping down the Andean ridge).
5. **Honor True Structural Topology, Folds & Open Portals**
   - Proportions, bridge curvature (e.g., Burj Al Arab's northeast curved access bridge), and facade reliefs must match reference photography without invented piers, floating ribbons, mismatched stone hues, or opaque black boxes behind glass facades.
   - Prefer continuous geometry (`ExtrudeGeometry`, `LatheGeometry`, custom indexed meshes) for curves, wings, emblems, and sculpted domes.
   - Never substitute flat decals for true open portals or folded facades: e.g., **Colosseum (#04)** uses true open multi-tier travertine arcades on its north wall; **Tower Bridge (#40)** uses true open drive-through Gothic portals; **Burj Khalifa (#11)** uses SOM's scalloped multi-lobe wings and nonlinear Tier 0–27 setbacks; **The Pentagon (#09)** uses 5 concentric Indiana limestone rings and 10 perpendicular corridors.

---

## 3. Materials, Procedural Textures & UVs

6. **Scale-Matched Procedural Textures & `keepUv = true`**
   - Meshes with custom `CanvasTexture` UVs must set `mesh.userData.keepUv = true` (preventing `finishSurfaces()` from overwriting them with default 7 m planar UVs) or author textures at exact world-space meter scales so multi-story facades never compress into high-frequency noise.
7. **Glass, Metal & Custom Geometry Winding Calibration**
   - Pair `MeshPhysicalMaterial` with calibrated `metalness`, `roughness`, `clearcoat`, and synchronized `bumpMap`s so glass and light metals stay luminous rather than crushing to black.
   - Always verify outward triangle winding and vertex normals on custom `BufferGeometry` shells (preventing back-face culling or inverted night lighting) and eliminate coplanar horizontal faces to prevent orbital Z-fighting.

---

## 4. Two-Layer Night Lighting & Physical Intensity

8. **Global Moonlight / Starlight Base + Per-Landmark Night Design**
   - **Global ambient layer (`solarAndOrbit.ts`)**: Provides zenith-aligned cool lunar key light and opposite starlight rim fill (corrected for both Northern and Southern Hemispheres) so silhouettes remain legible against the night sky.
   - **Four base lighting archetypes (A/B/C/D) + signature effects**: All 51 landmarks implement `setNightMode(isNight)`—combining archetype lighting (A warm heritage uplighting, B supertall clustered window matrices & crowns, C scientific/industrial lighting, D bridge towers & aviation/marine beacons) with landmark-specific signatures.
9. **Restrained Three.js r184 Physical Light Intensity (Candela)**
   - Keep point-light intensities on small/medium landmarks within `115–700` (`decay ≈ 1.65`) and use zoned soft uplighting on large complexes to preserve stone texture without blowing out highlights.
10. **No Neon-Washed Towers or Solid Yellow Glow Plates**
    - Never paste bright solid-yellow panels across arches or flood entire glass skyscrapers in uniform neon. Use warm recessed arch uplights, sparse clustered office/residential windows (~10–24% lit), crisp contour accents, and realistic aviation beacons.
11. **Animated Night Effects Contract (`updateAnimation(dt, isNight)`)**
    - Animated landmarks register `updateAnimation(dt, isNight)` with `landmarkManager.ts`, advancing **only in night mode and cleanly resetting/hiding in daylight** (currently 10 landmarks: `eiffel`, `triomphe`, `akashi`, `burj`, `burjalarab`, `cntower`, `globalcenter`, `skytree`, `sphere`, `taipei101`).

---

## 5. Camera Framing, Hotspots, Reference Photos & QA Gate

12. **Hero Front Framing & Calibrated Flight Distance**
    - Verify `flyHeading` faces the landmark's most recognizable front elevation and `flyDistance` frames the full structure cleanly without clipping.
13. **3D Hotspot Anchoring & Focal-Point Clearance**
    - Each landmark carries 3–4 knowledge hotspots (167 total), strictly anchored to real 3D mesh surfaces while keeping clear of visual focal points (statue faces, Eternal Flame, core emblems).
14. **Wide Panoramic Reference Photography**
    - Curate wide, representative **Wikimedia Commons** photographs cached in `public/photos/` with 51/51 parity and complete CC attribution across `src/data/referencePhotos.ts` and `public/photos/manifest.json`.
15. **Automated Engineering Gate + 1600 × 1000 Visual Inspection**
    - Every new or refined landmark must pass:
      1. `npm run build` (`tsc --noEmit && vite build` with zero errors);
      2. `npm test` (all **23 Vitest test files / 126 unit tests** passing, including dynamic 51-landmark smoke tests and trilingual i18n 100% coverage guards);
      3. `node scripts/verify_e2e.mjs --dist` (headless Chromium E2E regression with zero layout or assertion errors);
      4. Full-resolution **1600 × 1000 day/night single-frame visual inspection** against real photography and satellite footprints before committing.
