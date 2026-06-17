class_name ReplayTimeline
extends RefCounted

var actions: Array[Dictionary] = []


func get_direction_at_tick(tick: int):
	for action in actions:
		if action["tick"] == tick:
			return action["direction"]
	return null


func get_last_tick() -> int:
	var last := -1
	for action in actions:
		last = maxi(last, action["tick"])
	return last
