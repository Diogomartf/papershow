// What makes a sound, and when. The sounds themselves are in paper.ts, played by ruido; both load in a bundle of their
// own as the page starts, so they don't hold it up. Until they're in, and until the first press, it's silent.
// Every control sounds without being marked up: a press gives it the cue its job calls for, read from what it already
// says it is (a switch, a tab, a menu, a link, a danger button). Give a control `data-sound="open"` to choose its cue, or
// `data-quiet` to play something in its handler instead.
// Outcomes (saved, on the panel, errors, someone at the door) play from where they happen, with `cue`.
// These are our own listeners, not ruido's `bind()`: that one waits for the click to bubble up to the document, which it
// never does from inside a Sheet, and it can't tell which way a switch is going.
import { useSyncExternalStore } from "react";
import type { Handle, PlayOptions } from "@anaarsonist/ruido";
import type { SoundName } from "./paper";
import type { PenName } from "./pens";

const KEY = "papershow-sound";
const VOLUME_KEY = "papershow-sound-volume";
const CHANGED = "papershow:sound";

type Engine = { ruido: typeof import("@anaarsonist/ruido"); paper: typeof import("./paper"); pens: typeof import("./pens") };
let engine: Engine | null = null;

/** Loaded with the sound off too: Safari starts audio only from the click itself, too late to fetch anything. */
async function load() {
  const [ruido, paper, pens] = await Promise.all([import("@anaarsonist/ruido"), import("./paper"), import("./pens")]);
  ruido.setTheme(paper.paper);
  ruido.setEnabled(soundOn());
  ruido.setVolume(soundVolume());
  engine = { ruido, paper, pens };
}

/** Sound is a setting of this device, like the lights: on unless switched off here. */
export function soundOn(): boolean {
  try {
    return localStorage.getItem(KEY) !== "off";
  } catch {
    return true;
  }
}

export function setSound(on: boolean) {
  try {
    if (on) localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, "off");
  } catch {
    // Private mode: it still switches, just isn't remembered.
  }
  engine?.ruido.setEnabled(on);
  dispatchEvent(new Event(CHANGED));
  if (on) cue("toggle");
}

/** How loud, from 0 to 1, on this device: full unless turned down here. */
export function soundVolume(): number {
  try {
    const v = Number(localStorage.getItem(VOLUME_KEY) ?? 1);
    return Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 1;
  } catch {
    return 1;
  }
}

/** Turn it up or down; each step plays at the new level, so you hear where it is. */
export function setSoundVolume(v: number) {
  try {
    if (v >= 1) localStorage.removeItem(VOLUME_KEY);
    else localStorage.setItem(VOLUME_KEY, String(v));
  } catch {
    // Private mode: it still changes, just isn't remembered.
  }
  engine?.ruido.setVolume(v);
  dispatchEvent(new Event(CHANGED));
  cue(["select", { pitch: along(v) }]);
}

const onChange = (l: () => void) => {
  addEventListener(CHANGED, l);
  // Another tab changed it.
  const storage = (e: StorageEvent) => {
    if (e.key !== KEY && e.key !== VOLUME_KEY) return;
    engine?.ruido.setEnabled(soundOn());
    engine?.ruido.setVolume(soundVolume());
    l();
  };
  addEventListener("storage", storage);
  return () => (removeEventListener(CHANGED, l), removeEventListener("storage", storage));
};

export const useSound = () => useSyncExternalStore(onChange, soundOn);
export const useSoundVolume = () => useSyncExternalStore(onChange, soundVolume);

/** A cue, with how it's played: a name, or a name and its options. */
export type Cue = SoundName | [SoundName, PlayOptions];

/** Something done: saved, added, asked. */
export const DONE: Cue = ["success", { emphasis: "subtle" }];
/** Something of yours went on the panel: the moment the whole app is for. */
export const ON_AIR: Cue = "onAir";

let pressed = false;
/** Whether the page has been pressed yet: browsers let nothing sound before that. */
const allowed = () => pressed || !!navigator.userActivation?.hasBeenActive;

/** Play the sound of an outcome: saved, on the panel, refused. */
export function cue(c: Cue | null | undefined) {
  if (!c || !engine || !allowed()) return;
  if (typeof c === "string") engine.ruido.play(c);
  else engine.ruido.play(c[0], c[1]);
}

/** Play a sound for as long as something takes. Returns the way to end it, which must be called. */
export function hold(name: "sending" | "power"): () => void {
  const handle = engine && allowed() ? engine.ruido.start(name satisfies SoundName) : null;
  return () => handle?.release();
}

