// ENCORE: the case. Timeline, who is where and when, every clue, every conversation.
// All times are seconds into the song. The song is the clock: 120 bpm, 2 seconds a bar.

// The plot is written on the original three-minute timeline (T0) and then played at K speed, so a night is about ninety seconds.
const T0 = {
	verse1: 16, chorus1: 40, verse2: 72, chorus2: 96, bridge: 128, build: 160, final: 176,
	ivyLeaves: 104, cableTaken: 116, radioCall: 130, juneLeaves: 134, ivyLeavesShop: 141,
	swapStart: 149.5, swapDone: 155, death: 184, loopEnd: 193, finaleEnd: 210,
};
export const K = 0.5;
export const T = Object.fromEntries(Object.entries(T0).map(([k, v]) => [k, v * K]));
T.chorus1 = 24; T.verse2 = 40;                              // keep the song's sections on four-bar boundaries
export const SECTIONS = [[0, "Intro"], [T.verse1, "Verse 1"], [T.chorus1, "Chorus"], [T.verse2, "Verse 2"], [T.chorus2, "Chorus"], [T.bridge, "Bridge · blackout"], [T.build, "Build"], [T.final, "Encore"]];
export const sectionAt = (t) => { let s = SECTIONS[0]; for (const x of SECTIONS) if (t >= x[0]) s = x; return s; };
export const clock = (t) => Math.floor(t / 60) + ":" + String(Math.floor(t % 60)).padStart(2, "0");

export const STAGE_Y = 1.3;
const S = STAGE_Y;

export const PEOPLE = {
	cass: { name: "Cass Calder", role: "Lead vocals", look: { build: "f", h: 0.97, skin: 0xe9bfa2, hair: 0xb8372e, hairStyle: "long", shirt: 0xf2ede2, jacket: 0xbfc4cc, tee: 0xf2ede2, pants: 0x15151a, shoes: 0x111111, boots: true, eyes: 0x2f5a4a } },
	rhea: { name: "Rhea Vance", role: "Guitar", look: { brow: 0.06, build: "f", h: 1.0, skin: 0xc68e6a, hair: 0x15110f, hairStyle: "bob", shirt: 0x1a1a1e, jacket: 0x7a1f2b, tee: 0x1a1a1e, pants: 0x101014, shoes: 0x0a0a0a, boots: true } },
	ivy: { name: "Ivy Sol", role: "Keys", look: { brow: -0.07, build: "f", h: 0.95, skin: 0xf0cdb4, hair: 0xd9c27a, hairStyle: "bun", shirt: 0x2f4f6f, sleeves: "long", pants: 0x1a1a22, shoes: 0xf6f6f2, soles: 0xdcdcd6, eyes: 0x3a5a7a } },
	milo: { name: "Milo Okafor", role: "Drums", look: { h: 1.04, skin: 0x6b4630, hair: 0x0c0c0c, hairStyle: "buzz", beard: true, shirt: 0x20242c, sleeves: "none", pants: 0x14141a, shoes: 0x0a0a0a } },
	sam: { name: "Sam Ortiz", role: "Bass", look: { h: 1.02, skin: 0xb98463, hair: 0x2a1c12, hairStyle: "short", hat: "beanie", hatColor: 0x3a2a4a, shirt: 0x3a3a40, sleeves: "long", pants: 0x202026, shoes: 0x0a0a0a } },
	june: { name: "June Park", role: "Monitor engineer", look: { brow: 0.1, build: "f", h: 0.96, skin: 0xe2bd9c, hair: 0x101010, hairStyle: "ponytail", headset: true, lanyard: 0xff3d9a, shirt: 0x0e0e10, pants: 0x0e0e10, shoes: 0x0a0a0a, boots: true } },
	tobe: { name: "Tobe Reyes", role: "Lighting", look: { h: 1.03, skin: 0xbd8a68, hair: 0x33261c, hairStyle: "curly", beard: true, headset: true, lanyard: 0xff3d9a, shirt: 0x0e0e10, jacket: 0x17171b, tee: 0x2a2a30, pants: 0x1c1c20, shoes: 0x0a0a0a, boots: true } },
	dex: { name: "Dex Marlow", role: "Tour manager", look: { brow: 0.12, h: 1.01, skin: 0xdcb394, hair: 0x8a8a8c, hairStyle: "receding", glasses: true, lanyard: 0xffd76a, shirt: 0xe6e8ee, jacket: 0x4a4d57, tee: 0xe6e8ee, pants: 0x23252b, shoes: 0x2a1a10 } },
	guardE: { name: "Security", role: "", look: { brow: 0.1, h: 1.08, skin: 0x8a5d42, hair: 0x0e0e0e, hairStyle: "buzz", hat: "cap", vest: 0xd8e01a, headset: true, shirt: 0x0e0e10, sleeves: "long", pants: 0x0e0e10, shoes: 0x0a0a0a, boots: true } },
	guardW: { name: "Security", role: "", look: { h: 1.05, skin: 0xe0b896, hair: 0x2a2a2a, hairStyle: "short", beard: true, hat: "cap", vest: 0xd8e01a, shirt: 0x0e0e10, sleeves: "long", pants: 0x0e0e10, shoes: 0x0a0a0a, boots: true } },
	bar: { name: "Bartender", role: "", look: { build: "f", h: 0.98, skin: 0xe8c3a6, hair: 0x7a3b1e, hairStyle: "curly", shirt: 0xf2f2f2, apron: 0x15151a, pants: 0x0e0e10, shoes: 0x0a0a0a } },
};

