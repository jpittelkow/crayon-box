// The idle hand (ADR 0044, "Help when stuck"; kitchen-plan.md phase C): after a while with no touch, a small hand
// shows the open step's movement once. This file says what that movement is, as plain data in the thing's units
// (no DOM): where the fingertip goes, and whether it taps, rubs, holds or points at the rail.
import { areasOf, bodyOf, railOf, type Recipe, type Step } from '../recipe';
import type { Pt } from './made';

/** No touch for this long, and the hand shows the step once. */
export const IDLE_MS = 8000;

export type Gesture =
  /** Taps at each point in turn: a pat, a topping dropped, a bite. */
  | { kind: 'tap'; points: Pt[] }
  /** Down at the first point, moving through the rest without lifting: rubbing sauce on, a trail of cheese. */
  | { kind: 'rub'; points: Pt[] }
  /** Down at the point and held there: pouring. */
  | { kind: 'hold'; points: [Pt] }
  /** A tap on one of the rail's buttons (`option` is its index): a step that is only a pick. */
  | { kind: 'rail'; option: number };

/** The movement that shows a step, or null when there is nothing to do (the oven). */
export function gestureFor(recipe: Recipe, step: Step): Gesture | null {
  const a = areasOf(recipe)[0];
  const at = (fx: number, fy: number): Pt => ({ x: a.cx + a.rx * fx, y: a.cy + a.ry * fy });
  switch (step.verb) {
    case 'press':
      return { kind: 'tap', points: [at(0, 0), at(0.35, -0.25), at(-0.3, 0.3)] };
    case 'spread':
      return { kind: 'rub', points: [at(-0.5, -0.4), at(0.45, -0.3), at(-0.45, 0), at(0.5, 0.1), at(-0.4, 0.4), at(0.4, 0.45)] };
    case 'sprinkle':
      return { kind: 'rub', points: [at(-0.55, -0.1), at(-0.15, 0.15), at(0.2, -0.15), at(0.55, 0.1)] };
    case 'place':
      return { kind: 'tap', points: [at(-0.35, -0.3), at(0.35, -0.1), at(-0.05, 0.4)] };
    case 'pour':
      return { kind: 'hold', points: [at(0, 0)] };
    case 'choose': {
      // A pick other than the one picked to begin with: the second button, when there is one.
      const n = railOf(step)?.options.length ?? 0;
      return n ? { kind: 'rail', option: Math.min(1, n - 1) } : null;
    }
    case 'eat': {
      const b = bodyOf(recipe);
      return { kind: 'tap', points: [{ x: b.cx + b.rx * 0.6, y: b.cy - b.ry * 0.35 }, { x: b.cx + b.rx * 0.35, y: b.cy - b.ry * 0.55 }] };
    }
    case 'cook':
      return null;
  }
}
