// Typing (ADR 0050): a word shows as a picture and a row of boxes, and the kid types it one letter at a time on big
// keys on the screen or on the laptop's own keyboard. The right key says its letter and drops it into the box;
// another key only says its letter (unless a parent turned on "Any key types"). The typed word is said slowly as
// each box lights, the picture gets a star, and the next word follows. The words, the kid's name, family words and
// their recordings come from Letters' writing words (ADR 0039), read from Letters' storage. The narrator's own Typing
// lines (T8, changed 2026-12-06) are "Type it!", "Type your name.", "Find the S." as a hint, and the praise.
import { narratorClip, praiseClip, soundClip, type Praise } from '../../shell/soundFiles';
import type { GameContext, GameModule } from '../../shell/types';
import type { GameStorage } from '../../storage/types';
import { icons } from '../../ui/icons';
import { el, kidButton, onPress } from '../../ui/kid';
import { loadFamilyWords, type FamilyWordFiles } from '../letters/familyWords';
import { findNameRecording, loadLettersSettings } from '../letters/progress';
import { LetterVoice, pickPraise, type Part } from '../letters/voice';
import { wordPicture } from '../letters/wordPictures';
import { avatarEl, cellLetters, glyphMarkup, light, wordLettersMarkup } from '../letters/wordView';
import { familyCells, lettersIn, NAME, nameCells, nextWord, slowClipId, wordCells, wordKey, wordOrder, type Cell } from '../letters/words';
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
  type TypingPrefs,
  type TypingProgress,
  type TypingSettings,
} from './store';
import '../letters/letters.css';
import './typing.css';

export const typingGame: GameModule = {
  mount(root, ctx) {
    const game = new TypingGame(root, ctx);
    void game.start();
    return () => game.unmount();
  },
  parentSettings: [
    {
      id: 'typing',
      title: 'Typing',
      render: async (el, ctx) => (await import('./parentSection')).renderTyping(el, ctx),
    },
  ],
  forgetKid,
};

const STAR =
  '<svg viewBox="0 0 48 48" width="60%" height="60%" fill="#ffffff" stroke="#23201c" stroke-width="4" ' +
  'stroke-linejoin="round" aria-hidden="true"><path d="M24 4l6 13 14 1.5-10.5 9.5L36.5 42 24 34.5 11.5 42l3-14L4 18.5 18 17z"/></svg>';
/** A key looks pressed this long after a press from the laptop's keyboard. */
const KEY_DOWN_MS = 160;
/** With sounds off (or nothing to say), each box lights for this long in turn. */
const SILENT_LIGHT_MS = 450;
/** The slow word is never waited on longer than this. */
const SLOW_MAX_MS = 9000;
/** With no right key this long, the narrator names the key to find ("Find the S."), once a box. */
const HINT_MS = 8000;
/** ...or sooner, after this many other keys in a row. */
const HINT_AFTER_OTHERS = 2;

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));
const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
const narrator = (name: string): Part[] => {
  const clip = narratorClip(name);
  return clip ? [{ clip }] : [];
};

/** A word being typed: its boxes, its letters, and how many are in. */
interface Turn {
  id: string;
  cells: Cell[];
  letters: string[];
  at: number;
  recording?: string;
}

class TypingGame {
  private prefs!: TypingPrefs;
  private settings!: TypingSettings;
  private progress!: TypingProgress;
  private voice!: LetterVoice;
  /** Letters' storage: the family words and the kid's name recording live there (ADR 0039). */
  private letters!: GameStorage;
  private family: FamilyWordFiles[] = [];
  private readonly familyPhotos = new Map<string, string>();
  private photoUrl: string | undefined;
  private readonly cleanups: (() => void)[] = [];
  private lastPraise: Praise | null = null;
  /** The last cheer was "You typed a word!": the next is one of the usual words of praise. */
  private saidTyped = false;

  constructor(
    private readonly root: HTMLElement,
    private readonly ctx: GameContext,
  ) {}

