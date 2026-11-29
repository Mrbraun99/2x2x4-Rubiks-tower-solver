import * as THREE from "three";
import { ColorScheme, Facing, StickerColor, Axis } from "./constants.js";
import { transition_table } from "./transition_table.js";
import { FnLib } from "fnlib";

export class EditorCubeParser {
	static parse(editor_cube) {
		let cubies = [];

		for (const x of [-1.5, -0.5, 0.5, 1.5]) {
			for (const y of [-1.5, -0.5, 0.5, 1.5]) {
				for (const z of [-1.5, -0.5, 0.5, 1.5]) {
					if ([x, y, z].filter(value => Math.abs(value) == 1.5).length <= 1) {
						cubies.push({ "pos": { x: x, y: y, z: z }, "stickers": [] });
					}
				}
			}
		}

		for (const sticker of editor_cube.stickers) {
			if (sticker.userData.mesh.material[0] == editor_cube.sticker_black_material) {
				switch (sticker.userData.facing) {
					case Facing.X_POS:
						{
							cubies = cubies.filter(cubie => !(cubie.pos.y == sticker.userData.pos.y && cubie.pos.z == sticker.userData.pos.z && cubie.pos.x > 0));
							break;
						}
					case Facing.X_NEG:
						{
							cubies = cubies.filter(cubie => !(cubie.pos.y == sticker.userData.pos.y && cubie.pos.z == sticker.userData.pos.z && cubie.pos.x < 0));
							break;
						}
					case Facing.Y_POS:
						{
							cubies = cubies.filter(cubie => !(cubie.pos.x == sticker.userData.pos.x && cubie.pos.z == sticker.userData.pos.z && cubie.pos.y > 0));
							break;
						}
					case Facing.Y_NEG:
						{
							cubies = cubies.filter(cubie => !(cubie.pos.x == sticker.userData.pos.x && cubie.pos.z == sticker.userData.pos.z && cubie.pos.y < 0));
							break;
						}
					case Facing.Z_POS:
						{
							cubies = cubies.filter(cubie => !(cubie.pos.x == sticker.userData.pos.x && cubie.pos.y == sticker.userData.pos.y && cubie.pos.z > 0));
							break;
						}
					case Facing.Z_NEG:
						{
							cubies = cubies.filter(cubie => !(cubie.pos.x == sticker.userData.pos.x && cubie.pos.y == sticker.userData.pos.y && cubie.pos.z < 0));
							break;
						}
				}
			}

			if (sticker.userData.mesh.material[0] == editor_cube.sticker_empty_material) {
				switch (sticker.userData.facing) {
					case Facing.X_POS:
					case Facing.X_NEG:
						{
							cubies = cubies.filter(cubie => !(cubie.pos.y == sticker.userData.pos.y && cubie.pos.z == sticker.userData.pos.z));
							break;
						}
					case Facing.Y_POS:
					case Facing.Y_NEG:
						{
							cubies = cubies.filter(cubie => !(cubie.pos.x == sticker.userData.pos.x && cubie.pos.z == sticker.userData.pos.z));
							break;
						}
					case Facing.Z_POS:
					case Facing.Z_NEG:
						{
							cubies = cubies.filter(cubie => !(cubie.pos.x == sticker.userData.pos.x && cubie.pos.y == sticker.userData.pos.y));
							break;
						}
				}
			}
		}

		if (cubies.length != 16) throw "InvalidCubeConfiguration";

		for (const sticker of editor_cube.stickers) {
			if (sticker.userData.color == null) continue;

			switch (sticker.userData.facing) {
				case Facing.X_POS:
				case Facing.X_NEG:
					{
						const column = cubies.filter(cubie => cubie.pos.y == sticker.userData.pos.y && cubie.pos.z == sticker.userData.pos.z).sort((a, b) => b.pos.x - a.pos.x);
						if (column.length == 0) throw "InvalidCubeConfiguration";
						if (sticker.userData.facing == Facing.X_NEG) column.reverse();
						column[0].stickers.push({ "facing": sticker.userData.facing, "color": sticker.userData.color });
						break;
					}
				case Facing.Y_POS:
				case Facing.Y_NEG:
					{
						const column = cubies.filter(cubie => cubie.pos.x == sticker.userData.pos.x && cubie.pos.z == sticker.userData.pos.z).sort((a, b) => b.pos.y - a.pos.y);
						if (column.length == 0) throw "InvalidCubeConfiguration";
						if (sticker.userData.facing == Facing.Y_NEG) column.reverse();
						column[0].stickers.push({ "facing": sticker.userData.facing, "color": sticker.userData.color });
						break;
					}
				case Facing.Z_POS:
				case Facing.Z_NEG:
					{
						const column = cubies.filter(cubie => cubie.pos.x == sticker.userData.pos.x && cubie.pos.y == sticker.userData.pos.y).sort((a, b) => b.pos.z - a.pos.z);
						if (column.length == 0) throw "InvalidCubeConfiguration";
						if (sticker.userData.facing == Facing.Z_NEG) column.reverse();
						column[0].stickers.push({ "facing": sticker.userData.facing, "color": sticker.userData.color });
						break;
					}
			}
		}

		const core_cubies = cubies.filter(cubie => Math.abs(cubie.pos.x) == 0.5 && Math.abs(cubie.pos.y) == 0.5 && Math.abs(cubie.pos.z) == 0.5);
		if (core_cubies.length != 8 || core_cubies.some(c => c.stickers.length != 2) || cubies.filter(c => c.stickers.length == 3).length != 8) {
			throw "InvalidCubeConfiguration";
		}

		const sticker_color_counts = {
			[StickerColor.WHITE]: 0,
			[StickerColor.YELLOW]: 0,
			[StickerColor.RED]: 0,
			[StickerColor.ORANGE]: 0,
			[StickerColor.GREEN]: 0,
			[StickerColor.BLUE]: 0,
		};

		for (const sticker of editor_cube.stickers) {
			if (sticker.userData.color == null) continue;
			sticker_color_counts[sticker.userData.color]++;
		}

		let color_scheme_name;
		for (const [name, color_scheme] of Object.entries(ColorScheme)) {
			if (sticker_color_counts[color_scheme[Facing.Y_POS]] != 4) continue;
			if (sticker_color_counts[color_scheme[Facing.Y_NEG]] != 4) continue;

			if (sticker_color_counts[color_scheme[Facing.X_POS]] != 8) continue;
			if (sticker_color_counts[color_scheme[Facing.X_NEG]] != 8) continue;
			if (sticker_color_counts[color_scheme[Facing.Z_POS]] != 8) continue;
			if (sticker_color_counts[color_scheme[Facing.Z_NEG]] != 8) continue;

			color_scheme_name = name;
			break;
		}

		if (color_scheme_name == null) throw "InvalidCubeConfiguration";
		const color_scheme = ColorScheme[color_scheme_name];

		const core_p = FnLib.Array1D.create(8, null);
		const core_o = FnLib.Array1D.create(8, null);
		const corners = FnLib.Array1D.create(8, null);

		const slots = [
			{ x: -0.5, y: 0.5, z: 0.5 },
			{ x: -0.5, y: 0.5, z: -0.5 },
			{ x: 0.5, y: 0.5, z: -0.5 },
			{ x: 0.5, y: 0.5, z: 0.5 },
			{ x: -0.5, y: -0.5, z: 0.5 },
			{ x: -0.5, y: -0.5, z: -0.5 },
			{ x: 0.5, y: -0.5, z: -0.5 },
			{ x: 0.5, y: -0.5, z: 0.5 },
		];

		const normals = {
			[Facing.Y_POS]: new THREE.Vector3(0, 1, 0),
			[Facing.Y_NEG]: new THREE.Vector3(0, -1, 0),
			[Facing.X_NEG]: new THREE.Vector3(-1, 0, 0),
			[Facing.X_POS]: new THREE.Vector3(1, 0, 0),
			[Facing.Z_POS]: new THREE.Vector3(0, 0, 1),
			[Facing.Z_NEG]: new THREE.Vector3(0, 0, -1)
		};

		const core_table = [
			{ "indexes": [0, 4], "f1": Facing.X_NEG, "f2": Facing.Z_POS },
			{ "indexes": [1, 5], "f1": Facing.Z_NEG, "f2": Facing.X_NEG },
			{ "indexes": [2, 6], "f1": Facing.X_POS, "f2": Facing.Z_NEG },
			{ "indexes": [3, 7], "f1": Facing.Z_POS, "f2": Facing.X_POS },
		];

		const corner_table = [
			{ "f1": Facing.Y_POS, "f2": Facing.X_NEG, "f3": Facing.Z_POS },
			{ "f1": Facing.Y_POS, "f2": Facing.Z_NEG, "f3": Facing.X_NEG },
			{ "f1": Facing.Y_POS, "f2": Facing.X_POS, "f3": Facing.Z_NEG },
			{ "f1": Facing.Y_POS, "f2": Facing.Z_POS, "f3": Facing.X_POS },
			{ "f1": Facing.Y_NEG, "f2": Facing.Z_POS, "f3": Facing.X_NEG },
			{ "f1": Facing.Y_NEG, "f2": Facing.X_NEG, "f3": Facing.Z_NEG },
			{ "f1": Facing.Y_NEG, "f2": Facing.Z_NEG, "f3": Facing.X_POS },
			{ "f1": Facing.Y_NEG, "f2": Facing.X_POS, "f3": Facing.Z_POS },
		];

		for (const cubie of core_cubies) {
			const sticker_colors = cubie.stickers.map(sticker => sticker.color);

			for (const core_entry of core_table) {
				if (sticker_colors.includes(color_scheme[core_entry.f1]) && sticker_colors.includes(color_scheme[core_entry.f2])) {
					const a = normals[cubie.stickers.find(sticker => sticker.color == color_scheme[core_entry.f1]).facing];
					const b = normals[cubie.stickers.find(sticker => sticker.color == color_scheme[core_entry.f2]).facing];

					const data = { "indexes": core_entry.indexes, "cross_product": new THREE.Vector3().crossVectors(a, b) };

					for (const [facing, offset] of Object.entries(normals)) {
						const corner_cubie = cubies.find(c => c.stickers.length == 3 && c.pos.x == cubie.pos.x + offset.x && c.pos.y == cubie.pos.y + offset.y && c.pos.z == cubie.pos.z + offset.z);

						if (corner_cubie) {
							const index = { "1": data.indexes[0], "-1": data.indexes[1] }[data.cross_product.dot(offset)];
							if (index == null) throw "InvalidCubeConfiguration";

							const slot_index = slots.findIndex(s => s.x == cubie.pos.x && s.y == cubie.pos.y && s.z == cubie.pos.z);
							core_p[slot_index] = index;
							core_o[slot_index] = { [Axis.Y]: 0, [Axis.X]: 1, [Axis.Z]: 2 }[facing[0]];

							const corner_cubie_sticker_colors = corner_cubie.stickers.map(sticker => sticker.color);
							const corner_index = corner_table.findIndex(entry => Object.values(entry).every(face => corner_cubie_sticker_colors.includes(color_scheme[face])));
							if (corner_index == -1) throw "InvalidCubeConfiguration";

							const corner_n1 = normals[corner_cubie.stickers.find(sticker => sticker.color == color_scheme[corner_table[corner_index].f1]).facing];
							const corner_n2 = normals[corner_cubie.stickers.find(sticker => sticker.color == color_scheme[corner_table[corner_index].f2]).facing];
							const corner_n3 = normals[corner_cubie.stickers.find(sticker => sticker.color == color_scheme[corner_table[corner_index].f3]).facing];

							if (!(corner_n1.equals(offset) && new THREE.Vector3().crossVectors(corner_n2, corner_n3).equals(corner_n1))) {
								throw "InvalidCubeConfiguration";
							}

							corners[slot_index] = corner_index;

							break;
						}
					}

					break;
				}
			}
		}

		if (core_p.some(v => v == null) || core_o.some(v => v == null) || corners.some(v => v == null)) {
			throw "InvalidCubeConfiguration";
		}

		const state = { "core_p": core_p.join(""), "core_o": core_o.join(""), "corners": corners.join("") };
		if (!(state.core_p in transition_table.permutations) || !(state.core_o in transition_table.orientations) || !(state.corners in transition_table.permutations)) {
			throw "InvalidCubeConfiguration";
		}

		return { "cube": { "cubies": cubies, "state": state }, "color_scheme": color_scheme_name };
	}
}