'use client'
import { useState } from 'react'
import { motion } from 'framer-motion'
import GlassCard from './GlassCard'
import AnimatedButton from './AnimatedButton'
import { MessageCircle } from 'lucide-react'

interface JoinPromptProps {
  onJoin: (name: string) => void
}

export default function JoinPrompt({ onJoin }: JoinPromptProps) {
  const [name, setName] = useState('')

  const submit = () => {
    const trimmed = name.trim()
    if (!trimmed) return
    onJoin(trimmed)
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'radial-gradient(ellipse at center, var(--color-surface)/80 0%, var(--color-background) 100%)' }}
    >
      {/* Backdrop blur */}
      <div className="absolute inset-0 backdrop-blur-sm" />

      <GlassCard className="relative z-10 w-full max-w-sm p-8" glow>
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.1, type: 'spring', stiffness: 300 }}
          className="text-center mb-6"
        >
          <div className="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4"
            style={{ background: 'linear-gradient(135deg, var(--color-primary), var(--color-secondary))' }}>
            <MessageCircle className="w-8 h-8 text-black" />
          </div>
          <h2 className="text-2xl font-bold text-[var(--color-text)]">Enter the Chat</h2>
          <p className="text-[var(--color-text)]/60 text-sm mt-1">Choose a display name</p>
        </motion.div>

        <input
          autoFocus
          type="text"
          placeholder="Your name..."
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && submit()}
          maxLength={32}
          className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-[var(--color-text)] placeholder-[var(--color-text)]/30 outline-none focus:border-[var(--color-primary)]/60 focus:ring-1 focus:ring-[var(--color-primary)]/40 transition-all mb-4"
        />
        <AnimatedButton
          variant="primary"
          size="lg"
          glow
          className="w-full"
          onClick={submit}
          disabled={!name.trim()}
        >
          Join Room
        </AnimatedButton>
      </GlassCard>
    </motion.div>
  )
}
