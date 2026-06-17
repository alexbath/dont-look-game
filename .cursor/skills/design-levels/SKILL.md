---
name: design-levels
description: >-
  Design challenging Do Not See Me puzzle levels where every pressure plate is
  mandatory and solvable. Use when authoring, redesigning, or reviewing levels,
  plates, doors, AllLevels.gd, or when the user asks for good/challenging levels
  or meaningful buttons.
---

# Design Challenging Levels — Do Not See Me

**Mantra:** One room. One rule. One twist.

**Non-negotiable:** Every plate (`+`) must be **mandatory** — skipping it or skipping its rewind must make the exit unreachable or cause a sight collapse on the only viable route.

## Before You Edit

Read (only what you need):

| File | Why |
|------|-----|
| `docs/LEVEL_DESIGN.md` | Principles, difficulty curve, teaching order |
| `docs/MECHANICS.md` | Rewind, copies, LOS, plates, doors |
| `scripts/levels/AllLevels.gd` | **Source of truth** for shipped levels |
| `tools/generate_levels.mjs` | Validated generator + writes `AllLevels.gd` when all pass |

## Level Authoring Format

Levels live in `scripts/levels/AllLevels.gd` via `LevelData.make()`:

```gdscript
LevelData.make(
    id, "Title",
    "Short tutorial hint shown in HUD.",
    ["##########", "#P..D...E#", "#..+.....#", "##########"],
    {"plates": [[plate_x, plate_y, door_x, door_y], ...]}
)
```

### Tile legend

| Char | Meaning |
|------|---------|
| `#` | Wall (blocks move + sight) |
| `P` | Player spawn |
| `E` | Exit |
| `D` | Door (closed until plate held) |
| `+` | Pressure plate (also mark in `plates` array) |
| `@` | Darkness (blocks sight into tile) |
| `O` | Window (blocks move, sight passes through) |

### Plate wiring

`[plate_x, plate_y, door_x, door_y]` — when **any** actor stands on the plate, linked door(s) open.

- One plate may open **multiple** doors — only when **all** those doors gate progress (see Twin Gates, level 10).
- Plates below doors, `##` beside doors to block sneaking past closed doors — standard pattern in `generate_levels.mjs`.

Optional extras (later levels): `cameras`, `mirrors`, `puddles`, `curtains` in the extras dict. See `scripts/levels/LevelData.gd`.

## What Makes a Button Meaningful

A plate is **meaningful** when ALL of these hold:

1. **Gates progress** — Its door(s) block the only path to the exit (or to the next plate). Without a copy holding it, the player cannot finish.
2. **Requires its own rewind** — The player must physically reach this plate, then REWIND. You cannot open this door using only copies from earlier rewinds (unless that is the explicit puzzle twist).
3. **Unique job** — It is not a duplicate opener for a door already held by another copy on the winning run.
4. **Copy matters** — Either the copy **holds** the plate, **blocks** a corridor, or **threatens sight** on the row/route the player must use. A plate whose copy stands harmlessly off-path is filler.
5. **Forced order** — Geometry prevents reaching plate N+1 before plate N's rewind (walls, closed doors, distance).

### Anti-patterns (reject or redesign)

| Bad pattern | Why |
|-------------|-----|
| Exit reachable with zero rewinds | No puzzle — validator flags `NO IMPASSE` |
| Same plate coords repeated in `plates` array opening many doors | Usually lazy filler; split into distinct plates or one multi-door twist with clear layout |
| Plate reachable before prior door opens | Player can rewind out of order; breaks difficulty |
| N identical south-chain sections with no new constraint | Tedious, not challenging — add walls, sight lanes, dual-door, or branching |
| Plate opens a door the player already passed | Door is decorative |
| Extra rewinds that don't change door state | Punishes without purpose |

### Good twist patterns

- **Twin Gates** — one plate, two doors, both required on path.
- **Double Duty** — two early plates must stay held; two rewinds before final run.
- **Eyes On You** — copies face into corridor; player slips on row **above** plate row.
- **Plan Ahead** — plates behind walls; route planning before committing rewinds.
- **The Labyrinth** — same plate count but wall columns force detours.

Each level should introduce **one** new idea OR **one** harder combination — not both at once.

## Design Workflow

Copy this checklist and complete it:

```
Level design: L__ — "Title"
- [ ] 1. State the twist in one sentence
- [ ] 2. Sketch ASCII grid (all rows equal width)
- [ ] 3. List each plate: which door(s), why unreachable without it
- [ ] 4. Count rewinds = unique plate positions required
- [ ] 5. Mark copy sight rows — player path must avoid cones
- [ ] 6. Implement in AllLevels.gd
- [ ] 7. Run validation (below)
- [ ] 8. Playtest F5 — fair failure, 30s–3min solution
```

### Step-by-step

1. **Pick one twist** from `docs/LEVEL_DESIGN.md` difficulty band.
2. **Lay out impassable exit** — with all doors closed and no copies, exit must be unreachable.
3. **Place plates in dependency order** — each plate behind the previous door (or a teaching exception for level 1).
4. **Add sight pressure** — after 2+ copies, require hiding row / timing; danger scales with copy count.
5. **Write tutorial text** — tell the player the *strategy*, not the move sequence.
6. **Validate** before calling done.

## Validation (required)

### Option A — Regenerate validated button pack

When redesigning many levels or fixing drift:

```bash
node tools/generate_levels.mjs
```

On success: rewrites `scripts/levels/AllLevels.gd` and `docs/LEVEL_SOLUTIONS.md`. Customize generated levels **one at a time**, re-run until all 20 pass.

### Option B — Validate current shipped levels

```bash
node tools/validate_levels.mjs
```

Checks: row width consistency, exit requires copies (`NO IMPASSE` = bad), solvability with sight.

Also sync `tools/validate_levels.py` LEVELS array if you use Python — it must mirror `AllLevels.gd`.

**Pass criteria:** 20/20 OK. Never ship row errors, impasse failures, or unsolvable levels.

## Difficulty Curve (levels 1–20)

| Levels | Focus | Plates (typical) |
|--------|-------|------------------|
| 1–3 | Teach plate + rewind | 1–2 |
| 4–6 | Multi-plate order + first sight dodge | 2–3 |
| 7–9 | Longer chains, walls between sections | 3–5 |
| 10 | Twist: one plate → two doors | 1 (2 doors) |
| 11–15 | Deeper chains + sight weaving | 3–6 |
| 16 | Twist: two plates must stay held | 3 |
| 17–20 | Final exam — longest chains, tight sight | 6–8 |

Increase **depth** (rewinds) and **sight density**, not room size beyond ~12×12.

## Room Rules

- All rows **same width** (border `#` included).
- Max ~12×12 tiles for phone readability.
- Closed door = wall for movement and sight.
- Copies spawn at `P`, replay recorded moves, face last move direction, hold position at end of replay.
- Player loses if any copy sees player after a move.

## Output When Delivering Levels

Provide:

1. ASCII map
2. Plate table: `plate (x,y) → door (x,y)` + why mandatory
3. Expected rewind count
4. Validation result (pass/fail per level)
5. One-line player hint

For detailed schema and simulator behavior, see [reference.md](reference.md).
