/**
 * Punk / ska-punk soundtrack generator — low, gritty, complex.
 * Rancid-adjacent: power chords, skank upbeats, driving bass, melodic leads.
 * Run: node tools/generate_soundtrack.mjs
 */
import { writeFileSync, mkdirSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT_DIR = join(__dirname, "..", "assets", "audio", "music");
const SAMPLE_RATE = 44100;

const SCALES = {
	major: [0, 2, 4, 5, 7, 9, 11],
	minor: [0, 2, 3, 5, 7, 8, 10],
	dorian: [0, 2, 3, 5, 7, 9, 10],
	mixolydian: [0, 2, 4, 5, 7, 9, 10],
	harmonic_minor: [0, 2, 3, 5, 7, 8, 11],
};

// ── synthesis ─────────────────────────────────────────────────────────────────
function noteFreq(midi) {
	return 440 * Math.pow(2, (midi - 69) / 12);
}

function square(t, freq, duty = 0.5) {
	const p = (t * freq) % 1;
	return p < duty ? 1 : -1;
}

function triangle(t, freq) {
	const p = (t * freq) % 1;
	return 1 - 4 * Math.abs(Math.round(p - 0.25) - (p - 0.25));
}

function sine(t, freq) {
	return Math.sin(2 * Math.PI * t * freq);
}

function envADSR(t, a, d, s, r, noteLen) {
	if (t < a) return t / a;
	if (t < a + d) return 1 - (1 - s) * ((t - a) / d);
	if (t < noteLen - r) return s;
	if (t < noteLen) return s * (1 - (t - (noteLen - r)) / r);
	return 0;
}

function applyDelay(buf, delaySec, feedback, mix) {
	const n = Math.floor(delaySec * SAMPLE_RATE);
	const wet = new Float32Array(buf.length);
	for (let i = 0; i < buf.length; i++) {
		wet[i] = buf[i];
		if (i >= n) wet[i] += buf[i - n] * feedback;
	}
	for (let i = 0; i < buf.length; i++) buf[i] = buf[i] * (1 - mix) + wet[i] * mix;
	return buf;
}

function normalize(buf, target = 0.88) {
	let peak = 0;
	for (let i = 0; i < buf.length; i++) {
		buf[i] = Math.tanh(buf[i] * 2.0);
		peak = Math.max(peak, Math.abs(buf[i]));
	}
	const g = peak > 0 ? target / peak : 1;
	for (let i = 0; i < buf.length; i++) buf[i] *= g;
	return buf;
}

/** pattern step: midi number | null | { pitches: number[], vel? } */
function renderPattern({ durationSec, bpm, stepsPerBeat = 4, channels }) {
	const len = Math.floor(durationSec * SAMPLE_RATE);
	const buf = new Float32Array(len);
	const stepDur = 60 / bpm / stepsPerBeat;

	for (const ch of channels) {
		const {
			pattern,
			volume = 0.2,
			duty = 0.45,
			type = "square",
			attack = 0.004,
			decay = 0.05,
			sustain = 0.35,
			release = 0.04,
			noteHold = 0.85,
			pitchGain = null,
		} = ch;
		const gains = pitchGain ?? [1.0];

		for (let step = 0; step < Math.ceil(durationSec / stepDur); step++) {
			const raw = pattern[step % pattern.length];
			if (raw == null) continue;

			let pitches = [];
			let vel = 1;
			let hold = noteHold;
			if (typeof raw === "number") pitches = [raw];
			else if (Array.isArray(raw)) pitches = raw;
			else {
				pitches = raw.pitches ?? [raw.pitch];
				vel = raw.vel ?? 1;
				hold = raw.len ?? noteHold;
			}

			const noteLen = stepDur * hold;
			const start = step * stepDur;
			const startSample = Math.floor(start * SAMPLE_RATE);
			const endSample = Math.min(len, startSample + Math.floor(noteLen * SAMPLE_RATE));

			for (let pi = 0; pi < pitches.length; pi++) {
				const freq = noteFreq(pitches[pi]);
				const pVol = volume * vel * (gains[pi] ?? gains[0] ?? 1);
				for (let i = startSample; i < endSample; i++) {
					const t = (i - startSample) / SAMPLE_RATE;
					const e = envADSR(t, attack, decay, sustain, release, noteLen);
					const absT = t + start;
					let s = 0;
					if (type === "square") s = square(absT, freq, duty);
					else if (type === "triangle") s = triangle(absT, freq);
					else if (type === "sine") s = sine(absT, freq);
					buf[i] += s * e * pVol;
				}
			}
		}
	}
	return buf;
}

// ── theory / arrangement ────────────────────────────────────────────────────────
function scaleMidi(root, scale, degree, octShift = 0) {
	const i = degree - 1;
	const si = ((i % 7) + 7) % 7;
	const oct = Math.floor(i / 7) + octShift;
	return root + scale[si] + oct * 12;
}

/** Punk power chord: root + fifth (+ octave double). Kept LOW. */
function powerChord(root, scale, degree, baseOct = 2) {
	const r = scaleMidi(root, scale, degree, baseOct);
	return [r, r + 7, r + 12];
}

function bassNote(root, scale, degree) {
	return scaleMidi(root, scale, degree, 1);
}

function fill(steps, val) {
	return new Array(steps).fill(val);
}

function composePunk({
	root,
	scaleName,
	verseProg,
	chorusProg,
	bpm = 156,
	bars = 32,
	stepsPerBar = 16,
	leadMotif,
	style = "ska_punk",
	bassWalk = true,
	delay = false,
}) {
	const scale = SCALES[scaleName];
	const totalSteps = bars * stepsPerBar;
	const halfBar = stepsPerBar / 2;

	const kick = fill(totalSteps, null);
	const snare = fill(totalSteps, null);
	const bass = fill(totalSteps, null);
	const rhythmGuitar = fill(totalSteps, null);
	const skaGuitar = fill(totalSteps, null);
	const lead = fill(totalSteps, null);
	const leadHarmony = fill(totalSteps, null);

	const motif = leadMotif ?? [1, 3, 4, 5, 4, 3, 2, 1];
	const skaStyle = style === "ska_punk" || style === "ska";
	const isPunkOnly = style === "punk" || style === "slow_punk";

	for (let bar = 0; bar < bars; bar++) {
		const isChorus = bar >= 8 && bar < 16 || bar >= 24;
		const prog = isChorus ? chorusProg : verseProg;
		const deg = prog[bar % prog.length];
		const pc = powerChord(root, scale, deg, 2);
		const bn = bassNote(root, scale, deg);
		const fifth = scaleMidi(root, scale, deg + 2, 1);
		const base = bar * stepsPerBar;

		for (let s = 0; s < stepsPerBar; s++) {
			const step = base + s;

			if (s === 0 || s === 8) kick[step] = root - 12;
			if (skaStyle && s === 12) kick[step] = root - 12;

			if (s === 4 || s === 12) {
				snare[step] = { pitches: [scaleMidi(root, scale, 5, 2)], vel: 0.55, len: 0.12 };
			}

			if (s % 2 === 0) {
				if (bassWalk && s === 6) bass[step] = bn - 1;
				else if (bassWalk && s === 14) bass[step] = bn + 2;
				else if (s === 0) bass[step] = bn;
				else if (s === 4) bass[step] = fifth;
				else if (s === 8) bass[step] = bn;
				else if (s === 10) bass[step] = Math.min(bn + 12, 48);
			}

			if (s === 0 || s === 4 || s === 8 || s === 12) {
				rhythmGuitar[step] = { pitches: pc, len: isPunkOnly ? 0.35 : 0.28 };
			}

			if (skaStyle) {
				if (s === 2 || s === 6 || s === 10 || s === 14) {
					const skaPc = pc.map((n) => n + 12);
					skaGuitar[step] = { pitches: [skaPc[0], skaPc[1]], vel: 0.7, len: 0.18 };
				}
			}

			if (s % 4 === 0) {
				const mi = Math.floor(s / 4) % motif.length;
				const degLead = motif[mi];
				const note = scaleMidi(root, scale, ((deg - 1 + degLead - 1) % 7) + 1, 3);
				if (note <= 64) lead[step] = note;
			}

			if (isChorus && s % 4 === 2) {
				const mi = Math.floor(s / 4) % motif.length;
				const degLead = motif[mi];
				const note = scaleMidi(root, scale, ((deg - 1 + degLead + 1) % 7) + 1, 3);
				if (note <= 67) leadHarmony[step] = { pitches: [note], vel: 0.55, len: 0.5 };
			}
		}
	}

	const durationSec = (bars * 4 * 60) / bpm;
	const spec = {
		durationSec,
		bpm,
		stepsPerBeat: 4,
		channels: [
			{ type: "sine", volume: 0.38, pattern: kick, attack: 0.001, decay: 0.08, sustain: 0, release: 0.02, noteHold: 0.25 },
			{ type: "square", duty: 0.08, volume: 0.12, pattern: snare, attack: 0.001, decay: 0.04, sustain: 0, release: 0.015, noteHold: 0.1 },
			{ type: "triangle", volume: 0.32, pattern: bass, attack: 0.006, decay: 0.12, sustain: 0.55, release: 0.05, noteHold: 0.75 },
			{ type: "square", duty: 0.35, volume: 0.2, pattern: rhythmGuitar, pitchGain: [1, 0.85, 0.5], attack: 0.002, decay: 0.06, sustain: 0.2, release: 0.03 },
			{ type: "square", duty: 0.2, volume: 0.14, pattern: skaGuitar, pitchGain: [1, 0.75], attack: 0.001, decay: 0.04, sustain: 0.05, release: 0.02 },
			{ type: "square", duty: 0.25, volume: 0.16, pattern: lead, attack: 0.004, decay: 0.07, sustain: 0.4, release: 0.05, noteHold: 0.65 },
			{ type: "triangle", volume: 0.09, pattern: leadHarmony, attack: 0.006, decay: 0.1, sustain: 0.35, release: 0.06, noteHold: 0.55 },
		],
	};

	if (isPunkOnly) {
		spec.channels = spec.channels.filter((_, i) => i !== 4);
	}
	if (style === "slow_punk") {
		spec.channels[3].volume = 0.17;
		spec.channels[5].volume = 0.13;
		spec.channels[2].volume = 0.28;
	}

	if (delay) spec.post = (buf) => applyDelay(buf, 0.11, 0.22, 0.14);
	return spec;
}

// ── 20 levels + menu — Rancid-ish progressions, all unique ───────────────────
// Progressions are scale degrees. Verse/chorus pairs per track.
const LEVEL_SPECS = [
	// Act I — buttons (1–10): climbing energy
	{ id: 1, title: "First Steps", root: 33, scaleName: "minor", verseProg: [1, 7, 6, 5], chorusProg: [1, 6, 5, 6], bpm: 148, style: "ska_punk", leadMotif: [1, 3, 4, 5, 4, 3, 1, 5] },
	{ id: 2, title: "Hold It", root: 35, scaleName: "minor", verseProg: [1, 6, 5, 4], chorusProg: [1, 4, 5, 1], bpm: 152, style: "ska_punk", leadMotif: [1, 3, 5, 3, 4, 5, 3, 1] },
	{ id: 3, title: "Middle Button", root: 36, scaleName: "dorian", verseProg: [1, 4, 1, 7], chorusProg: [1, 4, 5, 4], bpm: 154, style: "ska_punk", leadMotif: [1, 2, 4, 5, 4, 2, 1, 7] },
	{ id: 4, title: "Two Buttons", root: 38, scaleName: "minor", verseProg: [1, 6, 3, 7], chorusProg: [1, 7, 6, 5], bpm: 156, style: "ska_punk", leadMotif: [5, 4, 3, 1, 3, 4, 5, 6], bassWalk: true },
	{ id: 5, title: "Deep Press", root: 39, scaleName: "minor", verseProg: [1, 5, 6, 5], chorusProg: [1, 6, 4, 5], bpm: 150, style: "punk", leadMotif: [1, 3, 4, 3, 2, 1, 7, 1] },
	{ id: 6, title: "Eyes On You", root: 40, scaleName: "harmonic_minor", verseProg: [1, 5, 4, 5], chorusProg: [1, 6, 5, 4], bpm: 158, style: "ska_punk", leadMotif: [1, 3, 5, 6, 5, 3, 2, 1] },
	{ id: 7, title: "Three Timelines", root: 33, scaleName: "dorian", verseProg: [1, 4, 5, 4], chorusProg: [1, 7, 4, 5], bpm: 160, style: "ska_punk", leadMotif: [1, 4, 5, 4, 3, 4, 5, 1] },
	{ id: 8, title: "Four Hold", root: 35, scaleName: "minor", verseProg: [1, 6, 4, 5], chorusProg: [1, 5, 4, 1], bpm: 162, style: "ska_punk", leadMotif: [1, 3, 5, 6, 7, 6, 5, 3] },
	{ id: 9, title: "Plan Ahead", root: 36, scaleName: "minor", verseProg: [1, 7, 6, 7], chorusProg: [1, 6, 3, 7], bpm: 164, style: "punk", leadMotif: [1, 2, 3, 5, 3, 2, 1, 5] },
	{ id: 10, title: "Button Room", root: 38, scaleName: "minor", verseProg: [1, 6, 5, 4], chorusProg: [1, 4, 5, 6], bpm: 166, style: "ska_punk", leadMotif: [5, 6, 5, 3, 1, 3, 5, 6], delay: true },
	// Act II — sight (11–20)
	{ id: 11, title: "Don't Look", root: 39, scaleName: "harmonic_minor", verseProg: [1, 5, 6, 5], chorusProg: [1, 4, 5, 1], bpm: 158, style: "ska_punk", leadMotif: [1, 3, 4, 5, 4, 3, 1, 4] },
	{ id: 12, title: "Glass Lie", root: 40, scaleName: "minor", verseProg: [1, 6, 4, 6], chorusProg: [1, 7, 6, 5], bpm: 152, style: "ska_punk", leadMotif: [5, 4, 3, 2, 1, 2, 3, 4], delay: true },
	{ id: 13, title: "Closed Off", root: 33, scaleName: "minor", verseProg: [1, 4, 5, 1], chorusProg: [1, 6, 5, 4], bpm: 160, style: "punk", leadMotif: [1, 3, 4, 3, 1, 3, 4, 5] },
	{ id: 14, title: "Bounce", root: 35, scaleName: "dorian", verseProg: [1, 4, 1, 7], chorusProg: [1, 4, 5, 7], bpm: 162, style: "ska_punk", leadMotif: [1, 2, 4, 5, 7, 5, 4, 2] },
	{ id: 15, title: "Watched Hall", root: 36, scaleName: "minor", verseProg: [1, 5, 6, 5], chorusProg: [1, 6, 3, 7], bpm: 168, style: "ska_punk", leadMotif: [1, 5, 4, 5, 3, 4, 5, 1] },
	{ id: 16, title: "Puddle Glance", root: 38, scaleName: "mixolydian", verseProg: [1, 7, 4, 1], chorusProg: [1, 4, 7, 4], bpm: 154, style: "ska_punk", leadMotif: [1, 3, 4, 3, 7, 4, 3, 1], delay: true },
	{ id: 17, title: "Too Many You", root: 39, scaleName: "minor", verseProg: [1, 6, 4, 5], chorusProg: [1, 7, 6, 5], bpm: 166, style: "ska_punk", leadMotif: [1, 3, 5, 3, 6, 5, 4, 3] },
	{ id: 18, title: "Sweep", root: 40, scaleName: "harmonic_minor", verseProg: [1, 2, 5, 1], chorusProg: [1, 5, 4, 5], bpm: 170, style: "punk", leadMotif: [1, 2, 3, 5, 4, 3, 2, 1] },
	{ id: 19, title: "Shadow", root: 33, scaleName: "minor", verseProg: [1, 6, 3, 6], chorusProg: [1, 4, 5, 4], bpm: 132, style: "slow_punk", leadMotif: [5, 4, 3, 2, 1, 2, 3, 5], bassWalk: false },
	{ id: 20, title: "Final Exam", root: 35, scaleName: "harmonic_minor", verseProg: [1, 4, 5, 1], chorusProg: [1, 6, 5, 4], bpm: 164, style: "ska_punk", leadMotif: [1, 3, 5, 6, 7, 6, 5, 1], delay: true },
];

const MENU = composePunk({
	root: 33,
	scaleName: "minor",
	verseProg: [1, 7, 6, 5],
	chorusProg: [1, 6, 3, 7],
	bpm: 142,
	bars: 32,
	style: "ska_punk",
	leadMotif: [1, 3, 5, 6, 5, 3, 1, 7],
	delay: true,
});

function floatToWav(samples) {
	const n = samples.length;
	const dataSize = n * 2;
	const buffer = Buffer.alloc(44 + dataSize);
	buffer.write("RIFF", 0);
	buffer.writeUInt32LE(36 + dataSize, 4);
	buffer.write("WAVE", 8);
	buffer.write("fmt ", 12);
	buffer.writeUInt32LE(16, 16);
	buffer.writeUInt16LE(1, 20);
	buffer.writeUInt16LE(1, 22);
	buffer.writeUInt32LE(SAMPLE_RATE, 24);
	buffer.writeUInt32LE(SAMPLE_RATE * 2, 28);
	buffer.writeUInt16LE(2, 32);
	buffer.writeUInt16LE(16, 34);
	buffer.write("data", 36);
	buffer.writeUInt32LE(dataSize, 40);
	for (let i = 0; i < n; i++) {
		const c = Math.max(-1, Math.min(1, samples[i]));
		buffer.writeInt16LE(Math.round(c * 32767), 44 + i * 2);
	}
	return buffer;
}

function writeTrack(name, spec) {
	let track = renderPattern(spec);
	if (spec.post) track = spec.post(track);
	normalize(track);
	writeFileSync(join(OUT_DIR, `${name}.wav`), floatToWav(track));
}

mkdirSync(OUT_DIR, { recursive: true });
writeTrack("menu_theme", MENU);
console.log(`menu_theme — ska-punk @ ${MENU.bpm} BPM, ${MENU.durationSec.toFixed(1)}s`);

for (const spec of LEVEL_SPECS) {
	const name = `level_${String(spec.id).padStart(2, "0")}`;
	const track = composePunk(spec);
	writeTrack(name, track);
	console.log(`${name} "${spec.title}" — ${spec.style} @ ${track.bpm} BPM (${SCALES[spec.scaleName]}, root MIDI ${spec.root})`);
}

console.log(`Done — ${LEVEL_SPECS.length + 1} tracks.`);
