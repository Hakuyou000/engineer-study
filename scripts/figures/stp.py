"""ブロードキャストストームと、STP がポートを止めて収まるまで"""
import sys
from anim import *
P = {1: (350, 95), 2: (170, 270), 3: (530, 270)}
HOP, TB, TF, TO, T = 1.5, 23, 36, 38.5, 48   # 1 区間の時間、ブロック、リンクの障害、ブロックの解除、全体
MARK = (446, 270)
f = Fig(700, 520, T, 'ループで回り続けるフレームと、STP の働き', 'スイッチ 3 台の三角形。STP がないと、ブロードキャストが 2 方向に回り続け、送るたびに増える。STP が SW3 のポートを 1 つブロックすると止まる。SW1 と SW3 の間が切れると、ブロックを解いて迂回する。', 29)
for a, b in [(1, 2), (2, 3)]: f.add(line(*P[a], *P[b], SUB, 3))
f.anim(line(*P[1], *P[3], SUB, 3), show=[(0, TF)])
f.anim(line(*P[1], *P[3], '#e3b7a5', 3, ' stroke-dasharray="7 7"') + cross(440, 182), show=[(TF, T)])
f.add(line(170, 270, 170, 350, SUB, 3), line(530, 270, 530, 350, SUB, 3))
born, died, got = [], [], []
def off(a, b):
    """向きごとに線の片側へ寄せる"""
    dx, dy = P[b][0] - P[a][0], P[b][1] - P[a][1]; l = (dx * dx + dy * dy) ** .5
    return -dy / l * 7, dx / l * 7
def frame(n, t0, ring):
    t, i, pts = t0, 0, []
    dead = None
    while t < T:
        a, b = ring[i % 3], ring[(i + 1) % 3]
        blocked = lambda x: TB <= x < TO
        cut = lambda x: x >= TF
        if a == 3 and b == 2 and blocked(t): dead = t; break
        if {a, b} == {1, 3} and cut(t): dead = t; break
        ox, oy = off(a, b)
        pts.append((t + .02, P[a][0] + ox, P[a][1] + oy))
        if a == 2 and b == 3 and blocked(t + HOP):
            k = (MARK[0] - 8 - P[2][0]) / (P[3][0] - P[2][0])
            pts.append((t + HOP * k, MARK[0] - 8 + ox, P[2][1] + oy)); dead = t + HOP * k + .3; break
        t += HOP; i += 1
        if b == 3: got.append(t)
        pts.append((t, P[b][0] + ox, P[b][1] + oy))
        if b == 1 and cut(t): dead = t; break
        if t > TO and b == 3: dead = t; break   # 障害の後は輪がなく、末端で終わる
    assert dead, (n, ring)
    born.append(t0); died.append(dead)
    f.anim(f'<circle r="12" fill="{OR}" stroke="{INK}" stroke-width="1.5"/>' + text(0, 5, n, 14, 'middle', True), move=pts, show=[(t0, dead)])
SEND = [4.5, 11, 17.5, 30, 40]
for n, t in enumerate(SEND, 1):
    f.anim(f'<circle r="12" fill="{OR}" stroke="{INK}" stroke-width="1.5"/>' + text(0, 5, n, 14, 'middle', True), move=[(t, 170, 345), (t + .8, 170, 270)], show=[(t, t + .8)])
    for ring in ([2, 1, 3], [2, 3, 1]): frame(n, t + .8, ring)
f.anim(cross(*MARK, 10), show=[(TB, TO)])
f.anim(text(424, 306, 'ブロック', 15, 'middle', True, RED), show=[(TB, TO)])
f.anim(text(424, 306, '開いた', 15, 'middle', True, TEAL), show=[(TO, T)])
for k, (x, y) in P.items(): f.add(box(x - 58, y - 26, 116, 52, '#e1efec' if k == 1 else PALE, TEAL if k == 1 else SUB), text(x, y + 6, f'SW{k}', 17, 'middle', True))
for x, s in [(170, 'PC1'), (530, 'PC2')]: f.add(box(x - 40, 346, 80, 34, '#fff'), text(x, 369, s, 16, 'middle', True))
f.anim(text(350, 62, 'ルートブリッジ', 14, 'middle', True, TEAL), show=[(TB, T)])
for on, iv in [('STP なし', [(0, TB)]), ('STP あり', [(TB, T)])]:
    f.anim(box(14, 48, 112, 36, '#fde8df' if on == 'STP なし' else '#cfe9e3', RED if on == 'STP なし' else TEAL, 2) + text(70, 72, on, 16, 'middle', True), show=iv)
def count(x, y, label, ch):
    f.add(text(x, y, label, 14))
    for v, iv in states(ch, T).items(): f.anim(text(x + 190, y + 2, v, 22, 'end', True), show=iv)
n, ch = 0, [(0, 0)]
for t, d in sorted([(t, 1) for t in born] + [(t, -1) for t in died]):
    n += d; ch = ch[:-1] + [(t, n)] if abs(ch[-1][0] - t) < 1e-6 else ch + [(t, n)]
print('回る数', [(round(t, 1), v) for t, v in ch])
count(490, 66, 'スイッチ間のフレーム', ch)
n, ch = 0, [(0, 0)]
for t in sorted(got + [29.2, 40]):
    n = 0 if t in (29.2, 40) else n + 1
    ch = ch[:-1] + [(t, n)] if abs(ch[-1][0] - t) < 1e-6 else ch + [(t, n)]
print('PC2', [(round(t, 1), v) for t, v in ch])
count(490, 96, 'PC2 に届いた数', ch)
f.captions(396, [
    (0, ['スイッチ 3 台を三角形につなぐと、道が輪になります(ループ)。', 'PC1 がブロードキャストを送ります。数字は、何回目に送ったものかです。']),
    (5.3, ['スイッチは、受け取ったポート以外のすべてのポートに送ります(フラッディング)。', 'フレームは 2 方向に分かれ、輪を回り続けます。PC2 には何度も届きます。']),
    (11.8, ['イーサネットのフレームには TTL がないので、いつまでも消えません。', '送るたびに回る数が増えます。これがブロードキャストストームです。']),
    (TB, ['STP が SW3 のポートを 1 つブロックすると、輪が切れます。', '回っていたフレームは、そこで止まります。']),
    (29.2, ['数を 0 に戻して、もう一度送ります。PC2 には、SW1 を通って 1 回だけ届きます。', 'SW2 から直接来たフレームは、ブロックしたポートで捨てられます。']),
    (TF, ['SW1 と SW3 の間が切れました。', 'STP は、ブロックしていたポートを開けて、別の道に切り替えます。']),
    (40, ['数を 0 に戻して、もう一度送ります。SW2 から SW3 へ直接届きます。', '冗長なリンクを残したまま、ループを防げます。'])])
f.add(text(12, 490, 'スイッチの間のフレームだけを描いています。PC に向かうフレームは、数だけを示しています。', 14),
      text(12, 511, '時間は短縮しています。実際の切り替えは、STP で 30〜50 秒、RSTP で数秒以内です。', 14))
f.save(sys.argv[1] + '/ccna/images/2-5-1-stp-loop.svg')
