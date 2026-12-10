// Jointed figures built from capsules, posed and animated procedurally.
import * as THREE from "three";

const G = {
	torso: new THREE.CapsuleGeometry(0.17, 0.4, 4, 12),
	hips: new THREE.CapsuleGeometry(0.165, 0.1, 4, 12),
	head: new THREE.SphereGeometry(0.108, 16, 14),
	hair: new THREE.SphereGeometry(0.118, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58),
	neck: new THREE.CylinderGeometry(0.05, 0.055, 0.1, 8),
	arm: new THREE.CapsuleGeometry(0.048, 0.25, 3, 8),
	fore: new THREE.CapsuleGeometry(0.042, 0.24, 3, 8),
	thigh: new THREE.CapsuleGeometry(0.078, 0.34, 3, 8),
	shin: new THREE.CapsuleGeometry(0.06, 0.36, 3, 8),
	shoe: new THREE.BoxGeometry(0.1, 0.075, 0.26),
	hand: new THREE.SphereGeometry(0.045, 8, 8),
};
const mats = new Map();
const mat = (color, rough = 0.8) => { const k = color + ":" + rough; if (!mats.has(k)) mats.set(k, new THREE.MeshStandardMaterial({ color, roughness: rough })); return mats.get(k); };

function limb(geoA, geoB, lenA, matA, matB, extra) {
	const root = new THREE.Group();
	const a = new THREE.Mesh(geoA, matA); a.position.y = -lenA / 2; root.add(a);
	const joint = new THREE.Group(); joint.position.y = -lenA; root.add(joint);
	const b = new THREE.Mesh(geoB, matB); b.position.y = -lenA / 2; joint.add(b);
	if (extra) joint.add(extra);
	return { root, joint };
}

export function makePerson(look) {
	const g = new THREE.Group();
	const body = new THREE.Group(); body.position.y = 0.93; g.add(body);
	const shirt = mat(look.shirt), pants = mat(look.pants), skin = mat(look.skin, 0.65), hair = mat(look.hair, 0.9), shoes = mat(look.shoes, 0.6);
	const hips = new THREE.Mesh(G.hips, pants); hips.position.y = 0.02; body.add(hips);
	const chest = new THREE.Group(); chest.position.y = 0.1; body.add(chest);
	const torso = new THREE.Mesh(G.torso, shirt); torso.position.y = 0.3; torso.scale.set(1, 1, 0.72); chest.add(torso);
	const neck = new THREE.Mesh(G.neck, skin); neck.position.y = 0.62; chest.add(neck);
	const head = new THREE.Group(); head.position.y = 0.76; chest.add(head);
	const skull = new THREE.Mesh(G.head, skin); skull.scale.set(0.92, 1.08, 1); head.add(skull);
	const hr = new THREE.Mesh(G.hair, hair); hr.position.y = 0.012; hr.rotation.x = -0.25; head.add(hr);
	const mk = (side) => {
		const hand = new THREE.Mesh(G.hand, skin); hand.position.y = -0.3;
		const a = limb(G.arm, G.fore, 0.3, shirt, skin, hand); a.root.position.set(side * 0.225, 0.52, 0); chest.add(a.root); return a;
	};
	const mkLeg = (side) => {
		const shoe = new THREE.Mesh(G.shoe, shoes); shoe.position.set(0, -0.455, 0.05);
		const l = limb(G.thigh, G.shin, 0.44, pants, pants, shoe); l.root.position.set(side * 0.095, 0, 0); body.add(l.root); return l;
	};
	const P = { g, body, chest, head, aL: mk(-1), aR: mk(1), lL: mkLeg(-1), lR: mkLeg(1), prop: null, phase: Math.random() * 6.28, lie: 0 };
	return P;
}

// Instruments and props, attached once.
export function giveProp(P, kind) {
	const dark = mat(0x0a0a0c, 0.4);
	if (kind === "guitar" || kind === "bass") {
		const gt = new THREE.Group();
		const bodyM = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.42, 0.05), mat(kind === "bass" ? 0xd9d2c0 : 0x8a1220, 0.25)); gt.add(bodyM);
		const neckM = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.72, 0.03), mat(0x2a1a10, 0.5)); neckM.position.y = 0.55; gt.add(neckM);
		gt.rotation.z = 1.05; gt.position.set(0.04, 0.2, 0.17); P.chest.add(gt);
	}
	if (kind === "mic") {
		const m = new THREE.Group();
		const h = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.02, 0.17, 8), dark); m.add(h);
		const b = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), mat(0x777a80, 0.3)); b.position.y = 0.1; m.add(b);
		m.position.set(0, -0.33, 0.03); m.rotation.x = -1.2; P.aR.joint.add(m); P.prop = m;
	}
	if (kind === "phone") {
		const m = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.14, 0.012), new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0x6f9bff, emissiveIntensity: 0.6 }));
		m.position.set(0, -0.32, 0.03); P.aR.joint.add(m);
	}
	if (kind === "cable") {
		const m = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.018, 6, 16), mat(0x101010, 0.6));
		const tape = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.021, 6, 5, 0.7), new THREE.MeshStandardMaterial({ color: 0xff2020, emissive: 0x7a0000 })); m.add(tape);
		m.position.set(0, -0.36, 0); m.visible = false; P.aL.joint.add(m); P.cable = m;
	}
	if (kind === "sticks") {
		for (const a of [P.aL, P.aR]) { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.4, 5), mat(0xd9c49a)); s.position.set(0, -0.3, 0.16); s.rotation.x = 1.57; a.joint.add(s); }
	}
}

