#!/usr/bin/env python3
"""Level definitions + solution scripts for validate_levels.py."""

from validate_levels import LevelDef, Simulator, check_unreachable_exit

LEVELS: list[LevelDef] = [
    LevelDef(
        1,
        "First Hold",
        ["##########", "#P..D...E#", "#..+.....#", "##########"],
        [(3, 2, 4, 1)],
    ),
    LevelDef(
        2,
        "Side Step",
        ["###########", "#P...D....E#", "#...+......#", "###########"],
        [(4, 2, 5, 1)],
    ),
    LevelDef(
        3,
        "Middle Button",
        ["###########", "#P....D...#", "#....+....#", "#.......E.#", "###########"],
        [(5, 2, 5, 1)],
    ),
    LevelDef(
        4,
        "Two Buttons",
        ["#############", "#P.+D.......#", "#...........#", "#.....+..D.E#", "#############"],
        [(2, 1, 4, 1), (6, 3, 9, 3)],
    ),
    LevelDef(
        5,
        "Deep Press",
        ["#############", "#P.+D.......#", "#...####....#", "#.....+..D.E#", "#############"],
        [(2, 1, 4, 1), (6, 3, 9, 3)],
    ),
    LevelDef(
        6,
        "Eyes On You",
        ["#############", "#P.+D.......#", "#...........#", "#....+..D...#", "#.........E.#", "#############"],
        [(2, 1, 4, 1), (5, 3, 8, 3)],
    ),
    LevelDef(
        7,
        "Three Timelines",
        [
            "#############",
            "#P.+D.......#",
            "#...........#",
            "#....+..D...#",
            "#........+..#",
            "#.........DE#",
            "#############",
        ],
        [(2, 1, 4, 1), (5, 3, 8, 3), (9, 4, 10, 5)],
    ),
    LevelDef(
        8,
        "Four Hold",
        [
            "###############",
            "#P.+D.........#",
            "#.............#",
            "#....+..D.....#",
            "#.............#",
            "#........+..D.#",
            "#.............#",
            "#.........+..D#",
            "#............E#",
            "###############",
        ],
        [(2, 1, 4, 1), (5, 3, 8, 3), (9, 5, 12, 5), (10, 7, 13, 7)],
    ),
    LevelDef(
        9,
        "Plan Ahead",
        [
            "###############",
            "#P.+D.........#",
            "#...####......#",
            "#.......+..D..#",
            "#...####......#",
            "#.......+..D..#",
            "#............E#",
            "###############",
        ],
        [(2, 1, 4, 1), (8, 3, 11, 3), (8, 5, 11, 5)],
    ),
    LevelDef(
        10,
        "Button Room",
        [
            "#################",
            "#P.+D...........#",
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
        [(2, 1, 4, 1), (5, 3, 8, 3), (9, 5, 12, 5), (11, 7, 14, 7), (14, 9, 15, 9)],
    ),
    LevelDef(
        11,
        "Twin Gates",
        ["#############", "#P..D...D..E#", "#...+........#", "#############"],
        [(4, 2, 4, 1), (4, 2, 8, 1)],
    ),
    LevelDef(
        12,
        "Long Hold",
        [
            "################",
            "#P..D..........E#",
            "#................#",
            "#...+............#",
            "################",
        ],
        [(4, 3, 4, 1)],
    ),
    LevelDef(
        13,
        "Dual Lock",
        ["###############", "#P....D....D.E#", "#..+.....+...#", "###############"],
        [(3, 2, 5, 1), (8, 2, 9, 1)],
    ),
    LevelDef(
        14,
        "The Triangle",
        [
            "#############",
            "#P....D.....#",
            "#...+.......#",
            "#......+..D.#",
            "#.........E.#",
            "#############",
        ],
        [(4, 2, 5, 1), (7, 3, 8, 3)],
    ),
    LevelDef(
        15,
        "Inner Sanctum",
        [
            "###############",
            "#P.+D.........#",
            "#...#####.....#",
            "#...#...+D....#",
            "#...#.....+..D#",
            "#...#........E#",
            "###############",
        ],
        [(2, 1, 4, 1), (8, 3, 10, 3), (10, 4, 12, 4)],
    ),
    LevelDef(
        16,
        "Button Maze",
        [
            "#################",
            "#P.+D...........#",
            "#.####..........#",
            "#.....+..D......#",
            "#.####..........#",
            "#.......+..D....#",
            "#.####..........#",
            "#...........+..D#",
            "#..............E#",
            "#################",
        ],
        [(2, 1, 4, 1), (6, 3, 9, 3), (8, 5, 12, 5), (12, 7, 15, 7)],
    ),
    LevelDef(
        17,
        "Six Timelines",
        [
            "#################",
            "#P.+D...........#",
            "#................#",
            "#....+..D........#",
            "#................#",
            "#........+..D....#",
            "#................#",
            "#..........+..D..#",
            "#................#",
            "#............+..D#",
            "#...............E#",
            "#################",
        ],
        [(2, 1, 4, 1), (5, 3, 8, 3), (9, 5, 12, 5), (11, 7, 14, 7), (13, 9, 15, 9), (14, 9, 15, 9)],
    ),
    LevelDef(
        18,
        "Weaving Hall",
        [
            "#################",
            "#P.+D...........#",
            "#................#",
            "#....+..D........#",
            "#...####.........#",
            "#.......+..D.....#",
            "#...####.........#",
            "#...........+..D.#",
            "#...............E#",
            "#################",
        ],
        [(2, 1, 4, 1), (5, 3, 8, 3), (8, 5, 12, 5), (12, 7, 15, 7)],
    ),
    LevelDef(
        19,
        "Seven Keys",
        [
            "###################",
            "#P.+D.............#",
            "#..................#",
            "#....+..D..........#",
            "#..................#",
            "#........+..D......#",
            "#..................#",
            "#..........+..D....#",
            "#..................#",
            "#............+..D..#",
            "#..................#",
            "#..............+..D#",
            "#.................E#",
            "###################",
        ],
        [
            (2, 1, 4, 1),
            (5, 3, 8, 3),
            (9, 5, 12, 5),
            (11, 7, 14, 7),
            (13, 9, 16, 9),
            (15, 11, 17, 11),
            (16, 11, 17, 11),
        ],
    ),
    LevelDef(
        20,
        "Grand Mechanism",
        [
            "#####################",
            "#P.+D...............#",
            "#....................#",
            "#....+..D............#",
            "#....................#",
            "#........+..D........#",
            "#....................#",
            "#..........+..D......#",
            "#....................#",
            "#............+..D....#",
            "#....................#",
            "#..............+..D..#",
            "#....................#",
            "#................+..D#",
            "#...................E#",
            "#####################",
        ],
        [
            (2, 1, 4, 1),
            (5, 3, 8, 3),
            (9, 5, 12, 5),
            (11, 7, 14, 7),
            (13, 9, 16, 9),
            (15, 11, 18, 11),
            (17, 13, 19, 13),
        ],
    ),
]

# Solution scripts: space-separated moves (N/S/E/W) and R for rewind
SOLUTIONS: dict[int, str] = {
    1: "S E E R E E E E E E E",
    2: "S E E E R E E E E E E E",
    3: "S E E E E R N E E E E E E S E E E",
    4: "E E R S E E E E R E E E E E E",
    5: "E E R S E E E E S E E E R E E E E E E",
    6: "E E R S S E E E E R S E E E E E E E E",
    7: "E E R S S E E E E R S E E E E S E E E R E E E E E E E E",
    8: "E E R S S E E E E R S E E E E S E E E R S S E E E E S E E E R E E E E E E E E E E",
    9: "E E R S S E E E E E E E R S S E E E E E E E R S S E E E E E E E E E E E E",
    10: "E E R S S E E E E R S E E E E S E E E R S S E E E E S E E E R S S S E E E E S E E E R E E E E E E E E E E E",
    11: "S E E E R E E E E E E E E E E",
    12: "S S E E E R E E E E E E E E E E E E E E E",
    13: "S E E R E E E E S E E E E E R E E E E E E E E E E E",
    14: "S E E E R E E E S E E E E R E E E E E E E E",
    15: "E E R S S E E E E E E R S E E E E E E R S S E E E E E E E E E E E",
    16: "E E R S S E E E E R S E E E E S E E E R S S E E E E S E E E R S S S E E E E E E E E E E E",
    17: "E E R S S E E E E R S E E E E S E E E R S S E E E E S E E E R S S S E E E E S E E E R S S S S E E E E E E E E E E E E",
    18: "E E R S S E E E E R S E E E E S E E E R S S E E E E E E E R S S S E E E E E E E E E E E E",
    19: "E E R S S E E E E R S E E E E S E E E R S S E E E E S E E E R S S S E E E E S E E E R S S S S E E E E S E E E R E E E E E E E E E E E E E",
    20: "E E R S S E E E E R S E E E E S E E E R S S E E E E S E E E R S S S E E E E S E E E R S S S S E E E E S E E E R S S S S S E E E E E E E E E E E E E E E",
}


def main() -> None:
    failed = []
    for level in LEVELS:
        issue = check_unreachable_exit(level)
        if issue:
            failed.append((level.id, f"impasse: {issue}"))
            continue
        script = SOLUTIONS.get(level.id)
        if not script:
            failed.append((level.id, "no solution script"))
            continue
        result = Simulator(level).run_script(script)
        if not result.won:
            failed.append((level.id, f"solution failed: {result.message} tick={result.tick}"))
        else:
            print(f"OK  Level {level.id:2d} {level.title:18s}  ({result.tick} ticks, {script.count('R')} rewinds)")

    if failed:
        print("\nFAILURES:")
        for lid, msg in failed:
            print(f"  Level {lid}: {msg}")
        raise SystemExit(1)
    print(f"\nAll {len(LEVELS)} levels validated.")


if __name__ == "__main__":
    main()
