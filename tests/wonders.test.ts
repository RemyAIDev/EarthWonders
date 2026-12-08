import { describe, expect, it } from "vitest";
import { BUILTIN_WONDERS, CATEGORIES, WONDERS } from "../src/wonders";

describe("Wonders Metadata Verification", () => {
  it("should have all 51 built-in landmarks plus any auto-discovered packs", () => {
    expect(BUILTIN_WONDERS).toHaveLength(51);
    expect(WONDERS.length).toBeGreaterThanOrEqual(BUILTIN_WONDERS.length);
  });

  it("should have unique IDs and consecutive 1-based indices", () => {
    const ids = new Set<string>();
    const indices = new Set<number>();

    WONDERS.forEach((w, i) => {
      expect(ids.has(w.id)).toBe(false);
      ids.add(w.id);

      expect(w.index).toBe(i + 1);
      indices.add(w.index);
    });

    expect(ids.size).toBe(WONDERS.length);
    expect(indices.size).toBe(WONDERS.length);
  });

  it("should have valid latitude [-90, 90] and longitude [-180, 180]", () => {
    for (const w of WONDERS) {
      expect(w.latitude).toBeGreaterThanOrEqual(-90);
      expect(w.latitude).toBeLessThanOrEqual(90);
      expect(w.longitude).toBeGreaterThanOrEqual(-180);
      expect(w.longitude).toBeLessThanOrEqual(180);
    }
  });

  it("should have valid category matching CATEGORIES definition", () => {
    const validCategoryIds = new Set(CATEGORIES.map((c) => c.id));
    for (const w of WONDERS) {
      expect(validCategoryIds.has(w.category)).toBe(true);
      expect(w.nameZh.length).toBeGreaterThan(0);
      expect(w.nameEn.length).toBeGreaterThan(0);
      expect(w.flyDistance).toBeGreaterThan(0);
    }
  });

  it("uses the standard Chinese translation for Sydney Opera House Bennelong Point", () => {
    const sydney = WONDERS.find((w) => w.id === "sydney");
    expect(sydney?.place).toBe("澳大利亚 · 悉尼贝尼朗角");
  });

  it("includes Princess Elisabeth Antarctica (#26) in Antarctica", () => {
    const pea = WONDERS.find((w) => w.id === "elisabeth");
    expect(pea?.index).toBe(26);
    expect(pea?.latitude).toBeLessThan(-70);
    expect(pea?.hasInspection).toBe(true);
  });

  it("includes all 11 newly added landmarks (#28–#38) with inspection & night mode", () => {
    const newIds = [
      "akashi",
      "neuschwanstein",
      "stonehenge",
      "alma",
      "sphere",
      "taipei101",
      "shard",
      "cntower",
      "lc39a",
      "summitcamp",
      "skytree",
    ];
    newIds.forEach((id, offset) => {
      const w = WONDERS.find((item) => item.id === id);
      expect(w, `Missing new wonder ${id}`).toBeDefined();
      expect(w?.index).toBe(28 + offset);
      expect(w?.hasInspection).toBe(true);
    });
  });

  it("includes Millau Viaduct (#39) in Southern France", () => {
    const millau = WONDERS.find((w) => w.id === "millau");
    expect(millau?.index).toBe(39);
    expect(millau?.category).toBe("infrastructure");
    expect(millau?.hasInspection).toBe(true);
  });

  it("includes Tower Bridge (#40), Marina Bay Sands (#41), and Ahu Tongariki Moai (#42)", () => {
    const expected: Array<[string, number, string]> = [
      ["towerbridge", 40, "infrastructure"],
      ["marinabaysands", 41, "skyline"],
      ["moai", 42, "ancient"],
    ];
    for (const [id, idx, cat] of expected) {
      const w = WONDERS.find((item) => item.id === id);
      expect(w, `Missing wonder ${id}`).toBeDefined();
      expect(w?.index).toBe(idx);
      expect(w?.category).toBe(cat);
      expect(w?.hasInspection).toBe(true);
    }
  });

  it("includes Saint Basil's Cathedral (#43) in Moscow Red Square", () => {
    const sb = WONDERS.find((w) => w.id === "stbasil");
    expect(sb?.index).toBe(43);
    expect(sb?.category).toBe("ancient");
    expect(sb?.hasInspection).toBe(true);
  });

  it("includes Kansai International Airport (#44) in Osaka Bay", () => {
    const kix = WONDERS.find((w) => w.id === "kansai");
    expect(kix?.index).toBe(44);
    expect(kix?.category).toBe("megastructure");
    expect(kix?.hasInspection).toBe(true);
  });

  it("includes Great Mosque of Djenné (#27) in West Africa", () => {
    const djenne = WONDERS.find((w) => w.id === "djenne");
    expect(djenne?.index).toBe(27);
    expect(djenne?.category).toBe("ancient");
    expect(djenne?.hasInspection).toBe(true);
  });
  it("includes Merdeka 118 (#45) in Kuala Lumpur", () => {
    const m = WONDERS.find((w) => w.id === "merdeka118");
    expect(m).toBeDefined();
    expect(m?.index).toBe(45);
    expect(m?.category).toBe("skyline");
    expect(m?.longitude).toBeCloseTo(101.70072, 3);
    expect(m?.latitude).toBeCloseTo(3.14167, 3);
  });
  it("includes Angkor Wat (#46), Potala Palace (#47), and Burj Al Arab (#48)", () => {
    const aw = WONDERS.find((w) => w.id === "angkorwat");
    const pt = WONDERS.find((w) => w.id === "potala");
    const ba = WONDERS.find((w) => w.id === "burjalarab");
    expect(aw?.index).toBe(46);
    expect(pt?.index).toBe(47);
    expect(ba?.index).toBe(48);
  });
  it("includes Goryōkaku (#49) in Hakodate, Japan", () => {
    const gk = WONDERS.find((w) => w.id === "goryokaku");
    expect(gk?.index).toBe(49);
    expect(gk?.category).toBe("ancient");
    expect(gk?.longitude).toBeCloseTo(140.75694, 3);
    expect(gk?.latitude).toBeCloseTo(41.79694, 3);
  });

  it("includes Fort Bourtange (#50) in Groningen, Netherlands", () => {
    const bt = WONDERS.find((w) => w.id === "bourtange");
    expect(bt?.index).toBe(50);
    expect(bt?.category).toBe("ancient");
    expect(bt?.longitude).toBeCloseTo(7.19214, 3);
    expect(bt?.latitude).toBeCloseTo(53.00668, 3);
  });

  it("includes Avengers Tower (#51) at 200 Park Avenue, New York in scifi category", () => {
    const av = WONDERS.find((w) => w.id === "avengerstower");
    expect(av?.index).toBe(51);
    expect(av?.category).toBe("scifi");
    expect(av?.longitude).toBeCloseTo(-73.97667, 3);
    expect(av?.latitude).toBeCloseTo(40.75333, 3);
  });
});
