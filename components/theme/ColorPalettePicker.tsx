'use client'
import { motion } from 'framer-motion'
import type { ChatTheme } from '@/types/chat'
import { PRESET_THEMES } from '@/lib/theme'
import { Check } from 'lucide-react'

interface ColorPalettePickerProps {
  activeTheme: ChatTheme
  onSelect: (theme: ChatTheme) => void
}

export default function ColorPalettePicker({ activeTheme, onSelect }: ColorPalettePickerProps) {
  return (
    <div className="space-y-3">
      <p className="text-xs font-medium text-[var(--color-text)]/50 uppercase tracking-wider">Presets</p>
      <div className="grid grid-cols-2 gap-2">
        {PRESET_THEMES.map((theme) => (
          <motion.button
            key={theme.id}
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.96 }}
            onClick={() => onSelect(theme)}
            className="relative flex items-center gap-2 p-2.5 rounded-xl border transition-all text-left"
            style={{
              background: theme.background,
              borderColor: activeTheme.id === theme.id ? theme.primary : 'rgba(255,255,255,0.08)',
            }}
          >
            {/* Color swatches */}
            <div className="flex gap-1 shrink-0">
              <div className="w-3 h-6 rounded-l-full" style={{ background: theme.primary }} />
              <div className="w-3 h-6 rounded-r-full" style={{ background: theme.accent }} />
            </div>
            <span className="text-xs font-medium truncate" style={{ color: theme.text }}>
              {theme.name}
            </span>
            {activeTheme.id === theme.id && (
              <motion.div
                layoutId="theme-check"
                className="absolute right-2 top-2"
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
              >
                <Check className="w-3 h-3" style={{ color: theme.primary }} />
              </motion.div>
            )}
          </motion.button>
        ))}
      </div>
    </div>
  )
}
