// Voices. Each person speaks their lines aloud from where they stand.
// With the browser's speech engine available they say the actual words, each in their own voice; without it they fall back to
// a synthesised murmur that is placed in 3D at the speaker, so either way the sound belongs to the person you are facing.
const WHO = {
	cass: ["f", 1.15, 1.0], rhea: ["f", 0.8, 1.08], ivy: ["f", 1.35, 0.94], june: ["f", 0.95, 1.18], bar: ["f", 1.1, 1.02],
	milo: ["m", 0.7, 0.95], sam: ["m", 1.0, 1.0], tobe: ["m", 0.9, 0.96], dex: ["m", 1.08, 1.16], guardE: ["m", 0.55, 0.9], guardW: ["m", 0.75, 0.92], radio: ["m", 0.85, 1.15],
};
const FEM = /female|samantha|victoria|karen|moira|tessa|fiona|zira|susan|hazel|aria|jenny|sonia|libby|allison|ava|serena|catherine|kate|nicky|zoe|emma|michelle|flo\b|sandy|shelley|kathy|google us english/i;
const MALE = /male|daniel|alex|david|mark|george|guy|ryan|tom\b|oliver|aaron|arthur|gordon|rishi|james|eddy|reed|rocko/i;
const NOVELTY = /albert|bad news|bahh|bells|boing|bubbles|cellos|fred|good news|jester|junior|organ|ralph|superstar|trinoids|whisper|wobble|zarvox|grandma|grandpa|deranged|hysterical|pipe/i;
const ORDER = { f: ["cass", "rhea", "ivy", "june", "bar"], m: ["tobe", "dex", "milo", "sam", "guardE", "guardW", "radio"] };
const clean = (text) => text.replace(/\([^)]*\)/g, " ").replace(/[—–]/g, ", ").replace(/\.\.\./g, ", ").replace(/["“”]/g, "").replace(/\s+/g, " ").trim();

export class Voices {
	constructor(audio) {
		this.audio = audio; this.synth = typeof speechSynthesis !== "undefined" ? speechSynthesis : null; this.tts = !!this.synth; this.fails = 0;
		this.list = []; this.cur = null; this.seq = 0; this.on = true;
		const load = () => { try { this.list = this.synth.getVoices().filter((v) => /^en/i.test(v.lang)); } catch (e) { this.list = []; } };
		if (this.synth) { load(); try { this.synth.addEventListener("voiceschanged", load); } catch (e) {} }
	}
	voiceFor(id) {
		const [g] = WHO[id] || WHO.sam, L = this.list.filter((v) => !NOVELTY.test(v.name)); if (!L.length) return null;
		const local = L.filter((v) => v.localService), pool = local.length ? local : L;
		const fem = pool.filter((v) => FEM.test(v.name) && !/\bmale/i.test(v.name.replace(/female/i, ""))), male = pool.filter((v) => !FEM.test(v.name) && MALE.test(v.name));
		const mine = g === "f" ? fem : male; if (!mine.length) return { v: (g === "f" ? male : fem)[0] || pool[0], match: false };
		const i = Math.max(0, ORDER[g].indexOf(id));                         // each person gets their own voice while there are enough to go round
		return { v: mine[i % mine.length], match: true };
	}
	// Speak a line as this person. o: { x, z: where they stand, dist: how far away you are, quiet: an overheard line }
	say(id, text, o = {}) {
		this.stop(); if (!this.on) return;
		const line = clean(text); if (!line) return;
		const [g, pitch, rate] = WHO[id] || WHO.sam, my = ++this.seq, est = 0.5 + line.length * 0.062 / rate;
		const vol = Math.max(0.3, Math.min(1, 1.12 - (o.dist || 0) / 8)) * (o.quiet ? 0.85 : 1);
		this.cur = { id, until: performance.now() + est * 1000, x: o.x, z: o.z, started: false };
		const murmur = () => { if (this.seq !== my) return; const d = this.audio.babble(line, o.x || 0, o.z || 0, (g === "f" ? 205 : 118) * (0.75 + pitch * 0.25), rate, vol); this.cur = { id, until: performance.now() + d * 1000, x: o.x, z: o.z, started: true }; };
		if (!this.tts) return murmur();
		try {
			const u = new SpeechSynthesisUtterance(line), pick = this.voiceFor(id);
			if (pick) { u.voice = pick.v; u.lang = pick.v.lang; } else u.lang = "en-US";
			u.pitch = Math.max(0.1, Math.min(2, pick && pick.match ? 0.55 + pitch * 0.45 : g === "f" ? 0.9 + pitch * 0.5 : pitch * 0.72)); u.rate = rate; u.volume = vol;
			const fail = () => { if (this.seq !== my || (this.cur && this.cur.started)) return; if (++this.fails >= 2) this.tts = false; try { this.synth.cancel(); } catch (e) {} murmur(); };
			u.onstart = () => { if (this.seq === my && this.cur) { this.cur.started = true; this.cur.until = performance.now() + (est + 3) * 1000; this.fails = 0; } };
			u.onend = () => { if (this.seq === my) this.cur = null; };
			u.onerror = (e) => { if (e.error !== "interrupted" && e.error !== "canceled") fail(); };
			this.synth.speak(u); this.utter = u;
			setTimeout(() => { if (this.seq === my && this.cur && !this.cur.started) fail(); }, 1600);     // the engine never started: murmur instead
		} catch (e) { this.tts = false; murmur(); }
	}
	stop() { this.seq++; this.cur = null; try { if (this.synth && (this.synth.speaking || this.synth.pending)) this.synth.cancel(); } catch (e) {} this.audio.hush(); }
	speaking(id) { const c = this.cur; if (!c) return false; if (performance.now() > c.until) { this.cur = null; return false; } return id === undefined || c.id === id; }
}
