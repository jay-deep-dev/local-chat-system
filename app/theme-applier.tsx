'use client'
import { useEffect } from 'react'
import { loadTheme, applyThemeToCss, DEFAULT_THEME } from '@/lib/theme'

// Applies saved theme CSS variables on mount (client-side)
export default function ThemeApplier() {
  useEffect(() => {
    const theme = loadTheme() || DEFAULT_THEME
    applyThemeToCss(theme)
  }, [])
  return null
}
