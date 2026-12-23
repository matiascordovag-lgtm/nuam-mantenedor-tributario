// ============================================================================
// MOTOR MATEMÁTICO DE CALIFICACIONES TRIBUTARIAS - SII (DJ 1948 / DJ 1949)
// REDONDEO ESTRICTO A 8 DECIMALES Y VALIDACIÓN DE SUMA <= 1.00000000
// ============================================================================

export const NOMBRES_FACTORES: Record<number, { nombre: string; desc: string }> = {
  8: { nombre: 'Factor 08', desc: 'Rentas Afectas a Impuesto Global Complementario con crédito' },
  9: { nombre: 'Factor 09', desc: 'Rentas Afectas a Impuesto Global Complementario sin crédito' },
  10: { nombre: 'Factor 10', desc: 'Rentas Exentas de Impuesto Global Complementario' },
  11: { nombre: 'Factor 11', desc: 'Ingresos No Constitutivos de Renta (INR)' },
  12: { nombre: 'Factor 12', desc: 'Rentas con Impuesto de Primera Categoría Voluntario' },
  13: { nombre: 'Factor 13', desc: 'Otras Rentas con Crédito IPE' },
  14: { nombre: 'Factor 14', desc: 'Rentas con Crédito Art. 33 bis LIR' },
  15: { nombre: 'Factor 15', desc: 'Utilidades Afectas a Impuesto Sustitutivo ISFUT' },
  16: { nombre: 'Factor 16', desc: 'Rentas Exentas Art. 107 LIR (Mayor valor bursátil)' },
  17: { nombre: 'Factor 17', desc: 'Crédito Impuesto Primera Categoría acumulado sujeto a restitución' },
  18: { nombre: 'Factor 18', desc: 'Crédito Impuesto Primera Categoría no sujeto a restitución' },
  19: { nombre: 'Factor 19', desc: 'Tasa Efectiva de Crédito FOS' },
  20: { nombre: 'Factor 20', desc: 'Crédito por Impuestos Pagados en el Exterior (IPE)' },
  21: { nombre: 'Factor 21', desc: 'Factor de Proporcionalidad de Devolución de Capital' },
  22: { nombre: 'Factor 22', desc: 'Exceso de Distribuciones Desproporcionadas Art. 17 N° 7' },
  23: { nombre: 'Factor 23', desc: 'Rentas Gravadas con Tasa Única 35%' },
  24: { nombre: 'Factor 24', desc: 'Rentas exentas por Convenios de Doble Tributación' },
  25: { nombre: 'Factor 25', desc: 'Factor de Ajuste de Moneda Extranjera' },
  26: { nombre: 'Factor 26', desc: 'Factor de Compensación por Fusión o Escisión' },
  27: { nombre: 'Factor 27', desc: 'Factor Proporcional Serie Accionaria Preferente' },
  28: { nombre: 'Factor 28', desc: 'Factor Retención Impuesto Adicional No Residentes' },
  29: { nombre: 'Factor 29', desc: 'Factor Imputación Saldo Acumulado de Créditos (SAC)' },
  30: { nombre: 'Factor 30', desc: 'Crédito por Donaciones con Fines Sociales' },
  31: { nombre: 'Factor 31', desc: 'Factor Exento Fondo de Cesantía Solidario' },
  32: { nombre: 'Factor 32', desc: 'Factor Beneficio Tributario Art. 57 bis histórico' },
  33: { nombre: 'Factor 33', desc: 'Factor Proporción Retiro en Exceso' },
  34: { nombre: 'Factor 34', desc: 'Factor Afecto Impuesto Verde LIR' },
  35: { nombre: 'Factor 35', desc: 'Factor Deducción Gastos Rechazados Art. 21' },
  36: { nombre: 'Factor 36', desc: 'Factor Amortización Intangibles Tributarios' },
  37: { nombre: 'Factor 37', desc: 'Factor Liquidación Final Régimen ProPyme 14 D' },
}

/**
 * Aplica redondeo bancario y estricto a 8 decimales
 */
export function redondear8Decimales(valor: number): number {
  if (isNaN(valor) || !isFinite(valor)) return 0.00000000
  return Number(Math.round(Number(valor + 'e8')) + 'e-8')
}

/**
 * Formatea un número asegurando exactamente 8 cifras decimales
 */
export function formatear8Decimales(valor: number): string {
  const v = redondear8Decimales(valor)
  return v.toFixed(8)
}

/**
 * Calcula la suma de los factores tributarios críticos (Factor 8 al 16)
 */
export function calcularSumaFactoresCriticos(factores: Record<string, number>): number {
  let suma = 0
  for (let i = 8; i <= 16; i++) {
    const key = `factor_${i.toString().padStart(2, '0')}`
    const val = Number(factores[key]) || 0
    suma += val
  }
  return redondear8Decimales(suma)
}

/**
 * Valida la regla de negocio del SII: la suma de los factores 8 al 16 debe ser <= 1.00000000
 */
export function validarReglaSumaSII(sumaFactores: number): { esValido: boolean; diferencia: number; mensaje: string } {
  const sumaRedondeada = redondear8Decimales(sumaFactores)
  const diferencia = redondear8Decimales(1.00000000 - sumaRedondeada)

  if (sumaRedondeada < 0) {
    return {
      esValido: false,
      diferencia,
      mensaje: `Error de Regla SII: No se permiten números negativos en la suma de factores (${sumaRedondeada.toFixed(8)}).`
    }
  }

  if (sumaRedondeada <= 1.00000000) {
    return {
      esValido: true,
      diferencia,
      mensaje: `Suma válida (${sumaRedondeada.toFixed(8)} <= 1.00000000). Margen disponible: ${diferencia.toFixed(8)}`
    }
  } else {
    return {
      esValido: false,
      diferencia,
      mensaje: `Violación de Regla SII: La suma de factores 8 al 16 (${sumaRedondeada.toFixed(8)}) supera el límite máximo de 1.00000000 por ${Math.abs(diferencia).toFixed(8)}.`
    }
  }
}

/**
 * Calcula factores a partir de montos monetarios de dividendo
 */
export function calcularFactoresDesdeMontos(montoTotal: number, montosPorFactor: Record<number, number>): Record<string, number> {
  const factores: Record<string, number> = {}
  if (montoTotal <= 0) return factores

  for (let i = 8; i <= 37; i++) {
    const key = `factor_${i.toString().padStart(2, '0')}`
    const monto = Math.max(0, montosPorFactor[i] || 0)
    factores[key] = redondear8Decimales(monto / montoTotal)
  }

  return factores
}
