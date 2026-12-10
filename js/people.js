// Stylised people: shaped bodies, faces that blink and talk, hair, outfits and crew gear, all built in code.
import * as THREE from "three";

const lathe = (pts, seg = 20) => new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(p[0], p[1])), seg);
const G = {
	torsoM: lathe([[0.0, -0.02], [0.135, -0.02], [0.15, 0.06], [0.148, 0.2], [0.168, 0.34], [0.188, 0.45], [0.176, 0.52], [0.1, 0.575], [0.056, 0.6], [0.0, 0.6]]),
	torsoF: lathe([[0.0, -0.02], [0.14, -0.02], [0.152, 0.05], [0.126, 0.19], [0.15, 0.33], [0.166, 0.44], [0.156, 0.51], [0.09, 0.57], [0.05, 0.6], [0.0, 0.6]]),
	pelvis: new THREE.SphereGeometry(0.168, 18, 14),
	skull: new THREE.SphereGeometry(0.115, 22, 18), jaw: new THREE.SphereGeometry(0.088, 18, 14), ball: new THREE.SphereGeometry(1, 14, 12),
	cap: new THREE.SphereGeometry(0.121, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.56), capLow: new THREE.SphereGeometry(0.128, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.78), capBuzz: new THREE.SphereGeometry(0.1175, 22, 12, 0, Math.PI * 2, 0, Math.PI * 0.47),
	beard: new THREE.SphereGeometry(0.092, 18, 12, 0, Math.PI * 2, Math.PI * 0.52, Math.PI * 0.48),
	neck: new THREE.CylinderGeometry(0.048, 0.056, 0.12, 12),
	upper: new THREE.CylinderGeometry(0.056, 0.046, 0.27, 12), fore: new THREE.CylinderGeometry(0.044, 0.034, 0.26, 12), sleeve: new THREE.CylinderGeometry(0.062, 0.058, 0.13, 12),
	thigh: new THREE.CylinderGeometry(0.088, 0.066, 0.43, 14), shin: new THREE.CylinderGeometry(0.064, 0.046, 0.42, 14),
	shoe: new THREE.BoxGeometry(0.1, 0.07, 0.2), sole: new THREE.BoxGeometry(0.108, 0.03, 0.275), boot: new THREE.CylinderGeometry(0.056, 0.052, 0.16, 12),
	box: new THREE.BoxGeometry(1, 1, 1), ring: new THREE.TorusGeometry(0.024, 0.0035, 6, 18), band: new THREE.TorusGeometry(0.126, 0.011, 6, 20, Math.PI), belt: new THREE.TorusGeometry(0.15, 0.014, 6, 24),
	blob: new THREE.CircleGeometry(0.38, 20),
	lid: new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.37), lash: new THREE.TorusGeometry(1, 0.085, 5, 14, Math.PI), rim: new THREE.TorusGeometry(0.031, 0.0036, 6, 22),
};
// Merge simple parts into one geometry: [geometry, [x,y,z], scale | [sx,sy,sz], [rx,ry,rz]?, colour?]
function merge(parts) {
	const pos = [], nor = [], uv = [], col = [], m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), n3 = new THREE.Matrix3(), v = new THREE.Vector3(), c = new THREE.Color();
	for (const [geo, p, sc, r, color] of parts) {
		const g = geo.index ? geo.toNonIndexed() : geo, S = Array.isArray(sc) ? sc : [sc, sc, sc];
		e.set(...(r || [0, 0, 0])); q.setFromEuler(e); m.compose(new THREE.Vector3(...p), q, new THREE.Vector3(...S)); n3.getNormalMatrix(m); c.set(color === undefined ? 0xffffff : color);
		const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv;
		for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m); pos.push(v.x, v.y, v.z); v.fromBufferAttribute(N, i).applyMatrix3(n3).normalize(); nor.push(v.x, v.y, v.z); uv.push(U ? U.getX(i) : 0, U ? U.getY(i) : 0); col.push(c.r, c.g, c.b); }
	}
	const out = new THREE.BufferGeometry();
	out.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); out.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); out.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); out.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
	return out;
}
const rnd = (i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// Fine strands painted once and used as both colour variation and relief on every head of hair.
let strandTex = null;
function strands() {
	if (strandTex) return strandTex;
	const c = document.createElement("canvas"); c.width = 256; c.height = 256; const x = c.getContext("2d");
	x.fillStyle = "#c4c4c4"; x.fillRect(0, 0, 256, 256);
	for (let i = 0; i < 520; i++) { const g = 120 + Math.floor(rnd(i) * 135), px = rnd(i + 900) * 256, w = 0.6 + rnd(i + 40) * 2.2, bend = (rnd(i + 7) - 0.5) * 10; x.strokeStyle = "rgba(" + g + "," + g + "," + g + ",.55)"; x.lineWidth = w; x.beginPath(); x.moveTo(px, 0); x.bezierCurveTo(px + bend, 85, px - bend, 170, px + bend * 0.5, 256); x.stroke(); }
	strandTex = new THREE.CanvasTexture(c); strandTex.wrapS = strandTex.wrapT = THREE.RepeatWrapping; strandTex.colorSpace = THREE.SRGBColorSpace; strandTex.anisotropy = 4;
	return strandTex;
}
const hairMats = new Map();
function hairMat(color) {
	if (!hairMats.has(color)) hairMats.set(color, new THREE.MeshStandardMaterial({ color, map: strands(), bumpMap: strands(), bumpScale: 1.4, roughness: 0.46, metalness: 0.04, emissive: color, emissiveIntensity: 0.1, side: THREE.DoubleSide }));
	return hairMats.get(color);
}

// A head of hair as one surface: a dome over the skull that either hugs the head or hangs straight down, cut along a hairline.
// hl(a): lowest point of the hair at angle a from the front (0 = forehead, PI = nape). o: { r, yMin, drape, flare, clump, k, rag }
function shell(hl, o = {}) {
	const R = o.r || 0.1255, U = 48, V = 28, yMin = o.yMin === undefined ? -0.08 : o.yMin, pos = [], uv = [], idx = [];
	const radAt = (y) => (y >= 0 || !o.drape ? Math.sqrt(Math.max(0, R * R - y * y)) : R * (1 + (o.flare || 0) * (y / yMin)));
	for (let j = 0; j <= V; j++) {
		const f = j / V;
		for (let i = 0; i <= U; i++) {
			const az = (i / U) * Math.PI * 2 - Math.PI, lim = hl(Math.abs(az)) + Math.sin(az * 23) * (o.rag || 0.004) * (i % 2 ? 1 : -0.6);
			let y = f <= 0.5 ? R * Math.cos(f * Math.PI) : yMin * (f - 0.5) * 2; if (y < lim) y = lim;
			const edge = Math.max(0, Math.min(1, (y - lim) / 0.035)), hug = 0.93 + 0.07 * edge;
			const lump = 1 + (o.clump === undefined ? 0.022 : o.clump) * Math.sin(az * (o.k || 11) + y * 34) * Math.min(1, f * 4);
			const rad = radAt(y) * hug * lump;
			pos.push(Math.sin(az) * rad * 0.93, y * 1.09 + 0.012 + (o.lift || 0) * Math.max(0, y / R), Math.cos(az) * rad); uv.push((i / U) * 3, f * 1.4);
		}
	}
	for (let j = 0; j < V; j++) for (let i = 0; i < U; i++) { const a = j * (U + 1) + i, b = a + U + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
	const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
	const N = g.attributes.normal; for (let j = 0; j <= V; j++) { const a = j * (U + 1), b = a + U, x = N.getX(a) + N.getX(b), y = N.getY(a) + N.getY(b), z = N.getZ(a) + N.getZ(b), l = Math.hypot(x, y, z) || 1; N.setXYZ(a, x / l, y / l, z / l); N.setXYZ(b, x / l, y / l, z / l); }
	return g;
}
const line3 = (front, side, back) => (a) => (a < 1.25 ? front + (side - front) * ss(0.6, 1.2, a) : side + (back - side) * ss(1.75, 2.5, a));
const lockGeo = lathe([[0, 0], [0.55, -0.06], [1, -0.3], [0.85, -0.66], [0.35, -0.93], [0, -1]], 12);     // a tapering lock, unit size
const sphLo = new THREE.SphereGeometry(1, 9, 7);
function hairGeo(st, fem, hat) {
	const key = st + (fem ? "f" : "m") + (hat ? "h" : ""); if (hairGeo.cache.has(key)) return hairGeo.cache.get(key);
	const parts = [], I = [0, 0, 0];
	const base = (g) => parts.push([g, I, 1]);
	const lock = (x, y, z, w, len, th, rx, rz, ry = 0) => parts.push([lockGeo, [x, y, z], [w, len, th], [rx, ry, rz]]);
	if (st === "short") {
		base(shell(line3(0.079, 0.022, -0.068), { r: hat ? 0.1185 : 0.1255, lift: hat ? 0 : 0.012, clump: 0.03, k: 13 }));
		if (!hat) for (let i = 0; i < 7; i++) { const u = i / 6 - 0.5; lock(u * 0.15, 0.138 + 0.01 * Math.cos(u * 3), 0.062 - Math.abs(u) * 0.03, 0.024, 0.07, 0.017, -1.15, u * 0.6 + 0.3, 0); }   // a swept fringe
	}
	if (st === "buzz") base(shell(line3(0.083, 0.036, -0.05), { r: 0.1178, clump: 0.004, rag: 0.002 }));
	if (st === "receding") { base(shell((a) => (a < 1.3 ? 0.112 - 0.02 * Math.cos(a * 2.6) + (0.02 - 0.112) * ss(0.75, 1.3, a) : 0.02 + (-0.065 - 0.02) * ss(1.75, 2.5, a)), { r: 0.1215, clump: 0.016, k: 15 })); }
	if (st === "bob") {
		base(shell((a) => (a < 0.5 ? 0.056 : 0.056 + (-0.118 - 0.056) * ss(0.5, 0.82, a)), { yMin: -0.118, drape: true, flare: -0.02, clump: 0.03, k: 12, rag: 0.007, lift: 0.01 }));
		for (let i = 0; i < 6; i++) { const u = i / 5 - 0.5; lock(u * 0.14, 0.132, 0.078 - Math.abs(u) * 0.04, 0.024, 0.072, 0.014, -0.45, u * 0.5 - 0.28, 0); }   // side-swept fringe
	}
	if (st === "long") {
		base(shell((a) => (a < 0.7 ? 0.09 - a * 0.03 : 0.069 + (-0.33 - 0.069) * ss(0.7, 1.0, a)), { yMin: -0.33, drape: true, flare: 0.1, clump: 0.045, k: 9, rag: 0.014, lift: 0.014 }));
		for (const sd of [-1, 1]) { lock(sd * 0.06, 0.124, 0.066, 0.024, 0.25, 0.016, 0.07, sd * 0.2, 0); }   // curtains framing the face
	}
	if (st === "bun") {
		base(shell(line3(0.081, 0.014, -0.062), { clump: 0.012, k: 17, lift: 0.004 }));
		parts.push([G.ball, [0, 0.142, -0.07], [0.05, 0.046, 0.05], [0.5, 0, 0]]); parts.push([new THREE.TorusGeometry(0.034, 0.014, 8, 18), [0, 0.118, -0.058], 1, [1.15, 0, 0]]);
		for (const sd of [-1, 1]) lock(sd * 0.084, 0.088, 0.07, 0.009, 0.15, 0.008, 0.05, sd * 0.1, 0);   // two loose strands
	}
	if (st === "ponytail") {
		base(shell(line3(0.081, 0.012, -0.058), { clump: 0.012, k: 17, lift: 0.004 }));
		parts.push([new THREE.TorusGeometry(0.02, 0.009, 6, 14), [0, 0.085, -0.122], 1, [0.5, 0, 0]]);
		lock(0, 0.09, -0.125, 0.038, 0.3, 0.036, 0.42, 0, 0);
		for (let i = 0; i < 4; i++) { const u = i / 3 - 0.5; lock(u * 0.11 + 0.02, 0.134, 0.074 - Math.abs(u) * 0.03, 0.02, 0.058, 0.012, -0.5, u * 0.6 + 0.45, 0); }
	}
	if (st === "curly") {
		base(shell(line3(0.086, 0.03, fem ? -0.09 : -0.06), { r: 0.12, clump: 0 }));
		const n = fem ? 250 : 190, low = fem ? -0.62 : -0.38;
		for (let i = 0; i < n; i++) {
			const y = 1 - (i / (n - 1)) * (1 - low), r = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.39996, x = Math.sin(a) * r, z = Math.cos(a) * r;
			if (z > 0.3 && y < 0.62) continue;                                            // keep the face clear
			const sz = 0.013 + rnd(i) * 0.012, out = 0.124 + rnd(i + 50) * 0.016 + (fem && y < 0 ? 0.012 : 0);
			parts.push([sphLo, [x * out * 0.93, y * out * 1.08 + 0.014, z * out], [sz, sz * (0.85 + rnd(i + 9) * 0.3), sz], [rnd(i + 3) * 3, rnd(i + 5) * 3, 0]]);
		}
	}
	const g = merge(parts); hairGeo.cache.set(key, g); return g;
}
hairGeo.cache = new Map();

const mats = new Map();
const mat = (color, rough = 0.8, extra) => { const k = color + ":" + rough + (extra ? JSON.stringify(extra) : ""); if (!mats.has(k)) mats.set(k, new THREE.MeshStandardMaterial({ color, roughness: rough, ...extra })); return mats.get(k); };
let blobMat = null;
function shadowMat() {
	if (blobMat) return blobMat;
	const c = document.createElement("canvas"); c.width = c.height = 64; const x = c.getContext("2d"), g = x.createRadialGradient(32, 32, 2, 32, 32, 32); g.addColorStop(0, "rgba(0,0,0,.62)"); g.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
	return (blobMat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
}
const add = (parent, geo, m, x, y, z, sx = 1, sy = sx, sz = sx) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); parent.add(o); return o; };

function limb(a) { const root = new THREE.Group(), joint = new THREE.Group(); joint.position.y = -a; root.add(joint); return { root, joint }; }

// look: { skin, hair, hairStyle, shirt, pants, shoes, build, sleeves, jacket, tee, beard, glasses, headset, hat, vest, lanyard, boots, apron, h }
export function makePerson(L) {
	const g = new THREE.Group();
	const blob = new THREE.Mesh(G.blob, shadowMat()); blob.rotation.x = -Math.PI / 2; blob.position.y = 0.014; g.add(blob);
	const fig = new THREE.Group(); g.add(fig); fig.scale.setScalar((L.h || 1) * 0.945);
	const body = new THREE.Group(); body.position.y = 0.93; fig.add(body);
	const fem = L.build === "f", top = L.jacket !== undefined ? L.jacket : L.shirt;
	const skin = mat(L.skin, 0.6, { emissive: L.skin, emissiveIntensity: 0.16 }), cloth = mat(top, L.jacket !== undefined ? 0.55 : 0.85), pants = mat(L.pants, 0.8), shoeM = mat(L.shoes, 0.5), dark = mat(0x0a0a0c, 0.45);
	const sx = fem ? 1.02 : 1.14;

	add(body, G.pelvis, pants, 0, 0.0, 0, sx * 0.98, 0.72, 0.72);
	add(body, G.belt, mat(0x111114, 0.4), 0, 0.09, 0, sx * 0.99, 1, 0.7).rotation.x = Math.PI / 2;
	const chest = new THREE.Group(); chest.position.y = 0.1; body.add(chest);
	add(chest, fem ? G.torsoF : G.torsoM, cloth, 0, 0, 0, sx, 1, 0.68);
	if (L.jacket !== undefined) add(chest, G.box, mat(L.tee === undefined ? L.shirt : L.tee, 0.85), 0, 0.3, 0.108, 0.085, 0.5, 0.03);       // open front showing the shirt
	if (L.vest) { add(chest, fem ? G.torsoF : G.torsoM, mat(L.vest, 0.6, { emissive: L.vest, emissiveIntensity: 0.1 }), 0, 0.0, 0, sx * 1.06, 0.84, 0.73); for (const y of [0.17, 0.33]) add(chest, G.belt, mat(0xcfd2d6, 0.3, { emissive: 0x55585c }), 0, y, 0, sx * 1.13, 0.775, 1.6).rotation.x = Math.PI / 2; }
	if (L.apron) add(chest, G.box, mat(L.apron, 0.8), 0, 0.12, 0.112, 0.27, 0.5, 0.02);
	if (L.lanyard) {
		const cord = mat(L.lanyard, 0.6);
		const a = add(chest, G.box, cord, -0.045, 0.43, 0.118, 0.012, 0.25, 0.008); a.rotation.z = -0.32; const b = add(chest, G.box, cord, 0.045, 0.43, 0.118, 0.012, 0.25, 0.008); b.rotation.z = 0.32;
		add(chest, G.box, mat(0xf2f2ee, 0.5, { emissive: 0x1c1c1a }), 0, 0.27, 0.124, 0.075, 0.1, 0.008); add(chest, G.box, mat(L.lanyard, 0.5, { emissive: L.lanyard, emissiveIntensity: 0.4 }), 0, 0.305, 0.129, 0.075, 0.022, 0.004);
	}
	add(chest, G.neck, skin, 0, 0.635, 0);

	// head: a little larger than life so the face reads from across a room
	const head = new THREE.Group(); head.position.y = 0.808; head.scale.setScalar(1.2); chest.add(head);
	add(head, G.skull, skin, 0, 0, 0, 0.9, 1.08, 0.97); add(head, G.jaw, skin, 0, -0.052, 0.012, fem ? 0.9 : 0.97, 0.84, 0.96);
	for (const s of [-1, 1]) add(head, G.ball, skin, s * 0.103, -0.004, -0.004, 0.013, 0.03, 0.02);
	add(head, G.ball, skin, 0, 0.0, 0.1035, 0.011, 0.028, 0.012); add(head, G.ball, skin, 0, -0.028, 0.111, 0.017, 0.015, 0.017); for (const s of [-1, 1]) add(head, G.ball, skin, s * 0.0125, -0.034, 0.103, 0.0085);
	const white = mat(0xfbf8f2, 0.3, { emissive: 0x6a6660 }), iris = mat(L.eyes || 0x6a4424, 0.25, { emissive: L.eyes || 0x6a4424, emissiveIntensity: 0.35 }), black = mat(0x050505, 0.2), glint = mat(0xffffff, 0.2, { emissive: 0xffffff }), browM = mat(L.brows === undefined ? L.hair : L.brows, 0.8), lashM = mat(0x140c08, 0.6);
	const lidK = L.lid === undefined ? (fem ? 0.1 : 0.2) : L.lid, lids = [];
	for (const s of [-1, 1]) {
		const ex = s * 0.043, ey = 0.014, ez = 0.09;
		add(head, G.ball, white, ex, ey, ez, 0.027, 0.029, 0.014); add(head, G.ball, iris, ex, ey - 0.001, ez + 0.0102, 0.0176, 0.0186, 0.006); add(head, G.ball, black, ex, ey - 0.001, ez + 0.0136, 0.0088, 0.0094, 0.004); add(head, G.ball, glint, ex + 0.006, ey + 0.006, ez + 0.0168, 0.0034);
		const up = add(head, G.lid, skin, ex, ey, ez, 0.0292, 0.031, 0.0162); up.rotation.x = lidK;                              // resting upper lid
		const la = add(head, G.lash, lashM, ex, ey + 0.003, ez + 0.0146, 0.0285, fem ? 0.014 : 0.011, 0.03); la.rotation.x = -0.25;
		const br = add(head, G.box, browM, s * 0.044, 0.061, 0.09, 0.048, fem ? 0.007 : 0.0105, 0.013); br.rotation.z = s * (L.brow === undefined ? 0.03 : L.brow); br.rotation.y = s * 0.3;
		const lid = add(head, G.ball, skin, ex, ey, ez, 0.0296, 0.0314, 0.0166); lid.visible = false; lids.push(lid);
	}
	const mz = L.beard ? 0.012 : 0, lipM = mat(new THREE.Color(L.skin).lerp(new THREE.Color(fem ? 0xb23a4c : 0x9a5450), fem ? 0.72 : 0.5).getHex(), 0.45, { emissive: 0x220808 });
	const mouth = add(head, G.ball, mat(0x3a0d12, 0.6), 0, -0.073, 0.0925 + mz, 0.024, 0.004, 0.007);
	const teeth = add(head, G.box, mat(0xf4f1ea, 0.4, { emissive: 0x44423e }), 0, -0.0685, 0.094 + mz, 0.032, 0.006, 0.006); teeth.visible = false;
	add(head, G.ball, lipM, 0, -0.0652, 0.095 + mz, 0.028, 0.0058, 0.0085); const lip = add(head, G.ball, lipM, 0, -0.0772, 0.094 + mz, 0.024, 0.0068, 0.009);
	// hair
	const st = L.hairStyle || "short", hairM = hairMat(L.hair);
	add(head, hairGeo(st, fem, !!L.hat), hairM, 0, 0, 0);
	if (L.beard) { add(head, G.beard, hairM, 0, -0.04, 0.016, 0.97, 0.98, 0.99); for (const s of [-1, 1]) { const m = add(head, G.ball, hairM, s * 0.016, -0.055, 0.108, 0.02, 0.0075, 0.009); m.rotation.z = -s * 0.28; } }
	if (L.glasses) { for (const s of [-1, 1]) add(head, G.rim, dark, s * 0.043, 0.013, 0.108); add(head, G.box, dark, 0, 0.018, 0.108, 0.026, 0.004, 0.004); for (const s of [-1, 1]) add(head, G.box, dark, s * 0.09, 0.016, 0.05, 0.004, 0.004, 0.118); }
	if (L.hat === "cap") { const c = add(head, G.cap, mat(L.hatColor || 0x111114, 0.7), 0, 0.036, -0.004, 1.0, 1.1, 1.07); c.rotation.x = -0.42; add(head, G.box, mat(L.hatColor || 0x111114, 0.7), 0, 0.074, 0.165, 0.15, 0.01, 0.1).rotation.x = 0.22; }
	if (L.hat === "beanie") { add(head, G.cap, mat(L.hatColor || 0x3a2a4a, 0.95), 0, 0.04, -0.008, 1.02, 1.2, 1.09).rotation.x = -0.42; }
	if (L.headset) { add(head, G.band, dark, 0, 0.0, 0, 1.0, st === "curly" ? 1.34 : 1.24, 1); for (const s of [-1, 1]) add(head, G.box, dark, s * 0.119, -0.006, 0, 0.03, 0.07, 0.06); const boom = add(head, G.box, dark, -0.09, -0.05, 0.06, 0.006, 0.006, 0.12); boom.rotation.y = 0.5; add(head, G.ball, dark, -0.055, -0.058, 0.112, 0.012); }

	// arms
	const sleeves = L.sleeves || (L.jacket !== undefined ? "long" : "short");
	const arm = (s) => {
		const a = limb(0.3); a.root.position.set(s * 0.21 * (fem ? 0.93 : 1.04), 0.52, 0); chest.add(a.root);
		add(a.root, G.ball, sleeves === "none" ? skin : cloth, 0, 0, 0, 0.059);
		add(a.root, G.upper, sleeves === "long" ? cloth : skin, 0, -0.15, 0); if (sleeves === "short") add(a.root, G.sleeve, cloth, 0, -0.065, 0);
		add(a.joint, G.ball, sleeves === "long" ? cloth : skin, 0, 0, 0, 0.047);
		add(a.joint, G.fore, sleeves === "long" ? cloth : skin, 0, -0.14, 0);
		add(a.joint, G.ball, skin, 0, -0.31, 0.005, 0.04, 0.054, 0.026); add(a.joint, G.ball, skin, s * -0.03, -0.295, 0.02, 0.014, 0.024, 0.014);
		return a;
	};
	const leg = (s) => {
		const l = limb(0.44); l.root.position.set(s * 0.092, 0, 0); body.add(l.root);
		add(l.root, G.thigh, pants, 0, -0.22, 0); add(l.joint, G.ball, pants, 0, 0, 0, 0.064); add(l.joint, G.shin, pants, 0, -0.21, 0);
		if (L.boots) add(l.joint, G.boot, shoeM, 0, -0.36, 0);
		add(l.joint, G.shoe, shoeM, 0, -0.45, 0.035); add(l.joint, G.ball, shoeM, 0, -0.45, 0.135, 0.05, 0.035, 0.05); add(l.joint, G.sole, mat(L.soles === undefined ? 0x0a0a0a : L.soles, 0.7), 0, -0.494, 0.05);
		return l;
	};
	return { g, fig, body, chest, head, mouth, lip, teeth, lids, aL: arm(-1), aR: arm(1), lL: leg(-1), lR: leg(1), phase: Math.random() * 6.28, blink: Math.random() * 4, lie: 0, lookY: 0, lookX: 0, blob };
}

// Instruments and props, attached once.
export function giveProp(P, kind) {
	const dark = mat(0x0a0a0c, 0.4);
	if (kind === "guitar" || kind === "bass") {
		const gt = new THREE.Group(), bodyC = kind === "bass" ? 0xd9d2c0 : 0x8a1220;
		add(gt, G.ball, mat(bodyC, 0.22, { metalness: 0.2 }), 0, -0.02, 0, 0.19, 0.22, 0.028); add(gt, G.ball, mat(bodyC, 0.22, { metalness: 0.2 }), 0, 0.16, 0, 0.14, 0.15, 0.028);
		add(gt, G.box, mat(0x2a1a10, 0.5), 0, 0.6, 0.006, 0.045, 0.66, 0.02); add(gt, G.box, dark, 0, 0.96, 0.004, 0.065, 0.12, 0.02); add(gt, G.box, mat(0xd8d8dc, 0.3, { metalness: 0.8 }), 0, 0.02, 0.03, 0.07, 0.03, 0.012);
		const strap = add(P.chest, G.box, dark, -0.02, 0.36, 0.0, 0.035, 0.6, 0.27); strap.rotation.z = -0.62;
		gt.rotation.z = 1.05; gt.position.set(0.04, 0.2, 0.17); P.chest.add(gt);
	}
	if (kind === "mic") { const m = new THREE.Group(); add(m, G.neck, dark, 0, 0, 0, 0.36, 1.45, 0.36); add(m, G.ball, mat(0x8a8d93, 0.3, { metalness: 0.7 }), 0, 0.1, 0, 0.033); m.position.set(0, -0.33, 0.035); m.rotation.x = -1.2; P.aR.joint.add(m); }
	if (kind === "phone") add(P.aR.joint, G.box, new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0x6f9bff, emissiveIntensity: 0.7 }), 0, -0.325, 0.035, 0.07, 0.14, 0.012);
	if (kind === "cable") {
		const m = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.018, 6, 16), mat(0x101010, 0.6));
		m.add(new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.022, 6, 5, 0.75), new THREE.MeshStandardMaterial({ color: 0xff2020, emissive: 0x8a0000 })));
		m.position.set(0, -0.38, 0); m.visible = false; P.aL.joint.add(m); P.cable = m;
	}
	if (kind === "sticks") for (const a of [P.aL, P.aR]) { const s = add(a.joint, G.neck, mat(0xd9c49a, 0.6), 0, -0.3, 0.17, 0.16, 3.4, 0.16); s.rotation.x = 1.57; }
	if (kind === "clipboard") { const c = add(P.aL.joint, G.box, mat(0x7a5a3a, 0.7), 0, -0.3, 0.06, 0.16, 0.22, 0.012); c.rotation.x = -0.9; }
}

