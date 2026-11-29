import * as THREE from "three";
import * as TWEEN from "three/addons/libs/tween.module.js";
import { EditorCube } from "./editor_cube.js";
import { StickerColor, Facing } from "./constants.js";
import { EditorCubeParser } from "./editor_cube_parser.js";

export class EditorScene extends THREE.Scene {
	constructor(dom_element) {
		super();
		this.dom_element = dom_element;
		this.background = new THREE.Color("#9ac2e6");

		const aspect = dom_element.width / dom_element.height;
		const view_size = 7.6;

		this.camera = new THREE.OrthographicCamera((-view_size * aspect) / 2, (view_size * aspect) / 2, view_size / 2, -view_size / 2, 0.1, 1000);
		this.camera.position.set(0, 0, 10);
		this.camera.lookAt(0, 0, 0);
		this.add(this.camera);

		this.add(new THREE.AmbientLight("#ffffff", 1.35));
		this.camera.add(new THREE.DirectionalLight("#ffffff", 1.65));

		for (const [color_name, color_code] of Object.entries(StickerColor)) {
			const palette_item = document.getElementById("palette-item-template").content.cloneNode(true).querySelector(".palette-item");
			const palette_btn = palette_item.querySelector(".palette-btn");

			palette_btn.dataset.color = color_name;
			palette_btn.style.backgroundColor = color_code;

			document.getElementById("palette-item-container").appendChild(palette_item);
		}

		this.editor_cube = new EditorCube();
		this.add(this.editor_cube);

		this.facings = {
			[Facing.Z_POS]: { "prev": null, "next": Facing.X_POS, "quaternion": new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, 0)) },
			[Facing.X_POS]: { "prev": Facing.Z_POS, "next": Facing.Z_NEG, "quaternion": new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -Math.PI / 2, 0)) },
			[Facing.Z_NEG]: { "prev": Facing.X_POS, "next": Facing.X_NEG, "quaternion": new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -Math.PI, 0)) },
			[Facing.X_NEG]: { "prev": Facing.Z_NEG, "next": Facing.Y_POS, "quaternion": new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI / 2, 0)) },
			[Facing.Y_POS]: { "prev": Facing.X_NEG, "next": Facing.Y_NEG, "quaternion": new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, Math.PI / 2, "ZYX")) },
			[Facing.Y_NEG]: { "prev": Facing.Y_POS, "next": null, "quaternion": new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, -Math.PI / 2, "ZYX")) },
		};

		document.getElementById("next-face-btn").addEventListener("click", event => this.onStepFaceClick(event));
		document.getElementById("prev-face-btn").addEventListener("click", event => this.onStepFaceClick(event));

		for (const btn of document.querySelectorAll(".palette-btn")) {
			btn.addEventListener("click", () => {
				document.querySelectorAll(".palette-btn").forEach(btn => btn.classList.remove("active"));

				btn.classList.add("active");
				this.active_color = StickerColor[btn.dataset.color];
			});
		}

		document.getElementById("reset-color-btn").addEventListener("click", () => {
			document.querySelectorAll(".palette-btn").forEach(btn => btn.classList.remove("active"));
			this.active_color = null;
		});

		document.getElementById("cancel-editor-btn").addEventListener("click", () => {
			this.scene_manager.switch("main");
		});

		document.getElementById("create-cube-btn").addEventListener("click", () => {
			try {
				this.scene_manager.switch("main", EditorCubeParser.parse(this.editor_cube));
			} catch (e) {
				if (e == "InvalidCubeConfiguration") {
					alert("Invalid cube configuration");
					return;
				}

				throw e;
			}
		});
	}


	onStepFaceClick(event) {
		const direction = event.currentTarget.dataset.direction;
		const start_quaternion = this.editor_cube.quaternion.clone();

		document.getElementById("next-face-btn").disabled = true;
		document.getElementById("prev-face-btn").disabled = true;
		this.active_facing = this.facings[this.active_facing][direction];

		const target_quaternion = this.facings[this.active_facing].quaternion;
		const angle = start_quaternion.angleTo(target_quaternion);

		return new Promise((resolve) => {
			new TWEEN.Tween({ t: 0 })
				.to({ t: 1 }, (angle / (Math.PI / 2)) * 1000)
				.easing(TWEEN.Easing.Quadratic.InOut)
				.onUpdate(({ t }) => {
					if (angle > Math.PI - 0.01) {
						this.editor_cube.quaternion.setFromAxisAngle(new THREE.Vector3(1, 0, 0), { "next": -1, "prev": 1 }[direction] * Math.PI * t).multiply(start_quaternion);
					} else {
						this.editor_cube.quaternion.slerpQuaternions(start_quaternion, target_quaternion, t);
					}
				})
				.onComplete(() => {
					document.getElementById("next-face-btn").disabled = this.facings[this.active_facing].next == null;
					document.getElementById("prev-face-btn").disabled = this.facings[this.active_facing].prev == null;
					resolve();
				})
				.start();
		});
	}

	update() {
		TWEEN.update();
	}

	onEnter(data) {
		this.abort_controller = new AbortController();
		this.active_facing = Facing.Z_POS;
		this.active_color = null;
		this.editor_cube.applyDefaultState();

		document.getElementById("editor-scene-tools").style.display = "block";
		document.getElementById("prev-face-btn").disabled = true;
		document.getElementById("next-face-btn").disabled = false;
		document.querySelectorAll(".palette-btn").forEach(btn => btn.classList.remove("active"));

		this.dom_element.addEventListener("pointerdown", event => {
			const pointer = new THREE.Vector2((event.offsetX / this.dom_element.clientWidth) * 2 - 1, -(event.offsetY / this.dom_element.clientHeight) * 2 + 1);
			const raycaster = new THREE.Raycaster();

			raycaster.setFromCamera(pointer, this.camera);
			const hits = raycaster.intersectObjects(this.editor_cube.stickers.filter(sticker => sticker.userData.facing == this.active_facing).map(sticker => sticker.userData.hitbox), false);

			if (hits.length > 0) {
				this.editor_cube.setStickerColor(hits[0].object.userData.sticker, this.active_color);
			}
		}, { "signal": this.abort_controller.signal });
	}

	onExit() {
		document.getElementById("editor-scene-tools").style.display = "none";
		this.abort_controller.abort();
	}
}
