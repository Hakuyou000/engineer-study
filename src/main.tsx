import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import './styles.css'
import { applyTheme, loadTheme } from './lib/theme'

// 画面を描く前に、選んでいた明るさにする(一瞬ちがう色で出ないように)
applyTheme(loadTheme())

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
