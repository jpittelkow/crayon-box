import { describe, expect, it } from 'vitest';
import { memoryBackend } from '../../storage/idb';
import { appStorage } from '../../storage/namespaced';
import { NAME, wordKey, wordOrder } from '../letters/words';
import {
  finishWord,
  firstWord,
  forgetKid,
  KEY_ROWS,
  keyLetter,
  loadPrefs,
  loadProgress,
  loadSettings,
  pressResult,
  resetProgress,
  savePrefs,
  saveSettings,
} from './store';

const storage = () => appStorage(memoryBackend()).game('typing');

describe('Typing (ADR 0050)', () => {
  it('both key layouts have every letter A to Z once', () => {
    for (const rows of Object.values(KEY_ROWS)) expect([...rows.join('')].sort().join('')).toBe('ABCDEFGHIJKLMNOPQRSTUVWXYZ');
  });

  it('a new kid gets keyboard-order keys, capitals and the glow (T2, T5, T7); a parent can change them', async () => {
    const s = storage();
    expect(await loadPrefs(s, 'k1')).toEqual({ keys: 'qwerty', small: false, glow: true });
    await savePrefs(s, 'k1', { keys: 'abc', small: true, glow: false });
    expect(await loadPrefs(s, 'k1')).toEqual({ keys: 'abc', small: true, glow: false });
    expect(await loadPrefs(s, 'k2')).toEqual({ keys: 'qwerty', small: false, glow: true });
  });

  it('sounds on and "Any key types" off by default (T4)', async () => {
    const s = storage();
    expect(await loadSettings(s)).toEqual({ sounds: true, anyKey: false });
    await saveSettings(s, { sounds: false, anyKey: true });
    expect(await loadSettings(s)).toEqual({ sounds: false, anyKey: true });
  });

  it('only the right letter goes in, whatever its case; another one is just said, unless any key types (T4)', () => {
    expect(pressResult('S', 'S', false)).toBe('in');
    expect(pressResult('s', 'S', false)).toBe('in');
    expect(pressResult('S', 'Q', false)).toBe('say');
    expect(pressResult('S', 'Q', true)).toBe('in');
  });

  it('reads letter keys only from the laptop keyboard', () => {
    expect(keyLetter('a')).toBe('A');
    expect(keyLetter('Z')).toBe('Z');
    expect(keyLetter('Enter')).toBeNull();
    expect(keyLetter('1')).toBeNull();
    expect(keyLetter('é')).toBeNull();
  });

  it("starts on the first word without a star, in Letters' order (T6), and keeps its own stars (T9)", async () => {
    const s = storage();
    const order = wordOrder(['fam-1'], true);
    expect(firstWord(order, [], wordKey)).toBe(NAME);
    await finishWord(s, 'k1', wordKey(NAME));
    await finishWord(s, 'k1', wordKey('fam-1'));
    const p = await loadProgress(s, 'k1');
    expect(p.stars).toEqual(['name', 'word-fam-1']);
    expect(firstWord(order, p.stars, wordKey)).toBe('sun');
    expect(firstWord(['sun'], ['word-sun'], wordKey)).toBe('sun');
    await resetProgress(s, 'k1');
    expect((await loadProgress(s, 'k1')).stars).toEqual([]);
  });

  it('forgetting a kid removes only their typing', async () => {
    const s = storage();
    await finishWord(s, 'k1', 'word-sun');
    await finishWord(s, 'k2', 'word-sun');
    await forgetKid(s, 'k1');
    expect((await loadProgress(s, 'k1')).stars).toEqual([]);
    expect((await loadProgress(s, 'k2')).stars).toEqual(['word-sun']);
  });
});