const set = (l, rx, rz, bend) => { l.root.rotation.set(rx, 0, rz || 0); l.joint.rotation.set(bend || 0, 0, 0); };

// pose: walk | stand | sing | guitar | keys | drums | phone | desk | reach | crouch | grab
// o: { lookY, lookX: where the head would like to turn, talking: bool }
export function animate(P, pose, time, beat, energy, o = {}) {
	const t = time + P.phase, b = beat * Math.PI * 2, breath = Math.sin(t * 1.6) * 0.012;
	const sway = Math.sin(t * 1.3) * 0.03;
	P.body.position.y = 0.93; P.body.rotation.set(0, 0, 0); P.chest.rotation.set(0, 0, sway); P.chest.scale.set(1 + breath, 1, 1 + breath * 1.6); P.head.rotation.set(0, 0, 0);
	set(P.aL, 0.05, -0.1, -0.1); set(P.aR, 0.05, 0.1, -0.1); set(P.lL, 0, 0, 0); set(P.lR, 0, 0, 0);
	const bob = Math.abs(Math.sin(b / 2)) * 0.035 * energy;
	let mouth = 1, free = false;
	switch (pose) {
		case "walk": {
			const w = time * 7.5 * (o.rate || 1) + P.phase, s = Math.sin(w);
			set(P.lL, s * 0.55, 0, Math.max(0, -Math.cos(w)) * 0.9); set(P.lR, -s * 0.55, 0, Math.max(0, Math.cos(w)) * 0.9);
			set(P.aL, -s * 0.45, -0.08, -0.25); set(P.aR, s * 0.45, 0.08, -0.25);
			P.body.position.y = 0.93 + Math.abs(Math.cos(w)) * 0.03; P.chest.rotation.set(0.07, s * 0.08, 0); P.body.rotation.y = -s * 0.05;
			break;
		}
		case "sing":
			set(P.aR, -1.15, 0.25, -1.5); set(P.aL, -0.5 + Math.sin(t * 2.1) * 0.5 * energy, -0.5, -0.7 + Math.sin(t * 1.7) * 0.3);
			P.body.position.y -= bob; P.chest.rotation.set(-0.05 + Math.sin(b / 2) * 0.05 * energy, Math.sin(t * 0.9) * 0.25, sway * 2); P.head.rotation.x = -0.15;
			set(P.lL, -0.08, -0.06, 0.12 + bob * 3); set(P.lR, 0.1, 0.06, bob * 3);
			mouth = 1.5 + Math.abs(Math.sin(b * 0.5 + Math.sin(t * 3))) * 4.5 * energy;
			break;
		case "grab": set(P.aR, -1.2, 0.3, -0.9); set(P.aL, -1.2, -0.3, -0.9); P.chest.rotation.x = 0.12; P.head.rotation.x = -0.1; mouth = 3; break;
		case "guitar":
			set(P.aL, -0.75, -0.55, -1.25); set(P.aR, -0.35, 0.35, -1.35 + Math.sin(b * 2) * 0.35 * energy);
			P.body.position.y -= bob; P.chest.rotation.set(0.12, 0, sway); P.head.rotation.x = 0.2 + Math.sin(b / 2) * 0.18 * energy;
			set(P.lL, -0.15, -0.14, 0.2); set(P.lR, 0.12, 0.14, 0.05);
			break;
		case "keys":
			set(P.aL, -0.9, -0.12, -0.75 + Math.sin(b * 2) * 0.12 * energy); set(P.aR, -0.9, 0.12, -0.75 + Math.cos(b * 2) * 0.12 * energy);
			P.chest.rotation.x = 0.16; P.head.rotation.x = 0.1 + Math.sin(b / 2) * 0.12 * energy; P.body.position.y -= bob * 0.6;
			break;
		case "drums":
			P.body.position.y = 0.62; set(P.lL, -1.45, -0.22, 1.5); set(P.lR, -1.45, 0.22, 1.5 + Math.max(0, Math.sin(b)) * 0.25 * energy);
			set(P.aL, -0.75 + Math.max(0, Math.sin(b * 2)) * 0.5 * energy, -0.3, -1.1); set(P.aR, -0.75 + Math.max(0, Math.sin(b * 2 + 2)) * 0.5 * energy, 0.45, -1.0);
			P.chest.rotation.x = 0.14; P.head.rotation.x = Math.sin(b / 2) * 0.14 * energy;
			break;
		case "phone":
			set(P.aR, -0.55, 0.2, -2.25); set(P.aL, 0.15, -0.2, -0.35 + Math.sin(t * 1.4) * 0.25); P.head.rotation.set(0.08, 0.2, 0.12); P.chest.rotation.y = Math.sin(t * 0.5) * 0.3;
			mouth = 1 + Math.abs(Math.sin(t * 9) * Math.sin(t * 2.3)) * 3.5;
			break;
		case "desk":
			set(P.aL, -0.7, -0.15, -0.8 + Math.sin(t * 2.3) * 0.12); set(P.aR, -0.7, 0.15, -0.8 + Math.sin(t * 1.9 + 1) * 0.12); P.chest.rotation.x = 0.2; P.head.rotation.x = 0.22 + Math.sin(b / 2) * 0.06; free = true;
			break;
		case "reach": set(P.aR, -1.7 + Math.sin(t * 3) * 0.12, 0.1, -0.4); set(P.aL, -0.9, -0.1, -0.9); P.chest.rotation.x = 0.1; break;
		case "crouch":
			P.body.position.y = 0.5; set(P.lL, -1.7, -0.2, 2.2); set(P.lR, -1.3, 0.2, 2.3);
			set(P.aL, -1.3 + Math.sin(t * 5) * 0.1, -0.2, -0.6); set(P.aR, -1.25 + Math.cos(t * 5) * 0.1, 0.2, -0.7); P.chest.rotation.x = 0.5; P.head.rotation.x = 0.2;
			break;
		case "stand":
			set(P.aL, 0.05, -0.12, -0.15); set(P.aR, -0.4, 0.2, -1.4 + Math.sin(t * 0.8) * 0.1); P.chest.rotation.y = Math.sin(t * 0.4) * 0.12; P.body.rotation.z = 0.03; set(P.lL, 0, -0.05, 0); set(P.lR, 0.04, 0.06, 0.05); free = true;
			break;
		case "jump": set(P.aL, -0.7, -0.55, -0.5); set(P.aR, -0.7, 0.55, -0.5); set(P.lL, -0.55, 0, 1.0); set(P.lR, 0.15, 0, 0.55); P.chest.rotation.x = 0.08; break;
	}
	if (o.talking && pose !== "crouch" && pose !== "walk") free = true;
	if (o.crouch) { P.body.position.y -= 0.19; P.chest.rotation.x += 0.38; for (const l of [P.lL, P.lR]) { l.root.rotation.x -= 0.75; l.joint.rotation.x += 1.3; } }
	{
	// eyes on you: the head turns toward the player when they are close and the pose allows it
	const wantY = free && o.lookY !== undefined ? Math.max(-1.05, Math.min(1.05, o.lookY)) : 0, wantX = free && o.lookX !== undefined ? o.lookX : 0;
	P.lookY += (wantY - P.lookY) * 0.12; P.lookX += (wantX - P.lookX) * 0.12;
	P.head.rotation.y += P.lookY; P.head.rotation.x += P.lookX; if (free && Math.abs(P.lookY) > 0.05) P.chest.rotation.y += P.lookY * 0.25;
	}
	if (o.talking) mouth = 1.2 + Math.abs(Math.sin(time * 13 + P.phase) * Math.sin(time * 3.7)) * 4.2;
	const open = Math.max(0, Math.min(1, (mouth - 1) / 4.5));                              // 0 closed .. 1 wide
	P.mouth.scale.y = 0.002 + open * 0.013; P.mouth.scale.x = 0.022 - open * 0.003; P.mouth.position.y = -0.0715 - open * 0.0075;
	P.lip.position.y = -0.0772 - open * 0.017; P.teeth.visible = open > 0.3;
	const bl = (time + P.blink) % 4.3 < 0.13; P.lids[0].visible = P.lids[1].visible = bl || P.lie > 0.5;
	// collapse: P.lie goes 0 -> 1
	if (P.lie > 0) {
		const k = Math.min(1, P.lie), e = k * k * (3 - 2 * k);
		P.body.rotation.x = -1.5 * e; P.body.position.y = 0.93 - 0.74 * e; P.body.position.z = -0.5 * e;
		set(P.aL, -2.6 * e, -0.9 * e, 0); set(P.aR, -0.4, 1.2 * e, -0.3); set(P.lL, 0.2 * e, -0.15, 0.3 * e); set(P.lR, -0.1, 0.2 * e, 0.7 * e);
	} else P.body.position.z = 0;
}

