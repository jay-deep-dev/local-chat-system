'use client'
import { motion } from 'framer-motion'

export default function TypingIndicator({ name }: { name: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 8 }}
      className="flex items-center gap-2 px-4 pb-2"
    >
      <div className="flex items-center gap-1 px-3 py-2 rounded-2xl bg-[var(--color-surface)] border border-white/10">
        {[0, 1, 2].map(i => (
          <motion.div
            key={i}
            className="w-1.5 h-1.5 rounded-full"
            style={{ background: 'var(--color-primary)' }}
            animate={{ y: [0, -4, 0] }}
            transition={{ duration: 0.6, repeat: Infinity, delay: i * 0.15 }}
          />
        ))}
      </div>
      <span className="text-xs text-[var(--color-text)]/40">{name} is typing…</span>
    </motion.div>
  )
}
