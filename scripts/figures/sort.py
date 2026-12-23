"""整列 4 種の動く SVG を作る。比較 1 回を同じ長さの 1 歩にそろえる。使い方: python3 sort.py texts のフォルダ"""
import itertools, random, sys
GR, OR, PU, GN = '#c3ced2', '#f59e0b', '#a78bfa', '#5cb8a7'  # 待ち、比較中、覚えている値、確定
LEAD, STEP, HOLD = 2.0, 1.1, 5.0

# 各歩 = (比較中の色 {値: 色}, 動いた後の並び, 確定した値, 見ている範囲 (l, r))
def bubble(a):
    a, done, out = a[:], set(), []
    for end in range(len(a) - 1, 0, -1):
        for j in range(end):
            c = {a[j]: OR, a[j+1]: OR}
            if a[j] > a[j+1]: a[j], a[j+1] = a[j+1], a[j]
            if j == end - 1: done.add(a[end])
            if j == end - 1 == 0: done.add(a[0])
            out.append((c, a[:], set(done), (0, end)))
    return out
def selection(a):
    a, done, out, n = a[:], set(), [], len(a)
    for i in range(n - 1):
        m = i
        for j in range(i + 1, n):
            c = {a[m]: PU, a[j]: OR}
            if a[j] < a[m]: m = j
            if j == n - 1:
                a[i], a[m] = a[m], a[i]; done.add(a[i])
                if i == n - 2: done.add(a[n-1])
            out.append((c, a[:], set(done), (i, n - 1)))
    return out
def insertion(a):
    a, out, n = a[:], [], len(a)
    for i in range(1, n):
        j = i
        while j > 0:
            c = {a[j]: PU, a[j-1]: OR}; go = a[j-1] > a[j]
            if go: a[j], a[j-1] = a[j-1], a[j]
            out.append((c, a[:], set(), (0, i)))
            if not go: break
            j -= 1
    c, b, _, r = out[-1]; out[-1] = (c, b, set(a), r)
    return out
def quick(a):
    a, done, out = a[:], set(), []
    def go(l, r):
        if l > r: return
        if l == r:
            done.add(a[l]); out and out[-1][2].add(a[l]); return
        p, i = a[r], l
        for j in range(l, r):
            c = {p: PU, a[j]: OR}
            if a[j] < p: a[i], a[j] = a[j], a[i]; i += 1
            if j == r - 1: a[i], a[r] = a[r], a[i]; done.add(p)
            out.append((c, a[:], set(done), (l, r)))
        go(l, i - 1); go(i + 1, r)
    go(0, len(a) - 1)
    return out
ALGOS = [
    ('バブルソート', '隣どうしを比べ、前が大きければ入れ替える', bubble),
    ('選択ソート', '残りの最小値を探し、範囲の先頭と入れ替える', selection),
    ('挿入ソート', '次の値を、整列済みの中の正しい位置へ入れる', insertion),
    ('クイックソート', '右端を基準値にし、小さい値を左に集めて分ける', quick)]

def pick():
    """平均的な回数(挿入 19.3、クイック 16.9)に近い並びを選ぶ。偏った例にしない"""
    rnd = random.Random(8); best = None
    for _ in range(4000):
        a = rnd.sample(range(1, 9), 8)
        s = abs(len(insertion(a)) - 19.3) + abs(len(quick(a)) - 16.9) + 2 * sum(v == i + 1 for i, v in enumerate(a))
        if best is None or s < best[0]: best = (s, a)
    return best[1]

DATA = pick()
runs = [(t, d, f(DATA)) for t, d, f in ALGOS]
for t, _, s in runs:
    assert s[-1][1] == sorted(DATA) and s[-1][2] == set(DATA), t
MAXN = max(len(s) for *_, s in runs)
TOTAL = LEAD + MAXN * STEP + HOLD
pc = lambda t: f'{t / TOTAL * 100:.3f}'.rstrip('0').rstrip('.') + '%'
css, body = [], []
PITCH, BW, BASE, PW, PH = 38, 32, 166, 335, 226

def keys(name, pts, ease):
    """pts = [(時刻, 宣言)]。同じ値が続くところは両端だけ残す"""
    pts = pts + [(TOTAL, pts[-1][1])]
    keep = [p for i, p in enumerate(pts) if i in (0, len(pts) - 1) or p[1] != pts[i-1][1] or p[1] != pts[i+1][1]]
    if len({p[1] for p in keep}) == 1: return ''
    css.append(f'@keyframes {name}{{' + ''.join(f'{pc(t)}{{{v}}}' for t, v in keep) + '}')
    return f'animation:{name} {TOTAL:g}s {ease} infinite'

