class_name TurnManager
extends RefCounted

signal player_seen
signal level_won

const COPY_SCENE := preload("res://scenes/game/Copy.tscn")

var grid: Grid
var player: Player
var copies_container: Node2D
var spawn_cell: Vector2i
var exit_cell: Vector2i
var initial_room_state: RoomState
var room_state: RoomState

var world_tick: int = 0
var input_recorder: InputRecorder = InputRecorder.new()
var timelines: Array[ReplayTimeline] = []
var copies: Array[Copy] = []

var game_over: bool = false
var won: bool = false


func setup(
	p_player: Player,
	p_copies_container: Node2D,
	p_initial_state: RoomState,
	p_tile_size: int = 16
) -> void:
	player = p_player
	copies_container = p_copies_container
	initial_room_state = p_initial_state
	spawn_cell = p_initial_state.spawn
	exit_cell = p_initial_state.exit_cell
	_reset_room_state()
	grid = Grid.new(room_state, p_tile_size)
	reset_level()


func reset_level() -> void:
	game_over = false
	won = false
	world_tick = 0
	input_recorder.clear()
	timelines.clear()
	_reset_room_state()
	_clear_copies()
	player.setup(grid, spawn_cell)


func rewind() -> void:
	if game_over or won:
		return

	if input_recorder.has_actions():
		timelines.append(input_recorder.to_timeline())

	_reset_room_state()
	player.setup(grid, spawn_cell)
	_clear_copies()
	for timeline in timelines:
		var copy: Copy = COPY_SCENE.instantiate()
		copies_container.add_child(copy)
		copy.setup(grid, spawn_cell, timeline)
		copies.append(copy)

	input_recorder.clear()
	world_tick = 0


func process_player_move(direction: Direction.Type) -> void:
	if game_over or won:
		return

	room_state.advance_cameras(world_tick)
	_advance_copies()
	player.try_move(direction, _copy_positions())
	input_recorder.record(world_tick, direction)
	world_tick += 1
	room_state.update_plates(_all_actor_positions())

	if _is_player_seen():
		game_over = true
		player_seen.emit()
		return

	if player.grid_pos == exit_cell:
		won = true
		level_won.emit()


func get_room_state() -> RoomState:
	return room_state


func _reset_room_state() -> void:
	room_state = initial_room_state.duplicate_state()
	if grid != null:
		grid.room_state = room_state


func _advance_copies() -> void:
	for copy in copies:
		var blocked := _copy_positions_excluding(copy)
		blocked.append(player.grid_pos)
		copy.process_tick(world_tick, blocked)


func _clear_copies() -> void:
	for copy in copies:
		copy.queue_free()
	copies.clear()


func _copy_positions() -> Array[Vector2i]:
	var positions: Array[Vector2i] = []
	for copy in copies:
		positions.append(copy.grid_pos)
	return positions


func _copy_positions_excluding(skip: Copy) -> Array[Vector2i]:
	var positions: Array[Vector2i] = []
	for copy in copies:
		if copy != skip:
			positions.append(copy.grid_pos)
	return positions


func _all_actor_positions() -> Array[Vector2i]:
	var positions := _copy_positions()
	positions.append(player.grid_pos)
	return positions


func _is_player_seen() -> bool:
	for copy in copies:
		if LineOfSight.can_see(copy.grid_pos, copy.facing, player.grid_pos, grid):
			return true

	for camera in room_state.get_camera_facings():
		var facing: Direction.Type = camera["facing"]
		var pos: Vector2i = camera["pos"]
		if LineOfSight.can_see(pos, facing, player.grid_pos, grid):
			return true

	return false
