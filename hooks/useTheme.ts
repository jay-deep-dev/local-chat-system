'use client'
import { useState, useEffect, useCallback } from 'react'
import { useTheme as useNextTheme } from 'next-themes'
import {
  type ChatTheme,
  PRESET_THEMES,
  DEFAULT_THEME,
  saveTheme,
  loadTheme,
  applyThemeToCss,
} from '@/lib/theme'

export function useTheme() {
  const { setTheme: setNextTheme } = useNextTheme()
  const [activeTheme, setActiveTheme] = useState<ChatTheme>(DEFAULT_THEME)

  useEffect(() => {
    const saved = loadTheme()
    const theme = saved || DEFAULT_THEME
    applyTheme(theme)
  }, [])

  const applyTheme = useCallback((theme: ChatTheme) => {
    setActiveTheme(theme)
    saveTheme(theme)
    applyThemeToCss(theme)
    setNextTheme(theme.mode)
  }, [setNextTheme])

  return { activeTheme, applyTheme, presets: PRESET_THEMES }
}
