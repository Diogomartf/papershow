// How the pens sound, as ruido layers. A ruido cue is over in a moment; these last as long as a stroke and follow the
// hand: a loop of noise through the pen's bands, louder the faster the pen moves. ink.ts watches the hand.
import { buildChain, defineLayer } from "@anaarsonist/ruido";

/**
 * The noise a pen starts from. Smooth is plain hiss, for felt and ink gliding. Grainy comes in bursts of random length
 * and loudness, for a nib catching. Tooth is a faint hiss with sharp ticks scattered through it: graphite catching on
 * the fibres of the paper.
 */
type Grain = "smooth" | "grainy" | "tooth";

/** One band the noise rings in, and how much of it is heard. */
type Band = { type: BiquadFilterType; hz: number; q: number; gain?: number };

/** How a pen sounds: the noise it starts from, the bands it rings in, and how loud it gets at full speed. */
type Voice = { grain: Grain; bands: Band[]; level: number };

// Keyed by the names drawesome gives its tools, which are what the toolbar's buttons are labelled with.
export const PENS = {
  // A dry scratch: the ticks carry it, a low band gives the wood and paper some body.
  Pencil: {
    grain: "tooth",
    bands: [
      { type: "bandpass", hz: 2400, q: 0.8 },
      { type: "bandpass", hz: 900, q: 1.2, gain: 0.5 },
    ],
    level: 0.55,
  },
  Pen: { grain: "smooth", bands: [{ type: "bandpass", hz: 2200, q: 1.6 }], level: 0.3 },
  // A felt tip gliding: a soft, narrowish band in the middle with a little body under it, and no hiss above.
  Fineliner: {
    grain: "smooth",
    bands: [
      { type: "bandpass", hz: 3000, q: 1.4 },
      { type: "bandpass", hz: 1100, q: 1, gain: 0.35 },
    ],
    level: 0.25,
  },
  Marker: { grain: "smooth", bands: [{ type: "bandpass", hz: 1300, q: 2.5 }], level: 0.4 },
  Highlighter: { grain: "smooth", bands: [{ type: "lowpass", hz: 1600, q: 0.7 }], level: 0.35 },
  Brush: { grain: "smooth", bands: [{ type: "lowpass", hz: 700, q: 0.5 }], level: 0.5 },
  "Fountain Pen": { grain: "grainy", bands: [{ type: "bandpass", hz: 2800, q: 5 }], level: 0.35 },
  Eraser: { grain: "grainy", bands: [{ type: "bandpass", hz: 450, q: 1 }], level: 0.7 },
} satisfies Record<string, Voice>;

export type PenName = keyof typeof PENS;

// Drawing goes on for minutes, so the pens sit under everything else: all of them turned down together, with the edge
// taken off the top, where a scratch turns harsh.
const LEVEL = 0.5;
const SOFT_HZ = 3000;

const SECONDS = 2;
const buffers = new Map<string, AudioBuffer>();

/** Two seconds of a pen's noise, made once. */
function grainOf(c: BaseAudioContext, grain: Exclude<Grain, "smooth">): AudioBuffer {
  const key = `${grain}:${c.sampleRate}`;
  let b = buffers.get(key);
  if (b) return b;
  b = c.createBuffer(1, c.sampleRate * SECONDS, c.sampleRate);
  const data = b.getChannelData(0);
  const ms = c.sampleRate / 1000;
  let next = 0;
  if (grain === "tooth") {
    // Ticks a fraction of a millisecond long, at irregular gaps, so nothing repeats often enough to hum.
    let tick = 0;
    for (let i = 0; i < data.length; i++) {
      if (i >= next) {
        tick = 0.3 + 0.7 * Math.random() ** 2;
        next = i + Math.round(ms * (0.4 + 3 * Math.random()));
      }
      tick *= 0.9;
      data[i] = (Math.random() * 2 - 1) * (0.12 + tick);
    }
  } else {
    // Bursts of 1–6 ms. The loudness glides to each new one: a step would click, and steps at a fixed rate would hum.
    let target = 1;
    let amp = 1;
    for (let i = 0; i < data.length; i++) {
      if (i >= next) {
        target = Math.random() ** 3;
        next = i + Math.round(ms * (1 + 5 * Math.random()));
      }
      amp += (target - amp) * 0.02;
      data[i] = (Math.random() * 2 - 1) * amp;
    }
  }
  buffers.set(key, b);
  return b;
}

/** The pen on the paper: the parts of its sound that follow the hand. */
type Hand = { context: BaseAudioContext; voice: Voice; level: AudioParam; side: AudioParam; rate: AudioParam; bands: AudioParam[] };
let hand: Hand | null = null;

/** The pen touches the paper: forget the last stroke, which may still be fading. */
export const penDown = () => void (hand = null);

/** The pen's speed over the paper, from 0 to 1, and where it is, from -1 (left) to 1. */
export function movePen(speed: number, pan: number) {
  if (!hand) return;
  const { context, voice, level, side, rate, bands } = hand;
  const now = context.currentTime;
  level.cancelScheduledValues(now);
  level.setTargetAtTime(speed * voice.level * LEVEL, now, 0.06);
  // No more moves means the pen is resting on the paper, and a resting pen is silent.
  level.setTargetAtTime(0, now + 0.07, 0.08);
  // Fast strokes are a little brighter too.
  voice.bands.forEach((band, i) => bands[i].setTargetAtTime(band.hz * (0.85 + 0.3 * speed), now, 0.05));
  // Moving faster over the paper's grain packs the ticks closer, as a real pen does.
  rate.setTargetAtTime(0.75 + 0.5 * speed, now, 0.05);
  side.setTargetAtTime(pan, now, 0.05);
}

export const penLayer = (name: PenName) =>
  defineLayer(`pen:${name}`, {}, { attack: 0.02, sustain: 1, release: 0.25, peak: 1 }, (rc, env) => {
    const { context, time } = rc;
    const voice: Voice = PENS[name];
    const chain = buildChain(rc, {}, env);
    const src = new AudioBufferSourceNode(context, { buffer: voice.grain === "smooth" ? rc.noise("white") : grainOf(context, voice.grain), loop: true });
    const level = new GainNode(context, { gain: 0 });
    const side = new StereoPannerNode(context);
    const bands = voice.bands.map((band) => {
      const f = new BiquadFilterNode(context, { type: band.type, frequency: band.hz, Q: band.q });
      src.connect(f).connect(new GainNode(context, { gain: band.gain ?? 1 })).connect(level);
      return f.frequency;
    });
    const soft = new BiquadFilterNode(context, { type: "lowpass", frequency: SOFT_HZ, Q: 0.5 });
    level.connect(soft).connect(side).connect(chain.input);
    // Start somewhere new in the loop each time, so two strokes don't sound the same.
    src.start(time, rc.random() * SECONDS);
    hand = { context, voice, level: level.gain, side: side.pan, rate: src.playbackRate, bands };
    return chain.voice([src]);
  });
