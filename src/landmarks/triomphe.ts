import * as THREE from "three";
import { mapped, type SurfaceKit } from "../surfaces";
import { box, cyl, extrudeY, partialRing, stone } from "./_shared";

/** 合批几何累加器：将大量重复装饰构件合并为极少数 Draw Call */
class BatchBuilder {
  private positions: number[] = [];
  private normals: number[] = [];
  private uvs: number[] = [];
  private indices: number[] = [];

  private static readonly UNIT_BOX = new THREE.BoxGeometry(1, 1, 1);
  private static readonly V = new THREE.Vector3();
  private static readonly N = new THREE.Vector3();
  private static readonly M = new THREE.Matrix4();
  private static readonly NM = new THREE.Matrix3();
  private static readonly Q = new THREE.Quaternion();
  private static readonly P = new THREE.Vector3();
  private static readonly S = new THREE.Vector3(1, 1, 1);

  addGeometry(geo: THREE.BufferGeometry, matrix: THREE.Matrix4) {
    const posAttr = geo.getAttribute("position") as THREE.BufferAttribute;
    const normAttr = geo.getAttribute("normal") as THREE.BufferAttribute | undefined;
    const uvAttr = geo.getAttribute("uv") as THREE.BufferAttribute | undefined;
    const idxAttr = geo.getIndex();

    const offset = this.positions.length / 3;
    const v = BatchBuilder.V;
    const n = BatchBuilder.N;
    const nm = BatchBuilder.NM.getNormalMatrix(matrix);

    for (let i = 0; i < posAttr.count; i++) {
      v.fromBufferAttribute(posAttr, i).applyMatrix4(matrix);
      this.positions.push(v.x, v.y, v.z);

      if (normAttr) {
        n.fromBufferAttribute(normAttr, i).applyMatrix3(nm).normalize();
      } else {
        n.set(0, 1, 0);
      }
      this.normals.push(n.x, n.y, n.z);

      if (uvAttr) {
        this.uvs.push(uvAttr.getX(i), uvAttr.getY(i));
      } else {
        this.uvs.push(0, 0);
      }
    }

    if (idxAttr) {
      for (let i = 0; i < idxAttr.count; i++) {
        this.indices.push(offset + idxAttr.getX(i));
      }
    } else {
      for (let i = 0; i < posAttr.count; i++) {
        this.indices.push(offset + i);
      }
    }
  }

  addBoxMatrix(matrix: THREE.Matrix4, sx: number, sy: number, sz: number) {
    const scaled = BatchBuilder.M.copy(matrix).multiply(
      new THREE.Matrix4().makeScale(sx, sy, sz),
    );
    this.addGeometry(BatchBuilder.UNIT_BOX, scaled);
  }

  addBox(cx: number, cy: number, cz: number, sx: number, sy: number, sz: number) {
    BatchBuilder.P.set(cx, cy, cz);
    BatchBuilder.Q.identity();
    BatchBuilder.S.set(sx, sy, sz);
    const m = BatchBuilder.M.compose(BatchBuilder.P, BatchBuilder.Q, BatchBuilder.S);
    this.addGeometry(BatchBuilder.UNIT_BOX, m);
  }

  toGeometry(): THREE.BufferGeometry {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(this.positions, 3));
    geo.setAttribute("normal", new THREE.Float32BufferAttribute(this.normals, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(this.uvs, 2));
    geo.setIndex(this.indices);
    return geo;
  }

  get empty(): boolean {
    return this.positions.length === 0;
  }
}

function makeCanvas(w: number, h: number): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } | null {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  return { canvas, ctx };
}

