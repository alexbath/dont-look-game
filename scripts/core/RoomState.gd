class_name RoomState
extends RefCounted

var size: Vector2i
var spawn: Vector2i
var exit_cell: Vector2i

var walls: Array[Vector2i] = []
var windows: Array[Vector2i] = []
var darkness: Array[Vector2i] = []
var doors: Dictionary = {}
var door_open: Dictionary = {}
var plates: Dictionary = {}
var plate_to_doors: Dictionary = {}
var mirrors: Dictionary = {}
var puddles: Dictionary = {}
var curtain_windows: Dictionary = {}
var curtain_open: Dictionary = {}
var curtain_plates: Dictionary = {}
var cameras: Array[Dictionary] = []


static func from_level(level: LevelData) -> RoomState:
	var state := RoomState.new()
	state.size = level.get_size()
	state._parse_rows(level.rows)
	state._apply_plates(level.plates)
	state._apply_cameras(level.cameras)
	state._apply_mirrors(level.mirrors)
	state._apply_puddles(level.puddles)
	state._apply_curtains(level.curtains)
	return state


func duplicate_state() -> RoomState:
	var copy := RoomState.new()
	copy.size = size
	copy.spawn = spawn
	copy.exit_cell = exit_cell
	copy.walls = walls.duplicate()
	copy.windows = windows.duplicate()
	copy.darkness = darkness.duplicate()
	copy.doors = doors.duplicate()
	copy.door_open = door_open.duplicate()
	copy.plates = plates.duplicate()
	copy.plate_to_doors = plate_to_doors.duplicate()
	copy.mirrors = mirrors.duplicate()
	copy.puddles = puddles.duplicate()
	copy.curtain_windows = curtain_windows.duplicate()
	copy.curtain_open = curtain_open.duplicate()
	copy.curtain_plates = curtain_plates.duplicate()
	copy.cameras = cameras.duplicate(true)
	return copy


func reset_dynamic_state() -> void:
	for door_cell in doors.keys():
		door_open[door_cell] = false
	for curtain_cell in curtain_windows.keys():
		curtain_open[curtain_cell] = false
	for camera in cameras:
		camera["facing"] = camera["start_facing"]


func is_in_bounds(cell: Vector2i) -> bool:
	return cell.x >= 0 and cell.y >= 0 and cell.x < size.x and cell.y < size.y


func is_walkable(cell: Vector2i) -> bool:
	if not is_in_bounds(cell):
		return false
	if cell in walls:
		return false
	if cell in windows:
		return false
	if cell in doors and not door_open.get(cell, false):
		return false
	if cell in curtain_windows and not curtain_open.get(cell, false):
		return false
	return true


func is_transparent_to_sight(cell: Vector2i) -> bool:
	if not is_in_bounds(cell):
		return false
	if cell in walls:
		return false
	if cell in darkness:
		return false
	if cell in doors and not door_open.get(cell, false):
		return false
	if cell in windows:
		return true
	if cell in curtain_windows:
		return curtain_open.get(cell, false)
	return true


func is_mirror(cell: Vector2i) -> bool:
	return mirrors.has(cell)


func get_mirror_kind(cell: Vector2i) -> String:
	return mirrors.get(cell, "")


func blocks_sight_into(cell: Vector2i) -> bool:
	return cell in darkness


func update_plates(actor_positions: Array[Vector2i]) -> void:
	for plate_cell in plates.keys():
		var active: bool = plate_cell in actor_positions
		for door_cell in plate_to_doors.get(plate_cell, []):
			door_open[door_cell] = active
	for curtain_cell in curtain_plates.keys():
		var plate_cell: Vector2i = curtain_plates[curtain_cell]
		curtain_open[curtain_cell] = plate_cell in actor_positions


func advance_cameras(tick: int) -> void:
	for camera in cameras:
		var rotate_every: int = camera.get("rotate_every", 0)
		if rotate_every <= 0:
			continue
		if tick > 0 and tick % rotate_every == 0:
			var step := 1 if camera.get("clockwise", true) else -1
			camera["facing"] = _rotate_facing(camera["facing"], step)


func get_camera_facings() -> Array[Dictionary]:
	return cameras


func _parse_rows(rows: PackedStringArray) -> void:
	for y in rows.size():
		var row := rows[y]
		for x in row.length():
			var cell := Vector2i(x, y)
			match row[x]:
				"#":
					walls.append(cell)
				"P":
					spawn = cell
				"E":
					exit_cell = cell
				"O":
					windows.append(cell)
				"D":
					doors[cell] = true
					door_open[cell] = false
				"+":
					plates[cell] = true
				"@":
					darkness.append(cell)
				"M":
					mirrors[cell] = "slash"
				"~":
					puddles[cell] = Direction.Type.SOUTH
				"K":
					pass
				"U":
					curtain_windows[cell] = true
					curtain_open[cell] = false
				_:
					pass


func _apply_plates(raw_plates: Array) -> void:
	for entry in raw_plates:
		var plate := Vector2i(entry[0], entry[1])
		var door := Vector2i(entry[2], entry[3])
		plates[plate] = true
		if not plate_to_doors.has(plate):
			plate_to_doors[plate] = []
		plate_to_doors[plate].append(door)
		doors[door] = true
		door_open[door] = false


func _apply_cameras(raw_cameras: Array) -> void:
	for entry in raw_cameras:
		var facing := int(entry[2]) if entry.size() > 2 else Direction.Type.EAST
		var rotate_every := int(entry[3]) if entry.size() > 3 else 0
		var clockwise := bool(entry[4]) if entry.size() > 4 else true
		cameras.append({
			"pos": Vector2i(entry[0], entry[1]),
			"facing": facing,
			"start_facing": facing,
			"rotate_every": rotate_every,
			"clockwise": clockwise,
		})


func _apply_mirrors(raw_mirrors: Array) -> void:
	for entry in raw_mirrors:
		var cell := Vector2i(entry[0], entry[1])
		mirrors[cell] = String(entry[2])


func _apply_puddles(raw_puddles: Array) -> void:
	for entry in raw_puddles:
		puddles[Vector2i(entry[0], entry[1])] = int(entry[2])


func _apply_curtains(raw_curtains: Array) -> void:
	for entry in raw_curtains:
		var window_cell := Vector2i(entry[0], entry[1])
		var plate_cell := Vector2i(entry[2], entry[3])
		curtain_windows[window_cell] = true
		curtain_open[window_cell] = false
		curtain_plates[window_cell] = plate_cell
		plates[plate_cell] = true


static func _rotate_facing(facing: int, step: int) -> int:
	var value := (facing + step) % 4
	if value < 0:
		value += 4
	return value
