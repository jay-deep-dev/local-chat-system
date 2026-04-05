'use client'
import { motion, AnimatePresence } from 'framer-motion'
import { Palette, X } from 'lucide-react'
import GlassCard from '@/components/ui/GlassCard'
import AnimatedButton from '@/components/ui/AnimatedButton'
import type { ChatTheme } from '@/types/chat'

interface ThemeSharePromptProps {
  open: boolean
  theme: ChatTheme | null
  fromName: string
  onAccept: () => void
  onDismiss: () => void
}

export default function ThemeSharePrompt({
  open, theme, fromName, onAccept, onDismiss
}: ThemeSharePromptProps) {
  return (
    <AnimatePresence>
      {open && theme && (
        <motion.div
          initial={{ opacity: 0, y: 20, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 20, scale: 0.95 }}
          transition={{ type: 'spring', stiffness: 300, damping: 25 }}
          className="fixed bottom-24 left-1/2 -translate-x-1/2 z-40 w-full max-w-sm px-4"
        >
          <GlassCard className="p-5" glow>
            <div className="flex items-start gap-3">
              {/* Theme preview dot */}
              <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                style={{ background: `linear-gradient(135deg, ${theme.primary}, ${theme.accent})` }}>
                <Palette className="w-5 h-5 text-black" />
              </div>

              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-[var(--color-text)] mb-0.5">
                  {fromName} shared a theme
                </p>
                <p className="text-xs text-[var(--color-text)]/60">
                  <span className="font-medium" style={{ color: theme.primary }}>{theme.name}</span>
                  {' '}· {theme.mode} mode
                </p>
                {/* Color swatches */}
                <div className="flex gap-1 mt-2">
                  {[theme.primary, theme.secondary, theme.accent, theme.surface].map((c, i) => (
                    <div key={i} className="w-5 h-2 rounded-full" style={{ background: c }} />
                  ))}
                </div>
              </div>

              <motion.button
                whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}
                onClick={onDismiss}
                className="text-[var(--color-text)]/30 hover:text-[var(--color-text)]/60 shrink-0"
              >
                <X className="w-4 h-4" />
              </motion.button>
            </div>

            <div className="flex gap-2 mt-4">
              <AnimatedButton variant="primary" size="sm" className="flex-1" onClick={onAccept} glow>
                Apply theme
              </AnimatedButton>
              <AnimatedButton variant="ghost" size="sm" onClick={onDismiss}>
                Keep mine
              </AnimatedButton>
            </div>
          </GlassCard>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
