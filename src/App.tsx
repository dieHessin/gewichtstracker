import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthProvider'
import { Layout } from '@/components/Layout'
import { Login } from '@/pages/Login'
import { SetNewPassword } from '@/pages/SetNewPassword'
import { Dashboard } from '@/pages/Dashboard'
import { Analytics } from '@/pages/Analytics'
import { History } from '@/pages/History'
import { Goals } from '@/pages/Goals'
import { NutritionStats } from '@/pages/NutritionStats'
import { Routes, Route, Navigate } from 'react-router-dom'

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth()
  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="animate-pulse text-slate-500">Laden...</div>
      </div>
    )
  }
  if (!user) return <Navigate to="/login" replace />
  return <>{children}</>
}

function useIsRecovery() {
  const [isRecovery, setIsRecovery] = useState(false)
  useEffect(() => {
    const hash = window.location.hash || ''
    if (hash.includes('type=recovery')) setIsRecovery(true)
  }, [])
  return isRecovery
}

export default function App() {
  const isRecovery = useIsRecovery()

  if (isRecovery) {
    return <SetNewPassword />
  }

  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Dashboard />} />
        <Route path="analytics" element={<Analytics />} />
        <Route path="history" element={<History />} />
        <Route path="goals" element={<Goals />} />
        <Route path="nutrition" element={<NutritionStats />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
