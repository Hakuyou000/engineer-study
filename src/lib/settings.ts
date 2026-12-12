/**
 * バックアップに入れる設定(出題範囲、表示、選択肢の並べ替え、選んだ試験、計算ドリルの種類など)。
 * どれも localStorage の「sre-drill:」で始まるキーに保存している。
 * 途中の演習と模擬試験(resume、exam)は、その端末の作業なので入れない。
 */
const PREFIX = 'sre-drill:'
const EXCLUDE = new Set(['sre-drill:resume', 'sre-drill:exam'])

const isSettingKey = (k: string) => k.startsWith(PREFIX) && !EXCLUDE.has(k)

export function exportSettings(store: Storage = localStorage): Record<string, string> {
  const out: Record<string, string> = {}
  try {
    for (let i = 0; i < store.length; i++) {
      const k = store.key(i)
      if (k === null || !isSettingKey(k)) continue
      const v = store.getItem(k)
      if (v !== null) out[k] = v
    }
  } catch {
    // 読めなければ、設定なしでバックアップする
  }
  return out
}

/**
 * バックアップの設定を戻す。知らない形のものは無視する。戻した数を返す。
 * overwrite が false のときは、この端末にまだない設定だけを戻す。
 */
export function importSettings(
  settings: unknown,
  store: Storage = localStorage,
  { overwrite = true }: { overwrite?: boolean } = {},
): number {
  if (typeof settings !== 'object' || settings === null || Array.isArray(settings)) return 0
  let n = 0
  for (const [k, v] of Object.entries(settings)) {
    if (!isSettingKey(k) || typeof v !== 'string' || v.length > 100_000) continue
    try {
      if (!overwrite && store.getItem(k) !== null) continue
      store.setItem(k, v)
      n++
    } catch {
      // 保存できない設定は飛ばす
    }
  }
  return n
}

/** 計算ドリルで選んだ種類の保存先。試験ごとに分ける */
const drillKey = (exam: string | null) => `${PREFIX}drill-kinds:${exam ?? '*'}`

/** 保存した種類のうち、今ある種類だけを返す。保存がなければ all */
export function loadDrillKinds(exam: string | null, all: string[]): string[] {
  try {
    const saved = JSON.parse(localStorage.getItem(drillKey(exam)) ?? 'null') as unknown
    if (Array.isArray(saved)) return saved.filter((k): k is string => typeof k === 'string' && all.includes(k))
  } catch {
    // 読めなければ、すべての種類にする
  }
  return all
}

export function saveDrillKinds(exam: string | null, kinds: string[]) {
  try {
    localStorage.setItem(drillKey(exam), JSON.stringify(kinds))
  } catch {
    // 保存できなくても、今の画面では使える
  }
}
