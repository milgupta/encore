// ENCORE: game loop, player, interaction, notebook, endings.
import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { buildWorld, WALLS, zoneAt, inCrowd } from "./world.js";
import { makePerson, giveProp, animate, nameTag } from "./people.js";
import { ShowAudio } from "./audio.js";
import { T, PEOPLE, CLUES, SUSPECTS, METHODS, OVERHEARD, buildSchedules, where, talk, judge, objective, sectionAt, clock } from "./story.js";

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
let quality = params.get("q") || "high";

// ---------- renderer ----------
const canvas = $("view");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x020203); scene.fog = new THREE.FogExp2(0x05060c, 0.02);
const camera = new THREE.PerspectiveCamera(72, 1, 0.08, 120); camera.rotation.order = "YXZ"; scene.add(camera);
const torch = new THREE.SpotLight(0xfff2dc, 0, 16, 0.42, 0.6, 1.4); camera.add(torch); torch.position.set(0.15, -0.1, 0); camera.add(torch.target); torch.target.position.set(0, 0, -1);
const fill = new THREE.PointLight(0xfff1e2, 2.4, 5.5, 1.6); camera.add(fill);   // a little bounce so faces near you are readable in every room
const world = buildWorld(scene, quality);
let composer = null, bloom = null;
function setupPost() {
	composer = null;
	if (quality === "low") return;
	composer = new EffectComposer(renderer);
	composer.addPass(new RenderPass(scene, camera));
	bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.5, 0.5, 0.92); composer.addPass(bloom);
	composer.addPass(new OutputPass());
}
function resize() {
	const pr = Math.min(devicePixelRatio || 1, quality === "low" ? 1 : 1.5);
	renderer.setPixelRatio(pr); renderer.setSize(innerWidth, innerHeight, false);
	camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
	if (composer) { composer.setPixelRatio(pr); composer.setSize(innerWidth, innerHeight); }
}
setupPost(); addEventListener("resize", resize); resize();

// ---------- state ----------
const audio = new ShowAudio();
const s = { loop: 1, clues: {}, order: [], flags: {}, solved: false, saved: 0 };
try { const sv = JSON.parse(localStorage.getItem("encore-save") || "null"); if (sv) { s.loop = sv.loop || 1; s.solved = !!sv.solved; s.saved = sv.saved || 0; for (const id of sv.order || []) if (CLUES[id]) { s.clues[id] = true; s.order.push(id); } } } catch (e) {}
const save = () => { try { localStorage.setItem("encore-save", JSON.stringify({ loop: s.loop, solved: s.solved, order: s.order, saved: s.saved })); } catch (e) {} };
let mode = "title", t = 0, dead = false, zap = 0, bookOpen = false, sch = buildSchedules(s.flags), torchOn = false, endShown = false;
const player = { x: 0, z: 21, yaw: 0, pitch: 0 };
const keys = {};
const prevented = () => s.flags.fixed || s.flags.juneWarned || s.flags.cassWarned;
const swapped = () => !s.flags.juneWarned && !s.flags.fixed && t >= T.swapDone - 0.4;

// ---------- people ----------
const folk = {};
for (const id in PEOPLE) {
	const P = makePerson(PEOPLE[id].look); P.id = id; scene.add(P.g);
	if (PEOPLE[id].role || id === "bar") { P.tag = nameTag(PEOPLE[id].name, PEOPLE[id].role); P.g.add(P.tag); }
	folk[id] = P;
}
giveProp(folk.cass, "mic"); giveProp(folk.rhea, "guitar"); giveProp(folk.sam, "bass"); giveProp(folk.milo, "sticks"); giveProp(folk.dex, "phone"); giveProp(folk.ivy, "cable"); giveProp(folk.guardE, "clipboard");

