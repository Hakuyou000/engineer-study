"""ライブマイグレーション(プリコピー)。書き換わったページだけを送り直し、最後に一瞬止める"""
import sys
from anim import *
T = 46
f = Fig(700, 540, T, 'ライブマイグレーションの流れ', 'VM を host1 で動かしたまま、メモリを host2 へ送る。送る間に書き換わったページだけを送り直す。残りが少なくなったら VM を一瞬止め、残りと CPU の状態を送り、host2 で再開する。', T - 1)
OLD, NEW = 20, 390
pg = lambda ox, i: (ox + 109 + i % 4 * 36, 176 + i // 4 * 30)
R1, STG, HOP = 5, .55, 1.2
send = {i: [R1 + i * STG] for i in range(16)}                       # 1 回目: 全部
D1 = {2: 8.5, 5: 10.3, 9: 11.8, 0: 13.2, 7: 14.3}                   # 送った後に書き換わる
for k, i in enumerate(sorted(D1)): send[i].append(18.5 + k * .9)    # 2 回目: 差分
D2 = {0: 21.5, 5: 23.3}
STOP, GO = 28, 34
for k, i in enumerate(D2): send[i].append(29 + k * .8)              # 最後: 止めてから
for i in D1: assert D1[i] > send[i][0]
for i in D2: assert D2[i] > send[i][1]
# クライアントと共有ストレージ
f.add(line(350, 76, 160, 112, SUB, 2), line(350, 76, 540, 112, SUB, 2), line(180, 346, 300, 384, SUB, 2), line(520, 346, 400, 384, SUB, 2))
t = .5
while t < T - 1.5:
    if not (STOP - 1 < t < GO):
        x = 160 if t < STOP else 540
        f.anim(f'<rect x="-10" y="-7" width="20" height="14" rx="3" fill="{INK}"/>', move=[(t, 350, 76), (t + 1, x, 112)], show=[(t, t + 1)])
    t += 1.3
f.add(box(290, 44, 120, 34, '#fff'), text(350, 67, 'client', 16, 'middle', True))
f.anim(text(424, 67, '応答を待つ', 15, bold=True, fill=RED), show=[(STOP, GO)])
f.add(box(250, 384, 200, 34, '#fff'), text(350, 407, '共有ストレージ(ディスク)', 14, 'middle'))
for ox, n in [(OLD, 'host1'), (NEW, 'host2')]:
    f.add(box(ox, 112, 290, 234, PALE), text(ox + 14, 136, n, 17, bold=True))
run = [(OLD, [(0, '動作中'), (STOP, '一時停止'), (GO, '')]), (NEW, [(0, ''), (R1, '受け取り中'), (GO, '動作中')])]
for ox, st in run:
    here = [(s, st[k+1][0] if k + 1 < len(st) else T) for k, (s, v) in enumerate(st) if v]
    f.anim(box(ox + 78, 122, 200, 212, '#fff'), show=here)
    for v, iv in states(st, T).items():
        if v: f.anim(text(ox + 178, 148, f'VM {v}', 16, 'middle', True, RED if v == '一時停止' else TEAL if v == '動作中' else INK), show=iv)
    f.anim(text(ox + 178, 166, 'メモリ', 14, 'middle'), show=here)
f.anim(text(OLD + 178, 230, '(移し終えた)', 15, 'middle', fill=SUB), show=[(GO, T)])
for i in range(16):
    x, y = pg(OLD, i); dirty = [d[i] for d in (D1, D2) if i in d]
    col = [(0, '#8fb8d8')]
    for k, d in enumerate(dirty): col += [(d, OR), (send[i][k+1], '#8fb8d8')]
    f.anim(f.anim(f'<rect x="{x}" y="{y}" width="30" height="24" rx="3" stroke="{SUB}"/>', fill=col, add=False), show=[(0, GO)])
    x2, y2 = pg(NEW, i)
    f.anim(f'<rect x="{x2}" y="{y2}" width="30" height="24" rx="3" fill="#fff" stroke="{SUB}" stroke-dasharray="3 3"/>', show=[(R1, T)])
    col = [(0, '#8fb8d8')]
    for k, d in enumerate(dirty): col += [(max(d, send[i][k] + HOP), OR), (send[i][k+1] + HOP, '#8fb8d8')]
    f.anim(f.anim(f'<rect x="{x2}" y="{y2}" width="30" height="24" rx="3" stroke="{SUB}"/>', fill=col, add=False), show=[(send[i][0] + HOP, T)])
for i in range(16):
    for s in send[i]: f.anim(f'<rect width="30" height="24" rx="3" fill="#8fb8d8" stroke="{INK}" stroke-width="1.5"/>', move=[(s, *pg(OLD, i)), (s + HOP, *pg(NEW, i))], show=[(s, s + HOP)])
f.anim(box(0, 0, 120, 26, '#ede9fe', '#7c3aed', 2, 13) + text(60, 18, 'CPU の状態', 14, 'middle', True), move=[(31, OLD + 118, 302), (32.8, NEW + 118, 302)], show=[(29, GO)])
f.captions(430, [
    (0, ['VM は host1 で動き、client に応答しています。', 'ディスクは、両方のホストから見える共有ストレージにあります。']),
    (R1, ['VM を動かしたまま、メモリの全部のページを host2 へ送ります。', '送った後にも、VM はメモリを書き換えます(オレンジのページ)。']),
    (17.5, ['書き換わったページだけを、送り直します。', 'その間にもまた書き換わりますが、残りは少なくなっていきます。']),
    (STOP, ['残りが少なくなったら、VM を止めます。残りのページと CPU の状態を送ります。', '実際に止まるのは、数十〜数百ミリ秒の程度です(図では長く見せています)。']),
    (GO, ['host2 で VM を再開します。通信も host2 に切り替わります。', 'client から見ると、ごく短く待っただけで、VM は動き続けています。'])])
f.add(f'<rect x="12" y="513" width="16" height="16" rx="3" fill="#8fb8d8"/>', text(35, 526, 'メモリのページ', 14), f'<rect x="160" y="513" width="16" height="16" rx="3" fill="{OR}"/>', text(183, 526, '送った後に書き換わったページ(送り直しが要る)', 14))
f.save(sys.argv[1] + '/linuc3ps/images/1-4-4-live-migration.svg')
