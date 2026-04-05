'use client'
import { motion, AnimatePresence } from 'framer-motion'
import { FolderOpen, X, Download } from 'lucide-react'
import GlassCard from '@/components/ui/GlassCard'
import AnimatedButton from '@/components/ui/AnimatedButton'
import { isFileSystemSupported } from '@/lib/file-save'

interface FilePickerPromptProps {
  open: boolean
  onAccept: () => void
  onSkip: () => void
}

export default function FilePickerPrompt({ open, onAccept, onSkip }: FilePickerPromptProps) {
  const supported = isFileSystemSupported()

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0, y: 20, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 20, scale: 0.95 }}
          transition={{ type: 'spring', stiffness: 300, damping: 25 }}
          className="fixed bottom-24 left-1/2 -translate-x-1/2 z-40 w-full max-w-sm px-4"
        >
          <GlassCard className="p-5" glow>
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                style={{ background: 'linear-gradient(135deg, var(--color-primary)/20, var(--color-accent)/20)', border: '1px solid var(--color-primary)/30' }}>
                {supported ? <FolderOpen className="w-5 h-5" style={{ color: 'var(--color-primary)' }} />
                  : <Download className="w-5 h-5" style={{ color: 'var(--color-primary)' }} />}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-[var(--color-text)] mb-0.5">
                  {supported ? 'Save chat to file?' : 'Download chat?'}
                </p>
                <p className="text-xs text-[var(--color-text)]/50 leading-relaxed">
                  {supported
                    ? 'Messages will be auto-saved to your chosen file (encrypted).'
                    : 'Your browser doesn\'t support auto-save. You can download the chat later.'}
                </p>
              </div>
              <motion.button
                whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}
                onClick={onSkip}
                className="text-[var(--color-text)]/30 hover:text-[var(--color-text)]/60 shrink-0"
              >
                <X className="w-4 h-4" />
              </motion.button>
            </div>

            {supported && (
              <div className="flex gap-2 mt-4">
                <AnimatedButton variant="primary" size="sm" className="flex-1" onClick={onAccept}>
                  <FolderOpen className="w-3.5 h-3.5" />
                  Choose location
                </AnimatedButton>
                <AnimatedButton variant="ghost" size="sm" onClick={onSkip}>
                  Skip
                </AnimatedButton>
              </div>
            )}
          </GlassCard>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
