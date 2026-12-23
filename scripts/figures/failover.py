"""仮想 IP の引き継ぎ。HSRP(プリエンプトは既定で無効)と keepalived(VRRP。既定で有効)"""
import sys
from anim import *
X = dict(pc=70, sw=215, r=420, net=630); YM, Y1, Y2 = 180, 100, 260
T, FAIL, SWITCH, BACK = 44, 9, 17, 28

def make(path, title, desc, pc, r1, r2, net, vip, prio, act, stb, pr1, pr2, hello, both, garp, preempt, caps):
    """both = 待機側も合図を送る(HSRP)。garp = 通信が新しい機器へ向かい始めるまでの時間"""
    f = Fig(700, 450, T, title, desc, 24)
    take = BACK + 6 if preempt else None        # 元の機器が取り戻す時刻
    f.add(line(X['pc'], YM, X['sw'], YM), line(X['sw'], YM, X['r'], Y1), line(X['sw'], YM, X['r'], Y2), line(X['r'], Y1, X['net'], YM), line(X['r'], Y2, X['net'], YM))
    f.add(line(X['r'], Y1, X['r'], Y2, '#a9b5b9', 2, ' stroke-dasharray="5 5"'))
    owner = lambda t: 1 if t < SWITCH else (1 if take and t >= take else 2)
    up1 = lambda t: not FAIL - 1.2 < t < BACK
    # 見張りの合図
    t = .5
    while t < T - 1.5:
        for n, a, b in [(1, Y1, Y2), (2, Y2, Y1)]:
            if (n == 1 and not up1(t)) or not (both or owner(t) == n == owner(t + 1.2)): continue
            if n == 2 and not both and t < SWITCH: continue
            dx = (7 if n == 1 else -7) if both else 0
            f.anim(f'<circle r="7" fill="{PU}" stroke="{INK}" stroke-width="1.2"/>', move=[(t, X['r'] + dx, a), (t + 1.2, X['r'] + dx, b)], show=[(t, t + 1.2)])
        t += 2
    f.add(text(X['r'] + 14, YM - 4, hello, 14), text(X['r'] + 14, YM + 15, '(見張りの合図)', 14))
    # 通信。0.6 + 1.0 + 1.0 秒で相手まで届く
    t = 1
    while t < T - 3:
        atsw = t + .6
        know = atsw if both else t      # HSRP はスイッチが、VRRP は送る側が、新しい宛先を知ってから変わる
        o = 1 if know < SWITCH + garp or (take and know >= take + garp) else 2
        if take and o == 2 and atsw + 1 >= take: t += 1.4; continue
        y = Y1 if o == 1 else Y2
        dead = o == 1 and FAIL <= atsw + 1 < BACK
        pts = [(t, X['pc'], YM), (atsw, X['sw'], YM), (atsw + 1, X['r'], y)]
        end = atsw + 1
        if dead:
            pts[-1] = (atsw + .7, X['r'] - 66, y + 26); end = atsw + .7
            f.anim(cross(X['r'] - 72, y + 30, 8), show=[(end, end + .7)])
        else: pts.append((atsw + 2, X['net'], YM)); end = atsw + 2
        f.anim(f'<rect x="-10" y="-7" width="20" height="14" rx="3" fill="{OR}" stroke="{INK}" stroke-width="1.2"/>', move=pts, show=[(t, end)])
        t += 1.4
    # 切り替わりを知らせる Gratuitous ARP
    for s, y in [(SWITCH, Y2)] + ([(take, Y1)] if take else []):
        go = [(s, X['r'], y), (s + 1.6, X['sw'], YM)] + ([] if both else [(s + 2.4, X['pc'], YM)])
        f.anim(f'<circle r="9" fill="{TEAL}"/>', move=go, show=[(s, go[-1][0])])
        f.anim(text(286, 250 if y == Y2 else 118, 'Gratuitous ARP', 14, 'end', True, TEAL), show=[(s, go[-1][0] + .6)])
    f.add(box(X['pc'] - 44, YM - 22, 88, 44, '#fff'), text(X['pc'], YM + 6, pc, 16, 'middle', True), box(X['sw'] - 34, YM - 22, 68, 44, '#fff'), text(X['sw'], YM + 6, 'SW', 16, 'middle', True),
          box(X['net'] - 56, YM - 22, 112, 44, '#fff'), text(X['net'], YM + 6, net, 16, 'middle', True))
    st = {Y1: [(0, act), (FAIL, '停止'), (BACK, stb)] + ([(take, act)] if take else []), Y2: [(0, stb), (SWITCH, act)] + ([(take, stb)] if take else [])}
    colr = {act: '#a9d8cd', stb: PALE, '停止': '#e9c3b3'}
    for y, n, pr in [(Y1, r1, pr1), (Y2, r2, pr2)]:
        f.anim(f'<rect x="{X["r"]-62}" y="{y-32}" width="124" height="60" rx="8" stroke="{SUB}" stroke-width="2"/>', fill=[(t, colr[s]) for t, s in st[y]])
        f.add(text(X['r'], y - 9, n, 17, 'middle', True))
        for s, iv in states(st[y], T).items(): f.anim(text(X['r'], y + 15, s, 16, 'middle', True, RED if s == '停止' else INK), show=iv)
        f.add(text(X['r'] + 72, y + (-16 if y == Y1 else 26), f'{prio} {pr}', 14))
    for y, iv in [(Y1 - 60, [(0, FAIL)] + ([(take, T)] if take else [])), (Y2 + 36, [(SWITCH, take or T)])]:
        f.anim(box(356, y, 128, 24, '#ede9fe', '#7c3aed', 2, 12) + text(420, y + 17, f'{vip} を担当', 14, 'middle', True), show=iv)
    f.captions(340, caps(take), 60)
    f.add(f'<rect x="12" y="422" width="20" height="14" rx="3" fill="{OR}" stroke="{INK}" stroke-width="1.2"/>', text(40, 434, f'{pc} からの通信', 14), f'<circle cx="222" cy="429" r="7" fill="{PU}" stroke="{INK}" stroke-width="1.2"/>', text(236, 434, f'{hello}(動いている知らせ)', 14), text(688, 434, '時間は短縮しています', 14, 'end'))
    f.save(sys.argv[1] + path)

