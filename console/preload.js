const code = await(await fetch("https://cdn.jsdelivr.net/gh/Mrbraun99/Utils@main/FnLib/dist/main.esm.js")).text();

Bun.plugin({
	name: "cdn-fnlib",
	setup(build) {
		build.module("fnlib", () => ({
			contents: code,
			loader: "js",
		}));
	},
});