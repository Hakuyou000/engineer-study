"""動く SVG を組み立てる部品。

時刻(秒)と値の並びを書くと、CSS アニメーションにする。スクリプトは使わないので、<img> でも動く。
OS で「視差効果を減らす」などを選んでいる人には、static の時刻の状態を止めて見せる。
"""
GR, OR, PU, GN = '#c3ced2', '#f59e0b', '#a78bfa', '#5cb8a7'
INK, SUB, TEAL, RED, PALE, WARM = '#1c2427', '#5a666b', '#0f766e', '#c2410c', '#eef2f7', '#fdf3e1'
FONT = "'Hiragino Sans','Noto Sans JP','Yu Gothic','Meiryo',sans-serif"


def text(x, y, s, size=15, anchor='start', bold=False, fill=None):
    s = str(s).replace('&', '&amp;').replace('<', '&lt;')
    return (f'<text x="{x:g}" y="{y:g}"' + (f' font-size="{size}"' if size != 15 else '')
            + (f' text-anchor="{anchor}"' if anchor != 'start' else '') + (' font-weight="bold"' if bold else '')
            + (f' fill="{fill}"' if fill else '') + f'>{s}</text>')


def box(x, y, w, h, fill=PALE, stroke=SUB, sw=2, rx=8):
    return f'<rect x="{x:g}" y="{y:g}" width="{w:g}" height="{h:g}" rx="{rx}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}"/>'


def line(x1, y1, x2, y2, stroke=SUB, sw=2.5, extra=''):
    return f'<line x1="{x1:g}" y1="{y1:g}" x2="{x2:g}" y2="{y2:g}" stroke="{stroke}" stroke-width="{sw}"{extra}/>'


def cross(x, y, r=11):
    return line(x - r, y - r, x + r, y + r, RED, 5) + line(x - r, y + r, x + r, y - r, RED, 5)


class Fig:
    def __init__(self, w, h, total, title, desc, static):
        self.w, self.h, self.total, self.title, self.desc, self.static = w, h, total, title, desc, static
        self.body, self.css, self.base, self.play, self.n, self.says = [], [], [], [], 0, []

    def add(self, *raw):
        self.body += raw

    def _shown(self, t):
        """図の中の時刻を、画面での時刻にする。説明を読む時間が足りない段階は、その間をゆっくり動かす"""
        out = 0
        for k, (s, ls) in enumerate(self.says or [(0, [])]):
            e = self.says[k+1][0] if k + 1 < len(self.says) else self.total
            if t > s: out += (min(t, e) - s) * max(1, reading(''.join(ls)) / (e - s))
        return out

    def _pc(self, t):
        return f'{self._shown(t) / self._shown(self.total) * 100:.3f}'.rstrip('0').rstrip('.') + '%'

    def anim(self, inner, move=None, show=None, fill=None, ease='linear', add=True):
        """move = [(時刻, x, y)](間は動く)、show = [(始め, 終わり)]、fill = [(時刻, 色)](切り替え)"""
        i = f'e{self.n}'; self.n += 1
        tracks = []
        if move:
            tracks.append((ease, [(t, f'transform:translate({x:g}px,{y:g}px)') for t, x, y in move]))
        if show is not None:
            pts = [(0, 'opacity:0')]
            for s, e in merge(show):
                if s <= 0: pts = []
                pts += [(max(s, 0), 'opacity:1')] + ([(e, 'opacity:0')] if e < self.total else [])
            tracks.append(('step-end', pts))
        if fill:
            tracks.append(('step-end', [(t, f'fill:{c}') for t, c in fill]))
        names, base = [], []
        for k, (es, pts) in enumerate(tracks):
            if pts[0][0] > 0: pts = [(0, pts[0][1])] + pts
            base.append([v for t, v in pts if t <= self.static][-1])
            if pts[-1][0] < self.total: pts = pts + [(self.total, pts[-1][1])]
            keep = [p for j, p in enumerate(pts) if j in (0, len(pts) - 1) or p[1] != pts[j-1][1] or p[1] != pts[j+1][1]]
            if len({v for _, v in keep}) == 1: continue
            assert all(a[0] < b[0] for a, b in zip(keep, keep[1:])), keep
            self.css.append((f'{i}{"abc"[k]}', keep))
            names.append(f'{i}{"abc"[k]} @DUR@ {es} infinite')
        self.base.append(f'#{i}{{{";".join(base)}}}')
        if names: self.play.append(f'#{i}{{animation:{",".join(names)}}}')
        out = f'<g id="{i}">{inner}</g>'
        if add: self.body.append(out)
        return out

    def captions(self, y, items, h=60):
        """下の説明。items = [(始め, [行, 行])]。次の項目が始まるまで出す"""
        self.says = items
        self.add(box(10, y, self.w - 20, h, WARM, '#b45309', 1.5))
        for k, (t, ls) in enumerate(items):
            end = items[k+1][0] if k + 1 < len(items) else self.total
            y0 = y + h / 2 + 5.5 - (len(ls) - 1) * 11.5
            self.anim(''.join(text(24, y0 + 23 * j, s, 16) for j, s in enumerate(ls)), show=[(t, end)])
        # 今どのあたりかを示す線
        self.add(f'<rect x="10" y="{y+h+8}" width="{self.w-20}" height="4" fill="#e2e8ea"/>')
        i = f'e{self.n}'; self.n += 1
        self.css.append((i, [(0, 'transform:scaleX(0)'), (self.total, 'transform:scaleX(1)')]))
        self.play.append(f'#{i}{{animation:{i} @DUR@ linear infinite}}')
        self.add(f'<g transform="translate(10 0)"><rect id="{i}" y="{y+h+8}" width="{self.w-20}" height="4" fill="{SUB}"/></g>')

    def save(self, path):
        nl, dur = '\n', f'{self._shown(self.total):.4g}s'
        css = [f'@keyframes {n}{{' + ''.join(f'{self._pc(t)}{{{v}}}' for t, v in keep) + '}' for n, keep in self.css]
        s = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {self.w} {self.h}" width="{self.w}" height="{self.h}" role="img" aria-labelledby="t d">
<title id="t">{self.title}</title>
<desc id="d">{self.desc}</desc>
<style>{''.join(self.base)}
@media (prefers-reduced-motion:no-preference){{{''.join(self.play).replace('@DUR@', dur)}}}
{nl.join(css)}</style>
<rect width="100%" height="100%" fill="#ffffff"/>
<g font-family="{FONT}" font-size="15" fill="{INK}">
{text(self.w/2, 28, self.title, 18, 'middle', True)}
{nl.join(self.body)}
</g>
</svg>
'''
        open(path, 'w', encoding='utf-8').write(s)
        print(path.split('/')[-1], dur, len(s), [round(self._shown(t), 1) for t, _ in self.says])


def reading(s):
    """読むのに要る秒数。日本語は 1 秒に 7 文字、英数字はその倍の速さで数える"""
    return sum(0 if c == ' ' else .5 if c.isascii() else 1 for c in s) / 7


def merge(iv):
    out = []
    for s, e in sorted(iv):
        if e <= s: continue
        if out and s <= out[-1][1] + 1e-6: out[-1][1] = max(out[-1][1], e)
        else: out.append([s, e])
    return [tuple(x) for x in out]


def states(changes, total):
    """[(時刻, 値)] を {値: [(始め, 終わり)]} にする"""
    out = {}
    for k, (t, v) in enumerate(changes):
        out.setdefault(v, []).append((t, changes[k+1][0] if k + 1 < len(changes) else total))
    return out