// ---------- schedules ----------
// A keyframe is [time, x, z, y, pose]. Between two keyframes with different positions the person walks.
function walk(kf, t, pts, speed) {
	let [, x, z, y] = kf[kf.length - 1];
	kf.push([t, x, z, y, "walk"]);
	for (const p of pts) {
		const ny = p[2] === undefined ? 0 : p[2];
		t += Math.hypot(p[0] - x, p[1] - z) / speed;
		[x, z, y] = [p[0], p[1], ny];
		kf.push([t, x, z, y, "walk"]);
	}
	return t;
}
const hold = (kf, t, pose, face) => { const l = kf[kf.length - 1]; kf.push([t, l[1], l[2], l[3], pose, face]); };

export function buildSchedules(flags) {
	const sch = {};
	const END = 400;

	// Cass: centre stage, water in the west wing during the blackout, then the stand mic for the encore.
	let k = [[0, 0, -10.6, S, "sing", 0]];
	let t = walk(k, 129, [[-10.9, -11.6, 0], [-13.4, -12.6]], 2.4); hold(k, t, "stand", 0.6);
	t = walk(k, 155, [[-10.9, -11.6, 0], [0, -10.6, S]], 2.6); hold(k, t, "sing", 0);
	if (!flags.cassWarned) { t = walk(k, 181.4, [[0, -9.45, S]], 0.6); hold(k, t, "grab", 0); }
	sch.cass = k;

	// Rhea: guitar change at the rack in the east wing, a few metres from the distro.
	k = [[0, 5.2, -10.9, S, "guitar", 0]];
	t = walk(k, 129, [[10.9, -10.9, 0], [12.3, -10.1]], 2.6); hold(k, t, "reach", 0);
	t = walk(k, 154.5, [[10.9, -10.9, 0], [5.2, -10.9, S]], 2.8); hold(k, t, "guitar", 0);
	sch.rhea = k;

	// Ivy: leaves the riser while her keys keep playing from a track.
	k = [[0, 7.2, -13.6, S, "keys", 0]];
	t = walk(k, T0.ivyLeaves, [[10.9, -13.6, 0], [12.6, -19], [2, -20.6], [2, -23.6], [7.5, -27]], 2.7); hold(k, t, "reach", 1.57);
	t = walk(k, 119, [[4.4, -25.4]], 2); hold(k, t, "stand", 3.6);
	if (flags.juneWarned) {
		t = walk(k, T0.ivyLeavesShop, [[2, -23.6], [2, -20.6], [12.8, -18.6]], 2.8); hold(k, t, "stand", 0.5);   // sees June at her desk, stops dead
		t = walk(k, t + 4.5, [[10.9, -13.6, 0], [7.2, -13.6, S]], 2.6); hold(k, t, "keys", 0);
	} else {
		t = walk(k, T0.ivyLeavesShop, [[2, -23.6], [2, -20.6], [13, -18.8], [18.5, -14.1]], 2.8); hold(k, t, "crouch", 1.57);
		t = walk(k, T0.swapDone, [[12, -13.6], [10.9, -13.6, 0], [7.2, -13.6, S]], 2.8); hold(k, t, "keys", 0);
	}
	sch.ivy = k;

	sch.milo = [[0, 0, -14.1, S + 0.35, "drums", 0]];
	sch.sam = [[0, -5.4, -11.2, S, "guitar", 0]];

	// June: monitor desk beside the distro, until a radio call pulls her across the building.
	k = [[0, 16.3, -11.5, 0, "desk", 0]];
	if (!flags.juneWarned) {
		t = walk(k, T0.juneLeaves, [[15, -17.6], [-15, -18.6], [-14.6, -13]], 3.3); hold(k, t, "stand", 1.2);
		t = walk(k, 163, [[-15, -18.6], [15, -17.6], [16.3, -11.5]], 3.3); hold(k, t, "desk", 0);
	}
	sch.june = k;

	// Dex: phone call in the green room, then front of house to count the room.
	k = [[0, -9, -25.6, 0, "phone", 2.2]];
	t = walk(k, 84, [[-12.3, -23.4], [-12.3, -19], [-15, -17], [-15, -8], [-18.6, -4], [-18.6, 19.5], [2.7, 19.5], [2.7, 16.6]], 2.6); hold(k, t, "stand", 3.14);
	sch.dex = k;

	sch.tobe = [[0, -2.3, 16.5, 0, "desk", 3.14]];
	sch.guardE = [[0, 16.9, -6.9, 0, "stand", 0]];
	sch.guardW = [[0, -16.9, -6.9, 0, "stand", 0]];
	sch.bar = [[0, 14, 28.6, 0, "desk", 3.14]];
	for (const id in sch) for (const f of sch[id]) f[0] *= K;
	for (const id in sch) { const l = sch[id][sch[id].length - 1]; sch[id].push([END, l[1], l[2], l[3], l[4], l[5]]); }
	return sch;
}

