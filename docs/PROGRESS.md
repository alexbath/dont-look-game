# Progress — Do Not See Me

Living tracker. **Update after every meaningful change.**

**Mantra:** One room. One rule. One twist.

---

## Current Phase

**Phase 17 — Store-page prep** ✅

---

## Completed

- [x] Phases 1–6 — Core loop (movement, rewind, LOS, collapse)
- [x] Phases 7–11 — Plates, doors, windows, mirrors, cameras, puddles, darkness, curtains
- [x] Phase 12 — Levels 1–10 via loader
- [x] Phase 16 — Levels 11–20 + level select + save
- [x] Phase 13 — Pixel tileset polish (16×16 tiles, no debug ColorRects)
- [x] Phase 14 — Placeholder chiptune-style SFX + ambient loop (`AudioManager`)
- [x] Phase 15 — Android export preset + `docs/ANDROID_EXPORT.md`
- [x] Phase 17 — Store listing draft + privacy policy stub

---

## In Progress

- Nothing — MVP feature-complete pending device export + playtest

---

## Next Up

1. Export APK to Android device (see `docs/ANDROID_EXPORT.md`)
2. Playtest all 20 levels on phone; log issues below
3. Replace placeholder audio/art if desired before store submit

---

## Decisions Made

| Date | Decision |
|------|----------|
| 2026-06-15 | Android package id: **`com.studio.donotseeme`** |
| 2026-06-15 | Art phase: **16×16 tileset** for all room elements |
| 2026-06-15 | Audio: **procedural WAV placeholders** via `AudioManager` autoload |
| 2026-06-15 | Level 18: fixed dual mirrors (rotatable deferred) |
| 2026-06-15 | Crates: deferred |

---

## Open Questions

- [ ] Playtest validation per level on device
- [ ] Support email for store listing + privacy policy
- [ ] Final price point confirmation ($2.99 suggested)

---

## Bugs / Issues

*(log during playtest)*

---

## Playtest Notes

- F5 → Level Select (20 levels, sequential unlock)
- SFX: move, rewind, collapse, win, door
- Ambient loop on menu + gameplay

---

## Android Export

See **`docs/ANDROID_EXPORT.md`**. Preset in `export_presets.cfg`.

| Step | Status |
|------|--------|
| Export preset configured | ✅ |
| APK built on device | ☐ (requires local SDK/JDK) |
| Touch controls verified | ☐ |

---

## Change Log

| Date | Change |
|------|--------|
| 2026-06-15 | Phases 7–16: mechanics + 20 levels |
| 2026-06-15 | Levels 1–10 redesigned around **plate + multi-rewind** choreography |
| 2026-06-15 | Sight cones made brighter/thicker |
