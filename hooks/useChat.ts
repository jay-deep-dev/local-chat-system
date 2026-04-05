'use client'
import { useEffect, useRef, useState, useCallback } from 'react'
import { v4 as uuidv4 } from 'uuid'
import { getSocket } from '@/lib/socket'
import { encrypt, decrypt } from '@/lib/crypto'
import type {
  Message,
  MessagePlaintext,
  RoomUser,
  ConnectionStatus,
  ReceiveMessagePayload,
  ChatTheme,
} from '@/types/chat'

interface UseChatOptions {
  roomId: string
  cryptoKey: CryptoKey
  displayName: string
  socketId: string | null
  maxSize?: number
  onThemeShare?: (theme: ChatTheme, fromName: string) => void
  onFirstMessage?: () => void
  onSaveMessage?: (line: { ts: number; payload: string }) => void
  onRoomEnded?: (by: string) => void
}

export function useChat(options: UseChatOptions | null) {
  const roomId = options?.roomId ?? ''
  const cryptoKey = options?.cryptoKey ?? null
  const displayName = options?.displayName ?? ''
  const socketId = options?.socketId ?? null
  const maxSize = options?.maxSize
  const onThemeShare = options?.onThemeShare
  const onFirstMessage = options?.onFirstMessage
  const onSaveMessage = options?.onSaveMessage
  const onRoomEnded = options?.onRoomEnded
  const ready = !!options && !!cryptoKey && !!displayName && !!roomId
  const [messages, setMessages] = useState<Message[]>([])
  const [users, setUsers] = useState<RoomUser[]>([])
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>('disconnected')
  const [roomResetNotice, setRoomResetNotice] = useState(false)
  const [typingUsers, setTypingUsers] = useState<string[]>([])
  const firstMessageSent = useRef(false)
  const typingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const sentPayloads = useRef(new Set<string>())
  const offlineToastNames = useRef(new Set<string>())
  const onSaveMessageRef = useRef(onSaveMessage)
  const onThemeShareRef = useRef(onThemeShare)
  const onRoomEndedRef = useRef(onRoomEnded)
  const socketIdRef = useRef(socketId)
  useEffect(() => { onSaveMessageRef.current = onSaveMessage }, [onSaveMessage])
  useEffect(() => { onThemeShareRef.current = onThemeShare }, [onThemeShare])
  useEffect(() => { onRoomEndedRef.current = onRoomEnded }, [onRoomEnded])
  useEffect(() => { socketIdRef.current = socketId }, [socketId])

  const [defaultDisappearMs, setDefaultDisappearMs] = useState(0)
  const [offlineToasts, setOfflineToasts] = useState<Array<{ id: string; name: string }>>([])

  // Send a plaintext message (encrypts before sending)
  const sendMessage = useCallback(async (
    text: string,
    disappearMs: number | null = null,
    type: 'message' | 'theme-share' = 'message',
    theme?: ChatTheme
  ) => {
    if (!cryptoKey || !displayName || !roomId) return
    const socket = getSocket()
    const plaintext: MessagePlaintext = { from: displayName, text, disappearMs, type, theme }
    const encryptedPayload = await encrypt(cryptoKey, JSON.stringify(plaintext))
    const timestamp = Date.now()

    if (!firstMessageSent.current) {
      firstMessageSent.current = true
      onFirstMessage?.()
    }

    sentPayloads.current.add(encryptedPayload)
    socket.emit('send-message', { roomId, encryptedPayload, timestamp })
    // Don't save here — server echoes back via receive-message, which saves it once
  }, [cryptoKey, displayName, roomId, onFirstMessage])

  // Share a theme encrypted as a chat message
  const shareTheme = useCallback(async (theme: ChatTheme) => {
    await sendMessage(`[Shared a theme: ${theme.name}]`, null, 'theme-share', theme)
  }, [sendMessage])

  // Expire (remove) a message from UI
  const expireMessage = useCallback((id: string) => {
    setMessages(prev => prev.filter(m => m.id !== id))
  }, [])

  // Prepend history messages (from saved file) with a separator
  const injectHistoryMessages = useCallback((historyMsgs: Message[]) => {
    if (historyMsgs.length === 0) return
    // Mark messages sent by this user so they align right
    const tagged = historyMsgs.map(m => ({
      ...m,
      isMine: !!(displayName && m.plaintext?.from === displayName),
    }))
    const separator: Message = {
      id: uuidv4(),
      senderId: 'history',
      senderName: '',
      timestamp: historyMsgs[historyMsgs.length - 1].timestamp,
      plaintext: { from: '', text: '', disappearMs: null, type: 'history-separator' },
      encryptedPayload: '',
      fromHistory: true,
    }
    setMessages(prev => [...tagged, separator, ...prev])
  }, [displayName])

  // Emit typing indicator
  const emitTyping = useCallback(() => {
    const socket = getSocket()
    socket.emit('typing', { roomId, displayName })
  }, [roomId, displayName])

  // End the room for all participants
  const endRoom = useCallback(() => {
    const socket = getSocket()
    socket.emit('end-room', { roomId })
  }, [roomId])

  useEffect(() => {
    if (!ready) return
    const socket = getSocket()

    const joinRoom = () => {
      setConnectionStatus('connected')
      socket.emit('join-room', { roomId, displayName, maxSize })
    }

    const handleRoomEnded = ({ by }: { by: string }) => {
      onRoomEndedRef.current?.(by)
    }

    const handleRoomUsers = ({ users }: { users: RoomUser[] }) => {
      setUsers(users)
      setRoomResetNotice(users.length === 1)
    }

    const handleUserJoined = ({ socketId: sid, displayName: name, userCount }: any) => {
      setUsers(prev => [...prev.filter(u => u.socketId !== sid), { socketId: sid, displayName: name }])
      if (userCount > 1) setRoomResetNotice(false)
    }

    const handleUserLeft = ({ socketId: sid, displayName: name }: any) => {
      setUsers(prev => prev.filter(u => u.socketId !== sid))
      // Deduplicate: skip if toast for this user is already showing
      if (offlineToastNames.current.has(name)) return
      offlineToastNames.current.add(name)
      const toastId = uuidv4()
      setOfflineToasts(prev => [...prev, { id: toastId, name }])
      setTimeout(() => {
        setOfflineToasts(prev => prev.filter(t => t.id !== toastId))
        offlineToastNames.current.delete(name)
      }, 4000)
    }

    const handleReceiveMessage = async (payload: ReceiveMessagePayload) => {
      const { encryptedPayload, senderId, senderName, timestamp } = payload
      let plaintext: MessagePlaintext | null = null
      try {
        const raw = await decrypt(cryptoKey, encryptedPayload)
        plaintext = JSON.parse(raw) as MessagePlaintext
      } catch {
        plaintext = null
      }

      // Handle theme share
      if (plaintext?.type === 'theme-share' && plaintext.theme && senderId !== socketIdRef.current) {
        onThemeShareRef.current?.(plaintext.theme, senderName)
      }

      const effectiveDisappearMs = plaintext?.disappearMs ?? defaultDisappearMs
      const disappearAt = effectiveDisappearMs > 0 ? timestamp + effectiveDisappearMs : undefined

      const isMine = sentPayloads.current.has(encryptedPayload)
      if (isMine) sentPayloads.current.delete(encryptedPayload)

      const msg: Message = {
        id: uuidv4(),
        senderId,
        senderName,
        timestamp,
        plaintext,
        encryptedPayload,
        disappearAt,
        isMine,
      }
      setMessages(prev => [...prev, msg])
      onSaveMessageRef.current?.({ ts: timestamp, payload: encryptedPayload })

      // Push notification when tab is hidden
      if (!isMine && (document.hidden || !document.hasFocus()) && Notification.permission === 'granted' && plaintext?.type !== 'theme-share') {
        new Notification(`${senderName} in CipherChat`, {
          body: plaintext?.text ?? 'New message',
          icon: '/favicon.ico',
          tag: 'cipherchat-msg',
          renotify: true,
        })
      }
    }

    const handleTyping = ({ displayName: name, socketId: sid }: any) => {
      if (sid === socketIdRef.current) return
      setTypingUsers(prev => prev.includes(name) ? prev : [...prev, name])
      if (typingTimerRef.current) clearTimeout(typingTimerRef.current)
      typingTimerRef.current = setTimeout(() => {
        setTypingUsers(prev => prev.filter(n => n !== name))
      }, 2000)
    }

    socket.on('connect', joinRoom)
    socket.on('disconnect', () => setConnectionStatus('disconnected'))
    socket.on('reconnect_attempt', () => setConnectionStatus('reconnecting'))
    socket.on('room-users', handleRoomUsers)
    socket.on('user-joined', handleUserJoined)
    socket.on('user-left', handleUserLeft)
    socket.on('receive-message', handleReceiveMessage)
    socket.on('typing', handleTyping)
    socket.on('room-ended', handleRoomEnded)

    if (socket.connected) joinRoom()

    return () => {
      socket.off('connect', joinRoom)
      socket.off('disconnect')
      socket.off('reconnect_attempt')
      socket.off('room-users', handleRoomUsers)
      socket.off('user-joined', handleUserJoined)
      socket.off('user-left', handleUserLeft)
      socket.off('receive-message', handleReceiveMessage)
      socket.off('typing', handleTyping)
      socket.off('room-ended', handleRoomEnded)
    }
  }, [ready, roomId, cryptoKey, displayName, maxSize, defaultDisappearMs])

  return {
    messages,
    users,
    connectionStatus,
    roomResetNotice,
    typingUsers,
    defaultDisappearMs,
    offlineToasts,
    setDefaultDisappearMs,
    sendMessage,
    shareTheme,
    expireMessage,
    emitTyping,
    endRoom,
    injectHistoryMessages,
  }
}
