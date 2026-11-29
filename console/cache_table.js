import { opposite_direction, CACHE_TABLE_DEPTH, Direction, Layer } from "../scripts/constants.js";
import { transition_table } from "../scripts/transition_table.js";
import { Cube } from "../scripts/cube.js";
import { Move } from "../scripts/move.js";

const core_moves = [Layer.U, Layer.L, Layer.B].flatMap((layer) => [
	{ "layer": layer, "level": 0, "direction": Direction.NORMAL },
	{ "layer": layer, "level": 0, "direction": Direction.PRIME },
	{ "layer": layer, "level": 0, "direction": Direction.DOUBLE },
]);

const filename = `assets/t${CACHE_TABLE_DEPTH}.json.gz`;
console.log(`\nGenerating ${filename}`);

const table = {};
const solved_state = { "core_p": "01234567", "core_o": "00000000", "corners": "01234567" };
table[Cube.encode(solved_state)] = null;

let queue = [solved_state];

for (let depth = 1; depth <= CACHE_TABLE_DEPTH; depth++) {
	const next_queue = [];

	for (const state of queue) {
		for (const move of [...core_moves, ...transition_table.orientations[state.core_o].available_corner_moves]) {
			const next_state = Cube.rotate(state, move);
			const next_key = Cube.encode(next_state);

			if (!(next_key in table)) {
				table[next_key] = Move.encode({ "layer": move.layer, "direction": opposite_direction[move.direction], "level": move.level });

				if (depth < CACHE_TABLE_DEPTH) {
					next_queue.push(next_state);
				}
			}
		}
	}

	console.log(`Depth ${String(depth).padStart(2)} | +${next_queue.length.toLocaleString("hu-HU").padStart(15)} states`);
	queue = next_queue;
}

await Bun.write(filename, Bun.gzipSync(JSON.stringify(table)));