make('/ccna/images/3-4-hsrp-failover.svg', 'HSRP の切り替わり', 'R1 が Active、R2 が Standby。R1 が止まると、R2 は Hello が 10 秒届かないことで気づき、Active になって仮想 IP を引き継ぐ。R1 が復旧しても、preempt がなければ R1 は Standby のまま。',
     'PC', 'R1', 'R2', '外部', '仮想 IP', 'プライオリティ', 'Active', 'Standby', 110, 100, 'Hello', True, 1.6, False, lambda _: [
         (0, ['R1 が Active です。PC は、仮想 IP をデフォルトゲートウェイにしています。', 'R1 と R2 は、3 秒ごとに Hello を送り合います。']),
         (FAIL, ['R1 が止まりました。PC からの通信は、外に出られません。', 'R2 は、R1 の Hello が 10 秒(Hold タイム)届かないと、止まったと判断します。']),
         (SWITCH, ['R2 が Active になり、仮想 IP と仮想 MAC を引き継ぎます。', 'Gratuitous ARP で、スイッチに新しい場所を知らせます。']),
         (SWITCH + 5.5, ['通信は R2 を通ります。PC の設定は、変えていません。']),
         (BACK, ['R1 が復旧しました。プライオリティは R1 のほうが高いですが、', 'HSRP のプリエンプトは既定で無効なので、R1 は Standby のままです。']),
         (BACK + 8, ['R1 に standby 1 preempt を設定しておくと、', '復旧した R1 が Active を取り戻します。'])])
make('/linuc3ps/images/5-1-2-keepalived-failover.svg', 'keepalived の切り替わり', 'lb1 が MASTER、lb2 が BACKUP。lb1 が止まると、lb2 は広告が約 3 秒届かないことで気づき、MASTER になって VIP を引き継ぐ。lb1 が復帰すると、優先度が高いので VIP を取り戻す。',
     'client', 'lb1', 'lb2', 'web', 'VIP', '優先度', 'MASTER', 'BACKUP', 100, 90, '広告', False, 2.4, True, lambda k: [
         (0, ['lb1 が MASTER で、VIP(仮想 IP アドレス)を持っています。', 'lb1 は、1 秒ごとに VRRP の広告を送ります(advert_int 1)。']),
         (FAIL, ['lb1 が故障で突然止まりました。client からの通信は、届きません。', 'lb2 は、広告が約 3 秒続けて届かないと、止まったと判断します。']),
         (SWITCH, ['lb2 が MASTER になり、VIP を引き継ぎます。Gratuitous ARP で、', 'VIP の MAC アドレスが変わったことを、周りの機器(client など)に知らせます。']),
         (SWITCH + 5.5, ['通信は lb2 を通ります。client は、同じ VIP を使い続けます。']),
         (BACK, ['lb1 が復帰しました。', '優先度は、lb1 が 100、lb2 が 90 です。']),
         (k, ['VRRP のプリエンプトは既定で有効なので、lb1 が MASTER に戻ります。', '戻したくないときは、nopreempt を書き、両方の state を BACKUP にします。'])])
