extends Control

signal restart_requested
signal next_level_requested
signal menu_requested

@onready var message_label: Label = $Panel/MessageLabel
@onready var next_button: Button = $Panel/NextButton
@onready var restart_button: Button = $Panel/RestartButton
@onready var menu_button: Button = $Panel/MenuButton


func _ready() -> void:
	visible = false
	restart_button.pressed.connect(_on_restart_pressed)
	next_button.pressed.connect(_on_next_pressed)
	menu_button.pressed.connect(_on_menu_pressed)


func show_collapse() -> void:
	message_label.text = "You were seen.\nTimeline collapsed."
	next_button.visible = false
	visible = true


func show_win(has_next: bool) -> void:
	message_label.text = "Exit reached!\nYou stayed unseen."
	next_button.visible = has_next
	visible = true


func hide_overlay() -> void:
	visible = false


func _on_restart_pressed() -> void:
	hide_overlay()
	restart_requested.emit()


func _on_next_pressed() -> void:
	hide_overlay()
	next_level_requested.emit()


func _on_menu_pressed() -> void:
	hide_overlay()
	menu_requested.emit()
