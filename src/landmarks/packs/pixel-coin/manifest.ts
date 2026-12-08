import { defineLandmarkPack } from "../../packTypes";

/**
 * Official live reference Landmark Pack demonstrating the 1-folder SDK:
 * - Self-contained manifest + procedural 3D model (auto-discovered & lazily chunked)
 * - Continuous 3D animation (`updateAnimation`) + night-mode lighting (`setNightMode`)
 * - Complete trilingual metadata (`en`, `zh-CN`, `ja`) + 3 interactive 3D hotspots
 */
export default defineLandmarkPack({
  sdkVersion: 1,
  id: "pixel-coin",
  category: "scifi",
  color: "#fbbf24",
  // Akihabara, Tokyo — iconic global arcade & retro-gaming pilgrimage district
  longitude: 139.7715,
  latitude: 35.6997,
  flyDistance: 135,
  flyHeading: 32,
  flyPitch: -22,
  flyDuration: 2.2,
  labelHeight: 42,
  lookHeight: 19,
  modelHeading: 0,
  hasInspection: true,
  previewFrame: {
    pos: [38, 28, 46],
    look: [0, 18, 0],
  },
  author: {
    name: "EarthWonders Team",
    url: "https://github.com/smartcoder-cli/EarthWonders",
  },
  locales: {
    en: {
      name: "Akihabara Golden Pixel Coin",
      place: "Akihabara, Tokyo, Japan",
      completed: "1985 (Tribute)",
      blurb:
        "A monumental 36-meter bouncing and spinning golden arcade coin hovering above a stepped pixel-brick pedestal in Akihabara, celebrating classic video game culture and serving as the live reference Landmark Pack.",
      specs: {
        "Total Height": "~36 m (pedestal 9.5 m + bouncing 18.4 m coin)",
        Location: "Chuo-dori Pedestrian Avenue, Akihabara, Tokyo",
        Motion: "Continuous Y-axis spin + 3.2 m arcade hop + orbiting sparkles",
        "SDK Example": "src/landmarks/packs/pixel-coin/",
      },
    },
    "zh-CN": {
      name: "秋叶原跃动金币",
      place: "日本 · 东京秋叶原",
      completed: "1985 年（致敬）",
      blurb:
        "矗立于全球游戏朝圣地东京秋叶原的 36 米巨型像素风致敬雕塑：一枚悬浮在阶梯像素砖基座上空、持续旋转跃动并伴随像素星尘的黄金街机金币，同时作为单目录地标插件包 SDK 的官方活样本。",
      specs: {
        "雕塑总高": "约 36 米（9.5 m 像素砖基座 + 18.4 m 跃动金币）",
        "致敬坐标": "日本东京 · 秋叶原中央通步行街核心路口",
        "动态特效": "恒速自转 + 3.2 m 街机弹跳 + 12 枚环绕像素星光",
        "SDK 范例": "src/landmarks/packs/pixel-coin/",
      },
    },
    ja: {
      name: "秋葉原ジャンピングコイン",
      place: "日本・東京 秋葉原",
      completed: "1985年（オマージュ）",
      blurb:
        "世界のゲーム文化の聖地・東京秋葉原に浮かぶ高さ約 36 m の巨大ピクセルアート記念碑。レンガ調ペデスタルの上で回転・ジャンプし続ける黄金のアーケードコインで、Landmark Pack SDK の公式リファレンス実装でもあります。",
      specs: {
        "全高": "約 36 m（基壇 9.5 m＋直径 18.4 m 回転コイン）",
        "所在地": "東京都千代田区・秋葉原 中央通り",
        "アニメーション": "連続回転＋3.2 m ジャンプ＋12 個のピクセル星屑",
        "SDK サンプル": "src/landmarks/packs/pixel-coin/",
      },
    },
  },
  photo: {
    image: "/photos/pixel-coin.jpg",
    page: "https://github.com/smartcoder-cli/EarthWonders/tree/main/src/landmarks/packs/pixel-coin",
    credit: "概念图：EarthWonders Original Artwork · CC0",
    alt: "Akihabara Golden Pixel Coin concept artwork on Chuo-dori pedestrian avenue, Tokyo",
  },
  hotspots: [
    {
      id: "pixel-coin-face",
      category: "wonder",
      position: [0, 23, 2.2],
      focusDistance: 46,
      focusHeading: 25,
      focusPitch: -10,
      locales: {
        en: {
          name: "Spinning 18.4 m Arcade Coin",
          summary: "Beveled metallic gold coin with embossed center slot spinning and hopping 3.2 m in mid-air.",
          description:
            "Sculpted from a milled golden outer rim, recessed burnished coin face, and dual-sided embossed vertical bar, the coin executes a smooth continuous spin paired with a buoyant arcade jump driven by the Landmark Pack updateAnimation hook.",
          funFact:
            "Every classic platformer player instinctively hears a bright two-note chime the moment a golden coin pops into the air.",
        },
        "zh-CN": {
          name: "18.4 米跃动黄金金币",
          summary: "带滚边金环与经典竖条浮雕的巨型金币，在空中持续自转并做 3.2 米轻快弹跳。",
          description:
            "金币由滚花外圈、微凹镜面金盘与双面立体竖槽浮雕组成，通过插件包标准的 updateAnimation 逐帧钩子驱动恒速自转与弹性街机跳跃，夜间更会点亮温暖的金色边缘辉光。",
          funFact: "几乎每位玩过经典横版平台游戏的玩家，看到金币跃起的那一秒脑海里都会自动响起清脆的双音阶“叮铃”声。",
        },
        ja: {
          name: "直径 18.4 m 回転ゴールドコイン",
          summary: "ギザ縁と中央レリーフを備えた巨大コインが、空中で 3.2 m の軽快なジャンプと回転を繰り返します。",
          description:
            "彫刻的なゴールドリム、一段窪んだ鏡面フェイス、両面の縦型レリーフで構成され、Landmark Pack の標準 updateAnimation フックによって滑らかな回転とアーケード風の跳躍を実現しています。",
          funFact: "クラシックな横スクロールゲームのファンなら、コインが跳ね上がる姿を見ただけで軽快な効果音が脳内に響くはずです。",
        },
      },
    },
    {
      id: "pixel-coin-pedestal",
      category: "engineering",
      position: [0, 6.2, 8.6],
      focusDistance: 42,
      focusHeading: 40,
      focusPitch: -18,
      locales: {
        en: {
          name: "Stepped Pixel-Brick Pedestal",
          summary: "9.5 m terracotta retro-brick monument block with procedural pixel texture and golden corner rivets.",
          description:
            "A procedural 512x512 CanvasTexture with keepUv protection renders crisp 8-bit masonry courses framed by metallic gold corner studs and a warm nocturnal uplight pad at its crown.",
          funFact:
            "Notice how the pedestal sits cleanly on y = 0 with a dark slate plaza plinth so it blends naturally onto 3D Earth terrain and the 1:1 Scale Comparison stage.",
        },
        "zh-CN": {
          name: "阶梯像素砖基座",
          summary: "高 9.5 米的复古赤陶像素砖块基座，搭配程序化 8-bit 砖纹贴图与四角金色铆钉。",
          description:
            "基座采用 512×512 程序化 CanvasTexture（标记 keepUv 保护归一化 UV）绘制复古像素砖缝，顶部内嵌环形金色地灯平台，夜间向上照亮悬浮金币底部。",
          funFact: "基座严格接地于 y = 0，既能稳妥贴合地球仪地形，也能在 1:1 尺度对比页与其他现实建筑同台比高。",
        },
        ja: {
          name: "ステップ式ピクセルレンガ基壇",
          summary: "高さ 9.5 m のレトロレンガ調モニュメント基壇。プロシージャル 8-bit テクスチャと四隅の金鋲を備えます。",
          description:
            "keepUv で保護された 512×512 プロシージャル CanvasTexture により鮮明なピクセル煉瓦パターンを描画し、上面中央には夜間コインを照らし上げる円形アップライトを内蔵しています。",
          funFact: "基壇底面は厳密に y = 0 に接地しており、地球儀上でも 1:1 スケール比較ページでも違和感なく配置されます。",
        },
      },
    },
    {
      id: "pixel-coin-sparkles",
      category: "secret",
      position: [11.5, 25, 3.0],
      focusDistance: 50,
      focusHeading: -30,
      focusPitch: -12,
      locales: {
        en: {
          name: "Orbiting Pixel Sparkles",
          summary: "Twelve golden voxel stars spiraling upward around the coin like an endless power-up aura.",
          description:
            "Each voxel sparkle follows a staggered sinusoidal orbit and vertical drift, pulsing in scale and switching to high-luminance amber emission when night mode is enabled.",
          funFact:
            "This entire animated landmark lives in a single 2-file folder (manifest.ts + model.ts) with zero edits to core app registries.",
        },
        "zh-CN": {
          name: "环绕像素星尘光环",
          summary: "12 枚金色体素星尘围绕金币螺旋上升，仿佛永不停歇的得分奖励光效。",
          description:
            "每枚像素星尘都拥有独立错相的螺旋上升轨迹与呼吸缩放节律，切换至夜间模式后转为高亮度琥珀金自发光，在秋叶原夜空下格外醒目。",
          funFact: "整座带动画、夜景、三语和 3D 热点的地标完全封装在单个双文件目录内，没有改动项目任何中心注册表。",
        },
        ja: {
          name: "周回ピクセル星屑オーラ",
          summary: "12 個の黄金ボクセル星がコインの周囲を螺旋状に舞い上がり、スコア獲得の瞬間を演出します。",
          description:
            "各ピクセル星は位相をずらした螺旋軌道とスケール脈動を持ち、ナイトモードでは高輝度のアンバー発光へ切り替わって秋葉原の夜空を彩ります。",
          funFact: "アニメーション・夜景・3 言語解説・ホットスポットを備えた本モデル全体が、わずか 2 ファイルの単独フォルダだけで完結しています。",
        },
      },
    },
  ],
});
