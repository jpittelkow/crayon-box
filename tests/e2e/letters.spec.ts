import { expect, test, type Page } from '@playwright/test';
import { glyph, type Pt } from '../../src/games/letters/glyphs';
import { openParentArea } from './helpers';

// Letter practice (ADR 0026, 0028): practice, the game path, tracing with fingers and a pen, and the parent's settings.

/**
 * Opens the app ready for Letters (it shows by default, ADR 0045). Unless `howTo`, the Star kid has already seen the
 * first-time how-to (ADR 0037), so a test opens the letter it picks; with `howTo: 'away'` it was seen, but the last
 * letter was opened long ago.
 */
async function readyLetters(page: Page, opts: { howTo?: boolean | 'away' } = {}): Promise<void> {
  await page.goto('/');
  if (opts.howTo !== true) {
    await seedProgress(page, opts.howTo === 'away' ? { demoSeen: true, lastPlayed: '2026-01-01' } : { demoSeen: true });
  }
}

/** Writes the Star kid's letters progress straight into the app's storage (it is read when Letters opens). */
async function seedProgress(page: Page, progress: Record<string, unknown>): Promise<void> {
  // The kids show once the app has opened (and made) its database.
  await expect(page.getByRole('button', { name: 'Star kid' })).toBeVisible();
  await page.evaluate(async (progress) => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const open = indexedDB.open('crayon-box');
      open.onsuccess = () => resolve(open.result);
      open.onerror = () => reject(open.error);
    });
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction('files', 'readwrite');
      tx.objectStore('files').put({ kind: 'json', json: JSON.stringify(progress) }, 'games/letters/kids/star/progress.json');
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  }, progress);
}

async function openLetters(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Star kid' }).tap();
  await page.getByRole('button', { name: 'Letters', exact: true }).tap();
  await expect(page.locator('[data-screen="letters-start"]')).toBeVisible();
}

/** Glyph units to viewport coordinates, through the tracing picture's own transform. */
async function toScreen(page: Page, pts: Pt[]): Promise<Pt[]> {
  return page.evaluate((pts) => {
    const svg = document.querySelector<SVGSVGElement>('.letters-svg')!;
    const m = svg.getScreenCTM()!;
    return pts.map((p) => {
      const q = new DOMPoint(p.x, p.y).matrixTransform(m);
      return { x: q.x, y: q.y };
    });
  }, pts);
}

/** One finger along each path, one after the other, with raw touch events. */
async function drag(page: Page, paths: Pt[][]): Promise<void> {
  const cdp = await page.context().newCDPSession(page);
  for (const path of paths) {
    const screen = await toScreen(page, path);
    const at = (p: Pt) => [{ x: p.x, y: p.y, id: 1, radiusX: 4, radiusY: 4 }];
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: at(screen[0]) });
    for (const p of screen.slice(1)) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: at(p) });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  }
  await cdp.detach();
}

/** Traces a letter as drawn: every stroke, a point every few units. */
async function trace(page: Page, ch: string): Promise<void> {
  await drag(
    page,
    glyph(ch).strokes.map((s) => s.filter((_, i) => i % 4 === 0 || i === s.length - 1)),
  );
}

const traceScreen = (page: Page) => page.locator('[data-screen="letters-trace"]');

/** Traces a letter, sees it is ready but not yet done, and taps the big check (ADR 0028). */
async function traceAndConfirm(page: Page, ch: string): Promise<void> {
  await trace(page, ch);
  await expect(traceScreen(page)).toHaveAttribute('data-done', 'ready');
  await expect(page.locator('.letters-done-star')).toHaveCount(0);
  await page.getByRole('button', { name: 'Done', exact: true }).tap();
  await expect(traceScreen(page)).toHaveAttribute('data-done', 'true');
}

// The pulsing stops and arrows never hold still, so Playwright could not tap them; motion is off here.
test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
});

