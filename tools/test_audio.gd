extends SceneTree

func _initialize() -> void:
	print("=== Raw WAV buffer test ===")
	var bytes := FileAccess.get_file_as_bytes("res://assets/audio/move.wav")
	print("bytes=", bytes.size())
	var stream := AudioStreamWAV.load_from_buffer(bytes)
	print("format=", stream.format, " rate=", stream.mix_rate)
	var player := AudioStreamPlayer.new()
	root.add_child(player)
	player.stream = stream
	player.volume_db = 6.0
	player.play()
	print("playing immediately after play(): ", player.playing)
	# Hold the process open briefly so audio can start.
	for i in 30:
		print("tick ", i, " playing=", player.playing, " pos=", player.get_playback_position())
		await create_timer(0.05).timeout
	print("=== Done ===")
	quit()
