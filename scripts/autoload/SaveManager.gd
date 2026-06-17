extends Node

const SAVE_PATH := "user://save.json"

var levels_completed: Array[int] = []


func _ready() -> void:
	load_save()


func load_save() -> void:
	if not FileAccess.file_exists(SAVE_PATH):
		return
	var file := FileAccess.open(SAVE_PATH, FileAccess.READ)
	var parsed: Variant = JSON.parse_string(file.get_as_text())
	file.close()
	if typeof(parsed) != TYPE_DICTIONARY:
		return
	GameState.unlocked_through = int(parsed.get("levels_unlocked", 1))
	levels_completed.clear()
	var raw_completed: Array = parsed.get("levels_completed", [])
	for item in raw_completed:
		levels_completed.append(int(item))


func save_progress() -> void:
	var data := {
		"version": 1,
		"levels_unlocked": GameState.unlocked_through,
		"levels_completed": levels_completed,
	}
	var file := FileAccess.open(SAVE_PATH, FileAccess.WRITE)
	file.store_string(JSON.stringify(data))
	file.close()


func mark_completed(level_id: int) -> void:
	if level_id not in levels_completed:
		levels_completed.append(level_id)
	save_progress()
