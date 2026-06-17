class_name LevelData
extends Resource

@export var id: int = 1
@export var title: String = ""
@export var tutorial_text: String = ""
@export var rows: PackedStringArray = []
@export var plates: Array = []
@export var cameras: Array = []
@export var mirrors: Array = []
@export var puddles: Array = []
@export var curtains: Array = []


static func make(
	p_id: int,
	p_title: String,
	p_tutorial: String,
	p_rows: Array,
	p_extras: Dictionary = {}
) -> LevelData:
	var level := LevelData.new()
	level.id = p_id
	level.title = p_title
	level.tutorial_text = p_tutorial
	for row in p_rows:
		level.rows.append(String(row))
	level.plates = p_extras.get("plates", [])
	level.cameras = p_extras.get("cameras", [])
	level.mirrors = p_extras.get("mirrors", [])
	level.puddles = p_extras.get("puddles", [])
	level.curtains = p_extras.get("curtains", [])
	return level


func get_size() -> Vector2i:
	if rows.is_empty():
		return Vector2i.ZERO
	return Vector2i(rows[0].length(), rows.size())
