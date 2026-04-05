'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import { useQuery, useMutation } from '@tanstack/react-query'
import { FolderOpen, Trash2, Download, ArrowLeft, Calendar, Key, Search } from 'lucide-react'
import { openHistoryFile, decryptLines, filterByDateRange, deleteByDateRange, exportRange } from '@/lib/history'
import { importKey } from '@/lib/crypto'
import AnimatedButton from '@/components/ui/AnimatedButton'
import GlassCard from '@/components/ui/GlassCard'
import PageTransition from '@/components/ui/PageTransition'
import type { Message } from '@/types/chat'
import { readAllLines } from '@/lib/file-save'

function formatDate(ts: number) {
  return new Date(ts).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })
}

function groupByDate(messages: Message[]): Record<string, Message[]> {
  const groups: Record<string, Message[]> = {}
  for (const m of messages) {
    const day = new Date(m.timestamp).toLocaleDateString([], { dateStyle: 'full' })
    if (!groups[day]) groups[day] = []
    groups[day].push(m)
  }
  return groups
}

export default function HistoryPage() {
  const router = useRouter()
  const [fileHandle, setFileHandle] = useState<FileSystemFileHandle | null>(null)
  const [keyInput, setKeyInput] = useState('')
  const [cryptoKey, setCryptoKey] = useState<CryptoKey | null>(null)
  const [keyError, setKeyError] = useState('')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [deleteConfirm, setDeleteConfirm] = useState(false)

  // Load + decrypt file
  const { data: messages = [], isLoading, error, refetch } = useQuery({
    queryKey: ['history', fileHandle, cryptoKey],
    queryFn: async () => {
      if (!fileHandle || !cryptoKey) return []
      const lines = await readAllLines(fileHandle)
      return decryptLines(lines, cryptoKey)
    },
    enabled: !!fileHandle && !!cryptoKey,
  })

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: async () => {
      if (!fileHandle) return
      const from = fromDate ? new Date(fromDate) : null
      const to = toDate ? new Date(toDate) : null
      await deleteByDateRange(fileHandle, from, to)
    },
    onSuccess: () => {
      setDeleteConfirm(false)
      refetch()
    },
  })

  const filtered = filterByDateRange(
    messages,
    fromDate ? new Date(fromDate) : null,
    toDate ? new Date(toDate) : null
  )

  const grouped = groupByDate(filtered)

  const openFile = async () => {
    const handle = await openHistoryFile()
    if (handle) setFileHandle(handle)
  }

  const importRoomKey = async () => {
    setKeyError('')
    const raw = keyInput.trim()
    if (!raw) return
    try {
      const key = await importKey(raw)
      setCryptoKey(key)
    } catch {
      setKeyError('Invalid key — paste the # part of the room URL')
    }
  }

  return (
    <PageTransition className="min-h-screen p-4" style={{ background: 'var(--color-background)' }}>
      <div className="max-w-2xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center gap-3 pt-4">
          <motion.button
            whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}
            onClick={() => router.push('/')}
            className="p-2 rounded-xl transition-colors"
            style={{ background: 'var(--color-surface)', border: '1px solid rgba(255,255,255,0.1)', color: 'var(--color-text)' }}
          >
            <ArrowLeft className="w-4 h-4" />
          </motion.button>
          <div>
            <h1 className="text-xl font-bold" style={{ color: 'var(--color-text)' }}>Chat History</h1>
            <p className="text-xs" style={{ color: 'var(--color-text)', opacity: 0.5 }}>Browse and manage your saved encrypted chats</p>
          </div>
        </div>

        {/* Step 1: Open file */}
        <GlassCard className="p-5 space-y-3">
          <div className="flex items-center gap-2">
            <FolderOpen className="w-4 h-4" style={{ color: 'var(--color-primary)' }} />
            <h2 className="text-sm font-semibold" style={{ color: 'var(--color-text)' }}>
              {fileHandle ? '✓ File loaded' : 'Step 1: Open your chat file'}
            </h2>
          </div>
          {!fileHandle ? (
            <AnimatedButton variant="primary" onClick={openFile} className="w-full">
              <FolderOpen className="w-4 h-4" /> Choose .txt file
            </AnimatedButton>
          ) : (
            <div className="flex items-center gap-2 text-xs" style={{ color: 'var(--color-text)', opacity: 0.6 }}>
              <div className="w-2 h-2 rounded-full bg-green-400" />
              File ready
              <button onClick={openFile} className="underline ml-1" style={{ color: 'var(--color-primary)' }}>Change</button>
            </div>
          )}
        </GlassCard>

        {/* Step 2: Enter key */}
        {fileHandle && (
          <GlassCard className="p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Key className="w-4 h-4" style={{ color: 'var(--color-accent)' }} />
              <h2 className="text-sm font-semibold" style={{ color: 'var(--color-text)' }}>
                {cryptoKey ? '✓ Key loaded' : 'Step 2: Enter the room key'}
              </h2>
            </div>
            {!cryptoKey ? (
              <>
                <p className="text-xs" style={{ color: 'var(--color-text)', opacity: 0.5 }}>
                  Paste the part after # in the room URL (the encryption key)
                </p>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Paste key from URL #…"
                    value={keyInput}
                    onChange={(e) => setKeyInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && importRoomKey()}
                    className="flex-1 px-3 py-2 rounded-xl text-sm outline-none"
                    style={{ background: 'rgba(255,255,255,0.05)', border: `1px solid ${keyError ? 'rgba(239,68,68,0.5)' : 'rgba(255,255,255,0.1)'}`, color: 'var(--color-text)' }}
                  />
                  <AnimatedButton variant="secondary" size="sm" onClick={importRoomKey}>
                    <Search className="w-4 h-4" />
                  </AnimatedButton>
                </div>
                {keyError && <p className="text-xs text-red-400">{keyError}</p>}
              </>
            ) : (
              <div className="flex items-center gap-2 text-xs" style={{ color: 'var(--color-text)', opacity: 0.6 }}>
                <div className="w-2 h-2 rounded-full bg-green-400" />
                Key accepted
                <button onClick={() => { setCryptoKey(null); setKeyInput('') }} className="underline ml-1" style={{ color: 'var(--color-primary)' }}>Change</button>
              </div>
            )}
          </GlassCard>
        )}

        {/* Filters + actions */}
        {cryptoKey && fileHandle && (
          <GlassCard className="p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4" style={{ color: 'var(--color-primary)' }} />
              <h2 className="text-sm font-semibold" style={{ color: 'var(--color-text)' }}>Filter by date range</h2>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {[['From', fromDate, setFromDate], ['To', toDate, setToDate]].map(([label, val, setVal]) => (
                <div key={label as string}>
                  <label className="text-xs mb-1 block" style={{ color: 'var(--color-text)', opacity: 0.5 }}>{label as string}</label>
                  <input
                    type="date"
                    value={val as string}
                    onChange={(e) => (setVal as (v: string) => void)(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl text-sm outline-none"
                    style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: 'var(--color-text)' }}
                  />
                </div>
              ))}
            </div>
            <div className="flex gap-2">
              <AnimatedButton
                variant="secondary"
                size="sm"
                onClick={() => exportRange(filtered, `${fromDate || 'all'}-to-${toDate || 'all'}`)}
                disabled={filtered.length === 0}
              >
                <Download className="w-4 h-4" />
                Export {filtered.length} messages
              </AnimatedButton>

              {!deleteConfirm ? (
                <AnimatedButton
                  variant="danger"
                  size="sm"
                  onClick={() => setDeleteConfirm(true)}
                  disabled={filtered.length === 0}
                >
                  <Trash2 className="w-4 h-4" />
                  Delete range
                </AnimatedButton>
              ) : (
                <div className="flex gap-2 items-center">
                  <span className="text-xs text-red-400">Confirm delete?</span>
                  <AnimatedButton
                    variant="danger"
                    size="sm"
                    onClick={() => deleteMutation.mutate()}
                    disabled={deleteMutation.isPending}
                  >
                    {deleteMutation.isPending ? 'Deleting…' : 'Yes, delete'}
                  </AnimatedButton>
                  <AnimatedButton variant="ghost" size="sm" onClick={() => setDeleteConfirm(false)}>
                    Cancel
                  </AnimatedButton>
                </div>
              )}
            </div>
          </GlassCard>
        )}

        {/* Messages */}
        {isLoading && (
          <div className="flex justify-center py-8">
            <div className="w-6 h-6 rounded-full border-2 border-t-[var(--color-primary)] border-[var(--color-primary)]/30 animate-spin" />
          </div>
        )}

        <AnimatePresence>
          {Object.entries(grouped).map(([day, msgs]) => (
            <motion.div
              key={day}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-2"
            >
              <div className="flex items-center gap-3">
                <div className="h-px flex-1" style={{ background: 'rgba(255,255,255,0.05)' }} />
                <span className="text-xs font-medium px-3 py-1 rounded-full"
                  style={{ background: 'var(--color-surface)', border: '1px solid rgba(255,255,255,0.08)', color: 'var(--color-text)', opacity: 0.6 }}>
                  {day}
                </span>
                <div className="h-px flex-1" style={{ background: 'rgba(255,255,255,0.05)' }} />
              </div>

              <GlassCard className="overflow-hidden">
                {msgs.map((msg, i) => (
                  <div key={msg.id} className={`flex gap-3 px-4 py-3 ${i < msgs.length - 1 ? 'border-b border-white/5' : ''}`}>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xs font-semibold" style={{ color: 'var(--color-primary)' }}>
                          {msg.senderName}
                        </span>
                        <span className="text-xs" style={{ color: 'var(--color-text)', opacity: 0.3 }}>
                          {formatDate(msg.timestamp)}
                        </span>
                      </div>
                      <p className="text-sm leading-relaxed" style={{ color: 'var(--color-text)', opacity: 0.85 }}>
                        {msg.plaintext?.text ?? <span className="text-red-400 text-xs">Could not decrypt</span>}
                      </p>
                    </div>
                  </div>
                ))}
              </GlassCard>
            </motion.div>
          ))}
        </AnimatePresence>

        {cryptoKey && fileHandle && !isLoading && filtered.length === 0 && (
          <div className="text-center py-8 text-sm" style={{ color: 'var(--color-text)', opacity: 0.4 }}>
            No messages in this range
          </div>
        )}
      </div>
    </PageTransition>
  )
}
