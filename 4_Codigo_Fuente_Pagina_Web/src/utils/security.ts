export interface EvaluacionPassword {
  puntaje: number // 0 a 5
  etiqueta: 'Muy débil' | 'Débil' | 'Aceptable' | 'Fuerte' | 'Muy fuerte'
  esValida: boolean
  requisitos: {
    longitudMinima: boolean
    mayuscula: boolean
    minuscula: boolean
    numero: boolean
    simbolo: boolean
  }
}

/**
 * Evalúa la fortaleza de una contraseña según estándares OWASP ASVS (mínimo 8 caracteres + complejidad).
 */
export function evaluarFortalezaPassword(password: string): EvaluacionPassword {
  const requisitos = {
    longitudMinima: password.length >= 8,
    mayuscula: /[A-Z]/.test(password),
    minuscula: /[a-z]/.test(password),
    numero: /[0-9]/.test(password),
    simbolo: /[^A-Za-z0-9\s]/.test(password),
  }

  const puntaje = Object.values(requisitos).filter(Boolean).length

  let etiqueta: EvaluacionPassword['etiqueta'] = 'Muy débil'
  if (puntaje === 2) etiqueta = 'Débil'
  else if (puntaje === 3) etiqueta = 'Aceptable'
  else if (puntaje === 4) etiqueta = 'Fuerte'
  else if (puntaje === 5) etiqueta = 'Muy fuerte'

  const esValida =
    requisitos.longitudMinima &&
    requisitos.mayuscula &&
    requisitos.minuscula &&
    requisitos.numero &&
    requisitos.simbolo

  return { puntaje, etiqueta, esValida, requisitos }
}

/**
 * Valida formato estricto de correo electrónico corporativo.
 */
export function esEmailValido(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())
}

/**
 * Sanitiza entradas de texto de usuario removiendo caracteres de control o delimitadores HTML básicos.
 */
export function sanitizarTexto(valor: string, maxLen = 120): string {
  return valor.replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, maxLen)
}

const STORAGE_KEY_INTENTOS = 'nuam_auth_rate_limit'
const MAX_INTENTOS_FALLIDOS = 5
const BLOQUEO_SEGUNDOS = 30

interface EstadoRateLimit {
  intentos: number
  bloqueadoHasta: number | null
}

function leerEstadoRateLimit(): EstadoRateLimit {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY_INTENTOS)
    if (!raw) return { intentos: 0, bloqueadoHasta: null }
    return JSON.parse(raw) as EstadoRateLimit
  } catch {
    return { intentos: 0, bloqueadoHasta: null }
  }
}

export function obtenerSegundosBloqueo(): number {
  const estado = leerEstadoRateLimit()
  if (!estado.bloqueadoHasta) return 0
  const restanteMs = estado.bloqueadoHasta - Date.now()
  if (restanteMs <= 0) {
    limpiarIntentosFallidos()
    return 0
  }
  return Math.ceil(restanteMs / 1000)
}

export function obtenerIntentosFallidos(): number {
  return leerEstadoRateLimit().intentos
}

export function registrarIntentoFallido(): { bloqueado: boolean; segundosRestantes: number; intentos: number } {
  const estado = leerEstadoRateLimit()
  const nuevosIntentos = estado.intentos + 1
  if (nuevosIntentos >= MAX_INTENTOS_FALLIDOS) {
    const bloqueadoHasta = Date.now() + BLOQUEO_SEGUNDOS * 1000
    sessionStorage.setItem(
      STORAGE_KEY_INTENTOS,
      JSON.stringify({ intentos: nuevosIntentos, bloqueadoHasta })
    )
    return { bloqueado: true, segundosRestantes: BLOQUEO_SEGUNDOS, intentos: nuevosIntentos }
  }

  sessionStorage.setItem(
    STORAGE_KEY_INTENTOS,
    JSON.stringify({ intentos: nuevosIntentos, bloqueadoHasta: null })
  )
  return { bloqueado: false, segundosRestantes: 0, intentos: nuevosIntentos }
}

export function limpiarIntentosFallidos(): void {
  sessionStorage.removeItem(STORAGE_KEY_INTENTOS)
}
