#!/usr/bin/env python3
"""Playtest all 20 button levels — validates impasse + finds solutions."""

from __future__ import annotations

import sys
from collections import deque
from dataclasses import dataclass, field
from typing import Optional

N, S, E, W = 0, 1, 2, 3
DIRS = {N: (0, -1), S: (0, 1), E: (1, 0), W: (-1, 0)}
NAMES = {N: "N", S: "S", E: "E", W: "W"}


@dataclass
class LevelDef:
    id: int
    title: str
    rows: list[str]
    plates: list[tuple[int, int, int, int]] = field(default_factory=list)


@dataclass
class RoomState:
    size: tuple[int, int]
    spawn: tuple[int, int]
    exit: tuple[int, int]
    walls: set[tuple[int, int]]
    doors: set[tuple[int, int]]
    door_open: dict[tuple[int, int], bool]
    plates: set[tuple[int, int]]
    plate_to_doors: dict[tuple[int, int], list[tuple[int, int]]]
    darkness: set[tuple[int, int]]
    windows: set[tuple[int, int]]

    @classmethod
    def from_level(cls, level: LevelDef) -> RoomState:
        walls, doors, plates, darkness, windows = set(), set(), set(), set(), set()
        spawn = exit_cell = (0, 0)
        for y, row in enumerate(level.rows):
            for x, ch in enumerate(row):
                c = (x, y)
                if ch == "#":
                    walls.add(c)
                elif ch == "P":
                    spawn = c
                elif ch == "E":
                    exit_cell = c
                elif ch == "D":
                    doors.add(c)
                elif ch == "+":
                    plates.add(c)
                elif ch == "@":
                    darkness.add(c)
                elif ch == "O":
                    windows.add(c)
        door_open = {d: False for d in doors}
        plate_to_doors: dict[tuple[int, int], list[tuple[int, int]]] = {}
        for px, py, dx, dy in level.plates:
            p, d = (px, py), (dx, dy)
            plates.add(p)
            doors.add(d)
            door_open.setdefault(d, False)
            plate_to_doors.setdefault(p, []).append(d)
        w = max(len(r) for r in level.rows)
        h = len(level.rows)
        return cls(
            size=(w, h),
            spawn=spawn,
            exit=exit_cell,
            walls=walls,
            doors=doors,
            door_open=dict(door_open),
            plates=plates,
            plate_to_doors=plate_to_doors,
            darkness=darkness,
            windows=windows,
        )

    def duplicate(self) -> RoomState:
        import copy

        return copy.deepcopy(self)

    def reset_dynamic(self) -> None:
        for d in self.doors:
            self.door_open[d] = False

    def in_bounds(self, cell: tuple[int, int]) -> bool:
        return 0 <= cell[0] < self.size[0] and 0 <= cell[1] < self.size[1]

    def walkable(self, cell: tuple[int, int]) -> bool:
        if not self.in_bounds(cell):
            return False
        if cell in self.walls or cell in self.windows:
            return False
        if cell in self.doors and not self.door_open.get(cell, False):
            return False
        return True

    def transparent(self, cell: tuple[int, int]) -> bool:
        if not self.in_bounds(cell):
            return False
        if cell in self.walls or cell in self.darkness:
            return False
        if cell in self.doors and not self.door_open.get(cell, False):
            return False
        return True

    def update_plates(self, actors: list[tuple[int, int]]) -> None:
        s = set(actors)
        for plate, linked in self.plate_to_doors.items():
            active = plate in s
            for door in linked:
                self.door_open[door] = active


@dataclass
class Copy:
    pos: tuple[int, int]
    facing: int
    timeline: list[tuple[int, int]]

    def tick(self, world_tick: int, walkable, blocked: set[tuple[int, int]]) -> None:
        direction = None
        for t, d in self.timeline:
            if t == world_tick:
                direction = d
                break
        if direction is None:
            return
        self.facing = direction
        nxt = (self.pos[0] + DIRS[direction][0], self.pos[1] + DIRS[direction][1])
        if nxt not in blocked and walkable(nxt):
            self.pos = nxt


def cone_cells(state: RoomState, origin: tuple[int, int], facing: int) -> set[tuple[int, int]]:
    cells: set[tuple[int, int]] = set()
    direction = facing
    current = (origin[0] + DIRS[direction][0], origin[1] + DIRS[direction][1])
    steps = 0
    while steps < 12:
        if not state.in_bounds(current):
            break
        if not state.transparent(current):
            break
        cells.add(current)
        current = (current[0] + DIRS[direction][0], current[1] + DIRS[direction][1])
        steps += 1
    return cells


