# Orchestration — AI Agent Operating Plan

How Cursor / AI agents (and humans) should build **Do Not See Me** without overbuilding.

**Mantra:** One room. One rule. One twist.

**Cut rule:** If a feature does not support "avoid being seen by yourself," cut it.

---

## Golden Rules

1. **One or two phases at a time.** Do not jump ahead.
2. **Update `PROGRESS.md` after every meaningful change** (phase shift, decision, bug, playtest note).
3. **Read before write:** `MECHANICS.md` for rules, `TECH_PLAN.md` for architecture, `LEVEL_DESIGN.md` for content scope.
4. **Smallest shippable slice** — placeholder art/audio until phases 13–14.
5. **No scope creep** — if it's not in the current phase, backlog it in `PROGRESS.md` → Open Questions.
6. **No code in planning phase** — phase 1 is docs only.
7. **Prefer boring code** — explicit grid logic over clever abstractions.
8. **Single source of truth for LOS** — gameplay and visuals share one module.
9. **Every level must be hand-playtested** before marking content phase done.
10. **When stuck, reduce scope** — cut crate-copy interaction, rotatable mirrors, etc. before slipping schedule.

---

## Phases

### Phase 1 — Planning docs only
**Deliverable:** All markdown planning files populated.  
**Definition of done:** Docs reviewed; `PROGRESS.md` shows phase 1 complete.  
**No code.**

### Phase 2 — Create Godot project
**Deliverable:** Godot 4 project, empty room scene, git-ready structure per `TECH_PLAN.md`.  
**DoD:** Project opens, runs blank scene, folder layout exists.

### Phase 3 — Implement grid movement
**Deliverable:** Player moves on grid, walls block, facing updates.  
**DoD:** Swipe/D-pad moves player one tile; collision works.

### Phase 4 — Implement rewind and replay copy
**Deliverable:** Record inputs, rewind spawns copy, copy replays path.  
**DoD:** One rewind creates one copy that repeats moves deterministically.

### Phase 5 — Implement line of sight
**Deliverable:** Directional LOS, debug cone overlay.  
**DoD:** Visual cone matches grid logic; walls block.

### Phase 6 — Implement game over collapse
**Deliverable:** Copy seeing player triggers collapse + restart.  
**DoD:** Entering cone loses; restart works; player seeing copy does not lose.

### Phase 7 — Implement switches/doors
**Deliverable:** Pressure plates, doors, optional crates.  
**DoD:** Copy can hold plate; door gates exit.

### Phase 8 — Implement windows
**Deliverable:** Sight-through, movement-block tiles.  
**DoD:** Level 6 geometry provable in-engine.

### Phase 9 — Implement mirrors
**Deliverable:** Reflective LOS with bounce limit.  
**DoD:** Level 8 scenario passes.

### Phase 10 — Implement cameras
**Deliverable:** Fixed + rotating observers.  
**DoD:** Camera sight triggers collapse; rotation works.

### Phase 11 — Implement puddles
**Deliverable:** Authored reflection direction on floor tiles.  
**DoD:** Level 10 scenario passes.

### Phase 12 — Build first 10 levels
**Deliverable:** Levels 1–10 playable via level loader.  
**DoD:** All win/lose conditions valid; tutorial text shown.

### Phase 13 — Add pixel art placeholder polish
**Deliverable:** Coherent 16×16 tileset, readable cones, UI pass.  
**DoD:** No debug-colored squares in player-facing build.

### Phase 14 — Add MIDI/chiptune audio placeholders
**Deliverable:** Loop + core SFX.  
**DoD:** Rewind/collapse/door have sound.

### Phase 15 — Android export spike
**Deliverable:** APK on device.  
**DoD:** Touch controls feel acceptable; document export steps in `PROGRESS.md`.

### Phase 16 — Playtest pass
**Deliverable:** Levels 11–20 built; full difficulty curve; friction fixes.  
**DoD:** 20 levels completable; no unwinnable levels; frustration notes logged.

### Phase 17 — Store-page prep
**Deliverable:** Icon, screenshots, description from `GAME_PREMISE.md`, privacy policy stub.  
**DoD:** Play Store listing draft ready; not necessarily published.

---

## File Ownership

| Area | Primary docs | Code home |
|------|--------------|-----------|
| Design rules | `MECHANICS.md` | `scripts/core/` |
| Level content | `LEVEL_DESIGN.md` | `levels/` |
| Architecture | `TECH_PLAN.md` | `scenes/`, `scripts/` |
| Schedule / state | `PROGRESS.md` | n/a |
| Risks | `RISKS_AND_UNKNOWNS.md` | n/a |
| Pitch / tone | `GAME_PREMISE.md` | UI strings |

**Do not** duplicate full mechanic specs in code comments — link to docs or keep comments minimal.

---

## Rules for Updating Docs

- **`PROGRESS.md`:** Update after every phase completion, major decision, or playtest session.
- **`MECHANICS.md`:** Update when MVP ruling changes — add date/note in `PROGRESS.md` changelog.
- **`TECH_PLAN.md`:** Update when architecture diverges (e.g. portrait → landscape).
- **`LEVEL_DESIGN.md`:** Update when level list changes; keep at 20 for MVP unless scope explicitly cut.
- **`RISKS_AND_UNKNOWNS.md`:** Update when risks materialize or close.
- **`README.md`:** Update if engine, platform, or MVP scope changes.

Do not write novels — bullet deltas are fine.

---

## Rules for Not Overbuilding

- No main menu beyond level select + settings until phase 16+
- No achievements, stars, leaderboards in MVP
- No level editor
- No procedural generation
- No narrative scenes
- No shader polish until phase 13
- No cloud save
- Defer copy-push-crates if behind schedule
- Defer rotatable mirrors (level 18) if behind — swap for fixed mirror puzzle

Ask: **Does this help the player avoid being seen by themselves?** If no, cut.

---

## How to Log Progress in `PROGRESS.md`

After each work session, update:

1. **Current phase** (number + name)
2. **Completed** — checkbox list of phases done
3. **In progress** — active task bullets
4. **Next up** — immediate next steps
5. **Decisions made** — append-only with date
6. **Open questions** — unresolved items
7. **Bugs/issues** — repro steps
8. **Playtest notes** — observations
9. **Change log** — one-line entries dated

**Example entry:**

```
2025-06-15 — Phase 4 complete. Rewind spawns copy; full room reset on rewind. Decision: copies resolve before player each tick.
```

---

## Agent Workflow (Suggested)

1. Read `PROGRESS.md` → confirm current phase
2. Read relevant section of `TECH_PLAN.md` + `MECHANICS.md`
3. Implement only that phase's DoD
4. Smoke test in editor
5. Update `PROGRESS.md`
6. Stop — do not start next phase in same session unless user explicitly asks

---

## Explicit Instruction

**Do not jump ahead. Complete one phase at a time. Update `PROGRESS.md` after every meaningful change.**

When the user says "continue the project," read `PROGRESS.md` first and resume at **Next up**.
