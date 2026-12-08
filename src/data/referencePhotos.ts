import { PACK_REFERENCE_PHOTOS } from "../landmarks/pack";

export interface ReferencePhoto {
  image: string;
  fallbackImage?: string;
  page: string;
  credit: string;
  alt: string;
}

export function resolvePhotoUrl(path: string): string {
  if (!path) return "";
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  const base = import.meta.env.BASE_URL || "./";
  const cleanBase = base.endsWith("/") ? base : `${base}/`;
  const cleanPath = path.startsWith("/") ? path.slice(1) : path;
  return `${cleanBase}${cleanPath}`;
}

export const BUILTIN_REFERENCE_PHOTOS: Record<string, ReferencePhoto> = {
  giza: {
    image: "/photos/giza.jpg",
    fallbackImage: "https://upload.wikimedia.org/wikipedia/commons/a/a0/Great_Pyramid_of_Giza.jpg",
    page: "https://commons.wikimedia.org/wiki/File:Great_Pyramid_of_Giza.jpg",
    credit: "照片：kallerna / Wikimedia Commons · CC BY-SA 3.0",
    alt: "吉萨胡夫大金字塔实景照片",
  },
  wall: {
    image: "/photos/wall.jpg",
    fallbackImage: "https://upload.wikimedia.org/wikipedia/commons/5/50/Badaling_China_Great-Wall-of-China-01.jpg",
    page: "https://commons.wikimedia.org/wiki/File:Badaling_China_Great-Wall-of-China-01.jpg",
    credit: "照片：CEphoto, Uwe Aranas / Wikimedia Commons · CC BY-SA 3.0",
    alt: "八达岭长城实景照片",
  },
  petra: {
    image: "/photos/petra.jpg",
    fallbackImage: "https://upload.wikimedia.org/wikipedia/commons/3/3f/Al_Khaznah_-_PETRA_%2834417013340%29.jpg",
    page: "https://commons.wikimedia.org/wiki/File:Al_Khaznah_-_PETRA_(34417013340).jpg",
    credit: "照片：ali keke / Wikimedia Commons · Public domain",
    alt: "佩特拉玫瑰色砂岩峡谷与卡兹尼神殿全景实景照片",
  },
  colosseum: {
    image: "/photos/colosseum.jpg",
    fallbackImage: "https://upload.wikimedia.org/wikipedia/commons/5/53/Colosseum_in_Rome%2C_Italy_-_April_2007.jpg",
    page: "https://commons.wikimedia.org/wiki/File:Colosseum_in_Rome,_Italy_-_April_2007.jpg",
    credit: "照片：Diliff / Wikimedia Commons · CC BY-SA 2.5",
    alt: "罗马斗兽场全景外观实景照片",
  },
  chichen: {
    image: "/photos/chichen.jpg",
    fallbackImage: "https://upload.wikimedia.org/wikipedia/commons/4/4d/El_Castillo_Stitch_2008_Edit_2.jpg",
    page: "https://commons.wikimedia.org/wiki/File:El_Castillo_Stitch_2008_Edit_2.jpg",
    credit: "照片：Fcb981 / Wikimedia Commons · CC BY-SA 3.0",
    alt: "奇琴伊察库库尔坎金字塔实景照片",
  },
  machu: {
    image: "/photos/machu.jpg",
    fallbackImage: "https://upload.wikimedia.org/wikipedia/commons/2/21/Machu_Picchu_with_Huayna_Picchu_P%C3%A9rou_%287%29.jpg",
    page: "https://commons.wikimedia.org/wiki/File:Machu_Picchu_with_Huayna_Picchu_P%C3%A9rou_(7).jpg",
    credit: "照片：Pierre Andre Leclercq / Wikimedia Commons · CC BY-SA 4.0",
    alt: "马丘比丘与瓦伊纳比丘全景实景照片",
  },
  taj: {
    image: "/photos/taj.jpg",
    fallbackImage: "https://upload.wikimedia.org/wikipedia/commons/1/1d/Taj_Mahal_%28Edited%29.jpeg",
    page: "https://commons.wikimedia.org/wiki/File:Taj_Mahal_(Edited).jpeg",
    credit: "照片：Yann / Jim Carter / Wikimedia Commons · CC BY-SA 4.0",
    alt: "泰姬陵正面中轴水系与宣礼塔实景照片",
  },
  christ: {
    image: "/photos/christ.jpg",
    fallbackImage: "https://upload.wikimedia.org/wikipedia/commons/a/aa/Christ_the_Redeemer-%28Corcovado%29_front_view.jpg",
    page: "https://commons.wikimedia.org/wiki/File:Christ_the_Redeemer-(Corcovado)_front_view.jpg",
    credit: "照片：Artyominc / Wikimedia Commons · CC BY-SA 3.0",
    alt: "里约热内卢科尔科瓦多山基督像正面实景照片",
  },
  pentagon: {
    image: "/photos/pentagon.jpg",
    fallbackImage: "https://upload.wikimedia.org/wikipedia/commons/b/bf/The_Pentagon%2C_Headquarters_of_the_US_Department_of_Defense.jpg",
    page: "https://commons.wikimedia.org/wiki/File:The_Pentagon,_Headquarters_of_the_US_Department_of_Defense.jpg",
    credit: "照片：Touch Of Light / Wikimedia Commons · CC BY-SA 4.0",
    alt: "美国五角大楼鸟瞰实景照片",
  },
  fast: {
    image: "/photos/fast.jpg",
    fallbackImage: "https://upload.wikimedia.org/wikipedia/commons/d/d1/202508_FAST_%28Five-hundred-meter_Aperture_Spherical_radio_Telescope%29.jpg",
    page: "https://commons.wikimedia.org/wiki/File:202508_FAST_(Five-hundred-meter_Aperture_Spherical_radio_Telescope).jpg",
    credit: "照片：SCJiang / Wikimedia Commons · CC BY-SA 4.0",
    alt: "中国天眼 FAST 500米口径球面射电望远镜实景照片",
  },
  burj: {
    image: "/photos/burj.jpg",
    fallbackImage: "https://upload.wikimedia.org/wikipedia/commons/8/8f/Dubai%2C_United_Arab_Emirates_%28Unsplash_suv4vuJsH6g%29.jpg",
    page: "https://commons.wikimedia.org/wiki/File:Dubai,_United_Arab_Emirates_(Unsplash_suv4vuJsH6g).jpg",
    credit: "照片：Caleb Whiting / Wikimedia Commons · CC0",
    alt: "迪拜哈利法塔与迪拜市中心及人工湖全景实景照片",
  },
  apple: {
    image: "/photos/apple.jpg",
    fallbackImage: "https://upload.wikimedia.org/wikipedia/commons/5/5a/Aerial_view_of_Apple_Park_dllu.jpg",
    page: "https://commons.wikimedia.org/wiki/File:Aerial_view_of_Apple_Park_dllu.jpg",
    credit: "照片：Daniel Lu (dllu) / Wikimedia Commons · CC BY-SA 4.0",
    alt: "苹果总部 Apple Park 飞船环形园区鸟瞰实景照片",
  },
  sydney: {
    image: "/photos/sydney.jpg",
    fallbackImage: "https://upload.wikimedia.org/wikipedia/commons/e/e1/Sydney_Opera_House_2026.jpg",
    page: "https://commons.wikimedia.org/wiki/File:Sydney_Opera_House_2026.jpg",
    credit: "照片：BAVhah / Wikimedia Commons · CC BY-SA 4.0",
    alt: "悉尼歌剧院贝尼朗角贝壳风帆全景实景照片",
  },
  globalcenter: {
    image: "/photos/globalcenter.jpg",
    fallbackImage: "https://upload.wikimedia.org/wikipedia/commons/thumb/a/a6/Chengdu_Global_Center.jpg/1280px-Chengdu_Global_Center.jpg",
    page: "https://commons.wikimedia.org/wiki/File:Chengdu_Global_Center.jpg",
    credit: "照片：FMoo / Wikimedia Commons · CC0",
    alt: "成都新世纪环球中心三折面外倾幕墙与五层波浪飞檐实景照片",
  },
  hzmb: {
    image: "/photos/hzmb.jpg",
    fallbackImage: "https://upload.wikimedia.org/wikipedia/commons/thumb/8/8f/Artificial_island_of_HK-Zhuhai-MO_Bridge_20180723.jpg/1280px-Artificial_island_of_HK-Zhuhai-MO_Bridge_20180723.jpg",
    page: "https://commons.wikimedia.org/wiki/File:Artificial_island_of_HK-Zhuhai-MO_Bridge_20180723.jpg",
    credit: "照片：Wpcpey / Wikimedia Commons · CC BY-SA 4.0",
    alt: "港珠澳大桥东人工岛与沉管隧道入口俯瞰实景照片",
  },
  goldengate: {
    image: "/photos/goldengate.jpg",
    fallbackImage: "https://upload.wikimedia.org/wikipedia/commons/c/c7/Golden_Gate_Bridge_as_seen_from_Marshall%E2%80%99s_Beach%2C_March_2018.jpg",
    page: "https://commons.wikimedia.org/wiki/File:Golden_Gate_Bridge_as_seen_from_Marshall%E2%80%99s_Beach,_March_2018.jpg",
    credit: "照片：Frank Schulenburg / Wikimedia Commons · CC BY-SA 4.0",
    alt: "旧金山金门大桥国际橘双塔与悬索实景照片",
  },
  svalbard: {
    image: "/photos/svalbard.jpg",
    fallbackImage: "https://upload.wikimedia.org/wikipedia/commons/thumb/2/2c/Svalbard_seed_vault.jpg/1920px-Svalbard_seed_vault.jpg",
    page: "https://commons.wikimedia.org/wiki/File:Svalbard_seed_vault.jpg",
    credit: "照片：Einar Jørgen Haraldseid / Wikimedia Commons · CC BY-SA 2.0",
    alt: "斯瓦尔巴全球种子库极地斜向混凝土棱柱与《永久回响》艺术装置全景实景照片 (Svalbard Seed Vault)",
  },
  liberty: {
    image: "/photos/liberty.jpg",
    fallbackImage: "https://upload.wikimedia.org/wikipedia/commons/6/6b/Liberty_Island_photo_Don_Ramey_Logan.jpg",
    page: "https://commons.wikimedia.org/wiki/File:Liberty_Island_photo_Don_Ramey_Logan.jpg",
    credit: "照片：Don Ramey Logan / Wikimedia Commons · CC BY 4.0",
    alt: "纽约自由岛与伍德堡星形要塞及自由女神像航拍全景实景照片",
  },
  defense: {
    image: "/photos/defense.jpg",
    fallbackImage: "https://thumb.wikimedia.org/wikipedia/fr/thumb/1/10/Grande_Arche_Janvier_2023.jpeg/1280px-Grande_Arche_Janvier_2023.jpeg",
    page: "https://fr.wikipedia.org/wiki/Fichier:Grande_Arche_Janvier_2023.jpeg",
    credit: "照片：Arthur Weidmann / Wikimedia · CC BY-SA 3.0",
    alt: "巴黎拉德芳斯新凯旋门全景实景照片 (Grande Arche de la Défense)",
  },
  eiffel: {
    image: "/photos/eiffel.jpg",
    fallbackImage: "https://upload.wikimedia.org/wikipedia/commons/thumb/5/53/Eiffel_tower_from_trocadero.jpg/1280px-Eiffel_tower_from_trocadero.jpg",
    page: "https://commons.wikimedia.org/wiki/File:Eiffel_tower_from_trocadero.jpg",
    credit: "照片：NonOmnisMoriar / Wikimedia Commons · CC BY-SA 3.0",
    alt: "巴黎特罗卡德罗广场眺望埃菲尔铁塔全景实景照片",
  },
  parthenon: {
    image: "/photos/parthenon.jpg",
    fallbackImage: "https://upload.wikimedia.org/wikipedia/commons/thumb/d/da/The_Parthenon_in_Athens.jpg/1280px-The_Parthenon_in_Athens.jpg",
    page: "https://commons.wikimedia.org/wiki/File:The_Parthenon_in_Athens.jpg",
    credit: "照片：Steve Swayne / Wikimedia Commons · CC BY 2.0",
    alt: "雅典卫城帕特农神庙多立克柱廊实景照片",
  },
  futuremuseum: {
    image: "/photos/futuremuseum.jpg",
    fallbackImage: "https://upload.wikimedia.org/wikipedia/en/8/8c/Museum_of_the_future%2C_Dubai.jpeg",
    page: "https://en.wikipedia.org/wiki/File:Museum_of_the_future,_Dubai.jpeg",
    credit: "照片：Lyonerov / Wikipedia · CC BY-SA 4.0",
    alt: "迪拜未来博物馆椭圆环体、阿拉伯书法立面与绿丘台地全景实景照片",
  },
  sagrada: {
    image: "/photos/sagrada.jpg",
    fallbackImage: "https://upload.wikimedia.org/wikipedia/commons/thumb/8/87/Gaudis_Sagrada_Familia%2C_reflection.jpg/1280px-Gaudis_Sagrada_Familia%2C_reflection.jpg",
    page: "https://commons.wikimedia.org/wiki/File:Gaudis_Sagrada_Familia,_reflection.jpg",
    credit: "照片：Jesus Solana / Wikimedia Commons · CC BY 2.0",
    alt: "巴塞罗那圣家宗座圣殿诞生立面与中央塔群水池倒影全景实景照片 (Gaudí's Sagrada Família, Reflection)",
  },
  himeji: {
    image: "/photos/himeji.jpg",
    fallbackImage: "https://upload.wikimedia.org/wikipedia/commons/7/7d/Ch%C3%A2teau_de_Himeji02.jpg",
    page: "https://commons.wikimedia.org/wiki/File:Ch%C3%A2teau_de_Himeji02.jpg",
    credit: "照片：Bernard Gagnon / Wikimedia Commons · CC BY-SA 3.0",
    alt: "姬路城大天守、西小天守与扇之勾配石垣全景实景照片 (Château de Himeji)",
  },
  triomphe: {
    image: "/photos/triomphe.jpg",
    fallbackImage:
      "https://upload.wikimedia.org/wikipedia/commons/thumb/7/79/Arc_de_Triomphe%2C_Paris_21_October_2010.jpg/1280px-Arc_de_Triomphe%2C_Paris_21_October_2010.jpg",
    page: "https://commons.wikimedia.org/wiki/File:Arc_de_Triomphe,_Paris_21_October_2010.jpg",
    credit: "照片：Jiuguang Wang / Wikimedia Commons · CC BY-SA 2.0",
    alt: "巴黎戴高乐星形广场凯旋门全景实景照片 (Arc de Triomphe de l'Étoile)",
  },
  elisabeth: {
    image: "/photos/elisabeth.jpg",
    fallbackImage:
      "https://upload.wikimedia.org/wikipedia/commons/4/4e/Antarctica.belgian_station1010034.jpg",
    page: "https://commons.wikimedia.org/wiki/File:Antarctica.belgian_station1010034.jpg",
    credit: "照片：Guywets / Wikimedia Commons · CC BY-SA 3.0",
    alt: "比利时伊丽莎白公主南极站不锈钢空气动力学主体与建筑一体化光伏板实景照片 (Princess Elisabeth Antarctica)",
  },
  djenne: {
    image: "/photos/djenne.jpg",
    fallbackImage:
      "https://upload.wikimedia.org/wikipedia/commons/7/75/Djenne_great_mud_mosque.jpg",
    page: "https://commons.wikimedia.org/wiki/File:Djenne_great_mud_mosque.jpg",
    credit: "照片：Ruud Zwart / Wikimedia Commons · CC BY-SA 3.0",
    alt: "马里杰内大清真寺三座生土尖塔、棕榈木横梁与高台台阶实景照片 (Great Mosque of Djenné)",
  },
  akashi: {
    image: "/photos/akashi.jpg",
    fallbackImage:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c6/%E6%98%8E%E7%9F%B3%E6%B5%B7%E5%B3%A1%E5%A4%A7%E6%A9%8B_-_panoramio_%281%29_%28cropped%29.jpg/1280px-%E6%98%8E%E7%9F%B3%E6%B5%B7%E5%B3%A1%E5%A4%A7%E6%A9%8B_-_panoramio_%281%29_%28cropped%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
    page: "https://commons.wikimedia.org/wiki/File:%E6%98%8E%E7%9F%B3%E6%B5%B7%E5%B3%A1%E5%A4%A7%E6%A9%8B_-_panoramio_%281%29_%28cropped%29.jpg",
    credit: "照片：Wikimedia Commons 贡献者 · CC BY 3.0",
    alt: "日本神户明石海峡大桥双主塔与跨海主跨全景实景照片 (Akashi Kaikyō Bridge)",
  },
  neuschwanstein: {
    image: "/photos/neuschwanstein.jpg",
    fallbackImage:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/e/ef/Schloss_Neuschwanstein_%2845_mm%29.jpg/1280px-Schloss_Neuschwanstein_%2845_mm%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
    page: "https://commons.wikimedia.org/wiki/File:Schloss_Neuschwanstein_%2845_mm%29.jpg",
    credit: "照片：Wikimedia Commons · CC BY-SA 4.0",
    alt: "德国巴伐利亚阿尔卑斯山脊新天鹅堡白墙蓝顶尖塔群全景实景照片 (Neuschwanstein Castle)",
  },
  stonehenge: {
    image: "/photos/stonehenge.jpg",
    fallbackImage:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/3c/Stonehenge2007_07_30.jpg/1280px-Stonehenge2007_07_30.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
    page: "https://commons.wikimedia.org/wiki/File:Stonehenge2007_07_30.jpg",
    credit: "照片：Gareth Wiscombe / Wikimedia Commons · CC BY 2.0",
    alt: "英国威尔特郡索尔兹伯里平原巨石阵萨森巨石环与三石塔全景实景照片 (Stonehenge)",
  },
  alma: {
    image: "/photos/alma.jpg",
    fallbackImage:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/0e/ALMA_array_from_the_air.jpg/1280px-ALMA_array_from_the_air.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail",
    page: "https://commons.wikimedia.org/wiki/File:ALMA_array_from_the_air.jpg",
    credit: "照片：ESO / Clem & Adri Bacri-Normier / Wikimedia Commons · CC BY 4.0",
    alt: "智利阿塔卡马查南托高原 ALMA 射电望远镜阵航拍宽画幅全景实景照片 (ALMA Array from the Air)",
  },
  sphere: {
    image: "/photos/sphere.jpg",
    fallbackImage:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/67/Sphere-exosphere-on-Jan-26-2024.jpg/1280px-Sphere-exosphere-on-Jan-26-2024.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
    page: "https://commons.wikimedia.org/wiki/File:Sphere-exosphere-on-Jan-26-2024.jpg",
    credit: "照片：Wikimedia Commons · CC BY-SA 4.0",
    alt: "美国拉斯维加斯球形剧场 Exosphere 外球面 LED 发光全景实景照片 (Sphere Las Vegas)",
  },
  taipei101: {
    image: "/photos/taipei101.jpg",
    fallbackImage:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/e/ea/Taipei_Skyline_2022.06.29.jpg/1280px-Taipei_Skyline_2022.06.29.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail",
    page: "https://commons.wikimedia.org/wiki/File:Taipei_Skyline_2022.06.29.jpg",
    credit: "照片：Wikimedia Commons · CC BY-SA 4.0",
    alt: "中国台湾台北 101 完整塔身与信义区天际线宽画幅全景实景照片 (Taipei 101 Skyline)",
  },
  shard: {
    image: "/photos/shard.jpg",
    fallbackImage:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6d/Butler%27s_Wharf%2C_The_Shard%2C_City_Hall%2C_Tower_Bridge%2C_Hermitage_Community_Moorings_-_view_from_The_Thames.jpg/1280px-Butler%27s_Wharf%2C_The_Shard%2C_City_Hall%2C_Tower_Bridge%2C_Hermitage_Community_Moorings_-_view_from_The_Thames.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail",
    page: "https://commons.wikimedia.org/wiki/File:Butler%27s_Wharf%2C_The_Shard%2C_City_Hall%2C_Tower_Bridge%2C_Hermitage_Community_Moorings_-_view_from_The_Thames.jpg",
    credit: "照片：Wikimedia Commons · CC BY-SA 4.0",
    alt: "英国伦敦泰晤士河、伦敦塔桥与碎片大厦完整轮廓宽画幅全景实景照片 (The Shard & Thames Skyline)",
  },
  cntower: {
    image: "/photos/cntower.jpg",
    fallbackImage:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/83/CN_Tower_seen_from_Duncan_Street.jpg/1280px-CN_Tower_seen_from_Duncan_Street.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail",
    page: "https://commons.wikimedia.org/wiki/File:CN_Tower_seen_from_Duncan_Street.jpg",
    credit: "照片：Wikimedia Commons · CC BY-SA 4.0",
    alt: "加拿大多伦多国家电视塔 Y 形主塔身与高空观景圆盘全景实景照片 (CN Tower)",
  },
  lc39a: {
    image: "/photos/lc39a.jpg",
    fallbackImage:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/ca/Axiom-3_Launch_%28KSC-20240118-PH-CMS01_0022%29_Cropped.jpg/1280px-Axiom-3_Launch_%28KSC-20240118-PH-CMS01_0022%29_Cropped.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
    page: "https://commons.wikimedia.org/wiki/File:Axiom-3_Launch_%28KSC-20240118-PH-CMS01_0022%29_Cropped.jpg",
    credit: "照片：NASA / Wikimedia Commons · Public Domain",
    alt: "美国肯尼迪航天中心 39A 发射台火箭待发与勤务塔全景实景照片 (KSC Launch Complex 39A)",
  },
  summitcamp: {
    image: "/photos/summitcamp.jpg",
    fallbackImage:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/cc/Pwest_summit-setting-sun_h.jpg/1280px-Pwest_summit-setting-sun_h.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail",
    page: "https://commons.wikimedia.org/wiki/File:Pwest_summit-setting-sun_h.jpg",
    credit: "照片：National Science Foundation / Wikimedia Commons · Public Domain",
    alt: "格陵兰冰盖峰顶科研站极地夕阳与红色高脚主楼实景照片 (Summit Camp, Greenland)",
  },
  skytree: {
    image: "/photos/skytree.jpg",
    fallbackImage:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d9/Aerial_view_of_tokyo_skytree.jpg/1280px-Aerial_view_of_tokyo_skytree.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail",
    page: "https://commons.wikimedia.org/wiki/File:Aerial_view_of_tokyo_skytree.jpg",
    credit: "照片：Wikimedia Commons · CC BY-SA 4.0",
    alt: "日本东京晴空塔 634 米完整塔身与隅田川航拍宽画幅全景实景照片 (Aerial View of Tokyo Skytree)",
  },
  millau: {
    image: "/photos/millau.jpg",
    fallbackImage:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/e/ed/Creissels_et_Viaduct_de_Millau.jpg/1280px-Creissels_et_Viaduct_de_Millau.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail",
    page: "https://commons.wikimedia.org/wiki/File:Creissels_et_Viaduct_de_Millau.jpg",
    credit: "照片：Stefan Krause, Germany / Wikimedia Commons · CC BY-SA 3.0",
    alt: "法国阿韦龙省塔恩河谷米约高架桥 7 座索塔与晨雾全景实景照片 (Millau Viaduct)",
  },
  towerbridge: {
    image: "/photos/towerbridge.jpg",
    fallbackImage:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e3/London%2C_Tower_Bridge_--_2016_--_4787.jpg/1280px-London%2C_Tower_Bridge_--_2016_--_4787.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail",
    page: "https://commons.wikimedia.org/wiki/File:London,_Tower_Bridge_--_2016_--_4787.jpg",
    credit: "照片：Dietmar Rabich / Wikimedia Commons · CC BY-SA 4.0",
    alt: "英国伦敦泰晤士河伦敦塔桥维多利亚哥特双塔与蓝色悬索桥全景实景照片 (Tower Bridge, London)",
  },
  marinabaysands: {
    image: "/photos/marinabaysands.jpg",
    fallbackImage:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f9/Marina_Bay_Sands_in_the_evening_-_20101120.jpg/1280px-Marina_Bay_Sands_in_the_evening_-_20101120.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail",
    page: "https://commons.wikimedia.org/wiki/File:Marina_Bay_Sands_in_the_evening_-_20101120.jpg",
    credit: "照片：Someformofhuman / Wikimedia Commons · CC BY-SA 3.0",
    alt: "新加坡滨海湾金沙三座微倾塔楼与 340 米船形空中花园宽画幅全景实景照片 (Marina Bay Sands, Singapore)",
  },
  moai: {
    image: "/photos/moai.jpg",
    fallbackImage:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/5f/Ahu_Tongariki_01.jpg/1280px-Ahu_Tongariki_01.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail",
    page: "https://commons.wikimedia.org/wiki/File:Ahu_Tongariki_01.jpg",
    credit: "照片：LBM1948 / Wikimedia Commons · CC BY-SA 4.0",
    alt: "智利复活节岛阿胡通加里基 15 座摩艾石像群与南太平洋海岸全景实景照片 (Ahu Tongariki, Easter Island)",
  },
  stbasil: {
    image: "/photos/stbasil.jpg",
    fallbackImage:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/85/Saint_Basil%27s_Cathedral_and_the_Red_Square.jpg/1280px-Saint_Basil%27s_Cathedral_and_the_Red_Square.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail",
    page: "https://commons.wikimedia.org/wiki/File:Saint_Basil%27s_Cathedral_and_the_Red_Square.jpg",
    credit: "照片：U.S. Department of State / Wikimedia Commons · Public domain",
    alt: "俄罗斯莫斯科红场圣瓦西里大教堂九座彩色洋葱头穹顶与克里姆林宫全景实景照片 (Saint Basil's Cathedral, Red Square)",
  },
  kansai: {
    image: "/photos/kansai.jpg",
    fallbackImage:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/56/%E9%96%A2%E8%A5%BF%E5%9B%BD%E9%9A%9B%E7%A9%BA%E6%B8%AF%E5%85%A8%E4%BD%93%E5%86%99%E7%9C%9F20220811.jpg/1280px-%E9%96%A2%E8%A5%BF%E5%9B%BD%E9%9A%9B%E7%A9%BA%E6%B8%AF%E5%85%A8%E4%BD%93%E5%86%99%E7%9C%9F20220811.jpg",
    page: "https://commons.wikimedia.org/wiki/File:%E9%96%A2%E8%A5%BF%E5%9B%BD%E9%9A%9B%E7%A9%BA%E6%B8%AF%E5%85%A8%E4%BD%93%E5%86%99%E7%9C%9F20220811.jpg",
    credit: "照片：Ankou1192 / Wikimedia Commons · CC BY-SA 4.0",
    alt: "日本大阪湾关西国际机场两座人工岛、双跑道、1.7 公里 1 号航站楼与跨海联络桥宽画幅航拍实景照片 (Kansai International Airport)",
  },
  merdeka118: {
    image: "/photos/merdeka118.jpg",
    fallbackImage:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/47/KL_Tower_outlooking_Merdeka_118_20230710_%2853331134637%29.jpg/1280px-KL_Tower_outlooking_Merdeka_118_20230710_%2853331134637%29.jpg",
    page: "https://commons.wikimedia.org/wiki/File:KL_Tower_outlooking_Merdeka_118_20230710_(53331134637).jpg",
    credit: "照片：Takeshi Aida / Wikimedia Commons · CC BY-SA 2.0",
    alt: "马来西亚吉隆坡默迪卡 118（Merdeka 118）678.9 米多面体玻璃摩天大楼与城市天际线宽画幅全景实景照片",
  },
  angkorwat: {
    image: "/photos/angkorwat.jpg",
    fallbackImage:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/41/Angkor_Wat.jpg/1280px-Angkor_Wat.jpg",
    page: "https://commons.wikimedia.org/wiki/File:Angkor_Wat.jpg",
    credit: "照片：Bjørn Christian Tørrissen / Wikimedia Commons · CC BY-SA 4.0",
    alt: "柬埔寨暹粒吴哥窟五座莲花苞尖塔与莲花池水中倒影宽画幅全景实景照片 (Angkor Wat, Cambodia)",
  },
  potala: {
    image: "/photos/potala.jpg",
    fallbackImage:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/91/Potala_Palace_in_Lhasa%2C_Tibet.jpg/1280px-Potala_Palace_in_Lhasa%2C_Tibet.jpg",
    page: "https://commons.wikimedia.org/wiki/File:Potala_Palace_in_Lhasa,_Tibet.jpg",
    credit: "照片：Jan Kranendonk / Wikimedia Commons · CC BY-SA 4.0",
    alt: "中国西藏拉萨红山布达拉宫白宫、红宫、之字形石阶与鎏金顶建筑群宽画幅实景照片 (Potala Palace, Lhasa)",
  },
  burjalarab: {
    image: "/photos/burjalarab.jpg",
    fallbackImage:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/5b/Burj_Al_Arab_and_the_beach_%28Pexels_823696%29.jpg/1280px-Burj_Al_Arab_and_the_beach_%28Pexels_823696%29.jpg",
    page: "https://commons.wikimedia.org/wiki/File:Burj_Al_Arab_and_the_beach_(Pexels_823696).jpg",
    credit: "照片：Aleksandar Pasaric / Wikimedia Commons · CC0",
    alt: "阿联酋迪拜朱美拉海滩与独立人工岛上的 321 米迪拜帆船酒店宽画幅滨海全景实景照片 (Burj Al Arab, Dubai)",
  },
  goryokaku: {
    image: "/photos/goryokaku.jpg",
    fallbackImage:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d5/Hakodate_Goryokaku_Panorama_1.JPG/1280px-Hakodate_Goryokaku_Panorama_1.JPG",
    page: "https://commons.wikimedia.org/wiki/File:Hakodate_Goryokaku_Panorama_1.JPG",
    credit: "照片：Keihin nike / Wikimedia Commons · CC BY-SA 3.0",
    alt: "日本北海道函馆五棱郭五角星形棱堡、半月堡、双木桥与中央箱馆奉行所全景实景照片 (Goryōkaku, Hakodate)",
  },
  bourtange: {
    image: "/photos/bourtange.jpg",
    fallbackImage:
      "https://upload.wikimedia.org/wikipedia/commons/thumb/0/00/Luchtfoto_bourtange.jpg/1280px-Luchtfoto_bourtange.jpg",
    page: "https://commons.wikimedia.org/wiki/File:Luchtfoto_bourtange.jpg",
    credit: "照片：Gebruiker:Bourtange / Wikimedia Commons · CC BY-SA 3.0",
    alt: "荷兰格罗宁根省布尔唐厄要塞多层嵌套星形护城河、皇冠外堡、红瓦村落与高杆风车航拍实景照片 (Fort Bourtange, Netherlands)",
  },
  avengerstower: {
    image: "/photos/avengerstower.jpg",
    fallbackImage:
      "https://www.fancypantshomes.com/wp-content/uploads/2020/10/Avengers_Tower_on_screen.jpg",
    page: "https://www.fancypantshomes.com/movie-homes/the-real-avengers-tower-on-the-nyc-skyline/",
    credit: "影视原型图：Avengers Tower · Marvel Studios (MCU)",
    alt: "漫威电影宇宙中矗立于纽约曼哈顿天际线的复仇者大厦（Avengers Tower）影视原型图",
  },
};

export const REFERENCE_PHOTOS: Record<string, ReferencePhoto> = {
  ...PACK_REFERENCE_PHOTOS,
  ...BUILTIN_REFERENCE_PHOTOS,
};

export function getReferencePhoto(id: string): ReferencePhoto | undefined {
  return REFERENCE_PHOTOS[id];
}
