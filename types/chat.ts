export interface ChatTheme {
  id: string
  name: string
  mode: 'dark' | 'light'
  primary: string
  secondary: string
  background: string
  surface: string
  text: string
  accent: string
}

export interface MessagePlaintext {
  from: string
  text: string
  disappearMs: number | null // null = use room default; 0 = never
  type?: 'message' | 'theme-share' | 'history-separator'
  theme?: ChatTheme
}

export interface Message {
  id: string
  senderId: string
  senderName: string
  timestamp: number
  plaintext: MessagePlaintext | null
  encryptedPayload: string
  disappearAt?: number // computed: timestamp + disappearMs
  expired?: boolean
  fromHistory?: boolean // injected from saved file on reload
  isMine?: boolean     // true if sent by this client (tracked by encrypted payload)
}

export interface RoomUser {
  socketId: string
  displayName: string
}

export interface RawFileLine {
  ts: number
  payload: string
}

export interface RoomMeta {
  type: 'room-meta'
  defaultDisappearMs: number
  roomName?: string
}

export type DisappearOption = {
  label: string
  ms: number
}

export const DISAPPEAR_OPTIONS: DisappearOption[] = [
  { label: '10 seconds', ms: 10_000 },
  { label: '30 seconds', ms: 30_000 },
  { label: '1 minute', ms: 60_000 },
  { label: '5 minutes', ms: 5 * 60_000 },
  { label: '1 hour', ms: 60 * 60_000 },
  { label: '24 hours', ms: 24 * 60 * 60_000 },
  { label: '7 days', ms: 7 * 24 * 60 * 60_000 },
  { label: 'Never', ms: 0 },
]

export type ConnectionStatus = 'connected' | 'reconnecting' | 'disconnected'

export interface SendMessagePayload {
  roomId: string
  encryptedPayload: string
  timestamp: number
}

export interface ReceiveMessagePayload {
  encryptedPayload: string
  senderId: string
  senderName: string
  timestamp: number
}
