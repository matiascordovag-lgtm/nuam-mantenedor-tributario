import { Database } from './database.types'

export type CalificacionTributaria = Database['public']['Tables']['calificaciones_tributarias']['Row']
export type CalificacionInsert = Database['public']['Tables']['calificaciones_tributarias']['Insert']
export type CalificacionUpdate = Database['public']['Tables']['calificaciones_tributarias']['Update']
export type Corredor = Database['public']['Tables']['corredores']['Row']
export type PerfilUsuario = Database['public']['Tables']['perfiles_usuarios']['Row']
export type RegistroAuditoria = Database['public']['Tables']['auditoria_calificaciones']['Row']

export type MercadoType = 'ACCIONES' | 'CFI' | 'FM'
export type OrigenFiltroType = 'TODOS' | 'OFICIAL' | 'LOCAL'
export type UserRole = 'CORREDOR' | 'ADMIN_NUAM' | 'AUDITOR'

export interface UserContext {
  id: string
  email: string
  nombre: string
  rol: UserRole
  corredor: Corredor | null
}

export interface FactorItem {
  codigo: string // 'factor_08', 'factor_09', etc.
  numero: number // 8, 9, ... 37
  nombre: string
  descripcion: string
  esCriticoSuma: boolean // true si está entre 8 y 16
  valor: number
}

export interface FiltrosBusqueda {
  mercado: MercadoType | 'TODOS'
  ejercicioComercial: number | 'TODOS'
  origen: OrigenFiltroType
  terminoBusqueda: string
}

export interface ResumenValidacionCSV {
  totalFilas: number
  filasValidas: number
  filasInvalidas: number
  tiempoProcesamientoMs: number
  errores: Array<{ fila: number; columna: string; motivo: string }>
}
