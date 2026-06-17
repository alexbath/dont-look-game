extends Node

func _ready() -> void:
	await get_tree().process_frame
	var am := get_node("/root/AudioManager")
	am.play_menu_music()
	for i in 5:
		await get_tree().create_timer(0.2).timeout
		var music := am.get_node("MusicPlayer") as AudioStreamPlayer
		print("tick ", i, " playing=", music.playing, " pos=", music.get_playback_position())
	get_tree().quit()
