import { describe, expect, it } from "vitest";
import { BUILTIN_REFERENCE_PHOTOS, getReferencePhoto, REFERENCE_PHOTOS, resolvePhotoUrl } from "../src/data/referencePhotos";
import { BUILTIN_WONDERS, WONDERS } from "../src/wonders";

describe("Reference Photos Catalog & URL Resolver", () => {
  it("covers all built-in wonders and validates any optional pack reference photo entries", () => {
    expect(Object.keys(BUILTIN_REFERENCE_PHOTOS).length).toBe(BUILTIN_WONDERS.length);

    for (const wonder of BUILTIN_WONDERS) {
      const photo = getReferencePhoto(wonder.id);
      expect(photo, `Missing reference photo for built-in wonder ${wonder.id}`).toBeDefined();
      expect(photo?.image).toBeTruthy();
      expect(photo?.page).toMatch(/^https?:\/\//);
      expect(photo?.credit).toBeTruthy();
      expect(photo?.alt).toBeTruthy();
    }

    for (const wonder of WONDERS) {
      const photo = REFERENCE_PHOTOS[wonder.id];
      if (!photo) continue;
      expect(photo.image).toBeTruthy();
      expect(photo.page).toMatch(/^https?:\/\//);
      expect(photo.credit).toBeTruthy();
      expect(photo.alt).toBeTruthy();
    }
  });

  it("resolvePhotoUrl resolves relative and absolute paths properly", () => {
    expect(resolvePhotoUrl("https://example.com/photo.jpg")).toBe("https://example.com/photo.jpg");
    expect(resolvePhotoUrl("http://example.com/photo.jpg")).toBe("http://example.com/photo.jpg");
    expect(resolvePhotoUrl("")).toBe("");

    const resolved = resolvePhotoUrl("/photos/giza.jpg");
    expect(resolved).toContain("photos/giza.jpg");
  });
});
