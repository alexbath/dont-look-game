class_name Room
extends Node2D

const TILE_SIZE := 16
const DISPLAY_SCALE := 4.0

const T_FLOOR := 0
const T_WALL := 1
const T_PLATE := 2
const T_DOOR_CLOSED := 3
const T_DOOR_OPEN := 4
const T_WINDOW := 5
const T_MIRROR := 6
const T_PUDDLE := 7
const T_DARK := 8
const T_EXIT := 9
const T_CURTAIN := 10
const T_CAMERA := 11

@onready var floor_layer: TileMapLayer = $FloorLayer
@onready var wall_layer: TileMapLayer = $WallLayer
@onready var player: Player = $Player
@onready var copies_container: Node2D = $Copies
@onready var sight_overlay: Node2D = $SightOverlay
@onready var exit_marker: Sprite2D = $ExitMarker

var grid: Grid
var level_data: LevelData
var room_state: RoomState


func load_level(data: LevelData) -> void:
	level_data = data
	scale = Vector2(DISPLAY_SCALE, DISPLAY_SCALE)
	room_state = RoomState.from_level(data)
	grid = Grid.new(room_state, TILE_SIZE)
	_rebuild_visuals()
	exit_marker.visible = false
	sight_overlay.setup(grid, TILE_SIZE)
	player.setup(grid, room_state.spawn)
	update_camera_focus(room_state.spawn)


func get_initial_room_state() -> RoomState:
	return RoomState.from_level(level_data)


func refresh_overlays() -> void:
	_rebuild_visuals()
	if sight_overlay.has_method("refresh"):
		sight_overlay.refresh()


func _rebuild_visuals() -> void:
	floor_layer.clear()
	wall_layer.clear()

	var state := room_state if room_state != null else RoomState.from_level(level_data)
	for y in state.size.y:
		for x in state.size.x:
			var cell := Vector2i(x, y)
			_paint_cell(cell, state)


func _paint_cell(cell: Vector2i, state: RoomState) -> void:
	if cell in state.walls:
		wall_layer.set_cell(cell, T_WALL, Vector2i.ZERO)
		return

	if cell in state.doors:
		if state.door_open.get(cell, false):
			floor_layer.set_cell(cell, T_DOOR_OPEN, Vector2i.ZERO)
		else:
			wall_layer.set_cell(cell, T_DOOR_CLOSED, Vector2i.ZERO)
		return

	if cell in state.windows:
		wall_layer.set_cell(cell, T_WINDOW, Vector2i.ZERO)
		return

	if cell in state.curtain_windows:
		if state.curtain_open.get(cell, false):
			wall_layer.set_cell(cell, T_WINDOW, Vector2i.ZERO)
		else:
			wall_layer.set_cell(cell, T_CURTAIN, Vector2i.ZERO)
		return

	if cell in state.plates:
		floor_layer.set_cell(cell, T_PLATE, Vector2i.ZERO)
		return

	if cell in state.darkness:
		floor_layer.set_cell(cell, T_DARK, Vector2i.ZERO)
		return

	if cell in state.mirrors:
		floor_layer.set_cell(cell, T_MIRROR, Vector2i.ZERO)
		return

	if cell in state.puddles:
		floor_layer.set_cell(cell, T_PUDDLE, Vector2i.ZERO)
		return

	if cell == state.exit_cell:
		floor_layer.set_cell(cell, T_EXIT, Vector2i.ZERO)
		return

	for camera in state.cameras:
		if camera["pos"] == cell:
			floor_layer.set_cell(cell, T_CAMERA, Vector2i.ZERO)
			return

	floor_layer.set_cell(cell, T_FLOOR, Vector2i.ZERO)


func sync_room_state(state: RoomState) -> void:
	room_state = state
	refresh_overlays()


const UI_BOTTOM_MARGIN := 280.0


func update_camera_focus(focus_cell: Vector2i) -> void:
	if level_data == null:
		return
	var viewport_size := get_viewport_rect().size
	var tile_px := float(TILE_SIZE) * DISPLAY_SCALE
	var room_pixels := Vector2(level_data.get_size()) * tile_px
	var view_w := viewport_size.x
	var view_h := viewport_size.y - UI_BOTTOM_MARGIN

	if room_pixels.x <= view_w and room_pixels.y <= view_h:
		position = Vector2(
			(viewport_size.x - room_pixels.x) * 0.5,
			(view_h - room_pixels.y) * 0.5
		)
		return

	var focus_px := (Vector2(focus_cell) + Vector2(0.5, 0.5)) * float(TILE_SIZE) * DISPLAY_SCALE
	var pos_x := view_w * 0.5 - focus_px.x
	var pos_y := view_h * 0.5 - focus_px.y
	pos_x = clampf(pos_x, view_w - room_pixels.x, 0.0)
	pos_y = clampf(pos_y, view_h - room_pixels.y, 0.0)
	position = Vector2(pos_x, pos_y)