def seen(state: RoomState, origin: tuple[int, int], facing: int, target: tuple[int, int]) -> bool:
    if origin == target or target in state.darkness:
        return False
    return target in cone_cells(state, origin, facing)


class Simulator:
    def __init__(self, level: LevelDef):
        self.level = level
        self.initial = RoomState.from_level(level)
        self.reset()

    def reset(self) -> None:
        self.state = self.initial.duplicate()
        self.player = self.state.spawn
        self.world_tick = 0
        self.recording: list[tuple[int, int]] = []
        self.timelines: list[list[tuple[int, int]]] = []
        self.copies: list[Copy] = []
        self.won = False
        self.died = False
        self.log: list[str] = []

    def rewind(self) -> None:
        if self.won or self.died:
            return
        if self.recording:
            self.timelines.append(list(self.recording))
        self.state = self.initial.duplicate()
        self.player = self.state.spawn
        self.copies = [Copy(self.state.spawn, S, list(tl)) for tl in self.timelines]
        self.recording = []
        self.world_tick = 0
        self.log.append("R")

    def move(self, direction: int) -> bool:
        if self.won or self.died:
            return False
        copy_blocked = {c.pos for c in self.copies}
        for c in self.copies:
            blocked = copy_blocked - {c.pos} | {self.player}
            c.tick(self.world_tick, self.state.walkable, blocked)

        target = (self.player[0] + DIRS[direction][0], self.player[1] + DIRS[direction][1])
        blocked = copy_blocked | {self.player}
        if target not in blocked and self.state.walkable(target):
            self.player = target

        self.recording.append((self.world_tick, direction))
        self.world_tick += 1
        actors = [self.player] + [c.pos for c in self.copies]
        self.state.update_plates(actors)

        for c in self.copies:
            if seen(self.state, c.pos, c.facing, self.player):
                self.died = True
                self.log.append(NAMES[direction])
                return False

        self.log.append(NAMES[direction])
        if self.player == self.state.exit:
            self.won = True
            return True
        return True

    def run(self, script: list) -> tuple[bool, str]:
        self.reset()
        for token in script:
            if token == "R":
                self.rewind()
            else:
                d = {"N": N, "S": S, "E": E, "W": W}[token]
                self.move(d)
                if self.died:
                    return False, f"died at {' '.join(self.log)} pos={self.player}"
                if self.won:
                    return True, " ".join(self.log)
        if self.won:
            return True, " ".join(self.log)
        return False, f"incomplete at {' '.join(self.log)} pos={self.player}"


def exit_without_copies(level: LevelDef) -> bool:
    state = RoomState.from_level(level)
    q = deque([state.spawn])
    seen_set = {state.spawn}
    while q:
        cell = q.popleft()
        if cell == state.exit:
            return True
        for d in (N, S, E, W):
            nxt = (cell[0] + DIRS[d][0], cell[1] + DIRS[d][1])
            if nxt in seen_set:
                continue
            if state.walkable(nxt):
                seen_set.add(nxt)
                q.append(nxt)
    return False


def bfs_path(walkable_fn, start: tuple[int, int], goal: tuple[int, int]) -> Optional[list[int]]:
    q = deque([(start, [])])
    seen_p = {start}
    while q:
        pos, path = q.popleft()
        if pos == goal:
            return path
        for d in (N, S, E, W):
            nxt = (pos[0] + DIRS[d][0], pos[1] + DIRS[d][1])
            if nxt in seen_p:
                continue
            if walkable_fn(nxt):
                seen_p.add(nxt)
                q.append((nxt, path + [d]))
    return None


def dirs_to_script(path: list[int]) -> list[str]:
    return [NAMES[d] for d in path]