// ---------- things you can examine ----------
const THINGS = [
	{ id: "distro", x: 19.25, z: -14.1, name: "the power distro", use() {
		if (s.flags.fixed) return { who: "Power distro", line: "Blue socket. Normal cable. You put it back yourself." };
		if (swapped()) return { who: "Power distro", line: CLUES.distroAfter.text, give: "distroAfter", options: t < T.death ? [{ text: "Pull the red-tape cable. Put the preamp back on blue.", reply: "Done. The stand mic is on clean power again. Whoever did this doesn't know.", flag: "fixed" }] : [] };
		return { who: "Power distro", line: CLUES.distroBefore.text + (s.flags.juneWarned ? " June hasn't taken her eyes off it." : ""), give: "distroBefore" };
	} },
	{ id: "radio", x: 17.25, z: -9.95, name: "June's radio log", use() { return t >= T.radioCall ? { who: "Radio log", line: CLUES.radio.text, give: "radio" } : { who: "Radio log", line: "Doors, line check, show call. Nothing since the band walked on." }; } },
	{ id: "rack", x: 8.55, z: -27, name: "the cable hooks", use() { return t < T.cableTaken ? { who: "Tech shop", line: CLUES.cableBefore.text, give: "cableBefore" } : { who: "Tech shop", line: CLUES.cableGone.text, give: "cableGone" }; } },
	{ id: "letter", x: -19.5, z: -26.2, name: "a letter on the dressing table", use() { return { who: "Letter", line: CLUES.letter.text, give: "letter" }; } },
	{ id: "folder", x: 15.6, z: -27.6, name: "the blue folder", use() { return { who: "Production office", line: CLUES.insurance.text, give: "insurance" }; } },
	{ id: "setlist", x: -10.3, z: -9.6, name: "the setlist", use() { return { who: "Setlist", line: CLUES.setlist.text, give: "setlist" }; } },
	{ id: "console", x: 1.4, z: 14.6, reach: 3.2, name: "the sound console", use() { return t >= T.ivyLeaves && t < T.build ? { who: "Sound console", line: CLUES.fohKeys.text, give: "fohKeys" } : { who: "Sound console", line: "Channel strip, KEYS: source LIVE. The meters dance with her hands." }; } },
	{ id: "wingcam", x: -0.75, z: 14.4, reach: 3.2, name: "the wing camera", use() {
		if (!s.flags.juneWarned && t >= T.swapStart - 0.5 && t <= T.swapDone + 0.5) return { who: "Wing cam 2 · infrared", line: CLUES.wingcam.text, give: "wingcam" };
		const j = where(sch.june, t);
		return { who: "Wing cam 2", line: t >= T.bridge && t < T.build ? (j.x > 10 ? "Infrared. June Park at the monitor desk, arms folded, staring at the distro." : "Infrared. The monitor desk is empty. Rhea is at the guitar rack. Nothing else moves. Yet.") : "East wing, in colour. June at the monitor desk. Road cases. The distro on the far wall." };
	} },
];

// ---------- hud ----------
const hud = { clock: $("clock").firstElementChild, sec: $("clock").children[1], bar: $("clock").children[2], goal: $("goal"), meta: $("meta"), prompt: $("prompt"), sub: $("sub"), toasts: $("toasts") };
function toast(kicker, text) { const d = document.createElement("div"); d.className = "toast"; d.innerHTML = "<small></small>"; d.firstChild.textContent = kicker; d.appendChild(document.createTextNode(text)); hud.toasts.appendChild(d); setTimeout(() => d.remove(), 5200); audio.ui(1180, 0.12, 0.1); }
function give(id) { if (!id || s.clues[id] || !CLUES[id]) return; s.clues[id] = true; s.order.push(id); toast("New clue", CLUES[id].title); save(); }
let subUntil = 0;
function subtitle(text, secs = 4) { hud.sub.textContent = text; hud.sub.style.opacity = 1; subUntil = performance.now() + secs * 1000; }

