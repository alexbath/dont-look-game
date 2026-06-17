# Tech Plan — Do Not See Me

**Engine:** Godot 4 (GDScript) unless blocked by export issues.

**Movement:** Tile/grid-based for MVP — aligns with LOS raycast, replay, and mobile readability.

**Mantra:** One room. One rule. One twist.

---

## Project Structure (Suggested)

```
dont-look-game/
├── project.godot
├── README.md
├── docs/                    # optional: move planning md here later
├── assets/
│   ├── sprites/             # placeholder pixel tiles
│   ├── audio/               # placeholder chiptune
│   └── fonts/
├── scenes/
│   ├── main.tscn
│   ├── game/
│   │   ├── GameRoot.tscn
│   │   ├── Room.tscn
│   │   ├── Player.tscn
│   │   ├── Copy.tscn
│   │   └── entities/        # Door, Plate, Crate, Camera, etc.
│   └── ui/
│       ├── HUD.tscn
│       ├── LevelSelect.tscn
│       └── CollapseOverlay.tscn
├── scripts/
│   ├── autoload/
│   │   ├── GameState.gd
│   │   ├── LevelLoader.gd
│   │   └── SaveManager.gd
│   ├── core/
│   │   ├── Grid.gd
│   │   ├── Direction.gd
│   │   ├── InputRecorder.gd
│   │   ├── ReplayController.gd
│   │   ├── LineOfSight.gd
│   │   └── TurnManager.gd
│   ├── actors/
│   │   ├── Player.gd
│   │   ├── Copy.gd
│   │   └── ObserverCamera.gd
│   └── levels/
│       └── LevelData.gd
├── levels/
│   ├── level_01.tres ... level_20.tres
│   └── level_schema.md
└── tests/                   # optional GUT tests
```

---

## Core Scenes / Nodes

| Scene | Role |
|-------|------|
| `GameRoot` | Tick loop, win/lose, rewind orchestration |
| `Room` | TileMap layers + entity spawns |
| `Player` | Active input, movement, facing |
| `Copy` | Replay-driven actor, sight emitter |
| `HUD` | Rewind button, pause, level name |
| `CollapseOverlay` | Game over flash + restart |

**Autoloads:** `GameState`, `SaveManager`, optionally `EventBus` for signals.

---

## Data Model

### LevelData (Resource)

```
level_id: int
title: String
size: Vector2i
tiles: Dictionary  # layer -> packed data or TileMap reference
spawn: Vector2i
exit: Vector2i
entities: Array[EntityDef]
tutorial_text: String
```

### EntityDef

```
type: enum (PLATE, DOOR, CRATE, CAMERA, MIRROR, PUDDLE, CURTAIN, ...)
position: Vector2i
properties: Dictionary  # e.g. camera_rotate_ticks, mirror_facing, puddle_reflect_dir
```

### RunState (per level attempt)

```
world_tick: int
player: { grid_pos, facing }
copies: Array[CopyState]
replay_timelines: Array[ReplayTimeline]  # frozen on rewind
door_states: Dictionary
crate_positions: Dictionary
```

### ReplayTimeline

```
inputs: Array[{ tick: int, action: enum(MOVE_N, MOVE_S, MOVE_E, MOVE_W, WAIT) }]
spawn_tick: int
```

---

## Input Recording Model

