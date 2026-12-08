## Summary

<!-- Briefly describe the landmark or change in this PR. -->

## Type of Change

- [ ] New Landmark Pack (`src/landmarks/packs/<id>/`)
- [ ] Existing Landmark Refinement / Visual Upgrade
- [ ] Translation / i18n Improvement
- [ ] Bug Fix / Performance / Tooling

## New Landmark Checklist (if applicable)

- [ ] Created strictly inside `src/landmarks/packs/<id>/` (`manifest.ts` + `model.ts`) without editing shared registry files
- [ ] Model built at **1:1 meter scale** (Y-up, grounded cleanly at `y = 0`)
- [ ] Exposes `group.userData.setNightMode(isNight: boolean)` and verified in both day & night modes
- [ ] English locale (`locales.en`) is complete (`zh-CN` / `ja` optional)
- [ ] Verified true orientation (`modelHeading` / `+Z = North`) against satellite imagery on the main globe (`/`)
- [ ] Reference photo (if included) uses an open license (CC BY-SA / CC BY / CC0 / Public Domain) with valid `page` & `credit`
- [ ] Submission complies with the Content & Compliance Policy in `CONTRIBUTING.md` (no illegal, hateful, NSFW, commercial-ad, or unlicensed copyrighted content) and is contributed under the MIT License
- [ ] `npm test` and `npm run build` pass locally

## Preview & Globe Screenshots (Required)

<!-- Attach: (1) `preview.html?id=<id>&time=day`, (2) `preview.html?id=<id>&time=night`, and (3) a main-globe (`/`) screenshot showing satellite-map alignment. -->
