import { transition_table } from "./transition_table.js";
import { Layer, opposite_layer, Direction, opposite_direction, Axis, CORE_ORIENTATION_COUNT } from "./constants.js";
import { FnLib } from "fnlib";

export class Cube {
	static getAvailableCoreMoves(core_moves, last_move = null) {
		return last_move == null ? core_moves : core_moves.filter((move) => move.layer != last_move.layer && move.layer != opposite_layer[last_move.layer]);
	}

	static getAvailableCornerMoves(state, last_move = null) {
		const moves = transition_table.orientations[state.core_o].available_corner_moves;

		if (last_move == null || last_move.level == 0) {
			return moves;
		}

		if (last_move.layer == Layer.U || last_move.layer == Layer.L || last_move.layer == Layer.F) {
			return moves.filter((move) => move.layer == opposite_layer[last_move.layer]);
		}

		return [];
	}

	static rotate(state, move) {
		const key = move.layer + move.direction;

		if (move.level == 0) {
			return {
				"core_p": transition_table.permutations[state.core_p].moves[key].key,
				"core_o": transition_table.orientations[state.core_o].moves[key].key,
				"corners": transition_table.permutations[state.corners].moves[key].key,
			};
		}

		if (move.level == 1) {
			return {
				"core_p": state.core_p,
				"core_o": state.core_o,
				"corners": transition_table.permutations[state.corners].moves[key].key,
			};
		}
	}

	static normalize(state) {
		const axis_moves = Object.values(Axis).flatMap((axis) => [
			{ "axis": axis, "direction": Direction.NORMAL },
			{ "axis": axis, "direction": Direction.PRIME },
			{ "axis": axis, "direction": Direction.DOUBLE },
		]);

		const queue = [{ "state": state, "moves": [] }];

		while (queue.length > 0) {
			const node = queue.shift();

			if (node.state.core_p[7] == "7" && node.state.core_o[7] == "0") {
				return node;
			}

			for (const move of axis_moves) {
				let next_state = node.state;

				switch (move.axis) {
					case Axis.X:
						{
							next_state = Cube.rotate(next_state, { "layer": Layer.R, "level": 0, "direction": move.direction });
							next_state = Cube.rotate(next_state, { "layer": Layer.L, "level": 0, "direction": opposite_direction[move.direction] });
							break;
						}
					case Axis.Y:
						{
							next_state = Cube.rotate(next_state, { "layer": Layer.U, "level": 0, "direction": move.direction });
							next_state = Cube.rotate(next_state, { "layer": Layer.D, "level": 0, "direction": opposite_direction[move.direction] });
							break;
						}
					case Axis.Z:
						{
							next_state = Cube.rotate(next_state, { "layer": Layer.F, "level": 0, "direction": move.direction });
							next_state = Cube.rotate(next_state, { "layer": Layer.B, "level": 0, "direction": opposite_direction[move.direction] });
							break;
						}
				}

				queue.push({ "state": next_state, "moves": [...node.moves, move] });
			}
		}
	}

	static scramble(phase_1 = { "min": 20, "max": 25 }, phase_2 = { "min": 12, "max": 15 }) {
		let state = { "core_p": "01234567", "core_o": "00000000", "corners": "01234567" };
		const moves = [];

		const phase_1_core_moves = [
			{ "layer": Layer.U, "level": 0, "direction": Direction.NORMAL },
			{ "layer": Layer.U, "level": 0, "direction": Direction.DOUBLE },
			{ "layer": Layer.U, "level": 0, "direction": Direction.PRIME },
			{ "layer": Layer.D, "level": 0, "direction": Direction.NORMAL },
			{ "layer": Layer.D, "level": 0, "direction": Direction.DOUBLE },
			{ "layer": Layer.D, "level": 0, "direction": Direction.PRIME },
			{ "layer": Layer.L, "level": 0, "direction": Direction.DOUBLE },
			{ "layer": Layer.R, "level": 0, "direction": Direction.DOUBLE },
			{ "layer": Layer.F, "level": 0, "direction": Direction.DOUBLE },
			{ "layer": Layer.B, "level": 0, "direction": Direction.DOUBLE },
		];

		const phase_2_core_moves = [
			...phase_1_core_moves,
			{ "layer": Layer.L, "level": 0, "direction": Direction.NORMAL },
			{ "layer": Layer.L, "level": 0, "direction": Direction.PRIME },
			{ "layer": Layer.R, "level": 0, "direction": Direction.NORMAL },
			{ "layer": Layer.R, "level": 0, "direction": Direction.PRIME },
			{ "layer": Layer.F, "level": 0, "direction": Direction.NORMAL },
			{ "layer": Layer.F, "level": 0, "direction": Direction.PRIME },
			{ "layer": Layer.B, "level": 0, "direction": Direction.NORMAL },
			{ "layer": Layer.B, "level": 0, "direction": Direction.PRIME },
		];

		const _scramble = (core_moves, steps) => {
			for (let i = 0; i < steps; i++) {
				const last_move = moves.length > 0 ? moves[moves.length - 1] : null;
				const move = FnLib.Array1D.randomChoice([...Cube.getAvailableCoreMoves(core_moves, last_move), ...Cube.getAvailableCornerMoves(state, last_move)]);

				state = Cube.rotate(state, move);
				moves.push(move);
			}
		};

		_scramble(phase_1_core_moves, FnLib.Math.random(phase_1.min, phase_1.max));
		_scramble(phase_2_core_moves, FnLib.Math.random(phase_2.min, phase_2.max));

		return moves;
	}

	static encode(state) {
		return state.core_p + state.core_o + state.corners;
	}

	static getCorePDBIndex(state) {
		return transition_table.permutations[state.core_p].core_pdb_index * CORE_ORIENTATION_COUNT + transition_table.orientations[state.core_o].pdb_index;
	}

	static getCornerPDBIndex(state) {
		return transition_table.permutations[state.corners].corners_pdb_index * CORE_ORIENTATION_COUNT + transition_table.orientations[state.core_o].pdb_index;
	}
}