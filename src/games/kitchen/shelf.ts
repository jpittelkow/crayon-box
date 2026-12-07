// The shelf (ADR 0044, plan phase D, K6 and K18): every thing a kid makes is kept when it is finished (it reaches the
// eating, on its plate), the newest 24 per kid. Each one is two files in Kitchen's own storage, so each syncs on its
// own (ADR 0024):
//   kids/<id>/shelf/<thing>.json   what it was (the recipe, what was made, when)
//   kids/<id>/shelf/<thing>.png    a small picture of it, for the shelf's tiles
// The big view draws it again from its data, so it is sharp at any size.
import { randomId } from '../../storage/ids';
import type { GameStorage } from '../../storage/types';
import { readMade, type Made } from './make/made';
import type { Recipe } from './recipe';

/** How many things a kid's shelf keeps; the oldest goes when a new one comes (K6). */
export const SHELF_MOST = 24;

const shelfDir = (kidId: string) => `kids/${kidId}/shelf/`;

/** One thing on the shelf. */
export interface Kept {
  id: string;
  recipe: string;
  made: Made;
  /** When it came out of the oven (ISO). */
  at: string;
}

/** Puts a thing on a kid's shelf, with its picture, and lets the oldest go past SHELF_MOST. */
export async function keep(storage: GameStorage, kidId: string, made: Made, picture: Blob | null, now = new Date()): Promise<Kept> {
  const kept: Kept = { id: `${now.getTime().toString(36)}-${randomId(6)}`, recipe: made.recipe, made: structuredClone(made), at: now.toISOString() };
  await storage.putJson(`${shelfDir(kidId)}${kept.id}.json`, kept);
  if (picture) await storage.putBlob(`${shelfDir(kidId)}${kept.id}.png`, picture);
  const all = await shelfOf(storage, kidId);
  for (const old of all.slice(SHELF_MOST)) await forget(storage, kidId, old.id);
  return kept;
}

/**
 * A kid's shelf, newest first. Things of a recipe this version doesn't know, and files that don't read, are left out
 * (`recipes` says which recipes there are).
 */
export async function shelfOf(storage: GameStorage, kidId: string, recipes?: readonly Recipe[]): Promise<Kept[]> {
  const paths = (await storage.list(shelfDir(kidId))).filter((p) => p.endsWith('.json'));
  const out: Kept[] = [];
  for (const path of paths) {
    const raw = await storage.getJson<Partial<Kept>>(path).catch(() => undefined);
    if (!raw || typeof raw.id !== 'string' || typeof raw.recipe !== 'string' || typeof raw.at !== 'string') continue;
    const recipe = recipes?.find((r) => r.id === raw.recipe);
    if (recipes && !recipe) continue;
    out.push({ id: raw.id, recipe: raw.recipe, at: raw.at, made: recipe ? readMade(raw.made, recipe) : (raw.made as Made) });
  }
  return out.sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : a.id < b.id ? 1 : -1));
}

/** A thing's small picture, when it has one. */
export function pictureOf(storage: GameStorage, kidId: string, id: string): Promise<Blob | undefined> {
  return storage.getBlob(`${shelfDir(kidId)}${id}.png`).catch(() => undefined);
}

async function forget(storage: GameStorage, kidId: string, id: string): Promise<void> {
  await storage.delete(`${shelfDir(kidId)}${id}.json`);
  await storage.delete(`${shelfDir(kidId)}${id}.png`);
}

/** A parent's "Clear the shelf": everything on one kid's shelf goes. */
export async function clearShelf(storage: GameStorage, kidId: string): Promise<void> {
  for (const path of await storage.list(shelfDir(kidId))) await storage.delete(path);
}

/** How many things are on a kid's shelf (for the parent screen). */
export async function shelfCount(storage: GameStorage, kidId: string): Promise<number> {
  return (await storage.list(shelfDir(kidId))).filter((p) => p.endsWith('.json')).length;
}
