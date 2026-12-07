# Writes the Typing game's mockup boards (40 and 41) from one template: the same screen with QWERTY keys or ABC
# keys. Run from the repo root: python docs/design/mockups/make-typing-boards.py
# The boards are then published to the mockup canvas as they are (see docs/memory/gotchas.md).
from pathlib import Path

OUT = Path(__file__).parent / 'project'

TEMPLATE = r'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Typing: __TITLE__</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Andika:wght@700&amp;display=swap">
<style>
body{margin:0}
a{color:#2457d6}a:hover{color:#1a3f9e}
@keyframes ty-glow{0%,100%{box-shadow:0 6px 0 #23201c,0 0 0 6px #2fa35f}50%{box-shadow:0 6px 0 #23201c,0 0 0 12px #2fa35f}}
@keyframes ty-pulse{0%,100%{transform:scale(1)}50%{transform:scale(1.06)}}
.ty-next{animation:ty-glow 1.2s ease-in-out infinite}
.ty-box-next{animation:ty-pulse 1.2s ease-in-out infinite}
@media (prefers-reduced-motion: reduce){.ty-next,.ty-box-next{animation:none}}
</style>
</helmet>
<div style="width: 1280px; height: 800px; box-sizing: border-box; background: {{ground}}; position: relative; font-family: Andika, 'Segoe UI', system-ui, sans-serif;">
  <a href="TypingHome.dc.html" aria-label="Back" style="position: absolute; top: 24px; left: 24px; box-sizing: border-box; border: 5px solid #23201c; background: #ffffff; box-shadow: 0 6px 0 #23201c; display: flex; align-items: center; justify-content: center; text-decoration: none; width: 104px; height: 104px; border-radius: 36px;"><svg width="58" height="58" viewBox="0 0 48 48" fill="none" stroke="#23201c" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 9L7 24l14 15"></path><path d="M8 24h33"></path></svg></a>

  <div style="position: absolute; left: 0; right: 0; top: 40px; height: __WORDH__px; display: flex; align-items: center; justify-content: center; gap: 36px;">
    <div role="img" aria-label="{{pictureLabel}}" style="box-sizing: border-box; width: __PIC__px; height: __PIC__px; border-radius: 32px; background: #ffffff; border: 5px solid #23201c; box-shadow: 0 6px 0 #23201c; display: flex; align-items: center; justify-content: center; flex-shrink: 0;">
      <sc-if value="{{isSun}}">
        <svg width="__PICSVG__" height="__PICSVG__" viewBox="0 0 120 120" fill="none" stroke="#23201c" stroke-width="5" stroke-linecap="round" aria-hidden="true"><circle cx="60" cy="60" r="26" fill="#ffd23f"></circle><path d="M60 8v14M60 98v14M8 60h14M98 60h14M23 23l10 10M87 87l10 10M23 97l10-10M87 33l10-10"></path></svg>
      </sc-if>
      <sc-if value="{{isName}}">
        <span style="box-sizing: border-box; width: __BADGE__px; height: __BADGE__px; border-radius: 50%; border: 5px solid #23201c; background: {{crayon}}; display: flex; align-items: center; justify-content: center;"><svg width="__BADGESVG__" height="__BADGESVG__" viewBox="0 0 48 48" fill="#ffffff" stroke="#23201c" stroke-width="4" stroke-linejoin="round" aria-hidden="true"><path d="M24 4l6 13 14 1.500-10.500 9.500L36.500 42 24 34.500 11.500 42l3-14L4 18.500 18 17z"></path></svg></span>
      </sc-if>
    </div>
    <div role="group" aria-label="{{wordLabel}}" style="display: flex; gap: 14px;">
      <sc-for list="{{boxes}}" as="b" hint-placeholder-count="4">
        <span class="{{b.cls}}" style="{{b.style}}">{{b.ch}}</span>
      </sc-for>
    </div>
  </div>

  <div role="group" aria-label="Keys" style="position: absolute; left: 0; right: 0; bottom: 28px; display: flex; flex-direction: column; align-items: center; gap: __GAP__px;">
    <sc-for list="{{rows}}" as="row" hint-placeholder-count="3">
      <div style="display: flex; gap: __GAP__px;">
        <sc-for list="{{row.keys}}" as="k" hint-placeholder-count="10">
          <button class="{{k.cls}}" aria-label="{{k.label}}" style="{{k.style}}">{{k.ch}}</button>
        </sc-for>
      </div>
    </sc-for>
  </div>
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{"kid":{"editor":"enum","options":["star","heart","moon"],"default":"star"},"word":{"editor":"enum","options":["sun","the kid&#39;s name"],"default":"sun"},"typed":{"editor":"enum","options":["0","1","2"],"default":"1"},"letters":{"editor":"enum","options":["capitals","small letters"],"default":"capitals"},"nextKey":{"editor":"enum","options":["glows","no glow"],"default":"glows"},"$preview":{"width":1280,"height":800}}'>
class Component extends DCLogic {
  renderVals() {
    const tints = { star: '#ffe8c2', heart: '#e8dcfa', moon: '#cdf0ee' };
    const crayons = { star: '#ff9f1c', heart: '#9b5de5', moon: '#12b5b0' };
    const INK = '#23201c';
    const crayon = crayons[this.props.kid] || crayons.star;
    const isName = this.props.word === "the kid's name";
    // A name is the kid's profile name (never in the repo): the test kids are named by their symbol.
    const word = isName ? 'STAR' : 'SUN';
    const small = this.props.letters === 'small letters';
    const show = (c) => (small ? c.toLowerCase() : c);
    const typed = Math.min(Number(this.props.typed || 0), word.length - 1);
    const next = word[typed];
    const glow = this.props.nextKey !== 'no glow';
    const boxes = [...word].map((c, i) => {
      const done = i < typed;
      const now = i === typed;
      return {
        ch: done ? show(c) : now ? show(c) : '',
        cls: now ? 'ty-box-next' : '',
        style: 'box-sizing: border-box; width: __BOX__px; height: __BOX__px; border-radius: 28px; display: flex; align-items: center; justify-content: center; font-size: __BOXFONT__px; line-height: 1; font-weight: 700; ' +
          'border: 5px ' + (now ? 'dashed' : 'solid') + ' ' + INK + '; ' +
          'background: ' + (done ? crayon : '#ffffff') + '; color: ' + (done ? INK : now ? '#c9bba5' : INK) + '; box-shadow: 0 6px 0 ' + INK + ';'
      };
    });
    const ROWS = __ROWS__;
    const rows = ROWS.map((r) => ({
      keys: [...r].map((c) => {
        const isNext = c === next;
        return {
          ch: show(c),
          label: 'Key ' + c + (isNext ? ', the next letter' : ''),
          cls: isNext && glow ? 'ty-next' : '',
          style: 'box-sizing: border-box; width: __KEY__px; height: __KEY__px; padding: 0; border-radius: 22px; border: 5px solid ' + INK + '; ' +
            'background: ' + (isNext && glow ? '#e4f6ea' : '#ffffff') + '; color: ' + INK + '; font-family: inherit; font-weight: 700; font-size: __KEYFONT__px; line-height: 1; ' +
            'box-shadow: 0 6px 0 ' + INK + (isNext && glow ? ', 0 0 0 6px #2fa35f' : '') + ';'
        };
      })
    }));
    return {
      ground: tints[this.props.kid] || tints.star,
      crayon,
      isSun: !isName,
      isName,
      pictureLabel: isName ? "The kid's own badge: this word is their name" : 'A picture of the sun',
      wordLabel: (isName ? "The kid's name, " : 'The word ') + word + ', ' + typed + ' letters typed, next ' + next,
      boxes,
      rows
    };
  }
}
</script>
</body>
</html>
'''

BOARDS = {
    'TypingQwerty.dc.html': dict(
        TITLE='QWERTY keys', ROWS="['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM']",
        KEY=96, KEYFONT=52, GAP=14, WORDH=300, PIC=200, PICSVG=150, BADGE=150, BADGESVG=80, BOX=150, BOXFONT=110),
    'TypingAbc.dc.html': dict(
        TITLE='ABC keys', ROWS="['ABCDEFG', 'HIJKLMN', 'OPQRSTU', 'VWXYZ']",
        KEY=104, KEYFONT=58, GAP=14, WORDH=230, PIC=180, PICSVG=134, BADGE=134, BADGESVG=72, BOX=136, BOXFONT=100),
}

for name, v in BOARDS.items():
    text = TEMPLATE
    for k, val in v.items():
        text = text.replace(f'__{k}__', str(val))
    (OUT / name).write_text(text, encoding='utf-8')
    print('wrote', name)