// ---------- dialogue ----------
const dlg = { el: $("dialog"), open: false, who: null, opts: [], x: 0, z: 0 };
function openDialog(d, x, z) {
	dlg.open = true; dlg.x = x; dlg.z = z; dlg.el.style.display = "block";
	dlg.el.querySelector("h4").textContent = d.who; dlg.el.querySelector("p").textContent = d.line; dlg.opts = (d.options || []).slice();
	give(d.give); renderOpts();
}
function renderOpts() {
	const box = dlg.el.querySelector(".opts"); box.innerHTML = "";
	dlg.opts.forEach((o, i) => { const b = document.createElement("button"); b.innerHTML = "<kbd>" + (i + 1) + "</kbd>"; b.appendChild(document.createTextNode(o.text)); b.onclick = () => choose(i); box.appendChild(b); });
	const b = document.createElement("button"); b.innerHTML = "<kbd>E</kbd>"; b.appendChild(document.createTextNode("Leave")); b.onclick = closeDialog; box.appendChild(b);
}
function choose(i) {
	const o = dlg.opts[i]; if (!o) return;
	dlg.el.querySelector("p").textContent = o.reply; give(o.clue);
	if (o.flag) { s.flags[o.flag] = true; sch = buildSchedules(s.flags); toast("Changed", o.flag === "fixed" ? "The stand mic is safe" : o.flag === "juneWarned" ? "June is staying at her desk" : "Cass will stay on the handheld"); }
	dlg.opts.splice(i, 1); renderOpts(); audio.ui(660, 0.06, 0.08);
}
function closeDialog() { dlg.open = false; dlg.person = null; dlg.el.style.display = "none"; }