def solve_level(level: LevelDef) -> Optional[list[str]]:
    """Greedy: visit plates in listed order, rewind after each, then exit."""
    initial = RoomState.from_level(level)
    plate_order = []
    seen_plates = set()
    for px, py, _, _ in level.plates:
        p = (px, py)
        if p not in seen_plates:
            plate_order.append(p)
            seen_plates.add(p)

    sim = Simulator(level)
    script: list[str] = []

    for plate in plate_order:
        path = bfs_path(sim.state.walkable, sim.player, plate)
        if path is None:
            return None
        for d in path:
            script.append(NAMES[d])
            sim.move(d)
            if sim.died:
                return None
        script.append("R")
        sim.rewind()

    path = bfs_path(sim.state.walkable, sim.player, sim.state.exit)
    if path is None:
        return None
    for d in path:
        script.append(NAMES[d])
        sim.move(d)
        if sim.died:
            # retry exit with BFS avoiding copy cones — try all paths
            return solve_level_brute(level, plate_order)
        if sim.won:
            return script
    return script if sim.won else solve_level_brute(level, plate_order)


def solve_level_brute(level: LevelDef, plate_order: list[tuple[int, int]]) -> Optional[list[str]]:
    """After plates recorded, BFS over move sequences for exit avoiding sight."""
    sim = Simulator(level)
    # replay plate collection
    for plate in plate_order:
        path = bfs_path(sim.state.walkable, sim.player, plate)
        if not path:
            return None
        for d in path:
            sim.move(d)
        sim.rewind()

    # BFS exit: state = (player_pos, tick)
    start = (sim.player, 0)
    max_tick = 80
    q = deque([(sim.player, [])])
    visited = set()

    while q:
        pos, moves = q.popleft()
        if len(moves) > max_tick:
            continue
        key = (pos, len(moves))
        if key in visited:
            continue
        visited.add(key)

        test = Simulator(level)
        full = []
        pi = 0
        for plate in plate_order:
            path = bfs_path(test.state.walkable, test.player, plate)
            if not path:
                return None
            for d in path:
                full.append(NAMES[d])
                test.move(d)
            full.append("R")
            test.rewind()
        for m in moves:
            d = {"N": N, "S": S, "E": E, "W": W}[m]
            test.move(d)
            if test.died:
                break
            if test.won:
                return full + moves
        else:
            if test.won:
                return full + moves
            for d in (N, S, E, W):
                q.append(((pos[0] + DIRS[d][0], pos[1] + DIRS[d][1]), moves + [NAMES[d]]))
    return None


def validate_rows(level: LevelDef) -> list[str]:
    errors = []
    w = max(len(r) for r in level.rows)
    for i, row in enumerate(level.rows):
        if len(row) != w:
            errors.append(f"row {i} width {len(row)} != {w}")
    state = RoomState.from_level(level)
    for px, py, dx, dy in level.plates:
        if (px, py) not in state.plates and (px, py) not in {
            (x, y) for y, row in enumerate(level.rows) for x, ch in enumerate(row) if ch == "+"
        }:
            pass
        if not state.in_bounds((px, py)):
            errors.append(f"plate ({px},{py}) out of bounds")
        if not state.in_bounds((dx, dy)):
            errors.append(f"door ({dx},{dy}) out of bounds")
    return errors


# ── Level definitions (mirror AllLevels.gd) ───────────────────────────────

