'use client'
import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Palette, X, Share2 } from 'lucide-react'
import GlassCard from '@/components/ui/GlassCard'
import AnimatedButton from '@/components/ui/AnimatedButton'
import ColorPalettePicker from './ColorPalettePicker'
import { useTheme } from '@/hooks/useTheme'
import type { ChatTheme } from '@/types/chat'

interface ThemePanelProps {
  onShareTheme?: (theme: ChatTheme) => void
}

export default function ThemePanel({ onShareTheme }: ThemePanelProps) {
  const [open, setOpen] = useState(false)
  const { activeTheme, applyTheme } = useTheme()

  return (
    <>
      <motion.button
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
        onClick={() => setOpen(true)}
        className="p-2 rounded-xl bg-[var(--color-surface)] border border-white/10 text-[var(--color-text)]/70 hover:text-[var(--color-primary)] transition-colors"
        title="Theme settings"
      >
        <Palette className="w-5 h-5" />
      </motion.button>

      <AnimatePresence>
        {open && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm"
              onClick={() => setOpen(false)}
            />
            <motion.div
              initial={{ x: '100%', opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: '100%', opacity: 0 }}
              transition={{ type: 'spring', stiffness: 300, damping: 30 }}
              className="fixed right-0 top-0 h-full z-50 w-80 overflow-y-auto"
              style={{ background: 'var(--color-background)' }}
            >
              <div className="p-6 space-y-6">
                {/* Header */}
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-bold text-[var(--color-text)]">Theme</h3>
                  <motion.button
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                    onClick={() => setOpen(false)}
                    className="p-1.5 rounded-lg text-[var(--color-text)]/50 hover:text-[var(--color-text)] transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </motion.button>
                </div>

                {/* Current theme preview */}
                <GlassCard className="p-4">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-8 h-8 rounded-full"
                      style={{ background: `linear-gradient(135deg, ${activeTheme.primary}, ${activeTheme.accent})` }} />
                    <div>
                      <p className="text-sm font-semibold text-[var(--color-text)]">{activeTheme.name}</p>
                      <p className="text-xs text-[var(--color-text)]/50 capitalize">{activeTheme.mode} mode</p>
                    </div>
                  </div>
                  <div className="flex gap-1">
                    {[activeTheme.primary, activeTheme.secondary, activeTheme.accent, activeTheme.surface].map((c, i) => (
                      <div key={i} className="flex-1 h-2 rounded-full" style={{ background: c }} />
                    ))}
                  </div>
                </GlassCard>

                {/* Palette picker */}
                <ColorPalettePicker activeTheme={activeTheme} onSelect={applyTheme} />

                {/* Share theme button */}
                {onShareTheme && (
                  <AnimatedButton
                    variant="secondary"
                    className="w-full"
                    onClick={() => { onShareTheme(activeTheme); setOpen(false) }}
                  >
                    <Share2 className="w-4 h-4" />
                    Share my theme
                  </AnimatedButton>
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  )
}