// ---------- notebook ----------
let tab = "clues", verdict = null, pick = { who: "", how: "" };
function openBook(v) {
	bookOpen = v; $("book").style.display = v ? "block" : "none";
	if (v) { closeDialog(); if (document.pointerLockElement) document.exitPointerLock(); audio.pause(); renderBook(); } else { audio.resume(); }
}
document.querySelectorAll("#book .tab").forEach((b) => (b.onclick = () => { if (b.dataset.tab === "close") return openBook(false); tab = b.dataset.tab; renderBook(); }));
function clueCard(id) { const c = CLUES[id]; return '<div class="clue">' + (c.who ? "<small>" + PEOPLE[c.who].name + "</small>" : "") + "<b>" + c.title + "</b><span>" + c.text + "</span></div>"; }
function renderBook() {
	document.querySelectorAll("#book .tab").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.tab === tab)));
	const page = $("page");
	if (tab === "clues") page.innerHTML = s.order.length ? '<div class="clues">' + s.order.map(clueCard).join("") + "</div>" : '<p class="empty">Nothing yet. Walk around. Press E on people and on anything marked with a small gold diamond.</p>';
	if (tab === "people") page.innerHTML = '<div class="people">' + ["cass", ...SUSPECTS].map((id) => { const mine = s.order.filter((c) => CLUES[c].who === id); return '<div class="clue"><small>' + PEOPLE[id].role + "</small><b>" + PEOPLE[id].name + "</b><span>" + (mine.length ? mine.map((c) => "· " + CLUES[c].title).join("<br>") : "Nothing on them yet.") + "</span></div>"; }).join("") + "</div>";
	if (tab === "map") { page.innerHTML = '<canvas id="map" width="1000" height="760"></canvas>'; drawMap($("map")); }
	if (tab === "case") {
		page.innerHTML = '<div class="case"><label>Who made the stand mic lethal?<select id="who"><option value="">Choose a name</option>' + SUSPECTS.map((id) => '<option value="' + id + '">' + PEOPLE[id].name + " · " + PEOPLE[id].role + "</option>").join("") + '</select></label><label>How?<select id="how"><option value="">Choose a method</option>' + METHODS.map((m) => '<option value="' + m[0] + '">' + m[1] + "</option>").join("") + '</select></label><div><button class="btn" id="accuse" style="margin-top:4px">Does it hold?</button></div>' + (verdict ? '<div class="verdict' + (verdict.ok ? " ok" : "") + '">' + verdict.say + "</div>" : s.solved ? '<div class="verdict ok">You know who and how. Now stop it: warn June before 2:10, warn Cass in the west wing during the blackout, or fix the distro yourself after 2:35.</div>' : "") + "</div>";
		$("who").value = pick.who; $("how").value = pick.how;
		$("accuse").onclick = () => { pick = { who: $("who").value, how: $("how").value }; if (!pick.who || !pick.how) { verdict = { ok: false, say: "Name a person and a method." }; } else { verdict = judge(s, pick.who, pick.how); if (verdict.ok && !s.solved) { s.solved = true; save(); } } renderBook(); };
	}
}
function drawMap(c) {
	const x = c.getContext("2d"), sc = 15.5, ox = c.width / 2, oy = 30 * sc + 20, X = (v) => ox + v * sc, Z = (v) => oy - (-v) * sc - 60 * sc + 30 * sc;
	const zz = (v) => 20 + (v + 30) * (c.height - 40) / 60; void Z;
	x.fillStyle = "#050507"; x.fillRect(0, 0, c.width, c.height);
	const rect = (x0, x1, z0, z1, fill, label) => { x.fillStyle = fill; x.fillRect(X(x0), zz(z0), (x1 - x0) * sc, zz(z1) - zz(z0)); if (label) { x.fillStyle = "rgba(255,255,255,.82)"; x.font = "600 15px system-ui"; x.textAlign = "center"; x.fillText(label, X((x0 + x1) / 2), (zz(z0) + zz(z1)) / 2 + 5); } };
	rect(-20, 20, -8, 30, "#101018", ""); rect(-16.5, 16.5, -5, 13.2, "#16161f", "CROWD"); rect(-10, 10, -16, -8, "#23233a", "STAGE"); rect(10, 20, -16, -8, "#1b2a22", "EAST WING"); rect(-20, -10, -16, -8, "#1b2a22", "WEST WING");
	rect(-20, 20, -22, -16, "#202026", "CORRIDOR"); rect(-20, -5, -30, -22, "#2a2018", "GREEN ROOM"); rect(-5, 9, -30, -22, "#18222a", "TECH SHOP"); rect(9, 20, -30, -22, "#2a2018", "PRODUCTION");
	rect(-4, 4, 14, 18, "#2a2040", "FRONT OF HOUSE"); rect(9, 19, 26.4, 29.5, "#30121f", "BAR");
	x.fillStyle = "#ffd76a"; for (const th of THINGS) { x.beginPath(); x.arc(X(th.x), zz(th.z), 4, 0, 7); x.fill(); }
	x.fillStyle = "#fff"; x.beginPath(); x.arc(X(player.x), zz(player.z), 7, 0, 7); x.fill(); x.strokeStyle = "#fff"; x.lineWidth = 2; x.beginPath(); x.moveTo(X(player.x), zz(player.z)); x.lineTo(X(player.x) - Math.sin(player.yaw) * 20, zz(player.z) - Math.cos(player.yaw) * 20); x.stroke();
	x.fillStyle = "rgba(255,255,255,.6)"; x.font = "13px system-ui"; x.textAlign = "left"; x.fillText("White: you.  Gold: something to examine.  Crew doors lead from the hall into each wing.", 20, c.height - 12);
}

