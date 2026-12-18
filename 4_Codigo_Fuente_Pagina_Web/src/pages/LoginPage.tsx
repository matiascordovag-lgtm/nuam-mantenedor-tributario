import React, { useState, useEffect } from 'react'
import { useAuth } from '../hooks/useAuth'
import { evaluarFortalezaPassword, esEmailValido, obtenerSegundosBloqueo } from '../utils/security'
import { isLiveSupabaseConfigured } from '../lib/supabaseClient'
import {
  ShieldCheck,
  Lock,
  Mail,
  Eye,
  EyeOff,
  UserPlus,
  LogIn,
  AlertTriangle,
  CheckCircle2,
  Building2,
  HardDrive,
  KeyRound,
  Clock,
} from 'lucide-react'

const CUENTAS_PRUEBA_ACADEMICA = [
  {
    etiqueta: 'Corredor LarraínVial',
    rolBadge: 'Corredora • N° 1',
    email: 'operador.larrainvial@nuam.cl',
    pass: 'Nuam#Larrain2026',
    color: 'border-amber-700/70 bg-amber-950/30 hover:bg-amber-950/60 text-amber-300',
  },
  {
    etiqueta: 'Corredor Banchile',
    rolBadge: 'Corredora • N° 2',
    email: 'operador.banchile@nuam.cl',
    pass: 'Nuam#Banchile2026',
    color: 'border-orange-700/70 bg-orange-950/30 hover:bg-orange-950/60 text-orange-300',
  },
  {
    etiqueta: 'Administrador Bolsa',
    rolBadge: 'Administrador General',
    email: 'admin@nuam.cl',
    pass: 'Nuam#Admin2026',
    color: 'border-cyan-700/70 bg-cyan-950/30 hover:bg-cyan-950/60 text-cyan-300',
  },
  {
    etiqueta: 'Auditor Tributario SII',
    rolBadge: 'Auditor (Solo Lectura)',
    email: 'auditor@sii.cl',
    pass: 'Nuam#Auditor2026',
    color: 'border-emerald-700/70 bg-emerald-950/30 hover:bg-emerald-950/60 text-emerald-300',
  },
]

