'use client'
import { motion, AnimatePresence } from 'framer-motion'
import { useState } from 'react'
import { Timer, ChevronDown } from 'lucide-react'
import { DISAPPEAR_OPTIONS } from '@/types/chat'

interface DisappearTimerPickerProps {
  value: number | null   // ms; null = room default
  onChange: (ms: number | null) => void
  roomDefault: number     // room's default ms
}

export default function DisappearTimerPicker({ value, onChange, roomDefault }: DisappearTimerPickerProps) {
  const [open, setOpen] = useState(false)

  const effectiveMs = value ?? roomDefault
  const label = value === null
    ? `Room default (${DISAPPEAR_OPTIONS.find(o => o.ms === roomDefault)?.label ?? '24h'})`
    : DISAPPEAR_OPTIONS.find(o => o.ms === value)?.label ?? 'Custom'

  return (
    <div className="relative">
      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={() => setOpen(v => !v)}
        className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs
          bg-[var(--color-surface)] border border-white/10 text-[var(--color-text)]/70
          hover:text-[var(--color-primary)] hover:border-[var(--color-primary)]/30 transition-all"
      >
        <Timer className="w-3.5 h-3.5" />
        <span>{label}</span>
        <ChevronDown className={`w-3 h-3 transition-transform ${open ? 'rotate-180' : ''}`} />
      </motion.button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.95 }}
            transition={{ duration: 0.15 }}
            className="absolute bottom-full mb-2 left-0 z-20 min-w-[180px] rounded-xl
              bg-[var(--color-surface)] border border-white/10 shadow-2xl overflow-hidden"
          >
            <div className="p-1">
              {/* Room default option */}
              <button
                onClick={() => { onChange(null); setOpen(false) }}
                className={`w-full text-left px-3 py-2 text-xs rounded-lg transition-colors
                  ${value === null ? 'text-[var(--color-primary)] bg-[var(--color-primary)]/10' : 'text-[var(--color-text)]/70 hover:bg-white/5'}`}
              >
                Room default
              </button>
              <div className="h-px bg-white/5 my-1" />
              {DISAPPEAR_OPTIONS.map(opt => (
                <button
                  key={opt.ms}
                  onClick={() => { onChange(opt.ms); setOpen(false) }}
                  className={`w-full text-left px-3 py-2 text-xs rounded-lg transition-colors
                    ${value === opt.ms ? 'text-[var(--color-primary)] bg-[var(--color-primary)]/10' : 'text-[var(--color-text)]/70 hover:bg-white/5'}`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
