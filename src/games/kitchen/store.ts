// What Kitchen keeps (ADR 0044), in the game's own storage, one file per thing that changes on its own (ADR 0024):
//   kids/<id>/making/<recipe>.json   the thing a kid is in the middle of making
//   kids/<id>/shelf/…                what the kid made (shelf.ts)
//   settings.json                    the parent's Sounds and Step tips switches (board 34)
//   button-names.json                how often names are said (the coloring game's setting and file, ADR 0038)
// It is saved a moment after every action, and again on the way out, so nothing is lost (ADR 0003 rule 6).
import type { GameStorage } from '../../storage/types';
import { readMade, type Made } from './make/made';
import type { Recipe } from './recipe';

const kidDir = (kidId: string) => `kids/${kidId}/`;
const makingPath = (kidId: string, recipeId: string) => `${kidDir(kidId)}making/${recipeId}.json`;

/** How long after an action the save runs: a finger rubbing sauce on makes dozens of changes a second. */
const SAVE_AFTER_MS = 400;

export class Making {
  private timer: ReturnType<typeof setTimeout> | undefined;
  private pending: Made | undefined;
  private writing: Promise<void> = Promise.resolve();

  constructor(
    private readonly storage: GameStorage,
    private readonly kidId: string,
    private readonly recipe: Recipe,
  ) {}

  async load(): Promise<Made> {
    const raw = await this.storage.getJson<unknown>(makingPath(this.kidId, this.recipe.id)).catch(() => undefined);
    return readMade(raw, this.recipe);
  }

  /** The thing changed: save it soon. */
  changed(made: Made): void {
    this.pending = made;
    this.timer ??= setTimeout(() => void this.flush(), SAVE_AFTER_MS);
  }

  /** Saves now what is waiting. Resolves once it is written; saves run one after another. */
  flush(): Promise<void> {
    clearTimeout(this.timer);
    this.timer = undefined;
    const made = this.pending;
    this.pending = undefined;
    if (made) {
      const snapshot = structuredClone(made);
      this.writing = this.writing
        .then(() => this.storage.putJson(makingPath(this.kidId, this.recipe.id), snapshot))
        .catch((err) => console.error('Could not save what is being made', err));
    }
    return this.writing;
  }
}

/** The parent's switches for Kitchen (board 34). */
export interface KitchenSettings {
  /** Kitchen's sounds and narrator. */
  sounds: boolean;
  /** One short line a step, the first few times ("Pat the dough."). */
  tips: boolean;
}

const SETTINGS = 'settings.json';

export async function loadSettings(storage: GameStorage): Promise<KitchenSettings> {
  const raw = await storage.getJson<Partial<KitchenSettings>>(SETTINGS).catch(() => undefined);
  return { sounds: raw?.sounds !== false, tips: raw?.tips !== false };
}

export async function saveSettings(storage: GameStorage, settings: KitchenSettings): Promise<void> {
  await storage.putJson(SETTINGS, { sounds: settings.sounds, tips: settings.tips });
}

/** Deletes everything Kitchen kept for a kid, when a parent deletes the kid. */
export async function forgetKid(storage: GameStorage, kidId: string): Promise<void> {
  for (const path of await storage.list(kidDir(kidId))) await storage.delete(path);
}