const set = (limbObj, rx, rz, bend) => { limbObj.root.rotation.set(rx, 0, rz || 0); limbObj.joint.rotation.set(bend || 0, 0, 0); };

// pose: walk | stand | sing | guitar | keys | drums | phone | desk | reach | crouch | grab | fall
export function animate(P, pose, time, beat, energy) {
	const t = time + P.phase, b = beat * Math.PI * 2;
	const sway = Math.sin(t * 1.3) * 0.03;
	P.body.position.y = 0.93; P.body.rotation.set(0, 0, 0); P.chest.rotation.set(0, 0, sway); P.head.rotation.set(0, 0, 0);
	set(P.aL, 0.05, -0.1, -0.1); set(P.aR, 0.05, 0.1, -0.1); set(P.lL, 0, 0, 0); set(P.lR, 0, 0, 0);
	const bob = Math.abs(Math.sin(b / 2)) * 0.035 * energy;
	switch (pose) {
		case "walk": {
			const w = time * 7.5 + P.phase, s = Math.sin(w);
			set(P.lL, s * 0.55, 0, Math.max(0, -Math.cos(w)) * 0.9); set(P.lR, -s * 0.55, 0, Math.max(0, Math.cos(w)) * 0.9);
			set(P.aL, -s * 0.45, -0.08, -0.25); set(P.aR, s * 0.45, 0.08, -0.25);
			P.body.position.y = 0.93 + Math.abs(Math.cos(w)) * 0.03; P.chest.rotation.x = 0.07;
			break;
		}
		case "sing":
			set(P.aR, -1.15, 0.25, -1.5); set(P.aL, -0.5 + Math.sin(t * 2.1) * 0.5 * energy, -0.5, -0.7 + Math.sin(t * 1.7) * 0.3);
			P.body.position.y -= bob; P.chest.rotation.set(-0.05 + Math.sin(b / 2) * 0.05 * energy, Math.sin(t * 0.9) * 0.25, sway * 2); P.head.rotation.x = -0.15;
			set(P.lL, -0.08, -0.06, 0.12 + bob * 3); set(P.lR, 0.1, 0.06, bob * 3);
			break;
		case "grab":
			set(P.aR, -1.2, 0.3, -0.9); set(P.aL, -1.2, -0.3, -0.9); P.chest.rotation.x = 0.12; P.head.rotation.x = -0.1;
			break;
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
			break;
		case "desk":
			set(P.aL, -0.7, -0.15, -0.8 + Math.sin(t * 2.3) * 0.12); set(P.aR, -0.7, 0.15, -0.8 + Math.sin(t * 1.9 + 1) * 0.12); P.chest.rotation.x = 0.2; P.head.rotation.x = 0.22 + Math.sin(b / 2) * 0.06;
			break;
		case "reach":
			set(P.aR, -1.7 + Math.sin(t * 3) * 0.12, 0.1, -0.4); set(P.aL, -0.9, -0.1, -0.9); P.chest.rotation.x = 0.1;
			break;
		case "crouch":
			P.body.position.y = 0.5; set(P.lL, -1.7, -0.2, 2.2); set(P.lR, -1.3, 0.2, 2.3);
			set(P.aL, -1.3 + Math.sin(t * 5) * 0.1, -0.2, -0.6); set(P.aR, -1.25 + Math.cos(t * 5) * 0.1, 0.2, -0.7); P.chest.rotation.x = 0.5; P.head.rotation.x = 0.2;
			break;
		case "stand":
			set(P.aL, 0.05, -0.12, -0.15); set(P.aR, -0.4, 0.2, -1.4 + Math.sin(t * 0.8) * 0.1); P.chest.rotation.y = Math.sin(t * 0.4) * 0.12;
			break;
	}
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
	s.scale.set(1.5, 0.375, 1); s.position.y = 2.08; s.renderOrder = 10;
	return s;
}
