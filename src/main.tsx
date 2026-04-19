import { StrictMode, Component } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { AuthProvider } from '@/contexts/AuthProvider'
import App from './App'
import './index.css'

class ErrorBoundary extends Component<{ children: React.ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null }

  static getDerivedStateFromError(error: Error) {
    return { error }
  }

  render() {
    if (this.state.error) {
      return (
        <div style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 24,
          fontFamily: 'system-ui, sans-serif',
          background: '#f8fafc',
          color: '#334155',
        }}>
          <div style={{ maxWidth: 480, textAlign: 'center' }}>
            <h1 style={{ fontSize: '1.25rem', marginBottom: 8 }}>Fehler beim Laden</h1>
            <p style={{ fontSize: '0.875rem', marginBottom: 16 }}>{this.state.error.message}</p>
            <p style={{ fontSize: '0.75rem', color: '#64748b' }}>
              Prüfen Sie die Browser-Konsole (F12) für Details. Falls Supabase fehlt: .env mit VITE_SUPABASE_URL und VITE_SUPABASE_ANON_KEY anlegen.
            </p>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <BrowserRouter>
        <AuthProvider>
          <App />
        </AuthProvider>
      </BrowserRouter>
    </ErrorBoundary>
  </StrictMode>,
)
