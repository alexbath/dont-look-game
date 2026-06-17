class_name Grid
extends RefCounted

var room_state: RoomState
var tile_size: int


func _init(state: RoomState, tile_sz: int = 16) -> void:
	room_state = state
	tile_size = tile_sz


func is_in_bounds(cell: Vector2i) -> bool:
	return room_state.is_in_bounds(cell)


func is_walkable(cell: Vector2i) -> bool:
	return room_state.is_walkable(cell)


func is_transparent_to_sight(cell: Vector2i) -> bool:
	return room_state.is_transparent_to_sight(cell)


func get_move_target(from: Vector2i, direction: Direction.Type, blocked: Array[Vector2i] = []) -> Vector2i:
	var target := from + Direction.to_vector(direction)
	if target in blocked:
		return from
	if not is_walkable(target):
		return from
	return target


func cell_to_world(cell: Vector2i) -> Vector2:
	return Vector2(cell * tile_size) + Vector2(tile_size, tile_size) * 0.5
