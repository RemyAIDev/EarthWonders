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
- [ ] Reference photo (if included) uses an open license (CC BY-SA / CC BY / CC0 / Public Domain) with valid `page` & `credit`
- [ ] `npm test` and `npm run build` pass locally

## Preview Screenshots (Day & Night)

<!-- Attach screenshots from `preview.html?id=<id>&time=day` and `time=night` (or globe close-up). -->
