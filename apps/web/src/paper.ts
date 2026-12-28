// Papershow's own sounds, as a ruido theme: paper, pencils and the wooden frame the panel sits in. Synthesized as
// they play, no audio files. sound.ts loads this in its own bundle, with ruido, and decides what plays when.
// Everything pitched is in C major pentatonic, so any two cues can land on top of each other, and rows of options
// can climb the scale. The more often a cue is heard, the quieter and shorter it is.
import { defineTheme, type CueDefinition } from "@anaarsonist/ruido";
import { reverb } from "@anaarsonist/ruido/effects";
import { air, knock, noise, struck, thud, tick, tone } from "@anaarsonist/ruido/layers";
import { PENS, penLayer, type PenName } from "./pens";

const [G3, C4, E4, G4, C5, E5, G5, A5, C6] = [196, 261.63, 329.63, 392, 523.25, 659.25, 783.99, 880, 1046.5];

/** A wooden bar under a soft mallet: the notes. */
const bar = (frequency: number, peak: number, decay: number, offset = 0) =>
  struck({ frequency, material: "marimba", attack: 0.004, decay, peak, hardness: 1000, contact: 0.03, offset });

/** Paper moving is never one smooth hiss: a few fibres let go as it bends, at uneven moments. */
const fibres = (offsets: number[], peak: number) =>
  offsets.map((offset, i) =>
    tick([1900, 2700, 1500, 2300][i % 4], { q: 0.8, attack: 0.003, decay: 0.014 + (i % 3) * 0.006, peak, offset, pan: i % 2 ? 0.25 : -0.25, from: "normal" }),
  );

/** The panel's full refresh: black, white, black, white. One soft puff each, dark then light. */
const refresh = (peak: number) =>
  [0, 0.085, 0.17, 0.255].map((offset, i) =>
    noise({ color: "pink", type: "bandpass", frequency: i % 2 ? 1500 : 620, q: 0.9, attack: 0.012, decay: 0.06, peak: peak * (1 - i * 0.12), offset }),
  );

