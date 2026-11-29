import { Layer, opposite_layer, Direction, CACHE_TABLE_DEPTH, CORE_ORIENTATION_COUNT } from "./constants.js";
import { transition_table } from "./transition_table.js";
import { Cube } from "./cube.js";
import { Move } from "./move.js";

const data_promise = Promise.all([
	fetch("assets/core.bin").then((res) => res.arrayBuffer()).then((buf) => new Uint8Array(buf)),
	fetch("assets/corners.bin").then((res) => res.arrayBuffer()).then((buf) => new Uint8Array(buf)),
	fetch(`assets/t${CACHE_TABLE_DEPTH}.json.gz`).then((res) => new Response(res.body.pipeThrough(new DecompressionStream("gzip"))).json()),
]);

export class Solver {
	static async solve(state) {
		const [core_pdb, corners_pdb, cache_table] = await data_promise;
		const core_moves = [Layer.U, Layer.L, Layer.B].flatMap((layer) => [
			{ "layer": layer, "level": 0, "direction": Direction.NORMAL },
			{ "layer": layer, "level": 0, "direction": Direction.PRIME },
			{ "layer": layer, "level": 0, "direction": Direction.DOUBLE },
		]);

		const h = (core_p, core_o, corners) => {
			return Math.max(
				core_pdb[core_p.core_pdb_index * CORE_ORIENTATION_COUNT + core_o.pdb_index],
				corners_pdb[corners.corners_pdb_index * CORE_ORIENTATION_COUNT + core_o.pdb_index]
			);
		};

		const search = (core_p, core_o, corners, depth, depth_limit, last_move) => {
			if (depth + h(core_p, core_o, corners) > depth_limit) {
				return null;
			}

			if (depth_limit - depth <= CACHE_TABLE_DEPTH) {
				const key = core_p.key + core_o.key + corners.key;

				if (key in cache_table) {
					const moves = [];
					let curr_state = { "core_p": core_p.key, "core_o": core_o.key, "corners": corners.key };

					while (true) {
						const code = cache_table[Cube.encode(curr_state)];
						if (code == null) return moves;

						const move = Move.decode(code);
						moves.push(move);
						curr_state = Cube.rotate(curr_state, move);
					}
				}

				return null;
			}

			for (const move of core_moves) {
				if (last_move != null && (move.layer == last_move.layer || move.layer == opposite_layer[last_move.layer])) continue;

				const key = move.layer + move.direction;
				const result = search(core_p.moves[key], core_o.moves[key], corners.moves[key], depth + 1, depth_limit, move);
				if (result != null) return [move, ...result];
			}

			for (const move of core_o.available_corner_moves) {
				if (last_move != null && last_move.level == 1) {
					if (last_move.layer == Layer.D || last_move.layer == Layer.R || last_move.layer == Layer.B) break;
					if (move.layer != opposite_layer[last_move.layer]) continue;
				}

				const key = move.layer + move.direction;
				const result = search(core_p, core_o, corners.moves[key], depth + 1, depth_limit, move);
				if (result != null) return [move, ...result];
			}

			return null;
		};

		const core_p = transition_table.permutations[state.core_p];
		const core_o = transition_table.orientations[state.core_o];
		const corners = transition_table.permutations[state.corners];

		for (let depth_limit = h(core_p, core_o, corners); ; depth_limit++) {
			const result = search(core_p, core_o, corners, 0, depth_limit, null);
			if (result != null) return result;
		}
	}
}