export const LoginPage: React.FC = () => {
  const {
    corredorasDisponibles,
    iniciarSesion,
    registrarOperador,
    iniciarModoContingenciaOffline,
    motivoCierre,
    limpiarMotivoCierre,
  } = useAuth()

  const [pestana, setPestana] = useState<'LOGIN' | 'REGISTRO'>('LOGIN')
  const [email, setEmail] = useState<string>('')
  const [password, setPassword] = useState<string>('')
  const [confirmPassword, setConfirmPassword] = useState<string>('')
  const [nombreCompleto, setNombreCompleto] = useState<string>('')
  const [idCorredor, setIdCorredor] = useState<number>(1)
  const [mostrarPassword, setMostrarPassword] = useState<boolean>(false)
  const [enviando, setEnviando] = useState<boolean>(false)
  const [mensajeError, setMensajeError] = useState<string | null>(null)
  const [mensajeExito, setMensajeExito] = useState<string | null>(null)
  const [segundosBloqueo, setSegundosBloqueo] = useState<number>(() => obtenerSegundosBloqueo())
  const [mostrarCuentasDemo, setMostrarCuentasDemo] = useState<boolean>(false)

  const evaluacionPass = evaluarFortalezaPassword(password)

  useEffect(() => {
    if (corredorasDisponibles.length > 0 && !corredorasDisponibles.some((c) => c.id_corredor === idCorredor)) {
      setIdCorredor(corredorasDisponibles[0].id_corredor)
    }
  }, [corredorasDisponibles, idCorredor])

  // Cuenta regresiva del bloqueo temporal ante fuerza bruta
  useEffect(() => {
    if (segundosBloqueo <= 0) return
    const timer = window.setInterval(() => {
      const rest = obtenerSegundosBloqueo()
      setSegundosBloqueo(rest)
      if (rest === 0) setMensajeError(null)
    }, 1000)
    return () => window.clearInterval(timer)
  }, [segundosBloqueo])

  const manejarLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    limpiarMotivoCierre()
    setMensajeError(null)
    setMensajeExito(null)

    if (segundosBloqueo > 0) return

    if (!esEmailValido(email)) {
      setMensajeError('Ingresa un correo electrónico válido.')
      return
    }
    if (!password) {
      setMensajeError('Ingresa tu contraseña.')
      return
    }

    setEnviando(true)
    try {
      const res = await iniciarSesion(email, password)
      if (!res.exito) {
        setMensajeError(res.mensaje)
        if (res.bloqueadoSegundos) {
          setSegundosBloqueo(res.bloqueadoSegundos)
        }
      }
    } finally {
      setEnviando(false)
    }
  }

  const manejarRegistro = async (e: React.FormEvent) => {
    e.preventDefault()
    limpiarMotivoCierre()
    setMensajeError(null)
    setMensajeExito(null)

    if (!nombreCompleto.trim() || nombreCompleto.trim().length < 3) {
      setMensajeError('Ingresa tu nombre completo (mínimo 3 caracteres).')
      return
    }
    if (!esEmailValido(email)) {
      setMensajeError('Ingresa un correo electrónico corporativo válido.')
      return
    }
    if (!evaluacionPass.esValida) {
      setMensajeError('La contraseña no cumple con todos los requisitos de seguridad.')
      return
    }
    if (password !== confirmPassword) {
      setMensajeError('Las contraseñas no coinciden.')
      return
    }

    setEnviando(true)
    try {
      const res = await registrarOperador({
        email,
        password,
        nombreCompleto,
        idCorredor,
      })
      if (res.exito) {
        if (res.requiereConfirmacionEmail) {
          setMensajeExito(res.mensaje)
          setPestana('LOGIN')
          setPassword('')
          setConfirmPassword('')
        }
      } else {
        setMensajeError(res.mensaje)
      }
    } finally {
      setEnviando(false)
    }
  }

  const cargarCredencialesPrueba = (cuenta: (typeof CUENTAS_PRUEBA_ACADEMICA)[number]) => {
    limpiarMotivoCierre()
    setPestana('LOGIN')
    setEmail(cuenta.email)
    setPassword(cuenta.pass)
    setMensajeError(null)
    setMensajeExito(`Credenciales listas para ${cuenta.etiqueta}. Presiona "Iniciar Sesión Segura" para entrar.`)
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Panel Izquierdo: Identidad Corporativa y Controles de Seguridad */}
        <div className="lg:col-span-5 bg-gradient-to-br from-slate-900 via-slate-900 to-cyan-950/40 border border-slate-800 rounded-2xl p-6 sm:p-8 flex flex-col justify-between shadow-2xl">
          <div className="space-y-6">
            <div className="flex items-center space-x-3">
              <div className="w-11 h-11 rounded-xl bg-gradient-to-tr from-cyan-600 to-blue-500 flex items-center justify-center font-bold text-2xl text-white shadow-lg shadow-cyan-500/20">
                nu
              </div>
              <div>
                <div className="text-lg font-bold text-white tracking-tight">nuam Exchange</div>
                <div className="text-xs font-mono text-cyan-400">Portal Tributario DJ 1948 / DJ 1949</div>
              </div>
            </div>

            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-white leading-snug">
                Acceso Seguro al Mantenedor de Calificaciones Tributarias
              </h1>
              <p className="text-xs sm:text-sm text-slate-400 mt-2 leading-relaxed">
                Plataforma regional protegida para operadores bursátiles de Santiago, Lima y Colombia.
              </p>
            </div>

            {/* Medidas de Seguridad Activas */}
            <div className="space-y-3 pt-2">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Controles de Seguridad Activos
              </div>

              <div className="flex items-start space-x-2.5 text-xs text-slate-300 bg-slate-950/60 border border-slate-800/80 rounded-xl p-3">
                <Lock className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold text-white">Sesión Cifrada y Temporal:</span> Credenciales cifradas con renovación automática que se borran al cerrar la pestaña del navegador.
                </div>
              </div>

              <div className="flex items-start space-x-2.5 text-xs text-slate-300 bg-slate-950/60 border border-slate-800/80 rounded-xl p-3">
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold text-white">Privacidad por Corredora (Base de Datos):</span> Cada corredora ve únicamente los datos oficiales de la bolsa y sus propios ajustes privados.
                </div>
              </div>

              <div className="flex items-start space-x-2.5 text-xs text-slate-300 bg-slate-950/60 border border-slate-800/80 rounded-xl p-3">
                <Clock className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold text-white">Bloqueo y Cierre Automático:</span> Bloqueo de 30 segundos tras 5 intentos fallidos y cierre de sesión tras 15 minutos sin actividad.
                </div>
              </div>
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-400 font-mono">
            <span>Cumplimiento: SII • Decreto N° 7</span>
            <span className={isLiveSupabaseConfigured ? 'text-emerald-400' : 'text-amber-400'}>
              {isLiveSupabaseConfigured ? '● Seguridad en la Nube Activa' : '● Modo Local'}
            </span>
          </div>
        </div>

        {/* Panel Derecho: Formulario de Autenticación */}
        <div className="lg:col-span-7 bg-slate-900 border border-slate-800 rounded-2xl p-6 sm:p-8 shadow-2xl flex flex-col justify-between">
          <div>
            {/* Selector de Pestañas */}
            <div className="grid grid-cols-2 gap-2 bg-slate-950 p-1 rounded-xl border border-slate-800 mb-6">
              <button
                type="button"
                onClick={() => {
                  setPestana('LOGIN')
                  setMensajeError(null)
                }}
                className={`py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center space-x-2 transition ${
                  pestana === 'LOGIN'
                    ? 'bg-cyan-600 text-white shadow'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <LogIn className="w-4 h-4" />
                <span>Iniciar Sesión</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setPestana('REGISTRO')
                  setMensajeError(null)
                  setMensajeExito(null)
                }}
                className={`py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center space-x-2 transition ${
                  pestana === 'REGISTRO'
                    ? 'bg-cyan-600 text-white shadow'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <UserPlus className="w-4 h-4" />
                <span>Registrar Operador</span>
              </button>
            </div>

            {/* Aviso de cierre automático / redirección */}
            {motivoCierre && (
              <div className="mb-4 bg-amber-950/50 border border-amber-700/70 text-amber-200 rounded-xl p-3 text-xs flex items-start space-x-2">
                <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <span>{motivoCierre}</span>
              </div>
            )}

            {mensajeError && (
              <div className="mb-4 bg-rose-950/60 border border-rose-700/80 text-rose-200 rounded-xl p-3 text-xs flex items-start space-x-2">
                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <span>{mensajeError}</span>
              </div>
            )}

            {mensajeExito && (
              <div className="mb-4 bg-emerald-950/50 border border-emerald-700/80 text-emerald-200 rounded-xl p-3 text-xs flex items-start space-x-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>{mensajeExito}</span>
              </div>
            )}

            {pestana === 'LOGIN' ? (
              <form onSubmit={manejarLogin} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Correo Electrónico Corporativo
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="operador@corredora.cl"
                      disabled={segundosBloqueo > 0 || enviando}
                      className="w-full bg-slate-950 border border-slate-700 focus:border-cyan-500 rounded-xl pl-10 pr-3 py-2.5 text-sm text-white placeholder-slate-500 outline-none transition disabled:opacity-50"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Contraseña
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type={mostrarPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••••••"
                      disabled={segundosBloqueo > 0 || enviando}
                      className="w-full bg-slate-950 border border-slate-700 focus:border-cyan-500 rounded-xl pl-10 pr-10 py-2.5 text-sm text-white placeholder-slate-500 outline-none transition disabled:opacity-50"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setMostrarPassword((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                      tabIndex={-1}
                    >
                      {mostrarPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={enviando || segundosBloqueo > 0}
                  className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-semibold text-sm shadow-lg shadow-cyan-600/20 transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>
                    {segundosBloqueo > 0
                      ? `Bloqueado por seguridad (${segundosBloqueo}s)`
                      : enviando
                      ? 'Verificando acceso seguro...'
                      : 'Iniciar Sesión Segura'}
                  </span>
                </button>
              </form>
            ) : (
              <form onSubmit={manejarRegistro} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1.5">
                      Nombre Completo
                    </label>
                    <input
                      type="text"
                      value={nombreCompleto}
                      onChange={(e) => setNombreCompleto(e.target.value)}
                      placeholder="Ej: Matías Córdova"
                      className="w-full bg-slate-950 border border-slate-700 focus:border-cyan-500 rounded-xl px-3 py-2 text-sm text-white placeholder-slate-500 outline-none"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1.5">
                      Corredora de Bolsa
                    </label>
                    <div className="relative">
                      <Building2 className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                      <select
                        value={idCorredor}
                        onChange={(e) => setIdCorredor(Number(e.target.value))}
                        className="w-full bg-slate-950 border border-slate-700 focus:border-cyan-500 rounded-xl pl-9 pr-3 py-2 text-sm text-white outline-none"
                      >
                        {corredorasDisponibles.map((c) => (
                          <option key={c.id_corredor} value={c.id_corredor}>
                            {c.nombre_corredor}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Correo Electrónico Corporativo
                  </label>
                  <input
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="usuario@corredora.cl"
                    className="w-full bg-slate-950 border border-slate-700 focus:border-cyan-500 rounded-xl px-3 py-2 text-sm text-white placeholder-slate-500 outline-none"
                    required
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1.5">
                      Contraseña Segura
                    </label>
                    <input
                      type={mostrarPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Mín. 8 chars + símbolo"
                      className="w-full bg-slate-950 border border-slate-700 focus:border-cyan-500 rounded-xl px-3 py-2 text-sm text-white placeholder-slate-500 outline-none"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1.5">
                      Confirmar Contraseña
                    </label>
                    <input
                      type={mostrarPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Repite contraseña"
                      className="w-full bg-slate-950 border border-slate-700 focus:border-cyan-500 rounded-xl px-3 py-2 text-sm text-white placeholder-slate-500 outline-none"
                      required
                    />
                  </div>
                </div>

                {/* Medidor visual de fortaleza de contraseña */}
                <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 space-y-2">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-slate-400">Nivel de Seguridad de la Contraseña:</span>
                    <span
                      className={`font-semibold ${
                        evaluacionPass.esValida ? 'text-emerald-400' : 'text-amber-400'
                      }`}
                    >
                      {evaluacionPass.etiqueta} ({evaluacionPass.puntaje}/5)
                    </span>
                  </div>
                  <div className="grid grid-cols-5 gap-1">
                    {[1, 2, 3, 4, 5].map((nivel) => (
                      <div
                        key={nivel}
                        className={`h-1.5 rounded-full transition-all ${
                          evaluacionPass.puntaje >= nivel
                            ? evaluacionPass.esValida
                              ? 'bg-emerald-500'
                              : 'bg-amber-500'
                            : 'bg-slate-800'
                        }`}
                      />
                    ))}
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-1 text-[10px] text-slate-400">
                    <span className={evaluacionPass.requisitos.longitudMinima ? 'text-emerald-400' : ''}>
                      ✓ 8+ caracteres
                    </span>
                    <span className={evaluacionPass.requisitos.mayuscula ? 'text-emerald-400' : ''}>
                      ✓ Mayúscula (A-Z)
                    </span>
                    <span className={evaluacionPass.requisitos.minuscula ? 'text-emerald-400' : ''}>
                      ✓ Minúscula (a-z)
                    </span>
                    <span className={evaluacionPass.requisitos.numero ? 'text-emerald-400' : ''}>
                      ✓ Número (0-9)
                    </span>
                    <span className={evaluacionPass.requisitos.simbolo ? 'text-emerald-400' : ''}>
                      ✓ Símbolo (!@#$)
                    </span>
                  </div>
                </div>

                <p className="text-[11px] text-slate-400">
                  * Por seguridad, toda cuenta nueva se crea únicamente con perfil de <strong className="text-cyan-400">Corredora</strong>. Los perfiles de Administrador y Auditor solo se asignan internamente.
                </p>

                <button
                  type="submit"
                  disabled={enviando}
                  className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-semibold text-sm shadow-lg shadow-cyan-600/20 transition disabled:opacity-50"
                >
                  {enviando ? 'Creando cuenta segura...' : 'Crear Cuenta de Operador'}
                </button>
              </form>
            )}
          </div>

          {/* Accesos rápidos para evaluación / defensa y modo contingencia */}
          <div className="mt-6 pt-4 border-t border-slate-800 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setMostrarCuentasDemo((v) => !v)}
                className="text-xs text-cyan-400 hover:text-cyan-300 font-medium inline-flex items-center space-x-1.5"
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span>{mostrarCuentasDemo ? 'Ocultar cuentas de prueba' : 'Ver cuentas de prueba (Demostración)'}</span>
              </button>

              <button
                type="button"
                onClick={() => iniciarModoContingenciaOffline('CORREDOR', corredorasDisponibles[0])}
                className="text-xs text-slate-400 hover:text-amber-300 inline-flex items-center space-x-1.5 transition"
                title="Operar sin conexión a internet usando datos locales"
              >
                <HardDrive className="w-3.5 h-3.5" />
                <span>Entrar en Modo Sin Conexión</span>
              </button>
            </div>

            {mostrarCuentasDemo && (
              <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 space-y-2">
                <div className="text-[11px] text-slate-400">
                  Haz clic en un perfil para rellenar sus datos y comprobar cómo cambia lo que ve cada usuario:
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {CUENTAS_PRUEBA_ACADEMICA.map((c) => (
                    <button
                      key={c.email}
                      type="button"
                      onClick={() => cargarCredencialesPrueba(c)}
                      className={`text-left px-3 py-2 rounded-lg border text-xs transition ${c.color}`}
                    >
                      <div className="font-semibold">{c.etiqueta}</div>
                      <div className="text-[10px] font-mono opacity-80">{c.email} • {c.rolBadge}</div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
