"""深さ優先探索と幅優先探索。同じグラフを左右で同時にたどる"""
import sys
from anim import *
POS = dict(A=(167, 74), B=(92, 134), C=(243, 134), D=(45, 206), E=(139, 206), F=(243, 206), G=(300, 262))
EDGES = ['AB', 'AC', 'BD', 'BE', 'CF', 'EF', 'FG']
ADJ = {v: sorted({a + b for a, b in EDGES if 0} | {e.replace(v, '') for e in EDGES if v in e}) for v in POS}
LEAD, S, HOLD = 3, 3.5, 7

def dfs():
    """1 手 = 進む、または戻る。(今の頂点, 訪れた順, スタック, 説明, 通った辺)"""
    seen, stack, out = [], [], []
    def go(v, frm):
        seen.append(v); stack.append(v)
        out.append((v, seen[:], stack[:], f'{v} を訪れる', frm and ''.join(sorted(frm + v))))
        for w in ADJ[v]:
            if w not in seen:
                go(w, v)
                stack.pop()
                out.append((v, seen[:], stack[:], f'{w} の先に未訪問はない。{v} に戻る', None))
    go('A', None)
    return out

def bfs():
    seen, q, found, par, out = [], ['A'], {'A'}, {}, []
    out0 = q[:]
    while q:
        v = q.pop(0); seen.append(v)
        out.append((v, seen[:], q[:], f'先頭の {v} を取り出して訪れる', par.get(v)))
        new = [w for w in ADJ[v] if w not in found]
        for w in new: found.add(w); par[w] = ''.join(sorted(v + w))
        q += new
        out.append((v, seen[:], q[:], f'隣の {"、".join(new)} を後ろに入れる' if new else '新しい隣はない', None))
    return out0, out

D = dfs(); Q0, B = bfs()
N = max(len(D), len(B)); T = LEAD + N * S + HOLD
order = lambda s: ' → '.join(s[-1][1])
f = Fig(700, 520, T, '同じグラフを、2 つの方法でたどる',
        f'頂点 A から始め、隣はアルファベット順に選ぶ。深さ優先は {order(D)}、幅優先は {order(B)} の順に訪れる。', T - 1)
for k, (name, sub, run, init, lab) in enumerate([('深さ優先探索', '行けるところまで進み、行き止まりで戻る', D, [], 'スタック(右が一番上)'),
                                              ('幅優先探索', '近い頂点から順に広げる', B, Q0, 'キュー(左が先頭)')]):
    ox, oy = 10 + k * 345, 44
    g = [box(0, 0, 335, 432, '#fff', SUB, 1.5), text(14, 26, name, 16, bold=True), text(14, 48, sub, 14)]
    g += [line(*POS[e[0]], *POS[e[1]]) for e in EDGES]
    end = LEAD + len(run) * S
    when = lambda i: LEAD + i * S
    for i, (*_, e) in enumerate(run):
        if e: g.append(f.anim(line(*POS[e[0]], *POS[e[1]], TEAL, 6), show=[(when(i), T)], add=False))
    for v, (x, y) in POS.items():
        y0 = y
        col = [(0, PU if v in init else '#ffffff')]
        for i, (cur, seen, hold, _, _) in enumerate(run):
            col.append((when(i), OR if v == cur else GN if v in seen else PU if v in hold else '#ffffff'))
        col.append((end, GN))
        g.append(f.anim(f'<circle cx="{x}" cy="{y0}" r="19" stroke="{SUB}" stroke-width="2"/>', fill=col, add=False))
        g.append(text(x, y0 + 6, v, 16, 'middle', True))
    # スタックとキューの中身
    g.append(text(14, 312, lab, 14))
    g.append(line(14, 356, 236, 356, SUB, 2))
    slot = {}
    for i, l in enumerate([init] + [r[2] for r in run]):
        s, e = (0, LEAD) if i == 0 else (when(i - 1), when(i))
        for p, v in enumerate(l): slot.setdefault((p, v), []).append((s, e))
    for (p, v), iv in sorted(slot.items()):
        x = 16 + p * 36
        g.append(f.anim(box(x, 322, 32, 30, '#ede9fe', '#7c3aed', 1.5, 4) + text(x + 16, 343, v, 16, 'middle', True), show=iv, add=False))
    # 訪れた順
    g.append(text(14, 382, '訪れた順', 14))
    for p, v in enumerate(run[-1][1]):
        i = next(i for i, r in enumerate(run) if len(r[1]) > p)
        g.append(f.anim(text(86 + p * 34, 383, v, 17, 'middle', True), show=[(when(i), T)], add=False))
    g.append(line(0, 396, 335, 396, '#d5dcde', 1))
    says = [(0, 'A から始める')] + [(when(i), r[3]) for i, r in enumerate(run)] + [(end, '完了')]
    for s, iv in states(says, T).items(): g.append(f.anim(text(14, 420, s, 16, bold=True, fill=TEAL if s == '完了' else INK), show=iv, add=False))
    f.add(f'<g transform="translate({ox} {oy})">', *g, '</g>')
x = 12
for c, s, w in [(OR, '今いる頂点', 120), (GN, '訪れた頂点', 120), (PU, 'キューで順番を待つ頂点', 205), (TEAL, 'たどった辺', 0)]:
    f.add(f'<rect x="{x}" y="490" width="16" height="16" rx="3" fill="{c}"/>', text(x + 23, 503, s, 14)); x += w
f.save(sys.argv[1] + '/fe/images/8-3-4-graph-search.svg')
