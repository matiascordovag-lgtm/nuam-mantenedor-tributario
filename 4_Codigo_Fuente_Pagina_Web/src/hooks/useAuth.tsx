import React, { useState, useEffect, createContext, useContext, useCallback, useRef } from 'react'
import { User } from '@supabase/supabase-js'
import { UserContext, UserRole, Corredor } from '../types/taxRatings.types'
import { CORREDORAS_DEMO } from '../utils/mockData'
import { supabase, isLiveSupabaseConfigured } from '../lib/supabaseClient'
import {
  limpiarIntentosFallidos,
  registrarIntentoFallido,
  obtenerSegundosBloqueo,
  sanitizarTexto,
} from '../utils/security'

export type ModoOperacion = 'SUPABASE_CLOUD' | 'LOCAL_OFFLINE'

const INACTIVIDAD_TIMEOUT_SEGUNDOS = 15 * 60 // 15 minutos
const AVISO_INACTIVIDAD_SEGUNDOS = 60

interface ResultadoAuth {
  exito: boolean
  mensaje: string
  requiereConfirmacionEmail?: boolean
  bloqueadoSegundos?: number
}

interface AuthContextType {
  usuario: UserContext | null
  cargandoAuth: boolean
  corredorasDisponibles: Corredor[]
  modoOperacion: ModoOperacion
  segundosParaExpirar: number
  mostrarAvisoInactividad: boolean
  iniciarSesion: (email: string, password: string) => Promise<ResultadoAuth>
  registrarOperador: (params: {
    email: string
    password: string
    nombreCompleto: string
    idCorredor: number
  }) => Promise<ResultadoAuth>
  iniciarModoContingenciaOffline: (rol?: UserRole, corredor?: Corredor | null) => void
  cambiarRolSimulado: (nuevoRol: UserRole, nuevoCorredor?: Corredor | null) => void
  alternarModoOperacion: () => void
  cerrarSesion: (motivo?: string) => Promise<void>
  renovarActividad: () => void
  motivoCierre: string | null
  limpiarMotivoCierre: () => void
}

export const AuthContext = createContext<AuthContextType>({
  usuario: null,
  cargandoAuth: true,
  corredorasDisponibles: CORREDORAS_DEMO,
  modoOperacion: isLiveSupabaseConfigured ? 'SUPABASE_CLOUD' : 'LOCAL_OFFLINE',
  segundosParaExpirar: INACTIVIDAD_TIMEOUT_SEGUNDOS,
  mostrarAvisoInactividad: false,
  iniciarSesion: async () => ({ exito: false, mensaje: 'No inicializado' }),
  registrarOperador: async () => ({ exito: false, mensaje: 'No inicializado' }),
  iniciarModoContingenciaOffline: () => {},
  cambiarRolSimulado: () => {},
  alternarModoOperacion: () => {},
  cerrarSesion: async () => {},
  renovarActividad: () => {},
  motivoCierre: null,
  limpiarMotivoCierre: () => {},
})