function makeEtoilePlazaTexture(): THREE.CanvasTexture | null {
  const created = makeCanvas(1024, 1024);
  if (!created) return null;
  const { canvas, ctx } = created;
  const cx = 512;
  const cy = 512;

  ctx.fillStyle = "#6c675f";
  ctx.fillRect(0, 0, 1024, 1024);

  // 12 道星形广场放射花岗岩楔形拼接（对应戴高乐广场 12 条林荫大道）
  for (let i = 0; i < 24; i++) {
    const a0 = (i / 24) * Math.PI * 2 - Math.PI / 24;
    const a1 = ((i + 1) / 24) * Math.PI * 2 - Math.PI / 24;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, 480, a0, a1);
    ctx.closePath();
    ctx.fillStyle = i % 2 === 0 ? "#858077" : "#6b665e";
    ctx.fill();
  }

  // 同心圆环斑岩镶边与中心凯旋门基台投影框
  for (const [r, w, col] of [
    [486, 8, "#56514b"],
    [455, 4, "#9d978c"],
    [350, 3, "#5a554e"],
    [225, 3, "#969084"],
  ] as [number, number, string][]) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.lineWidth = w;
    ctx.strokeStyle = col;
    ctx.stroke();
  }

  // 精细花岗岩颗粒噪点
  for (let i = 0; i < 4800; i++) {
    const px = ((i * 7919) % 1024);
    const py = ((i * 104729) % 1024);
    ctx.fillStyle = i % 3 === 0 ? "rgba(255,250,240,0.06)" : "rgba(25,22,18,0.08)";
    ctx.fillRect(px, py, 2, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function makeGreekMeanderTexture(): THREE.CanvasTexture | null {
  const created = makeCanvas(512, 128);
  if (!created) return null;
  const { canvas, ctx } = created;

  ctx.fillStyle = "#e7dcc8";
  ctx.fillRect(0, 0, 512, 128);

  // 上下凹槽线
  ctx.fillStyle = "#b0a189";
  ctx.fillRect(0, 8, 512, 8);
  ctx.fillRect(0, 112, 512, 8);

  // 经典回字纹连续浮雕凹凸（4 组无缝循环）
  ctx.strokeStyle = "#8a7a62";
  ctx.lineWidth = 11;
  ctx.lineCap = "square";
  const unit = 128;
  for (let i = 0; i < 4; i++) {
    const ox = i * unit;
    ctx.beginPath();
    ctx.moveTo(ox + 6, 100);
    ctx.lineTo(ox + 6, 28);
    ctx.lineTo(ox + 92, 28);
    ctx.lineTo(ox + 92, 82);
    ctx.lineTo(ox + 44, 82);
    ctx.lineTo(ox + 44, 54);
    ctx.lineTo(ox + 68, 54);
    ctx.moveTo(ox + 26, 100);
    ctx.lineTo(ox + 122, 100);
    ctx.lineTo(ox + 122, 28);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = 8;
  return tex;
}

function makeArmyFriezeTexture(): THREE.CanvasTexture | null {
  const created = makeCanvas(1024, 128);
  if (!created) return null;
  const { canvas, ctx } = created;

  // 新古典浅浮雕底面微阴影渐变（仿造石灰岩自然采光漫反射）
  const bg = ctx.createLinearGradient(0, 0, 0, 128);
  bg.addColorStop(0, "#8f816d");
  bg.addColorStop(0.18, "#bfb29d");
  bg.addColorStop(0.85, "#cfc3af");
  bg.addColorStop(1, "#958671");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1024, 128);

  ctx.fillStyle = "#796c59";
  ctx.fillRect(0, 0, 1024, 7);
  ctx.fillRect(0, 121, 1024, 7);

  // 密集交叠的大军出征/凯旋群像浅浮雕（无栅栏感，呈现连绵起伏石雕）
  for (let i = 0; i < 86; i++) {
    const x = i * 12 + 3;
    const seed = (i * 53 + 17) % 19;
    const isRider = i % 7 === 3;
    const h = isRider ? 84 : 64 + (seed % 5) * 4;
    const topY = 115 - h;

    // 柔和右侧投影
    ctx.fillStyle = "rgba(92, 80, 64, 0.55)";
    ctx.beginPath();
    ctx.ellipse(x + 6, topY + h * 0.56, isRider ? 9 : 6, h * 0.44, 0, 0, Math.PI * 2);
    ctx.fill();

    // 衣褶与躯干石雕高光
    ctx.fillStyle = "#efe6d6";
    ctx.beginPath();
    ctx.ellipse(x + 4, topY + h * 0.58, isRider ? 7.5 : 4.8, h * 0.4, (seed % 3 - 1) * 0.1, 0, Math.PI * 2);
    ctx.fill();

    // 头部与头盔
    ctx.fillStyle = "#f5eee0";
    ctx.beginPath();
    ctx.arc(x + 3.5, topY + 7, 4.1, 0, Math.PI * 2);
    ctx.fill();

    // 古典圆盾、飘扬披风与长矛军旗
    if (i % 5 === 0) {
      ctx.fillStyle = "#e6dac6";
      ctx.beginPath();
      ctx.arc(x + 1, topY + 34, 8, 0, Math.PI * 2);
      ctx.fill();
    }
    if (i % 6 === 2) {
      ctx.strokeStyle = "#f4ecdd";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x + 6, topY + 26);
      ctx.lineTo(x + 13, topY - 2);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = 8;
  return tex;
}

function makeBasReliefPanelTexture(): THREE.CanvasTexture | null {
  const created = makeCanvas(768, 384);
  if (!created) return null;
  const { canvas, ctx } = created;

  // 新古典历史浅浮雕凹槽石灰岩底面
  const bg = ctx.createLinearGradient(0, 0, 0, 384);
  bg.addColorStop(0, "#9d8e78");
  bg.addColorStop(0.22, "#c8bba6");
  bg.addColorStop(0.85, "#d8cdba");
  bg.addColorStop(1, "#9a8b75");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 768, 384);

  // 古典叙事构图：中央指挥将领/凯旋战车 + 两侧交叠军阵与飞翔胜利天使
  for (let i = 0; i < 24; i++) {
    const cx = 36 + i * 30 + ((i * 7) % 11) - 5;
    const isHero = i === 11 || i === 12;
    const isSeated = i % 5 === 2;
    const figH = isHero ? 238 : isSeated ? 165 : 195 + ((i * 13) % 30);
    const baseY = 358;
    const topY = baseY - figH;

    // 浮雕暗影烘托
    ctx.fillStyle = "rgba(86, 75, 60, 0.58)";
    ctx.beginPath();
    ctx.ellipse(cx + 6, topY + figH * 0.55, isHero ? 20 : 15, figH * 0.45, 0.06, 0, Math.PI * 2);
    ctx.fill();

    // 古典长袍/铠甲躯干与动态褶皱
    ctx.fillStyle = isHero ? "#f8f2e6" : "#ede3d1";
    ctx.beginPath();
    ctx.ellipse(cx, topY + figH * 0.56, isHero ? 18 : 13, figH * 0.42, (i % 3 - 1) * 0.14, 0, Math.PI * 2);
    ctx.fill();

    // 侧首/头盔高光
    ctx.fillStyle = "#f7f0e3";
    ctx.beginPath();
    ctx.arc(cx - 2, topY + 18, isHero ? 14 : 11, 0, Math.PI * 2);
    ctx.fill();

    // 斜持长矛、旗帜与展开弧形风衣
    if (i % 4 === 1) {
      ctx.strokeStyle = "#f4ebdc";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(cx - 12, topY + 62);
      ctx.lineTo(cx + 34, topY - 12);
      ctx.stroke();
    }
    if (i === 10 || i === 13) {
      ctx.fillStyle = "#efe5d4";
      ctx.beginPath();
      ctx.moveTo(cx, topY + 40);
      ctx.quadraticCurveTo(cx + (i === 10 ? -42 : 42), topY + 10, cx + (i === 10 ? -56 : 56), topY + 75);
      ctx.lineTo(cx, topY + 95);
      ctx.closePath();
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function makeInscriptionsTexture(): THREE.CanvasTexture | null {
  const created = makeCanvas(512, 1024);
  if (!created) return null;
  const { canvas, ctx } = created;

  ctx.fillStyle = "#e6dbc8";
  ctx.fillRect(0, 0, 512, 1024);

  // 古典双框分隔线
  ctx.strokeStyle = "#b5a68e";
  ctx.lineWidth = 4;
  ctx.strokeRect(18, 22, 476, 980);
  ctx.beginPath();
  ctx.moveTo(256, 22);
  ctx.lineTo(256, 1002);
  ctx.stroke();

  const leftCol = [
    "VALMY", "JEMAPPES", "FLEURUS", "MONTENOTTE", "LODI", "CASTIGLIONE",
    "ARCOLE", "RIVOLI", "PYRAMIDES", "ABOUKIR", "MARENGO", "HOHENLINDEN",
    "ULM", "AUSTERLITZ", "JENA", "EYLAU", "FRIEDLAND", "WAGRAM",
    "MOSKOWA", "LUTZEN", "BAUTZEN", "DRESDE", "MONTMIRAIL", "LIGNY",
  ];
  const rightCol = [
    "KELLERMANN", "DUMOURIEZ", "JOURDAN", "HOCHE", "MOREAU", "KLEBER",
    "DESAIX", "MASSENA", "AUGEREAU", "BERTHIER", "LANNES", "DAVOUT",
    "MURAT", "NEY", "SOULT", "BESSIERES", "MORTIER", "SUCHET",
    "MACDONALD", "OUDINOT", "VICTOR", "GROUCHY", "LASALLE", "DUMAS",
  ];

  ctx.fillStyle = "#5c5141";
  ctx.font = "bold 20px Georgia, 'Times New Roman', serif";
  ctx.textAlign = "center";

  for (let i = 0; i < leftCol.length; i++) {
    const y = 66 + i * 39;
    ctx.fillText(leftCol[i], 136, y);
    ctx.fillText(rightCol[i], 376, y);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function makeTombSlabTexture(): THREE.CanvasTexture | null {
  const created = makeCanvas(512, 768);
  if (!created) return null;
  const { canvas, ctx } = created;

  // 深色洛林花岗岩与青铜镌刻墓碑面
  ctx.fillStyle = "#2d2a27";
  ctx.fillRect(0, 0, 512, 768);

  ctx.strokeStyle = "#b59142";
  ctx.lineWidth = 10;
  ctx.strokeRect(24, 24, 464, 720);
  ctx.lineWidth = 3;
  ctx.strokeRect(42, 42, 428, 684);

  ctx.fillStyle = "#d9b963";
  ctx.textAlign = "center";
  ctx.font = "bold 28px Georgia, serif";
  const lines = ["ICI REPOSE", "UN SOLDAT", "FRANÇAIS", "MORT POUR", "LA PATRIE", "1914 - 1918"];
  lines.forEach((line, idx) => {
    ctx.fillText(line, 256, 250 + idx * 64);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/** 构造在 (Z, Y) 截面挖空半圆小拱门的双联桥墩截面：x_shape = z, y_shape = h */
function buildLowerPierGeo(
  depthZ: number,
  heightY: number,
  extrudeX: number,
  transRadius: number,
  transSpring: number,
): THREE.BufferGeometry {
  const hz = depthZ / 2;
  const shape = new THREE.Shape();
  shape.moveTo(-hz, 0);
  shape.lineTo(-transRadius, 0);
  shape.lineTo(-transRadius, transSpring);
  shape.absarc(0, transSpring, transRadius, Math.PI, 0, true);
  shape.lineTo(transRadius, 0);
  shape.lineTo(hz, 0);
  shape.lineTo(hz, heightY);
  shape.lineTo(-hz, heightY);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: extrudeX,
    bevelEnabled: false,
    curveSegments: 32,
  });
  geo.translate(0, 0, -extrudeX / 2);
  // 绕 Y 轴顺/逆时针旋转 90° 使 Extrude 方向对齐 +X，截面 X 轴对应世界 Z
  geo.rotateY(Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

/** 构造在 (X, Y) 截面挖空主大拱门の上层拱肩块：x_shape = x, y_shape = h - mainSpring */
function buildUpperArchSpandrelGeo(
  totalWidthX: number,
  heightSpanY: number,
  depthZ: number,
  mainRadius: number,
): THREE.BufferGeometry {
  const hx = totalWidthX / 2;
  const shape = new THREE.Shape();
  shape.moveTo(-hx, 0);
  shape.lineTo(-mainRadius, 0);
  shape.absarc(0, 0, mainRadius, Math.PI, 0, true);
  shape.lineTo(mainRadius, 0);
  shape.lineTo(hx, 0);
  shape.lineTo(hx, heightSpanY);
  shape.lineTo(-hx, heightSpanY);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: depthZ,
    bevelEnabled: false,
    curveSegments: 40,
  });
  geo.translate(0, 0, -depthZ / 2);
  geo.computeVertexNormals();
  return geo;
}

/** 构造半圆形拱门线脚环 (Archivolt) */
function buildArchivoltGeo(
  innerR: number,
  outerR: number,
  thickness: number,
  curveSegments = 36,
): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.absarc(0, 0, outerR, 0, Math.PI, false);
  shape.lineTo(-innerR, 0);
  shape.absarc(0, 0, innerR, Math.PI, 0, true);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: false,
    curveSegments,
  });
  geo.translate(0, 0, -thickness / 2);
  geo.computeVertexNormals();
  return geo;
}

/** 构造梯形拱顶楔石 (Keystone Console) */
function buildKeystoneGeo(topW: number, botW: number, h: number, d: number): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-botW / 2, -h / 2);
  shape.lineTo(botW / 2, -h / 2);
  shape.lineTo(topW / 2, h / 2);
  shape.lineTo(-topW / 2, h / 2);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false });
  geo.translate(0, 0, -d / 2);
  geo.computeVertexNormals();
  return geo;
}

/** 构造雕塑用的展翅石雕羽翼轮廓 (Feathered Stone Wing) */
function buildCurvedWingGeo(span: number, chord: number, thickness: number): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(0, chord * 0.16);
  s.lineTo(span * 0.42, chord * 0.36);
  s.lineTo(span * 0.88, chord * 0.24);
  s.lineTo(span, chord * 0.04);
  s.lineTo(span * 0.82, -chord * 0.12);
  s.lineTo(span * 0.68, -chord * 0.04);
  s.lineTo(span * 0.56, -chord * 0.26);
  s.lineTo(span * 0.36, -chord * 0.18);
  s.lineTo(span * 0.24, -chord * 0.36);
  s.lineTo(0, -chord * 0.28);
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, { depth: thickness, bevelEnabled: false });
  geo.translate(0, 0, -thickness / 2);
  geo.computeVertexNormals();
  return geo;
}