// Floating name shown when you are close.
export function nameTag(name, role) {
	const c = document.createElement("canvas"); c.width = 512; c.height = 128;
	const x = c.getContext("2d");
	x.font = "600 44px system-ui, sans-serif"; x.textAlign = "center"; x.fillStyle = "#fff"; x.shadowColor = "#000"; x.shadowBlur = 12; x.fillText(name, 256, 56);
	if (role) { x.font = "500 28px system-ui, sans-serif"; x.fillStyle = "rgba(255,255,255,.72)"; x.fillText(role.toUpperCase(), 256, 100); }
	const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
	const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false, opacity: 0 }));
	s.scale.set(1.2, 0.3, 1); s.position.y = 2.1; s.renderOrder = 10;
	return s;
}

// A gold "!" that floats over someone with something new to tell you. Drawn on top of everything so you can find them.
let bangTex = null;
export function bangTag() {
	if (!bangTex) { const c = document.createElement("canvas"); c.width = c.height = 128; const x = c.getContext("2d"); x.shadowColor = "rgba(0,0,0,.7)"; x.shadowBlur = 10; x.fillStyle = "#ffd76a"; x.beginPath(); x.arc(64, 64, 46, 0, 7); x.fill(); x.shadowBlur = 0; x.fillStyle = "#1a1204"; x.font = "800 78px system-ui, sans-serif"; x.textAlign = "center"; x.fillText("!", 64, 92); bangTex = new THREE.CanvasTexture(c); bangTex.colorSpace = THREE.SRGBColorSpace; }
	const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: bangTex, transparent: true, depthWrite: false, depthTest: false, opacity: 0, sizeAttenuation: true }));
	sp.scale.set(0.34, 0.34, 1); sp.position.y = 2.46; sp.renderOrder = 11; return sp;
}

