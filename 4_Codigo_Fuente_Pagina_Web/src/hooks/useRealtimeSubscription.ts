import { useEffect, useState } from 'react'
import { supabase, isLiveSupabaseConfigured } from '../lib/supabaseClient'

export function useRealtimeSubscription(onCambioDetectado: () => void) {
  const [estaConectado, setEstaConectado] = useState<boolean>(false)
  const [ultimoEvento, setUltimoEvento] = useState<string | null>(null)

  useEffect(() => {
    if (!isLiveSupabaseConfigured || !supabase) {
      // Simular estado de conexión local para fines demostrativos
      setEstaConectado(true)
      return
    }

    // Apertura del canal WebSocket WSS según la Guía Metodológica de INACAP (Vista 3)
    const channel = supabase
      .channel('nuam-realtime-calificaciones')
      .on(
        'postgres_changes' as any,
        {
          event: '*',
          schema: 'public',
          table: 'calificaciones_tributarias',
        },
        (payload: any) => {
          console.log('[WebSocket Realtime] Evento recibido desde PostgreSQL:', payload)
          setUltimoEvento(`${payload.eventType} a las ${new Date().toLocaleTimeString()}`)
          onCambioDetectado()
        }
      )
      .subscribe((status: string) => {
        if (status === 'SUBSCRIBED') {
          setEstaConectado(true)
        } else if (status === 'CLOSED' || status === 'CHANNEL_ERROR') {
          setEstaConectado(false)
        }
      })

    return () => {
      if (supabase) {
        supabase.removeChannel(channel)
      }
    }
  }, [onCambioDetectado])

  return { estaConectado, ultimoEvento }
}
