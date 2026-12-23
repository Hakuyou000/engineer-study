"""ダイクストラ法。距離の表が更新され、小さい順に確定する"""
import sys
from anim import *
POS = dict(A=(50, 195), B=(200, 100), C=(200, 290), D=(355, 290), E=(420, 150))
W = {'AB': 7, 'AC': 2, 'BC': 3, 'CD': 8, 'BD': 1, 'BE': 6, 'DE': 2}
LEAD, S, HOLD = 5, 3.6, 8
w = lambda a, b: W.get(''.join(sorted(a + b)))
dist, prev, done, ev = {'A': 0}, {}, [], []
t = LEAD
while len(done) < len(POS):
    v = min((x for x in dist if x not in done), key=dist.get); done.append(v)
    say = 'A から A への距離は 0 です。まず A を確定します。' if v == 'A' else f'まだ確定していない中で、距離が最小の {v}({dist[v]})を確定します。'
    ev.append((t, 'fix', v, None, dict(dist), dict(prev), [say])); t += S
    for u in sorted(POS):
        if u in done or not w(v, u): continue
        n = dist[v] + w(v, u); old = dist.get(u)
        calc = f'{v} を通って {u} へ行くと、{dist[v]} + {w(v, u)} = {n} です。'
        if old is None or n < old:
            dist[u], prev[u] = n, v
            tail = f'{u} の距離を {n} にします。' if old is None else f'今の {old} より短いので、{n} に更新します。'
        else: tail = f'今の {old} のほうが短いので、更新しません。'
        ev.append((t, 'edge', v, u, dict(dist), dict(prev), [calc, tail])); t += S
T = t + HOLD
assert dist == dict(A=0, C=2, B=5, D=6, E=8)
f = Fig(700, 450, T, 'ダイクストラ法: 近い頂点から順に、最短の距離が確定する', '頂点 A からの最短の距離を求める。確定する順は A(0)、C(2)、B(5)、D(6)、E(8)。B は 7 から 5 に、D は 10 から 6 に、E は 11 から 8 に更新される。', T - 1)
for e in W: f.add(line(*POS[e[0]], *POS[e[1]]))
for e in W:
    f.anim(line(*POS[e[0]], *POS[e[1]], OR, 8), show=[(s, s + S) for s, k, a, b, *_ in ev if k == 'edge' and ''.join(sorted(a + b)) == e])
for u, p in prev.items(): f.anim(line(*POS[p], *POS[u], TEAL, 7), show=[(t, T)])
for e, c in W.items():
    x, y = [(POS[e[0]][i] + POS[e[1]][i]) / 2 for i in (0, 1)]
    f.add(f'<circle cx="{x}" cy="{y}" r="13" fill="#fff"/>', text(x, y + 6, c, 17, 'middle', True))
fixed = {v: s for s, k, v, *_ in ev if k == 'fix'}
for v, (x, y) in POS.items():
    cur = [(0, '#ffffff'), (fixed[v], GN)]
    f.anim(f'<circle cx="{x}" cy="{y}" r="22" stroke="{SUB}" stroke-width="2"/>', fill=cur)
    f.add(text(x, y + 6, v, 17, 'middle', True))
f.add(text(478, 72, '頂点', 14), text(536, 72, 'A からの距離', 14), text(636, 72, '直前', 14))
for i, v in enumerate(sorted(POS)):
    y = 82 + i * 48
    f.anim(f'<rect x="466" y="{y}" width="224" height="42" rx="6"/>', fill=[(0, PALE), (fixed[v], '#cfe9e3')])
    f.add(text(488, y + 27, v, 18, 'middle', True))
    ch = [(0, ('0' if v == 'A' else '∞', '-'))]
    for s, k, a, b, d, p, _ in ev:
        val = (str(d.get(v, '∞')), p.get(v, '-'))
        if val != ch[-1][1]: ch.append((s, val))
    for (d, p), iv in states(ch, T).items():
        f.anim(text(560, y + 28, d, 20, 'middle', True) + text(652, y + 27, p, 16, 'middle'), show=iv)
    f.anim(f'<rect x="466" y="{y}" width="224" height="42" rx="6" fill="none" stroke="{OR}" stroke-width="4"/>', show=[(s, s + S) for s, k, a, b, *_ in ev if k == 'edge' and b == v])
    f.anim(text(594, y + 27, '確定', 14, bold=True, fill=TEAL), show=[(fixed[v], T)])
f.captions(340, [(0, ['A から各頂点への最短の距離を求めます。辺の数字は重み(距離)です。', '最初は、A が 0、ほかは ∞(まだ分からない)です。'])] + [(s, c) for s, *_, c in ev]
           + [(t, ['すべて確定しました。緑の線が、A からの最短経路です。', '例: A から E は、A → C → B → D → E で 8 です。'])])
f.add(f'<rect x="12" y="426" width="16" height="16" rx="3" fill="{GN}"/>', text(35, 439, '距離が確定した頂点', 14), f'<rect x="190" y="426" width="16" height="16" rx="3" fill="{OR}"/>', text(213, 439, '今調べている辺', 14))
f.save(sys.argv[1] + '/fe/images/5-3-dijkstra.svg')
