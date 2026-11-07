/**
 * Theme tokens and synchronous theme application.
 *
 * The initial theme class is set by the inline boot script in index.html
 * before React starts, so {@link applyTheme} is never called on first load.
 * It is only invoked when the user (or the OS preference) changes the theme,
 * to flip the `.dark` class and `color-scheme` before React re-renders.
 */

export type Theme = 'light' | 'dark'

// Tracks the pending animation frame that will re-enable transitions, so a
// rapid second toggle cancels the cleanup from the first and keeps
// transitions disabled until the final paint settles.
let switchingFrame: number | null = null

/**
 * Apply a theme synchronously and freeze CSS transitions while the new colors
 * settle, so the switch appears instant instead of animating element by
 * element.
 *
 * 1. Cancel any pending re-enable frame from a previous call.
 * 2. Add `.theme-switching` to <html>, which disables transitions globally.
 * 3. Toggle the `dark` class and set `color-scheme` inline, before React
 *    re-renders, so there is no intermediate frame of the old theme.
 * 4. Force a style recalculation while transitions are off.
 * 5. After two nested animation frames (the next paint + one more), remove
 *    `.theme-switching` so component transition-colors classes keep working
 *    for hover/focus again.
 */
export function applyTheme(theme: Theme): void {
  const root = document.documentElement

  if (switchingFrame !== null) {
    cancelAnimationFrame(switchingFrame)
    switchingFrame = null
  }

  // Freeze transitions for the duration of the switch.
  root.classList.add('theme-switching')

  // Apply the theme before React re-renders.
  root.classList.toggle('dark', theme === 'dark')
  root.style.colorScheme = theme

  // Force the style update to commit while transitions are disabled.
  void root.offsetHeight

  // Re-enable transitions after the new colors have painted.
  switchingFrame = requestAnimationFrame(() => {
    switchingFrame = requestAnimationFrame(() => {
      root.classList.remove('theme-switching')
      switchingFrame = null
    })
  })
}
