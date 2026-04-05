import type { ChatTheme } from '@/types/chat'
export type { ChatTheme }

export const PRESET_THEMES: ChatTheme[] = [
  {
    id: 'midnight-ocean',
    name: 'Midnight Ocean',
    mode: 'dark',
    primary: '#00d4ff',
    secondary: '#0066cc',
    background: '#020b18',
    surface: '#071829',
    text: '#e2f4ff',
    accent: '#00ffcc',
  },
  {
    id: 'neon-tokyo',
    name: 'Neon Tokyo',
    mode: 'dark',
    primary: '#ff0080',
    secondary: '#7b00ff',
    background: '#050011',
    surface: '#120022',
    text: '#f0e6ff',
    accent: '#00fff0',
  },
  {
    id: 'obsidian',
    name: 'Obsidian',
    mode: 'dark',
    primary: '#a78bfa',
    secondary: '#6d28d9',
    background: '#0a0a0f',
    surface: '#13131f',
    text: '#e8e8f0',
    accent: '#c4b5fd',
  },
  {
    id: 'cyberpunk',
    name: 'Cyberpunk',
    mode: 'dark',
    primary: '#ffe600',
    secondary: '#ff4500',
    background: '#060612',
    surface: '#0d0d20',
    text: '#fff',
    accent: '#00ff9f',
  },
  {
    id: 'arctic',
    name: 'Arctic',
    mode: 'dark',
    primary: '#64d2ff',
    secondary: '#007aff',
    background: '#0a1628',
    surface: '#102040',
    text: '#dce9ff',
    accent: '#5ae4c4',
  },
  {
    id: 'forest',
    name: 'Forest',
    mode: 'dark',
    primary: '#00e676',
    secondary: '#00796b',
    background: '#030f07',
    surface: '#071a0d',
    text: '#d4f0dc',
    accent: '#76ff03',
  },
  {
    id: 'sakura',
    name: 'Sakura',
    mode: 'light',
    primary: '#e91e8c',
    secondary: '#c2185b',
    background: '#fff0f5',
    surface: '#ffffff',
    text: '#1a001a',
    accent: '#ff4d94',
  },
  {
    id: 'sunset',
    name: 'Sunset',
    mode: 'light',
    primary: '#ff6b35',
    secondary: '#f7c59f',
    background: '#fff8f5',
    surface: '#ffffff',
    text: '#1a0a00',
    accent: '#ff3d00',
  },
  {
    id: 'arctic-light',
    name: 'Arctic Light',
    mode: 'light',
    primary: '#0077cc',
    secondary: '#00aaff',
    background: '#f0f8ff',
    surface: '#ffffff',
    text: '#001428',
    accent: '#0055aa',
  },
  {
    id: 'emerald',
    name: 'Emerald',
    mode: 'light',
    primary: '#00897b',
    secondary: '#00bcd4',
    background: '#f0faf9',
    surface: '#ffffff',
    text: '#002020',
    accent: '#00695c',
  },
]

export const DEFAULT_THEME = PRESET_THEMES[0]
const STORAGE_KEY = 'e2ee-chat-theme'

export function saveTheme(theme: ChatTheme): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(theme))
  } catch {}
}

export function loadTheme(): ChatTheme | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? (JSON.parse(raw) as ChatTheme) : null
  } catch {
    return null
  }
}

export function applyThemeToCss(theme: ChatTheme): void {
  const root = document.documentElement
  root.style.setProperty('--color-primary', theme.primary)
  root.style.setProperty('--color-secondary', theme.secondary)
  root.style.setProperty('--color-background', theme.background)
  root.style.setProperty('--color-surface', theme.surface)
  root.style.setProperty('--color-text', theme.text)
  root.style.setProperty('--color-accent', theme.accent)
}
