import { useState, useEffect, useCallback } from 'react'
import { CalificacionTributaria, CalificacionInsert, FiltrosBusqueda, RegistroAuditoria } from '../types/taxRatings.types'
import { CALIFICACIONES_INICIALES, AUDITORIA_INICIAL } from '../utils/mockData'
import { useAuth } from './useAuth'
import { supabase } from '../lib/supabaseClient'
import { redondear8Decimales } from '../utils/factorFormulas'

export function useTaxRatings() {
  const { usuario, modoOperacion } = useAuth()
  const [calificaciones, setCalificaciones] = useState<CalificacionTributaria[]>([])
  const [auditorias, setAuditorias] = useState<RegistroAuditoria[]>([])
  const [cargando, setCargando] = useState<boolean>(false)
  const [error, setError] = useState<string | null>(null)

  // Cargar calificaciones y bitácora según modo (Cloud RLS vs Local Offline)
  const cargarCalificaciones = useCallback(async () => {
    if (!usuario) {
      setCalificaciones([])
      setAuditorias([])
      return
    }

    setCargando(true)
    setError(null)

    if (modoOperacion === 'SUPABASE_CLOUD' && supabase) {
      try {
        // 1. Consulta protegida por RLS en PostgreSQL (solo devuelve filas autorizadas al JWT)
        const { data, error: sbError } = await (supabase as any)
          .from('calificaciones_tributarias')
          .select('*')
          .order('ultima_actualizacion', { ascending: false })

        if (sbError) throw sbError
        setCalificaciones((data || []) as CalificacionTributaria[])

        // 2. Bitácora Audit Trail (RLS solo permite lectura a ADMIN_NUAM y AUDITOR)
        if (usuario.rol === 'ADMIN_NUAM' || usuario.rol === 'AUDITOR') {
          const { data: auditData, error: auditError } = await (supabase as any)
            .from('auditoria_calificaciones')
            .select('*')
            .order('fecha_evento', { ascending: false })
            .limit(100)

          if (!auditError && auditData) {
            setAuditorias(auditData as RegistroAuditoria[])
          } else {
            setAuditorias([])
          }
        } else {
          setAuditorias([])
        }
      } catch (err: any) {
        console.warn('Error consultando Supabase Cloud (RLS/Red):', err)
        setError(err.message || 'Error al consultar Supabase Cloud')
      } finally {
        setCargando(false)
      }
    } else {
      // Modo Contingencia Local Offline
      const cachedCal = localStorage.getItem('nuam_calificaciones_cache')
      const cachedAud = localStorage.getItem('nuam_auditoria_cache')
      setCalificaciones(cachedCal ? JSON.parse(cachedCal) : CALIFICACIONES_INICIALES)
      setAuditorias(cachedAud ? JSON.parse(cachedAud) : AUDITORIA_INICIAL)
      setCargando(false)
    }
  }, [modoOperacion, usuario])

  useEffect(() => {
    cargarCalificaciones()
  }, [cargarCalificaciones])

  // Persistir caché local exclusivamente en modo contingencia offline
  useEffect(() => {
    if (modoOperacion === 'LOCAL_OFFLINE' && usuario) {
      localStorage.setItem('nuam_calificaciones_cache', JSON.stringify(calificaciones))
      localStorage.setItem('nuam_auditoria_cache', JSON.stringify(auditorias))
    }
  }, [calificaciones, auditorias, modoOperacion, usuario])

  /**
   * Guarda o actualiza un ajuste local o registro oficial
   */
  const guardarCalificacion = async (datos: CalificacionInsert): Promise<{ exito: boolean; mensaje: string }> => {
    if (!usuario) {
      return { exito: false, mensaje: 'Sesión no autenticada. Inicia sesión para guardar.' }
    }
    if (usuario.rol === 'AUDITOR') {
      return { exito: false, mensaje: 'Acceso denegado: El rol AUDITOR es de solo lectura.' }
    }

    try {
      // 1. Validar que ningún factor sea negativo y que la suma sea <= 1.00000000
      for (let f = 8; f <= 37; f++) {
        const fKey = `factor_${f.toString().padStart(2, '0')}` as keyof CalificacionInsert
        const val = Number(datos[fKey]) || 0
        if (val < 0) {
          return {
            exito: false,
            mensaje: `Error de Regla SII: El Factor ${f} no puede ser negativo (${val}). Solo se permiten números positivos.`,
          }
        }
      }

      let suma = 0
      for (let f = 8; f <= 16; f++) {
        const fKey = `factor_${f.toString().padStart(2, '0')}` as keyof CalificacionInsert
        suma += Number(datos[fKey]) || 0
      }
      suma = redondear8Decimales(suma)

      if (suma < 0 || suma > 1.00000000) {
        return {
          exito: false,
          mensaje: `Error de Regla SII: La suma de factores 8 a 16 (${suma.toFixed(8)}) debe estar entre 0.00000000 y 1.00000000. Guardado impedido.`,
        }
      }

      const idCorredor = usuario.rol === 'ADMIN_NUAM' ? null : usuario.corredor?.id_corredor || null
      const esLocal = usuario.rol !== 'ADMIN_NUAM'

      const registroParaGuardar: CalificacionInsert = {
        ...datos,
        id_corredor_propietario: idCorredor,
        es_local: esLocal,
        creado_por: usuario.id,
      }

      if (modoOperacion === 'SUPABASE_CLOUD' && supabase) {
        if (datos.id_calificacion) {
          const { error: updateError } = await (supabase as any)
            .from('calificaciones_tributarias')
            .update(registroParaGuardar)
            .eq('id_calificacion', datos.id_calificacion)

          if (updateError) {
            console.error('Error al actualizar por ID:', updateError)
            throw updateError
          }
        } else {
          let query = (supabase as any)
            .from('calificaciones_tributarias')
            .select('id_calificacion')
            .eq('ejercicio_comercial', datos.ejercicio_comercial)
            .eq('mercado', datos.mercado)
            .eq('instrumento', datos.instrumento)
            .eq('secuencia_evento', datos.secuencia_evento)

          if (idCorredor === null) {
            query = query.is('id_corredor_propietario', null)
          } else {
            query = query.eq('id_corredor_propietario', idCorredor)
          }

          const { data: existente } = await query.maybeSingle()

          if (existente?.id_calificacion) {
            const { error: updateExistingError } = await (supabase as any)
              .from('calificaciones_tributarias')
              .update(registroParaGuardar)
              .eq('id_calificacion', existente.id_calificacion)

            if (updateExistingError) throw updateExistingError
          } else {
            const { error: insertError } = await (supabase as any)
              .from('calificaciones_tributarias')
              .insert(registroParaGuardar)

            if (insertError) throw insertError
          }
        }

        await cargarCalificaciones()
        return {
          exito: true,
          mensaje: 'Calificación persistida exitosamente en PostgreSQL (Supabase Proyectnuam).',
        }
      } else {
        // Persistencia en Modo Contingencia Local Offline
        const ahora = new Date().toISOString()
        const indexExistente = calificaciones.findIndex(
          (c) =>
            c.ejercicio_comercial === datos.ejercicio_comercial &&
            c.mercado === datos.mercado &&
            c.instrumento === datos.instrumento &&
            c.secuencia_evento === datos.secuencia_evento &&
            c.id_corredor_propietario === idCorredor
        )

        const nuevoId = indexExistente >= 0 ? calificaciones[indexExistente].id_calificacion : Date.now()
        const estadoPrevio = indexExistente >= 0 ? calificaciones[indexExistente] : null

        const calificacionCompleta: CalificacionTributaria = {
          ...(registroParaGuardar as any),
          id_calificacion: nuevoId,
          suma_factores_8_16: suma,
          ultima_actualizacion: ahora,
        }

        if (indexExistente >= 0) {
          setCalificaciones((prev) => prev.map((item, i) => (i === indexExistente ? calificacionCompleta : item)))
        } else {
          setCalificaciones((prev) => [calificacionCompleta, ...prev])
        }

        const nuevoRegistroAuditoria: RegistroAuditoria = {
          id_auditoria: Date.now(),
          id_calificacion: nuevoId,
          usuario_id: usuario.id,
          accion: indexExistente >= 0 ? 'UPDATE' : 'INSERT',
          llave_negocio: `${datos.ejercicio_comercial}-${datos.mercado}-${datos.instrumento}-${datos.secuencia_evento}`,
          valores_anteriores: estadoPrevio as any,
          valores_nuevos: calificacionCompleta as any,
          direccion_ip: '127.0.0.1 (Localhost)',
          fecha_evento: ahora,
        }
        setAuditorias((prev) => [nuevoRegistroAuditoria, ...prev])

        return {
          exito: true,
          mensaje: esLocal
            ? `Ajuste local guardado en caché local para ${usuario.corredor?.nombre_corredor}.`
            : 'Calificación oficial guardada en caché local.',
        }
      }
    } catch (err: any) {
      console.error('Error al guardar:', err)
      return { exito: false, mensaje: err.message || 'Error inesperado al persistir en base de datos.' }
    }
  }

  const guardarLoteCSV = async (lote: CalificacionInsert[]): Promise<{ exitosos: number; fallidos: number }> => {
    let exitosos = 0
    let fallidos = 0

    for (const item of lote) {
      const res = await guardarCalificacion(item)
      if (res.exito) exitosos++
      else fallidos++
    }

    return { exitosos, fallidos }
  }

  /**
   * Filtra las calificaciones aplicando filtros de búsqueda y aislamiento multi-tenant
   */
  const obtenerCalificacionesFiltradas = (filtros: FiltrosBusqueda): CalificacionTributaria[] => {
    if (!usuario) return []
    const idCorredorActivo = usuario.corredor?.id_corredor

    return calificaciones.filter((item) => {
      if (usuario.rol === 'CORREDOR') {
        const esOficial = !item.es_local
        const esSuAjuste = item.es_local && item.id_corredor_propietario === idCorredorActivo
        if (!esOficial && !esSuAjuste) return false
      }

      if (filtros.origen === 'OFICIAL' && item.es_local) return false
      if (filtros.origen === 'LOCAL' && !item.es_local) return false
      if (filtros.mercado !== 'TODOS' && item.mercado !== filtros.mercado) return false
      if (filtros.ejercicioComercial !== 'TODOS' && item.ejercicio_comercial !== filtros.ejercicioComercial) return false

      if (filtros.terminoBusqueda) {
        const query = filtros.terminoBusqueda.toLowerCase()
        const coincideInstrumento = item.instrumento.toLowerCase().includes(query)
        const coincideEmisor = item.razon_social_emisor?.toLowerCase().includes(query) || false
        const coincideSecuencia = item.secuencia_evento.toString().includes(query)
        if (!coincideInstrumento && !coincideEmisor && !coincideSecuencia) return false
      }

      return true
    })
  }

  return {
    calificaciones,
    auditorias,
    cargando,
    error,
    guardarCalificacion,
    guardarLoteCSV,
    obtenerCalificacionesFiltradas,
    recargar: cargarCalificaciones,
  }
}