// ---------- screens ----------
function card(html, starts) {
	mode = "card"; const el = $("card"); el.style.display = "grid";
	el.firstElementChild.innerHTML = html + '<div class="starts">' + starts.map((st, i) => '<button data-i="' + i + '">' + st[0] + "</button>").join("") + "</div>";
	el.querySelectorAll("button").forEach((b) => (b.onclick = () => { el.style.display = "none"; begin(starts[+b.dataset.i][1]); }));
	if (document.pointerLockElement) document.exitPointerLock();
}
function begin(at) {
	s.flags = {}; sch = buildSchedules(s.flags); t = at; dead = false; zap = 0; endShown = false; verdict = null;
	player.x = 0; player.z = 21; player.yaw = 0; player.pitch = 0;
	for (const id in folk) folk[id].lie = 0;
	canvas.classList.remove("dead"); $("hudwrap").style.display = "block"; mode = "play";
	audio.init(); audio.resume(); audio.seek(t); lockPointer();
}
function nextLoop() {
	s.loop++; save();
	const first = s.loop === 2;
	card(first ? "<h2>3:04</h2><p>Cass Calder is dead. The stand mic was live.</p><p>And then the house lights are down again, the crowd is waiting, and the band hasn't walked on yet. Nobody else remembers.</p><p>You have one song. Find out who made that microphone lethal, and stop it.</p>"
		: "<h2>Again.</h2><p>Night " + s.loop + ". Everyone will be exactly where they were. You won't.</p><p style=\"color:rgba(255,255,255,.6);font-size:16px\">" + objective(s) + "</p>",
		first ? [["From the top", 0]] : [["From the top · 0:00", 0], ["Second verse · 1:12", 72], ["Just before the blackout · 2:00", 120]]);
}
function ending() {
	if (endShown) return; endShown = true; mode = "end"; s.saved++; save();
	if (document.pointerLockElement) document.exitPointerLock();
	const el = $("end"); el.style.display = "grid";
	const n = s.order.length, total = Object.keys(CLUES).length;
	el.firstElementChild.innerHTML = s.solved
		? '<p class="eyebrow">Night ' + s.loop + " · the last one</p><h2>She finishes the song.</h2><p>Cass holds the last note until the room shakes. Confetti. House lights. Four thousand people who will never know.</p><p>" + (s.flags.juneWarned ? "In the east wing June Park is holding a cable wrapped in red tape up to the work light, and Ivy Sol has stopped pretending she doesn't know what it is." : s.flags.cassWarned ? "Cass never goes near the stand. Afterwards she finds you by the water table, and you tell her about the cable, and the radio call, and the song that was never hers." : "You are still standing at the distro with the red-tape cable in your hand when June comes back and sees it, and sees you, and understands.") + '</p><p>It took you ' + s.loop + " nights and " + n + " of " + total + ' clues.</p><button class="btn" id="again">Play again from nothing</button>'
		: '<p class="eyebrow">Night ' + s.loop + '</p><h2>She lives.</h2><p>You put the cable back and the encore goes off like nothing happened. Nothing did happen.</p><p>But someone in this building tried to kill her tonight, and you still can\'t say who. They are going to try again.</p><button class="btn" id="keep">Go back in and find them</button>';
	if ($("again")) $("again").onclick = () => { try { localStorage.removeItem("encore-save"); } catch (e) {} location.reload(); };
	if ($("keep")) $("keep").onclick = () => { el.style.display = "none"; nextLoop(); };
}
function startGame() {
	if ($("title").style.display === "none") return;
	$("title").style.display = "none"; audio.init(); audio.resume();
	if (s.loop > 1) nextLoopResume(); else card('<p class="eyebrow">The Meridian · sold out</p><h2>First night on the job.</h2><p>You are the new stagehand. Your laminate opens every door in the building. NOVA HOUR walk on in ten seconds for the last show of the tour.</p><p>Nobody has given you anything to do. Watch the show.</p>', [["Walk out onto the floor", 0]]);
}
// The title and the cards also advance on a click anywhere or on Enter / Space.
$("title").addEventListener("click", (e) => { if (e.target.id !== "wipe") startGame(); });
$("card").addEventListener("click", (e) => { if (e.target.tagName !== "BUTTON") { const b = $("card").querySelector("button"); if (b) b.click(); } });
addEventListener("keydown", (e) => {
	if (e.code !== "Enter" && e.code !== "Space") return;
	if (mode === "title" && $("title").style.display !== "none") startGame();
	else if (mode === "card") { const b = $("card").querySelector("button"); if (b) b.click(); }
});
function nextLoopResume() { s.loop--; nextLoop(); }
if (s.loop > 1) { $("start").textContent = "Continue · night " + s.loop; $("wipe").hidden = false; $("wipe").onclick = () => { try { localStorage.removeItem("encore-save"); } catch (e) {} location.reload(); }; }

