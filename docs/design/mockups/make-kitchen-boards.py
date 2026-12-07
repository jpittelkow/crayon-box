# Writes the Kitchen mockup boards for the next three recipes and the shelf (45 to 49; kitchen-plan.md, "Next",
# decisions K13 to K20, 2026-12-06): candles on the birthday cake, blowing them out, ice cream scoops, cutting
# cookies, and a thing from the shelf shown big. Run from the repo root:
#   python docs/design/mockups/make-kitchen-boards.py
# The boards are then published to the mockup canvas as they are (see docs/memory/gotchas.md). Every board has the
# counter screen of boards 27 to 32: Back top-left, the counter in the middle, the rail on the right, Next.
import math
from pathlib import Path

OUT = Path(__file__).parent / 'project'
INK = '#23201c'

HEAD = '''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Kitchen: __TITLE__</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<style>
body{margin:0}
a{color:#2457d6}a:hover{color:#1a3f9e}
@keyframes kt-pulse{0%,100%{transform:scale(1)}50%{transform:scale(1.08)}}
@keyframes kt-ring{0%{transform:scale(0.7);opacity:0.5}100%{transform:scale(1.3);opacity:0}}
@keyframes kt-flick{0%,100%{transform:scale(1,1)}50%{transform:scale(0.9,1.1)}}
@keyframes kt-drop{0%{transform:translateY(-40px)}60%{transform:translateY(6px)}100%{transform:translateY(0)}}
@keyframes kt-smoke{0%{transform:translateY(6px);opacity:0}40%{opacity:0.7}100%{transform:translateY(-26px);opacity:0}}
@keyframes kt-shine{0%,100%{transform:scale(0.8) rotate(0deg)}50%{transform:scale(1.1) rotate(20deg)}}
.kt-pulse{animation:kt-pulse 1.2s ease-in-out infinite}
.kt-ring{transform-box:fill-box;transform-origin:center;animation:kt-ring 1.4s ease-out infinite}
.kt-flick{transform-box:fill-box;transform-origin:50% 100%;animation:kt-flick 0.7s ease-in-out infinite}
.kt-drop{animation:kt-drop 1.6s ease-out infinite}
.kt-smoke{animation:kt-smoke 2s ease-in-out infinite}
.kt-shine{transform-box:fill-box;transform-origin:center;animation:kt-shine 1.6s ease-in-out infinite}
@media (prefers-reduced-motion: reduce){.kt-pulse,.kt-ring,.kt-flick,.kt-drop,.kt-smoke,.kt-shine{animation:none}}
</style>
</helmet>
<div style="width: 1280px; height: 800px; box-sizing: border-box; background: {{ground}}; position: relative; overflow: hidden;">
<div style="position: absolute; top: 24px; left: 24px;"><a href="KitchenStart.dc.html" aria-label="Back" style="box-sizing: border-box; border: 5px solid #23201c; padding: 0; display: flex; align-items: center; justify-content: center; flex-shrink: 0; text-decoration: none; background: #ffffff; box-shadow: 0 6px 0 #23201c; width: 104px; height: 104px; border-radius: 36px;"><svg width="58" height="58" viewBox="0 0 48 48" fill="none" stroke="#23201c" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 9L7 24l14 15"></path><path d="M8 24h33"></path></svg></a></div>
'''

TAIL = '''</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{"kid":{"editor":"enum","options":["star","heart","moon"],"default":"star"},"$preview":{"width":1280,"height":800}}'>
class Component extends DCLogic {
  renderVals() {
    const tints = { star: '#ffe8c2', heart: '#e8dcfa', moon: '#cdf0ee' };
    return { ground: tints[this.props.kid] || tints.star };
  }
}
</script>
</body>
</html>
'''

