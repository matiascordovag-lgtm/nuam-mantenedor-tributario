import React, { useState, useRef, useEffect } from 'react'
import { useAuth } from '../hooks/useAuth'
import { Shield, Radio, UserCheck, RefreshCw, Cloud, HardDrive, LogOut, Lock, ChevronDown } from 'lucide-react'

interface NavbarProps {
  estaConectadoRealtime: boolean
  ultimoEventoRealtime: string | null
  onAbrirAuditoria: () => void
  onAbrirCargaMasiva: () => void
  onNuevaCalificacion: () => void
}

export const Navbar: React.FC<NavbarProps> = ({
  estaConectadoRealtime,
  ultimoEventoRealtime,
  onAbrirAuditoria,
  onAbrirCargaMasiva,
  onNuevaCalificacion,
}) => {
  const {
    usuario,
    cambiarRolSimulado,
    corredorasDisponibles,
    modoOperacion,
    alternarModoOperacion,
    cerrarSesion,
  } = useAuth()

  const [menuAbierto, setMenuAbierto] = useState<boolean>(false)
  const menuRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    const manejarClickFuera = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuAbierto(false)
      }
    }
    document.addEventListener('mousedown', manejarClickFuera)
    return () => document.removeEventListener('mousedown', manejarClickFuera)
  }, [])

  if (!usuario) return null

  const esModoCloud = modoOperacion === 'SUPABASE_CLOUD'

  return (
    <header className="bg-slate-950/90 backdrop-blur border-b border-slate-800 sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-2">
          {/* Logo y Branding Institucional */}
          <div className="flex items-center space-x-3 min-w-0">
            <div className="w-10 h-10 rounded-lg bg-gradient-to-tr from-cyan-600 to-blue-500 flex items-center justify-center font-bold text-xl text-white shadow-lg shadow-cyan-500/20 shrink-0">
              nu
            </div>
            <div className="min-w-0">
              <div className="flex items-center space-x-2">
                <span className="font-bold text-base sm:text-lg text-white tracking-tight truncate">
                  nuam Exchange
                </span>
                <span className="hidden md:inline-block text-xs bg-cyan-950 text-cyan-400 border border-cyan-800 px-2 py-0.5 rounded-full font-mono">
                  DJ 1948 / 1949
                </span>

                {/* BOTÓN CONMUTADOR DE MODO: CLOUD vs LOCAL */}
                <button
                  onClick={alternarModoOperacion}
                  className={`text-[11px] sm:text-xs px-2 sm:px-2.5 py-0.5 rounded-full font-mono border flex items-center space-x-1 cursor-pointer transition shadow-sm ${
                    esModoCloud
                      ? 'bg-blue-950/90 text-cyan-300 border-cyan-700 hover:bg-blue-900'
                      : 'bg-amber-950/90 text-amber-300 border-amber-700 hover:bg-amber-900'
                  }`}
                  title={
                    esModoCloud
                      ? 'Conectado a Supabase Cloud con JWT + RLS (clic para pasar a Modo Contingencia Local)'
                      : 'Modo Contingencia Offline (clic para volver al Login Cloud JWT)'
                  }
                >
                  {esModoCloud ? (
                    <>
                      <Cloud className="w-3 h-3 text-cyan-400" />
                      <span className="hidden sm:inline">En la Nube (Seguro)</span>
                    </>
                  ) : (
                    <>
                      <HardDrive className="w-3 h-3 text-amber-400" />
                      <span className="hidden sm:inline">Modo Sin Conexión</span>
                    </>
                  )}
                </button>
              </div>
              <p className="text-[11px] sm:text-xs text-slate-400 truncate">
                Mantenedor de Calificaciones Tributarias Bursátiles
              </p>
            </div>
          </div>

          {/* Acciones Rápidas */}
          <div className="flex items-center space-x-2 sm:space-x-3 shrink-0">
            {/* Indicador de WebSocket Realtime */}
            <div
              className={`hidden md:flex items-center space-x-1.5 px-2.5 py-1 rounded-full text-xs font-mono border transition-all ${
                estaConectadoRealtime && esModoCloud
                  ? 'bg-emerald-950/60 text-emerald-400 border-emerald-800/80'
                  : 'bg-slate-900 text-slate-400 border-slate-800'
              }`}
              title={
                ultimoEventoRealtime ||
                (esModoCloud ? 'Canal WebSocket WSS activo en Supabase Cloud' : 'Modo Local Simulado')
              }
            >
              <Radio
                className={`w-3.5 h-3.5 ${
                  estaConectadoRealtime && esModoCloud ? 'animate-pulse text-emerald-400' : ''
                }`}
              />
              <span>{esModoCloud ? 'En Vivo' : 'Modo Local'}</span>
            </div>

            {/* Botón Auditoría (RF-05 / Decreto 7) */}
            <button
              onClick={onAbrirAuditoria}
              className="inline-flex items-center space-x-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition"
              title="Bitácora de Auditoría"
            >
              <Shield className="w-3.5 h-3.5 text-cyan-400" />
              <span className="hidden lg:inline">Bitácora de Auditoría</span>
            </button>

            {/* Botón Ingesta Masiva CSV (RF-03) */}
            {usuario.rol !== 'AUDITOR' && (
              <button
                onClick={onAbrirCargaMasiva}
                className="inline-flex items-center space-x-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition"
                title="Carga Masiva CSV"
              >
                <RefreshCw className="w-3.5 h-3.5 text-amber-400" />
                <span className="hidden lg:inline">Carga Masiva CSV</span>
              </button>
            )}

            {/* Botón Nueva Calificación */}
            {usuario.rol !== 'AUDITOR' && (
              <button
                onClick={onNuevaCalificacion}
                className="inline-flex items-center space-x-1 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-semibold bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white shadow-md shadow-cyan-600/20 transition"
              >
                <span>+ Nuevo</span>
                <span className="hidden sm:inline">Ajuste</span>
              </button>
            )}

            {/* Menú de Sesión Segura (Clickeable para Desktop y Móvil) */}
            <div className="relative" ref={menuRef}>
              <button
                type="button"
                onClick={() => setMenuAbierto((prev) => !prev)}
                className="flex items-center space-x-2 bg-slate-900 border border-slate-700 px-2.5 sm:px-3 py-1.5 rounded-lg cursor-pointer hover:border-cyan-600 transition"
              >
                {esModoCloud ? (
                  <Lock className="w-4 h-4 text-emerald-400 shrink-0" />
                ) : (
                  <UserCheck className="w-4 h-4 text-amber-400 shrink-0" />
                )}
                <div className="text-left text-xs hidden sm:block">
                  <div className="font-semibold text-white leading-tight max-w-[130px] truncate">
                    {usuario.rol === 'ADMIN_NUAM'
                      ? 'Admin Bolsa'
                      : usuario.rol === 'AUDITOR'
                      ? 'Auditor SII'
                      : usuario.corredor?.nombre_corredor.split(' ')[0]}
                  </div>
                  <div className="text-[10px] text-cyan-400 font-mono flex items-center space-x-1">
                    <span>
                      {usuario.rol === 'ADMIN_NUAM'
                        ? 'Administrador'
                        : usuario.rol === 'AUDITOR'
                        ? 'Auditor'
                        : 'Corredora'}
                    </span>
                    {esModoCloud && <span className="text-emerald-400">• Protegido</span>}
                  </div>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </button>

              {menuAbierto && (
                <div className="absolute right-0 mt-2 w-72 bg-slate-900 border border-slate-700 rounded-xl shadow-2xl p-3 z-50 space-y-3">
                  {/* Detalle de cuenta autenticada */}
                  <div className="border-b border-slate-800 pb-2.5">
                    <div className="text-xs font-bold text-white truncate">{usuario.nombre}</div>
                    <div className="text-[11px] text-slate-400 font-mono truncate">{usuario.email}</div>
                    <div className="mt-1.5 inline-flex items-center space-x-1.5 text-[10px] font-mono px-2 py-0.5 rounded bg-slate-950 border border-slate-800 text-cyan-300">
                      <span>
                        {usuario.rol === 'ADMIN_NUAM'
                          ? 'Administrador'
                          : usuario.rol === 'AUDITOR'
                          ? 'Auditor SII'
                          : 'Corredora'}
                      </span>
                      <span>•</span>
                      <span>{usuario.corredor ? usuario.corredor.nombre_corredor.split(' ')[0] : 'Central'}</span>
                    </div>
                  </div>

                  {esModoCloud ? (
                    <div className="text-[11px] text-slate-400 bg-slate-950/70 border border-slate-800 rounded-lg p-2.5 leading-relaxed">
                      <span className="font-semibold text-emerald-400">Seguridad Activa:</span> Tu perfil y corredora están protegidos directamente desde la base de datos. Para entrar con otro usuario, cierra sesión.
                    </div>
                  ) : (
                    <div className="space-y-1">
                      <div className="text-[10px] font-semibold text-amber-400 uppercase tracking-wider px-1">
                        Cambiar Perfil (Solo Modo Sin Conexión)
                      </div>
                      <button
                        onClick={() => {
                          cambiarRolSimulado('CORREDOR', corredorasDisponibles[0])
                          setMenuAbierto(false)
                        }}
                        className="w-full text-left px-2 py-1.5 rounded-lg text-xs hover:bg-slate-800 flex items-center justify-between text-slate-200"
                      >
                        <span>LarraínVial Corredora</span>
                        <span className="text-[10px] text-slate-500 font-mono">N° 1</span>
                      </button>
                      <button
                        onClick={() => {
                          cambiarRolSimulado('CORREDOR', corredorasDisponibles[1])
                          setMenuAbierto(false)
                        }}
                        className="w-full text-left px-2 py-1.5 rounded-lg text-xs hover:bg-slate-800 flex items-center justify-between text-slate-200"
                      >
                        <span>Banchile Corredores</span>
                        <span className="text-[10px] text-slate-500 font-mono">N° 2</span>
                      </button>
                      <button
                        onClick={() => {
                          cambiarRolSimulado('ADMIN_NUAM')
                          setMenuAbierto(false)
                        }}
                        className="w-full text-left px-2 py-1.5 rounded-lg text-xs hover:bg-cyan-950/60 text-cyan-300 flex items-center justify-between"
                      >
                        <span>Administrador Bolsa nuam</span>
                        <span className="text-[10px] bg-cyan-900 text-cyan-200 px-1 rounded">GLOBAL</span>
                      </button>
                      <button
                        onClick={() => {
                          cambiarRolSimulado('AUDITOR')
                          setMenuAbierto(false)
                        }}
                        className="w-full text-left px-2 py-1.5 rounded-lg text-xs hover:bg-amber-950/60 text-amber-300 flex items-center justify-between"
                      >
                        <span>Auditor Tributario</span>
                        <span className="text-[10px] bg-amber-900 text-amber-200 px-1 rounded">AUDITOR</span>
                      </button>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setMenuAbierto(false)
                      cerrarSesion()
                    }}
                    className="w-full py-2 px-3 rounded-lg bg-rose-950/60 hover:bg-rose-900/80 border border-rose-800/80 text-rose-200 text-xs font-semibold flex items-center justify-center space-x-2 transition"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Cerrar Sesión Segura</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </header>
  )
}
