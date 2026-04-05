'use client'
import { useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Send, Share2, HardDrive, Users, Wifi, WifiOff, RefreshCw, Info, Bell, BellOff, BellRing, PhoneOff } from 'lucide-react'
import MessageBubble from './MessageBubble'
import HistoryRestoreBar from '@/components/ui/HistoryRestoreBar'
import TypingIndicator from './TypingIndicator'
import DisappearTimerPicker from './DisappearTimerPicker'
import ThemePanel from '@/components/theme/ThemePanel'
import type { Message, RoomUser, ConnectionStatus, ChatTheme } from '@/types/chat'

interface ChatWindowProps {
  messages: Message[]
  users: RoomUser[]
  mySocketId: string | null
  displayName: string
  connectionStatus: ConnectionStatus
  typingUsers: string[]
  defaultDisappearMs: number
  saveStatus: 'idle' | 'saving' | 'saved' | 'error'
  hasFile: boolean
  isFileSupported: boolean
  roomResetNotice: boolean
  onSend: (text: string, disappearMs: number | null) => void
  onShare: () => void
  onSaveFile: () => void
  onExpire: (id: string) => void
  onShareTheme: (theme: ChatTheme) => void
  onTyping: () => void
  onEndRoom: () => void
  offlineToasts: Array<{ id: string; name: string }>
  showRestoreBar?: boolean
  onRestoreHistory?: () => void
  onDismissRestoreBar?: () => void
}

const STATUS_CONFIG = {
  connected: { icon: Wifi, color: 'text-green-400', label: 'Connected' },
  reconnecting: { icon: RefreshCw, color: 'text-yellow-400', label: 'Reconnecting…' },
  disconnected: { icon: WifiOff, color: 'text-red-400', label: 'Disconnected' },
}

