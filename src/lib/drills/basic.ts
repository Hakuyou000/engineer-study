// ITパスポートと基本情報の計算ドリル(基数変換、稼働率)
import type { Drill, Rng } from './types'
import { int } from './types'

/** 2 進数と 16 進数の答えをそろえる。空白と _、0b / 0x の接頭辞、先頭の 0 を除き、大文字にする */
export const normalizeRadix = (s: string): string => {
  const t = s.trim().replace(/[\s_]/g, '').replace(/^0[bx]/i, '').toUpperCase().replace(/^0+(?=.)/, '')
  return t
}

export function genDecToBinHex(rng: Rng): Drill {
  const n = int(rng, 1, 255)
  return {
    type: 'radix-dec',
    prompt: `10 進数の **${n}** を、2 進数と 16 進数で表せ。`,
    fields: [
      { label: '2 進数', answer: n.toString(2), normalize: normalizeRadix },
      { label: '16 進数', answer: n.toString(16).toUpperCase(), normalize: normalizeRadix },
    ],
    explain:
      '2 進数は、2 で割った余りを下の桁から並べるか、128、64、32、16、8、4、2、1 の重みのどれを足すかで求めます。16 進数は、2 進数を下から 4 桁ずつ区切り、それぞれを 0〜9 と A〜F の 1 文字にします(例: 1010 は A、1111 は F)。先頭の 0 は付けても付けなくてもかまいません。',
  }
}

export function genBinToDec(rng: Rng): Drill {
  const n = int(rng, 1, 255)
  const bin = n.toString(2).padStart(8, '0')
  return {
    type: 'radix-bin',
    prompt: `8 桁の 2 進数 \`${bin}\` を、10 進数で表せ。`,
    fields: [{ label: '10 進数', answer: String(n), normalize: (s) => s.trim().replace(/^0+(?=\d)/, '') }],
    explain: `1 の立っている桁の重み(左から 128、64、32、16、8、4、2、1)を足します。\`${bin}\` は ${[...bin]
      .map((b, i) => (b === '1' ? String(128 >> i) : null))
      .filter(Boolean)
      .join(' + ')} = ${n} です。`,
  }
}

/** 小数か % の答えを、比べられる形(小数の文字列)にする。0.95、.95、95% を同じとみなす */
export const normalizeRatio = (s: string): string => {
  const t = s.trim().replace(/[，,]/g, '').replace(/[％]/g, '%')
  const pct = t.endsWith('%')
  const v = Number(pct ? t.slice(0, -1) : t)
  if (t === '' || Number.isNaN(v)) return t
  return String(Math.round((pct ? v / 100 : v) * 1e6) / 1e6)
}

/** 整数の分子と分母から、割り切れる小数の文字列を作る(分母は 2 と 5 だけの積) */
const decimal = (num: number, den: number): string => String(Math.round((num / den) * 1e6) / 1e6)

export function genMtbf(rng: Rng): Drill {
  const total = [100, 200, 250, 400, 500, 1000][int(rng, 0, 5)]
  const mttrs = [1, 2, 4, 5, 10, 20, 25, 50].filter((m) => m * 5 <= total && Number.isInteger((m * 1e6) / total))
  const mttr = mttrs[int(rng, 0, mttrs.length - 1)]
  const mtbf = total - mttr
  return {
    type: 'mtbf',
    prompt: `ある装置の MTBF(平均故障間隔)は **${mtbf} 時間**、MTTR(平均修理時間)は **${mttr} 時間**である。この装置の稼働率を小数で答えよ。`,
    fields: [{ label: '稼働率', answer: decimal(mtbf, total), normalize: normalizeRatio }],
    explain: `稼働率 = MTBF ÷ (MTBF + MTTR) です。${mtbf} ÷ (${mtbf} + ${mttr}) = ${mtbf} ÷ ${total} = ${decimal(mtbf, total)} です。% で答えてもかまいません。`,
  }
}

export function genAvailabilitySystem(rng: Rng): Drill {
  const choices = [99, 98, 95, 90, 80, 70, 60]
  const a = choices[int(rng, 0, choices.length - 1)]
  const b = choices[int(rng, 0, choices.length - 1)]
  const serial = rng() < 0.5
  // 100 分の 1 の単位の整数で計算し、小数の誤差を避ける
  const value = serial ? a * b : 10000 - (100 - a) * (100 - b)
  const fa = decimal(a, 100)
  const fb = decimal(b, 100)
  return {
    type: 'availability-system',
    prompt: serial
      ? `稼働率 ${fa} の装置 A と、稼働率 ${fb} の装置 B を**直列**につないだ。A と B の両方が動いているときだけ、システムが動く。システム全体の稼働率を小数で答えよ。`
      : `稼働率 ${fa} の装置 A と、稼働率 ${fb} の装置 B を**並列**につないだ。A と B のどちらか一方が動いていれば、システムが動く。システム全体の稼働率を小数で答えよ。`,
    fields: [{ label: '稼働率', answer: decimal(value, 10000), normalize: normalizeRatio }],
    explain: serial
      ? `直列は、両方が動いている確率なので掛け算です。${fa} × ${fb} = ${decimal(value, 10000)} です。直列にすると、1 台のときより稼働率は下がります。`
      : `並列は、両方が同時に止まるときだけ止まります。1 − (1 − ${fa}) × (1 − ${fb}) = 1 − ${decimal(100 - a, 100)} × ${decimal(100 - b, 100)} = ${decimal(value, 10000)} です。並列にすると、1 台のときより稼働率は上がります。`,
  }
}
