// The show, synthesised live. No samples: every drum, chord and scream is built from oscillators and noise.
// The song is scheduled from the loop clock, so the music and the timeline can never drift apart.
import { T } from "./story.js";

const STEP = 0.125;                                         // a sixteenth at 120 bpm
const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
const CH = [[45, [57, 60, 64]], [41, [53, 57, 60]], [48, [55, 60, 64]], [43, [55, 59, 62]]];   // Am F C G
const VERSE = [[0, 69], [3, 72], [6, 72], [8, 74], [11, 72], [14, 69]], CHOR = [[0, 76], [6, 79], [8, 81], [12, 79]], CHOR2 = [[0, 76], [4, 74], [8, 72], [12, 74]];

export class ShowAudio {
	constructor() { this.ctx = null; this.step = 0; this.muffle = 18000; this.pan = 0; this.vol = 1; this.duck = 1; this.talkGain = null; }
	init() {
		if (this.ctx) return;
		const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
		const ctx = this.ctx = new C();
		this.master = ctx.createGain(); this.master.gain.value = 0.7;
		const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 5; this.master.connect(comp); comp.connect(ctx.destination);
		this.lp = ctx.createBiquadFilter(); this.lp.type = "lowpass"; this.lp.frequency.value = 18000;
		this.panner = ctx.createStereoPanner ? ctx.createStereoPanner() : ctx.createGain();
		this.music = ctx.createGain(); this.music.gain.value = 0.9; this.music.connect(this.lp); this.lp.connect(this.panner); this.panner.connect(this.master);
		// arena reverb from a generated impulse
		const len = ctx.sampleRate * 2.4, ir = ctx.createBuffer(2, len, ctx.sampleRate);
		for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); }
		const rev = ctx.createConvolver(); rev.buffer = ir; const wet = ctx.createGain(); wet.gain.value = 0.22; this.music.connect(rev); rev.connect(wet); wet.connect(this.lp);
		// guitar bus with distortion
		this.gtr = ctx.createGain(); const ws = ctx.createWaveShaper(), curve = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const x = i / 512 - 1; curve[i] = Math.tanh(x * 6); } ws.curve = curve;
		const glp = ctx.createBiquadFilter(); glp.type = "lowpass"; glp.frequency.value = 3200; this.gtr.connect(ws); ws.connect(glp); const gg = ctx.createGain(); gg.gain.value = 0.16; glp.connect(gg); gg.connect(this.music);
		// noise source for drums and crowd
		const nb = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1; this.noiseBuf = nb;
		const cs = ctx.createBufferSource(); cs.buffer = nb; cs.loop = true; const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 900; bp.Q.value = 0.5;
		this.crowd = ctx.createGain(); this.crowd.gain.value = 0; this.crowdLp = ctx.createBiquadFilter(); this.crowdLp.type = "lowpass"; this.crowdLp.frequency.value = 9000;
		cs.connect(bp); bp.connect(this.crowd); this.crowd.connect(this.crowdLp); this.crowdLp.connect(this.master); cs.start();
	}
	resume() { if (this.ctx && this.ctx.state === "suspended") this.ctx.resume().catch(() => {}); }
	pause() { if (this.ctx && this.ctx.state === "running") this.ctx.suspend().catch(() => {}); }
	seek(t) { this.step = Math.ceil(t / STEP); this.deadDone = false; }

	tone(type, freq, at, dur, gain, o = {}) {
		const c = this.ctx, osc = c.createOscillator(), g = c.createGain();
		osc.type = type; osc.frequency.setValueAtTime(freq, at); if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, at + dur);
		if (o.detune) osc.detune.value = o.detune;
		g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(gain, at + (o.attack || 0.005)); g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
		let out = g;
		if (o.cut) { const f = c.createBiquadFilter(); f.type = o.ftype || "lowpass"; f.frequency.setValueAtTime(o.cut, at); if (o.cutTo) f.frequency.exponentialRampToValueAtTime(o.cutTo, at + dur); f.Q.value = o.q || 1; g.connect(f); out = f; }
		osc.connect(g); out.connect(o.bus || this.music); osc.start(at); osc.stop(at + dur + 0.02);
	}
	noise(at, dur, gain, o = {}) {
		const c = this.ctx, s = c.createBufferSource(), g = c.createGain(), f = c.createBiquadFilter();
		s.buffer = this.noiseBuf; s.loop = true; f.type = o.type || "highpass"; f.frequency.setValueAtTime(o.freq || 6000, at); if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, at + dur); f.Q.value = o.q || 0.7;
		g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(gain, at + (o.attack || 0.003)); g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
		s.connect(f); f.connect(g); g.connect(o.bus || this.music); s.start(at, Math.random()); s.stop(at + dur + 0.02);
	}
	kick(at, g = 1) { this.tone("sine", 150, at, 0.32, 0.95 * g, { to: 42 }); this.noise(at, 0.02, 0.25 * g, { freq: 3000 }); }
	snare(at, g = 1) { this.noise(at, 0.2, 0.5 * g, { type: "bandpass", freq: 2200, q: 0.6 }); this.tone("triangle", 210, at, 0.12, 0.3 * g, { to: 150 }); }
	hat(at, g = 1, open) { this.noise(at, open ? 0.22 : 0.045, 0.16 * g, { freq: 8500 }); }

	// f: { vocal, guitar, dead, saved }
	playStep(n, at, f) {
		const bar = Math.floor(n / 16), s = n % 16, t = n * STEP;
		const sec = t < T.verse1 ? "intro" : t < T.chorus1 ? "verse" : t < T.verse2 ? "chorus" : t < T.chorus2 ? "verse" : t < T.bridge ? "chorus" : t < T.build ? "bridge" : t < T.final ? "build" : "final";
		const [root, chord] = CH[bar % 4], big = sec === "chorus" || sec === "final";
		// drums
		if (sec === "intro") { if (bar >= 4 && (s === 0 || s === 8)) this.kick(at, 0.8); if (bar >= 2 && s % 4 === 2) this.hat(at, 0.6); }
		if (sec === "verse") { if (s === 0 || s === 6 || s === 8) this.kick(at); if (s === 4 || s === 12) this.snare(at, 0.85); if (s % 2 === 0) this.hat(at, 0.7); }
		if (big) { if (s % 4 === 0) this.kick(at, 1.1); if (s === 4 || s === 12) { this.snare(at); this.noise(at, 0.09, 0.3, { type: "bandpass", freq: 1300, q: 1.2 }); } this.hat(at, s % 4 === 2 ? 1 : 0.5, s % 4 === 2); if (s === 0 && bar % 8 === 0) this.noise(at, 1.6, 0.35, { freq: 5000 }); }
		if (sec === "bridge") { if (s === 0 || s === 3) this.tone("sine", 70, at, 0.3, 0.5, { to: 40 }); }
		if (sec === "build") { const k = (t - T.build) / (T.final - T.build), every = k < 0.5 ? 4 : k < 0.8 ? 2 : 1; if (s % every === 0) this.snare(at, 0.4 + k * 0.6); if (s % 4 === 0) this.kick(at, 0.9); if (s === 0 && bar % 4 === 0) this.noise(at, 8, 0.22, { type: "bandpass", freq: 400, to: 9000, q: 2, attack: 6 }); }
		// bass
		if (sec === "verse" && s % 2 === 0) this.tone("sawtooth", mtof(root - 12), at, 0.22, 0.42, { cut: 500, cutTo: 120 });
		if (big) this.tone("sawtooth", mtof(root - 12), at, 0.13, 0.4, { cut: 900, cutTo: 200 });
		if ((sec === "bridge" || sec === "intro") && s === 0) this.tone("sine", mtof(root - 12), at, 1.9, 0.4, { attack: 0.2 });
		// keys: this part never stops, even when nobody is at the keyboard
		{ const note = chord[[0, 1, 2, 1][s % 4]] + (s % 8 < 4 ? 12 : 24); this.tone("square", mtof(note), at, 0.16, sec === "bridge" ? 0.1 : big ? 0.075 : 0.06, { cut: sec === "bridge" ? 1800 : 3800 }); }
		// pad
		if (s === 0 && (big || sec === "bridge" || sec === "build")) for (const m of chord) { this.tone("sawtooth", mtof(m), at, 2.05, 0.05, { attack: 0.35, cut: 1500, detune: 7 }); this.tone("sawtooth", mtof(m), at, 2.05, 0.05, { attack: 0.35, cut: 1500, detune: -7 }); }
		// guitar, only while Rhea is on stage
		if (f.guitar) {
			if (big && (s === 0 || s === 6 || s === 10)) for (const iv of [0, 7, 12]) this.tone("sawtooth", mtof(root + iv), at, s === 10 ? 0.7 : 0.55, 0.5, { bus: this.gtr });
			if (sec === "verse" && s % 2 === 0) this.tone("sawtooth", mtof(root), at, 0.09, 0.35, { bus: this.gtr });
		}
		// vocal, only while Cass is on stage and alive
		if (f.vocal && (sec === "verse" || big)) {
			const pat = sec === "verse" ? VERSE : bar % 2 ? CHOR2 : CHOR;
			for (const [st, m] of pat) if (st === s) { const d = sec === "verse" ? 0.34 : 0.7, fr = mtof(m); for (const [fc, q, g] of [[800, 5, 0.5], [1250, 6, 0.32], [2700, 8, 0.2]]) this.tone("sawtooth", fr, at, d, g * 0.42, { attack: 0.04, cut: fc, ftype: "bandpass", q }); }
		}
		// crowd swells at the top of every section
		if (s === 0 && [T.verse1, T.chorus1, T.verse2, T.chorus2, T.final].some((x) => Math.abs(x - t) < 0.01)) this.cheer(at, 1);
		if (f.saved && s === 0 && t > T.death && bar % 4 === 0) this.cheer(at, 1.3);
	}
	cheer(at, k) { this.noise(at, 3.2, 0.5 * k, { type: "bandpass", freq: 1500, to: 900, q: 0.5, attack: 0.5, bus: this.crowdLp }); }

	// Called every frame with the loop time.
	update(t, f, zone) {
		if (!this.ctx || this.ctx.state !== "running") return;
		const now = this.ctx.currentTime;
		if (f.dead) { if (!this.deadDone) { this.deadDone = true; this.deathSound(now); } }
		else while (this.step * STEP < t + 0.14) { const st = this.step * STEP; if (st >= t - 0.05) this.playStep(this.step, now + Math.max(0, st - t), f); this.step++; }
		// how the room sounds from where you stand
		const cut = { hall: 18000, stage: 18000, wingE: 5200, wingW: 5200, corridor: 900, green: 420, shop: 420, office: 380 }[zone] || 18000;
		const lvl = { hall: 1, wingE: 0.8, wingW: 0.8, corridor: 0.5, green: 0.32, shop: 0.32, office: 0.3 }[zone] || 1;
		this.lp.frequency.setTargetAtTime(cut, now, 0.12); this.music.gain.setTargetAtTime(0.9 * lvl * (f.dead ? 0 : 1) * this.duck, now, 0.1);
		if (this.panner.pan) this.panner.pan.setTargetAtTime(this.pan, now, 0.08);
		this.crowdLp.frequency.setTargetAtTime(Math.min(9000, cut), now, 0.12);
		const bridge = t >= T.bridge && t < T.build;
		this.crowd.gain.setTargetAtTime((f.dead ? 0.5 : bridge ? 0.09 : t > T.final ? 0.26 : 0.17) * lvl * (0.5 + this.duck * 0.5), now, 0.3);
	}
	deathSound(at) {
		this.noise(at, 0.5, 1.0, { type: "bandpass", freq: 2400, q: 0.4, bus: this.master });
		this.tone("sawtooth", 55, at, 0.7, 0.9, { bus: this.master, cut: 400 });
		this.tone("sine", 2900, at + 0.1, 2.6, 0.3, { to: 3500, bus: this.master, attack: 0.3 });
		this.noise(at + 0.5, 5, 0.9, { type: "bandpass", freq: 1900, to: 1200, q: 0.6, attack: 0.8, bus: this.master });
	}
	// Where you are and which way you face, so voices come from the right place.
	listen(x, y, z, yaw) {
		if (!this.ctx) return; const L = this.ctx.listener, fx = -Math.sin(yaw), fz = -Math.cos(yaw);
		if (L.positionX) { L.positionX.value = x; L.positionY.value = y; L.positionZ.value = z; L.forwardX.value = fx; L.forwardY.value = 0; L.forwardZ.value = fz; L.upX.value = 0; L.upY.value = 1; L.upZ.value = 0; }
		else if (L.setPosition) { L.setPosition(x, y, z); L.setOrientation(fx, 0, fz, 0, 1, 0); }
	}
	// A wordless voice: one short vowel per syllable, shaped by formants, placed in 3D where the speaker stands. Returns its length in seconds.
	babble(text, x, z, f0 = 140, rate = 1, vol = 1) {
		if (!this.ctx || this.ctx.state !== "running") return 0.4 + text.length * 0.05;
		this.hush();
		const c = this.ctx, pan = c.createPanner(), out = c.createGain();
		pan.panningModel = "HRTF"; pan.distanceModel = "inverse"; pan.refDistance = 1.6; pan.rolloffFactor = 1.1;
		if (pan.positionX) { pan.positionX.value = x; pan.positionY.value = 1.65; pan.positionZ.value = z; } else pan.setPosition(x, 1.65, z);
		out.gain.value = 0.85 * vol; out.connect(pan); pan.connect(this.master); this.talkGain = out;
		const F = { a: [820, 1250], e: [520, 1850], i: [320, 2300], o: [500, 900], u: [360, 820], y: [330, 2100] };
		let at = c.currentTime + 0.04, n = 0; const step = 0.15 / rate, words = text.split(" ");
		for (const w of words) {
			const syl = w.toLowerCase().match(/[aeiouy]+/g) || [], end = /[.?!]$/.test(w), ask = /\?$/.test(w);
			syl.forEach((v, k) => {
				const fm = F[v[0]] || F.a, last = end && k === syl.length - 1, f = f0 * (1 + Math.sin(n * 1.7) * 0.07 + (last ? (ask ? 0.16 : -0.14) : 0)), d = step * (last ? 1.5 : 1) * 0.92;
				for (const [fc, g] of [[fm[0], 0.55], [fm[1], 0.3], [2900, 0.08]]) this.tone("sawtooth", f, at, d, g, { attack: 0.012, cut: fc, ftype: "bandpass", q: 7, bus: out, to: f * (last && !ask ? 0.9 : 1.02) });
				at += step * (last ? 1.5 : 1); n++;
			});
			at += step * (end ? 2.6 : /,$/.test(w) ? 1.4 : 0.35);
		}
		return at - c.currentTime;
	}
	hush() { if (this.talkGain && this.ctx) { try { this.talkGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.02); } catch (e) {} this.talkGain = null; } }
	ui(freq = 880, dur = 0.09, g = 0.12) { if (this.ctx && this.ctx.state === "running") this.tone("sine", freq, this.ctx.currentTime, dur, g, { bus: this.master }); }
}
