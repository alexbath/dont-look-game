class_name LineOfSight
extends RefCounted

const MAX_RANGE := 12
const MAX_BOUNCES := 3


static func can_see(from: Vector2i, facing: Direction.Type, target: Vector2i, grid: Grid) -> bool:
	if from == target:
		return false
	if target in grid.room_state.darkness:
		return false
	for cell in get_cone_cells(from, facing, grid):
		if cell == target:
			return true
	return false


static func get_cone_cells(from: Vector2i, facing: Direction.Type, grid: Grid) -> Array[Vector2i]:
	var cells: Array[Vector2i] = []
	var direction := Direction.to_vector(facing)
	var current := from + direction
	var bounces := 0
	var steps := 0

	while steps < MAX_RANGE and bounces <= MAX_BOUNCES:
		if not grid.is_in_bounds(current):
			break

		if grid.room_state.is_mirror(current):
			cells.append(current)
			direction = _reflect(direction, grid.room_state.get_mirror_kind(current))
			current += direction
			bounces += 1
			steps += 1
			continue

		if grid.room_state.puddles.has(current):
			cells.append(current)
			direction = Direction.to_vector(grid.room_state.puddles[current])
			current += direction
			steps += 1
			continue

		if not grid.is_transparent_to_sight(current):
			break

		cells.append(current)
		current += direction
		steps += 1

	return cells


static func _reflect(direction: Vector2i, mirror_kind: String) -> Vector2i:
	if mirror_kind == "backslash":
		if direction == Vector2i(0, -1):
			return Vector2i(-1, 0)
		if direction == Vector2i(1, 0):
			return Vector2i(0, 1)
		if direction == Vector2i(0, 1):
			return Vector2i(1, 0)
		if direction == Vector2i(-1, 0):
			return Vector2i(0, -1)
	else:
		if direction == Vector2i(0, -1):
			return Vector2i(1, 0)
		if direction == Vector2i(1, 0):
			return Vector2i(0, -1)
		if direction == Vector2i(0, 1):
			return Vector2i(-1, 0)
		if direction == Vector2i(-1, 0):
			return Vector2i(0, 1)
	return direction
