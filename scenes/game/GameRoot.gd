extends Node2D

const SWIPE_MIN_DISTANCE := 48.0
const LEVEL_SELECT_SCENE := "res://scenes/ui/LevelSelect.tscn"

@onready var room: Room = $Room
@onready var dpad: Control = $UI/DPad
@onready var hud: Control = $UI/HUD
@onready var collapse_overlay: Control = $UI/CollapseOverlay

var turn_manager: TurnManager
var current_level: LevelData
var _touch_start: Vector2 = Vector2.ZERO
var _touch_active: bool = false


func _ready() -> void:
	current_level = AllLevels.get_by_id(GameState.current_level_id)
	room.load_level(current_level)

	turn_manager = TurnManager.new()
	turn_manager.setup(
		room.player,
		room.copies_container,
		room.get_initial_room_state(),
		Room.TILE_SIZE
	)
	turn_manager.player_seen.connect(_on_player_seen)
	turn_manager.level_won.connect(_on_level_won)

	dpad.direction_pressed.connect(_on_direction_pressed)
	hud.rewind_pressed.connect(_on_rewind_pressed)
	hud.menu_pressed.connect(_on_menu_pressed)
	collapse_overlay.restart_requested.connect(_on_restart_requested)
	collapse_overlay.next_level_requested.connect(_on_next_level_requested)
	collapse_overlay.menu_requested.connect(_on_menu_pressed)

	hud.set_level(current_level)
	await get_tree().process_frame
	AudioManager.play_level_music(current_level.id)
	_sync_view()


func _unhandled_input(event: InputEvent) -> void:
	if turn_manager.game_over or turn_manager.won:
		return

	if event.is_action_pressed("rewind"):
		_on_rewind_pressed()
		return

	if event.is_action_pressed("move_up"):
		_request_move(Direction.Type.NORTH)
	elif event.is_action_pressed("move_down"):
		_request_move(Direction.Type.SOUTH)
	elif event.is_action_pressed("move_left"):
		_request_move(Direction.Type.WEST)
	elif event.is_action_pressed("move_right"):
		_request_move(Direction.Type.EAST)


func _input(event: InputEvent) -> void:
	if turn_manager.game_over or turn_manager.won:
		return

	if event is InputEventScreenTouch:
		var touch := event as InputEventScreenTouch
		if touch.pressed:
			_touch_start = touch.position
			_touch_active = true
		elif _touch_active:
			_touch_active = false
			_handle_swipe(touch.position)


func _handle_swipe(end_position: Vector2) -> void:
	var delta := end_position - _touch_start
	if delta.length() < SWIPE_MIN_DISTANCE:
		return

	var direction := Direction.Type.SOUTH
	if absf(delta.x) > absf(delta.y):
		direction = Direction.Type.EAST if delta.x > 0.0 else Direction.Type.WEST
	else:
		direction = Direction.Type.SOUTH if delta.y > 0.0 else Direction.Type.NORTH

	_request_move(direction)


func _on_direction_pressed(direction: Direction.Type) -> void:
	_request_move(direction)


func _request_move(direction: Direction.Type) -> void:
	if turn_manager.game_over or turn_manager.won:
		return

	var pos_before := room.player.grid_pos
	var doors_before := turn_manager.get_room_state().door_open.duplicate()
	turn_manager.process_player_move(direction)
	if room.player.grid_pos != pos_before:
		AudioManager.play("move")
	if _doors_changed(doors_before, turn_manager.get_room_state().door_open):
		AudioManager.play("door")
	_sync_view()


func _on_rewind_pressed() -> void:
	if turn_manager.game_over or turn_manager.won:
		return

	turn_manager.rewind()
	AudioManager.play("rewind")
	_sync_view()


func _on_player_seen() -> void:
	AudioManager.play("collapse")
	collapse_overlay.show_collapse()


func _on_level_won() -> void:
	GameState.complete_level(current_level.id)
	SaveManager.mark_completed(current_level.id)
	AudioManager.play("win")
	collapse_overlay.show_win(GameState.has_next_level())


func _on_restart_requested() -> void:
	turn_manager.reset_level()
	_sync_view()


func _on_next_level_requested() -> void:
	if GameState.advance_to_next_level():
		get_tree().change_scene_to_file("res://scenes/game/GameRoot.tscn")


func _on_menu_pressed() -> void:
	get_tree().change_scene_to_file(LEVEL_SELECT_SCENE)


func _sync_view() -> void:
	room.sync_room_state(turn_manager.get_room_state())
	room.update_camera_focus(room.player.grid_pos)
	hud.set_status(
		"Copies: %d  |  Tick: %d" % [turn_manager.copies.size(), turn_manager.world_tick]
	)
	room.refresh_overlays()


func _doors_changed(before: Dictionary, after: Dictionary) -> bool:
	for key in after.keys():
		if before.get(key, false) != after[key]:
			return true
	return false
