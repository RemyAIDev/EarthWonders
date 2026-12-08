**语言**：[English](LANDMARK_DEVELOPMENT_GUIDE.md) | **简体中文** | [日本語](LANDMARK_DEVELOPMENT_GUIDE.ja.md)

# EarthWonders 地标模型开发指南

本文档说明如何基于标准化的 **地标插件包 SDK（Landmark Pack SDK）**（`src/landmarks/pack.ts`）为 **EarthWonders** 开发、预览、验证并提交一个自包含的 3D 地标模型。

## 1. 架构概览：单目录插件包（零合并冲突）

每一座社区贡献的新地标都独立存放在自己的目录中：

```text
src/landmarks/packs/<id>/
├── manifest.ts   # 元数据、WGS84 坐标、相机参数、多语言文案、3D 热点、可选参考照片
└── model.ts      # 程序化 Three.js 3D 模型构建器（自动按需分包）
```

在构建和运行时，Vite 的 `import.meta.glob` 会自动扫描 `src/landmarks/packs/*/` 下的全部插件包：

- **`manifest.ts`** 会被自动聚合进 `WONDERS`、`LANDMARK_HOTSPOTS`、`REFERENCE_PHOTOS`、`i18n` 与 `preview.html`。
- **`model.ts`** 会**自动按需动态分包**，新增地标不会增大首屏 JS 体积。
- **自动后处理**：所有插件包返回的 `THREE.Group` 都会自动经过 `withMeterUvs(id, builder)` 处理（为未标记 `mesh.userData.keepUv = true` 的表面生成 7 米真实尺度 UV，并自动支持建筑工程线框叠加）。

贡献者**无需修改** `src/wonders.ts`、`src/landmarks/index.ts`、`src/hotspots.ts`、`src/data/referencePhotos.ts`、`src/i18n/` 或任何单元测试里的数量断言。

## 2. 一键生成脚手架

运行内置 CLI 脚手架命令：

```bash
npm run new-landmark -- my-landmark-id
```

`<id>` 命名规范：
- 仅限小写字母、数字和连字符（`^[a-z0-9][a-z0-9-]{1,47}$`）。
- 必须与目录名 `src/landmarks/packs/<id>/` 完全一致，且不能与已有地标 ID 重名。

## 3. 编写 `manifest.ts`

使用 `../../packTypes` 导出的 `defineLandmarkPack(...)` 可获得完整的 TypeScript 类型提示与 Schema 校验：

| 字段 | 必填 | 说明 |
| --- | --- | --- |
| `id` | 是 | 唯一标识，须与插件包文件夹名一致 |
| `category` | 是 | `"ancient"` \| `"megastructure"` \| `"skyline"` \| `"infrastructure"` \| `"scifi"` |
| `color` | 是 | 十六进制主题色（`#rrggbb`），用于地球标记与卡片高亮 |
| `longitude` / `latitude` | 是 | WGS84 中心经纬度（`[-180, 180]`、`[-90, 90]`） |
| `flyDistance` / `flyHeading` / `flyPitch` / `flyDuration` | 是 | 地球仪初始飞抵相机参数（单位：米 / 度 / 秒） |
| `labelHeight` | 是 | 3D 悬浮地标标签高度（米） |
| `lookHeight` / `modelHeight` / `modelHeading` | 否 | 相机注视高度、高海拔地形基座偏置与局部 `+Z` 轴真方位角（度：`0°` 正北、`90°` 正东、`180°` 正南） |
| `hasInspection` | 否 | 默认 `true`（启用工程剖析线框与夜间照明切换） |
| `previewFrame` | 否 | 可选自定义 `preview.html` 预览相机机位 `{ pos, look }` |
| `author` | 否 | 可选贡献者署名 `{ name, url }` |
| `locales.en` | 是 | 必填英文基线文案（`name`、`place`、`completed`、`blurb` >= 15 字、可选 `specs`） |
| `locales["zh-CN"]` / `locales.ja` | 否 | 可选简体中文/日文翻译；缺省字段将自动平滑回退到英文 |
| `photo` | 否 | 可选实景参考照片（`image`、`page`、`credit`、`alt`），须为开放版权（CC BY-SA / CC0 等） |
| `hotspots` | 否 | 可选 3D 剖析热点（`category` 使用英文键名：`"wonder"`、`"engineering"`、`"history"`、`"secret"`、`"archaeology"`、`"military"`） |

## 4. 编写 `model.ts`

默认导出 `createLandmark(kit: SurfaceKit): THREE.Group`（或命名导出 `createLandmark`）：

