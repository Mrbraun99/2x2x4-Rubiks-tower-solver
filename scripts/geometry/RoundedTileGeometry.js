import * as THREE from "three";

export class RoundedTileGeometry extends THREE.ExtrudeGeometry {
	constructor({ width = 1, height = 1, depth = 1, radius = 0.05, segments = 10 } = {}) {
		const r = Math.min(radius, width / 2, height / 2);
		const x = width / 2 - r;
		const y = height / 2 - r;

		const shape = new THREE.Shape().absarc(x, -y, r, -Math.PI / 2, 0).absarc(x, y, r, 0, Math.PI / 2).absarc(-x, y, r, Math.PI / 2, Math.PI).absarc(-x, -y, r, Math.PI, Math.PI * 1.5).closePath();
		super(shape, { "depth": depth, "bevelEnabled": false, "curveSegments": segments });
	}
}