- **Clock:** Fixed discrete `world_tick` increments each time all actors resolve one step
- **Record:** On player action, append `{ tick, action }` to active `InputRecorder`
- **Facing:** Derived from last move direction; store in replay resolution
- **Interactions:** Pushes and plate toggles happen as consequence of move — re-sim from recorded moves (don't record separate "push" if deterministic from move into crate)

**On Rewind:**

1. Finalize current recorder → `ReplayTimeline` resource
2. Append to `replay_timelines`
3. Spawn `Copy` with that timeline at player spawn (or rewind checkpoint)
4. Reset `InputRecorder` and player to spawn
5. **Do not** reset door/crate world state **OR** reset fully — **MVP recommendation: full room reset on rewind** for simpler determinism (all copies re-sim from clean initial state except they replay historical inputs).  
   *Alternative:* persistent world with copy-only re-sim — harder. **Start with full reset + all copies replay from tick 0 each rewind.**

**Clarified MVP reset model:**

- On rewind: reset room to initial state, spawn all copies from all prior timelines, each replaying from tick 0 in parallel
- Current player control fresh
- Ensures determinism and avoids desync

---

## Replay Model

```
Copy._process_tick(tick):
  action = timeline.get_action(tick)
  if action: move_or_wait(action)
  update facing, interactions
```

- Copies use same `Grid.move_actor()` as player
- Tag `body.is_copy = true` for LOS emission
- After last action: hold position and facing

---

## Grid Movement

- Cardinal moves only
- One tile per tick per actor (player + all copies step together — **recommended simultaneous tick**)
- Resolution order: **all copies in spawn order, then player** (or player first for feel — pick one, test; document in `TurnManager`)
- Blocked move: actor stays, tick still advances

---

## Line-of-Sight Algorithm

**Single source of truth:** `LineOfSight.visible(from, facing, target_pos, room) -> bool`

1. Build forward ray(s) from copy/camera tile based on facing and cone width (MVP: forward line + optional 45° adjacent tiles OR Bresenham ray with width 1)
2. Step tile-by-tile until max range or blocker
3. Blockers: solid wall, closed door, darkness tile (opaque)
4. Windows/glass: do not block ray
5. Mirrors: on hit, reflect direction (90° from mirror orientation); decrement bounce budget
6. Puddles: if ray enters puddle tile, continue in **authored reflect direction** (one step)
7. If any ray path includes player tile → seen

**Cameras:** Same function with `from` = camera tile, facing = current rotation.

**Optimization:** Precompute static visibility for fixed cameras; dynamic for copies each tick.

---

## Reflection (Mirrors / Puddles)

**Mirrors:**

- Enum facing: N/S/E/W wall-mounted
- Incident ray reflects: classic 90° grid bounce based on mirror normal
- Max bounces: 3

**Puddles:**

- Floor tile with `reflect_dir` (N/E/S/W)
- When LOS ray enters puddle center, redirect once in `reflect_dir`, continue one tile minimum

Visual debug: draw ray paths in editor/dev mode.

---

## Camera Mechanic

- `ObserverCamera` node on grid
- Properties: `facing`, `rotate_every_n_ticks`, `rotate_clockwise`
- Each tick: if `tick % rotate_every_n_ticks == 0`, rotate facing
- Use `LineOfSight.visible()` with camera as emitter
- Seeing player → `GameRoot.trigger_collapse()`

No separate monitor room in MVP.

---

## Save / Progress Model

**Save file:** `user://save.json`

```json
{
  "version": 1,
  "levels_unlocked": 5,
  "levels_completed": [1, 2, 3],
  "settings": { "music": 0.8, "sfx": 1.0 }
}
```

- Unlock next level on completion
- No cloud, no account
- Optional: store best move count per level (post-MVP)

---

## Mobile Controls

**Primary:** Swipe one tile (swipe up/down/left/right)

**Secondary:** On-screen D-pad (4 buttons, corner layout)

**Rewind:** Dedicated button — confirm not required (fast loop); optional hold-to-confirm if mis-taps common

**Pause / Restart:** Corner icons

**Safe areas:** Respect notches; HUD inset

**Input buffer:** 1 tick optional for responsiveness

Test on Android device early (phase 15).

---

## Export Target

- Godot 4 Android export template
- Min SDK: align with Godot 4 defaults (document in project)
- Package id: e.g. `com.studio.donotseeme`
- Orientation: portrait locked initially
- Touchscreen only for MVP

---

## Testing Strategy

| Layer | What |
|-------|------|
| Unit (GUT) | `LineOfSight` rays, mirror bounce, puddle redirect, grid collision |
| Integration | Replay reproduces path; rewind spawns N copies |
| Level validation | Each level solvable (manual + optional brute-force script for tiny grids) |
| Device | Touch latency, FPS, export APK smoke test |

**Collapse tests:** Player visible tile → game over; player in darkness → safe; window sight-through case.

**Regression:** Levels 1–5 automated "golden path" replay scripts optional.

---

## Rendering / Art Pipeline (MVP)

- TileMap: 16×16 px tiles
- Palette: 16–32 colors
- Sight cone: semi-transparent ColorRect or tile overlay from LOS module
- No skeletal animation — slide sprites

---

## Audio (MVP)

- One ambient track per "zone" or one global track
- SFX: move blip, rewind whoosh, collapse sting, door, plate click
- Placeholder square-wave exports until final chiptune

---

## Implementation Strategy (Ordered)

1. `Grid` + `Player` move on TileMap
2. `InputRecorder` + tick counter
3. Rewind → `Copy` + `ReplayController`
4. `LineOfSight` + cone debug draw
5. Collapse on seen
6. Exit win
7. Plates, doors, crates
8. Windows → mirrors → cameras → puddles → curtains → darkness
9. Level loader + 20 levels
10. Save + level select
11. Android export

**Do not build features out of phase order** (see `ORCHESTRATION.md`).

---

## Key Technical Decisions (Defaults)

| Decision | Choice |
|----------|--------|
| Engine | Godot 4 |
| Language | GDScript |
| Movement | Grid, cardinal |
| Tick model | Simultaneous per global tick |
| Rewind reset | Full room reset; all copies replay parallel |
| LOS | Grid raycast, directional |
| Game over | Copy or camera sees **current player only** |
| Copies | Solid, replay-only |

---

## Open Technical Questions

- Portrait vs landscape lock?
- Copy resolution order vs player (affects tight timing puzzles)
- Full room reset vs persistent state on rewind
- GUT vs no automated tests for MVP
- Whether to use TileMapLayer custom data for mirrors/windows

Log decisions in `PROGRESS.md` when resolved.

**Cut rule:** If a feature does not support "avoid being seen by yourself," cut it.