// Where is someone at time t? Returns {x, z, y, pose, face, moving}.
export function where(kf, t) {
	let i = 0;
	while (i < kf.length - 2 && kf[i + 1][0] <= t) i++;
	const a = kf[i], b = kf[i + 1];
	if (a[1] === b[1] && a[2] === b[2] && a[3] === b[3]) return { x: a[1], z: a[2], y: a[3], pose: a[4], face: a[5], moving: false };
	const u = Math.min(1, Math.max(0, (t - a[0]) / Math.max(0.001, b[0] - a[0])));
	return { x: a[1] + (b[1] - a[1]) * u, z: a[2] + (b[2] - a[2]) * u, y: a[3] + (b[3] - a[3]) * u, pose: "walk", face: Math.atan2(b[1] - a[1], b[2] - a[2]), moving: true };
}

// ---------- clues ----------
const at = (t) => clock(t);
export const CLUES = {
	death: { who: "cass", title: at(T.death), text: "Cass Calder dies the instant she takes the wired stand mic at centre stage. Before that she sings on a wireless handheld all night and is fine.", means: "The stand mic is the weapon. Find out what powers it." },
	setlist: { who: "cass", title: "The setlist", text: "Taped to the wall: ENCORE, 'Afterlight'. Cass moves to the STAND MIC (wired) for the last chorus. Everyone on the crew knows exactly when she touches it.", means: "Anyone in the band or crew could have planned this." },
	power: { title: "How the power works", text: "June: blue sockets on the distro are isolated, clean power for anything a person touches. Orange sockets are dimmer power. Dirty. You never cross them.", means: "Blue socket = safe. Orange socket = deadly." },
	distroBefore: { title: "Distro, before the blackout", text: "The stand mic's preamp is plugged into a BLUE isolated socket with a normal cable. This is safe.", means: "It is safe now. Come back after the blackout and look again." },
	distroAfter: { title: "Distro, after the blackout", text: "The stand mic's preamp is now on an ORANGE dimmer socket, through a cable flagged with red tape. Its ground pin is snapped off. The stand is live.", means: "PROOF OF THE WEAPON. Someone swapped the cable in the dark. Who?" },
	method: { title: "Not an accident", text: "June: put the preamp on dimmer power through a cable with no ground and whoever holds the mic becomes the path to earth. Nobody does that by mistake.", means: "This is murder, done on purpose with the red-tape cable." },
	cableBefore: { title: "The faulty cable", text: "Tech shop, hook marked FAULTY: one power cable wrapped in red tape. 'NO GROUND. DO NOT USE.' It is hanging here early in the show.", means: "This cable is the murder weapon. Watch who takes it." },
	cableGone: { title: "The hook is empty", text: "The FAULTY hook in the tech shop is empty. The red-tape cable left this room during the second chorus.", means: "PROOF OF THE CABLE. The killer was in the tech shop around " + at(T.cableTaken) + "." },
	sawIvyShop: { who: "ivy", title: "Ivy in the tech shop", text: "You saw Ivy Sol in the tech shop during the second chorus, off stage, taking the red-tape cable off its hook.", means: "PROOF OF THE CABLE. Ivy Sol took the murder weapon." },
	ivyShopTalk: { who: "ivy", title: "\"Keys are on a loop\"", text: "Ivy, in the tech shop while her keyboard part plays on stage: 'I needed a cable. Keys are on a loop for this part.'", means: "PROOF OF THE CABLE. Ivy admits she left the stage to get a cable." },
	fohKeys: { who: "ivy", title: "KEYS: PLAYBACK", text: "The front-of-house console shows the KEYS channel fed from PLAYBACK from " + at(T.ivyLeaves) + " until the end of the blackout. Nobody is playing them. The riser is empty.", means: "Ivy was NOT at her keyboard. She has no alibi." },
	radio: { who: "ivy", title: "The radio call", text: "June's log: " + at(T.radioCall) + ", CH3 to MON, 'Cass's pack is dead, stage right, now.' Channel 3 is the keys riser handset. Ivy's.", means: "Ivy made a fake call to get June away from the distro." },
	juneAway: { who: "june", title: "June's desk was empty", text: "June left the monitor desk, and the distro next to it, from " + at(T.juneLeaves) + " until after the blackout, for a pack that turned out to be fine. Someone wanted her gone.", means: "June was tricked. She is not the killer." },
	wingcam: { who: "ivy", title: "Wing camera, " + at(T.swapStart), text: "Infrared, east wing: a figure crouched at the distro in white sneakers. Rhea Vance is at the guitar rack with her back to it, in boots.", means: "PROOF OF WHO. White sneakers = Ivy Sol. Rhea is cleared." },
	whiteShoes: { who: "rhea", title: "White shoes", text: "Rhea: someone went past her in the dark toward the power rack, light on their feet, white shoes. Crew wear black boots. Ivy Sol is the only one on this stage in white sneakers.", means: "PROOF OF WHO. Only Ivy wears white shoes." },
	sawIvyDistro: { who: "ivy", title: "Ivy at the distro", text: "You watched Ivy Sol crouch at the distro in the blackout and move the stand mic's preamp to an orange socket with the red-tape cable.", means: "PROOF OF WHO. You saw Ivy Sol do it." },
	letter: { who: "ivy", title: "The letter", text: "Green room, from the label: Cass's solo deal is signed. Publishing on 'Afterlight' is reassigned from I. Sol to C. Calder. Ivy wrote the song Cass is leaving with.", means: "MOTIVE. Cass is taking the song Ivy wrote." },
	cassIvy: { who: "ivy", title: "\"Ivy just smiled\"", text: "Cass, on telling the band she is going solo: 'Rhea screamed. Milo cried. Ivy just smiled and said okay. That's the one that scared me.'", means: "Ivy hid how angry she was." },
	insurance: { who: "dex", title: "Key-person policy", text: "Production office: a two million policy on Cass Calder, payable to Marlow Management.", means: "Dex has a money motive. Check where he was in the blackout." },
	dexCall: { who: "dex", title: "Dex on the phone", text: "'The policy's two million on Cass. I'm not saying I want to use it. I'm saying if she walks, the tour's dead and so am I.'", means: "Dex sounds guilty, but talk is not proof." },
	dexAlibi: { who: "dex", title: "Dex at front of house", text: "Dex reaches front of house at " + at(111 * K) + " and stands next to Tobe through the whole blackout. He never goes near the east wing.", means: "Dex is CLEARED. He was nowhere near the distro." },
	rheaMotive: { who: "rhea", title: "Rhea's grudge", text: "Rhea: 'She's going solo after tonight. Am I angry? Yes. Angry enough to play the best show of my life out of spite.'", means: "Rhea is angry, but she wears boots, not white shoes." },
	tobeAlibi: { who: "tobe", title: "Tobe never leaves", text: "Tobe was told this morning it's his last show. He has a grudge and a desk he has not left since doors. The lights never miss a cue.", means: "Tobe is CLEARED. He never left the lighting desk." },
};

