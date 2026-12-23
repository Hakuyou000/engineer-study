"""vi の操作。左に画面、右に押したキーと今のモード"""
import sys
from anim import *
CW, LH, X0, Y0, ROWS = 11, 26, 30, 82, 8
C, I, E = 'コマンドモード', '挿入モード', 'ex モード'
L = ['apple', 'banana', 'cherry', 'orange']
ev = []   # (長さ, キー, モード, 行, カーソル(行, 桁), 最下行, 説明)
def s(d, key, mode, lines, cur, bottom, *say): ev.append((d, key, mode, lines and list(lines), cur, bottom, list(say)))
s(4.5, '', C, L, (0, 0), '"list.txt"', 'vi list.txt で開きました。起動したときは、コマンドモードです。', '押したキーは、文字ではなく命令として扱われます。')
s(3.5, 'j', C, L, (1, 0), '', 'j で、カーソルが 1 行下へ動きます。')
A = ['apple', 'cherry', 'orange']
s(4, 'dd', C, A, (1, 0), '', 'dd で、カーソルのある行を切り取ります。banana の行が消えました。')
B = ['apple', 'cherry', 'banana', 'orange']
s(4.5, 'p', C, B, (2, 0), '', 'p で、切り取った行を、カーソルの下に貼り付けます。', 'dd と p で、行を移動できます。')
N = B[:3] + [''] + B[3:]
s(4, 'o', I, N, (3, 0), '-- INSERT --', 'o で、下に新しい行を作り、挿入モードに入ります。', '左下に -- INSERT -- と出ます。')
for k in range(1, 6): s(.7 if k < 5 else 2, 'melon'[k-1], I, B[:3] + ['melon'[:k]] + B[3:], (3, k), '-- INSERT --', '挿入モードでは、押したキーがそのまま文字になります。')
M = B[:3] + ['melon'] + B[3:]
s(4, 'ESC', C, M, (3, 4), '', 'ESC で、コマンドモードに戻ります。', '今どのモードか迷ったら、ESC を押します。')
for k in range(1, 5): s(.7, '/ora'[k-1], C, M, (5, k), '/ora'[:k], '/ に続けて、探す文字を入力します。文字は最下行に出ます。')
s(3.5, 'Enter', C, M, (4, 0), '/ora', 'Enter で、カーソルより後ろにある orange へ移ります。', '次の候補へは n で進みます。')
s(3.5, 'x', C, M[:4] + ['range'], (4, 0), '', 'x で、カーソルの位置の 1 文字を消します。')
s(3.5, 'u', C, M, (4, 0), '', 'u で、直前の変更を取り消します。o が戻りました。')
for k in range(1, 4): s(.8, ':wq'[k-1], E, M, (5, k), ':wq'[:k], ': を押すと ex モードに入ります。wq は、保存して終わる命令です。')
s(5.5, 'Enter', '', None, (0, 2), '', 'Enter で実行します。保存して vi が終わり、シェルに戻りました。', '保存せずに終わるときは :q! です。')
T = round(sum(e[0] for e in ev), 2)
f = Fig(700, 440, T, 'vi の基本の操作', 'list.txt を開き、j で下へ、dd で行を切り取り、p で貼り付け、o で行を足して melon と入力、ESC で戻る。/ora で検索、x で 1 文字消し、u で取り消し、:wq で保存して終わる。', 8)
f.add(f'<rect x="10" y="44" width="430" height="256" rx="8" fill="#1c2427"/>', text(26, 66, '端末', 14, fill='#a9b5b9'))
cells, cur, t = {}, {}, 0
keys_, modes, caps = [], [], []
for d, key, mode, lines, c, bottom, say in ev:
    e = t + d
    if lines is None: grid = {(0, 0): '$'}
    else:
        grid = {(r, k): ch for r, l in enumerate(lines) for k, ch in enumerate(l)}
        for r in range(len(lines), ROWS - 1): grid[r, 0] = '~'
        for k, ch in enumerate(bottom): grid[ROWS - 1, k] = ch
        if c[0] == 5: c = (ROWS - 1, c[1])
    for (r, k), ch in grid.items(): cells.setdefault((r, k, ch, (r, k) == c), []).append((t, e))
    cur.setdefault(c, []).append((t, e))
    keys_.append((t, e, key)); modes.append((t, mode))
    if not caps or caps[-1][1] != say: caps.append((t, say))
    t = round(e, 3)
for (r, k), iv in cur.items(): f.anim(f'<rect x="{X0+k*CW}" y="{Y0+r*LH}" width="{CW}" height="22" fill="#f5c451"/>', show=iv)
ALT = '"DejaVu Sans Mono",Menlo,Consolas,monospace'.replace('"', "'")
g = []
for (r, k, ch, inv), iv in sorted(cells.items()):
    if ch != ' ': g.append(f.anim(text(X0 + k * CW + CW / 2, Y0 + r * LH + 17, ch, 17, 'middle', fill=INK if inv else '#6f8f96' if ch == '~' else '#eef2f7'), show=iv, add=False))
f.add(f'<g font-family="{ALT}">', *g, '</g>')
# 右側
f.add(text(456, 62, '押したキー', 14), box(456, 72, 234, 76, '#fff'))
by = {}
for a, b, k in keys_:
    if k: by.setdefault(k, []).append((a, b - .12))   # 続けて同じ欄が変わったと分かるように、少し空ける
for k, iv in by.items(): f.anim(f'<g font-family="{ALT}">{text(573, 122, k, 34, "middle", True, TEAL)}</g>', show=iv)
f.add(text(456, 176, '今のモード', 14))
for j, m in enumerate((C, I, E)):
    y = 186 + j * 38; iv = states(modes, T)[m]
    f.add(box(456, y, 234, 32, '#fff', '#c3ced2', 1.5, 6), text(573, y + 22, m, 15, 'middle', fill=SUB))
    f.anim(box(456, y, 234, 32, OR, INK, 2, 6) + text(573, y + 22, m, 16, 'middle', True), show=iv)
f.captions(316, caps)
f.add(text(12, 408, 'vim の例です。~ は、ファイルの終わりより下で、行がないことを表します。', 14),
      text(12, 429, '最下行に出るメッセージは、一部を省いています。', 14))
f.save(sys.argv[1] + '/linuc101v11/images/1-04-5-vi.svg')
