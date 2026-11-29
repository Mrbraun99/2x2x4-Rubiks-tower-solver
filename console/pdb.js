import { CORE_ORIENTATION_COUNT, CORE_PERMUTATION_COUNT, CORNER_PERMUTATION_COUNT, Direction, Layer } from "../scripts/constants.js";
import { transition_table } from "../scripts/transition_table.js";
import { Cube } from "../scripts/cube.js";

const core_moves = [Layer.U, Layer.L, Layer.B].flatMap((layer) => [
	{ "layer": layer, "level": 0, "direction": Direction.NORMAL },
	{ "layer": layer, "level": 0, "direction": Direction.PRIME },
	{ "layer": layer, "level": 0, "direction": Direction.DOUBLE },
]);

async function generatePDB(filename, size, getIndexFn, getMovesFn) {
	console.log(`\nGenerating ${filename}`);

	const data = new Uint8Array(size).fill(255);
	const solved_state = { "core_p": "01234567", "core_o": "00000000", "corners": "01234567" };
	data[getIndexFn(solved_state)] = 0;

	let queue = [solved_state];
	let depth = 0;

	while (queue.length > 0) {
		const next_queue = [];
		depth++;

		for (const state of queue) {
			for (const move of getMovesFn(state)) {
				const next_state = Cube.rotate(state, move);
				const index = getIndexFn(next_state);

				if (data[index] == 255) {
					data[index] = depth;
					next_queue.push(next_state);
				}
			}
		}

		console.log(`Depth ${String(depth).padStart(2)} | +${next_queue.length.toLocaleString("hu-HU").padStart(15)} states`);
		queue = next_queue;
	}

	await Bun.write(filename, data);
}

await generatePDB("assets/core.bin", CORE_ORIENTATION_COUNT * CORE_PERMUTATION_COUNT, (state) => Cube.getCorePDBIndex(state), () => core_moves);
await generatePDB("assets/corners.bin", CORE_ORIENTATION_COUNT * CORNER_PERMUTATION_COUNT, (state) => Cube.getCornerPDBIndex(state), (state) => [...core_moves, ...transition_table.orientations[state.core_o].available_corner_moves]);