test('letters show on the home screen by default, and a parent can hide them', async ({ page }) => {
  await readyLetters(page);
  await openLetters(page);
  await expect(page.getByRole('button', { name: 'Practice' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Game' })).toBeVisible();

  // Hidden: the other games still show, Letters doesn't (ADR 0045).
  await page.goto('/');
  await openParentArea(page);
  await page.getByText('Show Letters').click();
  await page.getByRole('button', { name: 'Back to the kids' }).click();
  await page.getByRole('button', { name: 'Star kid' }).tap();
  await expect(page.locator('[data-screen="home"]')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Coloring', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Letters', exact: true })).toHaveCount(0);
});

test('practice: every letter is open; tracing one gives it a star and the arrow goes to the next', async ({ page }) => {
  await readyLetters(page);
  await openLetters(page);
  await page.getByRole('button', { name: 'Practice' }).tap();
  await expect(page.locator('.letters-tile')).toHaveCount(26);
  await page.getByRole('button', { name: 'Letter L', exact: true }).tap();
  await expect(traceScreen(page)).toHaveAttribute('data-letter', 'L');
  // Where to start: a pulsing dot, a finger on it, and an arrow.
  await expect(page.locator('.letters-pulse')).toHaveCount(1);
  await expect(page.locator('.letters-finger')).toHaveCount(1);
  await expect(page.locator('.letters-arrows [data-stroke]')).toHaveCount(1);

  await traceAndConfirm(page, 'L');
  await expect(page.locator('.letters-finger')).toHaveCount(0);
  await page.getByRole('button', { name: 'Next letter' }).tap();
  await expect(traceScreen(page)).toHaveAttribute('data-letter', 'M');
  await page.getByRole('button', { name: 'Back' }).tap();
  await expect(page.getByRole('button', { name: 'Letter L, has a star' })).toBeVisible();
});

/** Records every clip the app plays through an audio element (the narrator and parent recordings). */
async function logClips(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const w = window as unknown as { __clips: string[] };
    w.__clips = [];
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () {
      w.__clips.push(this.currentSrc || this.src);
      return play.call(this);
    };
  });
}

/** The narrator's clips played so far, by name (`letter-L`, `sound-L`, `praise-wow`). */
async function clipsSaid(page: Page): Promise<string[]> {
  const all = await page.evaluate(() => (window as unknown as { __clips: string[] }).__clips);
  return all.map((c) => /\/voice\/([A-Za-z0-9-]+)\.mp3/.exec(c)?.[1] ?? c);
}

const isPraise = (c: string) => c.startsWith('praise-');

test("a finished letter: the narrator says its name, then a word of praise (ADR 0032)", async ({ page }) => {
  await logClips(page);
  await readyLetters(page);
  await openLetters(page);
  await page.getByRole('button', { name: 'Practice' }).tap();
  await page.getByRole('button', { name: 'Letter L', exact: true }).tap();
  await traceAndConfirm(page, 'L');
  await expect.poll(async () => (await clipsSaid(page)).some(isPraise)).toBe(true);
  const said = await clipsSaid(page);
  const name = said.lastIndexOf('letter-L');
  const praise = said.findIndex(isPraise);
  expect(name).toBeGreaterThanOrEqual(0);
  expect(praise).toBeGreaterThan(name);
});

test("a letter's name is said as it opens, from the grid and from the next arrow (ADR 0037)", async ({ page }) => {
  await logClips(page);
  await readyLetters(page);
  await openLetters(page);
  await page.getByRole('button', { name: 'Practice' }).tap();
  await page.getByRole('button', { name: 'Letter L', exact: true }).tap();
  await expect.poll(() => clipsSaid(page)).toEqual(['letter-L']);
  await traceAndConfirm(page, 'L');
  await page.getByRole('button', { name: 'Next letter' }).tap();
  await expect.poll(async () => (await clipsSaid(page)).at(-1)).toBe('letter-M');
  // Name by default: no letter sounds.
  expect((await clipsSaid(page)).filter((c) => c.startsWith('sound-'))).toEqual([]);
});

test('the parent setting says the name then the sound, or the sound alone (ADR 0037)', async ({ page }) => {
  await logClips(page);
  await readyLetters(page);
  await openParentArea(page);
  await page.getByRole('button', { name: 'Letters', exact: true }).click();
  const saying = page.getByRole('group', { name: 'What is said with a letter' });
  await expect(saying.getByRole('button', { name: 'Its name' })).toHaveAttribute('aria-pressed', 'true');
  await saying.getByRole('button', { name: 'Name, then sound' }).click();
  await page.getByRole('button', { name: 'Back to the kids' }).click();

  await openLetters(page);
  await page.getByRole('button', { name: 'Practice' }).tap();
  await page.getByRole('button', { name: 'Letter L', exact: true }).tap();
  await expect.poll(() => clipsSaid(page)).toEqual(['letter-L', 'sound-L']);
  await traceAndConfirm(page, 'L');
  await expect.poll(async () => (await clipsSaid(page)).some(isPraise), { timeout: 15_000 }).toBe(true);
  expect((await clipsSaid(page)).slice(2)).toEqual(['letter-L', 'sound-L', expect.stringMatching(/^praise-/)]);

  // Sound only.
  await page.goto('/');
  await openParentArea(page);
  await page.getByRole('button', { name: 'Letters', exact: true }).click();
  await page.getByRole('group', { name: 'What is said with a letter' }).getByRole('button', { name: 'Its sound' }).click();
  await page.getByRole('button', { name: 'Back to the kids' }).click();
  await openLetters(page);
  await page.evaluate(() => ((window as unknown as { __clips: string[] }).__clips = []));
  await page.getByRole('button', { name: 'Practice' }).tap();
  await page.getByRole('button', { name: 'Letter B', exact: true }).tap();
  await expect.poll(() => clipsSaid(page)).toEqual(['sound-B']);
});

