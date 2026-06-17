# Level Design Reference

## LevelData fields

```gdscript
# scripts/levels/LevelData.gd
@export var id: int
@export var title: String
@export var tutorial_text: String
@export var rows: PackedStringArray      # ASCII grid
@export var plates: Array                # [[px, py, dx, dy], ...]
@export var cameras: Array               # optional
@export var mirrors: Array               # optional
@export var puddles: Array               # optional
@export var curtains: Array              # optional
```

## South-chain template (proven pattern)

From `tools/generate_levels.mjs`:

```
Row:  P ... D ...     ← spawn, first door
Row:    + ##          ← plate below door; ## blocks bypass
Row:    ## ... E      ← wall under door; exit south on last section
```

Each section adds another door further south. Player drops to plate, REWINDs, copy holds while player goes north through open door.

## Meaningful-button audit script

For each plate entry `[px, py, dx, dy]` in order:

1. **Door necessity:** BFS from spawn to exit with door `(dx,dy)` treated as wall — path must not exist.
2. **Plate reachability:** BFS from spawn to `(px,py)` with only doors opened by *earlier* plates in the solution order — must exist.
3. **Rewind necessity:** Removing this plate from the level (and its doors always closed) — exit must become unreachable even with all other copies.
4. **Copy sight:** After rewinding at this plate, simulate copy positions when player runs to exit — player must have a valid dodge row.

Automated checks in `tools/validate_levels.mjs`:

- `noImpasse` — exit reachable without copies → **fail** (whole level broken)
- `solve` — finds move sequence: visit each unique plate → R → reach exit without sight death

## Simulator move order (match game)

Per tick:

1. All copies advance one step from replay
2. Player moves
3. Plates update from actor positions
4. LOS check: any copy sees player → death
5. Exit check

Rewind: append recording to timelines, reset player to spawn, spawn copy per timeline at spawn facing south.

## Files to keep in sync

| File | Role |
|------|------|
| `scripts/levels/AllLevels.gd` | **Shipped** level data |
| `tools/validate_levels.mjs` | Fast validator (may drift — compare to AllLevels) |
| `tools/validate_levels.py` | Python validator + solver (duplicate LEVELS list) |
| `tools/generate_levels.mjs` | Generator; overwrites AllLevels on 20/20 pass |

After manual edits to `AllLevels.gd`, run `node tools/validate_levels.mjs`. If levels fail, fix geometry or regenerate with `generate_levels.mjs` and customize from a passing base.

## Example: meaningful vs filler

**Good — level 10 Twin Gates**

```gdscript
{"plates": [[5, 2, 4, 1], [5, 2, 9, 1]]}
```

One physical plate opens two doors on the same row; both block the path to exit. One rewind, one copy, two doors — each door mandatory.

**Bad — decorative plate**

Plate opens a door in a wall the player never crosses. Validator may still pass if another plate opens the real door — playtest catches this; audit door tiles on BFS path to exit.

## Sight geometry tips

- Copy on plate row facing east/west (from approach path) sweeps the corridor — put player route one row **north**.
- More copies = more cones = tighter windows between safe tiles.
- Level 19 *Shadow* (slow_punk in audio, darkness in design doc): use `@` tiles so copy can look at player tile without seeing them.

## Teaching copy

Tutorial text pattern: **verb the mechanic** — e.g. "Drop to the plate below. REWIND — your copy holds it. Walk through the door."

Avoid: move-by-move spoilers.
