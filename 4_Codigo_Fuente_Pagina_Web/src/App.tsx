import React from 'react'
import { AuthProvider, useAuth } from './hooks/useAuth'
import { RatingsDashboardPage } from './pages/RatingsDashboardPage'
import { LoginPage } from './pages/LoginPage'
import { ShieldCheck, Clock } from 'lucide-react'

function AppContent() {
  const {
    usuario,
    cargandoAuth,
    mostrarAvisoInactividad,
    segundosParaExpirar,
    renovarActividad,
  } = useAuth()

  if (cargandoAuth) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-200 flex flex-col items-center justify-center space-y-3">
        <ShieldCheck className="w-10 h-10 text-cyan-400 animate-pulse" />
        <p className="text-sm font-mono text-slate-400">Verificando acceso seguro y permisos de usuario...</p>
      </div>
    )
  }

  if (!usuario) {
    return <LoginPage />
  }

  return (
    <>
      {mostrarAvisoInactividad && (
        <div className="fixed bottom-4 right-4 z-50 bg-amber-950 border border-amber-600 text-amber-100 px-4 py-3 rounded-xl shadow-2xl flex items-center space-x-3 max-w-md">
          <Clock className="w-5 h-5 text-amber-400 shrink-0" />
          <div className="text-xs">
            <div className="font-bold">Sesión próxima a expirar por inactividad</div>
            <div className="text-amber-200/90">
              Cierre automático en <span className="font-mono font-bold">{segundosParaExpirar}s</span>.
            </div>
          </div>
          <button
            onClick={renovarActividad}
            className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold shrink-0 transition"
          >
            Continuar
          </button>
        </div>
      )}
      <RatingsDashboardPage />
    </>
  )
}

export function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  )
}

export default App