def grid(w):
    """The counter's tiles, every 118 across and 122 down, as on boards 27 to 32."""
    d = ''.join(f'M{x} 0V734' for x in range(118, w, 118)) + ''.join(f'M0 {y}H{w}' for y in range(122, 735, 122))
    return f'<path d="{d}" fill="none" stroke="#ffffff" stroke-width="4" opacity="0.75"></path>'


def counter(label, art, wide=False):
    """The counter in the middle (wider when the step has no rail), its art centred at (413, 367)."""
    w = 1080 if wide else 836
    vw = w - 10
    return (f'<div style="position: absolute; left: 152px; top: 24px; box-sizing: border-box; width: {w}px; height: 744px; '
            f'border: 5px solid {INK}; border-radius: 28px; background: #b5e8f8; box-shadow: 0 8px 0 {INK}; overflow: hidden;">'
            f'<svg width="{vw}" height="734" viewBox="0 0 {vw} 734" stroke-linecap="round" stroke-linejoin="round" role="img" '
            f'aria-label="{label}">{grid(vw)}<g transform="translate({vw // 2} 367)">{art}</g></svg></div>\n')


def rail(name, options):
    """The rail: round buttons, the picked one ringed and bigger. options = [(label, svg, picked)]."""
    out = (f'<div role="group" aria-label="{name}" style="position: absolute; right: 24px; top: 24px; box-sizing: border-box; '
           f'width: 244px; padding: 18px 14px; border-radius: 36px; background: #ffffff; display: grid; '
           f'grid-template-columns: repeat({2 if len(options) > 4 else 1}, minmax(0, 1fr)); gap: 16px; justify-items: center;">')
    for label, svg, picked in options:
        if picked:
            style = (f'background: #ffd23f; box-shadow: 0 0 0 4px #ffffff, 0 0 0 9px {INK}; transform: scale(1.06);')
            pressed = ' aria-pressed="true"'
        else:
            style = f'background: #ffffff; box-shadow: 0 6px 0 {INK}; transform: none;'
            pressed = ''
        out += (f'<button aria-label="{label}"{pressed} style="box-sizing: border-box; width: 104px; height: 104px; border-radius: 50%; '
                f'border: 5px solid {INK}; padding: 0; display: flex; align-items: center; justify-content: center; {style}">'
                f'<svg width="68" height="68" viewBox="-34 -34 68 68" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'
                f'{svg}</svg></button>')
    return out + '</div>\n'


def next_button(href, pulse=False):
    cls = ' class="kt-pulse"' if pulse else ''
    return (f'<div style="position: absolute; right: 82px; bottom: 32px;"><a{cls} href="{href}" aria-label="Next step" '
            f'style="box-sizing: border-box; border: 5px solid {INK}; padding: 0; display: flex; align-items: center; '
            f'justify-content: center; flex-shrink: 0; text-decoration: none; background: #ffd23f; box-shadow: 0 8px 0 {INK}; '
            f'width: 128px; height: 128px; border-radius: 42px;"><svg width="72" height="72" viewBox="0 0 48 48" fill="none" '
            f'stroke="{INK}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'
            f'<path d="M27 9l14 15-14 15"></path><path d="M40 24H7"></path></svg></a></div>\n')


def finger(x, y, ring=True):
    """A touch: a ring spreading out and a fingertip."""
    r = f'<circle class="kt-ring" r="42" fill="none" stroke="{INK}" stroke-width="4" opacity="0.3"></circle>' if ring else ''
    return (f'<g transform="translate({x} {y})">{r}<circle r="24" fill="#ffffff" stroke="{INK}" stroke-width="5" '
            f'opacity="0.92"></circle></g>')


def star_path(r_out, r_in, cx=0, cy=0, points=5):
    pts = []
    for i in range(points * 2):
        r = r_out if i % 2 == 0 else r_in
        a = -math.pi / 2 + i * math.pi / points
        pts.append(f'{cx + r * math.cos(a):.1f} {cy + r * math.sin(a):.1f}')
    return 'M' + 'L'.join(pts) + 'Z'


