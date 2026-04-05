'use client'
import { useEffect, useState, useCallback, use, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { importKey } from '@/lib/crypto'
import { getSocket } from '@/lib/socket'
import { useChat } from '@/hooks/useChat'
import { useFileHistory } from '@/hooks/useFileHistory'
import { useTheme } from '@/hooks/useTheme'
import ChatWindow from '@/components/chat/ChatWindow'
import JoinPrompt from '@/components/ui/JoinPrompt'
import ShareModal from '@/components/modals/ShareModal'
import FilePickerPrompt from '@/components/modals/FilePickerPrompt'
import ThemeSharePrompt from '@/components/modals/ThemeSharePrompt'
import PageTransition from '@/components/ui/PageTransition'
import type { ChatTheme } from '@/types/chat'

interface Props {
  params: Promise<{ roomId: string }>
}

export default function ChatPage({ params }: Props) {
  const { roomId } = use(params)
  const router = useRouter()

  const [cryptoKey, setCryptoKey] = useState<CryptoKey | null>(null)
  const [displayName, setDisplayName] = useState<string>('')
  const [socketId, setSocketId] = useState<string | null>(null)
  const [shareOpen, setShareOpen] = useState(false)
  const [filePromptOpen, setFilePromptOpen] = useState(false)
  const [pendingTheme, setPendingTheme] = useState<{ theme: ChatTheme; fromName: string } | null>(null)
  const [fullUrl, setFullUrl] = useState('')
  const [roomEndedMsg, setRoomEndedMsg] = useState<string | null>(null)

  const [showRestoreBar, setShowRestoreBar] = useState(false)

  // Read maxSize from URL query param (set by room creator)
  const maxSize = typeof window !== 'undefined'
    ? parseInt(new URLSearchParams(window.location.search).get('max') || '') || undefined
    : undefined

  const { applyTheme } = useTheme()
  const {
    fileHandle, saveStatus, saveMessage, openNewFile, openExistingFile,
    restoreFromIndexedDB, autoRestoreReady, wrongFileError, dismissWrongFileError,
    hasFile, isSupported,
  } = useFileHistory(cryptoKey, roomId, displayName)

  // Load key from URL hash on mount
  useEffect(() => {
    const hash = window.location.hash.slice(1)
    setFullUrl(window.location.href)

    if (!hash) {
      router.replace('/?error=invalid-key')
      return
    }

    importKey(hash)
      .then(key => {
        setCryptoKey(key)
        // Show restore bar if user previously saved a file for this room
        if (sessionStorage.getItem(`chatfile-${roomId}`) === 'saved') {
          setShowRestoreBar(true)
        }
      })
      .catch(() => router.replace('/?error=invalid-key'))

    // Track socket ID
    const socket = getSocket()
    const onConnect = () => setSocketId(socket.id ?? null)
    socket.on('connect', onConnect)
    if (socket.connected) setSocketId(socket.id ?? null)
    return () => { socket.off('connect', onConnect) }
  }, [router])

  // Load display name from sessionStorage
  useEffect(() => {
    const saved = sessionStorage.getItem(`display-name-${roomId}`)
    if (saved) setDisplayName(saved)
  }, [roomId])

  const handleJoin = useCallback((name: string) => {
    sessionStorage.setItem(`display-name-${roomId}`, name)
    setDisplayName(name)
  }, [roomId])

  const handleThemeShare = useCallback((theme: ChatTheme, fromName: string) => {
    setPendingTheme({ theme, fromName })
  }, [])

  const handleRoomEnded = useCallback((by: string) => {
    setRoomEndedMsg(`${by} ended the chat`)
  }, [])

  const handleFirstMessage = useCallback(() => {
    // Don't prompt if a file is already active (auto-restored from IndexedDB)
    if (!hasFile && isSupported) setFilePromptOpen(true)
  }, [hasFile, isSupported])

  const handleSaveMessage = useCallback((line: { ts: number; payload: string }) => {
    saveMessage(line)
  }, [saveMessage])

  const {
    messages, users, connectionStatus, roomResetNotice,
    typingUsers, defaultDisappearMs, offlineToasts, sendMessage, shareTheme, expireMessage, emitTyping,
    endRoom, injectHistoryMessages,
  } = useChat(
    cryptoKey && displayName
      ? {
          roomId,
          cryptoKey,
          displayName,
          socketId,
          maxSize,
          onThemeShare: handleThemeShare,
          onFirstMessage: handleFirstMessage,
          onSaveMessage: handleSaveMessage,
          onRoomEnded: handleRoomEnded,
        }
      : null
  )

  // When IndexedDB handle is available, auto-restore silently
  useEffect(() => {
    if (autoRestoreReady && cryptoKey && displayName) {
      setShowRestoreBar(false)
      restoreFromIndexedDB().then(msgs => injectHistoryMessages(msgs))
    }
  }, [autoRestoreReady, cryptoKey, displayName, restoreFromIndexedDB, injectHistoryMessages])

  const handleRestoreHistory = useCallback(async () => {
    setShowRestoreBar(false)
    const historyMsgs = await openExistingFile()
    injectHistoryMessages(historyMsgs)
  }, [openExistingFile, injectHistoryMessages])

  const handleDismissRestoreBar = useCallback(() => {
    setShowRestoreBar(false)
    sessionStorage.removeItem(`chatfile-${roomId}`)
  }, [roomId])

  // Don't render chat until key loaded
  if (!cryptoKey) {
    return (
      <div className="min-h-screen flex items-center justify-center"
        style={{ background: 'var(--color-background)' }}>
        <div className="w-6 h-6 rounded-full border-2 border-[var(--color-primary)]/30 border-t-[var(--color-primary)] animate-spin" />
      </div>
    )
  }

  return (
    <PageTransition className="h-screen flex flex-col overflow-hidden">
      {/* Join prompt overlay */}
      {!displayName && <JoinPrompt onJoin={handleJoin} />}

      {/* Main chat */}
      {displayName && (
        <ChatWindow
          messages={messages}
          users={users}
          mySocketId={socketId}
          displayName={displayName}
          connectionStatus={connectionStatus}
          typingUsers={typingUsers}
          defaultDisappearMs={defaultDisappearMs}
          saveStatus={saveStatus}
          hasFile={hasFile}
          isFileSupported={isSupported}
          roomResetNotice={roomResetNotice}
          onSend={sendMessage}
          onShare={() => setShareOpen(true)}
          onSaveFile={openNewFile}
          onExpire={expireMessage}
          onShareTheme={shareTheme}
          onTyping={emitTyping}
          onEndRoom={endRoom}
          offlineToasts={offlineToasts ?? []}
          showRestoreBar={showRestoreBar && !!displayName && isSupported}
          onRestoreHistory={handleRestoreHistory}
          onDismissRestoreBar={handleDismissRestoreBar}
        />
      )}

      {/* Room ended overlay */}
      {roomEndedMsg && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm">
          <div className="flex flex-col items-center gap-4 p-8 rounded-2xl bg-[var(--color-surface)] border border-white/10 shadow-2xl text-center">
            <div className="w-14 h-14 rounded-full bg-red-500/20 flex items-center justify-center">
              <span className="text-2xl">🔴</span>
            </div>
            <p className="text-[var(--color-text)] font-semibold">{roomEndedMsg}</p>
            <button
              onClick={() => router.push('/')}
              className="px-6 py-2.5 rounded-xl text-sm font-medium text-black transition-opacity hover:opacity-80"
              style={{ background: 'linear-gradient(135deg, var(--color-primary), var(--color-secondary))' }}
            >
              Back to home
            </button>
          </div>
        </div>
      )}

      {/* Wrong file error toast */}
      {wrongFileError && (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 px-4 py-2.5 rounded-xl bg-red-900/80 border border-red-500/30 text-red-300 text-xs shadow-lg backdrop-blur-sm">
          <span>Unable to read history — wrong file or room key.</span>
          <button onClick={dismissWrongFileError} className="ml-1 opacity-60 hover:opacity-100">✕</button>
        </div>
      )}

      {/* Modals */}
      <ShareModal open={shareOpen} onClose={() => setShareOpen(false)} url={fullUrl} />

      <FilePickerPrompt
        open={filePromptOpen}
        onAccept={async () => {
          setFilePromptOpen(false)
          const historyMsgs = await openNewFile()
          sessionStorage.setItem(`chatfile-${roomId}`, 'saved')
          injectHistoryMessages(historyMsgs)
        }}
        onSkip={() => setFilePromptOpen(false)}
      />

      {pendingTheme && (
        <ThemeSharePrompt
          open={!!pendingTheme}
          theme={pendingTheme.theme}
          fromName={pendingTheme.fromName}
          onAccept={() => { applyTheme(pendingTheme.theme); setPendingTheme(null) }}
          onDismiss={() => setPendingTheme(null)}
        />
      )}
    </PageTransition>
  )
}
