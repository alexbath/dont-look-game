extends Control

const GAME_SCENE := "res://scenes/game/GameRoot.tscn"


func _ready() -> void:
	_build_buttons()
	await get_tree().process_frame
	AudioManager.play_menu_music()


func _build_buttons() -> void:
	var grid: GridContainer = $Panel/Margin/Scroll/Grid
	for level in AllLevels.get_all():
		var button := Button.new()
		button.custom_minimum_size = Vector2(140, 72)
		button.text = "%d\n%s" % [level.id, level.title]
		if GameState.is_unlocked(level.id):
			var level_id := level.id
			button.pressed.connect(func() -> void:
				GameState.start_level(level_id)
				get_tree().change_scene_to_file(GAME_SCENE)
			)
		else:
			button.disabled = true
			button.text = "%d\n(Locked)" % level.id
		grid.add_child(button)