/** A pen on the paper: `move` it with its speed (0 to 1) and where it is (-1 to 1), then `lift` it. */
export type PenSound = { move: (speed: number, pan: number) => void; lift: () => void };

/** Put a pen to the paper, by its name in the toolbar. Null when it has no sound, or sound is off. */
export function penSound(name: string): PenSound | null {
  if (!engine?.ruido.isEnabled() || !Object.hasOwn(engine.pens.PENS, name)) return null;
  const { ruido, paper, pens } = engine;
  pens.penDown();
  let handle: Handle | null = ruido.start(paper.penCue(name as PenName));
  return {
    move: (speed, pan) => handle && pens.movePen(speed, pan),
    lift: () => {
      handle?.release();
      handle = null;
    },
  };
}

// ── What each control sounds like ───────────────────────────────────────────

// Two octaves of the pentatonic, in semitones: what rows of options climb.
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16];
/** The note for a place in a row; long rows go back down, then up again. */
const note = (i: number) => {
  const turn = SCALE.length - 1;
  const at = i % (2 * turn);
  return SCALE[at > turn ? 2 * turn - at : at];
};
/** The note for a place along a slider, from 0 to 1. */
const along = (at: number) => SCALE[Math.round(Math.min(1, Math.max(0, at)) * (SCALE.length - 1))];

/** Where a control is in its row, as a note, so each option of a set has its own. */
function place(el: Element, row: string, items: string): number {
  const all = el.closest(row)?.querySelectorAll(items);
  return all ? note(Math.max(0, [...all].indexOf(el))) : 0;
}

const CONTROLS = [
  "button",
  "a[href]",
  "summary",
  "label",
  "select",
  "input",
  "textarea",
  "[contenteditable]",
  "[role=button]",
  "[role=switch]",
  "[role=checkbox]",
  "[role=radio]",
  "[role=tab]",
  "[role=option]",
  "[role^=menuitem]",
].join(",");
/** Fields sound as you write in them or change them, not as you press them. */
const FIELDS = 'select, textarea, [contenteditable]:not([contenteditable="false"]), input:not([type="button"], [type="submit"], [type="file"])';
/** Some buttons do the same thing wherever they are, the pens' own toolbar included. */
const LABELLED: Record<string, Cue> = { Undo: "back", Redo: "forward", Clear: "remove" };

/** The cue a control's job calls for, from what it already says about itself. */
function cueFor(el: Element): Cue | null {
  const own = el.getAttribute("data-sound");
  if (own) return own as SoundName;
  if (el.matches(FIELDS)) return null;
  const role = el.getAttribute("role");
  const label = LABELLED[el.getAttribute("aria-label") ?? ""];
  if (label) return label;
  if (role === "switch" || role === "checkbox" || role === "menuitemcheckbox") return ["toggle", { pitch: el.getAttribute("aria-checked") === "true" ? -5 : 0 }];
  if (el.hasAttribute("aria-pressed")) {
    if (el.closest('[class*="Draw_toolbar"]')) return ["tool", { pitch: place(el, '[class*="Draw_toolbar"]', "[aria-pressed]") - 5 }];
    return ["toggle", { pitch: el.getAttribute("aria-pressed") === "true" ? -5 : 0 }];
  }
  if (role === "radio" || role === "tab" || role === "option" || role === "menuitemradio") {
    const chosen = el.getAttribute("aria-checked") === "true" || el.getAttribute("aria-selected") === "true";
    return ["select", { pitch: place(el, "[role=radiogroup], [role=tablist], [role=listbox], [role=menu]", `[role=${role}]`), emphasis: chosen ? "subtle" : "normal" }];
  }
  if (el.classList.contains("danger")) return "remove";
  if (role === "menuitem") return "select";
  if (el.getAttribute("aria-expanded") === "true") return ["close", { emphasis: "subtle" }];
  if (el.hasAttribute("aria-expanded") || el.hasAttribute("aria-haspopup")) return ["open", { emphasis: "subtle" }];
  // A link turns the page; one that opens a tab or downloads leaves this page where it is.
  if (el instanceof HTMLAnchorElement && !el.target && !el.hasAttribute("download"))
    return ["turn", { pitch: place(el, "nav", "a[href]"), emphasis: el.hasAttribute("aria-current") ? "subtle" : "normal" }];
  if (el.classList.contains("primary")) return ["tap", { emphasis: "strong" }];
  return "tap";
}