  async start(): Promise<void> {
    const { storage, kid } = this.ctx;
    this.letters = this.ctx.gameStorage?.('letters') ?? storage;
    const [prefs, settings, progress, lettersSettings] = await Promise.all([
      loadPrefs(storage, kid.id),
      loadSettings(storage),
      loadProgress(storage, kid.id),
      loadLettersSettings(this.letters),
    ]);
    this.prefs = prefs;
    this.settings = settings;
    this.progress = progress;
    // Letters' voice: which voice says a letter and what it says follow Letters; Typing's own switch turns it off.
    this.voice = new LetterVoice(this.letters, { ...lettersSettings, sounds: settings.sounds, tips: true }, this.ctx.sound);
    this.family = await loadFamilyWords(this.letters).catch(() => []);
    for (const word of this.family) {
      const photo = word.photo ? await this.letters.getBlob(word.photo).catch(() => undefined) : undefined;
      if (photo) this.familyPhotos.set(word.id, URL.createObjectURL(photo));
    }
    if (kid.name) {
      const photo = await this.ctx.photo?.().catch(() => undefined);
      if (photo) this.photoUrl = URL.createObjectURL(photo);
    }
    await this.open(firstWord(this.order, this.progress.stars, wordKey));
  }

  async unmount(): Promise<void> {
    this.clear();
    this.voice?.stop();
    if (this.photoUrl) URL.revokeObjectURL(this.photoUrl);
    for (const url of this.familyPhotos.values()) URL.revokeObjectURL(url);
  }

  private clear(): void {
    for (const c of this.cleanups.splice(0).reverse()) c();
  }

  private get nameCells(): Cell[] {
    return nameCells(this.ctx.kid.name ?? '', this.prefs.small);
  }

  /** Letters' word order (T6): the kid's name, the family words, then the 24 words. */
  private get order(): string[] {
    return wordOrder(
      this.family.map((w) => w.id),
      this.nameCells.length > 0,
    );
  }

  private cellsOf(id: string): Cell[] {
    if (id === NAME) return this.nameCells;
    const family = this.family.find((w) => w.id === id);
    if (family) return familyCells(family.text, this.prefs.small);
    return wordCells(id, this.prefs.small ? ['small'] : ['capitals']);
  }

  private async open(id: string): Promise<void> {
    const cells = this.cellsOf(id);
    const letters = lettersIn(cells);
    if (letters.length === 0) {
      const after = nextWord(id, this.order);
      if (after) await this.open(after);
      return;
    }
    const family = this.family.find((w) => w.id === id);
    const recording =
      id === NAME ? await findNameRecording(this.letters, this.ctx.kid.id).catch(() => undefined) : family?.recording;
    this.showWord({ id, cells, letters, at: 0, recording });
  }

  // ---- A word ----