def heart_path(s, cx=0, cy=0):
    return (f'M{cx} {cy + s * 0.9}C{cx - s * 1.4} {cy - s * 0.1} {cx - s * 0.7} {cy - s * 1.1} {cx} {cy - s * 0.4}'
            f'C{cx + s * 0.7} {cy - s * 1.1} {cx + s * 1.4} {cy - s * 0.1} {cx} {cy + s * 0.9}Z')


# ---- The birthday cake, seen from the front: a plate, the sponge, pink frosting with drips, sprinkles ----
SPRINKLES = ['#f23b2f', '#2f6fed', '#ffd23f', '#6fbf3f', '#ffffff', '#9b5de5']


def cake(candles, lit, adding=None):
    """candles: x positions on the top; lit: which are lit; adding: an x where a new candle is popping in."""
    s = (f'<ellipse cx="0" cy="210" rx="330" ry="70" fill="#ffffff" stroke="{INK}" stroke-width="6"></ellipse>'
         f'<ellipse cx="0" cy="200" rx="270" ry="46" fill="#e9f4fb" stroke="#c9dbe8" stroke-width="4"></ellipse>'
         f'<path d="M-250 -20V170Q0 236 250 170V-20Z" fill="#f6dfae" stroke="{INK}" stroke-width="6"></path>'
         f'<path d="M-250 80Q0 140 250 80" fill="none" stroke="#ff9ec7" stroke-width="18"></path>'
         f'<path d="M-250 80Q0 140 250 80" fill="none" stroke="{INK}" stroke-width="4" opacity="0.35"></path>'
         f'<path d="M-256 -20Q-256 -100 0 -100Q256 -100 256 -20V10Q228 46 208 10Q186 60 160 16Q130 70 96 20Q60 62 24 22'
         f'Q-10 70 -46 20Q-82 64 -116 18Q-150 58 -178 14Q-210 50 -232 10Q-246 28 -256 10Z" fill="#ff9ec7" stroke="{INK}" '
         f'stroke-width="6"></path>'
         f'<ellipse cx="-60" cy="-70" rx="120" ry="16" fill="#ffc4de" opacity="0.8"></ellipse>')
    for i in range(26):
        x = -220 + (i * 173) % 440
        y = -80 + (i * 37) % 70
        a = (i * 53) % 180
        s += (f'<rect x="{x - 9}" y="{y - 3}" width="18" height="7" rx="3.5" fill="{SPRINKLES[i % 6]}" stroke="{INK}" '
              f'stroke-width="2" transform="rotate({a} {x} {y})"></rect>')
    for i, x in enumerate(candles):
        s += candle(x, -62, i in lit, i)
    if adding is not None:
        s += (f'<g class="kt-drop">{candle(adding, -62, False, len(candles))}</g>'
              f'<path d="M{adding - 46} -150l-14 -10M{adding + 46} -150l14 -10M{adding} -196v-18" fill="none" '
              f'stroke="{INK}" stroke-width="5"></path>')
    return s


CANDLE_COLORS = ['#2f6fed', '#f23b2f', '#6fbf3f', '#ffd23f', '#9b5de5', '#ff9ec7']


