import { describe, expect, it } from 'vitest';
import { gestureFor } from './make/hint';
import { bodyOf, inArea, inOval, railOf } from './recipe';
import { CUPCAKE } from './recipes/cupcake';
import { PIZZA } from './recipes/pizza';

// The idle hand (ADR 0044, "Help when stuck"): what it shows for each step of each recipe.

describe('the idle hand', () => {
  for (const recipe of [PIZZA, CUPCAKE]) {
    it(`shows every step of the ${recipe.id} but the oven, each touch where that step works`, () => {
      for (const step of recipe.steps) {
        const g = gestureFor(recipe, step);
        if (step.verb === 'cook') {
          expect(g, step.id).toBeNull();
          continue;
        }
        expect(g, step.id).not.toBeNull();
        if (!g || g.kind === 'rail') continue;
        expect(g.points.length, step.id).toBeGreaterThan(0);
        for (const p of g.points) {
          // Bites land on the thing; everything else where layers, bits and pieces go.
          if (step.verb === 'eat') expect(inOval(bodyOf(recipe), p.x, p.y), step.id).toBe(true);
          else expect(inArea(recipe, p.x, p.y), step.id).toBe(true);
        }
      }
    });
  }

  it('taps, rubs or holds as the verb asks', () => {
    const kind = (id: string) => {
      const recipe = PIZZA.steps.some((s) => s.id === id) ? PIZZA : CUPCAKE;
      return gestureFor(recipe, recipe.steps.find((s) => s.id === id)!)?.kind;
    };
    const verbs = Object.fromEntries([...PIZZA.steps, ...CUPCAKE.steps].map((s) => [s.verb, s.id]));
    expect(kind(verbs.press)).toBe('tap');
    expect(kind(verbs.spread)).toBe('rub');
    expect(kind(verbs.sprinkle)).toBe('rub');
    expect(kind(verbs.place)).toBe('tap');
    expect(kind(verbs.pour)).toBe('hold');
    expect(kind(verbs.eat)).toBe('tap');
  });

  it('a step that is only a pick points at a rail button other than the one picked to begin with', () => {
    const choose = CUPCAKE.steps.find((s) => s.verb === 'choose')!;
    const g = gestureFor(CUPCAKE, choose);
    expect(g).toEqual({ kind: 'rail', option: 1 });
    expect(railOf(choose)!.options.length).toBeGreaterThan(1);
  });
});