### 坐标系与比例规范
- **1:1 真实尺度**：`1 Three.js 单位 = 1 米`。
- **坐标轴与地理朝向约定**：右手系 Y 轴朝上，地面基准面在 **`y = 0`**。在 Tellux 的 `cartographicToMatrix4` 坐标系中，当 `modelHeading = H` 时：
  - `+Z` 指向真方位角 `H`（`0°` 正北、`90°` 正东、`180°` 正南、`270°` 正西），`-Z` 指向 `(H + 180°) % 360°`，`+X` 指向 `(H - 90° + 360°) % 360°`，`-X` 指向 `(H + 90°) % 360°`。
  - 默认 `modelHeading: 0` 时：**`+Z` = 正北**、**`-Z` = 正南**、**`+X` = 正西**、**`-X` = 正东**。若习惯按上北下南左西右东（`+X` = 东、`+Z` = 南）建模，请将 `modelHeading` 设为 `180`。
  - 完整卫星底图对齐与验收规范请参考 [设计与验收标准](DESIGN_AND_ACCEPTANCE_STANDARDS.zh-CN.md)。
- **共享工具库**：可直接复用 `../../_shared` 提供的 `box`、`cyl`、`stone`、`gold`、`column`、`archSlab`、`extrudeY` 以及 `kit: SurfaceKit` 内置 PBR 贴图。
- **自定义 UV 保护**：如果为特定网格绘制了归一化 `[0, 1]` UV 的程序化 `CanvasTexture`，请设置 `mesh.userData.keepUv = true`，避免被自动米制平铺 UV 覆盖。

### 生命周期钩子
在根节点的 `root.userData` 上挂载标准钩子：

```ts
// 当 hasInspection !== false 时必须提供
root.userData.setNightMode = (isNight: boolean) => {
  facadeMat.emissive.setHex(isNight ? 0x2b4568 : 0x000000);
  facadeMat.emissiveIntensity = isNight ? 0.5 : 0;
};

// 可选逐帧动画钩子（如旋转雷达、航标闪烁、水体流动）
root.userData.updateAnimation = (dt: number, isNight: boolean) => {
  // dt 为帧间隔时间（秒）
};
```

### 几何与性能预算
- 单座地标总三角面数上限为 **250,000 面**（由 `tests/landmarks_loaders.test.ts` 自动门禁校验；移动端推荐控制在 `< 80,000` 面以内）。
- 避免退台、屋顶或玻璃幕墙重叠导致的 Z-Fighting（共面构件保持 `>= 0.05 m` 间距或采用空心护栏结构）。
- 确保每个热点的 `[x, y, z]` 局部坐标准确贴合对应 3D 建筑部位。

## 5. 本地预览、验证与提交 PR

1. **独立沙盒预览**：
   ```bash
   npm run dev
   ```
   分别打开白天 `http://localhost:5173/preview.html?id=<id>&time=day` 与夜晚 `time=night` 检查细节与光影。
2. **地球仪与尺度对比检查**：
   在 `http://localhost:5173/` 检查地理经纬度与朝向，在 `http://localhost:5173/compare.html` 与其他标志建筑同框核对比例。
3. **运行自动化门禁**：
   ```bash
   npm test
   npm run build
   ```
   测试套件会自动校验 manifest Schema、ID 唯一性、英文文案完整性、动态加载、包围盒有效性、夜间模式切换稳定性以及三角面数预算。
4. **提交 Pull Request**：
   按 PR 模板附上白天/夜间预览截图即可提交评审。

## 6. 官方活样本与稳定性约定

- **官方范例插件包**：请直接参考 [`src/landmarks/packs/pixel-coin/`](../src/landmarks/packs/pixel-coin/)（秋叶原跃动金币），包含完整的 `updateAnimation` 逐帧动画、`setNightMode` 夜景灯光、三语文案与 3 个 3D 热点，并在生产构建中实时运行。
- **稳定标识约定（`id` 与列表序号）**：深链、热点绑定与外部引用一律以 `id` 为唯一稳定身份；插件包的侧边栏序号按 `id` 字母序动态分配，不作为稳定标识（以换取零冲突并行 PR）。
- **运行时隔离与 SDK 兼容性**：坏包或与内置地标重名的包会在启动阶段被自动过滤并输出 `console.error`，不会导致整站白屏，且内置地标始终优先。建议在 `manifest.ts` 中显式声明 `sdkVersion: 1`，`SurfaceKit` 公共字段将保持向后兼容演进。
