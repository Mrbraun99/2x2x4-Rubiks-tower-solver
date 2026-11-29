import * as THREE from "three";
import * as TWEEN from "three/addons/libs/tween.module.js";
import { TrackballControls } from "three/addons/controls/TrackballControls.js";
import { ColorScheme, Facing, Axis, Direction, opposite_direction } from "./constants.js";
import { Cube } from "./cube.js";
import { CubeModel } from "./cube_model.js";
import { Solver } from "./solver.js";

export class MainScene extends THREE.Scene {
	constructor(dom_element) {
		super();
		this.background = new THREE.Color("#9ac2e6");

		this.camera = new THREE.PerspectiveCamera(75, dom_element.width / dom_element.height, 0.1, 1000);
		this.camera.position.set(2.7, 2.7, 2.7);
		this.camera.lookAt(0, 0, 0);
		this.initial_camera_quaternion = this.camera.quaternion.clone();
		this.add(this.camera);

		this.controls = new TrackballControls(this.camera, dom_element);
		this.controls.noPan = true;
		this.controls.noZoom = true;
		this.controls.enabled = false;

		this.add(new THREE.AmbientLight("#ffffff", 1.35));
		this.camera.add(new THREE.DirectionalLight("#ffffff", 1.65));

		document.getElementById("custom-cube-btn").addEventListener("click", event => {
			this.scene_manager.switch("editor");
		});

		document.getElementById("scramble-btn").addEventListener("click", async event => {
			document.getElementById("scramble-btn").disabled = true;
			document.getElementById("custom-cube-btn").disabled = true;
			document.getElementById("reset-btn").disabled = true;
			document.querySelectorAll(".scheme-switch").forEach(radio => radio.disabled = true);

			const start_quaternion = this.camera.quaternion.clone();
			const distance = this.camera.position.length();
			this.controls.enabled = false;

			await new Promise((resolve) => {
				new TWEEN.Tween({ t: 0 })
					.to({ t: 1 }, (start_quaternion.angleTo(this.initial_camera_quaternion) / (Math.PI / 2)) * 1000)
					.easing(TWEEN.Easing.Quadratic.InOut)
					.onUpdate(({ t }) => {
						const q = new THREE.Quaternion().slerpQuaternions(start_quaternion, this.initial_camera_quaternion, t);
						this.camera.position.set(0, 0, distance).applyQuaternion(q);
						this.camera.up.set(0, 1, 0).applyQuaternion(q);
						this.camera.lookAt(0, 0, 0);
					})
					.onComplete(() => {
						this.controls.reset();
						this.controls.enabled = true;
						resolve();
					})
					.start();
			});

			await this.cube_model.scramble();

			document.getElementById("custom-cube-btn").disabled = false;
			document.getElementById("solve-btn").disabled = false;
			document.getElementById("reset-btn").disabled = false;
		});

		document.getElementById("solve-btn").addEventListener("click", async event => {
			document.getElementById("solve-btn").disabled = true;
			document.getElementById("custom-cube-btn").disabled = true;
			document.getElementById("reset-btn").disabled = true;

			const data = Cube.normalize(this.cube_model.state);
			this.cube_model.state = data.state;

			await this.normalize(data.moves);

			if (this.manual_solve) {
				const moves = await Solver.solve(this.cube_model.state);
				const steps = [];

				for (let i = 0; i < moves.length; i++) {
					steps.push({ "next": moves[i], "prev": null });
				}

				steps.push({ "next": null, "prev": null });

				for (let i = 0; i < moves.length; i++) {
					steps[i + 1].prev = { ...moves[i], "direction": opposite_direction[moves[i].direction] };
				}

				this.manual_solve_data = { "step_index": 0, "steps": steps };

				document.getElementById("custom-cube-btn").disabled = false;
				document.getElementById("reset-btn").disabled = false;
				document.getElementById("manual-solve-tools").style.display = "block";
				document.getElementById("step-progress").textContent = `${this.manual_solve_data.step_index} / ${this.manual_solve_data.steps.length - 1}`;

				document.getElementById("prev-step-btn").disabled = steps[0].prev == null;
				document.getElementById("next-step-btn").disabled = steps[0].next == null;
				return;
			}

			for (const move of await Solver.solve(this.cube_model.state)) {
				await this.cube_model.rotate(move, 400);
			}

			document.getElementById("custom-cube-btn").disabled = false;
			document.getElementById("scramble-btn").disabled = false;
			document.getElementById("reset-btn").disabled = false;
			document.querySelectorAll(".scheme-switch").forEach(radio => radio.disabled = false);
		});

		document.querySelectorAll(".step-btn").forEach(btn => {
			btn.addEventListener("click", async event => {
				const direction = event.currentTarget.dataset.direction;

				document.getElementById("prev-step-btn").disabled = true;
				document.getElementById("next-step-btn").disabled = true;
				document.getElementById("custom-cube-btn").disabled = true;
				document.getElementById("reset-btn").disabled = true;

				await this.cube_model.rotate(this.manual_solve_data.steps[this.manual_solve_data.step_index][direction], 800);
				this.manual_solve_data.step_index += { "prev": -1, "next": 1 }[direction];

				document.getElementById("prev-step-btn").disabled = this.manual_solve_data.steps[this.manual_solve_data.step_index].prev == null;
				document.getElementById("next-step-btn").disabled = this.manual_solve_data.steps[this.manual_solve_data.step_index].next == null;
				document.getElementById("step-progress").textContent = `${this.manual_solve_data.step_index} / ${this.manual_solve_data.steps.length - 1}`;
				document.getElementById("custom-cube-btn").disabled = false;
				document.getElementById("reset-btn").disabled = false;
			});
		});

		document.getElementById("reset-btn").addEventListener("click", event => {
			this.scene_manager.switch("main");
		});

		document.querySelectorAll(".scheme-switch").forEach(radio => {
			radio.addEventListener("change", event => {
				this.scene_manager.switch("main");
			});
		});
	}

