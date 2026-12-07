import { expect, test, type Page } from '@playwright/test';
import { clips, openParentArea, recordSounds } from './helpers';

// Typing (ADR 0050): a word with its picture and a row of boxes, keys on the screen (and the laptop's own keyboard),
// the next key glowing, a wrong key saying its letter, and the parent's settings.

async function openTyping(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Star kid' }).tap();
  await page.getByRole('button', { name: 'Typing', exact: true }).tap();
  await expect(page.locator('[data-screen="typing-word"]')).toBeVisible();
}

const screen = (page: Page) => page.locator('[data-screen="typing-word"]');
const key = (page: Page, k: string) => page.getByRole('button', { name: `Key ${k}`, exact: true });

test('a word: the next key glows, a wrong key only says its letter, screen keys and the keyboard type it', async ({ page }) => {
  await recordSounds(page);
  // The Next arrow pulses; with motion reduced it holds still, so it can be tapped (as in the Letters tests).
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await openTyping(page);

  // A kid with no name starts on the first of the 24 words, SUN, with the keys in the laptop's order.
  await expect(screen(page)).toHaveAttribute('data-word', 'sun');
  await expect(screen(page)).toHaveAttribute('data-keys', 'qwerty');
  await expect(page.locator('.typing-box')).toHaveCount(3);
  await expect(page.locator('.typing-keys .typing-key')).toHaveCount(26);
  const rows = await page.locator('.typing-keys > *').evaluateAll((rs) => rs.map((r) => r.querySelectorAll('.typing-key').length));
  expect(rows).toEqual([10, 9, 7]);
  // The word is said, then "Type it!".
  await expect.poll(() => clips(page, 'word-sun')).toBe(1);
  await expect.poll(() => clips(page, 'type-it')).toBe(1);

  // The next key glows, and the first box waits for it.
  await expect(key(page, 'S')).toHaveClass(/is-next/);
  await expect(page.locator('.typing-box').first()).toHaveClass(/is-next/);

  // A wrong key says its letter, and nothing goes in.
  await key(page, 'A').tap();
  await expect.poll(() => clips(page, 'letter-A')).toBe(1);
  await expect(screen(page)).toHaveAttribute('data-at', '0');
  await expect(page.locator('.typing-box.is-in')).toHaveCount(0);
  // A second other key: after its letter, the narrator names the key to find, once.
  await key(page, 'D').tap();
  await expect.poll(() => clips(page, 'type-find-S')).toBe(1);
  await key(page, 'F').tap();
  await expect.poll(() => clips(page, 'letter-F')).toBe(1);
  expect(await clips(page, 'type-find-S')).toBe(1);

  // The right key goes in, and the glow moves on.
  await key(page, 'S').tap();
  await expect(screen(page)).toHaveAttribute('data-at', '1');
  await expect(key(page, 'U')).toHaveClass(/is-next/);
  await expect(key(page, 'S')).not.toHaveClass(/is-next/);

  // The laptop's keyboard types too, in either case.
  await page.keyboard.press('u');
  await expect(screen(page)).toHaveAttribute('data-at', '2');
  await page.keyboard.press('Shift+N');
  await expect(page.locator('.typing-box.is-in')).toHaveCount(3);

  // Typed: the word said slowly, a star on the picture, and Next brings the next word.
  await expect(screen(page)).toHaveAttribute('data-done', 'true', { timeout: 10_000 });
  await expect.poll(() => clips(page, 'slow-sun')).toBe(1);
  await expect.poll(() => clips(page, 'praise-typed-word')).toBe(1);
  await expect(page.locator('.typing-done-star')).toBeVisible();
  await page.getByRole('button', { name: 'Next word' }).tap();
  await expect(screen(page)).not.toHaveAttribute('data-word', 'sun');
  const next = await screen(page).getAttribute('data-word');

  // The star is kept: coming back starts on the word after SUN.
  await page.getByRole('button', { name: 'Back', exact: true }).tap();
  await page.getByRole('button', { name: 'Typing', exact: true }).tap();
  await expect(screen(page)).toHaveAttribute('data-word', next!);
});

test('a parent sets ABC keys, small letters and no glow per kid, and "Any key types" for free play', async ({ page }) => {
  // The parent gate and two visits: more than the usual 30 s when the machine is busy.
  test.setTimeout(60_000);
  await page.goto('/');
  await openParentArea(page);
  await page.getByRole('button', { name: 'Typing', exact: true }).click();
  const kid = page.locator('[data-kid="star"]');
  await kid.getByRole('button', { name: 'ABC', exact: true }).click();
  await kid.getByRole('button', { name: 'a b c', exact: true }).click();
  await kid.getByText('Next key glows for Star').click();
  await page.getByText('Any key types').click();
  await page.getByRole('button', { name: 'Back to the kids' }).click();

  await openTyping(page);
  await expect(screen(page)).toHaveAttribute('data-keys', 'abc');
  const rows = await page.locator('.typing-keys > *').evaluateAll((rs) => rs.map((r) => r.querySelectorAll('.typing-key').length));
  expect(rows).toEqual([7, 7, 7, 5]);
  await expect(page.locator('.typing-key.is-next')).toHaveCount(0);
  await expect(page.locator('.typing-box').first()).toHaveAttribute('data-letter', 's');

  // Free play: a wrong key goes in too.
  await key(page, 'A').tap();
  await expect(screen(page)).toHaveAttribute('data-at', '1');
  await expect(page.locator('.typing-box.is-in')).toHaveCount(1);
});
