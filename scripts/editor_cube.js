import * as THREE from "three";
import { Facing, opposite_facing, StickerColor } from "./constants.js";
import { RoundedTileGeometry } from "./geometry/RoundedTileGeometry.js";

export class EditorCube extends THREE.Group {
	constructor() {
		super();

		this.normals = {
			[Facing.Y_POS]: new THREE.Vector3(0, 1, 0),
			[Facing.Y_NEG]: new THREE.Vector3(0, -1, 0),
			[Facing.X_NEG]: new THREE.Vector3(-1, 0, 0),
			[Facing.X_POS]: new THREE.Vector3(1, 0, 0),
			[Facing.Z_POS]: new THREE.Vector3(0, 0, 1),
			[Facing.Z_NEG]: new THREE.Vector3(0, 0, -1)
		};

		this.sticker_geometry = new RoundedTileGeometry({ width: 0.86, height: 0.86, depth: 0.04, radius: 0.07 });
		this.sticker_hitbox_geometry = new THREE.PlaneGeometry(0.86, 0.86);

		const canvas = document.createElement("canvas");
		canvas.width = 512;
		canvas.height = 512;
		const ctx = canvas.getContext("2d");
		ctx.fillStyle = "#000000";
		ctx.fillRect(0, 0, 512, 512);
		ctx.fillStyle = "#ffffff";
		ctx.roundRect(30, 30, 452, 452, 12);
		ctx.fill();

		const sticker_texture = new THREE.CanvasTexture(canvas);
		sticker_texture.colorSpace = THREE.SRGBColorSpace;
		sticker_texture.offset.set(0.5, 0.5);
		sticker_texture.repeat.set(1 / 0.86, 1 / 0.86);

		this.hitbox_material = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
		this.sticker_frame_material = new THREE.MeshLambertMaterial({ "color": "#000000" });
		this.sticker_materials = Object.fromEntries(
			Object.values(StickerColor).map(color => [color, new THREE.MeshLambertMaterial({ "color": color, "map": sticker_texture })])
		);
		this.sticker_empty_material = new THREE.MeshLambertMaterial({ "color": "#94a3b8", "map": sticker_texture });
		this.sticker_black_material = new THREE.MeshLambertMaterial({ "color": "#000000", "map": sticker_texture });

		const createSticker = (pos, facing, type) => {
			const sticker = new THREE.Group();
			sticker.position.set(pos.x, pos.y, pos.z);
			sticker.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), this.normals[facing]);

			const mesh = new THREE.Mesh(this.sticker_geometry);
			sticker.add(mesh);

			const hitbox = new THREE.Mesh(this.sticker_hitbox_geometry, this.hitbox_material);
			hitbox.userData.sticker = sticker;
			sticker.add(hitbox);

			sticker.userData = {
				"pos": pos,
				"facing": facing,
				"type": type,
				"color": null,
				"mesh": mesh,
				"hitbox": hitbox,
			};

			return sticker;
		};

		this.add(new THREE.Mesh(new THREE.BoxGeometry(4, 4, 4), new THREE.MeshLambertMaterial({ "color": "#94a3b8" })));
		this.stickers = [];

		for (const x of [-1.5, -0.5, 0.5, 1.5]) {
			for (const y of [-1.5, -0.5, 0.5, 1.5]) {
				for (const z of [-1.5, -0.5, 0.5, 1.5]) {
					if (Math.abs(x) == 1.5 && (Math.abs(y) == 0.5 || Math.abs(z) == 0.5)) {
						const pos = { x: Math.sign(x) * 2, y: y, z: z };
						const facing = Math.sign(x) == 1 ? Facing.X_POS : Facing.X_NEG;

						const sticker = createSticker(pos, facing, Math.abs(y) == 0.5 && Math.abs(z) == 0.5 ? "center" : "border");
						this.add(sticker);
						this.stickers.push(sticker);
					}

					if (Math.abs(y) == 1.5 && (Math.abs(x) == 0.5 || Math.abs(z) == 0.5)) {
						const pos = { x: x, y: Math.sign(y) * 2, z: z };
						const facing = Math.sign(y) == 1 ? Facing.Y_POS : Facing.Y_NEG;

						const sticker = createSticker(pos, facing, Math.abs(x) == 0.5 && Math.abs(z) == 0.5 ? "center" : "border");
						this.add(sticker);
						this.stickers.push(sticker);
					}

					if (Math.abs(z) == 1.5 && (Math.abs(x) == 0.5 || Math.abs(y) == 0.5)) {
						const pos = { x: x, y: y, z: Math.sign(z) * 2 };
						const facing = Math.sign(z) == 1 ? Facing.Z_POS : Facing.Z_NEG;

						const sticker = createSticker(pos, facing, Math.abs(x) == 0.5 && Math.abs(y) == 0.5 ? "center" : "border");
						this.add(sticker);
						this.stickers.push(sticker);
					}
				}
			}
		}
	}

	setStickerColor(sticker, color) {
		const axis = sticker.userData.facing[0];
		const pos = { ...sticker.userData.pos, [axis]: -sticker.userData.pos[axis] };
		const opposite_sticker = this.stickers.find(s => s.userData.facing == opposite_facing[sticker.userData.facing] && s.userData.pos.x == pos.x && s.userData.pos.y == pos.y && s.userData.pos.z == pos.z);

		if (color == null) {
			if (sticker.userData.color != null) {
				sticker.userData.color = null;
				sticker.userData.mesh.material = [this.sticker_black_material, this.sticker_frame_material];
				return;
			}

			sticker.userData.color = null;

			if (sticker.userData.type == "center") {
				sticker.userData.mesh.material = [this.sticker_black_material, this.sticker_frame_material];
				return;
			}

			sticker.userData.mesh.material = [this.sticker_empty_material, this.sticker_frame_material];

			opposite_sticker.userData.color = null;
			opposite_sticker.userData.mesh.material = [this.sticker_empty_material, this.sticker_frame_material];

			return;
		}

		sticker.userData.color = color;
		sticker.userData.mesh.material = [this.sticker_materials[color], this.sticker_frame_material];

		if (opposite_sticker.userData.color == null) {
			opposite_sticker.userData.mesh.material = [this.sticker_black_material, this.sticker_frame_material];
		}
	}

	applyDefaultState() {
		this.quaternion.identity();

		for (const sticker of this.stickers) {
			sticker.userData.color = null;
			sticker.userData.mesh.material = [{ "center": this.sticker_black_material, "border": this.sticker_empty_material }[sticker.userData.type], this.sticker_frame_material];
		}
	}
}