/**
 * Moves one finger with synthetic pointer events, all in one go so no timer runs in between, and reads after each
 * step whether the drawing sound is on (the trace screen's `data-drawing`).
 */
async function drawingWhile(page: Page, steps: { type: 'down' | 'move' | 'up'; at: Pt }[]): Promise<string[]> {
  const screen = await toScreen(page, steps.map((s) => s.at));
  return page.evaluate(
    ({ steps, screen }) => {
      const svg = document.querySelector('.letters-svg')!;
      const host = document.querySelector<HTMLElement>('[data-screen="letters-trace"]')!;
      return steps.map((s, i) => {
        const type = s.type === 'down' ? 'pointerdown' : s.type === 'move' ? 'pointermove' : 'pointerup';
        const at = { clientX: screen[i].x, clientY: screen[i].y };
        svg.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerType: 'touch', pointerId: 5, width: 10, height: 10, ...at }));
        return host.dataset.drawing ?? '';
      });
    },
    { steps, screen },
  );
}

test('the drawing sound plays only while a finger moves on the road, and just stops off it (ADR 0037)', async ({ page }) => {
  await readyLetters(page);
  await openLetters(page);
  await page.getByRole('button', { name: 'Practice' }).tap();
  await page.getByRole('button', { name: 'Letter L', exact: true }).tap();
  const down = glyph('L').strokes[0];
  const on = (i: number) => down[i];
  const off = (p: Pt) => ({ x: p.x + 40, y: p.y });
  const states = await drawingWhile(page, [
    { type: 'down', at: on(10) },
    { type: 'move', at: on(20) },
    { type: 'move', at: on(30) },
    { type: 'move', at: off(on(40)) },
    { type: 'move', at: off(on(50)) },
    { type: 'move', at: on(60) },
    { type: 'up', at: on(60) },
  ]);
  expect(states).toEqual(['false', 'true', 'true', 'false', 'false', 'true', 'false']);
  // Held still on the road, it stops too.
  await drawingWhile(page, [
    { type: 'down', at: on(10) },
    { type: 'move', at: on(20) },
  ]);
  await expect(traceScreen(page)).toHaveAttribute('data-drawing', 'false');
});

test('a chime for each finished stroke, but not the last: the letter itself is ready then (ADR 0037)', async ({ page }) => {
  await readyLetters(page);
  await openLetters(page);
  await page.getByRole('button', { name: 'Practice' }).tap();
  await page.getByRole('button', { name: 'Letter E', exact: true }).tap();
  await expect(traceScreen(page)).not.toHaveAttribute('data-chimes');
  await drag(page, [glyph('E').strokes[0].filter((_, i, a) => i % 4 === 0 || i === a.length - 1)]);
  await expect(traceScreen(page)).toHaveAttribute('data-chimes', '1');
  await traceAndConfirm(page, 'E');
  await expect(traceScreen(page)).toHaveAttribute('data-chimes', String(glyph('E').strokes.length - 1));
});

test("the app's Sounds switch silences the narrator, the drawing sound and the chimes (ADR 0037)", async ({ page }) => {
  await logClips(page);
  await readyLetters(page);
  await openParentArea(page);
  await page.getByRole('switch', { name: /^Sounds/ }).click();
  await page.getByRole('button', { name: 'Back to the kids' }).click();
  await openLetters(page);
  await page.getByRole('button', { name: 'Practice' }).tap();
  await page.getByRole('button', { name: 'Letter E', exact: true }).tap();
  const down = glyph('E').strokes[0];
  const states = await drawingWhile(page, [
    { type: 'down', at: down[5] },
    { type: 'move', at: down[15] },
    { type: 'up', at: down[15] },
  ]);
  expect(states).toEqual(['false', 'false', 'false']);
  await page.getByRole('button', { name: 'Wipe' }).tap();
  await traceAndConfirm(page, 'E');
  await expect(traceScreen(page)).not.toHaveAttribute('data-chimes');
  // Give a praise clip time to have started, then check nothing was said.
  await page.waitForTimeout(1500);
  expect(await clipsSaid(page)).toEqual([]);
});

// ---- The hint ladder (ADR 0037, hints.ts): real time, 5 s, 5 s more, then 8 s more ----

/** Opens a letter from practice, logging clips. */
async function openLetter(page: Page, ch: string): Promise<void> {
  await openLetters(page);
  await page.getByRole('button', { name: 'Practice' }).tap();
  await page.getByRole('button', { name: `Letter ${ch}`, exact: true }).tap();
  await expect(traceScreen(page)).toHaveAttribute('data-letter', ch);
}