  private showWord(turn: Turn): void {
    this.clear();
    const screen = el('div', 'typing-screen', { 'data-screen': 'typing-word' });
    screen.style.setProperty('--kid-paint', `var(--kid-${this.ctx.kid.color})`);
    screen.dataset.word = turn.id === NAME ? 'name' : turn.id;
    screen.dataset.keys = this.prefs.keys;
    screen.dataset.done = 'false';
    screen.append(
      kidButton({ kind: 'action-lg', label: 'Back', html: icons.back(), className: 'typing-corner', onTap: () => this.ctx.exitToHome() }),
    );

    // The word: its picture beside a row of boxes, one per letter; a gap in a name is a narrow space.
    const top = el('div', 'typing-word');
    const picture = this.picture(turn);
    const row = el('div', 'typing-boxes', { role: 'group', 'aria-label': 'The word' });
    const boxes: HTMLElement[] = [];
    for (const cell of turn.cells) {
      if ('gap' in cell) {
        row.append(el('span', 'typing-gap', { 'aria-hidden': 'true' }));
        continue;
      }
      const box = el('span', 'typing-box');
      box.dataset.letter = cell.ch;
      boxes.push(box);
      row.append(box);
    }
    row.style.setProperty('--n', String(turn.cells.length));
    top.append(picture, row);

    // The keys, in the kid's order, in the word's case.
    const pad = el('div', 'typing-keys', { role: 'group', 'aria-label': 'Keys' });
    const keys = new Map<string, HTMLButtonElement>();
    for (const line of KEY_ROWS[this.prefs.keys]) {
      const r = el('div', 'typing-key-row');
      for (const k of line) {
        const shown = this.prefs.small ? k.toLowerCase() : k;
        const b = kidButton({ kind: 'paper', label: `Key ${k}`, className: 'typing-key', html: glyphMarkup(shown, 15) });
        b.dataset.key = k;
        onPress(b, () => press(k));
        keys.set(k, b);
        r.append(b);
      }
      pad.append(r);
    }
    screen.append(top, pad);
    this.root.replaceChildren(screen);

    /** The next box pulses and shows its letter faintly; the next key glows when the parent left that on (T5). */
    const showNext = () => {
      boxes.forEach((b, i) => {
        b.classList.toggle('is-next', i === turn.at);
        if (i === turn.at) b.innerHTML = glyphMarkup(turn.letters[i], 13);
      });
      for (const [k, b] of keys) b.classList.toggle('is-next', this.prefs.glow && k === turn.letters[turn.at]?.toUpperCase());
      screen.dataset.at = String(turn.at);
    };
    // A hint once a box: the key to find, named after a while with no right key, or after a few other keys.
    let others = 0;
    let hinted = -1;
    let hintTimer: ReturnType<typeof setTimeout> | undefined;
    const hint = () => {
      if (hinted === turn.at || turn.at >= turn.letters.length) return;
      hinted = turn.at;
      this.voice.tip([narratorClip(`type-find-${turn.letters[turn.at].toUpperCase()}`)]);
    };
    const restartHint = () => {
      clearTimeout(hintTimer);
      hintTimer = setTimeout(hint, HINT_MS);
    };
    this.cleanups.push(() => clearTimeout(hintTimer));

    showNext();
    restartHint();

    // The word is said as it opens, then "Type it!".
    void this.voice.sayNow(this.opening(turn));

    const press = (k: string) => {
      if (screen.dataset.done !== 'false') return;
      const expected = turn.letters[turn.at];
      const shown = this.prefs.small ? k.toLowerCase() : k;
      if (pressResult(expected, k, this.settings.anyKey) === 'say') {
        // Another key only says its letter: no buzzer, nothing goes in (T4).
        screen.dataset.other = k;
        void this.voice.say(shown);
        if (++others >= HINT_AFTER_OTHERS) hint();
        return;
      }
      // The right key (or any key in free play): its letter, in the word's case, into the box.
      const letter = expected.toUpperCase() === k ? expected : shown;
      const box = boxes[turn.at];
      box.innerHTML = glyphMarkup(letter, 15);
      box.classList.remove('is-next');
      box.classList.add('is-in');
      void this.voice.say(letter);
      turn.at++;
      others = 0;
      if (turn.at < turn.letters.length) {
        showNext();
        restartHint();
      } else {
        clearTimeout(hintTimer);
        void done();
      }
    };

    // The laptop's own keyboard (T3): a letter key presses the same key on the screen.
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.altKey || e.metaKey) return;
      const k = keyLetter(e.key);
      if (!k) return;
      e.preventDefault();
      const b = keys.get(k);
      if (b) {
        b.classList.add('is-pressed');
        setTimeout(() => b.classList.remove('is-pressed'), KEY_DOWN_MS);
      }
      press(k);
    };
    window.addEventListener('keydown', onKey);
    this.cleanups.push(() => window.removeEventListener('keydown', onKey));
    this.cleanups.push(() => this.voice.stop());

    // ---- The word typed: said slowly as each box lights, then the star and the next word ----
    const done = async () => {
      screen.dataset.done = 'saying';
      for (const b of keys.values()) b.classList.remove('is-next');
      screen.classList.add('is-typed');
      await wait(reducedMotion() ? 0 : 450);
      await this.sayWordSlowly(turn, boxes);
      if (!screen.isConnected) return;
      light(boxes, -1);
      this.progress = await finishWord(this.ctx.storage, this.ctx.kid.id, wordKey(turn.id));
      this.ctx.sound.play('cheer');
      void this.voice.sayNow(this.cheer(turn));
      picture.append(badge('typing-done-star', STAR));
      picture.classList.add('is-done');
      const after = nextWord(turn.id, this.order) ?? this.order[0];
      screen.append(
        kidButton({
          kind: 'action-lg',
          label: 'Next word',
          html: icons.more(84),
          className: 'typing-next',
          onTap: () => {
            this.ctx.sound.play('tap');
            void this.open(after);
          },
        }),
      );
      screen.dataset.done = 'true';
    };
  }

  /** The kid's badge for their name, a family word's photo, a built-in word's picture, or the word's letters. */
  private picture(turn: Turn): HTMLElement {
    const picture = el('div', 'typing-picture', { 'aria-hidden': 'true' });
    const family = this.family.find((w) => w.id === turn.id);
    const url = family ? this.familyPhotos.get(family.id) : undefined;
    const art = !family && turn.id !== NAME ? wordPicture(turn.id) : undefined;
    if (turn.id === NAME) picture.append(avatarEl(this.ctx.kid, this.photoUrl, 96));
    else if (url || art) {
      const img = el('img', url ? 'words-photo' : 'words-art', { alt: '', draggable: 'false' });
      img.src = (url ?? art)!;
      picture.append(img);
    } else picture.innerHTML = wordLettersMarkup(cellLetters(turn.cells), 16);
    return picture;
  }

  /**
   * What is said as a word opens: the name, the parent's recording and "Type your name."; another word, its
   * recording or clip and "Type it!". Letters' lead-ins ("Let's write…") are left out: they say write, not type.
   */
  private opening(turn: Turn): Part[] {
    const own: Part[] = turn.recording ? [{ own: turn.recording }] : [];
    if (turn.id === NAME) return [...own, ...narrator('type-your-name')];
    const spare = this.spare(turn);
    const word = turn.recording ? own : spare ? narrator(`word-${spare}`) : [];
    return [...word, ...narrator('type-it')];
  }

  /**
   * After the word: a name's recording and "You typed your name!"; a family word's recording; then, in turns,
   * "You typed a word!" and the usual words of praise.
   */
  private cheer(turn: Turn): Part[] {
    const own: Part[] = turn.recording ? [{ own: turn.recording }] : [];
    if (turn.id === NAME) return [...own, ...narrator('praise-typed-name')];
    const typed = narrator('praise-typed-word');
    if (!this.saidTyped && typed.length > 0) {
      this.saidTyped = true;
      return [...own, ...typed];
    }
    this.saidTyped = false;
    const word = pickPraise(this.lastPraise, false);
    this.lastPraise = word;
    const clip = praiseClip(word);
    return [...own, ...(clip ? [{ clip }] : [])];
  }

  /** The word as the narrator has it: a built-in word, or a family word that is one of the spare words. */
  private spare(turn: Turn): string | undefined {
    if (turn.cells.some((c) => 'gap' in c)) return undefined;
    const plain = turn.letters.join('').toLowerCase();
    return narratorClip(`word-${plain}`) ? plain : undefined;
  }

  /**
   * The word said slowly, each box lighting in turn (as in Letters, ADR 0039): a recording or the slow take lights
   * the boxes evenly through it; a word with neither says its letters' sounds, a box each; then the word itself.
   */
  private async sayWordSlowly(turn: Turn, boxes: HTMLElement[]): Promise<void> {
    const n = boxes.length;
    const spare = turn.id === NAME ? undefined : this.spare(turn);
    const slow = spare ? slowClipId(spare) : undefined;
    const slowClip = slow ? narratorClip(slow) : undefined;
    let parts: Part[];
    let even = true;
    if (turn.recording) parts = [{ own: turn.recording }];
    else if (turn.id === NAME) parts = [];
    else if (slowClip) parts = [{ clip: slowClip }, ...(spare ? narrator(`word-${spare}`) : [])];
    else {
      even = false;
      parts = turn.letters.map((ch) => soundClip(ch)).filter((c): c is string => !!c).map((clip) => ({ clip }));
    }
    const timers: ReturnType<typeof setTimeout>[] = [];
    const stopTimers = () => timers.splice(0).forEach(clearTimeout);
    if (!this.voice.on || parts.length === 0) {
      for (let i = 0; i < n; i++) {
        light(boxes, i);
        await wait(SILENT_LIGHT_MS);
      }
    } else {
      const said = this.voice.sayNow(parts, (i, audio) => {
        stopTimers();
        if (even && i === 0) {
          light(boxes, 0);
          const spread = () => {
            const secs = audio?.duration;
            const ms = secs && Number.isFinite(secs) && secs > 0 ? secs * 1000 : n * SILENT_LIGHT_MS;
            for (let j = 1; j < n; j++) timers.push(setTimeout(() => light(boxes, j), (j * ms) / n));
          };
          if (audio && !(audio.duration > 0)) audio.addEventListener('loadedmetadata', spread, { once: true });
          else spread();
        } else if (!even && i < n) light(boxes, i);
        else light(boxes, 'all');
      });
      await Promise.race([said, wait(SLOW_MAX_MS)]);
      stopTimers();
    }
    light(boxes, 'all');
    await wait(SILENT_LIGHT_MS);
  }
}

function badge(className: string, html: string): HTMLElement {
  const b = el('span', `letters-badge ${className}`, { 'aria-hidden': 'true' });
  b.innerHTML = html;
  return b;
}