// Geometry for the instanced crowd: one shaped torso-and-legs silhouette, a head, a hair cap.
export const CROWD = {
	body: (() => { const g = lathe([[0, 0], [0.13, 0], [0.15, 0.45], [0.17, 0.9], [0.15, 1.02], [0.19, 1.2], [0.215, 1.36], [0.2, 1.44], [0.09, 1.5], [0.055, 1.56], [0, 1.56]], 12); g.scale(1.12, 1, 0.62); return g; })(),
	head: (() => { const g = new THREE.SphereGeometry(0.112, 12, 10); g.scale(0.92, 1.1, 1); return g; })(),
	hair: (() => { const g = new THREE.SphereGeometry(0.12, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.6); g.rotateX(0.35); g.scale(0.95, 1.1, 1.02); return g; })(),
	arm: new THREE.CapsuleGeometry(0.043, 0.55, 2, 8),
	// eyes, brows and a mouth for every face in the room; the crowd looks toward the stage, which is -z
	face: (() => { const sp = new THREE.SphereGeometry(1, 7, 5), bx = new THREE.BoxGeometry(1, 1, 1), p = [];
		for (const s of [-1, 1]) { p.push([sp, [s * 0.04, 0.016, -0.098], [0.023, 0.025, 0.01], null, 0xcfccc6], [sp, [s * 0.04, 0.014, -0.106], [0.0115, 0.013, 0.005], null, 0x120c0a], [bx, [s * 0.041, 0.052, -0.097], [0.04, 0.009, 0.01], [0, 0, s * 0.08], 0x1c1410]); }
		p.push([sp, [0, -0.022, -0.112], [0.013, 0.014, 0.012], null, 0xb98a70], [bx, [0, -0.062, -0.094], [0.042, 0.011, 0.012], null, 0x4a1418]);
		return merge(p); })(),
};