// The three things a case needs. Any two are enough to name Ivy.
export const proof = (c) => ({ weapon: !!(c.distroAfter || c.method), cable: !!(c.cableGone || c.sawIvyShop || c.ivyShopTalk), who: !!(c.sawIvyDistro || c.wingcam || c.whiteShoes || (c.fohKeys && c.radio)) });

export const SUSPECTS = ["ivy", "rhea", "dex", "june", "tobe", "milo"];
export const METHODS = [["cable", "Put the stand mic on dirty power with a faulty cable"], ["pyro", "Rigged the pyro under the stand"], ["water", "Poisoned the water in the west wing"]];

export function judge(s, who, how) {
	const c = s.clues, p = proof(c), have = p.weapon + p.cable + p.who;
	if (how !== "cable") return { ok: false, say: "That doesn't fit how she dies. She is fine until the moment she touches the stand mic. The answer is the faulty cable." };
	if (who === "dex") return { ok: false, say: c.dexAlibi ? "Dex is at front of house for the whole blackout. You stood next to him. Not him." : "Not Dex. Motive isn't opportunity: he is at front of house during the blackout." };
	if (who === "tobe") return { ok: false, say: "Not Tobe. The lights hit every cue all night. His hands never left the desk." };
	if (who === "milo") return { ok: false, say: "Not Milo. He is behind the kit, in front of four thousand people, the whole time." };
	if (who === "june") return { ok: false, say: "Not June. She was on the other side of the building when it happened, because somebody sent her there with a fake radio call." };
	if (who === "rhea") return { ok: false, say: "Not Rhea. She was close, but with her back turned, in black boots. The figure at the distro wore white shoes." };
	if (have < 2) return { ok: false, say: "Right name, but you need a little more. Get any two of these: " + (p.weapon ? "" : "look at the power distro in the east wing after the blackout; ") + (p.cable ? "" : "check the cable hooks in the tech shop late in the song; ") + (p.who ? "" : "follow Ivy when she leaves the stage, or ask Rhea in the east wing during the blackout; ") + "then come back." };
	return { ok: true, say: "It holds. Ivy Sol left the riser while a track played her part, took the faulty cable, cleared June out with a fake radio call, and crossed the stand mic onto dimmer power in the dark. Now stop her: the gold marker shows you how." };
}

