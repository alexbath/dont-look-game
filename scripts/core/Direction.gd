class_name Direction
extends RefCounted

enum Type {
	NORTH,
	SOUTH,
	EAST,
	WEST,
}


static func to_vector(direction: Type) -> Vector2i:
	match direction:
		Type.NORTH:
			return Vector2i(0, -1)
		Type.SOUTH:
			return Vector2i(0, 1)
		Type.EAST:
			return Vector2i(1, 0)
		Type.WEST:
			return Vector2i(-1, 0)
	return Vector2i.ZERO


static func from_vector(vector: Vector2i) -> Type:
	if vector == Vector2i(0, -1):
		return Type.NORTH
	if vector == Vector2i(0, 1):
		return Type.SOUTH
	if vector == Vector2i(1, 0):
		return Type.EAST
	if vector == Vector2i(-1, 0):
		return Type.WEST
	return Type.SOUTH


static func facing_offset(direction: Type, distance: float = 6.0) -> Vector2:
	return Vector2(to_vector(direction)) * distance
