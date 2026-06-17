extends Control

signal direction_pressed(direction: Direction.Type)

const BUTTON_SIZE := Vector2(72, 72)


func _ready() -> void:
	_build_pad()


func _build_pad() -> void:
	var container := GridContainer.new()
	container.columns = 3
	add_child(container)

	_add_spacer(container)
	_add_button(container, Direction.Type.NORTH, "▲")
	_add_spacer(container)
	_add_button(container, Direction.Type.WEST, "◀")
	_add_spacer(container)
	_add_button(container, Direction.Type.EAST, "▶")
	_add_spacer(container)
	_add_button(container, Direction.Type.SOUTH, "▼")
	_add_spacer(container)


func _add_spacer(parent: GridContainer) -> void:
	var spacer := Control.new()
	spacer.custom_minimum_size = BUTTON_SIZE
	parent.add_child(spacer)


func _add_button(parent: GridContainer, direction: Direction.Type, label_text: String) -> void:
	var button := Button.new()
	button.text = label_text
	button.custom_minimum_size = BUTTON_SIZE
	button.add_theme_font_size_override("font_size", 28)
	button.pressed.connect(func() -> void:
		direction_pressed.emit(direction)
	)
	parent.add_child(button)
