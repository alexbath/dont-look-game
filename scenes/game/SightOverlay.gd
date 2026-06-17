extends Node2D

var grid: Grid
var tile_size: int = 16


func setup(p_grid: Grid, p_tile_size: int) -> void:
	grid = p_grid
	tile_size = p_tile_size
	queue_redraw()


func refresh() -> void:
	queue_redraw()


func _draw() -> void:
	if grid == null:
		return

	var copies := get_tree().get_nodes_in_group("copies")
	for node in copies:
		if node is Copy:
			_draw_cone(node.grid_pos, node.facing, Color(1.0, 0.25, 0.12, 0.5), Color(1.0, 0.55, 0.15, 0.9))

	if grid.room_state == null:
		return

	for camera in grid.room_state.get_camera_facings():
		_draw_cone(camera["pos"], camera["facing"], Color(1.0, 0.12, 0.12, 0.55), Color(1.0, 0.35, 0.35, 0.95))


func _draw_cone(from: Vector2i, facing: Direction.Type, fill: Color, edge: Color) -> void:
	var cone := LineOfSight.get_cone_cells(from, facing, grid)
	for cell in cone:
		var rect := Rect2(Vector2(cell * tile_size), Vector2(tile_size, tile_size))
		draw_rect(rect, fill, true)
		draw_rect(rect, edge, false, 2.0)