// ---------- input ----------
function lockPointer() { try { const p = canvas.requestPointerLock && canvas.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (e) {} }
canvas.addEventListener("click", () => { if (mode === "play" && !bookOpen && !document.pointerLockElement) lockPointer(); audio.resume(); });
let dragging = false;
canvas.addEventListener("mousedown", () => (dragging = true)); addEventListener("mouseup", () => (dragging = false));
addEventListener("mousemove", (e) => {
	if (mode !== "play" || bookOpen) return;
	if (document.pointerLockElement === canvas || dragging) { player.yaw -= e.movementX * 0.0023; player.pitch = Math.max(-1.3, Math.min(1.3, player.pitch - e.movementY * 0.0023)); }
});
addEventListener("keydown", (e) => {
	if (e.code === "Tab") { e.preventDefault(); if (mode === "play") openBook(!bookOpen); return; }
	if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.code)) e.preventDefault();
	if (e.repeat) return;
	keys[e.code] = true;
	if (mode !== "play") return;
	if (bookOpen) { if (e.code === "Escape" || e.code === "KeyN") openBook(false); return; }
	if (e.code === "KeyN") openBook(true);
	if (e.code === "KeyF") { torchOn = !torchOn; audio.ui(420, 0.04, 0.1); }
	if (e.code === "KeyE" || e.code === "Enter") { if (dlg.open) closeDialog(); else interact(); }
	if (dlg.open && /^Digit[1-9]$/.test(e.code)) choose(+e.code.slice(5) - 1);
});
addEventListener("keyup", (e) => { keys[e.code] = false; });
addEventListener("blur", () => { for (const k in keys) keys[k] = false; });

// ---------- interaction ----------
let target = null;
function findTarget() {
	const fx = -Math.sin(player.yaw), fz = -Math.cos(player.yaw);
	let best = null, bd = 1e9;
	const consider = (x, z, reach, obj) => { const dx = x - player.x, dz = z - player.z, d = Math.hypot(dx, dz); if (d > reach) return; const dot = d < 0.6 ? 1 : (dx * fx + dz * fz) / d; if (dot < 0.45) return; const sc = d - dot; if (sc < bd) { bd = sc; best = obj; } };
	for (const th of THINGS) consider(th.x, th.z, th.reach || 2.4, { kind: "thing", th });
	for (const id in folk) { const p = folk[id].now; if (!p || p.y > 0.5 || p.moving) continue; consider(p.x, p.z, 2.7, { kind: "person", id, p }); }
	return best;
}
function interact() {
	if (!target) return;
	if (target.kind === "thing") { const d = target.th.use(); openDialog(d, target.th.x, target.th.z); }
	else { const d = talk(target.id, s, t, target.p); if (d) { openDialog({ who: PEOPLE[target.id].name, ...d }, target.p.x, target.p.z); dlg.person = target.id; } }
	audio.ui(520, 0.05, 0.08);
}

// ---------- movement ----------
function blocked(x, z) { const r = 0.34; for (const w of WALLS) if (x > w[0] - r && x < w[1] + r && z > w[2] - r && z < w[3] + r) return true; return false; }
function move(dt) {
	const turn = (keys.ArrowLeft ? 1 : 0) - (keys.ArrowRight ? 1 : 0); player.yaw += turn * dt * 2.2;
	let f = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0), r = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0);
	const m = Math.hypot(f, r); if (!m) return 0; f /= m; r /= m;
	let sp = keys.ShiftLeft || keys.ShiftRight ? 6.6 : 3.4; if (inCrowd(player.x, player.z)) sp *= 0.55;
	const sy = Math.sin(player.yaw), cy = Math.cos(player.yaw), dx = (-sy * f + cy * r) * sp * dt, dz = (-cy * f - sy * r) * sp * dt;
	if (!blocked(player.x + dx, player.z)) player.x += dx;
	if (!blocked(player.x, player.z + dz)) player.z += dz;
	return sp;
}

