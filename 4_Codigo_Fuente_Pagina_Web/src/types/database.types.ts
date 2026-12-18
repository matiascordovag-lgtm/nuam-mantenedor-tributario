export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      corredores: {
        Row: {
          id_corredor: number
          rut_corredor: string
          nombre_corredor: string
          pais: 'CHILE' | 'PERU' | 'COLOMBIA'
          activo: boolean
          fecha_creacion: string
        }
        Insert: {
          id_corredor?: number
          rut_corredor: string
          nombre_corredor: string
          pais?: 'CHILE' | 'PERU' | 'COLOMBIA'
          activo?: boolean
          fecha_creacion?: string
        }
        Update: {
          id_corredor?: number
          rut_corredor?: string
          nombre_corredor?: string
          pais?: 'CHILE' | 'PERU' | 'COLOMBIA'
          activo?: boolean
          fecha_creacion?: string
        }
      }
      perfiles_usuarios: {
        Row: {
          id: string
          id_corredor: number | null
          nombre_completo: string
          email: string
          rol: 'CORREDOR' | 'ADMIN_NUAM' | 'AUDITOR'
          fecha_asignacion: string
        }
        Insert: {
          id: string
          id_corredor?: number | null
          nombre_completo: string
          email: string
          rol: 'CORREDOR' | 'ADMIN_NUAM' | 'AUDITOR'
          fecha_asignacion?: string
        }
        Update: {
          id?: string
          id_corredor?: number | null
          nombre_completo?: string
          email?: string
          rol?: 'CORREDOR' | 'ADMIN_NUAM' | 'AUDITOR'
          fecha_asignacion?: string
        }
      }
      calificaciones_tributarias: {
        Row: {
          id_calificacion: number
          ejercicio_comercial: number
          mercado: 'ACCIONES' | 'CFI' | 'FM'
          instrumento: string
          razon_social_emisor: string | null
          fecha_pago: string
          secuencia_evento: number
          id_corredor_propietario: number | null
          es_local: boolean
          factor_08: number
          factor_09: number
          factor_10: number
          factor_11: number
          factor_12: number
          factor_13: number
          factor_14: number
          factor_15: number
          factor_16: number
          factor_17: number
          factor_18: number
          factor_19: number
          factor_20: number
          factor_21: number
          factor_22: number
          factor_23: number
          factor_24: number
          factor_25: number
          factor_26: number
          factor_27: number
          factor_28: number
          factor_29: number
          factor_30: number
          factor_31: number
          factor_32: number
          factor_33: number
          factor_34: number
          factor_35: number
          factor_36: number
          factor_37: number
          suma_factores_8_16: number
          observaciones: string | null
          creado_por: string | null
          ultima_actualizacion: string
        }
        Insert: {
          id_calificacion?: number
          ejercicio_comercial: number
          mercado: 'ACCIONES' | 'CFI' | 'FM'
          instrumento: string
          razon_social_emisor?: string | null
          fecha_pago: string
          secuencia_evento: number
          id_corredor_propietario?: number | null
          es_local?: boolean
          factor_08?: number
          factor_09?: number
          factor_10?: number
          factor_11?: number
          factor_12?: number
          factor_13?: number
          factor_14?: number
          factor_15?: number
          factor_16?: number
          factor_17?: number
          factor_18?: number
          factor_19?: number
          factor_20?: number
          factor_21?: number
          factor_22?: number
          factor_23?: number
          factor_24?: number
          factor_25?: number
          factor_26?: number
          factor_27?: number
          factor_28?: number
          factor_29?: number
          factor_30?: number
          factor_31?: number
          factor_32?: number
          factor_33?: number
          factor_34?: number
          factor_35?: number
          factor_36?: number
          factor_37?: number
          observaciones?: string | null
          creado_por?: string | null
          ultima_actualizacion?: string
        }
        Update: Partial<Database['public']['Tables']['calificaciones_tributarias']['Insert']>
      }
      auditoria_calificaciones: {
        Row: {
          id_auditoria: number
          id_calificacion: number
          usuario_id: string | null
          accion: 'INSERT' | 'UPDATE' | 'DELETE'
          llave_negocio: string
          valores_anteriores: Json | null
          valores_nuevos: Json | null
          direccion_ip: string | null
          fecha_evento: string
        }
      }
    }
  }
}
