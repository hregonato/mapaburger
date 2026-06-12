import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'MapaBurger SP',
  description: 'O mapa das melhores hamburguerias de São Paulo',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body style={{ margin: 0, padding: 0 }}>{children}</body>
    </html>
  )
}