class_name Copy
extends Node2D

var grid: Grid
var grid_pos: Vector2i
var facing: Direction.Type = Direction.Type.SOUTH
var timeline: ReplayTimeline

@onready var facing_marker: Polygon2D = $FacingMarker


func setup(p_grid: Grid, spawn_cell: Vector2i, p_timeline: ReplayTimeline) -> void:
	grid = p_grid
	grid_pos = spawn_cell
	facing = Direction.Type.SOUTH
	timeline = p_timeline
	add_to_group("copies")
	_sync_visual()


func process_tick(tick: int, blocked: Array[Vector2i]) -> void:
	var direction = timeline.get_direction_at_tick(tick)
	if direction == null:
		return
	try_move(direction, blocked)


func try_move(direction: Direction.Type, blocked: Array[Vector2i] = []) -> bool:
	facing = direction
	var target := grid.get_move_target(grid_pos, direction, blocked)
	if target == grid_pos:
		_update_facing_marker()
		return false

	grid_pos = target
	_sync_visual()
	return true


func _sync_visual() -> void:
	position = grid.cell_to_world(grid_pos)
	_update_facing_marker()


func _update_facing_marker() -> void:
	facing_marker.position = Direction.facing_offset(facing, 5.0)
