// The parent area's Typing screen (ADR 0050, board 44): per kid, the keys' order, capitals or small letters, and
// whether the next key glows; for everyone, Sounds and "Any key types". The words are Letters' (names and family words
// are set on the Letters screen).
import { drawAvatar } from '../../shell/profiles';
import type { ParentSectionContext } from '../../shell/types';
import { button, card, confirmInline, h, segmented, switchRow } from '../../ui/parent';
import { loadPrefs, loadSettings, resetProgress, savePrefs, saveSettings, type KeyOrder } from './store';

export async function renderTyping(el: HTMLElement, ctx: ParentSectionContext): Promise<void> {
  const { storage } = ctx;
  const rows = h('div', { style: 'display: flex; flex-direction: column; gap: 6px' });
  for (const kid of ctx.kids) {
    const prefs = await loadPrefs(storage, kid.id);
    const label = ctx.kidLabel(kid);
    const dot = h('span', { class: 'pw-avatar', style: 'width: 44px; height: 44px', 'aria-hidden': 'true' });
    drawAvatar(dot, kid, undefined, 24);
    const save = () => void savePrefs(storage, kid.id, prefs);
    const keys = segmented<KeyOrder>(
      `Keys for ${label}`,
      [
        ['abc', 'ABC'],
        ['qwerty', 'Keyboard'],
      ],
      prefs.keys,
      (v) => {
        prefs.keys = v;
        save();
      },
    );
    const letters = segmented<'caps' | 'small'>(
      `Capitals or small letters for ${label}`,
      [
        ['caps', 'A B C'],
        ['small', 'a b c'],
      ],
      prefs.small ? 'small' : 'caps',
      (v) => {
        prefs.small = v === 'small';
        save();
      },
    );
    const glow = switchRow(`Next key glows for ${label}`, null, prefs.glow, (on) => {
      prefs.glow = on;
      save();
    });
    const row = h('div', {
      class: 'pw-row',
      'data-kid': kid.id,
      style: 'flex-wrap: wrap; row-gap: 10px; padding: 10px 0; border-bottom: 1px solid #e3e7ec',
    });
    const reset = button('Reset stars', () =>
      confirmInline(row, `Reset ${label}'s typing stars? This can't be undone.`, 'Reset', async () => {
        await resetProgress(storage, kid.id);
        el.replaceChildren();
        await renderTyping(el, ctx);
      }),
    );
    row.append(dot, h('span', { style: 'min-width: 110px; font-weight: 700' }, label), keys, letters, glow, h('div', { class: 'pw-grow' }), reset);
    rows.append(row);
  }

  const settings = await loadSettings(storage);
  el.append(
    h(
      'p',
      { class: 'pw-muted' },
      "A word shows with a row of boxes and the kid types it, one letter at a time, on the screen's keys or the " +
        "laptop's keyboard. Turn it on or off for the kids under Settings, Games.",
    ),
    card(
      h('h2', {}, 'The keys each kid sees'),
      h(
        'p',
        { class: 'pw-muted' },
        "ABC: the letters in order, bigger keys. Keyboard: the same rows as the laptop's keys, so a real keyboard is " +
          'easier later. The next key can glow until the kid knows the way round.',
      ),
      rows,
    ),
    card(
      h('h2', {}, 'Words'),
      h(
        'p',
        { class: 'pw-muted' },
        "The same words as writing words in Letters: each kid's own name first, then the family words, then the 24 " +
          'short words with their pictures. Names, family words and their recordings are set on the Letters screen, ' +
          'and play here too.',
      ),
    ),
    card(
      switchRow(
        'Sounds',
        'Each key says its letter. The word is said as it opens, slowly when it is typed, and a word of praise.',
        settings.sounds,
        (on) => {
          settings.sounds = on;
          void saveSettings(storage, settings);
        },
      ),
      switchRow(
        'Any key types',
        'Off: only the right key goes into the box; another key just says its letter. On: whatever is pressed goes ' +
          'in, for free play.',
        settings.anyKey,
        (on) => {
          settings.anyKey = on;
          void saveSettings(storage, settings);
        },
      ),
    ),
  );
}
