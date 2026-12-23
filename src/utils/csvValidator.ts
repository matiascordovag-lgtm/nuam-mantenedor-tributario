import Papa from 'papaparse'
import { CalificacionInsert, ResumenValidacionCSV } from '../types/taxRatings.types'
import { redondear8Decimales } from './factorFormulas'

export function procesarArchivoCSV(
  archivo: File,
  idCorredor: number | null
): Promise<{ datosValidos: CalificacionInsert[]; resumen: ResumenValidacionCSV }> {
  const inicioTiempo = performance.now()

  return new Promise((resolve, reject) => {
    Papa.parse(archivo, {
      header: true,
      skipEmptyLines: true,
      dynamicTyping: true,
      complete: (results) => {
        const filas = results.data as Record<string, any>[]
        const datosValidos: CalificacionInsert[] = []
        const errores: Array<{ fila: number; columna: string; motivo: string }> = []

        filas.forEach((fila, index) => {
          const numFila = index + 2 // Fila 1 es cabecera

          // Validar campos obligatorios
          if (!fila.ejercicio_comercial || isNaN(Number(fila.ejercicio_comercial))) {
            errores.push({ fila: numFila, columna: 'ejercicio_comercial', motivo: 'Ejercicio comercial inválido o ausente' })
            return
          }
          if (!fila.mercado || !['ACCIONES', 'CFI', 'FM'].includes(String(fila.mercado).toUpperCase())) {
            errores.push({ fila: numFila, columna: 'mercado', motivo: 'Mercado debe ser ACCIONES, CFI o FM' })
            return
          }
          if (!fila.instrumento || String(fila.instrumento).trim() === '') {
            errores.push({ fila: numFila, columna: 'instrumento', motivo: 'Némesis o ticker de instrumento requerido' })
            return
          }
          if (!fila.secuencia_evento || Number(fila.secuencia_evento) < 10000) {
            errores.push({ fila: numFila, columna: 'secuencia_evento', motivo: 'Secuencia de evento debe ser >= 10000' })
            return
          }
          if (!fila.fecha_pago) {
            errores.push({ fila: numFila, columna: 'fecha_pago', motivo: 'Fecha de pago requerida (YYYY-MM-DD)' })
            return
          }

          // Computar y validar suma de factores 8 a 16
          let sumaF8F16 = 0
          const factoresPayload: Record<string, number> = {}

          for (let f = 8; f <= 37; f++) {
            const fKey = `factor_${f.toString().padStart(2, '0')}`
            const rawVal = fila[fKey] !== undefined && fila[fKey] !== null ? Number(fila[fKey]) : 0
            if (isNaN(rawVal) || rawVal < 0) {
              errores.push({
                fila: numFila,
                columna: fKey,
                motivo: `No se permiten valores negativos en ${fKey} (${rawVal})`
              })
              return
            }
            const redondeado = redondear8Decimales(rawVal)
            factoresPayload[fKey] = redondeado

            if (f >= 8 && f <= 16) {
              sumaF8F16 += redondeado
            }
          }

          sumaF8F16 = redondear8Decimales(sumaF8F16)
          if (sumaF8F16 > 1.00000000) {
            errores.push({
              fila: numFila,
              columna: 'factor_08..16',
              motivo: `Suma de factores tributarios excede 1.0 (${sumaF8F16.toFixed(8)})`
            })
            return
          }

          // Crear objeto tipado para insertar
          const calificacion: CalificacionInsert = {
            ejercicio_comercial: Number(fila.ejercicio_comercial),
            mercado: String(fila.mercado).toUpperCase() as 'ACCIONES' | 'CFI' | 'FM',
            instrumento: String(fila.instrumento).toUpperCase().trim(),
            razon_social_emisor: fila.razon_social_emisor ? String(fila.razon_social_emisor).trim() : null,
            fecha_pago: String(fila.fecha_pago),
            secuencia_evento: Number(fila.secuencia_evento),
            id_corredor_propietario: idCorredor,
            es_local: idCorredor !== null,
            observaciones: fila.observaciones ? String(fila.observaciones) : 'Cargado vía Ingesta Masiva CSV',
            ...factoresPayload
          }

          datosValidos.push(calificacion)
        })

        const finTiempo = performance.now()
        const tiempoProcesamientoMs = Math.round(finTiempo - inicioTiempo)

        const resumen: ResumenValidacionCSV = {
          totalFilas: filas.length,
          filasValidas: datosValidos.length,
          filasInvalidas: errores.length,
          tiempoProcesamientoMs,
          errores
        }

        resolve({ datosValidos, resumen })
      },
      error: (err) => {
        reject(new Error(`Error al leer archivo CSV: ${err.message}`))
      }
    })
  })
}
