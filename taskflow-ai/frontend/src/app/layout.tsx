import type { Metadata } from 'next'
import { Syne, DM_Sans, DM_Mono } from 'next/font/google'
import './globals.css'
import { Toaster } from 'react-hot-toast'

const syne = Syne({
  subsets: ['latin'],
  variable: '--font-display',
  weight: ['400', '600', '700', '800'],
})

const dmSans = DM_Sans({
  subsets: ['latin'],
  variable: '--font-body',
  weight: ['300', '400', '500', '600'],
})

const dmMono = DM_Mono({
  subsets: ['latin'],
  variable: '--font-mono',
  weight: ['400', '500'],
})

export const metadata: Metadata = {
  title: 'TaskFlow AI — Smart Task Manager',
  description: 'AI-powered task management with natural language input, smart prioritization, and intelligent reminders.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${syne.variable} ${dmSans.variable} ${dmMono.variable}`}>
      <body>
        {children}
        <Toaster
          position="top-right"
          toastOptions={{
            style: {
              background: '#1a1a22',
              color: '#e8e8f0',
              border: '1px solid #2a2a35',
              borderRadius: '10px',
              fontSize: '13px',
              fontFamily: 'var(--font-body)',
            },
            success: {
              iconTheme: { primary: '#a3e6cb', secondary: '#0e0e14' },
            },
            error: {
              iconTheme: { primary: '#f06090', secondary: '#0e0e14' },
            },
          }}
        />
      </body>
    </html>
  )
}