export function createArcDeTriomphe(kit: SurfaceKit): THREE.Group {
  const root = new THREE.Group();
  root.name = "triomphe";

  // ── 材质定义与昼夜切换追踪 ──────────────────────────────────
  const swapEntries: { mesh: THREE.Mesh; day: THREE.Material; night: THREE.Material }[] = [];
  const registerSwap = (mesh: THREE.Mesh, day: THREE.Material, night: THREE.Material) => {
    swapEntries.push({ mesh, day, night });
  };

  // 巴黎卢泰西亚暖乳白石灰岩（Pierre de Lutèce）
  const stoneMainDay = mapped(kit.tura, {
    color: 0xf4ecde,
    roughness: 0.85,
    bumpScale: 0.14,
    metersPerTile: 7.0,
  });
  const stoneMainNight = mapped(kit.tura, {
    color: 0xf6d8ac,
    roughness: 0.72,
    bumpScale: 0.14,
    metersPerTile: 7.0,
  });
  stoneMainNight.emissive = new THREE.Color(0x9c6222);
  stoneMainNight.emissiveIntensity = 0.24;

  // 檐口、拱卷线脚、壁柱、顶冠亮奶油色石材
  const stoneTrimDay = mapped(kit.tura, {
    color: 0xf9f3e6,
    roughness: 0.82,
    bumpScale: 0.1,
    metersPerTile: 6.0,
  });
  const stoneTrimNight = mapped(kit.tura, {
    color: 0xffdfaf,
    roughness: 0.68,
    bumpScale: 0.1,
    metersPerTile: 6.0,
  });
  stoneTrimNight.emissive = new THREE.Color(0xb2732d);
  stoneTrimNight.emissiveIntensity = 0.28;

  // 高/浅浮雕及 30 面盾牌精细浅色石材
  const stoneReliefDay = stone(0xf7efe0, 0.78, 0.04);
  const stoneReliefNight = new THREE.MeshStandardMaterial({
    color: 0xffe6bd,
    roughness: 0.65,
    metalness: 0.05,
    emissive: 0xc28338,
    emissiveIntensity: 0.34,
  });

  // 藻井深凹槽与浮雕背景阴影石材
  const stoneRecessDay = stone(0xb9ac99, 0.92, 0.02);
  const stoneRecessNight = new THREE.MeshStandardMaterial({
    color: 0xd9a86c,
    roughness: 0.82,
    metalness: 0.03,
    emissive: 0x8f561a,
    emissiveIntensity: 0.26,
  });

  const graniteDark = mapped(kit.machu, {
    color: 0x7c776e,
    roughness: 0.92,
    bumpScale: 0.16,
    metersPerTile: 6.0,
  });
  const graniteLight = mapped(kit.colosseum, {
    color: 0xd6cfc2,
    roughness: 0.88,
    bumpScale: 0.12,
    metersPerTile: 5.5,
  });
  const bronzeDark = new THREE.MeshStandardMaterial({
    color: 0x2a241f,
    roughness: 0.42,
    metalness: 0.78,
  });
  const giltBronze = new THREE.MeshStandardMaterial({
    color: 0xd9b04e,
    roughness: 0.26,
    metalness: 0.88,
    emissive: 0x5c3c0e,
    emissiveIntensity: 0.16,
  });

  const makeMainMesh = (
    geo: THREE.BufferGeometry,
    day: THREE.Material,
    night: THREE.Material,
    opts?: { skipLines?: boolean; keepUv?: boolean },
  ) => {
    const m = new THREE.Mesh(geo, day);
    if (opts?.skipLines) m.userData.skipLines = true;
    if (opts?.keepUv) m.userData.keepUv = true;
    root.add(m);
    registerSwap(m, day, night);
    return m;
  };

  // ── 1. 戴高乐星形广场台基 (Place Charles de Gaulle, R = 36.5m) ─
  // 加厚实心台基（y = -1.2 ~ +0.50m）避免贴合地表产生 Z-fighting
  const islandSolid = cyl(root, graniteDark, 36.5, 37.2, 1.7, 0, -1.2, 0, 48);
  islandSolid.userData.skipLines = true;

  // 外缘环绕路缘石环（空心环带，避免遮挡中央星芒石板）
  const curbGeo = extrudeY(partialRing(36.3, 36.3, 35.15, 35.15, 0, Math.PI * 2, 64), 0.24);
  const curbRing = new THREE.Mesh(curbGeo, graniteLight);
  curbRing.position.set(0, 0.36, 0);
  curbRing.userData.skipLines = true;
  root.add(curbRing);

  const plazaTex = makeEtoilePlazaTexture();
  const plazaMat = plazaTex
    ? new THREE.MeshStandardMaterial({ map: plazaTex, roughness: 0.9, metalness: 0.02 })
    : graniteDark;
  const plazaDisc = new THREE.Mesh(new THREE.CircleGeometry(35.28, 64), plazaMat);
  plazaDisc.rotation.x = -Math.PI / 2;
  plazaDisc.position.set(0, 0.54, 0);
  plazaDisc.userData.skipLines = true;
  plazaDisc.userData.keepUv = true;
  root.add(plazaDisc);

  // 外圈 36 根巴黎星形广场古典花岗岩防撞石柱
  const bollardBatch = new BatchBuilder();
  const bollardBodyGeo = new THREE.CylinderGeometry(0.28, 0.34, 0.95, 10);
  const bollardDomeGeo = new THREE.SphereGeometry(0.28, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2);
  const bm = new THREE.Matrix4();
  const y0 = 0.56;
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2 + Math.PI / 36;
    const bx = Math.cos(a) * 34.1;
    const bz = Math.sin(a) * 34.1;
    bm.makeTranslation(bx, y0 + 0.475, bz);
    bollardBatch.addGeometry(bollardBodyGeo, bm);
    bm.makeTranslation(bx, y0 + 0.95, bz);
    bollardBatch.addGeometry(bollardDomeGeo, bm);
  }
  const bollardsMesh = new THREE.Mesh(bollardBatch.toGeometry(), graniteLight);
  bollardsMesh.userData.skipLines = true;
  root.add(bollardsMesh);

  // ── 2. 凯旋门真实主尺度参数 (单位：米) ────────────────────────
  const W = 44.82;
  const D = 22.21;
  const Wm = 14.62;
  const Rm = Wm / 2; // 7.31m
  const Hm = 29.19;
  const springMain = Hm - Rm; // 21.88m
  const Wt = 8.44;
  const Rt = Wt / 2; // 4.22m
  const Ht = 18.68;
  const springTrans = Ht - Rt; // 14.46m
  const pierW = (W - Wm) / 2; // 15.10m
  const pierCenterX = Rm + pierW / 2; // 14.86m
  const pierCornerCenterZ = (Rt + D / 2) / 2; // 7.6625m
  const spandrelTop = 31.2;

  // ── 3. 四隅角柱分层基座 (Pier Plinths, h = -0.10 ~ 2.75m) ───
  const plinthBatch = new BatchBuilder();
  const trimBatch = new BatchBuilder();

  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const cx1 = sx * (pierCenterX + 0.16);
      const cz1 = sz * (pierCornerCenterZ + 0.16);
      plinthBatch.addBox(cx1, y0 + 0.525, cz1, 15.84, 1.25, 7.64);

      const cx2 = sx * (pierCenterX + 0.08);
      const cz2 = sz * (pierCornerCenterZ + 0.08);
      plinthBatch.addBox(cx2, y0 + 1.75, cz2, 15.5, 1.2, 7.3);

      // 柱基上沿突缘线脚
      trimBatch.addBox(cx2, y0 + 2.55, cz2, 15.66, 0.4, 7.46);
    }
  }
  const plinthsMesh = makeMainMesh(plinthBatch.toGeometry(), stoneMainDay, stoneMainNight);
  plinthsMesh.name = "pierPlinths";

  // ── 4. 主体下部双联桥墩 (含横贯小拱门曲面, h = 0 ~ 21.88m) ──
  const lowerPierGeo = buildLowerPierGeo(D, springMain, pierW, Rt, springTrans);
  for (const sx of [-1, 1]) {
    const pier = makeMainMesh(lowerPierGeo, stoneMainDay, stoneMainNight);
    pier.position.set(sx * pierCenterX, y0, 0);
  }

  // 小拱门起拱点水平柱头线脚 (Transverse Impost, h = 14.08 ~ 14.68m)
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      // 只包围四个角柱，保持横贯小拱门通道净空 [-4.22, +4.22]
      const cx = sx * (pierCenterX + 0.12);
      const cz = sz * (pierCornerCenterZ + 0.1);
      trimBatch.addBox(cx, y0 + 14.22, cz, 15.56, 0.28, 7.22);
      trimBatch.addBox(cx, y0 + 14.52, cz, 15.72, 0.34, 7.4);
    }
  }

  // ── 5. 主大拱起拱柱头与希腊回字纹连续饰带 (h = 20.10 ~ 22.18m) ─
  const meanderTex = makeGreekMeanderTexture();
  const meanderMatDay = meanderTex
    ? new THREE.MeshStandardMaterial({
        map: meanderTex,
        bumpMap: meanderTex,
        bumpScale: 0.15,
        roughness: 0.84,
      })
    : stoneTrimDay;
  const meanderMatNight = meanderTex
    ? new THREE.MeshStandardMaterial({
        map: meanderTex,
        bumpMap: meanderTex,
        bumpScale: 0.15,
        color: 0xffddb0,
        emissive: 0xa66a24,
        emissiveIntensity: 0.28,
        roughness: 0.7,
      })
    : stoneTrimNight;

  for (const sx of [-1, 1]) {
    const cxImpost = sx * (pierCenterX + 0.1);
    // 下部承托线脚
    trimBatch.addBox(cxImpost, y0 + 20.26, 0, 15.72, 0.34, 23.02);
    // 上部大幅出挑柱头檐口
    trimBatch.addBox(cxImpost, y0 + 21.56, 0, 15.86, 0.42, 23.22);
    trimBatch.addBox(sx * (pierCenterX + 0.16), y0 + 21.96, 0, 16.06, 0.42, 23.56);

    // 连续希腊回字纹饰带
    const bandGeo = new THREE.BoxGeometry(15.52, 0.94, 22.8);
    // 按各面周长设置平铺 UV 重复次数，保持回字纹比例一致
    const uvAttr = bandGeo.getAttribute("uv") as THREE.BufferAttribute;
    for (let i = 0; i < uvAttr.count; i++) {
      uvAttr.setX(i, uvAttr.getX(i) * 5);
    }
    const bandMesh = makeMainMesh(bandGeo, meanderMatDay, meanderMatNight, {
      keepUv: true,
      skipLines: true,
    });
    bandMesh.position.set(sx * (pierCenterX + 0.06), y0 + 20.89, 0);
  }

  // ── 6. 上部大拱拱肩实体块 (Grande Voûte, h = 21.88 ~ 31.20m) ─
  const upperArchGeo = buildUpperArchSpandrelGeo(W, spandrelTop - springMain, D, Rm);
  const upperArch = makeMainMesh(upperArchGeo, stoneMainDay, stoneMainNight);
  upperArch.position.set(0, y0 + springMain, 0);

  // ── 7. 大拱与侧拱门半圆拱卷线脚 + 拱顶心石 + 飞翔胜利女神浮雕 ─
  const mainArchivoltGeo = buildArchivoltGeo(Rm, Rm + 1.12, 0.56, 40);
  const transArchivoltGeo = buildArchivoltGeo(Rt, Rt + 0.72, 0.44, 30);

  const mainKeystoneGeo = buildKeystoneGeo(1.95, 1.32, 1.88, 0.72);
  const transKeystoneGeo = buildKeystoneGeo(1.42, 0.96, 1.36, 0.56);

  for (const sz of [-1, 1]) {
    const archMesh = makeMainMesh(mainArchivoltGeo, stoneTrimDay, stoneTrimNight);
    archMesh.position.set(0, y0 + springMain, sz * (D / 2 + 0.16));
    // 楔形拱顶心石 (Flush Keystone Console, 齐平大拱檐沿不突入内部曲面)
    const ks = makeMainMesh(mainKeystoneGeo, stoneTrimDay, stoneTrimNight);
    ks.position.set(0, y0 + Hm + 0.65, sz * (D / 2 + 0.24));
    trimBatch.addBox(0, y0 + Hm + 1.62, sz * (D / 2 + 0.34), 2.15, 0.36, 0.84);
  }
  for (const sx of [-1, 1]) {
    const transArch = makeMainMesh(transArchivoltGeo, stoneTrimDay, stoneTrimNight);
    transArch.rotation.y = Math.PI / 2;
    transArch.position.set(sx * (W / 2 + 0.14), y0 + springTrans, 0);
    const tks = makeMainMesh(transKeystoneGeo, stoneTrimDay, stoneTrimNight);
    tks.rotation.y = Math.PI / 2;
    tks.position.set(sx * (W / 2 + 0.2), y0 + Ht + 0.48, 0);
  }

  // ── 8. 主拱与横拱穹顶立体藻井与八瓣玫瑰花饰 (Batched Coffers) ─
  const cofferFrameBatch = new BatchBuilder();
  const cofferRecessBatch = new BatchBuilder();
  const rosetteBatch = new BatchBuilder();

  const rosetBaseGeo = new THREE.CylinderGeometry(0.24, 0.34, 0.18, 8);
  const rosetPetalGeo = new THREE.BoxGeometry(0.16, 0.12, 0.58);
  const tempMat = new THREE.Matrix4();
  const rotMat = new THREE.Matrix4();
  const targetVec = new THREE.Vector3();
  const posVec = new THREE.Vector3();
  const upVec = new THREE.Vector3(0, 1, 0);
  const tmpQuat = new THREE.Quaternion();
  const petalQuat = new THREE.Quaternion();

  // 沿沿圆弧填充立体藻井的共用构造器
  const populateVaultCoffers = (
    isMainVault: boolean,
    rVault: number,
    springH: number,
    axisMin: number,
    axisMax: number,
    arcCount: number,
    lenCount: number,
    centerOffset = 0,
  ) => {
    const startA = 0.08;
    const endA = Math.PI - 0.08;
    const dA = (endA - startA) / arcCount;
    const cellArc = rVault * dA;
    const cellLen = (axisMax - axisMin) / lenCount;
    const ribT = isMainVault ? 0.34 : 0.24;
    const ribH = isMainVault ? 0.24 : 0.18;
    const rosScale = isMainVault ? 1.0 : 0.72;

    for (let ia = 0; ia < arcCount; ia++) {
      const a = startA + (ia + 0.5) * dA;
      const cosA = Math.cos(a);
      const sinA = Math.sin(a);
      for (let il = 0; il < lenCount; il++) {
        const ax = axisMin + (il + 0.5) * cellLen + centerOffset;
        if (isMainVault) {
          posVec.set(cosA * (rVault - 0.03), y0 + springH + sinA * (rVault - 0.03), ax);
          targetVec.set(0, y0 + springH, ax);
        } else {
          posVec.set(ax, y0 + springH + sinA * (rVault - 0.03), cosA * (rVault - 0.03));
          targetVec.set(ax, y0 + springH, 0);
        }
        // 使网格局部 +Y 指向拱心（径向朝内）
        const inward = targetVec.clone().sub(posVec).normalize();
        tmpQuat.setFromUnitVectors(upVec, inward);
        if (!isMainVault) {
          // 旋转 90° 让 cellLen 对应局部轴对齐
          const twist = new THREE.Quaternion().setFromAxisAngle(inward, Math.PI / 2);
          tmpQuat.premultiply(twist);
        }
        tempMat.compose(posVec, tmpQuat, new THREE.Vector3(1, 1, 1));

        // 凹入底板 (较暗背景)
        cofferRecessBatch.addBoxMatrix(tempMat, cellArc - ribT * 1.1, 0.06, cellLen - ribT * 1.1);

        // 4 条方框线脚围框（向拱内轻微凸出，产生清晰阳光投影与立体感）
        const rimW = cellArc - ribT * 0.2;
        const rimL = cellLen - ribT * 0.2;
        const offX = (cellArc - ribT) * 0.48;
        const offZ = (cellLen - ribT) * 0.48;

        rotMat.copy(tempMat).multiply(new THREE.Matrix4().makeTranslation(offX, ribH * 0.5, 0));
        cofferFrameBatch.addBoxMatrix(rotMat, ribT, ribH, rimL);
        rotMat.copy(tempMat).multiply(new THREE.Matrix4().makeTranslation(-offX, ribH * 0.5, 0));
        cofferFrameBatch.addBoxMatrix(rotMat, ribT, ribH, rimL);
        rotMat.copy(tempMat).multiply(new THREE.Matrix4().makeTranslation(0, ribH * 0.5, offZ));
        cofferFrameBatch.addBoxMatrix(rotMat, rimW, ribH, ribT);
        rotMat.copy(tempMat).multiply(new THREE.Matrix4().makeTranslation(0, ribH * 0.5, -offZ));
        cofferFrameBatch.addBoxMatrix(rotMat, rimW, ribH, ribT);

        // 中心八瓣玫瑰花饰
        rotMat.copy(tempMat)
          .multiply(new THREE.Matrix4().makeTranslation(0, 0.12 * rosScale, 0))
          .multiply(new THREE.Matrix4().makeScale(rosScale, rosScale, rosScale));
        rosetteBatch.addGeometry(rosetBaseGeo, rotMat);
        for (let p = 0; p < 4; p++) {
          petalQuat.setFromAxisAngle(upVec, (p * Math.PI) / 4);
          rotMat
            .copy(tempMat)
            .multiply(new THREE.Matrix4().makeRotationFromQuaternion(petalQuat))
            .multiply(new THREE.Matrix4().makeTranslation(0, 0.08 * rosScale, 0))
            .multiply(new THREE.Matrix4().makeScale(rosScale, rosScale, rosScale));
          rosetteBatch.addGeometry(rosetPetalGeo, rotMat);
        }
      }
    }
  };

  // 大拱 9×6 = 54 格藻井，左右两横拱各 5×4 = 20 格藻井
  populateVaultCoffers(true, Rm, springMain, -9.8, 9.8, 9, 6);
  populateVaultCoffers(false, Rt, springTrans, -21.2, -8.4, 5, 4);
  populateVaultCoffers(false, Rt, springTrans, 8.4, 21.2, 5, 4);

  const cofferRecessMesh = makeMainMesh(
    cofferRecessBatch.toGeometry(),
    stoneRecessDay,
    stoneRecessNight,
    { skipLines: true },
  );
  cofferRecessMesh.name = "vaultCofferRecesses";
  const cofferFrameMesh = makeMainMesh(
    cofferFrameBatch.toGeometry(),
    stoneTrimDay,
    stoneTrimNight,
  );
  cofferFrameMesh.name = "vaultCofferFrames";

  // ── 9. 四尊纪念性巨型高浮雕 (Haut-Reliefs, h = 2.75 ~ 17.8m) ──
  const sculptBatch = new BatchBuilder();
  const sculptCyl = new THREE.CylinderGeometry(0.42, 0.56, 3.6, 8);
  const sculptHead = new THREE.SphereGeometry(0.42, 8, 6);
  const sculptShield = new THREE.CylinderGeometry(1.1, 1.1, 0.28, 12);
  const sculptMat4 = new THREE.Matrix4();

  const addSculptPart = (
    geo: THREE.BufferGeometry,
    px: number,
    py: number,
    pz: number,
    rx = 0,
    ry = 0,
    rz = 0,
    sx = 1,
    sy = 1,
    sz = 1,
  ) => {
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz));
    sculptMat4.compose(new THREE.Vector3(px, py, pz), q, new THREE.Vector3(sx, sy, sz));
    sculptBatch.addGeometry(geo, sculptMat4);
  };

  const wingGeo = buildCurvedWingGeo(3.8, 2.35, 0.38);
  const renownWingGeo = buildCurvedWingGeo(2.8, 1.15, 0.24);
  const robeConeGeo = new THREE.CylinderGeometry(0.65, 1.45, 5.2, 8);

  const buildHighRelief = (cx: number, frontSign: number, isMarseillaise: boolean, isTriumph: boolean) => {
    const zWall = frontSign * (D / 2);
    const zOff = frontSign; // 朝外法向

    // 突出的雕像纪念座基 (h = 2.75 ~ 4.40m)
    trimBatch.addBox(cx, y0 + 3.1, zWall + zOff * 0.72, 6.4, 0.7, 1.5);
    trimBatch.addBox(cx, y0 + 3.9, zWall + zOff * 0.62, 5.9, 0.9, 1.3);
    trimBatch.addBox(cx, y0 + 4.42, zWall + zOff * 0.74, 6.25, 0.28, 1.56);

    // 贴附墩壁的中层浮雕石幔底衬（无缝承托金字塔形群雕，消除悬空断裂感）
    addSculptPart(robeConeGeo, cx, y0 + 8.6, zWall + zOff * 0.36, 0, 0, 0, 2.05, 1.48, 0.36);

    // 底层 5 尊出征/凯旋英雄群像与垂幔 (h = 4.55 ~ 9.6m)
    const lowerOffsets: [number, number, number, number][] = [
      [-1.95, 0.0, 0.68, -0.14],
      [-0.95, 0.55, 0.92, -0.05],
      [0.05, 0.25, 1.05, 0.02],
      [0.98, 0.5, 0.94, 0.08],
      [1.88, 0.0, 0.72, 0.16],
    ];
    for (const [ox, oy, oz, tiltZ] of lowerOffsets) {
      const figY = y0 + 6.55 + oy;
      const figZ = zWall + zOff * oz;
      addSculptPart(sculptCyl, cx + ox, figY, figZ, zOff * 0.08, 0, tiltZ, 1.08, 1.12, 0.92);
      addSculptPart(sculptHead, cx + ox - tiltZ * 0.8, figY + 2.15, figZ + zOff * 0.15, 0, 0, 0, 1.0, 1.15, 1.0);
      addSculptPart(sculptCyl, cx + ox * 0.92, figY - 0.5, figZ + zOff * 0.18, zOff * 0.14, 0, tiltZ * 1.3, 1.25, 0.75, 0.5);
    }

    // 中层 4 尊高举盾旗英雄，紧密衔接上下构图 (h = 8.4 ~ 12.6m)
    const midOffsets: [number, number, number, number][] = [
      [-1.35, 9.8, 0.72, -0.12],
      [-0.4, 10.6, 0.88, -0.04],
      [0.48, 10.7, 0.86, 0.05],
      [1.42, 9.7, 0.72, 0.14],
    ];
    for (const [ox, my, oz, tiltZ] of midOffsets) {
      addSculptPart(sculptCyl, cx + ox, y0 + my, zWall + zOff * oz, zOff * 0.06, 0, tiltZ, 0.96, 0.98, 0.78);
      addSculptPart(sculptHead, cx + ox - tiltZ * 0.6, y0 + my + 1.9, zWall + zOff * (oz + 0.12), 0, 0, 0, 0.95, 1.05, 0.95);
    }

    // 英雄手中圆盾、头盔与军旗长矛
    addSculptPart(sculptShield, cx - 1.3, y0 + 7.4, zWall + zOff * 1.16, Math.PI / 2, 0, 0.2, 0.92, 1, 0.92);
    addSculptPart(sculptShield, cx + 1.4, y0 + 7.1, zWall + zOff * 1.18, Math.PI / 2, 0, -0.25, 0.98, 1, 0.98);
    sculptBatch.addBox(cx - 2.05, y0 + 9.4, zWall + zOff * 0.92, 0.15, 5.2, 0.15);

    // 上部核心天翼主神像 (h = 11.4 ~ 17.6m，无缝衔接中层衣褶，头冠领先羽翼)
    const apexZ = zWall + zOff * 0.84;
    const apexY = y0 + 13.4;
    if (isMarseillaise) {
      // 吕德《马赛曲》飞翔自由女神：雄健身躯 + 展翅掠空羽翼 + 高举号召利剑
      addSculptPart(sculptCyl, cx, apexY, apexZ, zOff * 0.14, 0, -0.05, 1.38, 1.25, 0.92);
      addSculptPart(sculptCyl, cx + 0.08, apexY - 1.65, apexZ - zOff * 0.12, zOff * 0.1, 0, 0.04, 1.56, 0.88, 0.72);
      addSculptPart(sculptHead, cx - 0.12, apexY + 2.35, apexZ + zOff * 0.24, 0, 0, 0, 1.18, 1.28, 1.15);
      // 羽状双翼向左右后方斜展（与头部构成刚毅三角形巅峰轮廓）
      addSculptPart(wingGeo, cx + 0.32, apexY + 1.05, zWall + zOff * 0.44, zOff * 0.06, -zOff * 0.22, 0.08, 0.96, 1.0, 0.92);
      addSculptPart(wingGeo, cx - 0.32, apexY + 1.05, zWall + zOff * 0.44, zOff * 0.06, Math.PI + zOff * 0.22, 0.08, 0.96, 1.0, 0.92);
      addSculptPart(wingGeo, cx + 0.26, apexY + 0.18, zWall + zOff * 0.36, zOff * 0.05, -zOff * 0.18, -0.22, 0.74, 0.8, 0.82);
      addSculptPart(wingGeo, cx - 0.26, apexY + 0.18, zWall + zOff * 0.36, zOff * 0.05, Math.PI + zOff * 0.18, -0.22, 0.74, 0.8, 0.82);

      const swordM = new THREE.Matrix4().compose(
        new THREE.Vector3(cx - 1.45, apexY + 2.05, apexZ + zOff * 0.24),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, 0.76)),
        new THREE.Vector3(0.18, 3.0, 0.18),
      );
      sculptBatch.addBoxMatrix(swordM, 1, 1, 1);
    } else if (isTriumph) {
      // 《1810年凯旋》：收敛稳重的戴冠皇帝金字塔主像 + 收拢护翼 + 直立号角/权杖
      addSculptPart(sculptCyl, cx, apexY - 0.2, apexZ, zOff * 0.08, 0, 0, 1.42, 1.24, 0.9);
      addSculptPart(sculptCyl, cx, apexY - 1.65, apexZ - zOff * 0.14, 0, 0, 0, 1.52, 0.9, 0.7);
      addSculptPart(sculptHead, cx, apexY + 2.15, apexZ + zOff * 0.2, 0, 0, 0, 1.12, 1.22, 1.1);
      addSculptPart(wingGeo, cx + 0.22, apexY + 0.65, zWall + zOff * 0.38, 0, -zOff * 0.22, -0.28, 0.66, 0.78, 0.82);
      addSculptPart(wingGeo, cx - 0.22, apexY + 0.65, zWall + zOff * 0.38, 0, Math.PI + zOff * 0.22, -0.28, 0.66, 0.78, 0.82);
      sculptBatch.addBox(cx + 1.55, y0 + 13.8, zWall + zOff * 0.75, 0.16, 4.6, 0.16);
    } else {
      // 《1814抵抗》&《1815和平》
      addSculptPart(sculptCyl, cx, apexY - 0.15, apexZ, zOff * 0.1, 0, 0.04, 1.44, 1.2, 0.92);
      addSculptPart(sculptCyl, cx, apexY - 1.6, apexZ - zOff * 0.12, 0, 0, 0, 1.54, 0.9, 0.72);
      addSculptPart(sculptHead, cx + 0.08, apexY + 2.1, apexZ + zOff * 0.22, 0, 0, 0, 1.1, 1.2, 1.1);
      addSculptPart(wingGeo, cx + 0.22, apexY + 0.55, zWall + zOff * 0.38, 0, -zOff * 0.22, -0.32, 0.64, 0.76, 0.82);
      addSculptPart(wingGeo, cx - 0.22, apexY + 0.55, zWall + zOff * 0.38, 0, Math.PI + zOff * 0.22, -0.32, 0.64, 0.76, 0.82);
    }
  };

  // 香榭丽舍正面 (+Z): 右墩=马赛曲 (+14.86), 左墩=1810凯旋 (-14.86)
  buildHighRelief(+pierCenterX, +1, true, false);
  buildHighRelief(-pierCenterX, +1, false, true);
  // 大军大道背面 (-Z): 抵抗与和平
  buildHighRelief(+pierCenterX, -1, false, false);
  buildHighRelief(-pierCenterX, -1, false, false);

  // 主大拱门角三角拱肩浮雕《飞翔声誉女神 Renommées》
  for (const sz of [-1, 1]) {
    for (const sx of [-1, 1]) {
      const zSp = sz * (D / 2 + 0.18);
      addSculptPart(sculptCyl, sx * 6.55, y0 + 27.9, zSp, 0, 0, sx * 0.88, 0.56, 0.72, 0.45);
      addSculptPart(sculptHead, sx * 5.25, y0 + 28.65, zSp + sz * 0.08, 0, 0, 0, 0.65, 0.65, 0.5);
      addSculptPart(
        renownWingGeo,
        sx * 6.4,
        y0 + 28.1,
        zSp,
        0,
        sx > 0 ? 0 : Math.PI,
        0.18,
        1.0,
        1.0,
        1.0,
      );
    }
  }

  // ── 10. 六幅带框大型历史浅浮雕画板 (h = 23.2 ~ 28.4m) ────────
  const basTex = makeBasReliefPanelTexture();
  const basMatDay = basTex
    ? new THREE.MeshStandardMaterial({
        map: basTex,
        bumpMap: basTex,
        bumpScale: 0.24,
        roughness: 0.82,
      })
    : stoneRecessDay;
  const basMatNight = basTex
    ? new THREE.MeshStandardMaterial({
        map: basTex,
        bumpMap: basTex,
        bumpScale: 0.24,
        color: 0xffdeb2,
        emissive: 0xa66b24,
        emissiveIntensity: 0.28,
        roughness: 0.7,
      })
    : stoneRecessNight;

  const addFramedBasRelief = (
    pos: THREE.Vector3,
    panelW: number,
    panelH: number,
    facingAxis: "Z" | "X",
    sign: number,
  ) => {
    const frameThick = 0.48;
    const frameDepth = 0.44;
    if (facingAxis === "Z") {
      trimBatch.addBox(pos.x, pos.y + panelH / 2 - frameThick / 2, pos.z + sign * (frameDepth * 0.5), panelW, frameThick, frameDepth);
      trimBatch.addBox(pos.x, pos.y - panelH / 2 + frameThick / 2, pos.z + sign * (frameDepth * 0.5), panelW, frameThick, frameDepth);
      trimBatch.addBox(pos.x - panelW / 2 + frameThick / 2, pos.y, pos.z + sign * (frameDepth * 0.5), frameThick, panelH - frameThick * 2, frameDepth);
      trimBatch.addBox(pos.x + panelW / 2 - frameThick / 2, pos.y, pos.z + sign * (frameDepth * 0.5), frameThick, panelH - frameThick * 2, frameDepth);
      const relGeo = new THREE.PlaneGeometry(panelW - frameThick * 2, panelH - frameThick * 2);
      const relMesh = makeMainMesh(relGeo, basMatDay, basMatNight, { keepUv: true, skipLines: true });
      relMesh.position.set(pos.x, pos.y, pos.z + sign * 0.14);
      if (sign < 0) relMesh.rotation.y = Math.PI;
    } else {
      trimBatch.addBox(pos.x + sign * (frameDepth * 0.5), pos.y + panelH / 2 - frameThick / 2, pos.z, frameDepth, frameThick, panelW);
      trimBatch.addBox(pos.x + sign * (frameDepth * 0.5), pos.y - panelH / 2 + frameThick / 2, pos.z, frameDepth, frameThick, panelW);
      trimBatch.addBox(pos.x + sign * (frameDepth * 0.5), pos.y, pos.z - panelW / 2 + frameThick / 2, frameDepth, panelH - frameThick * 2, frameThick);
      trimBatch.addBox(pos.x + sign * (frameDepth * 0.5), pos.y, pos.z + panelW / 2 - frameThick / 2, frameDepth, panelH - frameThick * 2, frameThick);
      const relGeo = new THREE.PlaneGeometry(panelW - frameThick * 2, panelH - frameThick * 2);
      const relMesh = makeMainMesh(relGeo, basMatDay, basMatNight, { keepUv: true, skipLines: true });
      relMesh.position.set(pos.x + sign * 0.14, pos.y, pos.z);
      relMesh.rotation.y = sign > 0 ? Math.PI / 2 : -Math.PI / 2;
    }
  };

  for (const sz of [-1, 1]) {
    for (const sx of [-1, 1]) {
      addFramedBasRelief(
        new THREE.Vector3(sx * pierCenterX, y0 + 25.7, sz * (D / 2)),
        9.4,
        4.7,
        "Z",
        sz,
      );
    }
  }
  for (const sx of [-1, 1]) {
    addFramedBasRelief(
      new THREE.Vector3(sx * (W / 2), y0 + 25.7, 0),
      11.8,
      4.6,
      "X",
      sx,
    );
  }

  // 更新藻井底面合并网格（把画板凹面也一起包含进去）
  cofferRecessMesh.geometry.dispose();
  cofferRecessMesh.geometry = cofferRecessBatch.toGeometry();

  // ── 11. 宏伟主檐部与大军出征浮雕带 (Entablature, h = 31.2 ~ 37.85m) ─
  // 11a. 额枋线脚 (Architrave, h = 31.20 ~ 32.15m)
  trimBatch.addBox(0, y0 + 31.42, 0, W + 0.7, 0.46, D + 0.7);
  trimBatch.addBox(0, y0 + 31.9, 0, W + 1.25, 0.5, D + 1.25);

  // 11b. 连续绕圈《大军出征与凯旋》长卷浮雕带 (h = 32.15 ~ 34.80m)
  const friezeTex = makeArmyFriezeTexture();
  const friezeMatDay = friezeTex
    ? new THREE.MeshStandardMaterial({
        map: friezeTex,
        bumpMap: friezeTex,
        bumpScale: 0.22,
        roughness: 0.84,
      })
    : stoneMainDay;
  const friezeMatNight = friezeTex
    ? new THREE.MeshStandardMaterial({
        map: friezeTex,
        bumpMap: friezeTex,
        bumpScale: 0.22,
        color: 0xffddb0,
        emissive: 0xa66a24,
        emissiveIntensity: 0.26,
        roughness: 0.72,
      })
    : stoneMainNight;

  const friezeGeo = new THREE.BoxGeometry(W + 0.36, 2.65, D + 0.36);
  const fUv = friezeGeo.getAttribute("uv") as THREE.BufferAttribute;
  for (let i = 0; i < fUv.count; i++) {
    fUv.setX(i, fUv.getX(i) * 2.5);
  }
  const friezeWall = makeMainMesh(friezeGeo, friezeMatDay, friezeMatNight, {
    keepUv: true,
    skipLines: true,
  });
  friezeWall.position.set(0, y0 + 33.475, 0);

  // 11c. 主檐口齿饰 (Dentils)、大托臂 (Modillions) 与深邃挑檐 (h = 34.80 ~ 37.85m)
  trimBatch.addBox(0, y0 + 35.12, 0, W + 1.4, 0.65, D + 1.4);
  trimBatch.addBox(0, y0 + 35.92, 0, W + 2.1, 0.96, D + 2.1);

  // 密排石质细齿饰 + 66 个雄伟托臂牛腿
  const modBatch = new BatchBuilder();
  for (let i = 0; i < 22; i++) {
    const mx = -21.8 + (i / 21) * 43.6;
    for (const sz of [-1, 1]) {
      modBatch.addBox(mx, y0 + 35.92, sz * (D / 2 + 1.45), 0.56, 0.86, 1.32);
    }
  }
  for (let i = 0; i < 11; i++) {
    const mz = -10.6 + (i / 10) * 21.2;
    for (const sx of [-1, 1]) {
      modBatch.addBox(sx * (W / 2 + 1.45), y0 + 35.92, mz, 1.32, 0.86, 0.56);
    }
  }
  const modMesh = makeMainMesh(modBatch.toGeometry(), stoneTrimDay, stoneTrimNight);
  modMesh.name = "entablatureModillions";

  // 大幅出挑斜挑檐板（塑造实景照片中剧烈的檐下阴影！）
  trimBatch.addBox(0, y0 + 36.75, 0, W + 4.2, 0.72, D + 4.2);
  trimBatch.addBox(0, y0 + 37.48, 0, W + 4.7, 0.76, D + 4.7);

  // ── 12. 阁楼层 (Attique) 与 30 面战功圆盾 (h = 37.85 ~ 47.40m) ─
  trimBatch.addBox(0, y0 + 38.42, 0, W + 0.9, 1.15, D + 0.9);
  const atticWall = makeMainMesh(
    new THREE.BoxGeometry(W - 0.35, 6.2, D - 0.35),
    stoneMainDay,
    stoneMainNight,
  );
  atticWall.position.set(0, y0 + 42.1, 0);

  // 11 (正面) + 11 (背面) + 4 (左端) + 4 (右端) = 30 面纪念圆盾与分隔壁柱
  const shieldRimGeo = new THREE.TorusGeometry(1.14, 0.16, 10, 24);
  const shieldDiscGeo = new THREE.CylinderGeometry(1.12, 1.12, 0.24, 24);
  const shieldBossGeo = new THREE.SphereGeometry(0.36, 12, 8);
  const shieldMat4 = new THREE.Matrix4();

  // 正背面 11 个开间（12 根壁柱分隔）
  const frontAtticSpan = 41.2;
  for (let i = 0; i <= 11; i++) {
    const px = -frontAtticSpan / 2 + (i / 11) * frontAtticSpan;
    for (const sz of [-1, 1]) {
      trimBatch.addBox(px, y0 + 42.1, sz * (D / 2 - 0.02), 0.74, 6.0, 0.44);
    }
  }
  for (let i = 0; i < 11; i++) {
    const sxPos = -frontAtticSpan / 2 + ((i + 0.5) / 11) * frontAtticSpan;
    for (const sz of [-1, 1]) {
      const sy = y0 + 42.1;
      const pz = sz * (D / 2 - 0.02);
      shieldMat4.compose(
        new THREE.Vector3(sxPos, sy, pz),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0)),
        new THREE.Vector3(1, 1, 1),
      );
      sculptBatch.addGeometry(shieldDiscGeo, shieldMat4);
      shieldMat4.compose(
        new THREE.Vector3(sxPos, sy, pz + sz * 0.14),
        new THREE.Quaternion(),
        new THREE.Vector3(1, 1, 1),
      );
      sculptBatch.addGeometry(shieldRimGeo, shieldMat4);
      shieldMat4.compose(
        new THREE.Vector3(sxPos, sy, pz + sz * 0.14),
        new THREE.Quaternion(),
        new THREE.Vector3(1, 1, 0.7),
      );
      sculptBatch.addGeometry(shieldBossGeo, shieldMat4);
    }
  }

  // 左右短端面 4 个开间（5 根壁柱分隔）
  const sideAtticSpan = 17.8;
  for (let i = 0; i <= 4; i++) {
    const pz = -sideAtticSpan / 2 + (i / 4) * sideAtticSpan;
    for (const sx of [-1, 1]) {
      trimBatch.addBox(sx * (W / 2 - 0.02), y0 + 42.1, pz, 0.44, 6.0, 0.74);
    }
  }
  for (let i = 0; i < 4; i++) {
    const szPos = -sideAtticSpan / 2 + ((i + 0.5) / 4) * sideAtticSpan;
    for (const sx of [-1, 1]) {
      const sy = y0 + 42.1;
      const px = sx * (W / 2 - 0.02);
      shieldMat4.compose(
        new THREE.Vector3(px, sy, szPos),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, Math.PI / 2)),
        new THREE.Vector3(1, 1, 1),
      );
      sculptBatch.addGeometry(shieldDiscGeo, shieldMat4);
      shieldMat4.compose(
        new THREE.Vector3(px + sx * 0.14, sy, szPos),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI / 2, 0)),
        new THREE.Vector3(1, 1, 1),
      );
      sculptBatch.addGeometry(shieldRimGeo, shieldMat4);
      shieldMat4.compose(
        new THREE.Vector3(px + sx * 0.14, sy, szPos),
        new THREE.Quaternion(),
        new THREE.Vector3(0.7, 1, 1),
      );
      sculptBatch.addGeometry(shieldBossGeo, shieldMat4);
    }
  }

  // 合并所有雕像、花饰与 30 面圆盾 (skipLines = true 保持圆润雕塑质感)
  const rosetteMesh = makeMainMesh(rosetteBatch.toGeometry(), stoneReliefDay, stoneReliefNight, {
    skipLines: true,
  });
  rosetteMesh.name = "vaultRosettes";
  const sculptMesh = makeMainMesh(sculptBatch.toGeometry(), stoneReliefDay, stoneReliefNight, {
    skipLines: true,
  });
  sculptMesh.name = "sculpturesAndShields";

  // 阁楼上檐口 (Attic Cornice, h = 45.20 ~ 47.40m)
  trimBatch.addBox(0, y0 + 45.55, 0, W + 0.8, 0.72, D + 0.8);
  trimBatch.addBox(0, y0 + 46.28, 0, W + 1.85, 0.74, D + 1.85);
  trimBatch.addBox(0, y0 + 47.02, 0, W + 2.65, 0.76, D + 2.65);

  // ── 13. 屋顶女儿墙与 66 枚古典山墙冠饰天际线 (h = 47.40 ~ 49.54m) ─
  // 围合女儿墙实心石壁
  const pThick = 1.05;
  trimBatch.addBox(0, y0 + 47.88, D / 2 - pThick / 2, W + 0.35, 0.96, pThick);
  trimBatch.addBox(0, y0 + 47.88, -(D / 2 - pThick / 2), W + 0.35, 0.96, pThick);
  trimBatch.addBox(W / 2 - pThick / 2, y0 + 47.88, 0, pThick, 0.96, D - pThick * 2);
  trimBatch.addBox(-(W / 2 - pThick / 2), y0 + 47.88, 0, pThick, 0.96, D - pThick * 2);

  // 屋顶观景大露台铺装与中央隐蔽登顶楼梯亭 (低于天际线)
  const roofDeck = makeMainMesh(
    new THREE.BoxGeometry(W - 2.1, 0.3, D - 2.1),
    graniteLight,
    stoneRecessNight,
  );
  roofDeck.position.set(0, y0 + 47.55, 0);
  trimBatch.addBox(0, y0 + 48.2, 0, 7.6, 1.0, 4.8);

  // 顶部棕榈叶纹山墙冠饰（Antefixae / Acrotères，精准抵至 49.54m）
  const acroBatch = new BatchBuilder();
  const acroCenterGeo = new THREE.CylinderGeometry(0.18, 0.42, 1.18, 6);
  const acroSideGeo = new THREE.BoxGeometry(0.28, 0.85, 0.28);
  const am = new THREE.Matrix4();

  const addAcroterion = (ax: number, az: number, alongZ: boolean) => {
    am.makeTranslation(ax, y0 + 48.95, az);
    acroBatch.addGeometry(acroCenterGeo, am);
    const spread = 0.34;
    for (const s of [-1, 1]) {
      am.makeTranslation(
        ax + (alongZ ? 0 : s * spread),
        y0 + 48.78,
        az + (alongZ ? s * spread : 0),
      );
      acroBatch.addGeometry(acroSideGeo, am);
    }
  };

  for (let i = 0; i < 22; i++) {
    const ax = -21.2 + (i / 21) * 42.4;
    addAcroterion(ax, D / 2 - 0.28, false);
    addAcroterion(ax, -(D / 2 - 0.28), false);
  }
  for (let i = 1; i < 10; i++) {
    const az = -10.1 + (i / 10) * 20.2;
    addAcroterion(W / 2 - 0.28, az, true);
    addAcroterion(-(W / 2 - 0.28), az, true);
  }
  const acroMesh = makeMainMesh(acroBatch.toGeometry(), stoneTrimDay, stoneTrimNight, {
    skipLines: true,
  });
  acroMesh.name = "roofAcroteria";

  // 合并提交所有结构线脚与框条
  const trimMesh = makeMainMesh(trimBatch.toGeometry(), stoneTrimDay, stoneTrimNight);
  trimMesh.name = "architecturalMoldings";

  // ── 14. 拱洞内壁战役名录与将领镌刻碑牌 ──────────────────────
  const inscrTex = makeInscriptionsTexture();
  const inscrMatDay = inscrTex
    ? new THREE.MeshStandardMaterial({ map: inscrTex, roughness: 0.88 })
    : stoneMainDay;
  const inscrMatNight = inscrTex
    ? new THREE.MeshStandardMaterial({
        map: inscrTex,
        color: 0xffdfad,
        emissive: 0xa06422,
        emissiveIntensity: 0.28,
        roughness: 0.74,
      })
    : stoneMainNight;

  const plaqueGeo = new THREE.PlaneGeometry(5.5, 10.6);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const plaque = makeMainMesh(plaqueGeo, inscrMatDay, inscrMatNight, {
        keepUv: true,
        skipLines: true,
      });
      plaque.position.set(sx * (Rm - 0.04), y0 + 8.3, sz * pierCornerCenterZ);
      plaque.rotation.y = sx > 0 ? -Math.PI / 2 : Math.PI / 2;
    }
    // 拱门内壁横向小拱门上方横条石碑
    const topPlaqueGeo = new THREE.PlaneGeometry(7.6, 1.55);
    const topPlaque = makeMainMesh(topPlaqueGeo, inscrMatDay, inscrMatNight, {
      keepUv: true,
      skipLines: true,
    });
    topPlaque.position.set(sx * (Rm - 0.04), y0 + 19.48, 0);
    topPlaque.rotation.y = sx > 0 ? -Math.PI / 2 : Math.PI / 2;
  }

  // ── 15. 无名烈士墓与长明火 (Tombe du Soldat Inconnu & Flamme) ─
  const tombCurb = box(root, graniteDark, 3.6, 0.14, 5.6, 0, y0, 0);
  tombCurb.userData.skipLines = false;

  const tombTex = makeTombSlabTexture();
  const tombSlabMat = tombTex
    ? new THREE.MeshStandardMaterial({ map: tombTex, roughness: 0.58, metalness: 0.22 })
    : bronzeDark;
  const tombSlab = box(root, tombSlabMat, 2.55, 0.08, 4.45, 0, y0 + 0.12, 0);
  tombSlab.userData.keepUv = true;
  tombSlab.userData.skipLines = true;

  // 环绕无名烈士墓的 8 根矮柱链条护栏
  for (const px of [-2.05, 0, 2.05]) {
    for (const pz of [-3.05, 3.05]) {
      const post = cyl(root, bronzeDark, 0.07, 0.09, 0.65, px, y0, pz, 8);
      post.userData.skipLines = true;
    }
  }
  for (const px of [-2.05, 2.05]) {
    const postMid = cyl(root, bronzeDark, 0.07, 0.09, 0.65, px, y0, 0, 8);
    postMid.userData.skipLines = true;
  }

  // 青铜剑叶花萼火盆 (Flamme du Souvenir, z = +1.55m)
  const flameZ = 1.55;
  const flameBaseY = y0 + 0.2;
  const brazierDish = cyl(root, giltBronze, 0.68, 0.45, 0.22, 0, flameBaseY, flameZ, 16);
  brazierDish.userData.skipLines = true;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const petal = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.68, 4), giltBronze);
    petal.position.set(Math.cos(a) * 0.48, flameBaseY + 0.16, flameZ + Math.sin(a) * 0.48);
    petal.rotation.z = -Math.cos(a) * 0.95;
    petal.rotation.x = Math.sin(a) * 0.95;
    petal.userData.skipLines = true;
    root.add(petal);
  }

  // 永不熄灭的长明圣火 (外焰+内焰+暖橙点光源，适配无色调映射防过曝裁切)
  const flameOuterMat = new THREE.MeshStandardMaterial({
    color: 0xffa030,
    emissive: 0xff6d00,
    emissiveIntensity: 1.8,
    roughness: 0.2,
    transparent: true,
    opacity: 0.86,
  });
  const flameInnerMat = new THREE.MeshStandardMaterial({
    color: 0xfff3b0,
    emissive: 0xffcc40,
    emissiveIntensity: 2.4,
    roughness: 0.1,
  });
  const flameOuter = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.86, 10), flameOuterMat);
  flameOuter.position.set(0, flameBaseY + 0.56, flameZ);
  flameOuter.userData.skipLines = true;
  root.add(flameOuter);

  const flameInner = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.54, 8), flameInnerMat);
  flameInner.position.set(0, flameBaseY + 0.42, flameZ);
  flameInner.userData.skipLines = true;
  root.add(flameInner);

  const flameLight = new THREE.PointLight(0xff8c28, 2.5, 32, 1.4);
  flameLight.position.set(0, flameBaseY + 1.4, flameZ);
  root.add(flameLight);

  // ── 16. 夜间金色建筑泛光灯具系统 + 拱门内侧玫瑰藻井暖光层次 ──
  const nightLights: THREE.PointLight[] = [];
  for (const [lx, ly, lz, dist] of [
    [-19.5, 4.5, 13.5, 72],
    [19.5, 4.5, 13.5, 72],
    [-19.5, 4.5, -13.5, 72],
    [19.5, 4.5, -13.5, 72],
    [0, 25.5, 0, 56], // 主拱顶玫瑰藻井柔和暖金洗顶光
  ] as [number, number, number, number][]) {
    const pt = new THREE.PointLight(0xffbe6b, 0, dist, 1.55);
    pt.position.set(lx, y0 + ly, lz);
    root.add(pt);
    nightLights.push(pt);
  }

  let flameTime = 0;
  root.userData.hasInspection = true;
  root.userData.setNightMode = (night: boolean) => {
    for (const entry of swapEntries) {
      entry.mesh.material = night ? entry.night : entry.day;
    }
    for (let i = 0; i < nightLights.length; i++) {
      nightLights[i].intensity = night ? (i < 4 ? 115 : 180) : 0;
    }
    flameLight.intensity = night ? 230 : 2.2;
    flameOuterMat.emissiveIntensity = night ? 2.2 : 1.8;
  };

  // 长明圣火轻微摇曳呼吸动画（即使白天也有极柔和微动，夜间伴随克制暖光轻颤）
  root.userData.updateAnimation = (dt: number, isNight: boolean) => {
    flameTime += dt;
    const f1 = Math.sin(flameTime * 7.2) * 0.08 + Math.sin(flameTime * 13.5) * 0.05;
    const f2 = Math.cos(flameTime * 5.8) * 0.06;
    flameOuter.scale.set(1.0 + f2 * 0.6, 1.0 + f1 * 1.4, 1.0 - f2 * 0.5);
    flameOuter.rotation.z = f2 * 0.55;
    flameInner.scale.set(1.0 - f2 * 0.4, 1.0 + f1 * 1.1, 1.0 + f2 * 0.4);
    if (isNight) {
      flameOuterMat.emissiveIntensity = 2.15 + f1 * 2.4;
      flameLight.intensity = 230 * (1.0 + f1 * 1.4);
    }
  };

  return root;
}
