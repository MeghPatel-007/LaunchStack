import { cn } from '@/lib/utils'
import type { Metadata } from 'next'
import '@/app/globals.css'

import { ThemeProvider } from '@/components/theme-provider'
import { SidebarConfigProvider } from '@/contexts/sidebar-context'
import { Toaster } from '@/components/ui/toast'
import { inter, interTight } from '@/lib/fonts'
import { SessionExpiryHandler } from './auth/SessionExpiryHandler'

export const metadata: Metadata = {
  title: 'LaunchStack — Project workspace',
  description:
    'Projects, named phases, owned tasks, and a transactional activity trail — computed from real data, implemented in Next.js, Express, and PostgreSQL.',
  openGraph: {
    title: 'LaunchStack — Project workspace',
    description:
      'Projects, named phases, owned tasks, and a transactional activity trail — computed from real data, implemented in Next.js, Express, and PostgreSQL.',
    type: 'website',
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className={cn(inter.variable, interTight.variable, 'antialiased')}>
      <body className={inter.className}>
        <ThemeProvider defaultTheme="system" storageKey="nextjs-ui-theme">
          <SidebarConfigProvider>
            <Toaster>
              <SessionExpiryHandler />
              {children}
            </Toaster>
          </SidebarConfigProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
