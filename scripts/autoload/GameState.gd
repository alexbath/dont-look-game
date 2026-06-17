extends Node

var current_level_id: int = 1
var unlocked_through: int = 1


func start_level(level_id: int) -> void:
	current_level_id = level_id


func complete_level(level_id: int) -> void:
	if level_id >= unlocked_through:
		unlocked_through = mini(level_id + 1, AllLevels.count())


func has_next_level() -> bool:
	return current_level_id < AllLevels.count()


func advance_to_next_level() -> bool:
	if not has_next_level():
		return false
	current_level_id += 1
	return true


func is_unlocked(level_id: int) -> bool:
	return level_id <= unlocked_through
