import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '@/lib/supabase'
import { Scale } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'

/**
 * Shown when user lands with type=recovery in URL hash (from "Passwort vergessen" email).
 * Lets them set a new password, then redirects to app.
 */
export function SetNewPassword() {
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()

  const hash = typeof window !== 'undefined' ? window.location.hash : ''
  const isRecovery = hash.includes('type=recovery')

  useEffect(() => {
    if (!isRecovery) {
      navigate('/login', { replace: true })
    }
  }, [isRecovery, navigate])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    if (password.length < 6) {
      setError('Passwort muss mindestens 6 Zeichen haben.')
      return
    }
    if (password !== confirm) {
      setError('Passwörter stimmen nicht überein.')
      return
    }
    setLoading(true)
    const { error: err } = await supabase.auth.updateUser({ password })
    setLoading(false)
    if (err) {
      setError(err.message)
      return
    }
    setSuccess(true)
    setError(null)
    window.history.replaceState(null, '', window.location.pathname)
    setTimeout(() => navigate('/', { replace: true }), 1500)
  }

  if (!isRecovery) return null

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="flex justify-center mb-2">
            <Scale className="w-12 h-12 text-primary-600" />
          </div>
          <CardTitle>Neues Passwort festlegen</CardTitle>
          <p className="text-sm text-slate-500 mt-1">
            Sie sind über den Link aus der E-Mail hier. Legen Sie jetzt Ihr neues Passwort fest.
          </p>
        </CardHeader>
        <CardContent>
          {success ? (
            <p className="text-green-600 text-center py-4">
              Passwort wurde gespeichert. Sie werden weitergeleitet …
            </p>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="new-password" className="block text-sm font-medium text-slate-700 mb-1">
                  Neues Passwort
                </label>
                <input
                  id="new-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={6}
                  className="w-full px-4 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-primary-500"
                  placeholder="Mindestens 6 Zeichen"
                />
              </div>
              <div>
                <label htmlFor="confirm-password" className="block text-sm font-medium text-slate-700 mb-1">
                  Passwort bestätigen
                </label>
                <input
                  id="confirm-password"
                  type="password"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  required
                  minLength={6}
                  className="w-full px-4 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-primary-500"
                  placeholder="Nochmal eingeben"
                />
              </div>
              {error && (
                <div className="rounded-lg bg-red-50 text-red-700 text-sm px-4 py-2">{error}</div>
              )}
              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? 'Wird gespeichert …' : 'Passwort speichern'}
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