def candle(x, base, lit, i, smoke=False):
    c = CANDLE_COLORS[i % len(CANDLE_COLORS)]
    s = (f'<rect x="{x - 12}" y="{base - 96}" width="24" height="96" rx="6" fill="{c}" stroke="{INK}" stroke-width="5"></rect>'
         f'<path d="M{x - 12} {base - 70}l24 -14M{x - 12} {base - 40}l24 -14M{x - 12} {base - 10}l24 -14" fill="none" '
         f'stroke="#ffffff" stroke-width="5" opacity="0.8"></path>'
         f'<path d="M{x} {base - 96}v-12" stroke="{INK}" stroke-width="4"></path>')
    if lit:
        s += (f'<g class="kt-flick"><path d="M{x} {base - 152}C{x + 20} {base - 128} {x + 16} {base - 106} {x} {base - 106}'
              f'C{x - 16} {base - 106} {x - 20} {base - 128} {x} {base - 152}Z" fill="#ffb02e" stroke="{INK}" '
              f'stroke-width="4"></path><path d="M{x} {base - 134}C{x + 8} {base - 122} {x + 6} {base - 112} {x} '
              f'{base - 112}C{x - 6} {base - 112} {x - 8} {base - 122} {x} {base - 134}Z" fill="#fff4a8"></path></g>')
    elif smoke:
        s += (f'<path class="kt-smoke" d="M{x} {base - 112}c-14 -10 14 -20 0 -30c-14 -10 14 -20 0 -30" fill="none" '
              f'stroke="#8b8f96" stroke-width="5"></path>')
    return s


def cake_candles_board():
    # Four candles in, a fifth popping in where the finger is; the narrator counts each one ("Five!").
    xs = [-150, -75, 0, 75]
    art = cake(xs, lit=range(4), adding=150) + finger(150, -40)
    rail_opts = [(f'{n} candle', f'<rect x="-9" y="-26" width="18" height="44" rx="5" fill="{c}" stroke="{INK}" stroke-width="4"></rect>'
                  f'<path d="M0 -26v-6" stroke="{INK}" stroke-width="3"></path>', n == 'Blue')
                 for n, c in [('Blue', '#2f6fed'), ('Red', '#f23b2f'), ('Green', '#6fbf3f'), ('Yellow', '#ffd23f')]]
    return (HEAD.replace('__TITLE__', 'birthday cake, candles')
            + counter('A birthday cake with pink frosting and sprinkles. Four lit candles stand on top; a finger touches the '
                      'cake and a fifth candle pops in there', art)
            + rail('Candles', rail_opts) + next_button('KitchenCakeBlow.dc.html') + TAIL)


def cake_blow_board():
    # Five candles: two blown out (smoke curling up), a finger on the third flame; no rail, so the counter is wider.
    xs = [-150, -75, 0, 75, 150]
    art = cake([], lit=[])
    for i, x in enumerate(xs):
        art += candle(x, -62, i >= 2, i, smoke=i < 2)
    art += finger(0, -196)
    return (HEAD.replace('__TITLE__', 'birthday cake, blow out the candles')
            + counter('The birthday cake with five candles. Two are out with smoke curling up; a finger taps the middle '
                      'flame', art)
            + next_button('KitchenEat.dc.html') + TAIL)


# ---- Ice cream: a waffle cone, scoops stacked up; a picked flavour drops a scoop where the finger is ----
FLAVOURS = [('Vanilla', '#fff4dc', '#e3cfa0'), ('Chocolate', '#8a5a3b', '#5e3b24'), ('Strawberry', '#ff9ec7', '#e2689c'),
            ('Mint', '#9be3c4', '#5fb894')]


def scoop(cx, cy, r, fill, shade, mint=False):
    s = (f'<path d="M{cx - r} {cy}A{r} {r} 0 0 1 {cx + r} {cy}Q{cx + r * 0.7} {cy + r * 0.35} {cx + r * 0.4} {cy + r * 0.18}'
         f'Q{cx + r * 0.1} {cy + r * 0.42} {cx - r * 0.2} {cy + r * 0.2}Q{cx - r * 0.55} {cy + r * 0.4} {cx - r * 0.75} '
         f'{cy + r * 0.16}Q{cx - r * 0.9} {cy + r * 0.3} {cx - r} {cy}Z" fill="{fill}" stroke="{INK}" stroke-width="6"></path>'
         f'<path d="M{cx - r * 0.55} {cy - r * 0.55}q{r * 0.3} -{r * 0.25} {r * 0.6} -{r * 0.2}" fill="none" stroke="#ffffff" '
         f'stroke-width="7" opacity="0.7"></path>'
         f'<path d="M{cx + r * 0.2} {cy + r * 0.1}q{r * 0.3} -{r * 0.1} {r * 0.5} -{r * 0.3}" fill="none" stroke="{shade}" '
         f'stroke-width="5"></path>')
    if mint:
        for i in range(7):
            x = cx - r * 0.6 + (i * 37) % int(r * 1.2)
            y = cy - r * 0.6 + (i * 23) % int(r * 0.6)
            s += f'<circle cx="{x}" cy="{y}" r="5" fill="#5e3b24"></circle>'
    return s


