// AES-256-GCM encryption/decryption using the Web Crypto API
// Key travels ONLY in the URL hash — never sent to the server

function b64urlEncode(buf: ArrayBuffer): string {
  const bytes = new Uint8Array(buf)
  let binary = ''
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i])
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function b64urlDecode(s: string): ArrayBuffer {
  const padded = s.replace(/-/g, '+').replace(/_/g, '/').padEnd(
    s.length + ((4 - (s.length % 4)) % 4), '='
  )
  const binary = atob(padded)
  const buf = new ArrayBuffer(binary.length)
  const view = new Uint8Array(buf)
  for (let i = 0; i < binary.length; i++) view[i] = binary.charCodeAt(i)
  return buf
}

/** Generate a fresh AES-256-GCM key (extractable=true so we can export to URL) */
export async function generateKey(): Promise<CryptoKey> {
  return crypto.subtle.generateKey(
    { name: 'AES-GCM', length: 256 },
    true, // extractable — needed to export for URL hash
    ['encrypt', 'decrypt']
  )
}

/** Export key to base64url string for embedding in URL hash */
export async function exportKey(key: CryptoKey): Promise<string> {
  const raw = await crypto.subtle.exportKey('raw', key)
  return b64urlEncode(raw)
}

/**
 * Import key from base64url string.
 * extractable=false — prevents re-export from the recipient's browser
 */
export async function importKey(b64: string): Promise<CryptoKey> {
  const raw = b64urlDecode(b64)
  return crypto.subtle.importKey(
    'raw',
    raw,
    'AES-GCM',
    false, // NOT extractable once imported — security requirement
    ['encrypt', 'decrypt']
  )
}

/** Encrypt any string. Returns base64url(iv[12] + ciphertext) */
export async function encrypt(key: CryptoKey, plaintext: string): Promise<string> {
  const ivBuf = new ArrayBuffer(12)
  crypto.getRandomValues(new Uint8Array(ivBuf))
  const encoded = new TextEncoder().encode(plaintext)
  const ciphertext = await crypto.subtle.encrypt({ name: 'AES-GCM', iv: ivBuf }, key, encoded)
  const combined = new ArrayBuffer(12 + ciphertext.byteLength)
  new Uint8Array(combined).set(new Uint8Array(ivBuf), 0)
  new Uint8Array(combined).set(new Uint8Array(ciphertext), 12)
  return b64urlEncode(combined)
}

/** Decrypt base64url(iv[12] + ciphertext) back to plaintext string */
export async function decrypt(key: CryptoKey, payload: string): Promise<string> {
  const combined = b64urlDecode(payload)
  const iv = combined.slice(0, 12)
  const ciphertext = combined.slice(12)
  const decrypted = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, ciphertext)
  return new TextDecoder().decode(decrypted)
}
