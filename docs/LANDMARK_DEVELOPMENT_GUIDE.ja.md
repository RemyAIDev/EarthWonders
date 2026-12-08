**言語**：[English](LANDMARK_DEVELOPMENT_GUIDE.md) | [简体中文](LANDMARK_DEVELOPMENT_GUIDE.zh-CN.md) | **日本語**

# EarthWonders ランドマーク開発ガイド

本ガイドでは、標準化された **Landmark Pack SDK**（`src/landmarks/pack.ts`）を用いて、自己完結型の 3D ランドマークモデルを **EarthWonders** へ開発・プレビュー・検証・コントリビュートする手順を解説します。

## 1. アーキテクチャ概要：1 フォルダ＝1 ランドマーク（コンフリクトゼロ）

コミュニティから追加される各ランドマークは、独立した専用フォルダに格納します。

```text
src/landmarks/packs/<id>/
├── manifest.ts   # メタデータ、WGS84 座標、カメラ設定、多言語テキスト、3D ホットスポット、任意の写真情報
└── model.ts      # プロシージャル Three.js モデルビルダー（自動で遅延ロード分割）
```

ビルド時および実行時、Vite の `import.meta.glob` が `src/landmarks/packs/*/` 配下のすべてのパックを自動検出します。

- **`manifest.ts`** は自動的に `WONDERS`、`LANDMARK_HOTSPOTS`、`REFERENCE_PHOTOS`、`i18n`、`preview.html` へ統合されます。
- **`model.ts`** は**独立チャンクとして遅延ロード**されるため、ランドマークを追加しても初回読み込みサイズを圧迫しません。
- **自動後処理**：各パックが返す `THREE.Group` には自動的に `withMeterUvs(id, builder)` が適用され、`mesh.userData.keepUv = true` 未指定のサーフェスに 7 m 実寸スケール UV と建築ワイヤーフレーム表示が付与されます。

`src/wonders.ts`、`src/landmarks/index.ts`、`src/hotspots.ts`、`src/data/referencePhotos.ts`、`src/i18n/`、あるいはテスト内の件数アサーションを手動編集する必要はありません。

## 2. スキャフォールドコマンドで雛形を生成

以下の CLI コマンドを実行します。

```bash
npm run new-landmark -- my-landmark-id
```

`<id>` の命名規則：
- 英小文字・数字・ハイフンのみ（`^[a-z0-9][a-z0-9-]{1,47}$`）。
- フォルダ名 `src/landmarks/packs/<id>/` と完全一致し、既存ランドマーク ID と重複しないこと。

## 3. `manifest.ts` の記述

`../../packTypes` の `defineLandmarkPack(...)` を使用すると、TypeScript 補完とスキーマ検証が有効になります。

| フィールド | 必須 | 説明 |
| --- | --- | --- |
| `id` | 必須 | フォルダ名と一致する一意のスラッグ |
| `category` | 必須 | `"ancient"` \| `"megastructure"` \| `"skyline"` \| `"infrastructure"` \| `"scifi"` |
| `color` | 必須 | マーカーやカードに使われる 16 進アクセントカラー（`#rrggbb`） |
| `longitude` / `latitude` | 必須 | WGS84 中心座標（`[-180, 180]`、`[-90, 90]`） |
| `flyDistance` / `flyHeading` / `flyPitch` / `flyDuration` | 必須 | 地球儀フライト時の初期カメラパラメータ（m / 度 / 秒） |
| `labelHeight` | 必須 | 3D 地球儀ラベルの浮遊高度（m） |
| `lookHeight` / `modelHeight` / `modelHeading` | 任意 | 注視高度、地形標高オフセット、ローカル `+Z` 軸の真方位角（度：`0°` 北、`90°` 東、`180°` 南） |
| `hasInspection` | 任意 | デフォルト `true`（ワイヤーフレームおよび夜間モード切替を有効化） |
| `previewFrame` | 任意 | `preview.html` 用のカスタムカメラ位置 `{ pos, look }` |
| `author` | 任意 | コントリビューター表記 `{ name, url }` |
| `locales.en` | 必須 | 英語ベーステキスト（`name`、`place`、`completed`、15 文字以上の `blurb`、任意の `specs`） |
| `locales["zh-CN"]` / `locales.ja` | 任意 | 簡体字中国語・日本語の翻訳（未指定項目は自動で英語へフォールバック） |
| `photo` | 任意 | オープンライセンス（CC BY-SA / CC0 等）の実写リファレンス写真（`image`、`page`、`credit`、`alt`） |
| `hotspots` | 任意 | 3D 解説ホットスポット（`category` は英語キー：`"wonder"`、`"engineering"`、`"history"`、`"secret"`、`"archaeology"`、`"military"`） |

