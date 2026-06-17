extends Control

signal rewind_pressed
signal menu_pressed

@onready var tutorial_label: Label = $TutorialLabel
@onready var title_label: Label = $TitleLabel
@onready var status_label: Label = $StatusLabel


func _ready() -> void:
	$RewindButton.pressed.connect(func() -> void:
		rewind_pressed.emit()
	)
	$MenuButton.pressed.connect(func() -> void:
		menu_pressed.emit()
	)


func set_level(level: LevelData) -> void:
	title_label.text = "Level %d — %s" % [level.id, level.title]
	tutorial_label.text = level.tutorial_text


func set_status(text: String) -> void:
	status_label.text = text
