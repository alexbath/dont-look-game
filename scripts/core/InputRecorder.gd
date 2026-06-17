class_name InputRecorder
extends RefCounted

var _actions: Array[Dictionary] = []


func record(tick: int, direction: Direction.Type) -> void:
	_actions.append({"tick": tick, "direction": direction})


func has_actions() -> bool:
	return not _actions.is_empty()


func clear() -> void:
	_actions.clear()


func to_timeline() -> ReplayTimeline:
	var timeline := ReplayTimeline.new()
	timeline.actions = _actions.duplicate(true)
	return timeline
