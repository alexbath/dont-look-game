# Level Design — Do Not See Me

Small hand-authored rooms. Each level teaches or tests **one** idea. Readable at a glance on a phone screen.

**Mantra:** One room. One rule. One twist.

**Cut rule:** If a feature does not support "avoid being seen by yourself," cut it.

---

## Level Design Principles

1. **One room, one twist** — don't combine three new mechanics at once
2. **Sight-readable** — cones visible before player commits; hiding spots obvious once taught
3. **Short solutions** — target 30 seconds to 3 minutes per level after tutorial
4. **Fair failure** — player understands *why* they were seen
5. **Copy choreography** — plan hiding beats, not frame-perfect twitch (except late camera levels)
6. **Copies as double-edged** — every rewind helps and hurts
7. **Grid clarity** — symmetric layouts where possible; avoid visual noise
8. **Danger scales with copies** — more copies = more cones = tighter stealth
9. **Teach with geometry** — walls and windows before mirrors and puddles
10. **Restart fast** — instant retry on collapse

---

## Readable Level Rules

- Max room size **MVP: ~12×12 tiles** (most smaller)
- Unique floor color for **darkness**, **plates**, **exit**
- Sight cones never hidden behind UI
- First introduction of a mechanic: **safe sandbox** (hard to fail accidentally)
- Second use: **real puzzle**
- Optional **skull icon** or ghost marker showing copy spawn path preview after first rewind (UX polish — defer if needed)

---

## Tutorial Sequence

Introduce in strict order. No optional skips in MVP tutorial chain (level select can unlock later).

| Step | Mechanic | Teaching method |
|------|----------|-----------------|
| 1 | Move to exit | Empty room, arrow tiles |
| 2 | Rewind + first copy | Dead-end forces rewind; copy harmless |
| 3 | Avoid sight | Copy walks past; one wall to hide behind |
| 4 | Pressure plate | Copy holds door open |
| 5 | Window sight-through | Wall looks safe but window exposes you |

---

## First 20 Level Concepts

### 1 — First Steps
**Twist:** None. Move to exit.  
**Goal:** Controls feel good on mobile.

### 2 — Split
**Twist:** Rewind creates first copy.  
**Goal:** Copy replays path; player reaches exit on second attempt via different route while copy repeats first path (copy doesn't look at player yet — route separation).

### 3 — Don't Look
**Twist:** Copy sight cone.  
**Goal:** Copy walks a patrol; player hides behind wall, reaches exit after copy passes.

### 4 — Hold the Door
**Twist:** Pressure plate.  
**Goal:** Stand on plate → rewind → copy holds plate → player slips through door. Must not cross copy sight.

### 5 — Behind You
**Twist:** Copy approaches from behind.  
**Goal:** Hide behind wall while copy passes; teaches timing and facing.

### 6 — Glass Lie
**Twist:** Window.  
**Goal:** Wall looks safe; copy sees through window — player must use deeper cover or timing.

### 7 — Closed Off
**Twist:** Door blocks sight.  
**Goal:** Door closed blocks copy LOS; player hides behind closed door while copy passes in adjacent hall.

### 8 — Bounce
**Twist:** Fixed mirror.  
**Goal:** Copy sight reflects; "safe" corridor isn't. Find mirror-shadow tile.

### 9 — Watched Hall
**Twist:** Fixed camera.  
**Goal:** Cross hallway in camera blind spot or between sweeps (simple fixed cone first).

### 10 — Puddle Glance
**Twist:** Puddle reflection (single authored direction).  
**Goal:** Narrow reflected sight catches player if they take obvious path.

### 11 — Two Timelines
**Twist:** Multiple copies needed.  
**Goal:** Two plates or two switches; two rewinds; weave through both sight paths.

### 12 — Too Many You
**Twist:** Over-copy danger.  
**Goal:** Deliberately need only 2 copies; third rewind makes room nearly unsolvable — teaches restraint.

### 13 — Blocked
**Twist:** Copy blocks corridor.  
**Goal:** Use copy as obstacle; go around while avoiding sight.

### 14 — Help Then Hurt
**Twist:** Copy opens route, later patrols it.  
**Goal:** Copy opens door early in replay; later walks toward player — plan hide before crossing.

### 15 — Sweep
**Twist:** Rotating camera.  
**Goal:** Time movement to rotation period; one clear safe window per cycle.

### 16 — Curtains
**Twist:** Curtain blocks window sight until plate opens curtain.  
**Goal:** Copy opens curtain later in timeline — player must finish before curtain opens OR hide after.

### 17 — Shadow
**Twist:** Darkness tile.  
**Goal:** Stand in shadow strip while copy looks directly at shadow tile from lit area — player safe.

### 18 — Turn the Glass
**Twist:** Rotatable mirror (single interaction before rewind or pre-placed states).  
**Goal:** Set mirror angle, then rewind so copy's sight reflects wrong way for them but player still safe. *(If rotatable mirrors slip scope: use second fixed mirror instead.)*

### 19 — Planned Failure
**Twist:** Intentional bad first timeline.  
**Goal:** First route positions copy on plate but exposes player; rewind again with shorter first timeline, then execute real path using copy from attempt 2 while copy 1 holds plate. *(Or simpler: one rewind where first path is deliberately "wrong" for sight but right for plate.)*

### 20 — Final Exam (MVP)
**Twist:** Combine copy + window + mirror + pressure plate.  
**Goal:** Multi-step solution using taught tools; no new mechanics. Room slightly larger but still readable.

---

## Difficulty Curve

| Levels | Focus | Difficulty |
|--------|-------|------------|
| 1–5 | Core loop, sight, plate | ★☆☆☆☆ |
| 6–10 | Environmental sight (window, door, mirror, camera, puddle) | ★★☆☆☆ |
| 11–14 | Multi-copy, blocking, timing interplay | ★★★☆☆ |
| 15–18 | Cameras, curtains, darkness, mirror twist | ★★★★☆ |
| 19–20 | Synthesis, planned failure | ★★★★☆ |

No ★★★★★ in MVP — save brutality for post-launch pack if ever.

---

## Introducing Mechanics Safely

1. **Show empty** — mechanic tile/object alone with no threat
2. **Show threat** — copy or camera demonstrates consequence in slow patrol
3. **Combine** — player solves under mild pressure
4. **Twist prior knowledge** — mirror/window subverts "wall = safe"

Never introduce mirror + puddle + rotating camera in one level.

---

## Avoiding Frustration

- Collapse → instant restart, no long death animation
- Optional **ghost path** showing last replay before rewind (post-MVP polish)
- Levels skippable after N failures **post-MVP**; MVP can use simple level select without gates
- Hint text on retry after 3 fails **optional**
- Validate solvability by hand before shipping each level
- Playtest on smallest target phone resolution

---

## Authoring Format (Suggested)

Per level JSON/TRES in Godot:

- Grid size, tile layers (wall, floor, darkness, window, mirror facing, puddle dir)
- Entity placements: plates, doors, cameras (rotation, period), crates
- Player spawn, exit
- Metadata: `intro_mechanic`, `par_moves`, `title`

See `TECH_PLAN.md` for data model.

---

## Post-MVP Level Ideas (Do Not Build Yet)

- Moving platforms with copy sync
- One-way vents (movement only)
- Copy-triggered lights toggling darkness
- Level editor for community

**Cut rule:** If a feature does not support "avoid being seen by yourself," cut it.
