import './globals.css'

export const metadata = {
  title: 'Proyecto Aduanal — Sistema de Gestión',
  description: 'Sistema de gestión de transporte y logística',
}

export default function RootLayout({ children }) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  )
}