def cone(top, h):
    s = (f'<path d="M-120 {top}L0 {top + h}L120 {top}Z" fill="#e8a95b" stroke="{INK}" stroke-width="6"></path>')
    # The waffle: lines to the tip, and a few across, all inside the cone.
    for x in (-80, -40, 0, 40, 80):
        s += f'<path d="M{x} {top + 6}L0 {top + h - 12}" fill="none" stroke="#c47f35" stroke-width="4"></path>'
    for f in (0.28, 0.52, 0.74):
        half = 120 * (1 - f) - 10
        y = top + h * f
        s += f'<path d="M{-half:.0f} {y:.0f}H{half:.0f}" fill="none" stroke="#c47f35" stroke-width="4"></path>'
    s += f'<path d="M-128 {top}H128" stroke="{INK}" stroke-width="10"></path><path d="M-124 {top}H124" stroke="#f4c07c" stroke-width="4"></path>'
    return s


def ice_cream_board():
    art = (f'<ellipse cx="0" cy="300" rx="140" ry="22" fill="#000000" opacity="0.12"></ellipse>'
           + cone(40, 260)
           + scoop(0, 20, 128, '#fff4dc', '#e3cfa0')
           + scoop(0, -118, 118, '#ff9ec7', '#e2689c')
           + f'<g class="kt-drop">{scoop(10, -246, 108, "#8a5a3b", "#5e3b24")}</g>'
           + f'<path d="M-140 -330l-14 -16M160 -330l14 -16" fill="none" stroke="{INK}" stroke-width="5"></path>'
           + finger(70, -280))
    opts = []
    for n, fill, shade in FLAVOURS:
        svg = scoop(0, 6, 24, fill, shade, mint=False).replace('stroke-width="6"', 'stroke-width="4"')
        if n == 'Mint':
            svg += '<circle cx="-8" cy="-6" r="3" fill="#5e3b24"></circle><circle cx="8" cy="-12" r="3" fill="#5e3b24"></circle>'
        opts.append((n, svg, n == 'Chocolate'))
    opts.append(('A cone', '<path d="M-18 -10L0 26L18 -10Z" fill="#e8a95b" stroke="#23201c" stroke-width="4"></path>'
                 '<path d="M-21 -10H21" stroke="#23201c" stroke-width="5"></path>', False))
    return (HEAD.replace('__TITLE__', 'ice cream, scoops')
            + counter('A waffle cone with a vanilla scoop and a strawberry scoop on it; a chocolate scoop drops onto the top '
                      'where a finger touches', art)
            + rail('Flavours', opts[:4]) + next_button('KitchenEat.dc.html') + TAIL)


# ---- Cookie: rolled-out dough on a tray; a picked cutter cuts a shape where the finger taps ----
def cutter_svg(kind, r=22):
    if kind == 'star':
        d = star_path(r + 4, r * 0.48)
    elif kind == 'heart':
        d = heart_path(r * 0.95, 0, 0)
    elif kind == 'circle':
        return f'<circle r="{r}" fill="#ffffff" stroke="#9aa3ad" stroke-width="7"></circle><circle r="{r}" fill="none" stroke="#23201c" stroke-width="3"></circle>'
    else:
        return (f'<rect x="-{r}" y="-{r}" width="{2 * r}" height="{2 * r}" rx="6" fill="#ffffff" stroke="#9aa3ad" stroke-width="7"></rect>'
                f'<rect x="-{r}" y="-{r}" width="{2 * r}" height="{2 * r}" rx="6" fill="none" stroke="#23201c" stroke-width="3"></rect>')
    return f'<path d="{d}" fill="#ffffff" stroke="#9aa3ad" stroke-width="7"></path><path d="{d}" fill="none" stroke="#23201c" stroke-width="3"></path>'


