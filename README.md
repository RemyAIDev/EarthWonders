# EarthWonders · 3D Architectural Landmarks on Tellux

**English** | [简体中文](./README.zh-CN.md) | [日本語](./README.ja.md)

[![Live Demo](https://img.shields.io/badge/Live_Demo-GitHub_Pages-38bdf8?style=flat-square)](https://smartcoder-cli.github.io/EarthWonders/)
[![License: MIT](https://img.shields.io/badge/License-MIT-fbbf24?style=flat-square)](./LICENSE)
[![Tests](https://img.shields.io/badge/Vitest-132_Passed-22c55e?style=flat-square)](#local-development--testing)
[![Languages](https://img.shields.io/badge/i18n-EN_%7C_%E4%B8%AD_%7C_%E6%97%A5-a855f7?style=flat-square)](#core-systems--features)

An interactive 3D digital Earth built with [Tellux](https://github.com/cyanfish-x/tellux) and **100% pure TypeScript procedural Three.js modeling (zero `.glb` files)**—placing **52 global landmarks** and **167 interactive 3D spatial hotspots** at their true WGS84 coordinates and bearings over **ArcGIS World Imagery** (zero API keys required).

Every landmark is procedurally modeled with architectural fidelity: SOM's scalloped multi-lobe Burj Khalifa with 27 spiraling setbacks, The Pentagon's 5 concentric limestone rings and 10 perpendicular corridors, the Colosseum's cutaway travertine arcades, FAST's 500 m karst reflector dish, Himeji Castle's interlocking gables, and more.

- **Live Globe**: [`https://smartcoder-cli.github.io/EarthWonders/`](https://smartcoder-cli.github.io/EarthWonders/)
- **1:1 True-Scale Landmark Compare**: [`compare.html`](https://smartcoder-cli.github.io/EarthWonders/compare.html)
- **Single-Model Dev Preview**: `/preview.html?id=burj` (supports all 52 landmark IDs)

### Add Your Own Landmark in 1 Folder (`Zero .glb Files`)

```bash
npm run new-landmark -- your-landmark-id
```

Each community pack lives in a single self-contained folder (`src/landmarks/packs/<id>/` with `manifest.ts` + `model.ts`), auto-discovered by Vite, lazily code-split, and guarded by 132 automated tests. See [`CONTRIBUTING.md`](CONTRIBUTING.md) and [`docs/LANDMARK_DEVELOPMENT_GUIDE.md`](docs/LANDMARK_DEVELOPMENT_GUIDE.md).

---

## 52 Global Landmarks (5 Themes)

- 🏛️ **Ancient Wonders** (19) · 🏙️ **Iconic Skylines** (14) · 🚀 **Modern Megastructures** (12) · 🌉 **Great Bridges** (5) · ✨ **Sci-Fi & Community Packs** (2)

| # | Theme | Landmark | Key | Location | Completed | Architectural Highlights |
|---|---|---|---|---|---|---|
| 1 | 🏛️ Ancient | Great Pyramid of Giza | `1` | Giza, Egypt | c. 2560 BCE | Stepped Khufu limestone core, Khafre pyramid & Great Sphinx |
| 2 | 🏛️ Ancient | Great Wall of China (Badaling) | `2` | Beijing, China | Ming Dynasty | Ridge-following granite ramparts, crenellations & watchtowers |
| 3 | 🏛️ Ancient | Petra | `3` | Ma'an, Jordan | c. 4th c. BCE | Rose-red sandstone Treasury (Al-Khazneh) carved into the Siq gorge |
| 4 | 🏛️ Ancient | Colosseum | `4` | Rome, Italy | 80 CE | Intact 4-tier travertine north wall, cutaway south seating & hypogeum |
| 5 | 🏛️ Ancient | Chichen Itza | `5` | Yucatán, Mexico | c. 10th c. CE | 9-tiered Temple of Kukulcán with 365 steps & serpent balustrades |
| 6 | 🏛️ Ancient | Machu Picchu | `6` | Cusco, Peru | c. 15th c. | Andean granite agricultural terraces, Temple of the Sun & Inca ruins |
| 7 | 🏛️ Ancient | Taj Mahal | `7` | Agra, India | c. 1653 | White Makrana marble onion dome, four minarets & charbagh reflecting pool |
| 8 | 🏙️ Skyline | Christ the Redeemer | `8` | Rio de Janeiro, Brazil | 1931 | 30 m Art Deco soapstone-clad statue atop Mount Corcovado |
| 9 | 🚀 Mega | The Pentagon | `9` | Arlington, VA, USA | 1943 | 5 concentric Indiana limestone rings, 4 light courts & 10 perpendicular corridors |
| 10 | 🚀 Mega | FAST Radio Telescope | `0` | Guizhou, China | 2016 | 500 m active spherical dish suspended inside the Dawodang karst sinkhole |
| 11 | 🏙️ Skyline | Burj Khalifa | `-` | Dubai, UAE | 2010 | 828 m SOM Y-shaped scalloped multi-lobe wings, 27 spiraling setbacks & spire |
| 12 | 🚀 Mega | Apple Park | `=` | Cupertino, CA, USA | 2017 | 461 m curved-glass ring campus, 17 MW solar roof & wooded courtyard |
| 13 | 🏙️ Skyline | Sydney Opera House | `[` | Sydney, Australia | 1973 | Monumental granite podium & precast spherical-geometry concrete sail shells |
| 14 | 🚀 Mega | Chengdu Global Center | `]` | Chengdu, China | 2013 | 1.76M m² standalone megastructure, wave eaves & animated east LED facade |
| 15 | 🌉 Bridges | Hong Kong-Zhuhai-Macao Bridge | `\` | Greater Bay Area, China | 2018 | 625 m oyster-shaped East Artificial Island, immersed tunnel & cable-stayed towers |
| 16 | 🌉 Bridges | Golden Gate Bridge | `;` | San Francisco, CA, USA | 1937 | International Orange Art Deco 227 m towers, twin cables & Karl the Fog layer |
| 17 | 🚀 Mega | Svalbard Global Seed Vault | `'` | Longyearbyen, Norway | 2008 | Permafrost concrete portal, prismatic fiber-optic art roof, aurora & snowfall |
| 18 | 🏙️ Skyline | Statue of Liberty | `,` | New York, USA | 1886 | 11-point Fort Wood star fortress, classical pedestal & patinated copper statue |
| 19 | 🏙️ Skyline | La Grande Arche de la Défense | `.` | Paris, France | 1989 | 110.9 m hollow Carrara-marble hypercube rotated 6.33° on the Axe historique |
| 20 | 🏙️ Skyline | Eiffel Tower | `/` | Paris, France | 1889 | 330 m puddled-iron lattice tower, 3 decks & golden sparkling night illumination |
| 21 | 🏛️ Ancient | Parthenon | `J` | Athens, Greece | 432 BCE | 46 Pentelic marble Doric columns with optical refinements atop the Acropolis |
| 22 | 🚀 Mega | Museum of the Future | `K` | Dubai, UAE | 2022 | 77 m column-free torus with 1,024 CNC panels & Arabic calligraphy windows |
| 23 | 🏙️ Skyline | Basílica de la Sagrada Família | — | Barcelona, Spain | Begun 1882 | 172.5 m Tower of Jesus Christ, branching columns & Venetian mosaic pinnacles |
| 24 | 🏛️ Ancient | Himeji Castle | — | Hyōgo, Japan | 1609 | 5-tier linked wooden tenshu complex, white shikkui plaster & fan-sloped stone base |
| 25 | 🏛️ Ancient | Arc de Triomphe | — | Paris, France | 1836 | 49.54 m neoclassical triumphal arch, La Marseillaise relief & Eternal Flame |
| 26 | 🚀 Mega | Princess Elisabeth Antarctica | — | Queen Maud Land | 2009 | Zero-emission elevated stainless-steel polar station & 9 wind turbines |
| 27 | 🏛️ Ancient | Great Mosque of Djenné | — | Djenné, Mali | 1907 | World's largest adobe building on a 75 m platform with palm-wood toron beams |
| 28 | 🌉 Bridges | Akashi Kaikyō Bridge | — | Kobe, Japan | 1998 | 3,911 m suspension bridge (1,991 m main span) & 1,737 seasonal "pearl" LEDs |
| 29 | 🏛️ Ancient | Neuschwanstein Castle | — | Bavaria, Germany | 1886 | Alpine ridge fortress with red-brick gatehouse, white Palas & slate turrets |
| 30 | 🏛️ Ancient | Stonehenge | — | Wiltshire, UK | c. 2500 BCE | Sarsen outer ring, trilithon horseshoe, bluestones & summer solstice Heel Stone |
| 31 | 🚀 Mega | ALMA Observatory | — | Atacama, Chile | 2013 | 66 precision parabolic antennas at 5,058 m on the Chajnantor Plateau |
| 32 | 🏙️ Skyline | Sphere Las Vegas | — | Las Vegas, NV, USA | 2023 | 157 m-diameter sphere wrapped in a 53,884 m² programmable Exosphere LED screen |
| 33 | 🏙️ Skyline | Taipei 101 | — | Taipei, Taiwan, China | 2004 | 508 m 8-tier flared bamboo supertall with ruyi motifs & 660 t wind damper |
| 34 | 🏙️ Skyline | The Shard | — | London, UK | 2012 | 309.6 m Renzo Piano tower with 8 canted low-iron glass shards & open crown |
| 35 | 🏙️ Skyline | CN Tower | — | Toronto, Canada | 1976 | 553.3 m Y-shaped concrete shaft, 346 m Main Pod, SkyPod & dynamic LED light mast |
| 36 | 🚀 Mega | Kennedy Space Center LC-39A | — | Florida, USA | 1967 | Elevated octagonal pad, flame trench, FSS tower, rocket & 4 lightning masts |
| 37 | 🚀 Mega | Summit Camp, Greenland | — | Greenland Ice Sheet | 1989 | 3,216 m high-Arctic station with jack-leg Big House, Green House & radome |
| 38 | 🏙️ Skyline | Tokyo Skytree | — | Tokyo, Japan | 2012 | 634 m free-standing tower morphing from triangle to circle with dual sky decks |
| 39 | 🌉 Bridges | Millau Viaduct | — | Aveyron, France | 2004 | 343 m cable-stayed viaduct across Tarn Gorge with 7 split piers & curved deck |
| 40 | 🌉 Bridges | Tower Bridge | — | London, UK | 1894 | Twin 65 m Victorian Gothic towers, high-level glass walkways & open bascule portals |
| 41 | 🏙️ Skyline | Marina Bay Sands | — | Singapore | 2010 | Three 55-story sloped hotel towers supporting the 340 m cantilevered Sands SkyPark |
| 42 | 🏛️ Ancient | Ahu Tongariki Moai | — | Easter Island, Chile | c. 13th–16th c. | 15 volcanic-tuff moai aligned on a ~98 m basalt ceremonial platform |
| 43 | 🏛️ Ancient | Saint Basil's Cathedral | — | Moscow, Russia | 1561 | 9 polychrome fluted/swirled onion-domed chapels around a 47.5 m central spire |
| 44 | 🚀 Mega | Kansai International Airport | — | Osaka Bay, Japan | 1994 | Twin reclaimed sea islands, Renzo Piano's 1,672 m airfoil terminal & Sky Gate Bridge |
| 45 | 🏙️ Skyline | Merdeka 118 | — | Kuala Lumpur, Malaysia | 2023 | 678.9 m world's #2 supertall with songket-inspired faceted crystal glass & spire |
| 46 | 🏛️ Ancient | Angkor Wat | — | Siem Reap, Cambodia | c. 1150 | 5 Mount Meru lotus-bud towers, triple sandstone galleries & west-facing causeway |
| 47 | 🏛️ Ancient | Potala Palace | — | Lhasa, Tibet, China | 1645–1694 | 13-story White & Red Palaces cascading down Marpo Ri hill with zig-zag stairs |
| 48 | 🏙️ Skyline | Burj Al Arab | — | Dubai, UAE | 1999 | 321 m artificial-island PTFE fiberglass sail, steel exoskeleton & 210 m helipad |
| 49 | 🏛️ Ancient | Goryōkaku | — | Hakodate, Japan | 1866 | 410 m 5-point Vauban star fortress, Hakodate Magistrate's Office & 107 m tower |
| 50 | 🏛️ Ancient | Fort Bourtange | — | Groningen, Netherlands | 1593 | Concentric Dutch star fort with ravelins, double zigzag moats & post windmill |
| 51 | ✨ Sci-Fi | Avengers Tower | — | New York, USA (MCU) | 2012 (MCU) | 345 m curved sci-fi skyscraper, 228 m cantilevered Quinjet pad & glowing "A" emblem |
| 52 | ✨ Sci-Fi | Akihabara Golden Pixel Coin *(Pack)* | — | Tokyo, Japan | 2026 | Official Landmark Pack reference: rotating voxel coin on brick pedestal (`src/landmarks/packs/pixel-coin/`) |

---

## Core Systems & Features

### 1. Extensible Trilingual i18n (`EN` / `简体中文` / `日本語`) & Multi-Script Layout Adaptation
- **Zero-dependency i18n engine (`src/i18n/`)**: Auto-detects browser language (`URL ?lang=` → `localStorage` → `navigator.language` → fallback `en`), hot-switches live across both the 3D globe and compare sandbox without reloading 3D models or tiles.
- **Lazy-loaded content chunks**: All 51 landmark descriptions/specs and 167 architectural hotspots in English and Japanese are code-split into on-demand Vite chunks.
- **Multi-script typography & layout guards**: Automatic font-stack isolation (`:root[lang="ja"]` prevents CJK glyph clashes), Japanese strict line-breaking, Latin auto-hyphenation, responsive dock collapse on 1280–1480 px screens, and auto-fitting Canvas text on postcards.

### 2. 1:1 True-Scale Landmark Comparison Sandbox (`compare.html`)
- Place up to **4 landmarks side by side** in unified metric scale (`m`) with a dynamic height ruler, real-time PMREM environment reflections (Dawn / Noon / Dusk / Night), and curated presets (*Skyline Titans*, *Ancient Ruins*, *Megastructures*, *Great Bridges*, *Towers & Icons*).

### 3. Real-Time Solar / Lunar Lighting, 48-Second Timelapse & Animated Night Effects
- Four lighting presets (**Dawn**, **Noon**, **Golden Hour**, **Night**), real-time local sun tracking (`R`), and a 48-second full-day timelapse.
- **Per-landmark night lighting**: All 51 landmarks implement `setNightMode(isNight)`, with zenith-aligned moonlight/starlight fill (including Southern Hemisphere correction) and **10 landmarks featuring live `updateAnimation(dt, isNight)` shaders/lights** (Eiffel Tower, Arc de Triomphe flame, Akashi Pearl Bridge, Burj Khalifa, Burj Al Arab, CN Tower, Global Center LED facade, Tokyo Skytree, Sphere Exosphere, Taipei 101).

### 4. Engineering Inspection & Real Photo 1:1 Reference
- Toggle **Wireframe Mode** and **Night Lights** directly on each landmark.
- Every landmark includes a curated **Wikimedia Commons** reference photograph with Creative Commons attribution.

### 5. 360° Drone Orbit, 167 Spatial Hotspots & Postcard Generator
- Smooth 360° orbital camera (`O`), distance-adaptive flight arcs (low-altitude short hops for same-city jumps `≤ 15 km`), and screen-space occlusion/clustering for dense city markers.
- **167 3D-anchored hotspots** with zoom-adaptive LOD folding and localized knowledge cards.
- **One-click Postcard Generator (`P`)**: Captures clean frameless screenshots and composites museum-grade PNG souvenir posters with coordinates, theme badges, and localized titles.

---

## Controls & Shortcuts

| Control | Action |
|---|---|
| **Left-drag / Right-drag / Scroll** | Rotate globe or landmark / Pan / Zoom |
| **`EN \| 中 \| 日` switcher** | Hot-switch UI, 3D markers, detail cards, hotspots & compare sandbox |
| **Theme tabs** | Filter landmarks by category (All / Ancient / Mega / Skyline / Bridges / Sci-Fi) |
| **`1`–`9`, `0`, `-`, `=`, `[`, `]`, `\`, `;`, `'`, `,`, `.`, `/`, `J`, `K`** | Quick-fly to landmarks #1–#22 |
| **`O`** | Toggle 360° cinematic drone orbit |
| **`T`** | Start / stop automated World Tour |
| **`P`** | Generate & download HD architectural postcard (PNG) |
| **`R` / `Space`** | Restore real-time solar lighting / Toggle 24-hour timelapse |
| **`Z` / `N` / `Esc`** | Zen mode / Reset North / Return to orbital space view |

---

## Local Development & Testing

Requires **Node.js 18+**. Pure TypeScript + Three.js + Tellux (no React runtime; `.npmrc` sets `legacy-peer-deps=true` for upstream peer compatibility).

```bash
npm install
npm run dev        # http://localhost:5173
```

Production build & preview:

```bash
npm run build
npm run preview
```

Automated tests & headless Chromium E2E verification:

```bash
npm test                            # Run all 24 Vitest suites (132 unit tests)
node scripts/verify_e2e.mjs --dist  # Headless Chromium E2E regression on dist/
```

---

## Source Architecture

```text
EarthWonders/
├── index.html                   # 3D Earth main experience
├── compare.html                 # 1:1 true-scale landmark comparison sandbox
├── preview.html                 # Isolated single-model developer preview
├── public/
│   ├── photos/                  # 51 reference photographs + manifest.json
│   ├── textures/                # Procedural stone, brick, marble & terrain maps
│   └── assets/                  # Tellux atmosphere, stars & weather binaries
├── src/
│   ├── i18n/                    # Zero-dependency extensible LTR i18n engine
│   │   ├── registry.ts          # Locale metadata & font stacks (en / zh-CN / ja)
│   │   ├── index.ts             # Browser detection, t(), DOM binding & lazy loader
│   │   └── locales/{en,zh-CN,ja}/ # UI dictionaries + lazy-loaded wonders & hotspots
│   ├── landmarks/               # 51 built-in builders + packs/<id>/ community SDK
│   ├── ui/                      # Detail panel, keyboard shortcuts & mobile sheet
│   ├── data/referencePhotos.ts  # 52 reference photos (Wikimedia Commons & packs)
│   ├── main.ts                  # Main 3D globe orchestration & camera lifecycle
│   ├── compare.ts               # 1:1 comparison stage, PMREM lighting & ruler
│   ├── solarAndOrbit.ts         # Solar/lunar lighting & 360° drone orbit controller
│   ├── hotspotManager.ts        # 3D hotspot anchoring, LOD & knowledge cards
│   ├── markerOcclusion.ts       # Backface culling, cluster cycling & hit-testing
│   ├── postcard.ts              # High-res Canvas postcard generator
│   └── styles.css               # Responsive & multi-script adaptive HUD styles
├── docs/
│   └── DESIGN_AND_ACCEPTANCE_STANDARDS.md
└── tests/                       # 24 Vitest test files (132 unit tests)
```

---

## Deployment (GitHub Pages)

The production build outputs 100% static files (`dist/`). Push to `main` with GitHub Pages source set to **GitHub Actions** to deploy automatically to `https://<username>.github.io/EarthWonders/`.

## Design & Acceptance Standards

See [`docs/DESIGN_AND_ACCEPTANCE_STANDARDS.md`](docs/DESIGN_AND_ACCEPTANCE_STANDARDS.md).

## Contributing a New Landmark

EarthWonders supports a zero-conflict **1-folder Landmark Pack SDK** (`src/landmarks/packs/<id>/`) with automatic Vite discovery, lazy code-splitting, and English-first i18n fallback:

```bash
npm run new-landmark -- my-landmark-id
```

See [`CONTRIBUTING.md`](CONTRIBUTING.md) and the full [`docs/LANDMARK_DEVELOPMENT_GUIDE.md`](docs/LANDMARK_DEVELOPMENT_GUIDE.md) for manifest fields, 1:1 meter-scale modeling conventions, night-mode hooks, and PR guidelines.

## License

[MIT](./LICENSE)
