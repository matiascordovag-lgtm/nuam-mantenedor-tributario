import { useState, useMemo } from 'react'
import { redondear8Decimales, calcularSumaFactoresCriticos, validarReglaSumaSII } from '../utils/factorFormulas'

export function useFactorCalculator(factoresIniciales?: Record<string, number>) {
  const [factores, setFactores] = useState<Record<string, number>>(() => {
    const init: Record<string, number> = {}
    for (let f = 8; f <= 37; f++) {
      const key = `factor_${f.toString().padStart(2, '0')}`
      init[key] = factoresIniciales?.[key] ? redondear8Decimales(factoresIniciales[key]) : 0.00000000
    }
    return init
  })

  // Montos monetarios auxiliares para conversión de dividendo a factores
  const [montoTotalDividendo, setMontoTotalDividendo] = useState<number>(0)
  const [montosPorFactor, setMontosPorFactor] = useState<Record<number, number>>({})

  // Actualizar un factor individual (no permite valores negativos)
  const actualizarFactor = (numeroFactor: number, nuevoValor: number) => {
    const key = `factor_${numeroFactor.toString().padStart(2, '0')}`
    const valorSeguro = Math.max(0, nuevoValor)
    const valorRedondeado = redondear8Decimales(valorSeguro)

    setFactores((prev) => ({
      ...prev,
      [key]: valorRedondeado,
    }))
  }

  // Suma en vivo de factores críticos (8 al 16)
  const sumaCritica = useMemo(() => {
    return calcularSumaFactoresCriticos(factores)
  }, [factores])

  // Validación de la regla SII en vivo
  const estadoValidacionSII = useMemo(() => {
    return validarReglaSumaSII(sumaCritica)
  }, [sumaCritica])

  // Convertir montos ingresados a factores proporcionales
  const calcularDesdeMontos = (montoTotal: number, montos: Record<number, number>) => {
    setMontoTotalDividendo(montoTotal)
    setMontosPorFactor(montos)

    if (montoTotal <= 0) return

    setFactores((prev) => {
      const nuevos = { ...prev }
      for (let f = 8; f <= 37; f++) {
        const key = `factor_${f.toString().padStart(2, '0')}`
        const monto = Math.max(0, montos[f] || 0)
        nuevos[key] = redondear8Decimales(monto / montoTotal)
      }
      return nuevos
    })
  }

  const reiniciar = () => {
    const limpios: Record<string, number> = {}
    for (let f = 8; f <= 37; f++) {
      const key = `factor_${f.toString().padStart(2, '0')}`
      limpios[key] = 0.00000000
    }
    setFactores(limpios)
    setMontoTotalDividendo(0)
    setMontosPorFactor({})
  }

  return {
    factores,
    setFactores,
    actualizarFactor,
    sumaCritica,
    estadoValidacionSII,
    montoTotalDividendo,
    montosPorFactor,
    calcularDesdeMontos,
    reiniciar,
  }
}
