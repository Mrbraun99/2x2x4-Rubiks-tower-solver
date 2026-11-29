export class Move {
	static encode(move) {
		return move.layer + move.level + move.direction;
	}

	static decode(code) {
		return { "layer": code[0], "level": Number(code[1]), "direction": code[2] };
	}
}