// ---------- frame ----------
let last = performance.now(), walkPh = 0, slow = 0, frames = 0, perfT = 0;
function frame(now) {
	requestAnimationFrame(frame);
	const dt = Math.min(0.05, (now - last) / 1000); last = now;
	const live = mode === "play" && !bookOpen;
	if (live) {
		t += dt;
		const sp = dlg.open ? 0 : move(dt); walkPh += sp * dt * 1.9;
		if (dlg.open && Math.hypot(dlg.x - player.x, dlg.z - player.z) > 4.2) closeDialog();
		// the death
		if (!dead && !prevented() && t >= T.death) { dead = true; zap = 1; canvas.classList.add("dead"); give("death"); $("fade").style.transition = "none"; $("fade").style.opacity = 0.9; requestAnimationFrame(() => { $("fade").style.transition = "opacity 1.6s"; $("fade").style.opacity = 0; }); subtitle("3:04", 6); }
		if (dead && t >= T.loopEnd) nextLoop();
		if (prevented() && t >= T.finaleEnd) ending();
	}
	zap = Math.max(0, zap - dt * 2.5);
	const beat = t * 2, zone = zoneAt(player.x, player.z);

	// people
	const energy = dead ? 0 : t >= T.bridge && t < T.build ? 0.15 : 1;
	for (const id in folk) {
		const P = folk[id], p = where(sch[id], t); P.now = p;
		P.g.position.set(p.x, p.y, p.z);
		const face = p.face === undefined ? 0 : p.face; let d = face - P.g.rotation.y; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; P.g.rotation.y += d * Math.min(1, dt * 9);
		let pose = p.pose;
		if (dead && ["sing", "guitar", "keys", "drums"].includes(pose)) pose = "stand";
		if (id === "cass" && dead) { P.lie = Math.min(1, P.lie + dt * 1.8); pose = "grab"; }
		const pdx = player.x - p.x, pdz = player.z - p.z, pd = Math.hypot(pdx, pdz), look = {};
		if (pd < 4.5 && Math.abs(p.y) < 0.5) { let a = Math.atan2(pdx, pdz) - P.g.rotation.y; while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; if (Math.abs(a) < 1.9) { look.lookY = a; look.lookX = -0.08; } }
		look.talking = dlg.open && dlg.person === id;
		animate(P, pose, now / 1000, beat, energy, look);
		if (P.cable) P.cable.visible = t >= T.cableTaken && t < (s.flags.juneWarned ? 150 : T.swapDone);
		if (P.tag) { const dd = Math.hypot(p.x - player.x, p.z - player.z); P.tag.material.opacity += ((dd < 5.5 && live ? 1 : 0) - P.tag.material.opacity) * 0.15; }
	}

	if (live) {
		// what you witness just by being there
		const ivy = folk.ivy.now, di = Math.hypot(ivy.x - player.x, ivy.z - player.z), zi = zoneAt(ivy.x, ivy.z);
		if (t >= T.cableTaken - 4 && t <= T.ivyLeavesShop && zi === "shop" && (zone === "shop" || (zone === "corridor" && di < 7)) && di < 11) give("sawIvyShop");
		if (!s.flags.juneWarned && t >= T.swapStart && t <= T.swapDone && (zone === "wingE" || zone === "corridor") && di < 11) give("sawIvyDistro");
		if (t > T.bridge + 2 && t < T.build && Math.hypot(folk.dex.now.x - player.x, folk.dex.now.z - player.z) < 6) give("dexAlibi");
		if (!s.flags.juneWarned && t > T.juneLeaves + 6 && t < T.build && Math.hypot(16.3 - player.x, -10.5 - player.z) < 5) give("juneAway");
		for (const [a, b, who, text, clue] of OVERHEARD) if (t >= a && t < b) { const p = folk[who].now; if (Math.hypot(p.x - player.x, p.z - player.z) < 8 && zoneAt(p.x, p.z) === zone) { if (who !== "june" || !s.flags.juneWarned) subtitle(text, 0.4); give(clue); } }
		if (s.flags.juneWarned && t > 146 && t < 150.5 && (zone === "wingE" || zone === "corridor")) subtitle("June: \"Ivy. Shouldn't you be on stage? What's that in your hand?\"", 0.4);

		target = dlg.open ? null : findTarget();
		let label = "";
		if (target) { if (target.kind === "thing") label = "Examine " + target.th.name; else if (talk(target.id, s, t, target.p)) label = "Talk to " + PEOPLE[target.id].name; else target = null; }
		hud.prompt.style.opacity = label ? 1 : 0; if (label) hud.prompt.innerHTML = "<kbd>E</kbd>" + label;
		hud.clock.textContent = clock(t); hud.sec.textContent = dead ? "Show stopped" : sectionAt(t)[1]; hud.bar.style.setProperty("--p", Math.min(100, t / T.loopEnd * 100) + "%");
		hud.goal.textContent = objective(s); hud.meta.innerHTML = "Night <b>" + s.loop + "</b> &nbsp;·&nbsp; Clues <b>" + s.order.length + "</b>" + (s.solved ? " &nbsp;·&nbsp; <b>Solved</b>" : "");
		if (performance.now() > subUntil) hud.sub.style.opacity = 0;
	}

	// camera
	const bobY = Math.sin(walkPh * 2) * 0.035, shake = zap * 0.08;
	camera.position.set(player.x + (Math.random() - 0.5) * shake, 1.68 + bobY + (Math.random() - 0.5) * shake, player.z);
	camera.rotation.y = player.yaw; camera.rotation.x = player.pitch;
	torch.intensity += ((torchOn ? 60 : 0) - torch.intensity) * 0.3;

	const cass = folk.cass.now;
	world.update({ t, dt, dead, zap, cass, swapped: swapped(), cableTaken: t >= T.cableTaken, finale: prevented() && t >= T.final, near: (x, z) => Math.hypot(x - player.x, z - player.z) });
	const stageDx = -player.x, stageDz = -12 - player.z, ang = Math.atan2(stageDx, -stageDz) - player.yaw;
	audio.pan = zone === "hall" ? Math.max(-0.6, Math.min(0.6, -Math.sin(ang) * 0.7)) : 0;
	if (live) audio.update(t, { dead, vocal: cass.y > 0.5 && !dead, guitar: folk.rhea.now.y > 0.5, saved: prevented() }, zone);

	if (composer) composer.render(); else renderer.render(scene, camera);

	// drop to the light renderer on machines that can't keep up
	if (mode === "play" && quality !== "low" && !params.get("q")) { frames++; perfT += dt; if (perfT > 4) { if (frames / perfT < 24 && ++slow >= 2) { quality = "low"; composer = null; resize(); } frames = 0; perfT = 0; } }
}
requestAnimationFrame(frame);

// test hooks
window.__encore = { s, folk, get t() { return t; }, get mode() { return mode; }, get dead() { return dead; }, setTime(v) { t = v; audio.seek(v); }, tp(x, z, yaw = 0, pitch = 0) { player.x = x; player.z = z; player.yaw = yaw; player.pitch = pitch; }, use(id) { const th = THINGS.find((q) => q.id === id); const d = th.use(); openDialog(d, th.x, th.z); return d; }, talkTo(id) { const p = folk[id].now; const d = talk(id, s, t, p); if (d) openDialog({ who: PEOPLE[id].name, ...d }, player.x, player.z); return d; }, choose, closeDialog, begin, judge: (w, h) => { const v = judge(s, w, h); if (v.ok) s.solved = true; return v; }, give };