export default function ChatWindow({
  messages, users, mySocketId, displayName, connectionStatus,
  typingUsers, defaultDisappearMs, saveStatus, hasFile, isFileSupported,
  roomResetNotice, onSend, onShare, onSaveFile, onExpire, onShareTheme, onTyping,
  onEndRoom, offlineToasts, showRestoreBar, onRestoreHistory, onDismissRestoreBar,
}: ChatWindowProps) {
  const [input, setInput] = useState('')
  const [disappearMs, setDisappearMs] = useState<number | null>(null)
  const [showUsers, setShowUsers] = useState(false)
  const [confirmEnd, setConfirmEnd] = useState(false)
  const [notifPerm, setNotifPerm] = useState<NotificationPermission | 'unsupported'>(() => {
    if (typeof Notification === 'undefined') return 'unsupported'
    return Notification.permission
  })
  const bottomRef = useRef<HTMLDivElement>(null)
  const status = STATUS_CONFIG[connectionStatus]

  const requestNotifications = async () => {
    if (typeof Notification === 'undefined') return
    const perm = await Notification.requestPermission()
    setNotifPerm(perm)
  }

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, typingUsers])

  const handleSend = () => {
    const text = input.trim()
    if (!text) return
    onSend(text, disappearMs)
    setInput('')
  }

  const saveStatusLabel = {
    idle: null,
    saving: { text: 'Saving…', color: 'text-[var(--color-text)]/40' },
    saved: { text: '✓ Saved', color: 'text-green-400' },
    error: { text: '⚠ Save failed', color: 'text-red-400' },
  }[saveStatus]

  return (
    <div className="flex flex-col h-full" style={{ background: 'var(--color-background)' }}>
      {/* Header */}
      <div className="flex items-center gap-3 px-4 py-3 border-b border-white/5"
        style={{ background: 'var(--color-surface)/80' }}>
        {/* Current user avatar + name + connection status */}
        <div className="flex items-center gap-2 min-w-0">
          <div className="relative shrink-0">
            <div
              className="w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-bold text-black"
              style={{ background: 'linear-gradient(135deg, var(--color-primary), var(--color-secondary))' }}
            >
              {displayName.slice(0, 2).toUpperCase()}
            </div>
            <div className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-[var(--color-background)] ${
              connectionStatus === 'connected' ? 'bg-green-400' :
              connectionStatus === 'reconnecting' ? 'bg-yellow-400 animate-pulse' :
              'bg-red-400'
            }`} />
          </div>
          <div className="flex flex-col leading-none min-w-0">
            <span className="text-xs font-semibold text-[var(--color-text)] truncate">{displayName}</span>
            <span className={`text-[10px] ${status.color}`}>{status.label}</span>
          </div>
        </div>

        <div className="flex-1" />

        {/* User count */}
        <motion.button
          whileHover={{ scale: 1.05 }}
          onClick={() => setShowUsers(v => !v)}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[var(--color-text)]/60 hover:text-[var(--color-text)] bg-[var(--color-surface)] border border-white/10 text-xs transition-colors"
        >
          <Users className="w-3.5 h-3.5" />
          <motion.span key={users.length} initial={{ y: -8 }} animate={{ y: 0 }}>
            {users.length}
          </motion.span>
        </motion.button>

        {/* Share */}
        <motion.button
          whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
          onClick={onShare}
          className="p-2 rounded-xl bg-[var(--color-surface)] border border-white/10 text-[var(--color-text)]/70 hover:text-[var(--color-primary)] transition-colors"
        >
          <Share2 className="w-4 h-4" />
        </motion.button>

        {/* File save */}
        <motion.button
          whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
          onClick={onSaveFile}
          className={`p-2 rounded-xl bg-[var(--color-surface)] border transition-colors ${hasFile
            ? 'border-[var(--color-primary)]/40 text-[var(--color-primary)]'
            : 'border-white/10 text-[var(--color-text)]/70 hover:text-[var(--color-primary)]'}`}
        >
          <HardDrive className="w-4 h-4" />
        </motion.button>

        {/* End chat */}
        <AnimatePresence>
          {confirmEnd ? (
            <motion.div key="confirm" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}
              className="flex items-center gap-1.5">
              <span className="text-[10px] text-red-300/80">End for everyone?</span>
              <button onClick={() => { onEndRoom(); setConfirmEnd(false) }}
                className="px-2 py-1 rounded-lg bg-red-600 text-white text-[10px] font-medium hover:bg-red-500 transition-colors">Yes</button>
              <button onClick={() => setConfirmEnd(false)}
                className="px-2 py-1 rounded-lg bg-white/10 text-[var(--color-text)]/60 text-[10px] hover:bg-white/20 transition-colors">No</button>
            </motion.div>
          ) : (
            <motion.button key="btn" whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
              onClick={() => setConfirmEnd(true)}
              title="End chat for everyone"
              className="p-2 rounded-xl bg-[var(--color-surface)] border border-white/10 text-red-400/60 hover:text-red-400 transition-colors">
              <PhoneOff className="w-4 h-4" />
            </motion.button>
          )}
        </AnimatePresence>

        {/* Notifications — always visible, state-based styling */}
        {notifPerm !== 'unsupported' && (
          <motion.button
            whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
            onClick={notifPerm !== 'denied' ? requestNotifications : undefined}
            title={
              notifPerm === 'granted' ? 'Notifications on' :
              notifPerm === 'denied' ? 'Notifications blocked — allow in browser settings' :
              'Enable notifications'
            }
            className={`p-2 rounded-xl bg-[var(--color-surface)] border transition-colors ${
              notifPerm === 'granted'
                ? 'border-[var(--color-primary)]/40 text-[var(--color-primary)]'
                : notifPerm === 'denied'
                ? 'border-red-500/20 text-red-400/60 cursor-not-allowed'
                : 'border-white/10 text-[var(--color-text)]/70 hover:text-[var(--color-primary)]'
            }`}
          >
            {notifPerm === 'granted' ? <BellRing className="w-4 h-4" /> :
             notifPerm === 'denied' ? <BellOff className="w-4 h-4" /> :
             <Bell className="w-4 h-4" />}
          </motion.button>
        )}

        {/* Theme panel */}
        <ThemePanel onShareTheme={onShareTheme} />
      </div>

      {/* Users panel */}
      <AnimatePresence>
        {showUsers && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden border-b border-white/5"
            style={{ background: 'var(--color-surface)/50' }}
          >
            <div className="flex flex-wrap gap-2 p-3">
              {users.map(u => (
                <div key={u.socketId}
                  className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs border border-white/10 text-[var(--color-text)]/70"
                  style={{ background: u.socketId === mySocketId ? 'var(--color-primary)/15' : '' }}>
                  <div className="w-1.5 h-1.5 rounded-full bg-green-400" />
                  {u.displayName}{u.socketId === mySocketId ? ' (you)' : ''}
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Room reset notice */}
      <AnimatePresence>
        {roomResetNotice && (
          <motion.div
            initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
            className="flex items-center gap-2 mx-4 mt-2 px-3 py-2 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-300/80"
          >
            <Info className="w-3.5 h-3.5 shrink-0" />
            Room may have been reset — waiting for others to rejoin.
          </motion.div>
        )}
      </AnimatePresence>

      {/* History restore bar */}
      <AnimatePresence>
        {showRestoreBar && onRestoreHistory && onDismissRestoreBar && (
          <HistoryRestoreBar onRestore={onRestoreHistory} onDismiss={onDismissRestoreBar} />
        )}
      </AnimatePresence>

      {/* Offline toasts */}
      <AnimatePresence>
        {offlineToasts.map(t => (
          <motion.div
            key={t.id}
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="flex items-center justify-center mx-4 mt-1"
          >
            <span className="text-[10px] px-3 py-1 rounded-full bg-red-900/30 border border-red-500/20 text-red-300/70">
              {t.name} went offline
            </span>
          </motion.div>
        ))}
      </AnimatePresence>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto py-4 px-4 space-y-0 scrollbar-thin scrollbar-thumb-white/10">
        <AnimatePresence>
          {messages.map(msg => (
            <MessageBubble
              key={msg.id}
              message={msg}
              isMine={!!msg.isMine}
              onExpire={onExpire}
            />
          ))}
        </AnimatePresence>

        <AnimatePresence>
          {typingUsers.map(name => <TypingIndicator key={name} name={name} />)}
        </AnimatePresence>

        <div ref={bottomRef} />
      </div>

      {/* Footer */}
      <div className="px-4 pb-4 pt-2 space-y-2 border-t border-white/5"
        style={{ background: 'var(--color-surface)/40' }}>
        {/* Timer picker + save status */}
        <div className="flex items-center gap-3">
          <DisappearTimerPicker
            value={disappearMs}
            onChange={setDisappearMs}
            roomDefault={defaultDisappearMs}
          />
          {saveStatusLabel && (
            <motion.span
              key={saveStatus}
              initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }}
              className={`text-xs ${saveStatusLabel.color}`}
            >
              {saveStatusLabel.text}
            </motion.span>
          )}
        </div>

        {/* Input row */}
        <div className="flex items-end gap-2">
          <div className="flex-1 relative">
            <textarea
              value={input}
              onChange={(e) => { setInput(e.target.value); onTyping() }}
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend() } }}
              placeholder="Type a message… (Enter to send)"
              rows={1}
              className="w-full resize-none px-4 py-3 rounded-2xl bg-[var(--color-surface)] border border-white/10 text-[var(--color-text)] placeholder-[var(--color-text)]/30 outline-none focus:border-[var(--color-primary)]/50 focus:ring-1 focus:ring-[var(--color-primary)]/30 transition-all text-sm leading-relaxed"
              style={{ maxHeight: 120 }}
              onInput={(e) => {
                const t = e.target as HTMLTextAreaElement
                t.style.height = 'auto'
                t.style.height = Math.min(t.scrollHeight, 120) + 'px'
              }}
            />
          </div>
          <motion.button
            whileHover={{ scale: 1.08 }}
            whileTap={{ scale: 0.92 }}
            transition={{ type: 'spring', stiffness: 400, damping: 17 }}
            onClick={handleSend}
            disabled={!input.trim() || connectionStatus !== 'connected'}
            className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 disabled:opacity-30 transition-all"
            style={{
              background: input.trim() ? 'linear-gradient(135deg, var(--color-primary), var(--color-secondary))' : 'var(--color-surface)',
              boxShadow: input.trim() ? '0 0 20px var(--color-primary)' : 'none',
              border: '1px solid rgba(255,255,255,0.1)',
            }}
          >
            <Send className="w-4 h-4 text-black" style={{ color: input.trim() ? 'black' : 'var(--color-text)' }} />
          </motion.button>
        </div>
      </div>
    </div>
  )
}
