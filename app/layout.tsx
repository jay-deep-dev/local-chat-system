import type { Metadata } from 'next'
import { Geist, Geist_Mono } from 'next/font/google'
import { ThemeProvider } from 'next-themes'
import QueryProvider from './query-provider'
import ThemeApplier from './theme-applier'
import './globals.css'

const geistSans = Geist({ variable: '--font-geist-sans', subsets: ['latin'] })
const geistMono = Geist_Mono({ variable: '--font-geist-mono', subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'CipherChat — E2EE Encrypted Chat',
  description: 'Real-time end-to-end encrypted chat. No database. Your keys, your messages.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="h-full flex flex-col" style={{ background: 'var(--color-background)', color: 'var(--color-text)' }}>
        <ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false}>
          <QueryProvider>
            <ThemeApplier />
            {children}
          </QueryProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
