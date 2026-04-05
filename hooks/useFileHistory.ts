'use client'
import { useState, useCallback, useEffect } from 'react'
import { openSaveFile, appendMessage, readAllLines, isFileSystemSupported } from '@/lib/file-save'
import { decryptLines, openHistoryFile } from '@/lib/history'
import { saveFileHandle, loadFileHandle, requestHandlePermission } from '@/lib/file-storage'
import type { RawFileLine, Message } from '@/types/chat'

type SaveStatus = 'idle' | 'saving' | 'saved' | 'error'

export function useFileHistory(cryptoKey: CryptoKey | null = null, roomId: string = '', displayName: string = '') {
  const [fileHandle, setFileHandle] = useState<FileSystemFileHandle | null>(null)
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle')
  const [prompted, setPrompted] = useState(false)
  const [wrongFileError, setWrongFileError] = useState(false)
  // null = not yet checked, true = auto-restore ready, false = user must pick
  const [autoRestoreHandle, setAutoRestoreHandle] = useState<FileSystemFileHandle | null>(null)
  const [autoRestoreReady, setAutoRestoreReady] = useState(false)

  // Stable key: roomId + displayName so two users in same browser don't share a handle
  const storageKey = displayName ? `${roomId}-${displayName}` : roomId

  // On mount, try to load saved handle from IndexedDB
  useEffect(() => {
    if (!isFileSystemSupported() || !roomId || !displayName) return
    loadFileHandle(storageKey).then(async handle => {
      if (!handle) return
      const granted = await requestHandlePermission(handle)
      if (granted) {
        setAutoRestoreHandle(handle)
        setAutoRestoreReady(true)
      }
    }).catch(() => {/* ignore */})
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomId, displayName])

  const loadHistoryFromHandle = useCallback(async (
    handle: FileSystemFileHandle
  ): Promise<{ msgs: Message[]; error: boolean }> => {
    if (!cryptoKey) return { msgs: [], error: false }
    try {
      const lines = await readAllLines(handle)
      if (lines.length === 0) return { msgs: [], error: false }
      const msgs = await decryptLines(lines, cryptoKey)
      if (msgs.length === 0) {
        // File had content but nothing decrypted — wrong file/key
        return { msgs: [], error: true }
      }
      return { msgs: msgs.map(m => ({ ...m, fromHistory: true })), error: false }
    } catch {
      return { msgs: [], error: true }
    }
  }, [cryptoKey])

  const promptToSave = useCallback(async () => {
    if (prompted || !isFileSystemSupported()) return
    setPrompted(true)
    const handle = await openSaveFile()
    if (handle) setFileHandle(handle)
  }, [prompted])

  const saveMessage = useCallback(async (line: RawFileLine) => {
    if (!fileHandle) return
    setSaveStatus('saving')
    try {
      await appendMessage(fileHandle, line)
      setSaveStatus('saved')
      setTimeout(() => setSaveStatus('idle'), 1500)
    } catch {
      setSaveStatus('error')
    }
  }, [fileHandle])

  /** Open a save file picker, persist handle to IndexedDB, and load any existing history */
  const openNewFile = useCallback(async (): Promise<Message[]> => {
    const handle = await openSaveFile()
    if (!handle) return []
    setFileHandle(handle)
    setPrompted(true)
    if (roomId) saveFileHandle(storageKey, handle).catch(() => {})
    const { msgs, error } = await loadHistoryFromHandle(handle)
    if (error) setWrongFileError(true)
    return msgs
  }, [loadHistoryFromHandle, roomId, storageKey])

  /** Restore from the auto-detected IndexedDB handle (called on refresh) */
  const restoreFromIndexedDB = useCallback(async (): Promise<Message[]> => {
    if (!autoRestoreHandle) return []
    setFileHandle(autoRestoreHandle)
    setPrompted(true)
    setAutoRestoreReady(false)
    const { msgs, error } = await loadHistoryFromHandle(autoRestoreHandle)
    if (error) setWrongFileError(true)
    return msgs
  }, [autoRestoreHandle, loadHistoryFromHandle])

  /** Open an existing file, restore history, and set it as the active save handle */
  const openExistingFile = useCallback(async (): Promise<Message[]> => {
    const handle = await openHistoryFile()
    if (!handle) return []
    // Request write access so future messages append to the same file
    const granted = await requestHandlePermission(handle)
    if (granted) {
      setFileHandle(handle)
      setPrompted(true)
      if (roomId) saveFileHandle(storageKey, handle).catch(() => {})
    }
    const { msgs, error } = await loadHistoryFromHandle(handle)
    if (error) setWrongFileError(true)
    return msgs
  }, [loadHistoryFromHandle, roomId, storageKey])

  const dismissWrongFileError = useCallback(() => setWrongFileError(false), [])

  return {
    fileHandle,
    saveStatus,
    prompted,
    wrongFileError,
    autoRestoreReady,
    saveMessage,
    openNewFile,
    openExistingFile,
    restoreFromIndexedDB,
    promptToSave,
    dismissWrongFileError,
    hasFile: !!fileHandle,
    isSupported: isFileSystemSupported(),
  }
}
