import { useCallback, useEffect, useMemo, useState } from 'react'
import { ThemeContext } from './contexts.js'

const STORAGE_KEY = 'pv.theme'
const THEMES = ['light', 'dark']

function getInitial() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (THEMES.includes(stored)) return stored
  } catch { /* ignore */ }
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

export default function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(getInitial)

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
    try { localStorage.setItem(STORAGE_KEY, theme) } catch { /* ignore */ }
  }, [theme])

  const toggle = useCallback(() => {
    const next = (t) => (t === 'dark' ? 'light' : 'dark')
    setTheme(next)
  }, [])

  const value = useMemo(() => ({ theme, toggle, isDark: theme === 'dark' }), [theme, toggle])

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}
