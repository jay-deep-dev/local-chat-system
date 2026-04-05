'use client'
import { useState, useEffect, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { motion } from 'framer-motion'
import { v4 as uuidv4 } from 'uuid'
import { generateKey, exportKey } from '@/lib/crypto'
import { Shield, MessageCircle, History, ArrowRight, Lock, AlertCircle } from 'lucide-react'
import AnimatedButton from '@/components/ui/AnimatedButton'
import GlassCard from '@/components/ui/GlassCard'
import PageTransition from '@/components/ui/PageTransition'

function LandingContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [joinUrl, setJoinUrl] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [creating, setCreating] = useState(false)
  const [maxSize, setMaxSize] = useState(10)

  useEffect(() => {
    const err = searchParams.get('error')
    if (err === 'invalid-key') setError('Invalid room link — the encryption key is missing or malformed.')
  }, [searchParams])

  const createRoom = async () => {
    setCreating(true)
    const key = await generateKey()
    const exportedKey = await exportKey(key)
    const roomId = uuidv4()
    router.push(`/chat/${roomId}?max=${maxSize}#${exportedKey}`)
  }

  const joinRoom = () => {
    const url = joinUrl.trim()
    if (!url) return
    try {
      const parsed = new URL(url)
      if (!parsed.hash || parsed.hash.length < 2) {
        setError('This link is missing the encryption key (the # part). Make sure you copied the full URL.')
        return
      }
      router.push(parsed.pathname + parsed.hash)
    } catch {
      setError('Invalid URL. Paste the full room link including the # part.')
    }
  }

  return (
    <PageTransition className="min-h-screen flex flex-col items-center justify-center p-4 relative overflow-hidden">
      {/* Animated gradient background */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute inset-0 opacity-30 bg-spin" />
        <div className="absolute inset-0"
          style={{ background: 'radial-gradient(ellipse at center, transparent 30%, var(--color-background) 70%)' }} />
      </div>

      {/* Floating orbs */}
      {[1, 2, 3].map(i => (
        <motion.div
          key={i}
          className="absolute rounded-full opacity-10 pointer-events-none"
          style={{
            width: i * 200 + 100,
            height: i * 200 + 100,
            background: i === 2 ? 'var(--color-accent)' : 'var(--color-primary)',
            top: `${[15, 60, 30][i - 1]}%`,
            left: `${[10, 75, 50][i - 1]}%`,
            filter: 'blur(60px)',
          }}
          animate={{ y: [0, -30, 0], x: [0, 15, 0] }}
          transition={{ duration: 6 + i * 2, repeat: Infinity, ease: 'easeInOut', delay: i * 0.5 }}
        />
      ))}

      <div className="relative z-10 w-full max-w-md space-y-6">
        {/* Hero */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="text-center space-y-3"
        >
          <motion.div
            animate={{
              boxShadow: [
                '0 0 20px var(--color-primary)',
                '0 0 60px var(--color-primary)',
                '0 0 20px var(--color-primary)',
              ],
            }}
            transition={{ duration: 2, repeat: Infinity }}
            className="w-20 h-20 rounded-3xl flex items-center justify-center mx-auto"
            style={{ background: 'linear-gradient(135deg, var(--color-primary), var(--color-secondary))' }}
          >
            <Shield className="w-10 h-10 text-black" />
          </motion.div>
          <h1 className="text-4xl font-black tracking-tight" style={{ color: 'var(--color-text)' }}>
            CipherChat
          </h1>
          <p className="text-sm leading-relaxed" style={{ color: 'var(--color-text)', opacity: 0.6 }}>
            End-to-end encrypted · No database · Your keys, your messages
          </p>
          <div className="flex items-center justify-center gap-1.5 text-xs" style={{ color: 'var(--color-text)', opacity: 0.4 }}>
            <Lock className="w-3 h-3" />
            <span>Server never sees your messages</span>
          </div>
        </motion.div>

        {/* Error banner */}
        {error && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex gap-2 p-3 rounded-xl"
            style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)' }}
          >
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
            <p className="text-xs text-red-300">{error}</p>
          </motion.div>
        )}

        {/* Create room */}
        <GlassCard className="p-6 space-y-4" glow>
          <div className="flex items-center gap-2 mb-1">
            <MessageCircle className="w-4 h-4" style={{ color: 'var(--color-primary)' }} />
            <h2 className="text-sm font-semibold" style={{ color: 'var(--color-text)' }}>Start a new room</h2>
          </div>
          {/* Max participants */}
          <div className="flex items-center justify-between">
            <span className="text-xs" style={{ color: 'var(--color-text)', opacity: 0.5 }}>Max participants</span>
            <div className="flex gap-1.5">
              {[2, 5, 10, 20, 50].map(n => (
                <button
                  key={n}
                  onClick={() => setMaxSize(n)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all ${
                    maxSize === n
                      ? 'text-black'
                      : 'text-[var(--color-text)]/50 hover:text-[var(--color-text)]/80'
                  }`}
                  style={maxSize === n
                    ? { background: 'linear-gradient(135deg, var(--color-primary), var(--color-secondary))' }
                    : { background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)' }
                  }
                >
                  {n}
                </button>
              ))}
            </div>
          </div>
          <AnimatedButton
            variant="primary"
            size="lg"
            glow
            className="w-full"
            onClick={createRoom}
            disabled={creating}
          >
            {creating ? (
              <motion.div
                className="w-4 h-4 rounded-full border-2 border-black/40 border-t-black"
                animate={{ rotate: 360 }}
                transition={{ duration: 0.7, repeat: Infinity, ease: 'linear' }}
              />
            ) : (
              <>Create encrypted room <ArrowRight className="w-4 h-4" /></>
            )}
          </AnimatedButton>
        </GlassCard>

        {/* Join room */}
        <GlassCard className="p-6 space-y-3">
          <div className="flex items-center gap-2 mb-1">
            <ArrowRight className="w-4 h-4" style={{ color: 'var(--color-accent)' }} />
            <h2 className="text-sm font-semibold" style={{ color: 'var(--color-text)' }}>Join an existing room</h2>
          </div>
          <input
            type="text"
            placeholder="Paste room link here…"
            value={joinUrl}
            onChange={(e) => { setJoinUrl(e.target.value); setError(null) }}
            onKeyDown={(e) => e.key === 'Enter' && joinRoom()}
            className="w-full px-4 py-3 rounded-xl text-sm outline-none transition-all"
            style={{
              background: 'rgba(255,255,255,0.05)',
              border: '1px solid rgba(255,255,255,0.1)',
              color: 'var(--color-text)',
            }}
          />
          <AnimatedButton
            variant="secondary"
            size="md"
            className="w-full"
            onClick={joinRoom}
            disabled={!joinUrl.trim()}
          >
            Join room
          </AnimatedButton>
        </GlassCard>

        {/* History link */}
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }}
          className="text-center">
          <button
            onClick={() => router.push('/history')}
            className="flex items-center gap-1.5 text-xs mx-auto transition-opacity hover:opacity-70"
            style={{ color: 'var(--color-text)', opacity: 0.4 }}
          >
            <History className="w-3.5 h-3.5" />
            View saved history
          </button>
        </motion.div>
      </div>
    </PageTransition>
  )
}

export default function LandingPage() {
  return (
    <Suspense>
      <LandingContent />
    </Suspense>
  )
}
