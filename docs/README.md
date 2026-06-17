# Do Not See Me

**One-sentence pitch:** Rewind time to spawn copies of yourself that replay your past actions — use them to solve puzzles, but if any copy sees you, the timeline collapses.

## Project Goal

Ship a tight, clever **$2.99-style** mobile puzzle game with one strong hook: **avoid being seen by yourself**. Small rooms, minimal pixel art, short levels, no bloat.

**Design mantra:** One room. One rule. One twist.

**Feature filter:** If a feature does not support "avoid being seen by yourself," cut it.

## MVP Scope

- Single-player, offline, no accounts
- ~20 hand-authored puzzle levels
- Grid/tile-based movement
- Core loop: move → rewind → copy replays → solve → reach exit without being seen
- Mechanics: rewind, copies, directional line of sight, walls, doors, pressure plates, pushable crates
- Visibility: sight cones, windows, glass, mirrors, puddles, cameras, darkness/fog, curtains
- Minimal placeholder pixel art and chiptune-style audio
- Level select + save progress
- Android / Google Play export (first target)
- Paid upfront — no ads in MVP

## Non-Goals (MVP)

- Multiplayer or async ghost replays
- Account system, cloud saves, leaderboards
- Ads, IAP, battle pass, live ops
- Procedural level generation
- Large overworld or narrative campaign
- Complex story, cutscenes, voice acting
- 3D, physics-heavy movement, free-roam exploration
- Desktop/console as launch priority (can follow later)
- Full art pipeline, animation polish, or orchestral score

## Target Platform

**Android / Google Play first.** Mobile-first controls (virtual D-pad or swipe-to-move). Portrait or landscape TBD during prototype — lean portrait for one-thumb play unless level readability suffers.

## Engine Recommendation

| Option | Verdict |
|--------|---------|
| **Godot 4** | **Recommended default** |
| Unity | Viable, but heavier for a tiny 2D puzzle |

### Why Godot 4

- Fast iteration for small 2D grid games
- Built-in tilemaps, scenes, signals — good fit for room-based puzzles
- Straightforward Android export
- Lightweight project; no license friction for a premium indie title
- GDScript is enough for MVP; C# optional if preferred
- Less engine overhead than Unity for a game with ~20 levels and simple rendering

**Default direction:** Godot 4, GDScript, tile/grid movement, 2D pixel viewport.

## Documentation Map

| File | Purpose |
|------|---------|
| `GAME_PREMISE.md` | Fantasy, tone, store copy, tutorial voice |
| `MECHANICS.md` | Rules, edge cases, MVP rulings |
| `LEVEL_DESIGN.md` | Principles, tutorial flow, first 20 levels |
| `TECH_PLAN.md` | Godot architecture, replay model, LOS |
| `ORCHESTRATION.md` | Phased build plan for AI/human dev |
| `PROGRESS.md` | Living tracker — update after every meaningful change |
| `RISKS_AND_UNKNOWNS.md` | Risks, mitigations, open decisions |

## Getting Started (for implementers)

1. Read `ORCHESTRATION.md` — work **one phase at a time**
2. Check `PROGRESS.md` for current phase and decisions
3. Implement against `MECHANICS.md` and `TECH_PLAN.md`
4. Author levels per `LEVEL_DESIGN.md`
5. Do not jump ahead. Do not overbuild.