/** The control under an event, if it should sound. */
function controlAt(e: Event): Element | null {
  if (!(e.target instanceof Element)) return null;
  let el: Element | null = e.target.closest(`${CONTROLS}, [data-sound]`);
  // The dark around a sheet closes it, but the sheet itself is inside it and doesn't.
  if (el && !el.matches(CONTROLS) && el !== e.target) return null;
  if (el instanceof HTMLLabelElement) el = el.control;
  if (!el || el.matches(":disabled") || el.closest("[aria-disabled=true], [data-quiet]")) return null;
  return el;
}

/** The press under way: what's under it, and whether it has already sounded. */
let press: { el: Element | null; x: number; y: number; t: number; moved: boolean; sounded: boolean } | null = null;

/** A mouse sounds as it goes down, like a real button. A finger may be about to scroll, and a card about to be dragged. */
function onDown(e: PointerEvent) {
  pressed ||= e.pointerType === "mouse";
  if (!e.isPrimary) return;
  const el = controlAt(e);
  const sounded = !!el && e.pointerType === "mouse" && e.button === 0 && !el.closest("[data-sort-id]");
  press = { el, x: e.clientX, y: e.clientY, t: e.timeStamp, moved: false, sounded };
  if (sounded) cue(cueFor(el));
}

function onMove(e: PointerEvent) {
  if (press && e.isPrimary && Math.hypot(e.clientX - press.x, e.clientY - press.y) > 6) press.moved = true;
}

/** Everything that hasn't sounded yet: fingers, cards that weren't dragged, and Enter and Space. */
function onClick(e: MouseEvent) {
  // A click made by code, such as a button opening a file picker, was heard as the button.
  if (!e.isTrusted) return;
  pressed = true;
  const el = controlAt(e);
  // A label is clicked, then the control it names is: only the second counts.
  if (!el || !el.contains(e.target as Element)) return;
  const was = e.detail === 0 ? null : press;
  if (was?.sounded && was.el === el) return;
  // Let go after dragging a card, or holding it long enough to lift it (sortable.ts): that made its own sounds.
  if (was && el.closest("[data-sort-id]") && (was.moved || e.timeStamp - was.t > 300)) return;
  cue(cueFor(el));
}

/** Writing in a field, whatever keyboard it came from. Never in a password. */
function onWrite(e: InputEvent) {
  const el = e.target;
  if (!(el instanceof Element) || el.closest("[data-quiet], [type=password]")) return;
  const { inputType: how, data } = e;
  if (how.startsWith("delete")) {
    // Nothing left to rub out.
    const text = el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement ? el.value : el.textContent;
    if (text) cue("erase");
  } else if (how === "insertLineBreak" && el instanceof HTMLInputElement) {
    // Enter in a one-line field presses the form's button, and that sounds.
  } else if (how === "insertLineBreak" || how === "insertParagraph" || how.startsWith("insertFrom")) cue(["type", { emphasis: "strong" }]);
  else if (how.startsWith("insert")) cue(data === " " ? ["type", { pitch: -1.5 }] : "type");
}

/** Each step of a slider is a notch, higher the further along it is. */
function onSlide(e: Event) {
  const el = e.target;
  if (!(el instanceof HTMLInputElement) || el.type !== "range" || el.closest("[data-quiet]")) return;
  const [min, max] = [Number(el.min || 0), Number(el.max || 100)];
  cue(["detent", { pitch: along((el.valueAsNumber - min) / (max - min || 1)) }]);
}

/** Something picked from the browser's own list, calendar or clock. */
function onPicked(e: Event) {
  const el = e.target;
  if (!(el instanceof Element) || el.closest("[data-quiet]")) return;
  if (el instanceof HTMLSelectElement) cue(["select", { pitch: note(Math.max(0, el.selectedIndex)) }]);
  else if (el instanceof HTMLInputElement && ["date", "time", "color"].includes(el.type)) cue("select");
}

let started = false;

/** Once, as the page starts. Sound plays from the first press; browsers keep it quiet until then. */
export function startSound() {
  if (started) return;
  started = true;
  // Without its sounds the app still works, so a failed download isn't worth more than a line in the console.
  load().catch((err) => console.warn("No sound:", err));
  // On the window and first in line: before a handler takes the control away, or changes what it says it is.
  const first = { capture: true, passive: true };
  addEventListener("pointerdown", onDown, first);
  addEventListener("pointermove", onMove, first);
  addEventListener("click", onClick, first);
  addEventListener("beforeinput", onWrite, first);
  addEventListener("input", onSlide, first);
  addEventListener("change", onPicked, first);
}
