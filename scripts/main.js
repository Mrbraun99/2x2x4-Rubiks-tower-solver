import * as THREE from "three";
import { SceneManager } from "./scene_manager.js";
import { EditorScene } from "./editor_scene.js";
import { MainScene } from "./main_scene.js";
import { CANVAS_SIZE } from "./constants.js";

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(CANVAS_SIZE.x, CANVAS_SIZE.y);
document.getElementById("canvas-container").replaceChildren(renderer.domElement);

const scene_manager = new SceneManager({
	"main": new MainScene(renderer.domElement),
	"editor": new EditorScene(renderer.domElement),
}, "main");

function draw() {
	scene_manager.update();
	scene_manager.render(renderer);
}

renderer.setAnimationLoop(draw);