LEVELS: list[LevelDef] = [
    LevelDef(1, "Hold It", ["##########", "#P..D...E#", "#..+.....#", "##########"], [(3, 2, 4, 1)]),
    LevelDef(
        2,
        "Middle Button",
        ["###########", "#P....D...#", "#....+....#", "#.......E.#", "###########"],
        [(5, 2, 5, 1)],
    ),
    LevelDef(
        3,
        "Two Buttons",
        [
            "#############",
            "#P..D.......#",
            "#..+##......#",
            "#..##.......#",
            "#....D......#",
            "#....+##....#",
            "#....##....E#",
            "#############",
        ],
        [(3, 2, 4, 1), (5, 5, 5, 4)],
    ),
    LevelDef(
        4,
        "Deep Press",
        ["#############", "#P..D.......#", "#..+........#", "#...####....#", "#.....+..D.E#", "#############"],
        [(3, 2, 4, 1), (6, 4, 9, 4)],
    ),
    LevelDef(
        5,
        "Eyes On You",
        [
            "#############",
            "#P..D.......#",
            "#..+........#",
            "#...........#",
            "#....+..D...#",
            "#.........E.#",
            "#############",
        ],
        [(3, 2, 4, 1), (5, 4, 8, 4)],
    ),
    LevelDef(
        6,
        "Three Timelines",
        [
            "#############",
            "#P..D.......#",
            "#..+........#",
            "#...........#",
            "#....+..D...#",
            "#........+..#",
            "#.........DE#",
            "#############",
        ],
        [(3, 2, 4, 1), (5, 4, 8, 4), (9, 5, 10, 6)],
    ),
    LevelDef(
        7,
        "Four Hold",
        [
            "###############",
            "#P..D.........#",
            "#..+..........#",
            "#.............#",
            "#....+..D.....#",
            "#.............#",
            "#........+..D.#",
            "#.............#",
            "#.........+..D#",
            "#............E#",
            "###############",
        ],
        [(3, 2, 4, 1), (5, 4, 8, 4), (9, 6, 12, 6), (10, 8, 13, 8)],
    ),
    LevelDef(
        8,
        "Plan Ahead",
        [
            "###############",
            "#P..D.........#",
            "#..+..........#",
            "#...####......#",
            "#.......+..D..#",
            "#...####......#",
            "#.......+..D..#",
            "#............E#",
            "###############",
        ],
        [(3, 2, 4, 1), (8, 4, 11, 4), (8, 6, 11, 6)],
    ),
    LevelDef(
        9,
        "Button Room",
        [
            "#################",
            "#P..D...........#",
            "#..+............#",
            "#................#",
            "#....+..D........#",
            "#................#",
            "#........+..D....#",
            "#................#",
            "#..........+..D..#",
            "#................#",
            "#..............+D#",
            "#...............E#",
            "#################",
        ],
        [(3, 2, 4, 1), (5, 4, 8, 4), (9, 6, 12, 6), (11, 8, 14, 8), (14, 10, 15, 10)],
    ),
    LevelDef(
        10,
        "Twin Gates",
        ["################", "#P..D....D....E#", "#....+.........#", "################"],
        [(5, 2, 4, 1), (5, 2, 9, 1)],
    ),
    LevelDef(
        11,
        "The Chain",
        [
            "################",
            "#P..D..........#",
            "#..+...........#",
            "#...####.......#",
            "#......+..D....#",
            "#...####.......#",
            "#.........+..D.#",
            "#............E.#",
            "################",
        ],
        [(3, 2, 4, 1), (7, 4, 10, 4), (10, 6, 13, 6)],
    ),
    LevelDef(
        12,
        "Watch Your Step",
        [
            "#################",
            "#P..D............#",
            "#..+..............#",
            "#.................#",
            "#.....+..D........#",
            "#.................#",
            "#..........+..D...#",
            "#.................#",
            "#.............+..D#",
            "#................E#",
            "#################",
        ],
        [(3, 2, 4, 1), (6, 4, 9, 4), (11, 6, 14, 6), (14, 8, 15, 8)],
    ),
    LevelDef(
        13,
        "Inner Sanctum",
        [
            "###################",
            "#P..D...............#",
            "#..+................#",
            "#...#####...........#",
            "#.......+..D........#",
            "#...#####...........#",
            "#..........+..D.....#",
            "#...#####...........#",
            "#..............+..D.#",
            "#..................E#",
            "###################",
        ],
        [(3, 2, 4, 1), (8, 4, 11, 4), (11, 6, 14, 6), (14, 8, 15, 8), (15, 8, 16, 8)],
    ),
    LevelDef(
        14,
        "Six Pack",
        [
            "#####################",
            "#P..D.................#",
            "#..+..................#",
            "#......................#",
            "#......+..D............#",
            "#......................#",
            "#............+..D......#",
            "#......................#",
            "#................+..D..#",
            "#......................#",
            "#....................+D#",
            "#.....................E#",
            "#####################",
        ],
        [(3, 2, 4, 1), (7, 4, 10, 4), (12, 6, 15, 6), (16, 8, 19, 8), (18, 9, 20, 9), (19, 10, 20, 10)],
    ),
    LevelDef(
        15,
        "The Labyrinth",
        [
            "#################",
            "#P..D...........#",
            "#..+............#",
            "#.#####.........#",
            "#.....#...+..D..#",
            "#.###.#.........#",
            "#.#...#...+..D..#",
            "#.#.###.........#",
            "#.#.....+..D....#",
            "#.#######.......#",
            "#.............E.#",
            "#################",
        ],
        [(3, 2, 4, 1), (10, 4, 13, 4), (10, 6, 13, 6), (10, 8, 13, 8), (13, 8, 14, 8)],
    ),
    LevelDef(
        16,
        "Double Duty",
        [
            "################",
            "#P..D....D....E#",
            "#..+....+......#",
            "#..............#",
            "#.........+..D.#",
            "#..............#",
            "################",
        ],
        [(3, 2, 4, 1), (7, 2, 9, 1), (10, 4, 13, 4)],
    ),
    LevelDef(
        17,
        "Seven Hold",
        [
            "#####################",
            "#P..D.................#",
            "#..+..................#",
            "#......................#",
            "#.....+..D.............#",
            "#......................#",
            "#..........+..D........#",
            "#......................#",
            "#...............+..D...#",
            "#......................#",
            "#....................+D#",
            "#.....................E#",
            "#####################",
        ],
        [
            (3, 2, 4, 1),
            (6, 4, 9, 4),
            (11, 6, 14, 6),
            (15, 8, 18, 8),
            (19, 9, 20, 9),
            (19, 9, 21, 9),
            (19, 9, 22, 9),
        ],
    ),
    LevelDef(
        18,
        "The Gauntlet",
        [
            "###################",
            "#P..D...............#",
            "#..+................#",
            "#######.............#",
            "#.....+..D..........#",
            "#######.............#",
            "#...........+..D....#",
            "#######.............#",
            "#................+D.#",
            "#..................E#",
            "###################",
        ],
        [
            (3, 2, 4, 1),
            (7, 4, 10, 4),
            (12, 6, 15, 6),
            (16, 8, 17, 8),
            (16, 8, 18, 8),
            (16, 8, 19, 8),
        ],
    ),
    LevelDef(
        19,
        "Master Sequence",
        [
            "#####################",
            "#P..D.................#",
            "#..+..................#",
            "#...####..............#",
            "#.......+..D..........#",
            "#...####..............#",
            "#...........+..D......#",
            "#...####..............#",
            "#................+..D.#",
            "#...####..............#",
            "#....................+D#",
            "#.....................E#",
            "#####################",
        ],
        [
            (3, 2, 4, 1),
            (8, 4, 11, 4),
            (12, 6, 15, 6),
            (16, 8, 19, 8),
            (19, 9, 20, 9),
            (19, 9, 21, 9),
            (19, 9, 22, 9),
        ],
    ),
    LevelDef(
        20,
        "The Mechanism",
        [
            "#######################",
            "#P..D.................#",
            "#..+..................#",
            "#......................#",
            "#.....+..D.............#",
            "#......................#",
            "#..........+..D........#",
            "#......................#",
            "#...............+..D...#",
            "#......................#",
            "#...................+D.#",
            "#......................#",
            "#.....................E#",
            "#######################",
        ],
        [
            (3, 2, 4, 1),
            (6, 4, 9, 4),
            (11, 6, 14, 6),
            (15, 8, 18, 8),
            (19, 9, 20, 9),
            (19, 9, 21, 9),
            (19, 9, 22, 9),
            (19, 9, 23, 9),
        ],
    ),
]