/** A finger down (or up) on the letter at a glyph point, as one synthetic pointer event. */
async function finger(page: Page, type: 'pointerdown' | 'pointerup', at: Pt): Promise<void> {
  const [p] = await toScreen(page, [at]);
  await page.evaluate(
    ({ type, p }) => {
      document
        .querySelector('.letters-svg')!
        .dispatchEvent(new PointerEvent(type, { bubbles: true, pointerType: 'touch', pointerId: 11, width: 10, height: 10, clientX: p.x, clientY: p.y }));
    },
    { type, p },
  );
}

const ladder = { timeout: 15_000 };

test('a kid who does nothing sees step 1, then 2, then 3, each said (ADR 0037)', async ({ page }) => {
  test.setTimeout(90_000);
  await logClips(page);
  await readyLetters(page);
  await openLetter(page, 'L');
  // Step 1 at 5 s: the dot pulses bigger and the arrow wiggles; "Start at the green dot.".
  await expect(traceScreen(page)).toHaveAttribute('data-hints', '1', ladder);
  await expect(traceScreen(page)).toHaveAttribute('data-nudge', 'dot');
  await expect.poll(() => clipsSaid(page)).toEqual(['letter-L', 'tip-start-dot']);
  // Step 2, 5 s later: the fingertip runs along the stroke, "Down." then "Across." at the corner.
  await expect(traceScreen(page)).toHaveAttribute('data-hints', '1 2', ladder);
  await expect(page.locator('.letters-demo .letters-hint')).toHaveCount(1);
  await expect.poll(() => clipsSaid(page)).toEqual(['letter-L', 'tip-start-dot', 'stroke-down', 'stroke-across']);
  // Step 3, 8 s later: the whole letter with its words, then the start dot and "Your turn!".
  await expect(traceScreen(page)).toHaveAttribute('data-hints', '1 2 3', ladder);
  await expect
    .poll(() => clipsSaid(page), ladder)
    .toEqual(['letter-L', 'tip-start-dot', 'stroke-down', 'stroke-across', 'stroke-down', 'stroke-across', 'demo-your-turn']);
  await expect(traceScreen(page)).toHaveAttribute('data-nudge', 'dot');
  await expect(page.locator('.letters-demo')).toHaveCount(0);
  // Then it rests, and a finished letter with that much help gets no "All by yourself!".
  await traceAndConfirm(page, 'L');
  await expect.poll(async () => (await clipsSaid(page)).some(isPraise), ladder).toBe(true);
  expect(await clipsSaid(page)).not.toContain('praise-by-yourself');
});

test('a finger on the letter holds the hints back, and touching it stops a hint being said (ADR 0037)', async ({ page }) => {
  test.setTimeout(90_000);
  await logClips(page);
  await readyLetters(page);
  await openLetter(page, 'L');
  // A finger held down beside the letter past 5 s: nothing shown, nothing said.
  const beside = { x: 85, y: 40 };
  await finger(page, 'pointerdown', beside);
  await page.waitForTimeout(6500);
  expect(await traceScreen(page).getAttribute('data-hints')).toBeNull();
  expect(await clipsSaid(page)).toEqual(['letter-L']);
  await finger(page, 'pointerup', beside);
  // Step 1 comes 5 s after the lift; the finger was not on the dot, so it is "Start at the top.".
  await expect(traceScreen(page)).toHaveAttribute('data-hints', '1', ladder);
  await expect.poll(() => clipsSaid(page)).toEqual(['letter-L', 'tip-top']);
  // At step 2, a touch the moment the fingertip starts: it stops, and "Across." is never said.
  const stopped = await page.evaluate(
    () =>
      new Promise<number>((resolve) => {
        const host = document.querySelector<HTMLElement>('[data-screen="letters-trace"]')!;
        new MutationObserver((_, obs) => {
          if (host.dataset.hints !== '1 2') return;
          obs.disconnect();
          host.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'touch', pointerId: 12, clientX: 5, clientY: 400 }));
          host.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerType: 'touch', pointerId: 12, clientX: 5, clientY: 400 }));
          resolve(document.querySelectorAll('.letters-demo').length);
        }).observe(host, { attributes: true, attributeFilter: ['data-hints'] });
      }),
  );
  expect(stopped).toBe(0);
  await page.waitForTimeout(3000);
  expect(await clipsSaid(page)).not.toContain('stroke-across');
});

test('a parent turns the spoken tips off; the hints still show (ADR 0037)', async ({ page }) => {
  test.setTimeout(60_000);
  await logClips(page);
  await readyLetters(page);
  await openParentArea(page);
  await page.getByRole('button', { name: 'Letters', exact: true }).click();
  const tips = page.getByRole('switch', { name: /^Spoken tips/ });
  await expect(tips).toBeChecked();
  await tips.click();
  await page.getByRole('button', { name: 'Back to the kids' }).click();
  await openLetter(page, 'L');
  await expect(traceScreen(page)).toHaveAttribute('data-hints', '1', ladder);
  await expect(traceScreen(page)).toHaveAttribute('data-nudge', 'dot');
  await expect(traceScreen(page)).toHaveAttribute('data-hints', '1 2', ladder);
  await page.waitForTimeout(2500);
  // The letter's name is still said; no tip and no stroke word.
  expect(await clipsSaid(page)).toEqual(['letter-L']);
});

