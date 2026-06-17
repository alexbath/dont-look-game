class_name Player
extends Node2D

signal moved(from: Vector2i, to: Vector2i, facing: Direction.Type)

var grid: Grid
var grid_pos: Vector2i
var facing: Direction.Type = Direction.Type.SOUTH

@onready var facing_marker: Polygon2D = $FacingMarker


func setup(p_grid: Grid, spawn_cell: Vector2i) -> void:
	grid = p_grid
	grid_pos = spawn_cell
	facing = Direction.Type.SOUTH
	_sync_visual()


func try_move(direction: Direction.Type, blocked: Array[Vector2i] = []) -> bool:
	facing = direction
	var target := grid.get_move_target(grid_pos, direction, blocked)
	if target == grid_pos:
		_update_facing_marker()
		return false

	var from := grid_pos
	grid_pos = target
	_sync_visual()
	moved.emit(from, target, facing)
	return true


func _sync_visual() -> void:
	position = grid.cell_to_world(grid_pos)
	_update_facing_marker()


func _update_facing_marker() -> void:
	facing_marker.position = Direction.facing_offset(facing, 5.0)