rules = []
for k, (title, desc, steps) in enumerate(runs):
    ox, oy = 10 + (k % 2) * (PW + 10), 44 + (k // 2) * (PH + 10)
    n = len(steps); left = (PW - PITCH * 8 + PITCH - BW) / 2
    g = [f'<g transform="translate({ox} {oy})">',
         f'<rect width="{PW}" height="{PH}" rx="8" fill="#fff" stroke="#5a666b" stroke-width="1.5"/>',
         f'<text x="14" y="26" font-size="16" font-weight="bold">{title}</text>',
         f'<text x="{PW-14}" y="26" text-anchor="end">回</text><text x="{PW-66}" y="26" text-anchor="end">比較</text>']
    # 回数。縦に並べた数字を 1 行ずつ送る
    g.append(f'<g clip-path="url(#n)"><g id="c{k}" transform="translate(0 {-24*n})">' +
             ''.join(f'<text x="{PW-34}" y="{26+24*i}" text-anchor="end" font-size="17" font-weight="bold">{i}</text>' for i in range(n + 1)) + '</g></g>')
    pts = [(0, 'transform:translateY(0px)')] + [(LEAD + i * STEP, f'transform:translateY({-24*(i+1)}px)') for i in range(n)]
    rules.append(f'#c{k}{{{keys(f"c{k}", pts, "step-end")}}}')
    for v in range(1, 9):
        p, col = [(0, DATA.index(v) * PITCH)], [(0, GR)]
        prev_done = set(); cur = DATA.index(v)
        for i, (c, arr, done, _) in enumerate(steps):
            t = LEAD + i * STEP; x = arr.index(v)
            col.append((t, GN if v in prev_done else c.get(v, GR)))
            if v in done: col.append((t + STEP * .9, GN))
            p += [(t + STEP * .4, cur * PITCH), (t + STEP * .85, x * PITCH)]
            cur, prev_done = x, done
        h = 14 + v * 11
        a = keys(f'p{k}{v}', [(t, f'transform:translateX({x}px)') for t, x in p], 'ease-in-out')
        b = keys(f'f{k}{v}', [(t, f'fill:{c}') for t, c in col], 'step-end')
        rules += [f'#p{k}{v}{{{a}}}', f'#f{k}{v}{{{b}}}']
        g.append(f'<g id="p{k}{v}" transform="translate({cur*PITCH} 0)"><rect id="f{k}{v}" x="{left:g}" y="{BASE-h}" width="{BW}" height="{h}" rx="3" fill="{GN}"/>'
                 f'<text x="{left+BW/2:g}" y="{BASE-6}" text-anchor="middle" font-size="16" font-weight="bold">{v}</text></g>')
    # 見ている範囲の線。最後は消す
    q = [(0, 'transform:translateX(0px) scaleX(1);opacity:0')]
    for i, (_, _, _, (l, r)) in enumerate(steps):
        q.append((LEAD + i * STEP, f'transform:translateX({l*PITCH}px) scaleX({((r-l)*PITCH+BW)/100:g});opacity:1'))
    q.append((LEAD + n * STEP, 'transform:translateX(0px) scaleX(1);opacity:0'))
    rules.append(f'#r{k}{{{keys(f"r{k}", q, "step-end")}}}')
    g.append(f'<g transform="translate({left:g} 0)"><rect id="r{k}" y="{BASE+6}" width="100" height="5" fill="#1c2427" opacity="0"/></g>')
    e = keys(f'd{k}', [(0, 'opacity:0'), (LEAD + n * STEP, 'opacity:1')], 'step-end')
    rules.append(f'#d{k}{{{e}}}')
    g.append(f'<text x="14" y="{PH-20}" font-size="14">{desc}</text>')
    g.append(f'<text id="d{k}" x="14" y="50" font-weight="bold" fill="#0f766e">完了</text></g>')
    body += g
H = 44 + 2 * PH + 10 + 44
leg, x = [], 12
for c, s, w in [(OR, '比べている値', 122), (PU, '覚えている値(最小値、挿入する値、基準値)', 322), (GN, '位置が確定', 108), (None, '見ている範囲', 0)]:
    leg.append(f'<rect x="{x}" y="{H-27}" width="16" height="16" rx="3" fill="{c}"/>' if c else f'<rect x="{x}" y="{H-21}" width="18" height="5" fill="#1c2427"/>')
    leg.append(f'<text x="{x+23}" y="{H-14}" font-size="14">{s}</text>'); x += w
summary = '、'.join(f'{t} {len(s)} 回' for t, _, s in runs)
svg = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 700 {H}" width="700" height="{H}" role="img" aria-labelledby="t d">
<title id="t">整列の 4 つの方法の比較</title>
<desc id="d">{{{', '.join(map(str, DATA))}}} を昇順に並べる。比較の回数は、{summary}。</desc>
<style>@media (prefers-reduced-motion:no-preference){{{''.join(r for r in rules if not r.endswith('{}'))}}}
{chr(10).join(css)}</style>
<defs><clipPath id="n"><rect x="{PW-62}" y="8" width="32" height="24"/></clipPath></defs>
<rect width="100%" height="100%" fill="#ffffff"/>
<g font-family="'Hiragino Sans','Noto Sans JP','Yu Gothic','Meiryo',sans-serif" font-size="15" fill="#1c2427">
<text x="350" y="28" font-size="18" font-weight="bold" text-anchor="middle">同じデータを、同じ速さ(比較 1 回ずつ)で並べ替える</text>
{chr(10).join(body)}
{chr(10).join(leg)}
</g>
</svg>
'''
open(sys.argv[1] + '/fe/images/8-3-6-sort.svg', 'w').write(svg)
print(DATA, summary, f'{TOTAL:.1f}s', len(svg))
