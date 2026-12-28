// The sound of drawing: each pen scratches, hisses or swishes in its own way while it moves, and goes quiet when it stops.
// This watches the hand; what each pen sounds like is in pens.ts.
import { penSound, type PenSound } from "./sound";

/** The pen in hand, read off the toolbar: the pressed button with a tool's name. */
function penIn(root: HTMLElement): PenSound | null {
  for (const b of root.querySelectorAll('[class*="Draw_toolbar"] [aria-pressed="true"]')) {
    const pen = penSound(b.getAttribute("aria-label") ?? "");
    if (pen) return pen;
  }
  return null;
}

/** Sound the pens on the drawing under `root`. Returns the way to stop. */
export function inkSounds(root: HTMLElement): () => void {
  let stroke: { id: number; pen: PenSound; x: number; y: number; t: number; speed: number } | null = null;

  const down = (e: PointerEvent) => {
    if (stroke || !(e.target as Element).closest?.('[class*="Draw_surface"]')) return;
    const pen = penIn(root);
    if (pen) stroke = { id: e.pointerId, pen, x: e.clientX, y: e.clientY, t: e.timeStamp, speed: 0 };
  };

  const move = (e: PointerEvent) => {
    if (!stroke || e.pointerId !== stroke.id) return;
    const dt = Math.max(1, e.timeStamp - stroke.t);
    const speed = Math.hypot(e.clientX - stroke.x, e.clientY - stroke.y) / dt;
    stroke.speed = stroke.speed * 0.7 + speed * 0.3;
    Object.assign(stroke, { x: e.clientX, y: e.clientY, t: e.timeStamp });
    // Heard from where it is on the page, a little: enough to notice on headphones.
    stroke.pen.move(Math.min(1, stroke.speed / 1.5), (e.clientX / innerWidth - 0.5) * 0.6);
  };

  const lift = () => {
    stroke?.pen.lift();
    stroke = null;
  };
  const up = (e: PointerEvent) => e.pointerId === stroke?.id && lift();

  root.addEventListener("pointerdown", down, true);
  addEventListener("pointermove", move, true);
  addEventListener("pointerup", up, true);
  addEventListener("pointercancel", up, true);
  return () => {
    root.removeEventListener("pointerdown", down, true);
    removeEventListener("pointermove", move, true);
    removeEventListener("pointerup", up, true);
    removeEventListener("pointercancel", up, true);
    lift();
  };
}
