import * as THREE from "three";
import * as TWEEN from "three/addons/libs/tween.module.js";
import { FnLib } from "fnlib";
import { StickerColor, Facing, Layer, Direction, Axis } from "./constants.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { RoundedTileGeometry } from "./geometry/RoundedTileGeometry.js";
import { Cube } from "./cube.js";

export class CubeModel extends THREE.Group {
	constructor(data) {
		super();
		this.state = data.state;

		this.normals = {
			[Facing.Y_POS]: new THREE.Vector3(0, 1, 0),
			[Facing.Y_NEG]: new THREE.Vector3(0, -1, 0),
			[Facing.X_NEG]: new THREE.Vector3(-1, 0, 0),
			[Facing.X_POS]: new THREE.Vector3(1, 0, 0),
			[Facing.Z_POS]: new THREE.Vector3(0, 0, 1),
			[Facing.Z_NEG]: new THREE.Vector3(0, 0, -1)
		};

		this.cubie_geometry = new RoundedBoxGeometry(1, 1, 1, 4, 0.06);
		this.sticker_geometry = new RoundedTileGeometry({ width: 0.86, height: 0.86, depth: 0.02, radius: 0.07 });

		this.cubie_material = new THREE.MeshStandardMaterial({ "color": "#000000", "roughness": 0.8 });
		this.sticker_materials = Object.fromEntries(Object.values(StickerColor).map(color => [color, new THREE.MeshStandardMaterial({ "color": color, "roughness": 0.4 })]));

		this.cubies = [];
		for (const cubie_data of data.cubies) {
			const cubie = new THREE.Mesh(this.cubie_geometry, this.cubie_material);
			cubie.position.set(cubie_data.pos.x, cubie_data.pos.y, cubie_data.pos.z);

			for (const sticker_data of cubie_data.stickers) {
				const sticker = new THREE.Mesh(this.sticker_geometry, this.sticker_materials[sticker_data.color]);

				sticker.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), this.normals[sticker_data.facing]);
				sticker.position.copy(this.normals[sticker_data.facing]).multiplyScalar(0.5);
				cubie.add(sticker);
			}

			this.add(cubie);
			this.cubies.push(cubie);
		}
	}

	rotate(move, duration) {
		const angle = { [Direction.NORMAL]: Math.PI / 2, [Direction.DOUBLE]: Math.PI, [Direction.PRIME]: -Math.PI / 2 }[move.direction];

		let active_cubies;
		let direction;
		let axis;

		switch (move.layer) {
			case Layer.U: {
				active_cubies = this.cubies.filter((cubie) => FnLib.Math.equalFloat(cubie.position.y, 1.5) || (move.level == 0 && FnLib.Math.equalFloat(cubie.position.y, 0.5)));
				axis = Axis.Y;
				direction = -1;
				break;
			}
			case Layer.D: {
				active_cubies = this.cubies.filter((cubie) => FnLib.Math.equalFloat(cubie.position.y, -1.5) || (move.level == 0 && FnLib.Math.equalFloat(cubie.position.y, -0.5)));
				axis = Axis.Y;
				direction = 1;
				break;
			}
			case Layer.L: {
				active_cubies = this.cubies.filter((cubie) => FnLib.Math.equalFloat(cubie.position.x, -1.5) || (move.level == 0 && FnLib.Math.equalFloat(cubie.position.x, -0.5)));
				axis = Axis.X;
				direction = 1;
				break;
			}
			case Layer.R: {
				active_cubies = this.cubies.filter((cubie) => FnLib.Math.equalFloat(cubie.position.x, 1.5) || (move.level == 0 && FnLib.Math.equalFloat(cubie.position.x, 0.5)));
				axis = Axis.X;
				direction = -1;
				break;
			}
			case Layer.F: {
				active_cubies = this.cubies.filter((cubie) => FnLib.Math.equalFloat(cubie.position.z, 1.5) || (move.level == 0 && FnLib.Math.equalFloat(cubie.position.z, 0.5)));
				axis = Axis.Z;
				direction = -1;
				break;
			}
			case Layer.B: {
				active_cubies = this.cubies.filter((cubie) => FnLib.Math.equalFloat(cubie.position.z, -1.5) || (move.level == 0 && FnLib.Math.equalFloat(cubie.position.z, -0.5)));
				axis = Axis.Z;
				direction = 1;
				break;
			}
		}

		const pivot = new THREE.Group();
		this.add(pivot);
		for (const cubie of active_cubies) {
			pivot.attach(cubie);
		}

		return new Promise((resolve) => {
			new TWEEN.Tween(pivot.rotation)
				.to({ [axis]: angle * direction }, (Math.abs(angle) / (Math.PI / 2)) * duration)
				.easing(TWEEN.Easing.Quadratic.InOut)
				.onComplete(() => {
					for (const cubie of active_cubies) {
						this.attach(cubie);
						this.alignCubie(cubie);
					}

					this.remove(pivot);
					this.state = Cube.rotate(this.state, move);
					resolve();
				})
				.start();
		});
	}

	alignCubie(cubie) {
		cubie.position.set(
			Math.round(cubie.position.x - 0.5) + 0.5,
			Math.round(cubie.position.y - 0.5) + 0.5,
			Math.round(cubie.position.z - 0.5) + 0.5
		);

		const matrix = new THREE.Matrix4().makeRotationFromQuaternion(cubie.quaternion);
		for (let i = 0; i < 16; i++) {
			matrix.elements[i] = Math.round(matrix.elements[i]);
		}
		cubie.quaternion.setFromRotationMatrix(matrix);
	}

	async scramble() {
		if (!(this.state.core_p == "01234567" && this.state.core_o == "00000000" && this.state.corners == "01234567")) return;

		for (const move of Cube.scramble()) {
			await this.rotate(move, 100);
		}
	}

	dispose() {
		this.cubie_geometry.dispose();
		this.sticker_geometry.dispose();
		this.cubie_material.dispose();

		for (const material of Object.values(this.sticker_materials)) {
			material.dispose();
		}
	}
}