	normalize(moves) {
		const quaternion = new THREE.Quaternion();
		const axis_vectors = { [Axis.X]: new THREE.Vector3(1, 0, 0), [Axis.Y]: new THREE.Vector3(0, 1, 0), [Axis.Z]: new THREE.Vector3(0, 0, 1) };
		const direction_angles = { [Direction.NORMAL]: -Math.PI / 2, [Direction.DOUBLE]: -Math.PI, [Direction.PRIME]: Math.PI / 2 };

		for (const move of moves) {
			quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(axis_vectors[move.axis], direction_angles[move.direction]));
		}

		for (const cubie of this.cube_model.cubies) {
			cubie.position.applyQuaternion(quaternion);
			cubie.quaternion.premultiply(quaternion);
			this.cube_model.alignCubie(cubie);
		}

		const current_camera_quaternion = this.camera.quaternion.clone().premultiply(quaternion);
		const duration = (current_camera_quaternion.angleTo(this.initial_camera_quaternion) / (Math.PI / 2)) * 1000;
		this.controls.enabled = false;

		return new Promise((resolve) => {
			new TWEEN.Tween({ t: 0 })
				.to({ t: 1 }, duration)
				.easing(TWEEN.Easing.Quadratic.InOut)
				.onUpdate(({ t }) => {
					this.camera.quaternion.slerpQuaternions(current_camera_quaternion, this.initial_camera_quaternion, t);
					this.camera.position.set(0, 0, this.camera.position.length()).applyQuaternion(this.camera.quaternion);
					this.camera.up.set(0, 1, 0).applyQuaternion(this.camera.quaternion);
				})
				.onComplete(() => {
					this.controls.reset();
					this.controls.enabled = true;
					resolve();
				})
				.start();
		});
	}

	update() {
		TWEEN.update();
		if (this.controls.enabled) {
			this.controls.update();
		}
	}

	onEnter(data) {
		this.controls.reset();
		this.controls.enabled = true;
		document.getElementById("main-scene-tools").style.display = "block";
		document.getElementById("manual-solve-tools").style.display = "none";

		if (data != null) {
			document.getElementById("scramble-btn").style.display = "none";
			document.getElementById("solve-btn").disabled = false;
			document.querySelectorAll(".scheme-switch").forEach(radio => {
				radio.checked = radio.value == data.color_scheme;
				radio.disabled = true;
			});

			this.manual_solve = true;
			this.cube_model = new CubeModel(data.cube);
			this.add(this.cube_model);
			return;
		}

		this.manual_solve = false;

		document.getElementById("scramble-btn").style.display = "block";
		document.getElementById("scramble-btn").disabled = false;
		document.getElementById("solve-btn").disabled = true;
		document.querySelectorAll(".scheme-switch").forEach(radio => radio.disabled = false);

		const selected_scheme = document.querySelector(".scheme-switch:checked") ?? document.querySelector('.scheme-switch[value="JAPANESE"]');
		selected_scheme.checked = true;

		const color_scheme = ColorScheme[selected_scheme.value];
		const cubies = [];

		for (const x of [-0.5, 0.5]) {
			for (const y of [-1.5, -0.5, 0.5, 1.5]) {
				for (const z of [-0.5, 0.5]) {
					const cubie = { "pos": { x: x, y: y, z: z }, "stickers": [] };

					const facing_x = Math.sign(x) == 1 ? Facing.X_POS : Facing.X_NEG;
					cubie.stickers.push({ "facing": facing_x, "color": color_scheme[facing_x] });

					if (Math.abs(y) == 1.5) {
						const facing = Math.sign(y) == 1 ? Facing.Y_POS : Facing.Y_NEG;
						cubie.stickers.push({ "facing": facing, "color": color_scheme[facing] });
					}

					const facing_z = Math.sign(z) == 1 ? Facing.Z_POS : Facing.Z_NEG;
					cubie.stickers.push({ "facing": facing_z, "color": color_scheme[facing_z] });

					cubies.push(cubie);
				}
			}
		}

		this.cube_model = new CubeModel({ "cubies": cubies, "state": { "core_p": "01234567", "core_o": "00000000", "corners": "01234567" } });
		this.add(this.cube_model);
	}

	onExit() {
		this.controls.enabled = false;
		document.getElementById("main-scene-tools").style.display = "none";

		this.remove(this.cube_model);
		this.cube_model.dispose();
	}
}