test('all traced, the check pulses bigger and "Tap the check!" comes after 4 s (ADR 0037)', async ({ page }) => {
  test.setTimeout(60_000);
  await logClips(page);
  await readyLetters(page);
  await openLetter(page, 'L');
  await trace(page, 'L');
  await expect(traceScreen(page)).toHaveAttribute('data-done', 'ready');
  await expect(page.locator('.letters-confirm.is-nudged')).toHaveCount(1);
  await expect.poll(async () => (await clipsSaid(page)).at(-1), ladder).toBe('tip-tap-check');
  // A letter traced with no hint past the dot: "All by yourself!" may come up (never checked by chance here).
  await page.getByRole('button', { name: 'Done', exact: true }).tap();
  await expect(traceScreen(page)).toHaveAttribute('data-done', 'true');
});

// ---- The first-time how-to (ADR 0037, plan phase D) ----

const howTo = { timeout: 20_000 };

test("a new kid's first letter starts with the how-to: L shown, then the kid traces it, then the letter picked", async ({ page }) => {
  test.setTimeout(90_000);
  await logClips(page);
  await readyLetters(page, { howTo: true });
  await openLetters(page);
  await page.getByRole('button', { name: 'Practice' }).tap();
  await page.getByRole('button', { name: 'Letter B', exact: true }).tap();
  // The how-to's letter, on the real tracing screen: "Watch me.", a fingertip drawing it, "Down." "Across.".
  await expect(traceScreen(page)).toHaveAttribute('data-letter', 'L');
  await expect(traceScreen(page)).toHaveAttribute('data-how-to', 'playing');
  await expect(page.locator('.letters-demo .letters-hint')).toHaveCount(1, howTo);
  await expect(traceScreen(page)).toHaveAttribute('data-how-to', 'done', howTo);
  await expect
    .poll(() => clipsSaid(page), howTo)
    .toEqual(['demo-watch', 'stroke-down', 'stroke-across', 'demo-your-turn']);
  // The kid's turn: the drawing cleared, the start dot pulsing bigger, no hint shown yet.
  await expect(page.locator('.letters-demo')).toHaveCount(0);
  await expect(traceScreen(page)).toHaveAttribute('data-nudge', 'dot');
  expect(await traceScreen(page).getAttribute('data-hints')).toBeNull();
  await traceAndConfirm(page, 'L');
  await expect.poll(async () => (await clipsSaid(page)).some(isPraise), howTo).toBe(true);
  // Then the letter the kid picked, and L has its star.
  await page.getByRole('button', { name: 'Next letter' }).tap();
  await expect(traceScreen(page)).toHaveAttribute('data-letter', 'B');
  await expect(traceScreen(page)).not.toHaveAttribute('data-how-to');
  await page.getByRole('button', { name: 'Back' }).tap();
  await expect(page.getByRole('button', { name: 'Letter L, has a star' })).toBeVisible();
});

test("a touch ends the how-to at once; it doesn't come back until a parent asks (ADR 0037)", async ({ page }) => {
  test.setTimeout(90_000);
  await logClips(page);
  await readyLetters(page, { howTo: true });
  await openLetters(page);
  await page.getByRole('button', { name: 'Practice' }).tap();
  await page.getByRole('button', { name: 'Letter E', exact: true }).tap();
  await expect(traceScreen(page)).toHaveAttribute('data-letter', 'L');
  await expect(page.locator('.letters-demo')).toHaveCount(1, howTo);
  // A touch beside the letter while the fingertip draws: the show is gone in the same moment.
  const after = await page.evaluate(() => {
    const host = document.querySelector<HTMLElement>('[data-screen="letters-trace"]')!;
    const at = { bubbles: true, pointerType: 'touch', pointerId: 21, clientX: 5, clientY: 400 };
    host.dispatchEvent(new PointerEvent('pointerdown', at));
    host.dispatchEvent(new PointerEvent('pointerup', at));
    return { shows: document.querySelectorAll('.letters-demo').length, howTo: host.dataset.howTo, showing: host.dataset.showing };
  });
  expect(after).toEqual({ shows: 0, howTo: 'stopped', showing: undefined });
  await page.waitForTimeout(3500);
  expect(await clipsSaid(page)).not.toContain('demo-your-turn');
  // It is the kid's turn: the same L traces and counts.
  await traceAndConfirm(page, 'L');
  await page.getByRole('button', { name: 'Back' }).tap();
  await page.getByRole('button', { name: 'Letter E', exact: true }).tap();
  await expect(traceScreen(page)).toHaveAttribute('data-letter', 'E');

  // Seen once, it stays seen when Letters opens again.
  await page.goto('/');
  await openLetters(page);
  await page.getByRole('button', { name: 'Practice' }).tap();
  await page.getByRole('button', { name: 'Letter E', exact: true }).tap();
  await expect(traceScreen(page)).toHaveAttribute('data-letter', 'E');

  // A parent's "Show how to trace again" brings it back, before that kid's next letter only.
  await page.goto('/');
  await openParentArea(page);
  await page.getByRole('button', { name: 'Letters', exact: true }).click();
  await expect(page.getByText('sit with the youngest')).toBeVisible();
  const again = page.locator('[data-kid="star"] [data-how-to]');
  await again.click();
  await expect(again).toBeDisabled();
  await page.getByRole('button', { name: 'Back to the kids' }).click();
  await openLetters(page);
  await page.getByRole('button', { name: 'Practice' }).tap();
  await page.getByRole('button', { name: 'Letter E', exact: true }).tap();
  await expect(traceScreen(page)).toHaveAttribute('data-letter', 'L');
  await expect(traceScreen(page)).toHaveAttribute('data-how-to', 'playing');
});

