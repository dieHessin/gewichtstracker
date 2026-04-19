import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthProvider'
import { Menu, X, Scale, BarChart3, History, Target, LogOut, UtensilsCrossed } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from './ui/Button'

const navItems = [
  { to: '/', label: 'Übersicht', icon: Scale },
  { to: '/analytics', label: 'Verlauf', icon: BarChart3 },
  { to: '/nutrition', label: 'Ernährungsstatistik', icon: UtensilsCrossed },
  { to: '/history', label: 'Historie', icon: History },
  { to: '/goals', label: 'Ziele', icon: Target },
]

export function Navbar() {
  const [open, setOpen] = useState(false)
  const location = useLocation()
  const { signOut } = useAuth()

  return (
    <header className="sticky top-0 z-50 bg-white shadow-sm border-b border-slate-200">
      <div className="container mx-auto px-4 max-w-6xl">
        <div className="flex items-center justify-between h-14">
          <Link to="/" className="font-semibold text-primary-600 flex items-center gap-2">
            <Scale className="w-6 h-6" />
            <span className="hidden sm:inline">Gewicht & Mahlzeiten</span>
          </Link>

          <nav className="hidden md:flex items-center gap-1">
            {navItems.map(({ to, label, icon: Icon }) => (
              <Link
                key={to}
                to={to}
                className={cn(
                  'flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors',
                  location.pathname === to
                    ? 'bg-primary-100 text-primary-700'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                )}
              >
                <Icon className="w-4 h-4" />
                {label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={() => signOut()} className="hidden md:flex gap-2">
              <LogOut className="w-4 h-4" />
              Abmelden
            </Button>
            <button
              type="button"
              className="md:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
              onClick={() => setOpen((o) => !o)}
              aria-label="Menü"
            >
              {open ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {open && (
          <div className="md:hidden py-3 border-t border-slate-200">
            <div className="flex flex-col gap-1">
              {navItems.map(({ to, label, icon: Icon }) => (
                <Link
                  key={to}
                  to={to}
                  onClick={() => setOpen(false)}
                  className={cn(
                    'flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium',
                    location.pathname === to ? 'bg-primary-100 text-primary-700' : 'text-slate-600'
                  )}
                >
                  <Icon className="w-4 h-4" />
                  {label}
                </Link>
              ))}
              <button
                type="button"
                onClick={() => {
                  setOpen(false)
                  signOut()
                }}
                className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-100 text-left"
              >
                <LogOut className="w-4 h-4" />
                Abmelden
              </button>
            </div>
          </div>
        )}
      </div>
    </header>
  )
}
