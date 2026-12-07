import { describe, expect, it } from 'vitest';
import { memoryBackend } from '../../storage/idb';
import { appStorage } from '../../storage/namespaced';
import { fresh } from './make/made';
import { CUPCAKE } from './recipes/cupcake';
import { PIZZA } from './recipes/pizza';
import { SHELF_MOST, clearShelf, keep, pictureOf, shelfCount, shelfOf } from './shelf';
import { forgetKid, loadSettings, saveSettings } from './store';

// The shelf (ADR 0044, plan phase D, K6): what a kid made is kept, newest first, the newest 24.

const storage = () => appStorage(memoryBackend()).game('kitchen');
const at = (minute: number) => new Date(Date.UTC(2026, 11, 6, 12, minute));

describe('the shelf', () => {
  it('keeps each thing with its picture, newest first, and only for that kid', async () => {
    const s = storage();
    const pizza = fresh(PIZZA);
    pizza.picked.sauce = 'green-sauce';
    await keep(s, 'star', pizza, new Blob(['png'], { type: 'image/png' }), at(1));
    await keep(s, 'star', fresh(CUPCAKE), null, at(2));
    const shelf = await shelfOf(s, 'star', [PIZZA, CUPCAKE]);
    expect(shelf.map((k) => k.recipe)).toEqual(['cupcake', 'pizza']);
    expect(shelf[1].made.picked.sauce).toBe('green-sauce');
    expect(await pictureOf(s, 'star', shelf[1].id)).toBeDefined();
    expect(await pictureOf(s, 'star', shelf[0].id)).toBeUndefined();
    expect(await shelfOf(s, 'heart')).toEqual([]);
  });

  it(`keeps the newest ${SHELF_MOST}, pictures and all`, async () => {
    const s = storage();
    for (let i = 0; i < SHELF_MOST + 3; i++) await keep(s, 'star', fresh(PIZZA), new Blob(['png']), at(i));
    const shelf = await shelfOf(s, 'star', [PIZZA]);
    expect(shelf).toHaveLength(SHELF_MOST);
    expect(shelf.at(-1)!.at).toBe(at(3).toISOString());
    expect((await s.list('kids/star/shelf/')).filter((p) => p.endsWith('.png'))).toHaveLength(SHELF_MOST);
    expect(await shelfCount(s, 'star')).toBe(SHELF_MOST);
  });

  it('leaves out a thing of a recipe it does not know, and a file that does not read', async () => {
    const s = storage();
    await keep(s, 'star', fresh(PIZZA), null, at(1));
    await s.putJson('kids/star/shelf/odd.json', { hello: 1 });
    await s.putJson('kids/star/shelf/later.json', { id: 'later', recipe: 'soup', at: at(5).toISOString(), made: {} });
    expect((await shelfOf(s, 'star', [PIZZA, CUPCAKE])).map((k) => k.recipe)).toEqual(['pizza']);
  });

  it("a parent's clear empties one kid's shelf; deleting a kid deletes theirs", async () => {
    const s = storage();
    await keep(s, 'star', fresh(PIZZA), new Blob(['png']), at(1));
    await keep(s, 'heart', fresh(PIZZA), new Blob(['png']), at(2));
    await clearShelf(s, 'star');
    expect(await s.list('kids/star/shelf/')).toEqual([]);
    expect(await shelfCount(s, 'heart')).toBe(1);
    await forgetKid(s, 'heart');
    expect(await s.list('kids/heart/')).toEqual([]);
  });
});

describe("Kitchen's settings", () => {
  it('has sounds and step tips on by default, and keeps what a parent sets', async () => {
    const s = storage();
    expect(await loadSettings(s)).toEqual({ sounds: true, tips: true });
    await saveSettings(s, { sounds: false, tips: true });
    expect(await loadSettings(s)).toEqual({ sounds: false, tips: true });
  });
});
