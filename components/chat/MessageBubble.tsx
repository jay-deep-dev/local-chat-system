'use client'
import { useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { AlertTriangle } from 'lucide-react'
import type { Message } from '@/types/chat'

interface MessageBubbleProps {
  message: Message
  isMine: boolean
  onExpire: (id: string) => void
}

function formatTime(ts: number): string {
  return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

const AVATAR_COLORS = [
  '#60A5FA', '#34D399', '#F472B6', '#FBBF24', '#A78BFA',
  '#FB923C', '#38BDF8', '#4ADE80', '#F87171', '#E879F9',
]

function getAvatarColor(name: string): string {
  let hash = 0
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash)
  }
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length]
}

function getInitials(name: string): string {
  return name.slice(0, 2).toUpperCase()
}

export default function MessageBubble({ message, isMine, onExpire }: MessageBubbleProps) {
  const isSeparator = message.plaintext?.type === 'history-separator'
  const disappearAt = message.disappearAt
  // Never run countdown timers on history messages or separators
  const hasTimer = !message.fromHistory && !isSeparator && disappearAt !== undefined && disappearAt > 0

  const [progress, setProgress] = useState(1) // 1 = full, 0 = expired
  const [visible, setVisible] = useState(true)
  const animRef = useRef<number | null>(null)

  useEffect(() => {
    if (!hasTimer) return
    const total = (disappearAt ?? 0) - message.timestamp
    if (total <= 0) return

    const tick = () => {
      const remaining = (disappearAt ?? 0) - Date.now()
      if (remaining <= 0) {
        setProgress(0)
        setVisible(false)
        onExpire(message.id)
        return
      }
      setProgress(remaining / total)
      animRef.current = requestAnimationFrame(tick)
    }
    animRef.current = requestAnimationFrame(tick)
    return () => { if (animRef.current) cancelAnimationFrame(animRef.current) }
  }, [disappearAt, hasTimer, message.id, message.timestamp, onExpire])

  // Render history separator — after all hooks
  if (isSeparator) {
    return (
      <div className="flex items-center gap-3 my-4 px-2">
        <div className="flex-1 h-px bg-white/10" />
        <span className="text-xs text-[var(--color-text)]/30 shrink-0">— saved history —</span>
        <div className="flex-1 h-px bg-white/10" />
      </div>
    )
  }

  const text = message.plaintext?.text
  const isError = !message.plaintext

  const circumference = 2 * Math.PI * 10 // radius=10

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          layout
          initial={{ opacity: 0, scale: 0.8, x: isMine ? 20 : -20 }}
          animate={{ opacity: 1, scale: 1, x: 0 }}
          exit={{ opacity: 0, scale: 0.7, filter: 'blur(8px)' }}
          transition={{ type: 'spring', stiffness: 350, damping: 25 }}
          className={`flex mb-3 ${isMine ? 'justify-end' : 'justify-start'} ${message.fromHistory ? 'opacity-60' : ''}`}
        >
          <div className={`max-w-[72%] ${isMine ? 'items-end' : 'items-start'} flex flex-col gap-1`}>
            {/* Sender avatar + name */}
            {!isMine && (
              <div className="flex items-center gap-1.5 px-1">
                <div
                  className="w-5 h-5 rounded-full flex items-center justify-center text-[9px] font-bold text-black shrink-0"
                  style={{ background: getAvatarColor(message.senderName) }}
                >
                  {getInitials(message.senderName)}
                </div>
                <span
                  className="text-xs font-medium"
                  style={{ color: getAvatarColor(message.senderName) }}
                >
                  {message.senderName}
                </span>
              </div>
            )}

            <div className="flex items-end gap-2">
              {/* Disappear timer ring */}
              {hasTimer && (
                <svg className="w-6 h-6 shrink-0" viewBox="0 0 24 24">
                  <circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" strokeWidth="2"
                    className="text-white/10" />
                  <motion.circle
                    cx="12" cy="12" r="10" fill="none"
                    stroke="var(--color-primary)" strokeWidth="2"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={circumference * (1 - progress)}
                    transform="rotate(-90 12 12)"
                    style={{ transition: 'stroke-dashoffset 0.5s linear' }}
                  />
                </svg>
              )}

              {/* Bubble */}
              <div
                className={`px-4 py-2.5 rounded-2xl text-sm leading-relaxed ${
                  isMine
                    ? 'rounded-br-sm text-black'
                    : 'rounded-bl-sm text-[var(--color-text)]'
                } ${isError ? 'border border-red-500/30 bg-red-900/20' : ''}`}
                style={isMine && !isError
                  ? { background: `linear-gradient(135deg, var(--color-primary), var(--color-secondary))` }
                  : !isError
                  ? { background: 'var(--color-surface)', border: '1px solid rgba(255,255,255,0.08)' }
                  : {}
                }
              >
                {isError ? (
                  <span className="flex items-center gap-1.5 text-red-400 text-xs">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    Failed to decrypt
                  </span>
                ) : text}
              </div>
            </div>

            {/* Timestamp */}
            <span className="text-xs text-[var(--color-text)]/30 px-1">
              {formatTime(message.timestamp)}
              {hasTimer && progress > 0 && (
                <span className="ml-1 text-[var(--color-primary)]/60">
                  · {Math.ceil(((disappearAt ?? 0) - Date.now()) / 1000)}s left
                </span>
              )}
            </span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
