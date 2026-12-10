// The Meridian: hall, stage, wings, backstage. Geometry, colliders, the lighting rig and the crowd.
import * as THREE from "three";
import { STAGE_Y, T } from "./story.js";
import { CROWD } from "./people.js";

export const WALLS = [];           // [x0, x1, z0, z1] the player cannot enter
const solid = (x0, x1, z0, z1) => WALLS.push([Math.min(x0, x1), Math.max(x0, x1), Math.min(z0, z1), Math.max(z0, z1)]);

export function zoneAt(x, z) {
	if (z > -8) return "hall";
	if (z > -16) return x > 10 ? "wingE" : x < -10 ? "wingW" : "stage";
	if (z > -22) return "corridor";
	return x < -5 ? "green" : x < 9 ? "shop" : "office";
}
export const inCrowd = (x, z) => Math.abs(x) < 16.5 && z > -5 && z < 13.2;

function noiseTex(base, vary, size = 256, rep = 8) {
	const c = document.createElement("canvas"); c.width = c.height = size;
	const x = c.getContext("2d"), img = x.createImageData(size, size);
	for (let i = 0; i < size * size; i++) { const n = (Math.random() - 0.5) * vary + (Math.random() < 0.02 ? -vary : 0); img.data[i * 4] = base[0] + n; img.data[i * 4 + 1] = base[1] + n; img.data[i * 4 + 2] = base[2] + n; img.data[i * 4 + 3] = 255; }
	x.putImageData(img, 0, 0);
	const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); t.colorSpace = THREE.SRGBColorSpace; return t;
}
export function textTex(lines, o = {}) {
	const w = o.w || 512, h = o.h || 256, c = document.createElement("canvas"); c.width = w; c.height = h;
	const x = c.getContext("2d"); x.fillStyle = o.bg || "#0b0b0d"; x.fillRect(0, 0, w, h);
	x.textAlign = o.align || "center"; x.textBaseline = "middle";
	const arr = [].concat(lines), size = o.size || 64;
	arr.forEach((l, i) => { const s = typeof l === "string" ? { t: l } : l; x.font = (s.weight || o.weight || 700) + " " + (s.size || size) + "px system-ui, sans-serif"; x.fillStyle = s.color || o.color || "#fff"; x.fillText(s.t, o.align === "left" ? 24 : w / 2, h / 2 + (i - (arr.length - 1) / 2) * (o.lh || size * 1.15)); });
	const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

export function buildWorld(scene, quality) {
	const M = {
		hallFloor: new THREE.MeshStandardMaterial({ color: 0x0d0d11, roughness: 0.32, metalness: 0.25 }),
		wall: new THREE.MeshStandardMaterial({ color: 0x15151b, roughness: 0.92 }),
		stage: new THREE.MeshStandardMaterial({ color: 0x0b0b0d, roughness: 0.45, metalness: 0.1 }),
		metal: new THREE.MeshStandardMaterial({ color: 0x24262b, roughness: 0.45, metalness: 0.85 }),
		black: new THREE.MeshStandardMaterial({ color: 0x08080a, roughness: 0.7 }),
		concrete: new THREE.MeshStandardMaterial({ map: noiseTex([92, 92, 96], 22), roughness: 0.9 }),
		paint: new THREE.MeshStandardMaterial({ map: noiseTex([150, 148, 140], 12, 256, 6), roughness: 0.95 }),
		wood: new THREE.MeshStandardMaterial({ map: noiseTex([98, 70, 46], 18, 128, 2), roughness: 0.7 }),
		sofa: new THREE.MeshStandardMaterial({ color: 0x5a2a2a, roughness: 0.85 }),
	};
	const box = (w, h, d, x, y, z, m, collide) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); scene.add(b); if (collide) solid(x - w / 2, x + w / 2, z - d / 2, z + d / 2); return b; };
	const glow = (color, k = 1) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k) });
	const sign = (lines, w, h, x, y, z, ry, o) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: textTex(lines, o), toneMapped: false })); m.position.set(x, y, z); m.rotation.y = ry || 0; scene.add(m); return m; };

	// ---------- shell ----------
	const floorHall = new THREE.Mesh(new THREE.PlaneGeometry(40, 46), M.hallFloor); floorHall.rotation.x = -Math.PI / 2; floorHall.position.set(0, 0, 7); scene.add(floorHall);
	const floorBack = new THREE.Mesh(new THREE.PlaneGeometry(40, 14), M.concrete); floorBack.rotation.x = -Math.PI / 2; floorBack.position.set(0, 0.002, -23); scene.add(floorBack);
	const HALL_H = 12, BACK_H = 3.3;
	box(40.8, HALL_H, 0.4, 0, HALL_H / 2, 30.2, M.wall, true);                 // back of hall
	box(0.4, HALL_H, 46, 20.2, HALL_H / 2, 7, M.wall); box(0.4, HALL_H, 46, -20.2, HALL_H / 2, 7, M.wall);
	solid(20, 21, -31, 31); solid(-21, -20, -31, 31);
	box(40.8, BACK_H, 0.4, 0, BACK_H / 2, -30.2, M.paint, true);               // back of building
	box(0.4, BACK_H, 14, 20.2, BACK_H / 2, -23, M.paint); box(0.4, BACK_H, 14, -20.2, BACK_H / 2, -23, M.paint);
	const ceil = new THREE.Mesh(new THREE.PlaneGeometry(40, 46), M.black); ceil.rotation.x = Math.PI / 2; ceil.position.set(0, HALL_H, 7); scene.add(ceil);
	const ceilB = new THREE.Mesh(new THREE.PlaneGeometry(40, 14), M.paint); ceilB.rotation.x = Math.PI / 2; ceilB.position.set(0, BACK_H, -23); scene.add(ceilB);
	box(40, HALL_H - BACK_H, 0.3, 0, BACK_H + (HALL_H - BACK_H) / 2, -16.1, M.black);   // drop wall above corridor

	// stage block and the wall behind it
	box(20, STAGE_Y, 8, 0, STAGE_Y / 2, -12, M.stage, true);
	box(20, HALL_H, 0.3, 0, HALL_H / 2, -16.1, M.black, true);
	box(20.2, 0.06, 0.1, 0, STAGE_Y + 0.02, -8.02, glow(0x3355ff, 0.5));
	// black curtains between hall and wings, with crew doors
	for (const s of [-1, 1]) { box(4, HALL_H, 0.25, s * 18, HALL_H / 2, -8, M.black, true); box(4, HALL_H, 0.25, s * 12, HALL_H / 2, -8, M.black, true); box(2, HALL_H - 2.3, 0.25, s * 15, 2.3 + (HALL_H - 2.3) / 2, -8, M.black); sign("CREW ONLY", 1.5, 0.32, s * 15, 2.5, -7.86, 0, { w: 512, h: 110, size: 60, color: "#ffd21a" }); }
	// corridor wall with three doors, and the room dividers
	const DOORS = [[-12.3, "GREEN ROOM"], [2, "TECH SHOP"], [15, "PRODUCTION"]];
	let x0 = -20;
	for (const [dx, label] of DOORS) { const x1 = dx - 0.75; box(x1 - x0, BACK_H, 0.25, (x0 + x1) / 2, BACK_H / 2, -22, M.paint, true); box(1.5, BACK_H - 2.2, 0.25, dx, 2.2 + (BACK_H - 2.2) / 2, -22, M.paint); sign(label, 1.3, 0.28, dx, 2.42, -21.86, 0, { w: 512, h: 110, size: 58, bg: "#1b1d22" }); x0 = dx + 0.75; }
	box(20 - x0, BACK_H, 0.25, (x0 + 20) / 2, BACK_H / 2, -22, M.paint, true);
	box(0.25, BACK_H, 8, -5, BACK_H / 2, -26, M.paint, true); box(0.25, BACK_H, 8, 9, BACK_H / 2, -26, M.paint, true);
	// corridor ceiling lights
	for (const x of [-14, 0, 14]) { box(1.6, 0.05, 0.18, x, BACK_H - 0.04, -19, glow(0xdfe8ff, 0.95)); const l = new THREE.PointLight(0xdfe8ff, 10, 16, 1.6); l.position.set(x, 2.8, -19); scene.add(l); }

	// ---------- hall dressing ----------
	box(20, 1.1, 0.12, 0, 0.55, -5.5, M.metal, true);                                    // barricade
	for (const s of [-1, 1]) for (let i = 0; i < 6; i++) box(1.3, 0.62, 0.9, s * 11.6, 6.2 + i * 0.66, -7.2 + i * 0.05, M.black);   // PA line arrays
	// trusses
	const truss = (x, y, z, len) => { for (const [dy, dz] of [[0.18, 0.18], [-0.18, 0.18], [0.18, -0.18], [-0.18, -0.18]]) box(len, 0.05, 0.05, x, y + dy, z + dz, M.metal); for (let i = -len / 2; i <= len / 2; i += 1) box(0.04, 0.36, 0.36, x + i, y, z, M.metal); };
	truss(0, 10.2, -6.4, 22); truss(0, 9.6, -14.6, 20);
	// front of house
	box(8.4, 0.25, 4.4, 0, 0.125, 16, M.black); box(8, 0.95, 0.9, 0, 0.72, 14.6, M.black, true); solid(-4.2, -4, 14, 18); solid(4, 4.2, 14, 18);
	box(8.4, 1.05, 0.06, 0, 0.78, 13.9, M.metal); box(0.06, 1.05, 4.2, -4.15, 0.78, 16, M.metal); box(0.06, 1.05, 4.2, 4.15, 0.78, 16, M.metal);
	const consoleTex = textTex(Array.from({ length: 1 }, () => ""), { w: 512, h: 128 });
	const fohGlow = box(3.4, 0.04, 0.7, 1.4, 1.22, 14.6, new THREE.MeshBasicMaterial({ color: 0x1b3a55 })); void consoleTex;
	for (let i = 0; i < 22; i++) box(0.05, 0.02, 0.22 + Math.random() * 0.25, -0.1 + i * 0.145, 1.25, 14.6, glow(i % 5 === 0 ? 0xff7a3d : 0x5dffb0, 1.2));
	box(2.6, 0.04, 0.7, -2.3, 1.22, 14.6, new THREE.MeshBasicMaterial({ color: 0x35164a }));
	const camScreen = sign(["WING CAM 2", { t: "IR", size: 34, color: "#7dffb0" }], 0.75, 0.45, -0.75, 1.62, 14.35, Math.PI, { w: 256, h: 160, size: 30, bg: "#03130a", color: "#7dffb0" });
	const fohL = new THREE.PointLight(0x7fb0ff, 3, 6, 2); fohL.position.set(0, 1.9, 15.6); scene.add(fohL);
	// bar
	box(10, 1.1, 0.8, 14, 0.55, 26.9, M.wood, true); box(10, 2.2, 0.4, 14, 1.1, 29.7, M.black);
	const barSign = sign("BAR", 2.6, 0.9, 14, 3.3, 29.45, Math.PI, { w: 512, h: 180, size: 150, bg: "#120308", color: "#ff3d9a" });
	for (let i = 0; i < 14; i++) box(0.09, 0.3, 0.09, 9.8 + i * 0.65, 2.35, 29.4, new THREE.MeshStandardMaterial({ color: [0x2a6f4a, 0x8a5a1a, 0x7a1f2b, 0x3a5a8a][i % 4], roughness: 0.15, emissive: [0x0a2a18, 0x2a1a05, 0x2a0508, 0x0a1a2a][i % 4] }));
	const barL = new THREE.PointLight(0xff3d9a, 10, 13, 1.8); barL.position.set(14, 3, 27.6); scene.add(barL);
	for (const [x, z, ry] of [[-19.9, 20, Math.PI / 2], [19.9, 8, -Math.PI / 2], [0, 29.9, Math.PI]]) sign("EXIT", 0.9, 0.36, x, 3, z, ry, { w: 256, h: 104, size: 70, bg: "#04200c", color: "#5dffb0" });

	// ---------- stage gear ----------
	const sy = STAGE_Y;
	box(3.2, 0.35, 2.6, 0, sy + 0.175, -14.2, M.black);                                   // drum riser
	const cyl = (r, h, x, y, z, m, rx) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 20), m); c.position.set(x, y, z); if (rx) c.rotation.x = rx; scene.add(c); return c; };
	const drumM = new THREE.MeshStandardMaterial({ color: 0x7a0f1a, roughness: 0.25, metalness: 0.3 }), chrome = new THREE.MeshStandardMaterial({ color: 0xd8c27a, roughness: 0.2, metalness: 0.9 });
	cyl(0.34, 0.45, 0, sy + 0.72, -13.45, drumM, Math.PI / 2); cyl(0.2, 0.16, -0.5, sy + 1.02, -13.7, drumM); cyl(0.17, 0.2, -0.22, sy + 1.2, -13.5, drumM); cyl(0.19, 0.22, 0.26, sy + 1.2, -13.5, drumM); cyl(0.26, 0.3, 0.72, sy + 0.9, -13.8, drumM);
	cyl(0.26, 0.012, -0.85, sy + 1.45, -13.9, chrome); cyl(0.3, 0.012, 0.95, sy + 1.55, -14.0, chrome); cyl(0.2, 0.02, -0.95, sy + 1.12, -14.3, chrome);
	const logo = new THREE.Mesh(new THREE.CircleGeometry(0.31, 24), new THREE.MeshBasicMaterial({ map: textTex(["NOVA", "HOUR"], { w: 256, h: 256, size: 62, bg: "#efe9dc", color: "#111" }) })); logo.position.set(0, sy + 0.72, -13.2); scene.add(logo);
	box(1.5, 0.09, 0.42, 7.2, sy + 0.98, -13.05, M.black); box(1.3, 0.08, 0.36, 7.2, sy + 1.14, -13.2, new THREE.MeshStandardMaterial({ color: 0xe8e4da, roughness: 0.4 }));   // keys
	box(0.06, 0.98, 0.3, 6.6, sy + 0.49, -13.1, M.metal); box(0.06, 0.98, 0.3, 7.8, sy + 0.49, -13.1, M.metal);
	for (const [x, z] of [[4.6, -13.6], [-5.6, -13.4], [-4.4, -13.4]]) { box(0.8, 1.2, 0.45, x, sy + 0.6, z, M.black); box(0.05, 0.03, 0.02, x + 0.3, sy + 1.12, z + 0.23, glow(0xff3020, 2)); }
	for (const x of [-3.4, -1.2, 1.2, 3.4, 5.6]) { const w = box(0.7, 0.32, 0.5, x, sy + 0.16, -8.9, M.black); w.rotation.x = -0.35; }
	// the stand mic
	cyl(0.014, 1.5, 0, sy + 0.75, -9.2, chrome); cyl(0.16, 0.025, 0, sy + 0.013, -9.2, M.metal);
	const standMic = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), new THREE.MeshStandardMaterial({ color: 0xbbbbc2, roughness: 0.3, metalness: 0.8 })); standMic.position.set(0, sy + 1.52, -9.2); scene.add(standMic);
	// video wall
	const wallU = { uT: { value: 0 }, uBeat: { value: 0 }, uOn: { value: 1 }, uMode: { value: 0 }, uA: { value: new THREE.Color(0x2244ff) }, uB: { value: new THREE.Color(0xff2288) } };
	const videoWall = new THREE.Mesh(new THREE.PlaneGeometry(19, 6.6), new THREE.ShaderMaterial({ uniforms: wallU, vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }", fragmentShader: `
		varying vec2 vUv; uniform float uT, uBeat, uOn, uMode; uniform vec3 uA, uB;
		float h(float n){ return fract(sin(n*91.7)*4375.5); }
		void main(){
			vec2 p = vUv; float pulse = exp(-3.0*fract(uBeat));
			float bars = step(abs(p.y-0.5)*2.0, 0.15 + 0.8*h(floor(p.x*38.0)+floor(uBeat*2.0)*7.0)*(0.35+0.65*pulse));
			float rings = 0.5+0.5*sin(length((p-0.5)*vec2(2.9,1.0))*26.0 - uT*5.0);
			float sweep = smoothstep(0.08,0.0,abs(fract(p.x*1.5 - uT*0.22)-0.5)-0.12);
			float v = mix(sweep*0.8+0.12, bars, step(0.5,uMode)); v = mix(v, rings*(0.45+0.55*pulse), step(1.5,uMode)); v = mix(v, 0.5+0.5*pulse, step(2.5,uMode));
			vec3 c = mix(uA, uB, p.x + 0.25*sin(uT*0.7)) * v;
			vec2 g = fract(p*vec2(190.0,66.0)); c *= smoothstep(0.0,0.25,g.x)*smoothstep(0.0,0.25,g.y);
			gl_FragColor = vec4(c*uOn*1.9, 1.0);
		}` }));
	videoWall.position.set(0, 5.0, -15.92); scene.add(videoWall);

	// ---------- lighting rig ----------
	const hemi = new THREE.HemisphereLight(0x2a3a66, 0x07070c, 0.55); scene.add(hemi);
	const beamMat = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uC: { value: new THREE.Color(1, 1, 1) }, uI: { value: 1 } },
		vertexShader: "varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ vUv = uv; vec4 mv = modelViewMatrix*vec4(position,1.0); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }",
		fragmentShader: "varying vec2 vUv; varying vec3 vN; varying vec3 vV; uniform vec3 uC; uniform float uI; void main(){ float edge = pow(abs(dot(normalize(vN), normalize(vV))), 1.6); float a = pow(vUv.y, 1.15)*edge*uI*0.62; gl_FragColor = vec4(uC, a); }" });
	const beamGeo = new THREE.ConeGeometry(1.5, 22, 24, 1, true); beamGeo.translate(0, -11, 0); beamGeo.rotateX(-Math.PI / 2);   // apex at origin, pointing +z, which is the way lookAt aims an object
	const heads = [];
	const mkHead = (x, y, z, real, i) => {
		const pivot = new THREE.Group(); pivot.position.set(x, y, z); scene.add(pivot);
		const beam = new THREE.Mesh(beamGeo, beamMat()); pivot.add(beam);
		box(0.3, 0.3, 0.3, x, y, z, M.black);
		let light = null;
		if (real) { light = new THREE.SpotLight(0xffffff, 0, 40, 0.27, 0.6, 1.2); light.position.set(x, y, z); scene.add(light); scene.add(light.target); }
		heads.push({ pivot, beam, light, x, y, z, i, tgt: new THREE.Vector3() });
	};
	for (let i = 0; i < 6; i++) mkHead(-8.5 + i * 3.4, 9.3, -14.4, true, i);
	if (quality !== "low") for (let i = 0; i < 6; i++) mkHead(-9.5 + i * 3.8, 9.9, -6.4, false, i + 6);
	const wash = [];
	for (const x of [-6, 0, 6]) { const l = new THREE.SpotLight(0xfff1dd, 0, 20, 0.55, 0.8, 1.2); l.position.set(x * 1.2, 10, -5.5); l.target.position.set(x, 1.5, -11.5); scene.add(l); scene.add(l.target); wash.push(l); }
	const follow = new THREE.SpotLight(0xffffff, 0, 40, 0.07, 0.4, 0.8); follow.position.set(0, 9.5, 15); scene.add(follow); scene.add(follow.target);
	const strobe = new THREE.PointLight(0xffffff, 0, 60, 1.1); strobe.position.set(0, 7.5, -7); scene.add(strobe);
	const zap = new THREE.PointLight(0x9fd0ff, 0, 40, 1.4); zap.position.set(0, sy + 1.5, -9.2); scene.add(zap);
	const houseL = new THREE.PointLight(0x4a5a8a, 6, 60, 1.2); houseL.position.set(0, 10.5, 14); scene.add(houseL);

	// ---------- wings ----------
	const workE = new THREE.PointLight(0x4a6aff, 5, 13, 1.7); workE.position.set(15.5, 2.9, -12); scene.add(workE);
	const workW = new THREE.PointLight(0x4a6aff, 5, 13, 1.7); workW.position.set(-15.5, 2.9, -12); scene.add(workW);
	box(2.6, 0.95, 0.9, 16.3, 0.475, -9.9, M.black, true); box(2.2, 0.04, 0.6, 16.3, 0.98, -9.9, new THREE.MeshBasicMaterial({ color: 0x163a2c }));   // monitor desk
	for (let i = 0; i < 12; i++) box(0.05, 0.02, 0.16 + Math.random() * 0.2, 15.4 + i * 0.16, 1.0, -9.9, glow(0x5dffb0, 1.1));
	const radioLog = box(0.32, 0.02, 0.42, 17.25, 0.97, -9.95, new THREE.MeshStandardMaterial({ color: 0xe9e4d4, roughness: 0.9 }));
	box(1.4, 1.2, 0.4, 12.3, 0.6, -9.3, M.metal, true); for (let i = 0; i < 4; i++) { const gtr = box(0.3, 0.9, 0.06, 11.8 + i * 0.34, 1.05, -9.45, new THREE.MeshStandardMaterial({ color: [0x8a1220, 0xd9d2c0, 0x1a3a6a, 0x101010][i], roughness: 0.25 })); gtr.rotation.x = -0.18; }   // guitar rack
	// distro
	box(0.5, 1.5, 1.6, 19.7, 0.9, -14.1, new THREE.MeshStandardMaterial({ color: 0x2a2c30, roughness: 0.5, metalness: 0.6 }), true);
	sign(["POWER DISTRO", { t: "BLUE = ISOLATED   ORANGE = DIMMER", size: 20, color: "#cfd3da" }], 1.3, 0.3, 19.43, 1.48, -14.1, -Math.PI / 2, { w: 512, h: 120, size: 44, bg: "#2a2c30" });
	for (let i = 0; i < 4; i++) { box(0.03, 0.13, 0.13, 19.44, 1.12, -14.65 + i * 0.22, glow(0x2a7bff, 1.5)); box(0.03, 0.13, 0.13, 19.44, 0.8, -14.65 + i * 0.22, glow(0xff8a1a, 1.5)); }
	const safePlug = box(0.1, 0.09, 0.09, 19.38, 1.12, -14.43, M.black);
	const redPlug = new THREE.Group(); redPlug.position.set(19.38, 0.8, -14.21); scene.add(redPlug);
	redPlug.add(new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.09, 0.09), M.black)); const tape = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.06, 0.06), new THREE.MeshBasicMaterial({ color: 0xff1a1a })); tape.position.x = -0.12; redPlug.add(tape);
	const redCable = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(19.2, 0.8, -14.21), new THREE.Vector3(18.9, 0.25, -14.0), new THREE.Vector3(17.2, 0.03, -12.6), new THREE.Vector3(12, 0.03, -10.2), new THREE.Vector3(10.2, 0.5, -9.6)]), 30, 0.018, 6), new THREE.MeshStandardMaterial({ color: 0x151515, roughness: 0.6 })); scene.add(redCable);
	// west wing: water table, setlist
	box(1.3, 0.8, 0.6, -13.6, 0.4, -13.7, M.wood, true); for (let i = 0; i < 5; i++) cyl(0.035, 0.2, -14 + i * 0.2, 0.9, -13.7, new THREE.MeshStandardMaterial({ color: 0x9fd0ff, roughness: 0.1, transparent: true, opacity: 0.6 }));
	sign([{ t: "NOVA HOUR · SET", size: 34 }, { t: "1  Glass Year", size: 26, weight: 500 }, { t: "2  Low Sun", size: 26, weight: 500 }, { t: "ENCORE  Afterlight", size: 30, color: "#b00" }, { t: "CASS → STAND MIC, last chorus", size: 22, color: "#b00" }], 0.6, 0.8, -10.2, 1.6, -9.6, Math.PI / 2, { w: 384, h: 512, size: 30, bg: "#efe9dc", color: "#111", lh: 62 });
	for (const s of [-1, 1]) for (let i = 0; i < 3; i++) box(1.1, 0.8, 0.7, s * (18.5 + (i % 2) * 1.0), 0.4 + (i === 2 ? 0.8 : 0), -15.35, M.black, i < 2);   // road cases

	// ---------- rooms ----------
	const greenL = new THREE.PointLight(0xffc890, 14, 13, 1.6); greenL.position.set(-12.5, 2.7, -26); scene.add(greenL);
	box(3.2, 0.45, 1, -12, 0.3, -29.3, M.sofa, true); box(3.2, 0.6, 0.25, -12, 0.75, -29.75, M.sofa); box(1.2, 0.4, 0.7, -12, 0.2, -27.6, M.wood, true);
	box(0.5, 0.8, 2.4, -19.6, 0.4, -26.5, M.wood, true); box(0.05, 1.3, 2.2, -19.9, 1.7, -26.5, new THREE.MeshStandardMaterial({ color: 0x8aa0b0, roughness: 0.05, metalness: 1 }));
	for (let i = 0; i < 7; i++) box(0.06, 0.06, 0.06, -19.85, 2.42, -27.5 + i * 0.33, glow(0xffe2b0, 2.5));
	const letter = box(0.22, 0.01, 0.3, -19.55, 0.81, -26.2, new THREE.MeshStandardMaterial({ color: 0xf4f1e6, roughness: 0.9 })); letter.rotation.y = 0.3;
	const shopL = new THREE.PointLight(0xd8e6ff, 14, 13, 1.6); shopL.position.set(2, 2.8, -26); scene.add(shopL);
	box(4, 0.9, 0.8, -2.2, 0.45, -29.4, M.wood, true); for (let i = 0; i < 3; i++) box(13, 0.05, 0.5, 2, 1.2 + i * 0.55, -29.7, M.metal);
	for (let i = 0; i < 16; i++) box(0.5, 0.4, 0.4, -3.6 + i * 0.75, 1.42 + (i % 3) * 0.55, -29.7, new THREE.MeshStandardMaterial({ color: [0x222228, 0x30343c, 0x1a2a3a][i % 3], roughness: 0.7 }));
	box(0.08, 1.4, 2.2, 8.82, 1.5, -27, new THREE.MeshStandardMaterial({ color: 0x6a6252, roughness: 0.9 })); solid(8.5, 9, -28.2, -25.8);
	const hooks = [];
	for (let i = 0; i < 5; i++) { const c = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.02, 6, 18), new THREE.MeshStandardMaterial({ color: 0x121212, roughness: 0.6 })); c.position.set(8.72, 1.65, -27.9 + i * 0.45); c.rotation.y = Math.PI / 2; scene.add(c); hooks.push(c); }
	const faultyTape = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.026, 6, 6, 0.9), new THREE.MeshBasicMaterial({ color: 0xff1a1a })); hooks[4].add(faultyTape);
	sign(["FAULTY", { t: "NO GROUND · DO NOT USE", size: 22 }], 0.5, 0.2, 8.76, 2.0, -26.1, -Math.PI / 2, { w: 320, h: 128, size: 54, bg: "#ffd21a", color: "#111" });
	const officeL = new THREE.PointLight(0xffd9a8, 12, 12, 1.6); officeL.position.set(14.5, 2.6, -26); scene.add(officeL);
	box(2.2, 0.78, 1, 16, 0.39, -27.8, M.wood, true); const folder = box(0.3, 0.03, 0.4, 15.6, 0.8, -27.6, new THREE.MeshStandardMaterial({ color: 0x1f3a6a, roughness: 0.6 })); folder.rotation.y = -0.2;
	box(0.5, 1.6, 1.2, 19.6, 0.8, -25, M.metal, true);
	sign([{ t: "NOVA HOUR", size: 70 }, { t: "LAST NIGHT OF THE TOUR", size: 26, color: "#ff3d9a" }], 2, 1.2, 0, 1.9, -16.3, Math.PI, { w: 512, h: 300, size: 60, bg: "#08080c" });

	// corridor dressing: tour posters, a stripe on the floor, cases, a notice board
	for (const [x, c1, c2] of [[-17, "#ff3d9a", "NOVA HOUR"], [-8, "#3df5ff", "AFTERLIGHT"], [7, "#ffd76a", "LAST NIGHT"], [11.5, "#8a7dff", "NOVA HOUR"]]) sign([{ t: c2, size: 40 }, { t: "THE MERIDIAN", size: 18, color: "#ddd" }, { t: "WORLD TOUR · FINAL DATE", size: 15, color: "#bbb" }], 0.7, 1.0, x, 1.65, -21.86, 0, { w: 280, h: 400, bg: "#0d0d12", color: c1, lh: 44 });
	box(40, 0.004, 0.12, 0, 0.006, -17.2, glow(0xffd21a, 0.55)); box(40, 0.004, 0.12, 0, 0.006, -20.8, glow(0xffd21a, 0.55));
	for (const [x, z] of [[-3.5, -16.9], [-2.2, -16.9], [6.5, -16.9], [-18.8, -20.8]]) { box(1.1, 0.75, 0.6, x, 0.375, z, M.black, true); box(1.14, 0.04, 0.64, x, 0.76, z, M.metal); }
	sign([{ t: "RUN OF SHOW", size: 30 }, { t: "DOORS 19:00 · NOVA HOUR 21:15", size: 17, weight: 500 }, { t: "BLACKOUT AT THE BRIDGE: 32 SEC", size: 17, weight: 500, color: "#b00" }, { t: "ALL CREW ON CH 1 · KEYS RISER CH 3", size: 17, weight: 500 }], 1.1, 0.7, -9.5, 1.6, -16.28, Math.PI, { w: 520, h: 330, bg: "#efe9dc", color: "#111", lh: 56 });
	box(2.2, 0.06, 0.06, 2, 3.05, -18, M.metal); box(40, 0.09, 0.09, 0, 3.12, -21.6, M.metal); box(40, 0.07, 0.07, 0, 3.0, -21.5, M.metal);

	// ---------- interact markers ----------
	const markers = {};
	const marker = (id, x, y, z) => { const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.12), new THREE.MeshBasicMaterial({ color: 0xffd76a, transparent: true, opacity: 0.95 })); m.position.set(x, y, z); m.userData.y = y; m.userData.fresh = true; const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 2.6, 8, 1, true), new THREE.MeshBasicMaterial({ color: 0xffd76a, transparent: true, opacity: 0.28, blending: THREE.AdditiveBlending, depthWrite: false })); beam.position.y = 0.2; m.add(beam); m.userData.beam = beam; scene.add(m); markers[id] = m; };
	marker("distro", 19.25, 1.75, -14.1); marker("radio", 17.25, 1.25, -9.95); marker("rack", 8.55, 2.3, -27); marker("letter", -19.5, 1.1, -26.2); marker("folder", 15.6, 1.1, -27.6);
	marker("console", 1.4, 1.5, 14.6); marker("wingcam", -0.75, 1.95, 14.4); marker("setlist", -10.3, 2.15, -9.6);

	// ---------- crowd ----------
	const N = quality === "low" ? 500 : 1500, crowdU = { uT: { value: 0 }, uE: { value: 1 }, uCam: { value: new THREE.Vector4(0, 0, 0, 0.2) } };
	const inject = (m) => { m.onBeforeCompile = (sh) => { sh.uniforms.uT = crowdU.uT; sh.uniforms.uE = crowdU.uE; sh.uniforms.uCam = crowdU.uCam; sh.vertexShader = "attribute float aPh; uniform float uT; uniform float uE; uniform vec4 uCam;\n" + sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n transformed.y += abs(sin(uT*3.14159 + aPh))*0.13*uE;\n vec2 dC = instanceMatrix[3].xz - uCam.xy; vec2 dP = instanceMatrix[3].xz - uCam.zw; if (dot(dC,dC) < 1.0 || dot(dP,dP) < 0.3) transformed *= 0.0;"); }; return m; };
	const ph = new Float32Array(N), pos = [];
	for (let i = 0; i < N; i++) {
		let x, z, tries = 0;
		do { const front = Math.random() < 0.74; x = (Math.random() * 2 - 1) * (front ? 16 : 18.5); z = front ? -4.7 + Math.pow(Math.random(), 1.35) * 17.5 : 13 + Math.random() * 12.5; tries++; }
		while (tries < 20 && ((Math.abs(x) < 5 && z > 13 && z < 19) || (x > 8 && z > 25)));
		pos.push([x, z, 0.9 + Math.random() * 0.2]); ph[i] = Math.random() * 0.9;
	}
	const mkInst = (geo, m, count) => { const im = new THREE.InstancedMesh(geo.clone(), m, count); im.frustumCulled = false; scene.add(im); return im; };
	const crowdBody = mkInst(CROWD.body, inject(new THREE.MeshStandardMaterial({ roughness: 0.88 })), N), crowdHead = mkInst(CROWD.head, inject(new THREE.MeshStandardMaterial({ roughness: 0.9, color: 0xa8a8a8 })), N), crowdHair = mkInst(CROWD.hair, inject(new THREE.MeshStandardMaterial({ roughness: 0.8 })), N);
	const armIdx = []; for (let i = 0; i < N; i++) if (Math.random() < 0.32) armIdx.push(i);
	const crowdArm = mkInst(CROWD.arm, inject(new THREE.MeshStandardMaterial({ roughness: 0.9, color: 0xa8a8a8 })), armIdx.length);
	const crowdFace = mkInst(CROWD.face, inject(new THREE.MeshStandardMaterial({ roughness: 0.5, vertexColors: true, emissive: 0x100f0e })), N);
	for (const im of [crowdBody, crowdHead, crowdHair, crowdFace]) im.geometry.setAttribute("aPh", new THREE.InstancedBufferAttribute(ph, 1));
	crowdArm.geometry.setAttribute("aPh", new THREE.InstancedBufferAttribute(new Float32Array(armIdx.map((i) => ph[i])), 1));
	const d = new THREE.Object3D(), col = new THREE.Color();
	const shirts = [0x15151a, 0x1f2430, 0x2a1a22, 0x30303a, 0x5a1a1a, 0x1a2a2a, 0x6a6a74, 0x20203a, 0xd8d4c8, 0x7a5a1a, 0x1a3a5a, 0x3a1a4a], skins = [0xe9c3a6, 0xd9a886, 0xc08a66, 0x9a6a4a, 0x6b4630, 0xf0cfb6], hairs = [0x101010, 0x2a1c12, 0x4a3020, 0x8a5a2a, 0xd9c27a, 0x7a2a1a, 0x9a9a9c, 0x1a1a2a];
	const skinOf = (i) => skins[(i * 7 + (i >> 3)) % skins.length];
	pos.forEach(([x, z, s], i) => {
		const ry = Math.random() * 0.7 - 0.35;
		d.position.set(x, 0, z); d.rotation.set(0, ry, 0); d.scale.set(s * (0.9 + Math.random() * 0.25), s, s); d.updateMatrix(); crowdBody.setMatrixAt(i, d.matrix); crowdBody.setColorAt(i, col.setHex(shirts[(i * 5 + (i >> 2)) % shirts.length]));
		d.position.set(x, 1.665 * s, z); d.scale.setScalar(s); d.updateMatrix(); crowdHead.setMatrixAt(i, d.matrix); crowdHead.setColorAt(i, col.setHex(skinOf(i))); crowdFace.setMatrixAt(i, d.matrix);
		d.position.set(x, 1.675 * s, z); d.updateMatrix(); crowdHair.setMatrixAt(i, d.matrix); crowdHair.setColorAt(i, col.setHex(hairs[(i * 3 + (i >> 4)) % hairs.length]));
	});
	armIdx.forEach((i, k) => { const [x, z, s] = pos[i]; d.position.set(x + (k % 2 ? 0.21 : -0.21), 1.74 * s, z - 0.08); d.rotation.set(-0.3, 0, (k % 2 ? -0.25 : 0.25)); d.scale.setScalar(s); d.updateMatrix(); crowdArm.setMatrixAt(k, d.matrix); crowdArm.setColorAt(k, col.setHex(skinOf(i))); });
	const phonePts = []; pos.forEach(([x, z, s], i) => { if (i % 7 === 0) phonePts.push(x + 0.15, 2.08 * s, z - 0.1); });
	const phoneGeo = new THREE.BufferGeometry(); phoneGeo.setAttribute("position", new THREE.Float32BufferAttribute(phonePts, 3));
	const phones = new THREE.Points(phoneGeo, new THREE.PointsMaterial({ color: 0xfff4dd, size: 0.16, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); scene.add(phones);
	// confetti for the finale
	const CN = 900, cPos = new Float32Array(CN * 3), cVel = [];
	for (let i = 0; i < CN; i++) { cPos[i * 3] = (Math.random() * 2 - 1) * 16; cPos[i * 3 + 1] = -5; cPos[i * 3 + 2] = -6 + Math.random() * 18; cVel.push(0.6 + Math.random() * 1.2); }
	const cGeo = new THREE.BufferGeometry(); cGeo.setAttribute("position", new THREE.BufferAttribute(cPos, 3));
	const confetti = new THREE.Points(cGeo, new THREE.PointsMaterial({ color: 0xffd76a, size: 0.14, transparent: true, opacity: 0.95 })); confetti.visible = false; scene.add(confetti);

	// ---------- per-frame ----------
	const PAL = { verse: [0x2a4dff, 0xa020ff], chorus: [0x40e0ff, 0xff3d9a], build: [0xffffff, 0x8aa0ff], final: [0xffd76a, 0xffffff], intro: [0x3050ff, 0x2a8aff] };
	const cA = new THREE.Color(), cB = new THREE.Color(), tmp = new THREE.Vector3(), WHITE = new THREE.Color(0xffffff);
	function update(c) {
		const t = c.t, beat = t * 2, pulse = Math.exp(-3.2 * (beat % 1)), bar = Math.floor(t / 2);
		const kind = t < T.verse1 ? "intro" : t < T.chorus1 ? "verse" : t < T.verse2 ? "chorus" : t < T.chorus2 ? "verse" : t < T.bridge ? "chorus" : t < T.build ? "bridge" : t < T.final ? "build" : "final";
		const dark = kind === "bridge" || c.dead;
		const buildK = kind === "build" ? (t - T.build) / (T.final - T.build) : 1;
		const pal = PAL[kind] || PAL.verse; cA.setHex(pal[0]); cB.setHex(pal[1]);
		const big = kind === "chorus" || kind === "final";
		let level = dark ? 0 : kind === "intro" ? Math.min(1, t / 8) * 0.6 : kind === "build" ? buildK * buildK : big ? 1 : 0.7;
		if (c.dead) level = 0;
		heads.forEach((h, k) => {
			const s = k % 6, side = (s - 2.5) / 2.5;
			if (big) tmp.set(side * 15 + Math.sin(t * 1.4 + s) * 6, 1 + 2.5 * Math.abs(Math.sin(t * 0.9 + s * 0.7)), 2 + 10 * (0.5 + 0.5 * Math.sin(t * 0.7 + s * 1.3)) + (h.i > 5 ? 6 : 0));
			else if (kind === "build") tmp.set(side * 4, 14 - buildK * 8, -9 + buildK * 14);
			else tmp.set(side * 9 + Math.sin(t * 0.5 + s) * 3, 1.5, -10.5 + (h.i > 5 ? 9 : 0) + Math.cos(t * 0.4 + s) * 2);
			h.tgt.lerp(tmp, 0.08); h.pivot.lookAt(h.tgt);
			const colr = (s + bar) % 2 ? cA : cB, I = level * (0.55 + 0.45 * pulse);
			h.beam.material.uniforms.uC.value.copy(colr); h.beam.material.uniforms.uI.value = I * (big ? 1 : 0.6);
			if (h.light) { h.light.color.copy(colr); h.light.intensity = I * 1500; h.light.target.position.copy(h.tgt); }
		});
		wash.forEach((l, i) => { l.intensity = level * (big ? 250 : 170) * (0.8 + 0.2 * pulse); l.color.copy(i === 1 ? cB : cA).lerp(WHITE, 0.55); });
		follow.intensity = dark ? 0 : level * 620; follow.target.position.set(c.cass.x, c.cass.y + 1.2, c.cass.z);
		strobe.color.copy(big ? cB : cA).lerp(WHITE, 0.5); strobe.intensity = c.dead ? 0 : level * (big ? 150 : 50) * (0.35 + 0.65 * pulse) + (big && Math.floor(beat * 4) % 8 === 0 && pulse > 0.6 ? 340 : 0);
		zap.intensity = c.zap * 2200;
		wallU.uT.value = t; wallU.uBeat.value = beat; wallU.uOn.value = dark ? 0 : level; wallU.uMode.value = kind === "verse" || kind === "intro" ? 0 : kind === "chorus" ? 1 : kind === "build" ? 3 : 2; wallU.uA.value.copy(cA); wallU.uB.value.copy(cB);
		hemi.intensity = c.dead ? 0.7 : 0.55 + level * 0.2; houseL.intensity = c.dead ? 22 : kind === "intro" ? 26 * (1 - t / 16) + 9 : 9;
		workE.intensity = workW.intensity = dark ? 3.2 : 5;
		if (c.cam) crowdU.uCam.value.set(c.cam.x, c.cam.z, c.px, c.pz);
		crowdU.uT.value = beat; crowdU.uE.value = c.dead ? 0 : kind === "bridge" ? 0.12 : big ? 1.25 : kind === "build" ? 0.3 + buildK : 0.65;
		phones.material.opacity += ((kind === "bridge" && !c.dead ? 0.95 : 0) - phones.material.opacity) * 0.03;
		safePlug.visible = !c.swapped; redPlug.visible = redCable.visible = c.swapped; faultyTape.visible = hooks[4].visible = !c.cableTaken;
		camScreen.material.color.setScalar(kind === "bridge" ? 1.6 : 0.8);
		for (const id in markers) { const m = markers[id], f = m.userData.fresh; m.rotation.y = t * 2; m.position.y = m.userData.y + Math.sin(t * 3 + m.position.x) * 0.05; m.visible = c.near(m.position.x, m.position.z) < 40; m.material.opacity = f ? 0.95 : 0.3; m.scale.setScalar(f ? 1 + Math.sin(t * 5) * 0.15 : 0.6); m.userData.beam.visible = f; }
		confetti.visible = c.finale;
		if (c.finale) { const a = cGeo.attributes.position; for (let i = 0; i < CN; i++) { let y = a.getY(i); if (y < 0) y = 9 + Math.random() * 3; a.setY(i, y - cVel[i] * c.dt * 1.6); a.setX(i, a.getX(i) + Math.sin(t * 2 + i) * 0.01); } a.needsUpdate = true; }
		void fohGlow; void barSign; void letter; void folder; void radioLog; void standMic;
	}
	return { update, markers };
}
