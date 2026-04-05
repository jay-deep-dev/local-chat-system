import type { RawFileLine } from '@/types/chat'

export function isFileSystemSupported(): boolean {
  return typeof window !== 'undefined' && 'showSaveFilePicker' in window
}

/** Prompt user to pick/create a .txt save file */
export async function openSaveFile(): Promise<FileSystemFileHandle | null> {
  if (!isFileSystemSupported()) return null
  try {
    // @ts-ignore — File System Access API types
    const handle = await window.showSaveFilePicker({
      suggestedName: `chat-history-${Date.now()}.txt`,
      types: [{ description: 'Encrypted Chat History', accept: { 'text/plain': ['.txt'] } }],
    })
    return handle
  } catch {
    return null
  }
}

/** Append a single encrypted line to the file */
export async function appendMessage(
  handle: FileSystemFileHandle,
  line: RawFileLine
): Promise<void> {
  const writable = await (handle as any).createWritable({ keepExistingData: true })
  const file = await (handle as any).getFile()
  await writable.seek(file.size)
  await writable.write(JSON.stringify(line) + '\n')
  await writable.close()
}

/** Read all lines from the file */
export async function readAllLines(handle: FileSystemFileHandle): Promise<RawFileLine[]> {
  const file = await (handle as any).getFile()
  const text: string = await file.text()
  return text
    .split('\n')
    .filter(Boolean)
    .map((l: string) => {
      try {
        return JSON.parse(l) as RawFileLine
      } catch {
        return null
      }
    })
    .filter(Boolean) as RawFileLine[]
}

/** Rewrite the file with the given lines (used for deletion) */
export async function rewriteFile(
  handle: FileSystemFileHandle,
  lines: RawFileLine[]
): Promise<void> {
  const writable = await (handle as any).createWritable()
  for (const line of lines) {
    await writable.write(JSON.stringify(line) + '\n')
  }
  await writable.close()
}

/** Trigger a download of lines as a new encrypted file */
export function downloadLines(lines: RawFileLine[], filename: string): void {
  const content = lines.map((l) => JSON.stringify(l)).join('\n')
  const blob = new Blob([content], { type: 'text/plain' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}
