# Mechanics — Do Not See Me

Grid/tile-based 2D puzzle game. All mechanics serve one goal: **reach the exit without any copy seeing the current player**.

**Mantra:** One room. One rule. One twist.

---

## Basic Mechanics

### Movement

**Description:** Player moves one tile at a time on a grid (cardinal directions). Optional wait/skip-turn action for timing puzzles.

**Why it exists:** Readable space for sight lines, replay, and mobile input.

**Player-facing rule:** Tap/swipe direction to move one tile. Cannot move into solid tiles.

**Implementation notes:** Discrete turns or fixed tick clock (e.g. 4–8 moves/sec max). Record input with tick index. Player and copies share movement resolver.

**Edge cases:**
- Diagonal movement → **MVP: no.** Cardinal only.
- Moving into copy → blocked (copies solid).
- Moving same tick as copy into same tile → **MVP: player move resolves after copy step for that tick, or use strict occupancy — pick one and document in code.** Default: copy occupies tile first; player move fails if occupied.

---

### Rewind

**Description:** Player rolls back to level start (or last checkpoint). Elapsed actions become a deterministic **replay timeline**. A **copy** spawns and performs that timeline forever (loop or stop at end — **MVP: loop from spawn** or **stop at last recorded action**; recommend **stop at end, hold position**).

**Why it exists:** Core hook — creates helpers and hazards.

**Player-facing rule:** Press **Rewind**. You return to start; everything you did replays as a copy.

**Implementation notes:** On rewind: serialize input list → spawn Copy with replay data → reset active player → increment timeline index. Unlimited rewinds allowed; each creates another copy.

**Edge cases:**
- Rewind with zero actions → no copy, or zero-length copy → **MVP: no copy if no moves recorded.**
- Rewind while copies exist → **MVP: existing copies persist; new copy added.**
- Rewind during game over → N/A (restart level).

---

### Timeline Copy Replay

**Description:** Copy executes recorded inputs on the same tick schedule, using same rules as player (doors, plates, crates if enabled).

**Why it exists:** Past you is the puzzle element.

**Player-facing rule:** Copies repeat your previous attempt exactly. They don't adapt.

**Implementation notes:** Copy is an actor with `replay_data[]` indexed by `world_tick`. Same grid collision and interaction handlers as player, tagged `is_copy`.

**Edge cases:**
- Copy reaches end of replay → **MVP: hold last position/facing.**
- Copy blocked mid-replay → **MVP: skip move attempt, continue next tick (deterministic).**
- Copy order when multiple → spawn order = timeline order; all advance on same global tick.

---

### Line of Sight

**Description:** Directional sight from copies (and cameras). If current player tile is visible, collapse.

**Why it exists:** The fatal rule.

**Player-facing rule:** Stay out of red/orange sight cones. Walls and closed doors block sight.

**Implementation notes:** Grid raycast from copy tile along facing direction (cone width **MVP: 90° or 3-tile cone — recommend 5 tiles deep, 45° each side OR full forward ray with width 1 tile; start with forward ray + optional peripheral tiles)**. Evaluate after movement each tick.

**Edge cases:** See Visibility Mechanics and Global Edge Cases below.

**MVP ruling:** Tile/grid raycast; directional based on **facing direction** at end of copy's tick.

---

### Game Over on Being Seen

**Description:** Any copy observing current player triggers immediate collapse (short animation + restart).

**Why it exists:** Stakes and identity of the hook.

**Player-facing rule:** If a copy sees you, you lose.

**Implementation notes:** After all moves for tick, run LOS pass: all copies → check vs player position. Optional brief grace frame **MVP: none.**

**Edge cases:**
- Multiple copies see player same tick → still one game over.
- Player on exit tile but seen same tick → **MVP: game over wins tie-breaker: seen first = loss** (or require unseen frame to win — **recommend loss if seen on completion tick**).

---

### Exit Tile / Goal

**Description:** Stepping on exit completes level if not game over.

**Why it exists:** Clear win condition.

**Player-facing rule:** Reach the glowing exit without being seen.

**Implementation notes:** Trigger win after movement + LOS check passes.

**Edge cases:** Exit requires door open → normal gating.

---

### Walls and Doors

**Description:** Walls block movement and sight. Doors block movement and sight when closed; open when switch/plate/copy interaction satisfied.

**Why it exists:** Routing, hiding, gating.

**Player-facing rule:** Closed doors are walls to sight and body.

**Implementation notes:** Door state in tile layer or room state machine.

**Edge cases:** Copy opens door in replay → door state timeline must be deterministic (record door toggles in replay or re-sim interactions).

---

### Pressure Plates

**Description:** Tile that activates while an entity (player or copy) stands on it.

**Why it exists:** Classic "hold the button" puzzles with copies.

**Player-facing rule:** Weight keeps switches active. Copies count.

**Implementation notes:** Plate → signal → door/gate. State evaluated each tick after positions update.

**Edge cases:** Copy walks off plate → door closes mid-player-route (intended).

---

### Pushable Crates / Blocks

**Description:** One-tile pushable objects; push into empty tiles only.

**Why it exists:** Block sight, block paths, hold plates (if plate under crate rules allow).

**Player-facing rule:** Walk into crate to push if space behind is free.

**Implementation notes:** Record crate moves in replay. Copies can push **MVP: yes if same push rules as player; defer if implementation slips schedule.**

