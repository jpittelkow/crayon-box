// What the Typing game keeps (ADR 0050), and its rules with no DOM:
//   kids/<id>/prefs.json     set by a parent: the keys' order, capitals or small letters, whether the next key glows
//   kids/<id>/progress.json  the kid's word stars (Typing's own, T9)
//   settings.json            the game's Sounds switch, and "Any key types" for free play
// The words themselves, a kid's name recording and the family words live in Letters (ADR 0039) and are read from there.
import type { GameStorage } from '../../storage/types';

/** The keys on the screen: in the laptop keyboard's order (the default, T2) or A to Z. */
export type KeyOrder = 'qwerty' | 'abc';

export interface TypingPrefs {
  keys: KeyOrder;
  /** Small letters instead of capitals (T7: capitals first). */
  small: boolean;
  /** The next key glows (T5: on by default). */
  glow: boolean;
}

export interface TypingSettings {
  sounds: boolean;
  /** Free play: whatever key is pressed goes into the box (T4: off by default). */
  anyKey: boolean;
}

export interface TypingProgress {
  /** Keys of words typed to the end (`word-sun`, `name`, `word-fam-…`), as Letters' `wordKey` makes them. */
  stars: string[];
}

export const DEFAULT_PREFS: TypingPrefs = { keys: 'qwerty', small: false, glow: true };
export const DEFAULT_SETTINGS: TypingSettings = { sounds: true, anyKey: false };

/** The rows of keys on the screen, in capitals. */
export const KEY_ROWS: Record<KeyOrder, readonly string[]> = {
  qwerty: ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'],
  abc: ['ABCDEFG', 'HIJKLMN', 'OPQRSTU', 'VWXYZ'],
};

const kidDir = (kidId: string) => `kids/${kidId}/`;
const prefsPath = (kidId: string) => `${kidDir(kidId)}prefs.json`;
const progressPath = (kidId: string) => `${kidDir(kidId)}progress.json`;
const SETTINGS = 'settings.json';

export async function loadPrefs(storage: GameStorage, kidId: string): Promise<TypingPrefs> {
  const raw = await storage.getJson<Partial<TypingPrefs>>(prefsPath(kidId));
  return {
    keys: raw?.keys === 'abc' ? 'abc' : 'qwerty',
    small: raw?.small === true,
    glow: raw?.glow !== false,
  };
}

export async function savePrefs(storage: GameStorage, kidId: string, prefs: TypingPrefs): Promise<void> {
  await storage.putJson(prefsPath(kidId), { keys: prefs.keys, small: prefs.small, glow: prefs.glow });
}

export async function loadSettings(storage: GameStorage): Promise<TypingSettings> {
  const raw = await storage.getJson<Partial<TypingSettings>>(SETTINGS);
  return { sounds: raw?.sounds !== false, anyKey: raw?.anyKey === true };
}

export async function saveSettings(storage: GameStorage, settings: TypingSettings): Promise<void> {
  await storage.putJson(SETTINGS, { sounds: settings.sounds, anyKey: settings.anyKey });
}

export async function loadProgress(storage: GameStorage, kidId: string): Promise<TypingProgress> {
  const raw = await storage.getJson<Partial<TypingProgress>>(progressPath(kidId));
  const stars = Array.isArray(raw?.stars) ? raw.stars.filter((s): s is string => typeof s === 'string') : [];
  return { stars };
}

/** A word typed to the end: it gets its star. */
export async function finishWord(storage: GameStorage, kidId: string, key: string): Promise<TypingProgress> {
  const progress = await loadProgress(storage, kidId);
  if (!progress.stars.includes(key)) progress.stars.push(key);
  await storage.putJson(progressPath(kidId), progress);
  return progress;
}

/** A parent's reset of a kid's typing stars. */
export async function resetProgress(storage: GameStorage, kidId: string): Promise<void> {
  await storage.delete(progressPath(kidId));
}

/** Deletes what the game keeps for a kid, when a parent deletes the kid (ADR 0012). */
export async function forgetKid(storage: GameStorage, kidId: string): Promise<void> {
  for (const path of await storage.list(kidDir(kidId))) await storage.delete(path);
}

/** The letter a key press stands for, in capitals (`KeyboardEvent.key`), or null for anything but A to Z. */
export function keyLetter(key: string): string | null {
  return /^[a-z]$/i.test(key) ? key.toUpperCase() : null;
}

/**
 * What a key does (T4): the right letter goes into the box; another letter only says itself, unless "Any key types"
 * is on, when it goes in too. Letters compare without case: the keys show the word's case.
 */
export function pressResult(expected: string, pressed: string, anyKey: boolean): 'in' | 'say' {
  return anyKey || expected.toUpperCase() === pressed.toUpperCase() ? 'in' : 'say';
}

/** The word to start on: the first in the order without a star, or the first of all when every one has a star. */
export function firstWord(order: readonly string[], stars: readonly string[], keyOf: (id: string) => string): string {
  const starred = new Set(stars);
  return order.find((id) => !starred.has(keyOf(id))) ?? order[0];
}
