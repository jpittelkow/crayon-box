import type { GameEntry } from '../../shell/types';
import { tiles } from '../../ui/tiles';

/**
 * Registry entry: loaded at start-up (ADR 0012). Typing (ADR 0050) shows on the home screen by default (ADR 0045); a
 * parent can hide it under Settings, Games.
 */
export const typingEntry: GameEntry = {
  id: 'typing',
  label: 'Typing',
  tileIcon: tiles.typing(),
  tileColor: '#fffaf0',
  load: () => import('./game').then((m) => m.typingGame),
};