// ---------- conversations ----------
// talk(id, s, t) -> { line, options: [{ text, reply, clue, flag }] } or null if they can't talk now.
export function talk(id, s, t, pos) {
	const c = s.clues, f = s.flags;
	const onStage = pos.y > 0.5;
	if (["cass", "rhea", "ivy", "milo", "sam"].includes(id) && onStage) return null;
	switch (id) {
		case "june": {
			if (pos.x < 0) return { line: "Pack's fine. Battery's full. Somebody on channel 3 just wasted my time.", give: "juneAway", options: [
				{ text: "Who's on channel 3?", reply: "Keys riser. That's Ivy's handset. But she's playing right now, so someone borrowed it.", clue: "radio" }] };
			const o = [{ text: "What's the box on the wall?", reply: "Power distro. Blue sockets are isolated, clean power, for anything a human touches. Orange is dimmer power. Dirty. You never cross them.", clue: "power" }];
			if (c.distroAfter) o.push({ text: "Could someone make the stand mic live?", reply: "Put its preamp on a dimmer circuit through a cable with no ground. Then whoever holds the mic and touches anything else metal is the ground. That is not a mistake you make by accident.", clue: "method" });
			if (s.solved && !f.juneWarned && t < T.juneLeaves) o.push({ text: "In a minute you'll get a radio call about Cass's pack. It's Ivy. Don't leave this desk.", reply: "Ivy. With the red cable. ...Fine. I'm not moving. If you're wrong you are buying my drinks for a year.", flag: "juneWarned" });
			else if (!s.solved && s.loop > 1 && t < T.juneLeaves) o.push({ text: "Don't leave your desk tonight.", reply: "I don't know you. If Cass's pack dies mid-show and I'm not there, that's my job. Bring me a reason." });
			return { line: f.juneWarned ? "I'm here. I'm watching the rack. Go." : "June Park. Monitors. If you're not bleeding, make it quick.", options: o };
		}
		case "rhea": {
			const o = [{ text: "Are you and Cass okay?", reply: "She's going solo after tonight. Told us on the bus like she was reading the weather. Am I angry? Yes. Angry enough to play the best show of my life out of spite.", clue: "rheaMotive" }];
			if (t > T.swapStart - 3) o.push({ text: "Did anyone just come past you?", reply: "Someone went by in the dark, toward the power rack. Light on their feet. White shoes. Crew wear black boots.", clue: "whiteShoes" });
			return { line: "Guitar change. Thirty seconds. Talk.", options: o };
		}
		case "cass": {
			const o = [{ text: "Is it true you're leaving the band?", reply: "After tonight. I told them last week. Rhea screamed. Milo cried. Ivy just smiled and said okay. That's the one that scared me.", clue: "cassIvy" }];
			if (s.solved && !f.cassWarned) o.push({ text: "Don't touch the stand mic. Stay on the handheld.", reply: "The stand is the whole encore. ...You're not joking. Okay. Handheld. You'd better explain this after.", flag: "cassWarned" });
			else if (c.death && !s.solved) o.push({ text: "Don't touch the stand mic.", reply: "Who are you? It's the encore. I've done it two hundred times. Go get some water, you look pale." });
			return { line: "Hi. You're new. Is it loud enough out there?", options: o };
		}
		case "ivy": {
			if (pos.x > 10) return { line: "(She freezes, then keeps her back to you.) Lighting asked me to check a breaker. Go away.", options: [] };
			if (s.solved) return { line: "...You can't know that. Nobody was back here.", options: [] };
			return { line: "Crew only back\u2014 oh. You are crew. I needed a cable. Keys are on a loop for this part. Go watch the show.", give: "ivyShopTalk", options: [
				{ text: "Why that cable? It says faulty.", reply: "It's for a lamp. Does it matter? Excuse me." }] };
		}
		case "tobe": return { line: "Tobe. Lights. Don't touch anything that glows.", options: [
			{ text: "I heard tonight's your last show.", reply: "Dex told me this morning. Budget. So yes, I've got a grudge. And no, I haven't left this desk since doors. This show does not run without my hands.", clue: "tobeAlibi" },
			{ text: "Can you see the wings from here?", reply: "Wing cam. Infrared. In the blackout it's the only thing I can see. Look at monitor two during the blackout, around " + at(T.swapStart) + ", if you want to see a ghost." }] };
		case "dex": {
			if (pos.z < -20) return { line: "(He covers the phone.) I'm on a call. Later.", options: [] };
			const o = [{ text: "Where were you during the blackout?", reply: "Right here. I count the room every night at the bridge. Ask Tobe.", clue: t > T.bridge + 2 ? "dexAlibi" : undefined }];
			if (c.insurance || c.dexCall) o.push({ text: "Two million on Cass?", reply: "Every tour carries key-person cover. If I wanted money I'd keep her alive and on the road. Dead singers sell one tribute album. Live ones sell tickets." });
			return { line: "Dex Marlow. I manage this circus.", options: o };
		}
		case "guardE": case "guardW": return { line: "Crew pass. Go ahead.", options: [] };
		case "bar": return { line: "Water's free for crew. Everything else you can't afford on what Dex pays.", options: [] };
	}
	return null;
}

// Things said out loud that you overhear if you are close enough. [from, to, who, text, clue]
export const OVERHEARD = [
	[2, 13, "dex", "Dex, on the phone: \"No. Listen. The policy's two million on Cass. Key person.\"", null],
	[13.5, 25, "dex", "\"I'm not saying I want to use it. I'm saying if she walks, the tour's dead and so am I.\"", "dexCall"],
	[26, 40, "dex", "\"She told them last week. Solo. Yes, with the label's blessing. Yes, I'm handling it.\"", null],
	[T.radioCall, T.radioCall + 4, "june", "June's radio: \"Monitors, channel 3. Cass's pack is dead. Stage right. Now.\"", null],
];

export function objective(s) {
	const c = s.clues, p = proof(c);
	if (s.flags.fixed || s.flags.juneWarned || s.flags.cassWarned) return "It's done. Watch the encore.";
	if (s.solved) return "You know it was Ivy. Now stop her. Follow the gold marker.";
	if (p.weapon + p.cable + p.who >= 2) return "You have enough. Press Tab, open Make your case, and name Ivy Sol and the faulty cable.";
	return "Find out who makes the stand mic deadly. Follow the gold marker.";
}
