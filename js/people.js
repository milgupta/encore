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
};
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
	const fig = new THREE.Group(); g.add(fig); fig.scale.setScalar(L.h || 1);
	const body = new THREE.Group(); body.position.y = 0.93; fig.add(body);
	const fem = L.build === "f", top = L.jacket !== undefined ? L.jacket : L.shirt;
	const skin = mat(L.skin, 0.62), cloth = mat(top, L.jacket !== undefined ? 0.55 : 0.85), pants = mat(L.pants, 0.8), hairM = mat(L.hair, 0.75), shoeM = mat(L.shoes, 0.5), dark = mat(0x0a0a0c, 0.45);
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

	// head
	const head = new THREE.Group(); head.position.y = 0.775; chest.add(head);
	add(head, G.skull, skin, 0, 0, 0, 0.9, 1.08, 0.97); add(head, G.jaw, skin, 0, -0.052, 0.012, 0.96, 0.84, 0.96);
	for (const s of [-1, 1]) add(head, G.ball, skin, s * 0.102, -0.008, -0.006, 0.012, 0.028, 0.02);
	add(head, G.ball, skin, 0, -0.022, 0.108, 0.017, 0.023, 0.02);
	const white = mat(0xf6f3ee, 0.35), iris = mat(L.eyes || 0x2a1a10, 0.3), brow = mat(L.hair, 0.8);
	const lids = [];
	for (const s of [-1, 1]) {
		add(head, G.ball, white, s * 0.04, 0.012, 0.09, 0.021, 0.0165, 0.012); add(head, G.ball, iris, s * 0.04, 0.011, 0.0985, 0.0105, 0.0115, 0.006);
		const br = add(head, G.box, brow, s * 0.041, 0.043, 0.099, 0.042, 0.008, 0.012); br.rotation.z = -s * 0.1;
		const lid = add(head, G.ball, skin, s * 0.04, 0.014, 0.094, 0.024, 0.019, 0.012); lid.visible = false; lids.push(lid);
	}
	const mouth = add(head, G.box, mat(0x5a1f24, 0.6), 0, -0.064, 0.098, 0.044, 0.008, 0.012);
	// hair
	const st = L.hairStyle || "short";
	const capAt = (geo, tilt, y = 0.012, s = 1) => { const c = add(head, geo, hairM, 0, y, 0, 0.93 * s, 1.08 * s, 1.0 * s); c.rotation.x = tilt; return c; };
	if (st === "short") { capAt(G.cap, -0.3); add(head, G.box, hairM, 0, 0.098, 0.075, 0.15, 0.03, 0.05).rotation.x = 0.35; }
	if (st === "buzz") capAt(G.capBuzz, -0.2);
	if (st === "receding") capAt(G.cap, -0.75, 0.006);
	if (st === "bob") { capAt(G.capLow, -0.52, 0.01); add(head, G.box, hairM, 0, 0.085, 0.085, 0.16, 0.035, 0.04).rotation.x = 0.4; }
	if (st === "long") { capAt(G.capLow, -0.5, 0.012); add(head, G.ball, hairM, 0, -0.13, -0.065, 0.118, 0.2, 0.06); for (const s of [-1, 1]) add(head, G.ball, hairM, s * 0.097, -0.11, 0.0, 0.032, 0.15, 0.05); }
	if (st === "bun") { capAt(G.cap, -0.32); add(head, G.ball, hairM, 0, 0.125, -0.07, 0.052); }
	if (st === "ponytail") { capAt(G.cap, -0.32); const p = add(head, G.ball, hairM, 0, -0.03, -0.14, 0.036, 0.13, 0.04); p.rotation.x = 0.5; }
	if (st === "curly") { capAt(G.cap, -0.3); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283, r = i % 2 ? 0.085 : 0.05, y = i % 2 ? 0.07 : 0.115; add(head, G.ball, hairM, Math.cos(a) * r, y, Math.sin(a) * r - 0.012, 0.046); } }
	if (L.beard) add(head, G.beard, hairM, 0, -0.04, 0.016, 0.97, 0.98, 0.99);
	if (L.glasses) { for (const s of [-1, 1]) add(head, G.ring, dark, s * 0.04, 0.012, 0.106); add(head, G.box, dark, 0, 0.014, 0.106, 0.034, 0.004, 0.004); for (const s of [-1, 1]) add(head, G.box, dark, s * 0.085, 0.014, 0.05, 0.004, 0.004, 0.11); }
	if (L.hat === "cap") { const c = add(head, G.cap, mat(L.hatColor || 0x111114, 0.7), 0, 0.022, 0, 0.97, 1.06, 1.03); c.rotation.x = -0.12; add(head, G.box, mat(L.hatColor || 0x111114, 0.7), 0, 0.062, 0.13, 0.15, 0.012, 0.11).rotation.x = 0.12; }
	if (L.hat === "beanie") { add(head, G.cap, mat(L.hatColor || 0x3a2a4a, 0.95), 0, 0.03, -0.004, 0.99, 1.16, 1.05).rotation.x = -0.18; add(head, G.band, mat(L.hatColor || 0x3a2a4a, 0.95), 0, 0.06, 0, 0.92, 0.92, 1.9).rotation.set(Math.PI / 2, 0, 0); }
	if (L.headset) { add(head, G.band, dark, 0, 0.0, 0, 0.95, 1.06, 1); for (const s of [-1, 1]) add(head, G.box, dark, s * 0.112, -0.006, 0, 0.03, 0.07, 0.06); const boom = add(head, G.box, dark, -0.085, -0.05, 0.06, 0.006, 0.006, 0.12); boom.rotation.y = 0.5; add(head, G.ball, dark, -0.05, -0.055, 0.105, 0.012); }

	// arms
	const sleeves = L.sleeves || (L.jacket !== undefined ? "long" : "short");
	const arm = (s) => {
		const a = limb(0.3); a.root.position.set(s * 0.225 * (fem ? 0.93 : 1.04), 0.52, 0); chest.add(a.root);
		add(a.root, G.ball, sleeves === "none" ? skin : cloth, 0, 0, 0, 0.066);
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
	return { g, fig, body, chest, head, mouth, lids, aL: arm(-1), aR: arm(1), lL: leg(-1), lR: leg(1), phase: Math.random() * 6.28, blink: Math.random() * 4, lie: 0, lookY: 0, lookX: 0, blob };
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
			const w = time * 7.5 + P.phase, s = Math.sin(w);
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
	}
	// eyes on you: the head turns toward the player when they are close and the pose allows it
	const wantY = free && o.lookY !== undefined ? Math.max(-1.05, Math.min(1.05, o.lookY)) : 0, wantX = free && o.lookX !== undefined ? o.lookX : 0;
	P.lookY += (wantY - P.lookY) * 0.12; P.lookX += (wantX - P.lookX) * 0.12;
	P.head.rotation.y += P.lookY; P.head.rotation.x += P.lookX; if (free && Math.abs(P.lookY) > 0.05) P.chest.rotation.y += P.lookY * 0.25;
	if (o.talking) mouth = 1 + Math.abs(Math.sin(time * 11) * Math.sin(time * 3.1)) * 4;
	P.mouth.scale.y = 0.008 * mouth; P.mouth.scale.x = 0.044 * (mouth > 2 ? 0.8 : 1);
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
	s.scale.set(1.2, 0.3, 1); s.position.y = 2.12; s.renderOrder = 10;
	return s;
}

// Geometry for the instanced crowd: one shaped torso-and-legs silhouette, a head, a hair cap.
export const CROWD = {
	body: (() => { const g = lathe([[0, 0], [0.13, 0], [0.15, 0.45], [0.17, 0.9], [0.15, 1.02], [0.19, 1.2], [0.215, 1.36], [0.2, 1.44], [0.09, 1.5], [0.055, 1.56], [0, 1.56]], 12); g.scale(1.12, 1, 0.62); return g; })(),
	head: (() => { const g = new THREE.SphereGeometry(0.112, 12, 10); g.scale(0.92, 1.1, 1); return g; })(),
	hair: (() => { const g = new THREE.SphereGeometry(0.12, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.6); g.rotateX(0.35); g.scale(0.95, 1.1, 1.02); return g; })(),
	arm: new THREE.CapsuleGeometry(0.043, 0.55, 2, 8),
};