function limpiarCacheSensibleLocal() {
  localStorage.removeItem('nuam_calificaciones_cache')
  localStorage.removeItem('nuam_auditoria_cache')
  localStorage.removeItem('nuam_user_context')
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [usuario, setUsuario] = useState<UserContext | null>(null)
  const [cargandoAuth, setCargandoAuth] = useState<boolean>(true)
  const [corredorasDisponibles, setCorredorasDisponibles] = useState<Corredor[]>(CORREDORAS_DEMO)
  const [modoOperacion, setModoOperacion] = useState<ModoOperacion>(() => {
    return isLiveSupabaseConfigured ? 'SUPABASE_CLOUD' : 'LOCAL_OFFLINE'
  })
  const [segundosParaExpirar, setSegundosParaExpirar] = useState<number>(INACTIVIDAD_TIMEOUT_SEGUNDOS)
  const [motivoCierre, setMotivoCierre] = useState<string | null>(null)
  const ultimaActividadRef = useRef<number>(Date.now())

  // Cargar catálogo oficial de corredoras activas desde Supabase (solo lectura pública de catálogo)
  useEffect(() => {
    if (!supabase) return
    ;(supabase as any)
      .from('corredores')
      .select('*')
      .eq('activo', true)
      .order('id_corredor', { ascending: true })
      .then(({ data }: { data: Corredor[] | null }) => {
        if (data && data.length > 0) {
          setCorredorasDisponibles(data)
        }
      })
  }, [])

  // Hidrata el perfil autorizado desde public.perfiles_usuarios (validado por RLS)
  const hidratarPerfilUsuario = useCallback(
    async (authUser: User, listaCorredoras: Corredor[]): Promise<UserContext> => {
      if (!supabase) {
        return {
          id: authUser.id,
          email: authUser.email || '',
          nombre: authUser.email || 'Operador',
          rol: 'CORREDOR',
          corredor: listaCorredoras[0] || CORREDORAS_DEMO[0],
        }
      }

      const { data: perfilExistente, error } = await (supabase as any)
        .from('perfiles_usuarios')
        .select('id, id_corredor, nombre_completo, email, rol')
        .eq('id', authUser.id)
        .maybeSingle()

      let perfil = perfilExistente

      // Si el usuario es recién registrado y aún no tiene perfil en perfiles_usuarios,
      // crea su fila obligatoriamente como rol CORREDOR (validado también por RLS en Postgres).
      if (!perfil && !error) {
        const metaNombre = sanitizarTexto(String(authUser.user_metadata?.nombre_completo || ''), 100)
        const metaCorredorId = Number(authUser.user_metadata?.id_corredor)
        const corredorValido =
          listaCorredoras.find((c) => c.id_corredor === metaCorredorId)?.id_corredor ??
          listaCorredoras[0]?.id_corredor ??
          1

        const nuevoPerfil = {
          id: authUser.id,
          id_corredor: corredorValido,
          nombre_completo: metaNombre || (authUser.email ? authUser.email.split('@')[0] : 'Operador Corredora'),
          email: authUser.email || '',
          rol: 'CORREDOR' as const,
        }

        const { data: perfilCreado } = await (supabase as any)
          .from('perfiles_usuarios')
          .insert(nuevoPerfil)
          .select('id, id_corredor, nombre_completo, email, rol')
          .maybeSingle()

        perfil = perfilCreado || nuevoPerfil
      }

      const rolReal: UserRole =
        perfil?.rol === 'ADMIN_NUAM' || perfil?.rol === 'AUDITOR' ? perfil.rol : 'CORREDOR'

      const corredorAsignado =
        rolReal === 'CORREDOR'
          ? listaCorredoras.find((c) => c.id_corredor === perfil?.id_corredor) ||
            CORREDORAS_DEMO.find((c) => c.id_corredor === perfil?.id_corredor) ||
            null
          : null

      return {
        id: authUser.id,
        email: perfil?.email || authUser.email || '',
        nombre: perfil?.nombre_completo || authUser.email || 'Operador nuam',
        rol: rolReal,
        corredor: corredorAsignado,
      }
    },
    []
  )

  // Restaurar y escuchar sesión JWT real de Supabase
  useEffect(() => {
    if (!supabase || !isLiveSupabaseConfigured) {
      setCargandoAuth(false)
      return
    }

    let montado = true

    const inicializarSesion = async () => {
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession()

        if (session?.user && montado) {
          const contexto = await hidratarPerfilUsuario(session.user, corredorasDisponibles)
          if (montado) {
            setUsuario(contexto)
            setModoOperacion('SUPABASE_CLOUD')
            ultimaActividadRef.current = Date.now()
          }
        }
      } catch (err) {
        console.warn('Error verificando sesión JWT inicial:', err)
      } finally {
        if (montado) setCargandoAuth(false)
      }
    }

    inicializarSesion()

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (!montado) return
      if (event === 'SIGNED_OUT' || !session?.user) {
        if (modoOperacion === 'SUPABASE_CLOUD') {
          setUsuario(null)
        }
        return
      }

      if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') {
        const contexto = await hidratarPerfilUsuario(session.user, corredorasDisponibles)
        if (montado) {
          setUsuario(contexto)
          setModoOperacion('SUPABASE_CLOUD')
          ultimaActividadRef.current = Date.now()
        }
      }
    })

    return () => {
      montado = false
      subscription.unsubscribe()
    }
  }, [hidratarPerfilUsuario, corredorasDisponibles])

  const cerrarSesion = useCallback(async (motivo?: string) => {
    if (supabase) {
      try {
        await supabase.auth.signOut()
      } catch (err) {
        console.warn('Error cerrando sesión Supabase:', err)
      }
    }
    limpiarCacheSensibleLocal()
    setUsuario(null)
    if (motivo) {
      setMotivoCierre(motivo)
    }
    if (isLiveSupabaseConfigured) {
      setModoOperacion('SUPABASE_CLOUD')
    }
  }, [])

  const renovarActividad = useCallback(() => {
    ultimaActividadRef.current = Date.now()
    setSegundosParaExpirar(INACTIVIDAD_TIMEOUT_SEGUNDOS)
  }, [])

  // Temporizador de cierre automático por inactividad (seguridad bancaria/bursátil)
  useEffect(() => {
    if (!usuario) return

    const actualizarActividad = () => {
      ultimaActividadRef.current = Date.now()
    }

    const eventos = ['mousedown', 'keydown', 'scroll', 'touchstart']
    eventos.forEach((ev) => window.addEventListener(ev, actualizarActividad, { passive: true }))

    const intervalo = window.setInterval(() => {
      const transcurridoSeg = Math.floor((Date.now() - ultimaActividadRef.current) / 1000)
      const restante = Math.max(0, INACTIVIDAD_TIMEOUT_SEGUNDOS - transcurridoSeg)
      setSegundosParaExpirar(restante)

      if (restante === 0) {
        cerrarSesion('Tu sesión se cerró automáticamente tras 15 minutos de inactividad para proteger los datos tributarios.')
      }
    }, 1000)

    return () => {
      eventos.forEach((ev) => window.removeEventListener(ev, actualizarActividad))
      window.clearInterval(intervalo)
    }
  }, [usuario, cerrarSesion])

  const iniciarSesion = async (email: string, password: string): Promise<ResultadoAuth> => {
    const bloqueoActual = obtenerSegundosBloqueo()
    if (bloqueoActual > 0) {
      return {
        exito: false,
        mensaje: `Demasiados intentos fallidos. Espera ${bloqueoActual}s antes de reintentar.`,
        bloqueadoSegundos: bloqueoActual,
      }
    }

    if (!supabase || !isLiveSupabaseConfigured) {
      return {
        exito: false,
        mensaje: 'Supabase Cloud no está configurado. Puedes usar el Modo Contingencia Offline.',
      }
    }

    setMotivoCierre(null)
    const emailLimpio = email.trim().toLowerCase()

    const { data, error } = await supabase.auth.signInWithPassword({
      email: emailLimpio,
      password,
    })

    if (error || !data.user) {
      const estado = registrarIntentoFallido()
      if (estado.bloqueado) {
        return {
          exito: false,
          mensaje: `Acceso bloqueado temporalmente por ${estado.segundosRestantes}s tras 5 intentos fallidos.`,
          bloqueadoSegundos: estado.segundosRestantes,
        }
      }

      // Mensaje genérico anti-enumeración de cuentas
      return {
        exito: false,
        mensaje: `Credenciales inválidas. Intento ${estado.intentos} de 5.`,
      }
    }

    limpiarIntentosFallidos()
    const contexto = await hidratarPerfilUsuario(data.user, corredorasDisponibles)
    setModoOperacion('SUPABASE_CLOUD')
    setUsuario(contexto)
    ultimaActividadRef.current = Date.now()
    setSegundosParaExpirar(INACTIVIDAD_TIMEOUT_SEGUNDOS)

    return {
      exito: true,
      mensaje: `Sesión iniciada como ${contexto.nombre}.`,
    }
  }

  const registrarOperador = async ({
    email,
    password,
    nombreCompleto,
    idCorredor,
  }: {
    email: string
    password: string
    nombreCompleto: string
    idCorredor: number
  }): Promise<ResultadoAuth> => {
    if (!supabase || !isLiveSupabaseConfigured) {
      return {
        exito: false,
        mensaje: 'El registro de cuentas requiere conexión a Supabase Cloud.',
      }
    }

    const emailLimpio = email.trim().toLowerCase()
    const nombreLimpio = sanitizarTexto(nombreCompleto, 100)

    const { data, error } = await supabase.auth.signUp({
      email: emailLimpio,
      password,
      options: {
        data: {
          nombre_completo: nombreLimpio,
          id_corredor: idCorredor,
        },
      },
    })

    if (error) {
      return {
        exito: false,
        mensaje: error.message || 'No fue posible completar el registro.',
      }
    }

    if (data.session && data.user) {
      const contexto = await hidratarPerfilUsuario(data.user, corredorasDisponibles)
      setModoOperacion('SUPABASE_CLOUD')
      setUsuario(contexto)
      ultimaActividadRef.current = Date.now()
      return {
        exito: true,
        mensaje: 'Operador registrado e iniciado en Supabase Cloud con rol CORREDOR.',
      }
    }

    return {
      exito: true,
      requiereConfirmacionEmail: true,
      mensaje: 'Cuenta creada. Revisa tu correo electrónico para confirmar la dirección antes de iniciar sesión.',
    }
  }

  const iniciarModoContingenciaOffline = (rol: UserRole = 'CORREDOR', corredor?: Corredor | null) => {
    setMotivoCierre(null)
    setModoOperacion('LOCAL_OFFLINE')
    ultimaActividadRef.current = Date.now()

    if (rol === 'ADMIN_NUAM') {
      setUsuario({
        id: 'offline_admin_nuam',
        email: 'contingencia.admin@nuam.local',
        nombre: 'Admin nuam (Contingencia Local)',
        rol: 'ADMIN_NUAM',
        corredor: null,
      })
    } else if (rol === 'AUDITOR') {
      setUsuario({
        id: 'offline_auditor_sii',
        email: 'contingencia.auditor@sii.local',
        nombre: 'Auditor SII (Contingencia Local)',
        rol: 'AUDITOR',
        corredor: null,
      })
    } else {
      const corr = corredor || corredorasDisponibles[0] || CORREDORAS_DEMO[0]
      setUsuario({
        id: `offline_${corr.rut_corredor}`,
        email: `contingencia@${corr.nombre_corredor.toLowerCase().split(' ')[0]}.local`,
        nombre: `Operador ${corr.nombre_corredor.split(' ')[0]} (Local)`,
        rol: 'CORREDOR',
        corredor: corr,
      })
    }
  }

  // Solo permitido en modo contingencia LOCAL_OFFLINE; en Cloud el rol lo dicta el JWT + RLS
  const cambiarRolSimulado = (nuevoRol: UserRole, nuevoCorredor?: Corredor | null) => {
    if (modoOperacion === 'SUPABASE_CLOUD') return
    iniciarModoContingenciaOffline(nuevoRol, nuevoCorredor)
  }

  const alternarModoOperacion = () => {
    if (modoOperacion === 'SUPABASE_CLOUD') {
      iniciarModoContingenciaOffline(usuario?.rol || 'CORREDOR', usuario?.corredor || null)
    } else if (isLiveSupabaseConfigured) {
      // Al volver a Cloud, exigimos re-autenticación real con JWT
      cerrarSesion('Cambiaste a Modo Cloud: inicia sesión con tus credenciales JWT de Supabase.')
    }
  }

  const mostrarAvisoInactividad = Boolean(usuario && segundosParaExpirar <= AVISO_INACTIVIDAD_SEGUNDOS)

  return (
    <AuthContext.Provider
      value={{
        usuario,
        cargandoAuth,
        corredorasDisponibles,
        modoOperacion,
        segundosParaExpirar,
        mostrarAvisoInactividad,
        iniciarSesion,
        registrarOperador,
        iniciarModoContingenciaOffline,
        cambiarRolSimulado,
        alternarModoOperacion,
        cerrarSesion,
        renovarActividad,
        motivoCierre,
        limpiarMotivoCierre: () => setMotivoCierre(null),
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
