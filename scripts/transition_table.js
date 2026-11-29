import { Layer, Direction } from "./constants.js";
import { FnLib } from "fnlib";

const moves = [Layer.U, Layer.D, Layer.L, Layer.R, Layer.F, Layer.B].flatMap((layer) => [
	{ "layer": layer, "direction": Direction.NORMAL },
	{ "layer": layer, "direction": Direction.PRIME },
	{ "layer": layer, "direction": Direction.DOUBLE },
]);

export const transition_table = {
	"permutations": {},
	"orientations": {},
};

const layer_lookup_table = {
	[Layer.U]: [0, 1, 2, 3],
	[Layer.D]: [4, 7, 6, 5],
	[Layer.L]: [1, 0, 4, 5],
	[Layer.R]: [3, 2, 6, 7],
	[Layer.F]: [0, 3, 7, 4],
	[Layer.B]: [2, 1, 5, 6],
};

const orientation_lookup_table = {
	[Layer.U]: { 1: 2, 2: 1 },
	[Layer.D]: { 1: 2, 2: 1 },
	[Layer.L]: { 0: 2, 2: 0 },
	[Layer.R]: { 0: 2, 2: 0 },
	[Layer.F]: { 0: 1, 1: 0 },
	[Layer.B]: { 0: 1, 1: 0 },
};

const PERMUTATION_COUNT = FnLib.Math.factorial(8);
const ORIENTATION_COUNT = Math.pow(3, 7);

for (let i = 0; i < PERMUTATION_COUNT; i++) {
	const p = FnLib.Combinatorics.decodePermutation(i, 8);
	const key = p.join("");

	transition_table.permutations[key] = {
		"key": key,
		"core_pdb_index": p[7] == 7 ? FnLib.Combinatorics.encodePermutation(p.slice(0, 7)) : null,
		"corners_pdb_index": i,
		"moves": {},
	};
}

for (const entry of Object.values(transition_table.permutations)) {
	const p = entry.key.split("").map(Number);

	for (const move of moves) {
		const next_key = transform(p, layer_lookup_table[move.layer], move.direction).join("");
		entry.moves[move.layer + move.direction] = transition_table.permutations[next_key];
	}
}

for (let i = 0; i < ORIENTATION_COUNT; i++) {
	const o = i.toString(3).padStart(7, "0").split("").map(Number);
	o.push(FnLib.Math.mod((o[1] + o[3] + o[4] + o[6]) - (o[0] + o[2] + o[5]), 3));
	const key = o.join("");

	const corner_layers = [];

	if (layer_lookup_table[Layer.U].every(index => o[index] == 0)) corner_layers.push(Layer.U);
	if (layer_lookup_table[Layer.D].every(index => o[index] == 0)) corner_layers.push(Layer.D);
	if (layer_lookup_table[Layer.L].every(index => o[index] == 1)) corner_layers.push(Layer.L);
	if (layer_lookup_table[Layer.R].every(index => o[index] == 1)) corner_layers.push(Layer.R);
	if (layer_lookup_table[Layer.F].every(index => o[index] == 2)) corner_layers.push(Layer.F);
	if (layer_lookup_table[Layer.B].every(index => o[index] == 2)) corner_layers.push(Layer.B);

	const available_corner_moves = corner_layers.flatMap((layer) => [
		{ "layer": layer, "direction": Direction.NORMAL, "level": 1 },
		{ "layer": layer, "direction": Direction.PRIME, "level": 1 },
		{ "layer": layer, "direction": Direction.DOUBLE, "level": 1 },
	]);

	transition_table.orientations[key] = {
		"key": key,
		"pdb_index": o[7] == 0 ? parseInt(o.slice(0, 6).join(""), 3) : null,
		"available_corner_moves": available_corner_moves,
		"moves": {},
	};
}

for (const entry of Object.values(transition_table.orientations)) {
	const o = entry.key.split("").map(Number);

	for (const move of moves) {
		const next_key = transform(o, layer_lookup_table[move.layer], move.direction, orientation_lookup_table[move.layer]).join("");
		entry.moves[move.layer + move.direction] = transition_table.orientations[next_key];
	}
}

function transform(arr, indexes, direction, replacements = null) {
	const result = [...arr];
	const step = { [Direction.NORMAL]: 1, [Direction.PRIME]: -1, [Direction.DOUBLE]: 2 }[direction];

	for (let i = 0; i < indexes.length; i++) {
		result[indexes[FnLib.Math.mod(i + step, indexes.length)]] = arr[indexes[i]];
	}

	if (replacements && direction != Direction.DOUBLE) {
		for (const index of indexes) {
			result[index] = replacements[result[index]] ?? result[index];
		}
	}

	return result;
}