class_name AllLevels
extends RefCounted

const E := Direction.Type.EAST
const S := Direction.Type.SOUTH
const W := Direction.Type.WEST
const N := Direction.Type.NORTH


static func get_all() -> Array[LevelData]:
	var levels: Array[LevelData] = []
	for level in _raw_levels():
		levels.append(level)
	return levels


static func get_by_id(id: int) -> LevelData:
	for level in get_all():
		if level.id == id:
			return level
	return get_all()[0]


static func count() -> int:
	return _raw_levels().size()


static func _raw_levels() -> Array:
	return [
		# ── 20 BUTTON LEVELS (playtest-validated) ──────────────────────────
		# Plates on row below doors; ## blocks sneaking past closed doors.

		LevelData.make(
			1, "Hold It",
			"Drop to the plate below. REWIND — your copy holds it. Walk through the door to the exit.",
			["##########", "#P..D...E#", "#..+##...#", "##########"],
			{"plates": [[3, 2, 4, 1]]}
		),

		LevelData.make(
			2, "Middle Button",
			"Reach the center plate below. REWIND. Return north and cross the open door.",
			["###########", "#P...D....#", "#....+##..#", "#....##..E#", "###########"],
			{"plates": [[5, 2, 5, 1]]}
		),

		LevelData.make(
			3, "Two Buttons",
			"Drop to the first plate — REWIND. Pass the open door, reach the second plate deeper in — REWIND again. Dodge both copies on the row above each button.",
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
			{"plates": [[3, 2, 4, 1], [5, 5, 5, 4]]}
		),

		LevelData.make(
			4, "Deep Press",
			"First plate opens the way in. REWIND. Trek south through the maze to the far plate. REWIND again.",
			[
				"##############",
				"#P..D........#",
				"#..+##.......#",
				"#..####......#",
				"#.....+..D...#",
				"#.....##....E#",
				"##############",
			],
			{"plates": [[3, 2, 4, 1], [6, 4, 9, 4]]}
		),

		LevelData.make(
			5, "Eyes On You",
			"Two plates, two rewinds. Copies face east below — cross on the row above them.",
			[
				"##############",
				"#P..D........#",
				"#..+##.......#",
				"#..##........#",
				"#....+..D....#",
				"#....##....E.#",
				"##############",
			],
			{"plates": [[3, 2, 4, 1], [5, 4, 8, 4]]}
		),

		LevelData.make(
			6, "Three Timelines",
			"Three plates, three rewinds. Hit each button in order.",
			[
				"##############",
				"#P..D........#",
				"#..+##.......#",
				"#..##........#",
				"#....+..D....#",
				"#....##......#",
				"#........+..D#",
				"#........##.E#",
				"##############",
			],
			{"plates": [[3, 2, 4, 1], [5, 4, 8, 4], [9, 6, 10, 7]]}
		),

		LevelData.make(
			7, "Four Hold",
			"Four plates. REWIND at every button before the exit opens.",
			[
				"################",
				"#P..D..........#",
				"#..+##.........#",
				"#..##..........#",
				"#.....+..D.....#",
				"#.....##.......#",
				"#..........+..D#",
				"#..........##..#",
				"#...........+D#",
				"#...........#.E#",
				"################",
			],
			{
				"plates": [
					[3, 2, 4, 1],
					[6, 4, 9, 4],
					[10, 6, 13, 6],
					[11, 8, 12, 9],
				],
			}
		),

		LevelData.make(
			8, "Plan Ahead",
			"Buttons behind walls. One REWIND per plate, in order.",
			[
				"################",
				"#P..D..........#",
				"#..+##.........#",
				"#..####........#",
				"#.......+..D...#",
				"#.......####...#",
				"#..........+..D#",
				"#..........##.E#",
				"################",
			],
			{"plates": [[3, 2, 4, 1], [8, 4, 11, 4], [10, 6, 13, 6]]}
		),

		LevelData.make(
			9, "Button Room",
			"Five plates. Five rewinds. Every copy must stay on its button.",
			[
				"##################",
				"#P..D............#",
				"#..+##............#",
				"#..##..............#",
				"#.....+..D.........#",
				"#.....##...........#",
				"#..........+..D....#",
				"#..........##......#",
				"#...............+D.#",
				"#...............#.E#",
				"##################",
			],
			{
				"plates": [
					[3, 2, 4, 1],
					[6, 4, 9, 4],
					[10, 6, 13, 6],
					[14, 8, 15, 8],
					[14, 8, 16, 8],
				],
			}
		),

		LevelData.make(
			10, "Twin Gates",
			"One plate opens TWO doors. REWIND once — both stay open while you cross.",
			["################", "#P..D....D....E#", "#....+##..##...#", "################"],
			{"plates": [[5, 2, 4, 1], [5, 2, 9, 1]]}
		),

		LevelData.make(
			11, "The Chain",
			"Three chained doors behind walls. One REWIND per plate.",
			[
				"################",
				"#P..D..........#",
				"#..+##.........#",
				"#..####........#",
				"#.......+..D...#",
				"#.......####...#",
				"#..........+..D#",
				"#..........##.E#",
				"################",
			],
			{"plates": [[3, 2, 4, 1], [7, 4, 10, 4], [10, 6, 13, 6]]}
		),

		LevelData.make(
			12, "Watch Your Step",
			"Four plates. Slip past your copies on the row above them.",
			[
				"##################",
				"#P..D............#",
				"#..+##............#",
				"#..##..............#",
				"#......+..D........#",
				"#......##..........#",
				"#...........+..D...#",
				"#...........##.....#",
				"#................+D#",
				"#................#.E#",
				"##################",
			],
			{
				"plates": [
					[3, 2, 4, 1],
					[7, 4, 10, 4],
					[11, 6, 14, 6],
					[15, 8, 16, 8],
				],
			}
		),

		LevelData.make(
			13, "Inner Sanctum",
			"Five nested doors. Each plate opens the next chamber.",
			[
				"##################",
				"#P..D............#",
				"#..+##............#",
				"#..#####..........#",
				"#.......+..D......#",
				"#.......#####.....#",
				"#............+..D.#",
				"#............##...#",
				"#...............+D#",
				"#...............#.E#",
				"##################",
			],
			{
				"plates": [
					[3, 2, 4, 1],
					[8, 4, 11, 4],
					[12, 6, 15, 6],
					[14, 8, 15, 8],
					[14, 8, 16, 8],
				],
			}
		),

		LevelData.make(
			14, "Six Pack",
			"Six plates. Every REWIND adds another copy to dodge.",
			[
				"####################",
				"#P..D..............#",
				"#..+##.............#",
				"#..##...............#",
				"#.......+..D........#",
				"#.......##..........#",
				"#............+..D...#",
				"#............##.....#",
				"#.................+D#",
				"#.................#.E#",
				"####################",
			],
			{
				"plates": [
					[3, 2, 4, 1],
					[7, 4, 10, 4],
					[12, 6, 15, 6],
					[16, 8, 17, 8],
					[16, 8, 18, 8],
					[16, 8, 19, 8],
				],
			}
		),

		LevelData.make(
			15, "The Labyrinth",
			"Five plates in a maze. Plan the full route first.",
			[
				"################",
				"#P..D..........#",
				"#..+##.........#",
				"#.#####........#",
				"#.#...+..D.....#",
				"#.#####........#",
				"#.#.....+..D...#",
				"#.#####........#",
				"#.#.......+..D.#",
				"#.#####........#",
				"#.#..........E.#",
				"################",
			],
			{
				"plates": [
					[3, 2, 4, 1],
					[6, 4, 9, 4],
					[8, 6, 11, 6],
					[10, 8, 13, 8],
					[13, 8, 14, 8],
				],
			}
		),

		LevelData.make(
			16, "Double Duty",
			"Two plates must BOTH stay pressed. Two rewinds before the final run.",
			[
				"################",
				"#P..D....D.....#",
				"#..+##..+##....#",
				"#..##....##.....#",
				"#.........+..D..#",
				"#.........##...E#",
				"################",
			],
			{"plates": [[3, 2, 4, 1], [7, 2, 9, 1], [10, 4, 13, 4]]}
		),

		LevelData.make(
			17, "Seven Hold",
			"Seven plates. The longest chain yet.",
			[
				"####################",
				"#P..D..............#",
				"#..+##.............#",
				"#..##...............#",
				"#......+..D.........#",
				"#......##...........#",
				"#...........+..D....#",
				"#...........##......#",
				"#................+D.#",
				"#................#.E#",
				"####################",
			],
			{
				"plates": [
					[3, 2, 4, 1],
					[7, 4, 10, 4],
					[12, 6, 15, 6],
					[16, 8, 17, 8],
					[16, 8, 18, 8],
					[16, 8, 19, 8],
					[16, 8, 20, 8],
				],
			}
		),

		LevelData.make(
			18, "The Gauntlet",
			"Six plates in narrow lanes. Weave above every copy's sight cone.",
			[
				"##################",
				"#P..D............#",
				"#..+##............#",
				"#######............#",
				"#.....+..D.........#",
				"#######............#",
				"#........+..D......#",
				"#######............#",
				"#.............+..D.#",
				"#.............##..E#",
				"##################",
			],
			{
				"plates": [
					[3, 2, 4, 1],
					[7, 4, 10, 4],
					[9, 6, 12, 6],
					[13, 8, 14, 8],
					[13, 8, 15, 8],
					[13, 8, 16, 8],
				],
			}
		),

		LevelData.make(
			19, "Master Sequence",
			"Seven plates behind staggered walls. The penultimate test.",
			[
				"####################",
				"#P..D..............#",
				"#..+##.............#",
				"#..####............#",
				"#.......+..D........#",
				"#.......####........#",
				"#............+..D...#",
				"#............####...#",
				"#.................+D#",
				"#.................#.E#",
				"####################",
			],
			{
				"plates": [
					[3, 2, 4, 1],
					[8, 4, 11, 4],
					[12, 6, 15, 6],
					[16, 8, 17, 8],
					[16, 8, 18, 8],
					[16, 8, 19, 8],
					[16, 8, 20, 8],
				],
			}
		),

		LevelData.make(
			20, "The Mechanism",
			"Eight plates. Every lesson combined — the final button puzzle.",
			[
				"##################",
				"#P..D............#",
				"#..+##............#",
				"#..##..............#",
				"#.....+..D.........#",
				"#.....##...........#",
				"#..........+..D....#",
				"#..........##......#",
				"#...............+D.#",
				"#...............##.#",
				"#................+D#",
				"#................#.E#",
				"##################",
			],
			{
				"plates": [
					[3, 2, 4, 1],
					[6, 4, 9, 4],
					[10, 6, 13, 6],
					[14, 8, 15, 8],
					[14, 8, 16, 8],
					[14, 10, 15, 10],
					[14, 10, 16, 10],
					[14, 10, 17, 10],
				],
			}
		),
	]