def cookie_board():
    dough = '#f2cf8f'
    art = (f'<rect x="-330" y="-250" width="660" height="500" rx="40" fill="#c4cbd3" stroke="{INK}" stroke-width="6"></rect>'
           f'<path d="M-300 -200Q-310 -230 -260 -226H250Q306 -226 296 -180V190Q306 228 250 222H-250Q-306 226 -298 180Z" '
           f'fill="{dough}" stroke="{INK}" stroke-width="6"></path>')
    # Two shapes already cut out (holes show the tray), their cookies lifted beside them.
    art += f'<path d="{star_path(70, 34, -170, -80)}" fill="#c4cbd3" stroke="{INK}" stroke-width="5"></path>'
    art += f'<path d="{heart_path(60, 40, -90)}" fill="#c4cbd3" stroke="{INK}" stroke-width="5"></path>'
    art += f'<circle cx="-150" cy="110" r="62" fill="#c4cbd3" stroke="{INK}" stroke-width="5"></circle>'
    # The star cutter pressing down where the finger is.
    art += (f'<g transform="translate(170 90)"><path d="{star_path(76, 37)}" fill="none" stroke="#9aa3ad" stroke-width="14"></path>'
            f'<path d="{star_path(76, 37)}" fill="none" stroke="{INK}" stroke-width="5"></path></g>'
            f'<path d="M80 30l-16 -12M262 30l16 -12M170 -8v-20" fill="none" stroke="{INK}" stroke-width="5"></path>'
            + finger(170, 90))
    opts = [('Star', cutter_svg('star'), True), ('Heart', cutter_svg('heart'), False), ('Circle', cutter_svg('circle'), False),
            ('Square', cutter_svg('square'), False)]
    return (HEAD.replace('__TITLE__', 'cookie, cut out a shape')
            + counter('Cookie dough rolled flat on a tray. A star, a heart and a circle are already cut out; a star cutter '
                      'presses down where a finger taps', art)
            + rail('Cutters', opts) + next_button('KitchenOven.dc.html') + TAIL)


def shelf_big_board():
    # A tile tapped on the shelf: the thing big on its plate, a sparkle, "Look what you made!". Back to the shelf.
    art = cake([-120, -40, 40, 120], lit=[])
    for x, y, s in [(-330, -220, 1), (320, -180, 0.8), (300, 200, 0.7), (-320, 170, 0.9)]:
        art += (f'<path class="kt-shine" d="{star_path(34 * s, 13 * s, x, y, 4)}" fill="#ffd23f" stroke="{INK}" '
                f'stroke-width="4"></path>')
    return (HEAD.replace('__TITLE__', 'the shelf, one thing big').replace('KitchenStart.dc.html', 'KitchenShelf.dc.html')
            + counter('A birthday cake this kid made, big on its plate, with sparkles round it', art, wide=True)
            + TAIL)


BOARDS = {
    'KitchenCakeCandles.dc.html': cake_candles_board,
    'KitchenCakeBlow.dc.html': cake_blow_board,
    'KitchenIceCream.dc.html': ice_cream_board,
    'KitchenCookie.dc.html': cookie_board,
    'KitchenShelfBig.dc.html': shelf_big_board,
}

if __name__ == '__main__':
    for name, make in BOARDS.items():
        (OUT / name).write_text(make(), encoding='utf-8', newline='\n')
        print('wrote', name)
