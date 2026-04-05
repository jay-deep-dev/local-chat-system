import { decrypt } from '@/lib/crypto'
import { readAllLines, rewriteFile, downloadLines } from '@/lib/file-save'
import type { Message, MessagePlaintext, RawFileLine } from '@/types/chat'
import { v4 as uuidv4 } from 'uuid'

/** Open a file for reading history (read-only picker) */
export async function openHistoryFile(): Promise<FileSystemFileHandle | null> {
  if (typeof window === 'undefined' || !('showOpenFilePicker' in window)) return null
  try {
    // @ts-ignore
    const [handle] = await window.showOpenFilePicker({
      types: [{ description: 'Encrypted Chat History', accept: { 'text/plain': ['.txt'] } }],
    })
    return handle
  } catch {
    return null
  }
}

/** Decrypt all lines using the provided key */
export async function decryptLines(
  lines: RawFileLine[],
  key: CryptoKey
): Promise<Message[]> {
  const results: Message[] = []
  for (const line of lines) {
    try {
      const text = await decrypt(key, line.payload)
      const plaintext: MessagePlaintext = JSON.parse(text)
      results.push({
        id: uuidv4(),
        senderId: '',
        senderName: plaintext.from,
        timestamp: line.ts,
        plaintext,
        encryptedPayload: line.payload,
      })
    } catch {
      // skip unreadable lines (wrong key or corrupted)
    }
  }
  return results
}

/** Filter messages by date range (inclusive) */
export function filterByDateRange(
  messages: Message[],
  from: Date | null,
  to: Date | null
): Message[] {
  return messages.filter((m) => {
    const ts = m.timestamp
    if (from && ts < from.getTime()) return false
    if (to && ts > to.getTime() + 86_400_000) return false // include full "to" day
    return true
  })
}

/** Delete messages in date range from the file, rewriting remaining lines */
export async function deleteByDateRange(
  handle: FileSystemFileHandle,
  from: Date | null,
  to: Date | null
): Promise<void> {
  const lines = await readAllLines(handle)
  const kept = lines.filter((l) => {
    const ts = l.ts
    if (from && ts < from.getTime()) return true
    if (to && ts > to.getTime() + 86_400_000) return true
    return false
  })
  await rewriteFile(handle, kept)
}

/** Download a filtered subset as a new encrypted file */
export function exportRange(messages: Message[], label: string): void {
  const lines: RawFileLine[] = messages.map((m) => ({
    ts: m.timestamp,
    payload: m.encryptedPayload,
  }))
  downloadLines(lines, `chat-export-${label}.txt`)
}
