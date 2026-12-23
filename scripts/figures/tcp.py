"""TCP のウィンドウ制御と再送。番号はバイト単位でなく、セグメントの番号で示す"""
import sys
from anim import *
T, HOP = 48, 1.6
X0, P, W, YS, YR = 92, 48, 40, 84, 270
cx = lambda n: X0 + (n - 1) * P
f = Fig(700, 490, T, 'TCP のウィンドウ制御と再送', 'ウィンドウ 4 で 1〜4 を続けて送る。受信側の都合でウィンドウが 2 に減ると 5、6 だけを送る。4 に戻って 7〜10 を送り、9 が失われる。ACK は「次は 9」のまま進まず、タイムアウトで 9 だけを再送し、「次は 11」が返る。', T - 1)
f.add(text(12, YS + 26, '送信側', 16, bold=True), text(12, YR + 26, '受信側', 16, bold=True))
f.add(line(cx(1), 190, 672, 190, '#d5dcde', 1.5, ' stroke-dasharray="4 6"'), text(12, 195, '通信路', 14))
SENDS = [(4, 1), (4.6, 2), (5.2, 3), (5.8, 4), (15.5, 5), (16.1, 6), (22.5, 7), (23.1, 8), (23.7, 9), (24.3, 10), (36.5, 9)]
ACKS = [(9.5, 5, 2, '次は 5'), (18.5, 7, 4, '次は 7'), (25.1, 9, 4, '次は 9'), (28.2, 9, 4, '次は 9'), (39.5, 11, 4, '次は 11')]
LOST = 23.7
acked = {n: min(t + HOP for t, a, *_ in ACKS if a > n) for n in range(1, 11)}
first = {}
for t, n in SENDS: first.setdefault(n, t)
arrive = {n: t + HOP for t, n in SENDS if t != LOST}
seg = lambda n: text(W / 2, 26, n, 16, 'middle', True)
for n in range(1, 11):
    f.anim(f'<rect x="{cx(n)}" y="{YS}" width="{W}" height="38" rx="5" stroke="{SUB}" stroke-width="1.5"/>', fill=[(0, '#ffffff'), (first[n], OR), (acked[n], GN)])
    f.add(f'<g transform="translate({cx(n)} {YS})">{seg(n)}</g>')
    f.add(f'<rect x="{cx(n)}" y="{YR}" width="{W}" height="38" rx="5" fill="#fff" stroke="{SUB}" stroke-width="1.5" stroke-dasharray="4 4"/>')
    f.anim(f'<g transform="translate({cx(n)} {YR})"><rect width="{W}" height="38" rx="5" fill="{GN}" stroke="{SUB}" stroke-width="1.5"/>{seg(n)}</g>', show=[(arrive[n], T)])
for t, n in SENDS:
    lost = t == LOST
    y1 = 184 if lost else YR
    e = t + (HOP * (y1 - YS) / (YR - YS))
    f.anim(f'<rect width="{W}" height="38" rx="5" fill="{OR}" stroke="{INK}" stroke-width="1.5"/>{seg(n)}', move=[(t, cx(n), YS), (e, cx(n), y1)], show=[(t, e)])
    if lost: f.anim(cross(cx(n) + W / 2, 200) + text(cx(n) + W / 2 - 18, 232, '失われた', 15, 'end', True, RED), show=[(e, 26)])
for t, n, w, s in ACKS:
    x = min(cx(n) - 32, 588)
    f.anim(box(0, 0, 104, 42, '#e1efec', TEAL, 2, 6) + text(52, 18, f'ACK {s}', 14, 'middle', True) + text(52, 35, f'窓 {w}', 14, 'middle'), move=[(t, x, YR - 46), (t + HOP, x, YS + 42)], show=[(t, t + HOP)])
# ウィンドウの枠
win = [(0, 1, 4), (9.5 + HOP, 5, 2), (18.5 + HOP, 7, 4), (25.1 + HOP, 9, 4)]
for w in (4, 2):
    show = [(t, win[i+1][0] if i + 1 < len(win) else 39.5 + HOP) for i, (t, b, ww) in enumerate(win) if ww == w]
    mv = []
    for t, b, ww in win:
        mv += [(max(t - .01, 0), mv[-1][1], 0)] if mv else []
        mv.append((t + .01 if t else 0, cx(b) - 5, 0))
    f.anim(f'<rect y="{YS-8}" width="{w*P+2}" height="54" rx="8" fill="none" stroke="#7c3aed" stroke-width="4"/>' + text((w * P + 2) / 2, YS - 15, f'ウィンドウ {w}', 15, 'middle', True, '#6d28d9'), move=mv, show=show)
# 再送タイマー
f.anim(text(cx(9) + W / 2, 150, '9 の ACK を待つ', 14, 'middle', True, RED) + f'<rect x="{cx(9)-40}" y="158" width="120" height="10" rx="5" fill="#f3d9cd"/>', show=[(31, 36.5)])
f.anim(f'<circle r="8" fill="{RED}"/>', move=[(31, cx(9) - 36, 163), (36.3, cx(9) + 76, 163)], show=[(31, 36.5)])
f.captions(330, [
    (0, ['受信側は、受け取れる量(ウィンドウサイズ)を伝えます。今は 4 個です。', '送信側は、その分だけ、ACK を待たずに続けて送れます。']),
    (4, ['1 から 4 を続けて送ります。1 個ずつ ACK を待つより、速く送れます。']),
    (9.5, ['受信側は、「次は 5」という ACK を返します。4 まで届いたという意味です。', '処理が追いつかないので、ウィンドウ(窓)を 2 に減らして伝えます。']),
    (15.5, ['ウィンドウが 2 なので、送れるのは 5 と 6 だけです。']),
    (18.5, ['受信側に余裕が戻り、ウィンドウを 4 にして返しました。', '枠は右へずれて、次は 7 から 10 を送れます。']),
    (22.5, ['7 から 10 を送りました。しかし、9 が途中で失われました。']),
    (25.1, ['受信側は、8 まで届いたので「次は 9」と返します。', '10 が届いても、9 が抜けているので、同じ「次は 9」を返します。']),
    (31, ['9 の ACK が来ないまま時間が過ぎると(タイムアウト)、', '送信側は、9 が届かなかったと判断します。']),
    (36.5, ['9 だけを送り直します(再送)。']),
    (39.5, ['10 は先に届いていたので、9 が埋まると、一度に「次は 11」まで進みます。', '失われても、確認応答と再送で、すべて届きます。'])])
x = 12
for c, s, w in [('#ffffff', 'まだ送っていない', 160), (OR, '送って、ACK を待っている', 218), (GN, '届いた(送信側では、ACK で確認済み)', 0)]:
    f.add(f'<rect x="{x}" y="412" width="16" height="16" rx="3" fill="{c}" stroke="{SUB}"/>', text(x + 23, 425, s, 14)); x += w
f.add(text(12, 454, '実際の番号とウィンドウサイズはバイト単位です。図では、データのかたまり 1 個を 1 と数えます。', 14),
      text(12, 476, '輻輳制御と、高速再送(同じ ACK が 3 回重なると、すぐに再送する)は、省いています。', 14))
f.save(sys.argv[1] + '/sc/images/5-3-15-tcp-window.svg')