const cues = {
  // ── Controls ──────────────────────────────────────────────────────────────
  tap: {
    gain: 0.8,
    vary: { pitch: 0.015, level: 0.1 },
    layers: [
      struck({ frequency: C5, material: "wood", attack: 0.002, decay: 0.08, peak: 0.1, hardness: 1400, contact: 0.05 }),
      knock(230, { attack: 0.002, decay: 0.035, peak: 0.15, from: "normal" }),
      struck({ frequency: C4, material: "wood", attack: 0.002, decay: 0.14, peak: 0.12, hardness: 0, from: "strong" }),
    ],
  },
  // One of a row: a small bar, so each option can have its own note.
  select: {
    vary: { level: 0.08 },
    layers: [
      tick(1900, { q: 1.8, attack: 0.002, decay: 0.007, peak: 0.1, from: "normal" }),
      knock(300, { attack: 0.002, decay: 0.028, peak: 0.12 }),
      bar(C5, 0.055, 0.16),
    ],
  },
  // A rocker: it leaves one side, then lands on the other.
  toggle: {
    gain: 0.8,
    layers: [
      tick(1500, { q: 1.8, attack: 0.002, decay: 0.01, peak: 0.14 }),
      knock(240, { attack: 0.002, decay: 0.035, peak: 0.15 }),
      tick(2100, { q: 1.8, attack: 0.002, decay: 0.008, peak: 0.1, offset: 0.035 }),
      knock(360, { attack: 0.002, decay: 0.035, peak: 0.13, offset: 0.035 }),
      bar(G4, 0.04, 0.2, 0.035),
    ],
  },
  // A notch: each step of a slider, each place a dragged card passes.
  detent: {
    gain: 1.2,
    minInterval: 0.028,
    vary: { pitch: 0.01, level: 0.1 },
    layers: [
      tick(2400, { q: 1.8, attack: 0.001, decay: 0.006, peak: 0.12 }),
      knock(480, { attack: 0.0015, decay: 0.018, peak: 0.11 }),
    ],
  },
  // A pencil picked out of the jar: wood against wood, twice.
  tool: {
    gain: 1.4,
    vary: { pitch: 0.02, level: 0.1 },
    layers: [
      struck({ frequency: A5, material: "wood", attack: 0.0015, decay: 0.05, peak: 0.07, hardness: 2200, contact: 0.05 }),
      struck({ frequency: C6, material: "wood", attack: 0.0015, decay: 0.06, peak: 0.06, hardness: 2200, contact: 0.04, offset: 0.045 }),
    ],
  },

  // ── Writing ───────────────────────────────────────────────────────────────
  // A letter: a short stroke of graphite, and the desk under it.
  type: {
    gain: 1.5,
    minInterval: 0.035,
    vary: { pitch: 0.1, level: 0.2, time: 0.2 },
    layers: [
      noise({ type: "bandpass", frequency: 1900, q: 0.8, attack: 0.005, decay: 0.026, peak: 0.08 }),
      noise({ color: "pink", type: "bandpass", frequency: 440, q: 1.4, attack: 0.003, decay: 0.03, peak: 0.22 }),
      knock(190, { attack: 0.002, decay: 0.024, peak: 0.08 }),
      thud(170, { attack: 0.003, decay: 0.05, peak: 0.25, from: "strong" }),
    ],
  },
  // And one rubbed out.
  erase: {
    gain: 2.6,
    minInterval: 0.05,
    vary: { pitch: 0.1, level: 0.15, time: 0.15 },
    layers: [
      noise({ color: "pink", type: "bandpass", frequency: 780, q: 0.7, attack: 0.014, decay: 0.035, peak: 0.18 }),
      noise({ color: "pink", type: "bandpass", frequency: 980, q: 0.7, attack: 0.014, decay: 0.04, peak: 0.13, offset: 0.055 }),
    ],
  },
  // The PIN pad.
  key: {
    retrigger: "stack",
    vary: { level: 0.08 },
    layers: [knock(210, { attack: 0.002, decay: 0.035, peak: 0.13 }), bar(C5, 0.075, 0.26)],
  },

  // ── Paper moving ──────────────────────────────────────────────────────────
  open: {
    room: 1.5,
    layers: [
      air(420, 1700, { attack: 0.06, decay: 0.2, peak: 0.15, q: 0.8 }),
      fibres([0.03, 0.08, 0.13], 0.03),
      bar(G4, 0.06, 0.35, 0.07),
      bar(C5, 0.045, 0.35, 0.13).map((l) => ({ ...l, from: "strong" as const })),
    ],
  },
  close: {
    room: 1.5,
    layers: [
      air(1500, 380, { attack: 0.025, decay: 0.18, peak: 0.13, q: 0.8 }),
      bar(C4, 0.07, 0.26, 0.05),
      thud(190, { attack: 0.008, decay: 0.08, peak: 0.22, offset: 0.06, from: "normal" }),
    ],
  },
  // Another page: a sheet turned over, from right to left.
  turn: {
    gain: 1.5,
    room: 1.5,
    layers: [
      air(520, 1800, { attack: 0.05, decay: 0.1, peak: 0.13, q: 0.7, pan: 0.25 }),
      air(1600, 460, { attack: 0.05, decay: 0.16, peak: 0.1, q: 0.7, offset: 0.08, pan: -0.25 }),
      fibres([0.04, 0.1, 0.16], 0.022),
      bar(C5, 0.04, 0.2),
    ],
  },
  // Undo and redo, back and on: the same slip of paper, one way and the other.
  back: {
    gain: 1.4,
    layers: [
      air(1500, 600, { attack: 0.02, decay: 0.12, peak: 0.12, q: 0.8, pan: -0.3 }),
      bar(E5, 0.04, 0.13),
      bar(C5, 0.05, 0.2, 0.06),
    ],
  },
  forward: {
    gain: 1.4,
    layers: [
      air(600, 1500, { attack: 0.02, decay: 0.12, peak: 0.12, q: 0.8, pan: 0.3 }),
      bar(C5, 0.04, 0.13),
      bar(E5, 0.05, 0.2, 0.06),
    ],
  },
  // Taken away: crumpled, and dropped in the basket.
  remove: {
    gain: 1.1,
    vary: { pitch: 0.05, time: 0.1 },
    layers: [
      noise({ color: "pink", type: "bandpass", frequency: 1700, q: 0.7, attack: 0.008, decay: 0.045, peak: 0.16 }),
      noise({ color: "pink", type: "bandpass", frequency: 1200, q: 0.7, attack: 0.01, decay: 0.05, peak: 0.15, offset: 0.055 }),
      fibres([0.01, 0.035, 0.07, 0.1], 0.06),
      thud(210, { attack: 0.005, decay: 0.09, peak: 0.3, offset: 0.15 }),
      knock(130, { attack: 0.003, decay: 0.07, peak: 0.12, offset: 0.15 }),
    ],
  },
  // A card lifted out of a row, and laid back down.
  lift: {
    gain: 2,
    layers: [
      air(500, 1500, { attack: 0.02, decay: 0.08, peak: 0.14, q: 0.8 }),
      fibres([0.01, 0.04], 0.04),
      knock(330, { attack: 0.002, decay: 0.025, peak: 0.08 }),
    ],
  },
  drop: {
    layers: [
      air(1100, 420, { attack: 0.012, decay: 0.06, peak: 0.1, q: 0.8 }),
      thud(230, { attack: 0.004, decay: 0.09, peak: 0.32, offset: 0.03 }),
      knock(165, { attack: 0.002, decay: 0.05, peak: 0.15, offset: 0.03 }),
      bar(G4, 0.045, 0.22, 0.03).map((l) => ({ ...l, from: "normal" as const })),
    ],
  },

  // ── Outcomes ──────────────────────────────────────────────────────────────
  success: {
    room: 1.8,
    retrigger: "stack",
    layers: [bar(C5, 0.085, 0.5), bar(G5, 0.07, 0.6, 0.08), bar(C6, 0.04, 0.7, 0.16).map((l) => ({ ...l, from: "normal" as const }))],
  },
  // Something of yours went on the panel: it refreshes, and there's your picture.
  onAir: {
    room: 2,
    retrigger: "stack",
    layers: [
      refresh(0.2),
      bar(C4, 0.07, 0.9, 0.33),
      bar(C5, 0.08, 0.8, 0.33),
      bar(E5, 0.07, 0.8, 0.41),
      bar(G5, 0.07, 0.9, 0.49),
      bar(C6, 0.05, 1, 0.57),
    ],
  },
  // Let into the house.
  welcome: {
    room: 2.2,
    retrigger: "stack",
    layers: [bar(G4, 0.08, 0.6), bar(C5, 0.08, 0.6, 0.1), bar(E5, 0.07, 0.7, 0.2), bar(G5, 0.07, 0.8, 0.3), bar(C6, 0.06, 1.1, 0.45), bar(E5, 0.05, 1.1, 0.45), bar(C4, 0.07, 1.1, 0.45)],
  },
  // It didn't work: two dull blocks, going down. No buzz.
  error: {
    layers: [
      struck({ frequency: E4 * 0.75, material: "wood", attack: 0.003, decay: 0.18, peak: 0.15, hardness: 800, contact: 0.06 }),
      struck({ frequency: G3, material: "wood", attack: 0.003, decay: 0.26, peak: 0.16, hardness: 800, contact: 0.06, offset: 0.11 }),
      thud(230, { attack: 0.004, decay: 0.07, peak: 0.25, offset: 0.11, from: "normal" }),
    ],
  },
  // Someone's at the door, or a guest is asking: knuckles on wood.
  knock: {
    room: 2.6,
    minInterval: 0.5,
    layers: [0, 0.17, 0.44].map((offset, i) => [
      struck({ frequency: 185, material: "wood", attack: 0.002, decay: 0.11, peak: i === 1 ? 0.16 : 0.2, hardness: 1300, contact: 0.09, offset }),
      thud(260, { attack: 0.002, decay: 0.05, peak: 0.3, offset }),
    ]),
  },

  // ── Held, for as long as something takes ──────────────────────────────────
  // On its way to the panel: a printer's head, back and forth.
  sending: {
    gain: 2,
    minInterval: 0,
    layers: [
      noise({ color: "pink", type: "bandpass", frequency: 1100, q: 1.1, attack: 0.12, sustain: 0.8, release: 0.2, peak: 0.11, tremolo: { rate: 6.5, depth: 0.85 } }),
      tone({ frequency: C4, waveform: "triangle", attack: 0.25, sustain: 0.8, release: 0.25, peak: 0.025, tremolo: { rate: 3.25, depth: 0.5 } }),
    ],
  },
  // Holding to turn the panel off: winding down for as long as the ring takes to fill (powerHold, 1.2 s).
  power: {
    minInterval: 0,
    layers: [
      tone({ frequency: G4, glideTo: G3 / 2, glideTime: 1.2, waveform: "triangle", attack: 0.08, sustain: 0.9, release: 0.12, peak: 0.07, filter: { frequency: 1400, glideTo: 350, glideTime: 1.2 } }),
      noise({ color: "pink", type: "bandpass", frequency: 900, glideTo: 220, glideTime: 1.2, q: 1, attack: 0.1, sustain: 0.9, release: 0.12, peak: 0.07 }),
    ],
  },
  // Cleaned to white and left off; and back again.
  asleep: {
    room: 2,
    layers: [refresh(0.17), bar(G4, 0.07, 0.5, 0.32), bar(C4, 0.09, 0.9, 0.44)],
  },
  wake: {
    room: 2,
    layers: [knock(230, { attack: 0.002, decay: 0.04, peak: 0.15 }), refresh(0.17), bar(C4, 0.07, 0.5, 0.32), bar(G4, 0.08, 0.9, 0.44)],
  },
} satisfies Record<string, CueDefinition>;

export type SoundName = keyof typeof cues;

/** A pen's sound, among the theme's cues. */
export const penCue = (name: PenName) => `pen:${name}`;

export const paper = defineTheme({
  name: "paper",
  // A small room with books in it.
  space: reverb({ decay: 0.5, predelay: 0.01, damping: 0.75, tone: 2800, mix: 0.1 }),
  cues: {
    ...cues,
    ...Object.fromEntries(
      (Object.keys(PENS) as PenName[]).map((name): [string, CueDefinition] => [penCue(name), { minInterval: 0, room: 0.6, layers: [penLayer(name)] }]),
    ),
  },
});
