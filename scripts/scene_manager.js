export class SceneManager {
	constructor(scenes, active_scene_name) {
		this.scenes = scenes;

		for (const scene of Object.values(this.scenes)) {
			scene.scene_manager = this;
		}

		this.active_scene = this.scenes[active_scene_name];
		this.active_scene.onEnter();
	}

	switch(scene_name, data) {
		if (this.active_scene) {
			this.active_scene.onExit();
		}

		this.active_scene = this.scenes[scene_name];
		this.active_scene.onEnter(data);
	}

	update() {
		this.active_scene.update();
	}

	render(renderer) {
		renderer.render(this.active_scene, this.active_scene.camera);
	}
}