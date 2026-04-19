import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthProvider'
import { supabase } from '@/lib/supabase'
import { Scale } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'

export function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isSignUp, setIsSignUp] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [resetSent, setResetSent] = useState(false)
  const { signIn, signUp } = useAuth()
  const navigate = useNavigate()

  async function handleForgotPassword(e: React.MouseEvent) {
    e.preventDefault()
    setError(null)
    setSuccess(null)
    if (!email.trim()) {
      setError('Bitte zuerst E-Mail-Adresse eintragen.')
      return
    }
    setLoading(true)
    try {
      const { error: err } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/`,
      })
      if (err) {
        const msg = err.message.toLowerCase()
        if (msg.includes('rate limit') || msg.includes('rate_limit'))
          setError('Zu viele E-Mails in kurzer Zeit. Bitte 15–60 Minuten warten.')
        else
          setError(err.message)
        return
      }
      setResetSent(true)
      setSuccess('E-Mail zum Zurücksetzen wurde gesendet. Bitte Postfach prüfen.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Etwas ist schiefgelaufen.')
    } finally {
      setLoading(false)
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setSuccess(null)
    if (!email.trim()) {
      setError('Bitte E-Mail-Adresse eintragen.')
      return
    }
    if (!password) {
      setError('Bitte Passwort eintragen.')
      return
    }
    if (password.length < 6) {
      setError('Passwort muss mindestens 6 Zeichen haben.')
      return
    }
    setLoading(true)
    try {
      const { error: err } = isSignUp
        ? await signUp(email, password)
        : await signIn(email, password)
      if (err) {
        const msg = err.message.toLowerCase()
        if (msg.includes('invalid login credentials'))
          setError('Ungültige Anmeldedaten. Bitte E-Mail und Passwort prüfen – oder zuerst auf „Registrieren“ klicken.')
        else if (msg.includes('email not confirmed'))
          setError('Bitte bestätigen Sie Ihre E-Mail (Link in der E-Mail von Supabase).')
        else if (msg.includes('rate limit') || msg.includes('rate_limit'))
          setError('Zu viele E-Mails in kurzer Zeit. Bitte 15–60 Minuten warten.')
        else
          setError(err.message)
        return
      }
      if (isSignUp) {
        setSuccess('Registrierung erfolgreich. Sie können sich jetzt anmelden.')
      } else {
        setSuccess('Anmeldung erfolgreich. Weiterleitung …')
        await new Promise((r) => setTimeout(r, 300))
        navigate('/', { replace: true })
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Anmeldung fehlgeschlagen. Bitte später erneut versuchen.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="flex justify-center mb-2">
            <Scale className="w-12 h-12 text-primary-600" />
          </div>
          <CardTitle>Gewicht & Mahlzeiten Tracker</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-slate-700 mb-1">
                E-Mail
              </label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-4 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                placeholder="name@beispiel.de"
                autoComplete="email"
              />
            </div>
            <div>
              <label htmlFor="password" className="block text-sm font-medium text-slate-700 mb-1">
                Passwort
              </label>
              <input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-4 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                placeholder="Mindestens 6 Zeichen"
                autoComplete={isSignUp ? 'new-password' : 'current-password'}
              />
              <button
                type="button"
                onClick={handleForgotPassword}
                disabled={loading}
                className="mt-1 text-sm text-primary-600 hover:underline"
              >
                Passwort vergessen?
              </button>
            </div>
            {error && (
              <div className="rounded-lg bg-red-50 text-red-700 text-sm px-4 py-2">{error}</div>
            )}
            {success && (
              <div className="rounded-lg bg-green-50 text-green-700 text-sm px-4 py-2">
                {success}
              </div>
            )}
            <div className="flex gap-2">
              <Button type="submit" className="flex-1" disabled={loading}>
                {loading ? (isSignUp ? 'Wird registriert …' : 'Wird angemeldet …') : isSignUp ? 'Registrieren' : 'Anmelden'}
              </Button>
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  setIsSignUp((v) => !v)
                  setError(null)
                  setSuccess(null)
                  setResetSent(false)
                }}
              >
                {isSignUp ? 'Anmelden' : 'Registrieren'}
              </Button>
            </div>
            {!isSignUp && (
              <p className="text-xs text-slate-500 text-center">
                Zum Anmelden: E-Mail und Passwort eintragen, dann auf den <strong>lila Button „Anmelden“</strong> klicken.
              </p>
            )}
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