**Edge cases:**
- Copy pushes crate into player → **MVP: player tile blocked from copy push start; if player moves into push line, resolve order via tick (copy moves first).**
- **MVP defer option:** crates player-only; copies pass through crates — **only if push+replay proves buggy.**

---

## Visibility Mechanics

### Direct Line of Sight

**Description:** Straight visibility along grid rays until blocker tile.

**Player-facing rule:** If you're in the lit cone ahead of a copy, you're seen.

**MVP ruling:** Grid raycast; walls/closed doors/darkness block.

---

### Sight Cones

**Description:** Visual overlay showing copy (and camera) vision.

**Why it exists:** Fairness — player must read threats.

**Player-facing rule:** Colored cone shows where copies look.

**Implementation notes:** Draw semi-transparent polygon or tile highlights from same LOS logic as gameplay (single source of truth).

**MVP ruling:** Always visible during play; subtle pulse on collapse.

---

### Windows

**Description:** Wall tile that blocks movement but **allows sight** through to beyond (one tile or full room line).

**Player-facing rule:** They can't walk through, but they can see through.

**MVP ruling:** Windows allow sight through; block movement.

---

### Glass Walls

**Description:** Like windows but may block movement depending on authoring; always allow sight.

**MVP ruling:** Treat as sight-transparent, movement-solid unless marked walkable (authoring).

---

### Mirrors (Reflect Line of Sight)

**Description:** Tiles that reflect sight rays at fixed angles (typically 90°).

**Why it exists:** Twist puzzles without new characters.

**Player-facing rule:** Sight bounces off mirrors like light.

**Implementation notes:** Ray march; on mirror tile, reflect direction; max bounces **MVP: 3**.

**MVP ruling:** Mirrors reflect copy and camera sight. Pre-placed fixed mirrors only (no rotation) unless level 18+ introduces rotatable mirror.

---

### Puddles (Limited Reflection)

**Description:** Floor tiles reflecting sight in **pre-authored direction** (not full physics mirror).

**Why it exists:** Surprise sight lines low to the ground.

**Player-facing rule:** Puddles bend sight in the direction shown (arrow in art).

**MVP ruling:** One outgoing direction per puddle, authored in level data. Max 1 bounce from puddle.

---

### Cameras (Artificial Observers)

**Description:** Fixed or rotating emitters using same LOS rules as copies; seeing player = collapse.

**Why it exists:** Timing and hallway pressure without adding copies.

**Player-facing rule:** Cameras watch like stationary eyes. Red sweep = danger.

**Implementation notes:** Rotate every N ticks or fixed cone. Tag as `observer` not `copy` for VFX but same fail condition.

**MVP ruling:** Camera seeing player = game over. Camera feed is direct sight (no separate "monitor room" unless authored as same LOS check).

---

### Darkness / Fog / Shadow Tiles

**Description:** Tiles that block or reduce sight into/out of them.

**Why it exists:** Hiding without walls.

**Player-facing rule:** Stand in shadow — copies can't see you there.

**MVP ruling:** Player in darkness tile = invisible to LOS (full block). Sight cannot pass **through** darkness tiles.

---

### Curtains / Blinds (Window Blockers)

**Description:** Toggle or stateful cover on windows; blocks sight until opened (by switch/plate) or until copy opens them in replay.

**MVP ruling:** When closed, window does not transmit sight. When open, behaves as window.

---

## Puzzle Dynamics (Emergent)

| Situation | Design use |
|-----------|------------|
| Copy holds plate | Gate open while you slip through |
| Copy opens door | Route creation |
| Copy blocks route | Accidental or intentional maze |
| Copy sees you later | Timing / hiding lesson |
| Copy as moving hazard | Intentional distraction |
| Mirror unsafe route | Teaches reflection |
| Camera timing | Wait for sweep |
| Puddle surprise | Teaches authored reflection |
| Glass cross-room sight | Multi-room readability test |

---

## Global Edge Cases — MVP Rulings

| Question | MVP Ruling |
|----------|------------|
| What counts as "seen"? | Player center tile intersects any active sight ray/cone from copy or camera after tick resolve. |
| Line of sight require facing direction? | **Yes.** Copies emit forward from facing (post-move). |
| Copies see through windows? | **Yes.** |
| Copies see via mirrors? | **Yes**, up to bounce limit. |
| Reflections count? | **Yes** if ray reaches player tile. |
| Two copies see each other? | **No effect.** Only copy/camera → **current player** matters. |
| Copy sees player through camera feed? | **Same as direct LOS** — if camera's cone hits player, game over. No separate monitor logic in MVP. |
| Current player sees copy? | **Allowed.** No penalty. |
| Same tile as copy? | **Blocked** — copies solid; cannot share tile. |
| Copies solid? | **Yes.** Block player and other copies. |
| Copies push crates? | **Yes** (preferred) or defer crates to post-MVP copy interaction. |
| Copies die? | **No.** Copies persist until level restart. |
| Copy-copy game over? | **No.** |

---

## Win / Lose Summary

| Event | Result |
|-------|--------|
| Player on exit, not seen | Win |
| Any copy sees player | Lose (collapse) |
| Any camera sees player | Lose |
| Player rewinds | New copy, player reset |
| Unlimited copies | Allowed; levels should punish excess |

---

## Out of Scope (MVP)

- Copy AI or path editing mid-level
- Partial rewind / branch scrubbing
- Stealth meters, noise, inventory
- Narrative choices
- Online features

**Cut rule:** If a feature does not support "avoid being seen by yourself," cut it.
