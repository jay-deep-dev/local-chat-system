'use client'
import { motion } from 'framer-motion'
import { History, X } from 'lucide-react'

interface HistoryRestoreBarProps {
  onRestore: () => void
  onDismiss: () => void
}

export default function HistoryRestoreBar({ onRestore, onDismiss }: HistoryRestoreBarProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      className="flex items-center gap-2 mx-4 mt-2 px-3 py-2 rounded-xl
                 bg-[var(--color-primary)]/10 border border-[var(--color-primary)]/20
                 text-xs text-[var(--color-primary)]/80"
    >
      <History className="w-3.5 h-3.5 shrink-0" />
      <span className="flex-1">Chat history was previously saved. Restore it?</span>
      <button
        onClick={onRestore}
        className="px-2 py-0.5 rounded-lg bg-[var(--color-primary)]/20
                   hover:bg-[var(--color-primary)]/30 transition-colors font-medium"
      >
        Open file
      </button>
      <button
        onClick={onDismiss}
        className="opacity-40 hover:opacity-70 transition-opacity ml-1"
        aria-label="Dismiss"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </motion.div>
  )
}
