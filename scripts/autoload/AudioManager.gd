extends Node

const SFX := {
	"move": "res://assets/audio/move.wav",
	"rewind": "res://assets/audio/rewind.wav",
	"collapse": "res://assets/audio/collapse.wav",
	"win": "res://assets/audio/win.wav",
	"door": "res://assets/audio/door.wav",
	"plate": "res://assets/audio/plate.wav",
}

const MUSIC_MENU := "res://assets/audio/music/menu_theme.wav"
const MUSIC_LEVEL_DIR := "res://assets/audio/music/level_%02d.wav"
const LEVEL_COUNT := 20

@onready var _sfx: AudioStreamPlayer = $SfxPlayer
@onready var _music: AudioStreamPlayer = $MusicPlayer

var _music_enabled: bool = true
var _current_music_key: String = ""
var _sfx_cache: Dictionary = {}
var _music_cache: Dictionary = {}


func _ready() -> void:
	_unmute_master_bus()


func play(sfx_name: String) -> void:
	if not SFX.has(sfx_name):
		return
	var stream := _load_sfx(sfx_name)
	if stream == null:
		push_warning("AudioManager: missing sfx '%s'" % sfx_name)
		return
	_sfx.stop()
	_sfx.stream = stream
	_sfx.play()


func play_menu_music() -> void:
	_start_music("menu")


func play_level_music(level_id: int) -> void:
	var clamped := clampi(level_id, 1, LEVEL_COUNT)
	_start_music("level_%02d" % clamped)


func stop_music() -> void:
	_current_music_key = ""
	_music.stop()


func set_music_enabled(enabled: bool) -> void:
	_music_enabled = enabled
	if not enabled:
		stop_music()
	elif _current_music_key != "":
		_start_music(_current_music_key)


func _start_music(key: String) -> void:
	if not _music_enabled:
		return
	var path := _music_path(key)
	if path.is_empty():
		return
	if _current_music_key == key and _music.playing:
		return
	_current_music_key = key
	var stream := _load_music(path)
	if stream == null:
		push_warning("AudioManager: missing music '%s'" % path)
		return
	_music.stop()
	_music.stream = stream
	_music.play()


func _music_path(key: String) -> String:
	if key == "menu":
		return MUSIC_MENU
	if key.length() == 8 and key.begins_with("level_"):
		var num_str := key.substr(6, 2)
		if num_str.is_valid_int():
			var level_id := num_str.to_int()
			if level_id >= 1 and level_id <= LEVEL_COUNT:
				return MUSIC_LEVEL_DIR % level_id
	return ""


func _load_sfx(sfx_name: String) -> AudioStream:
	if _sfx_cache.has(sfx_name):
		return _sfx_cache[sfx_name]
	var stream := _load_wav(SFX[sfx_name])
	if stream != null:
		_sfx_cache[sfx_name] = stream
	return stream


func _load_music(path: String) -> AudioStream:
	if _music_cache.has(path):
		return _music_cache[path]
	var stream := _load_wav(path)
	if stream is AudioStreamWAV:
		_configure_music_loop(stream)
	if stream != null:
		_music_cache[path] = stream
	return stream


func _configure_music_loop(stream: AudioStreamWAV) -> void:
	var bytes_per_sample := 1 if stream.format == AudioStreamWAV.FORMAT_8_BITS else 2
	if stream.stereo:
		bytes_per_sample *= 2
	var sample_count := stream.data.size() / bytes_per_sample
	stream.loop_mode = AudioStreamWAV.LOOP_FORWARD
	stream.loop_begin = 0
	stream.loop_end = maxi(sample_count - 1, 0)


func _load_wav(path: String) -> AudioStream:
	var bytes := FileAccess.get_file_as_bytes(path)
	if bytes.is_empty():
		return null
	return AudioStreamWAV.load_from_buffer(bytes)


func _unmute_master_bus() -> void:
	var master_idx := AudioServer.get_bus_index(&"Master")
	if master_idx < 0:
		return
	AudioServer.set_bus_mute(master_idx, false)
	if AudioServer.get_bus_volume_db(master_idx) < -40.0:
		AudioServer.set_bus_volume_db(master_idx, 0.0)
