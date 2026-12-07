// The parent area's Kitchen screen (ADR 0044, plan phase D, board 34): how often the narrator says a thing's name,
// the step tips, Kitchen's sounds, and each kid's shelf with a way to clear it.
import { drawAvatar } from '../../shell/profiles';
import type { ParentSectionContext } from '../../shell/types';
import { button, card, confirmInline, h, segmented, switchRow } from '../../ui/parent';
import { NAMED_PICKS, loadNamesSetting, saveNamesSetting, type NamesSetting } from '../coloring/names';
import { SHELF_MOST, clearShelf, shelfCount } from './shelf';
import { loadSettings, saveSettings } from './store';

export async function renderKitchen(el: HTMLElement, ctx: ParentSectionContext): Promise<void> {
  const { storage } = ctx;
  const [settings, names] = await Promise.all([loadSettings(storage), loadNamesSetting(storage)]);

  const rows = h('div', { style: 'display: flex; flex-direction: column; gap: 6px' });
  for (const kid of ctx.kids) {
    const label = ctx.kidLabel(kid);
    const count = await shelfCount(storage, kid.id);
    const dot = h('span', { class: 'pw-avatar', style: 'width: 44px; height: 44px', 'aria-hidden': 'true' });
    drawAvatar(dot, kid, undefined, 24);
    const row = h('div', {
      class: 'pw-row',
      'data-kid': kid.id,
      style: 'padding: 10px 0; border-bottom: 1px solid #e3e7ec',
    });
    const clear = button('Clear the shelf', () =>
      confirmInline(row, `Clear ${label}'s shelf? This can't be undone.`, 'Clear', async () => {
        await clearShelf(storage, kid.id);
        el.replaceChildren();
        await renderKitchen(el, ctx);
      }),
    );
    clear.disabled = count === 0;
    row.append(
      dot,
      h('span', { style: 'min-width: 110px; font-weight: 700' }, label),
      h('span', { class: 'pw-muted', 'data-count': String(count) }, count === 1 ? '1 thing' : `${count} things`),
      h('div', { class: 'pw-grow' }),
      clear,
    );
    rows.append(row);
  }

  el.append(
    h(
      'p',
      { class: 'pw-muted' },
      'A game for making food step by step with the fingers: pizza and cupcake so far. Turn it on or off for the ' +
        'kids under Settings, Games.',
    ),
    card(
      h('h2', {}, 'Saying names'),
      h('p', { class: 'pw-muted' }, 'The narrator says what a thing is called when a kid picks it, such as "Mushroom."'),
      segmented<NamesSetting>(
        'Saying names',
        [
          ['always', 'Always'],
          ['first', `The first ${NAMED_PICKS} times`],
          ['never', 'Never'],
        ],
        names,
        (v) => void saveNamesSetting(storage, v),
      ),
    ),
    card(
      switchRow('Step tips', 'One short line a step, the first few times, such as "Pat the dough."', settings.tips, (on) => {
        settings.tips = on;
        void saveSettings(storage, settings);
      }),
      switchRow('Sounds', 'Patting, squelching, the oven bell, munching, and the narrator.', settings.sounds, (on) => {
        settings.sounds = on;
        void saveSettings(storage, settings);
      }),
    ),
    card(
      h('h2', {}, 'The shelf'),
      h('p', { class: 'pw-muted' }, `The newest ${SHELF_MOST} things each kid made are kept. Clearing a shelf can't be undone.`),
      rows,
    ),
  );
}