test('after 14 days away the how-to comes back (D7)', async ({ page }) => {
  await readyLetters(page, { howTo: 'away' });
  await openLetters(page);
  await page.getByRole('button', { name: 'Practice' }).tap();
  await page.getByRole('button', { name: 'Letter E', exact: true }).tap();
  await expect(traceScreen(page)).toHaveAttribute('data-letter', 'L');
  await expect(traceScreen(page)).toHaveAttribute('data-how-to', 'playing');
});

test('the game opens one letter at a time, easy ones first (D8)', async ({ page }) => {
  await readyLetters(page);
  await openLetters(page);
  await page.getByRole('button', { name: 'Game' }).tap();
  // Straight lines first: L F E H T I, then D P B R …
  const stops = page.locator('.letters-stop');
  await expect(stops).toHaveCount(10);
  expect(await stops.evaluateAll((all) => all.map((s) => (s as HTMLElement).dataset.letter).join(''))).toBe('LFEHTIDPBR');
  await expect(page.getByRole('button', { name: 'Letter L, next to trace' })).toBeVisible();
  await page.getByRole('button', { name: 'Letter F, locked' }).tap();
  await expect(page.locator('[data-screen="letters-path"]')).toBeVisible(); // a locked letter does nothing

  await page.getByRole('button', { name: 'Letter L, next to trace' }).tap();
  await traceAndConfirm(page, 'L');
  await page.getByRole('button', { name: 'Next letter' }).tap();
  await expect(traceScreen(page)).toHaveAttribute('data-letter', 'F');
  await page.getByRole('button', { name: 'Back' }).tap();
  await expect(page.getByRole('button', { name: 'Letter L, done' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Letter F, next to trace' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Letter E, locked' })).toBeVisible();
  // Practice stays A to Z.
  await page.getByRole('button', { name: 'Back' }).tap();
  await page.getByRole('button', { name: 'Practice' }).tap();
  expect(await page.locator('.letters-tile').evaluateAll((all) => all.map((t) => (t as HTMLElement).dataset.letter).join(''))).toBe(
    'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  );
});

test('a parent turns on lines and shapes for one kid: they come first, traced and named like letters (D9)', async ({ page }) => {
  await logClips(page);
  await readyLetters(page);
  await openParentArea(page);
  await page.getByRole('button', { name: 'Letters', exact: true }).click();
  const sets = page.getByRole('group', { name: 'Letter sets for Star' });
  const shapes = sets.getByRole('button', { name: '○ □ △', exact: true });
  await expect(shapes).toHaveAttribute('aria-pressed', 'false');
  await shapes.click();
  await expect(shapes).toHaveAttribute('aria-pressed', 'true');
  // Only for that kid.
  await expect(page.getByRole('group', { name: 'Letter sets for Heart' }).getByRole('button', { name: '○ □ △' })).toHaveAttribute(
    'aria-pressed',
    'false',
  );
  await page.getByRole('button', { name: 'Back to the kids' }).click();

  await openLetters(page);
  await page.getByRole('button', { name: 'Practice' }).tap();
  // The shapes' tab comes first and is open; eight tiles, each drawing its shape.
  await expect(page.getByRole('button', { name: 'Lines and shapes' })).toHaveClass(/is-picked/);
  await expect(page.locator('.letters-tile')).toHaveCount(8);
  await expect(page.getByRole('button', { name: 'Circle', exact: true }).locator('svg path')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Triangle', exact: true }).locator('svg path')).toHaveCount(3);
  await page.getByRole('button', { name: 'Circle', exact: true }).tap();
  await expect(traceScreen(page)).toHaveAttribute('data-letter', '○');
  await expect.poll(() => clipsSaid(page)).toEqual(['shape-circle']);
  await traceAndConfirm(page, '○');
  await page.getByRole('button', { name: 'Next letter' }).tap();
  await expect(traceScreen(page)).toHaveAttribute('data-letter', '+');
  await page.getByRole('button', { name: 'Back' }).tap();
  await expect(page.getByRole('button', { name: 'Circle, has a star' })).toBeVisible();

  // In the game, the shapes come before L.
  await page.getByRole('button', { name: 'Back' }).tap();
  await page.getByRole('button', { name: 'Game' }).tap();
  await expect(page.getByRole('button', { name: 'Line down, next to trace' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Triangle, locked' })).toBeVisible();
});

test('a scribble does not finish a letter; wipe and a real trace do', async ({ page }) => {
  await readyLetters(page);
  await openLetters(page);
  await page.getByRole('button', { name: 'Practice' }).tap();
  await page.getByRole('button', { name: 'Letter O', exact: true }).tap();
  const zigzag: Pt[] = [];
  for (let y = -6; y <= 146; y += 5) zigzag.push({ x: -14, y }, { x: 114, y: y + 2.5 });
  await drag(page, [zigzag, zigzag.map((p) => ({ x: p.x, y: 146 - p.y }))]);
  await expect(traceScreen(page)).toHaveAttribute('data-done', 'false');
  await page.getByRole('button', { name: 'Wipe' }).tap();
  await expect(page.locator('.letters-ink polyline')).toHaveCount(0);
  await traceAndConfirm(page, 'O');
});

test('a pen near the screen mutes touches (the resting hand)', async ({ page }) => {
  await readyLetters(page);
  await openLetters(page);
  await page.getByRole('button', { name: 'Practice' }).tap();
  await page.getByRole('button', { name: 'Letter I', exact: true }).tap();
  const [a, b] = await toScreen(page, [{ x: 50, y: 20 }, { x: 50, y: 60 }]);
  const lines = await page.evaluate(
    ({ a, b }) => {
      const svg = document.querySelector('.letters-svg')!;
      const fire = (type: string, pointerType: string, pointerId: number, p: { x: number; y: number }) =>
        svg.dispatchEvent(
          new PointerEvent(type, { bubbles: true, pointerType, pointerId, clientX: p.x, clientY: p.y, width: 10, height: 10 }),
        );
      fire('pointerdown', 'pen', 7, a);
      fire('pointermove', 'pen', 7, b);
      fire('pointerdown', 'touch', 8, { x: a.x + 120, y: a.y });
      fire('pointerup', 'pen', 7, b);
      // Just after the pen lifts, a touch is still taken for the resting hand.
      fire('pointerdown', 'touch', 9, { x: a.x + 140, y: a.y });
      return document.querySelectorAll('.letters-ink polyline').length;
    },
    { a, b },
  );
  expect(lines).toBe(1);
});

test('a parent turns on more sets and stroke order', async ({ page }) => {
  await readyLetters(page);
  await openParentArea(page);
  await page.getByRole('button', { name: 'Letters', exact: true }).click();
  const sets = page.getByRole('group', { name: 'Letter sets for Star' });
  await sets.getByRole('button', { name: 'a b c', exact: true }).click();
  await sets.getByRole('button', { name: '1 2 3', exact: true }).click();
  await page.getByRole('group', { name: 'How tracing counts for Star' }).getByRole('button', { name: 'Stroke order' }).click();
  await page.getByRole('button', { name: 'Back to the kids' }).click();

  await openLetters(page);
  await page.getByRole('button', { name: 'Practice' }).tap();
  await page.getByRole('button', { name: 'Small letters' }).tap();
  await expect(page.locator('.letters-tile')).toHaveCount(26);
  await expect(page.getByRole('button', { name: 'Small letter a', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Numbers' }).tap();
  await expect(page.locator('.letters-tile')).toHaveCount(10);

  await page.getByRole('button', { name: 'Capital letters' }).tap();
  await page.getByRole('button', { name: 'Letter T', exact: true }).tap();
  // Stroke order: only the first stroke's dot and arrow show.
  await expect(page.locator('.letters-starts [data-start]')).toHaveCount(1);
  await expect(page.locator('.letters-arrows [data-stroke="0"]')).toHaveCount(1);
  await traceAndConfirm(page, 'T');
});

test('most of a letter is not enough: dots show what is left, then the kid confirms (ADR 0028)', async ({ page }) => {
  await readyLetters(page);
  await openLetters(page);
  await page.getByRole('button', { name: 'Practice' }).tap();
  await page.getByRole('button', { name: 'Letter L', exact: true }).tap();
  const strokes = glyph('L').strokes;
  // Each stroke three quarters of the way.
  await drag(page, strokes.map((s) => s.slice(0, Math.floor(s.length * 0.75)).filter((_, i) => i % 4 === 0)));
  await expect(traceScreen(page)).toHaveAttribute('data-done', 'false');
  await expect(page.locator('.letters-left circle').first()).toBeVisible();
  await expect(page.getByRole('button', { name: 'Done', exact: true })).toHaveCount(0);
  // The rest: now it is ready, and the dots are gone.
  await drag(page, strokes.map((s) => s.slice(Math.floor(s.length * 0.7)).filter((_, i, a) => i % 4 === 0 || i === a.length - 1)));
  await expect(traceScreen(page)).toHaveAttribute('data-done', 'ready');
  await expect(page.locator('.letters-left circle')).toHaveCount(0);
  // Wipe takes it back to the start.
  await page.getByRole('button', { name: 'Wipe' }).tap();
  await expect(traceScreen(page)).toHaveAttribute('data-done', 'false');
  await expect(page.getByRole('button', { name: 'Done', exact: true })).toHaveCount(0);
  await traceAndConfirm(page, 'L');
  await expect(page.getByRole('button', { name: 'Next letter' })).toBeVisible();
});

// ---- Less help as a letter is learned (ADR 0049) ----

test('a learned letter shows a thinner road, then start dots only, then is drawn freehand (ADR 0049)', async ({ page }) => {
  await page.goto('/');
  await seedProgress(page, { demoSeen: true, stars: [], game: [], help: {}, fade: { 'cap-L': 3, 'cap-T': 5 } });
  await openLetters(page);
  await page.getByRole('button', { name: 'Practice' }).tap();

  // 3 good finishes: a thinner road, no dotted centre line, the arrows still there.
  await page.getByRole('button', { name: 'Letter L', exact: true }).tap();
  await expect(traceScreen(page)).toHaveAttribute('data-fade', '1');
  await expect(page.locator('.letters-dots')).toHaveCount(0);
  await expect(page.locator('.letters-arrows [data-stroke]')).toHaveCount(1);
  await page.getByRole('button', { name: 'Back' }).tap();

  // 5: start dots only, then a draw-it turn.
  await page.getByRole('button', { name: 'Letter T', exact: true }).tap();
  await expect(traceScreen(page)).toHaveAttribute('data-fade', '2');
  await expect(page.locator('.letters-arrows [data-stroke]')).toHaveCount(0);
  await expect(page.locator('.letters-starts [data-start]')).toHaveCount(2);
  await expect(page.locator('.letters-outline')).toHaveAttribute('display', 'none');
  await traceAndConfirm(page, 'T');
  await page.getByRole('button', { name: 'Next letter' }).tap();

  const draw = page.locator('[data-screen="letters-draw"]');
  await expect(draw).toHaveAttribute('data-letter', 'T');
  await expect(page.getByRole('img', { name: 'Letter T to copy' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Done', exact: true })).toHaveCount(0);
  // Any try counts: a wobbly T, nowhere near the guide's own lines.
  await drag(page, [
    [{ x: 10, y: 20 }, { x: 40, y: 24 }, { x: 80, y: 18 }],
    [{ x: 45, y: 22 }, { x: 50, y: 80 }, { x: 42, y: 130 }],
  ]);
  await expect(draw).toHaveAttribute('data-done', 'ready');
  // Drawing goes on once the tick shows.
  await drag(page, [[{ x: 20, y: 60 }, { x: 70, y: 64 }]]);
  await expect(page.locator('.letters-draw-card polyline')).toHaveCount(3);
  await page.getByRole('button', { name: 'Done', exact: true }).tap();
  await expect(draw).toHaveAttribute('data-done', 'true');
  await expect(page.locator('.letters-done-star')).toBeVisible();
  await page.getByRole('button', { name: 'Next letter' }).tap();
  await expect(traceScreen(page)).toHaveAttribute('data-letter', 'U');
});

test('a parent turns fading off for a kid: the full road again, and no draw-it turn (ADR 0049, F9)', async ({ page }) => {
  await page.goto('/');
  await seedProgress(page, { demoSeen: true, stars: [], game: [], help: {}, fade: { 'cap-T': 6 } });
  await openParentArea(page);
  await page.getByRole('button', { name: 'Letters', exact: true }).click();
  const row = page.locator('[data-fade="star"]');
  await expect(row).toContainText('1 start dots only');
  await row.getByRole('switch').click();
  await expect(row).toContainText('Always the full road');
  await page.getByRole('button', { name: 'Back to the kids' }).click();

  await openLetters(page);
  await page.getByRole('button', { name: 'Practice' }).tap();
  await page.getByRole('button', { name: 'Letter T', exact: true }).tap();
  await expect(traceScreen(page)).toHaveAttribute('data-fade', '0');
  await traceAndConfirm(page, 'T');
  await page.getByRole('button', { name: 'Next letter' }).tap();
  await expect(traceScreen(page)).toHaveAttribute('data-letter', 'U');
});