## 4. `model.ts` の実装

`default function createLandmark(kit: SurfaceKit): THREE.Group`（または名前付きエクスポート `createLandmark`）をエクスポートします。

### 座標系・スケール規約
- **1:1 実寸スケール**：`1 Three.js 単位 = 1 メートル`。
- **座標軸と地理方位**：右手系 Y-up、基準地面は **`y = 0`**。Tellux の `cartographicToMatrix4` 座標系では、`modelHeading = H` のとき：
  - `+Z` は真方位角 `H`（`0°` 北、`90°` 東、`180°` 南、`270°` 西）、`-Z` は `(H + 180°) % 360°`、`+X` は `(H - 90° + 360°) % 360°`、`-X` は `(H + 90°) % 360°` を向きます。
  - デフォルトの `modelHeading: 0` では **`+Z` = 北**、**`-Z` = 南**、**`+X` = 西**、**`-X` = 東** です。`+X` = 東、`+Z` = 南 でモデリングする場合は `modelHeading: 180` を設定してください。
  - 詳細は [設計・検収基準](DESIGN_AND_ACCEPTANCE_STANDARDS.ja.md) を参照してください。
- **共通ヘルパー**：`../../_shared` の `box`、`cyl`、`stone`、`gold`、`column`、`archSlab`、`extrudeY` と `kit: SurfaceKit` の PBR テクスチャを活用できます。
- **カスタム UV 保護**：正規化 `[0, 1]` UV を使うプロシージャル `CanvasTexture` メッシュには `mesh.userData.keepUv = true` を設定してください。

### ライフサイクルフック

```ts
// hasInspection !== false の場合は必須
root.userData.setNightMode = (isNight: boolean) => {
  facadeMat.emissive.setHex(isNight ? 0x2b4568 : 0x000000);
  facadeMat.emissiveIntensity = isNight ? 0.5 : 0;
};

// 任意のフレームアニメーションフック
root.userData.updateAnimation = (dt: number, isNight: boolean) => {
  // dt は経過時間（秒）
};
```

### ジオメトリ・性能バジェット
- 1 ランドマークあたりの総ポリゴン数は **250,000 三角形以下**（`tests/landmarks_loaders.test.ts` で自動検証；モバイル WebGL 向けに `< 80,000` を推奨）。
- 重複面による Z ファイティングを避け、ホットスポットのローカル座標 `[x, y, z]` を対象メッシュ付近に正確に配置してください。

## 5. プレビュー・検証・PR 提出

1. **単独プレビュー**：
   ```bash
   npm run dev
   ```
   `http://localhost:5173/preview.html?id=<id>&time=day` および `time=night` で昼夜の外観を確認します。
2. **地球儀・スケール比較**：
   `http://localhost:5173/` で実座標と方位を、`http://localhost:5173/compare.html` で他ランドマークとの実寸比較を確認します。
3. **自動テスト実行**：
   ```bash
   npm test
   npm run build
   ```
4. **Pull Request 提出**：
   昼・夜のプレビュー画像を添付し、PR チェックリストを記入して提出してください。

## 6. 公式サンプルパックと安定性ポリシー

- **公式リファレンス実装**：[`src/landmarks/packs/pixel-coin/`](../src/landmarks/packs/pixel-coin/)（秋葉原ジャンピングコイン）は、`updateAnimation`、`setNightMode`、3 言語対応、3D ホットスポットを備えた本番稼働済みのサンプルパックです。
- **安定 ID 規約（`id` と連番）**：ディープリンクやホットスポット参照には常に `id` を使用してください。パックのサイドバー連番はコンフリクト回避のため `id` の辞書順で動的採番されます。
- **ランタイム保護と SDK 互換性**：不正なパックや組み込みランドマークと ID が衝突するパックは起動時に `console.error` を出して安全にスキップされます。`manifest.ts` には `sdkVersion: 1` を指定でき、`SurfaceKit` は後方互換性を維持して拡張されます。