def main() -> int:
    failures = 0
    solutions: dict[int, str] = {}

    for level in LEVELS:
        print(f"\n=== Level {level.id}: {level.title} ===")
        row_errs = validate_rows(level)
        if row_errs:
            print("  ROW ERRORS:", row_errs)
            failures += 1

        if not level.plates:
            print("  FAIL: no plates")
            failures += 1
            continue

        if exit_without_copies(level):
            print("  FAIL: exit reachable without copies")
            failures += 1
        else:
            print("  OK: copy required")

        script = solve_level(level)
        if script is None:
            print("  FAIL: no solution found")
            failures += 1
        else:
            ok, msg = Simulator(level).run(script)
            if ok:
                sol = " ".join(script)
                solutions[level.id] = sol
                print(f"  OK: solution ({len(script)} moves): {sol[:80]}{'...' if len(sol)>80 else ''}")
            else:
                print(f"  FAIL: {msg}")
                failures += 1

    print(f"\n{'='*40}")
    print(f"Results: {len(LEVELS) - failures}/{len(LEVELS)} passed, {failures} failed")

    if solutions and failures == 0:
        print("\n--- SOLUTIONS ---")
        for lid, sol in sorted(solutions.items()):
            print(f"L{lid:02d}: {sol}")

    return 1 if failures else 0


if __name__ == "__main__":
    sys.exit(main())
