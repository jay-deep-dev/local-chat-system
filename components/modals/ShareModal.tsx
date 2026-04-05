'use client'
import { useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, Copy, Check, Mail, AlertTriangle } from 'lucide-react'
import QRCode from 'qrcode'
import GlassCard from '@/components/ui/GlassCard'
import AnimatedButton from '@/components/ui/AnimatedButton'

interface ShareModalProps {
  open: boolean
  onClose: () => void
  url: string
}

export default function ShareModal({ open, onClose, url }: ShareModalProps) {
  const [copied, setCopied] = useState(false)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    if (open && canvasRef.current) {
      QRCode.toCanvas(canvasRef.current, url, {
        width: 200,
        color: { dark: '#ffffff', light: '#00000000' },
        errorCorrectionLevel: 'M',
      })
    }
  }, [open, url])

  const copy = async () => {
    await navigator.clipboard.writeText(url)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const mailtoHref = `mailto:?subject=${encodeURIComponent('Join my encrypted chat')}&body=${encodeURIComponent(
    `I'd like to chat with you securely.\n\nJoin here:\n${url}\n\n⚠️ Keep this link private — it contains the encryption key.`
  )}`

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          onClick={onClose}
        >
          <div className="absolute inset-0 bg-black/60 backdrop-blur-md" />
          <GlassCard
            className="relative z-10 w-full max-w-md p-6"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-bold text-[var(--color-text)]">Invite to Room</h3>
              <motion.button
                whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}
                onClick={onClose}
                className="p-1.5 rounded-lg text-[var(--color-text)]/50 hover:text-[var(--color-text)]"
              >
                <X className="w-4 h-4" />
              </motion.button>
            </div>

            {/* Warning */}
            <div className="flex gap-2 p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 mb-5">
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <p className="text-xs text-amber-300/80 leading-relaxed">
                This link contains the encryption key. Anyone with it can read all messages.
                Email invites are stored in Sent Mail — prefer link or QR.
              </p>
            </div>

            {/* QR Code */}
            <div className="flex justify-center mb-5">
              <div className="p-4 rounded-2xl bg-black/50 border border-white/10">
                <canvas ref={canvasRef} style={{ imageRendering: 'crisp-edges' }} />
              </div>
            </div>

            {/* URL display */}
            <div className="flex gap-2 mb-5">
              <div className="flex-1 px-3 py-2.5 rounded-xl bg-white/5 border border-white/10 text-xs text-[var(--color-text)]/50 truncate font-mono">
                {url}
              </div>
              <AnimatedButton variant="secondary" size="sm" onClick={copy} className="shrink-0">
                {copied ? <Check className="w-4 h-4 text-green-400" /> : <Copy className="w-4 h-4" />}
                {copied ? 'Copied!' : 'Copy'}
              </AnimatedButton>
            </div>

            {/* Email */}
            <a
              href={mailtoHref}
              rel="noreferrer noopener"
              className="w-full"
            >
              <AnimatedButton variant="ghost" className="w-full">
                <Mail className="w-4 h-4" />
                Send via email
              </AnimatedButton>
            </a>
          </GlassCard>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
