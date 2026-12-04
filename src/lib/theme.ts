/** 画面の明るさ。auto は OS の設定(prefers-color-scheme)に従う */
export type Theme = 'auto' | 'light' | 'dark'

const KEY = 'sre-drill:theme'
const THEMES: readonly Theme[] = ['auto', 'light', 'dark']

/** 保存した文字列を明るさにする。知らない値なら OS の設定に従う */
export const parseTheme = (v: string | null): Theme => (v && (THEMES as readonly string[]).includes(v) ? (v as Theme) : 'auto')

export function loadTheme(): Theme {
  try {
    return parseTheme(localStorage.getItem(KEY))
  } catch {
    // 保存値が読めなければ OS の設定に従う
    return 'auto'
  }
}

/** html 要素の data-theme に反映する。auto なら属性を外し、CSS の prefers-color-scheme に任せる */
export function applyTheme(theme: Theme, root: { dataset: DOMStringMap } = document.documentElement) {
  if (theme === 'auto') delete root.dataset.theme
  else root.dataset.theme = theme
}

export function saveTheme(theme: Theme) {
  applyTheme(theme)
  try {
    if (theme === 'auto') localStorage.removeItem(KEY)
    else localStorage.setItem(KEY, theme)
  } catch {
    // 保存できなくても、今の画面には反映している
  }
}
