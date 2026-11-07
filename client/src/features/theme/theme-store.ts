import { create } from 'zustand'
import { applyTheme, type Theme } from '@/lib/theme'

const THEME_STORAGE_KEY = 'kanbot-theme'

function readSavedTheme(): Theme | null {
  try {
    const value = localStorage.getItem(THEME_STORAGE_KEY)
    return value === 'light' || value === 'dark' ? value : null
  } catch {
    return null
  }
}

function getSystemTheme(): Theme {
  try {
    if (window.matchMedia?.('(prefers-color-scheme: dark)').matches) return 'dark'
  } catch {
    /* ignore */
  }
  return 'light'
}

function persistTheme(theme: Theme) {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme)
  } catch {
    /* ignore */
  }
}

const savedTheme = readSavedTheme()
const initialTheme: Theme = savedTheme ?? getSystemTheme()
// The initial `dark` class is set by the inline boot script in index.html
// before React starts, so we do not apply the theme here on first load.

interface ThemeState {
  theme: Theme
  hasSavedChoice: boolean
  setTheme: (theme: Theme) => void
  toggle: () => void
  syncFromSystem: () => void
}

export const useThemeStore = create<ThemeState>((set, get) => ({
  theme: initialTheme,
  hasSavedChoice: savedTheme !== null,
  setTheme: (theme) => {
    persistTheme(theme)
    applyTheme(theme)
    set({ theme, hasSavedChoice: true })
  },
  toggle: () => {
    const next: Theme = get().theme === 'dark' ? 'light' : 'dark'
    persistTheme(next)
    applyTheme(next)
    set({ theme: next, hasSavedChoice: true })
  },
  syncFromSystem: () => {
    if (get().hasSavedChoice) return
    const next = getSystemTheme()
    if (next === get().theme) return
    applyTheme(next)
    set({ theme: next })
  },
}))

// Follow OS preference changes only while there is no saved choice.
try {
  const mql = window.matchMedia?.('(prefers-color-scheme: dark)')
  mql?.addEventListener?.('change', () => useThemeStore.getState().syncFromSystem())
} catch {
  /* ignore */
}
