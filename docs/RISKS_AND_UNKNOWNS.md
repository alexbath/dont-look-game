# Risks and Unknowns — Do Not See Me

Practical risks for a tiny indie puzzle game. Each entry: impact, mitigation, MVP decision.

**Mantra:** One room. One rule. One twist.

---

## 1. Mechanic may be too hard to understand

**Risk:** Rewind + copy + stealth sight is three ideas at once.

**Impact:** High — players bounce off before "aha" moment.

**Mitigation:** Strict tutorial levels 1–5; one mechanic per level; clear sight cone art; collapse explains "You were seen."

**MVP decision:** Levels 1–5 are mandatory tutorial chain with inline text from `GAME_PREMISE.md`. No skip in first playthrough.

---

## 2. Line of sight may feel unfair

**Risk:** Player feels cheated by off-screen or fast-moving cones.

**Impact:** High — bad reviews, refund requests.

**Mitigation:** Always draw cones; cap room size; no off-screen copy patrol without telegraph; instant retry; playtest on phone.

**MVP decision:** Cones always visible; max ~12×12 rooms; no blind-collapse from unseen copy.

---

## 3. Reflection rules may become confusing

**Risk:** Mirrors + puddles + windows overlap; players can't predict sight.

**Impact:** Medium–high — puzzles feel random.

**Mitigation:** Introduce separately (levels 6–10); puddles use visible arrow; mirror max 3 bounces; dev ray debug mode.

**MVP decision:** Puddles = single authored direction only. No rotatable mirrors unless schedule allows — fixed fallback for level 18.

---

## 4. Unlimited copies — performance and design

**Risk:** Many copies = many LOS checks + unreadable room.

**Impact:** Medium — FPS drop; puzzle noise.

**Mitigation:** Level design caps useful copies at 2–3; optional soft cap (e.g. 5) if needed; efficient LOS (grid rays, small maps).

**MVP decision:** Unlimited in code; levels 11–12 teach restraint. Add hard cap only if perf demands.

---

## 5. Puzzle authoring may become too complex

**Risk:** Hand-building 20 levels with replay determinism is tedious and error-prone.

**Impact:** Medium — unwinnable or trivial levels ship.

**Mitigation:** Simple level schema; validation checklist; brute-force solver script for tiny grids optional.

**MVP decision:** JSON/TRES level format; manual solvability pass required per level before phase 12/16 sign-off.

---

## 6. Mobile controls may feel bad

**Risk:** Swipes misread; rewind mis-tapped; grid feels sluggish.

**Impact:** High — mobile-first game fails on device.

**Mitigation:** Swipe + D-pad option; large rewind button; input buffer 1 tick; Android export spike early (phase 15, ideally sooner smoke test).

**MVP decision:** Swipe primary, D-pad secondary; test on real Android by phase 15 at latest.

---

## 7. Game may need strong tutorialization

**Risk:** Store page promises clever puzzles; players don't understand rewind.

**Impact:** Medium — poor retention.

**Mitigation:** Levels 1–5 zero-fail design; short text bubbles; optional retry hints after 3 fails (post-MVP).

**MVP decision:** Inline tutorial text required for levels 1–5; no separate tutorial scene.

---

## 8. Godot Android export may require setup work

**Risk:** JDK/SDK/export templates friction delays ship.

**Impact:** Medium — blocks release milestone.

**Mitigation:** Phase 15 dedicated spike; document steps in `PROGRESS.md`; use LTS Godot version.

**MVP decision:** Target Godot 4.x stable; Android export is phase 15 DoD, not day-one assumption.

---

## 9. Art / music scope creep

**Risk:** Pixel polish and chiptune composition expand timeline.

**Impact:** Medium — never ships.

**Mitigation:** Placeholder blocks until phases 13–14; 16-color palette; one music loop; SFX list capped at ~6 sounds.

**MVP decision:** Placeholder art acceptable through phase 12; polish phases time-boxed.

---

## 10. Similar games may already exist

**Risk:** Time-loop / clone puzzles exist (Braid-adjacent, rewind platformers, stealth games).

**Impact:** Low–medium — discovery and differentiation.

**Mitigation:** Lead with **"don't let your copies see you"** in store copy; tight level count; minimalist mobile packaging.

**MVP decision:** Differentiate on sight-rule + mobile micro-puzzles, not on rewind alone.

---

## 11. Rewind determinism bugs

**Risk:** Copy replay desyncs from recorded path (doors, crates, tick order).

**Impact:** High — core mechanic broken.

**Mitigation:** Full room reset on rewind; single `TurnManager`; golden-path tests for levels 1–5.

**MVP decision:** Full reset model; copies + player share one movement resolver.

---

## 12. Copy tick order ambiguity

**Risk:** Player and copy entering same tile same tick causes confusion.

**Impact:** Medium — feels buggy.

**Mitigation:** Document order in `TurnManager`; test edge cases; copies solid.

**MVP decision:** Copies resolve before player (tentative — confirm in phase 4 playtest).

---

## 13. Store discoverability as premium tiny game

**Risk:** $2.99 premium puzzle without ads is hard to market.

**Impact:** Medium — commercial, not technical.

**Mitigation:** Strong hook in title; short demo video showing collapse; 20 complete levels = clear value.

**MVP decision:** Out of scope for code phases; phase 17 store prep only.

---

## 14. Feature creep from visibility toys

**Risk:** Cameras, curtains, darkness, mirrors each add code surface.

**Impact:** Medium — schedule slip.

**Mitigation:** Phased implementation per `ORCHESTRATION.md`; cut curtain or puddle if slip.

**MVP decision:** Priority order: windows → mirrors → cameras → puddles → curtains → darkness. Cut from bottom if needed.

---

## Summary — Top Risks to Watch

1. LOS fairness (always show cones)
2. Tutorial clarity (levels 1–5)
3. Mobile controls (real device test)
4. Rewind/replay determinism
5. Scope creep (cut rule enforced)

Log new risks in this file and reference in `PROGRESS.md` when they materialize.

**Cut rule:** If a feature does not support "avoid being seen by yourself," cut it.
