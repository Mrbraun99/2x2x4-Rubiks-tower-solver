import { FnLib } from "fnlib";

export const CANVAS_SIZE = { x: 1000, y: 700 };

export const CACHE_TABLE_DEPTH = 7;

export const CORE_ORIENTATION_COUNT = Math.pow(3, 6);
export const CORE_PERMUTATION_COUNT = FnLib.Math.factorial(7);
export const CORNER_PERMUTATION_COUNT = FnLib.Math.factorial(8);

export const Facing = Object.freeze({
	X_POS: "x+",
	X_NEG: "x-",
	Y_POS: "y+",
	Y_NEG: "y-",
	Z_POS: "z+",
	Z_NEG: "z-",
});

export const opposite_facing = Object.freeze({
	[Facing.X_POS]: Facing.X_NEG,
	[Facing.X_NEG]: Facing.X_POS,
	[Facing.Y_POS]: Facing.Y_NEG,
	[Facing.Y_NEG]: Facing.Y_POS,
	[Facing.Z_POS]: Facing.Z_NEG,
	[Facing.Z_NEG]: Facing.Z_POS,
});

export const Layer = Object.freeze({
	U: "U",
	D: "D",
	L: "L",
	R: "R",
	F: "F",
	B: "B",
});

export const opposite_layer = Object.freeze({
	[Layer.U]: Layer.D,
	[Layer.D]: Layer.U,
	[Layer.L]: Layer.R,
	[Layer.R]: Layer.L,
	[Layer.F]: Layer.B,
	[Layer.B]: Layer.F,
});

export const Direction = Object.freeze({
	NORMAL: "+",
	PRIME: "-",
	DOUBLE: "2",
});

export const opposite_direction = Object.freeze({
	[Direction.NORMAL]: Direction.PRIME,
	[Direction.PRIME]: Direction.NORMAL,
	[Direction.DOUBLE]: Direction.DOUBLE,
});

export const Axis = Object.freeze({
	X: "x",
	Y: "y",
	Z: "z",
});

export const StickerColor = Object.freeze({
	WHITE: "#f8fafc",
	YELLOW: "#f7c616",
	RED: "#d92121",
	ORANGE: "#f56514",
	GREEN: "#1cbd53",
	BLUE: "#1d63dc",
});

export const ColorScheme = Object.freeze({
	JAPANESE: Object.freeze({
		[Facing.Y_POS]: StickerColor.WHITE,
		[Facing.Y_NEG]: StickerColor.BLUE,
		[Facing.X_POS]: StickerColor.RED,
		[Facing.X_NEG]: StickerColor.ORANGE,
		[Facing.Z_POS]: StickerColor.GREEN,
		[Facing.Z_NEG]: StickerColor.YELLOW,
	}),
	WESTERN: Object.freeze({
		[Facing.Y_POS]: StickerColor.WHITE,
		[Facing.Y_NEG]: StickerColor.YELLOW,
		[Facing.X_POS]: StickerColor.BLUE,
		[Facing.X_NEG]: StickerColor.GREEN,
		[Facing.Z_POS]: StickerColor.RED,
		[Facing.Z_NEG]: StickerColor.ORANGE,
	}),
});
