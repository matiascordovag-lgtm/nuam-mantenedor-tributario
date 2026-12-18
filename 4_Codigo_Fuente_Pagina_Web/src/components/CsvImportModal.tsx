import React, { useState } from 'react'
import { CalificacionInsert, ResumenValidacionCSV } from '../types/taxRatings.types'
import { procesarArchivoCSV } from '../utils/csvValidator'
import { useAuth } from '../hooks/useAuth'
import { X, Upload, CheckCircle2, AlertTriangle, FileSpreadsheet, Clock } from 'lucide-react'

interface CsvImportModalProps {
  onCerrar: () => void
  onConfirmarCarga: (datos: CalificacionInsert[]) => Promise<{ exitosos: number; fallidos: number }>
}

export const CsvImportModal: React.FC<CsvImportModalProps> = ({
  onCerrar,
  onConfirmarCarga,
}) => {
  const { usuario } = useAuth()
  const [archivo, setArchivo] = useState<File | null>(null)
  const [procesando, setProcesando] = useState<boolean>(false)
  const [resumen, setResumen] = useState<ResumenValidacionCSV | null>(null)
  const [datosValidados, setDatosValidados] = useState<CalificacionInsert[]>([])
  const [guardando, setGuardando] = useState<boolean>(false)
  const [resultadoFinal, setResultadoFinal] = useState<{ exitosos: number; fallidos: number } | null>(null)

  const manejarArchivoSeleccionado = async (file: File) => {
    setArchivo(file)
    setProcesando(true)
    setResumen(null)
    setResultadoFinal(null)

    try {
      const idCorredor = usuario.rol === 'ADMIN_NUAM' ? null : usuario.corredor?.id_corredor || null
      const { datosValidos, resumen: resumenResultado } = await procesarArchivoCSV(file, idCorredor)

      setDatosValidados(datosValidos)
      setResumen(resumenResultado)
    } catch (err: any) {
      alert(`Error al procesar archivo: ${err.message}`)
    } finally {
      setProcesando(false)
    }
  }

  const manejarDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      manejarArchivoSeleccionado(e.dataTransfer.files[0])
    }
  }

  const manejarCommit = async () => {
    if (datosValidados.length === 0) return
    setGuardando(true)
    try {
      const res = await onConfirmarCarga(datosValidados)
      setResultadoFinal(res)
    } finally {
      setGuardando(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-3xl flex flex-col shadow-2xl overflow-hidden max-h-[90vh]">
        {/* Cabecera */}
        <div className="px-6 py-4 bg-slate-950/80 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <FileSpreadsheet className="w-5 h-5 text-amber-400" />
            <div>
              <h2 className="text-base font-bold text-white">Ingesta Masiva de Calificaciones (CSV)</h2>
              <p className="text-xs text-slate-400">
                Previsualización y validación en 2 pasos para lotes de hasta 10.000 registros (RF-03).
              </p>
            </div>
          </div>
          <button onClick={onCerrar} className="p-1 text-slate-400 hover:text-white transition">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Contenido */}
        <div className="p-6 overflow-y-auto space-y-6">
          {/* Zona Drag & Drop */}
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={manejarDrop}
            className="border-2 border-dashed border-slate-700 hover:border-cyan-500 rounded-xl p-8 text-center bg-slate-950/40 transition cursor-pointer"
          >
            <input
              type="file"
              accept=".csv"
              id="csvInput"
              className="hidden"
              onChange={(e) => e.target.files?.[0] && manejarArchivoSeleccionado(e.target.files[0])}
            />
            <label htmlFor="csvInput" className="cursor-pointer block">
              <Upload className="w-10 h-10 text-cyan-400 mx-auto mb-2 opacity-80" />
              <p className="text-sm font-semibold text-white">
                Arrastra tu archivo CSV aquí o haz clic para examinar
              </p>
              <p className="text-xs text-slate-400 mt-1">
                Formato esperado con cabeceras: ejercicio_comercial, mercado, instrumento, secuencia_evento, fecha_pago, factor_08...
              </p>
            </label>
          </div>

          {procesando && (
            <div className="text-center py-4">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-cyan-500"></div>
              <p className="text-xs text-slate-400 mt-2">Analizando y validando lote CSV...</p>
            </div>
          )}

          {/* Resumen de Benchmark y Validación */}
          {resumen && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="bg-slate-950 p-3 rounded-lg border border-slate-800">
                  <span className="text-[10px] text-slate-400 uppercase">Total Filas</span>
                  <div className="text-base font-bold text-white font-mono">{resumen.totalFilas}</div>
                </div>
                <div className="bg-slate-950 p-3 rounded-lg border border-emerald-900/60">
                  <span className="text-[10px] text-emerald-400 uppercase">Filas Válidas</span>
                  <div className="text-base font-bold text-emerald-400 font-mono">{resumen.filasValidas}</div>
                </div>
                <div className="bg-slate-950 p-3 rounded-lg border border-rose-900/60">
                  <span className="text-[10px] text-rose-400 uppercase">Filas Inválidas</span>
                  <div className="text-base font-bold text-rose-400 font-mono">{resumen.filasInvalidas}</div>
                </div>
                <div className="bg-slate-950 p-3 rounded-lg border border-cyan-900/60 flex flex-col justify-between">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-cyan-400 uppercase">Rendimiento</span>
                    <Clock className="w-3 h-3 text-cyan-400" />
                  </div>
                  <div className="text-sm font-bold text-white font-mono">
                    {resumen.tiempoProcesamientoMs} ms
                  </div>
                </div>
              </div>

              {/* Reporte de Errores si los hay */}
              {resumen.errores.length > 0 && (
                <div className="bg-rose-950/40 border border-rose-800 rounded-lg p-3 max-h-36 overflow-y-auto">
                  <div className="text-xs font-bold text-rose-300 mb-1 flex items-center space-x-1">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    <span>Errores detectados ({resumen.errores.length})</span>
                  </div>
                  <ul className="text-[11px] text-rose-200 space-y-1 list-disc pl-4 font-mono">
                    {resumen.errores.map((err, i) => (
                      <li key={i}>
                        Fila {err.fila} [{err.columna}]: {err.motivo}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Resultado Final de Persistencia */}
              {resultadoFinal && (
                <div className="bg-emerald-950/50 border border-emerald-800 text-emerald-300 p-4 rounded-xl text-center space-y-1">
                  <CheckCircle2 className="w-6 h-6 text-emerald-400 mx-auto" />
                  <p className="text-xs font-bold">¡Carga Masiva Confirmada!</p>
                  <p className="text-[11px] text-emerald-200 font-mono">
                    Se persistieron exitosamente {resultadoFinal.exitosos} registros en el motor de base de datos.
                  </p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Pie con Acciones */}
        <div className="px-6 py-4 bg-slate-950/80 border-t border-slate-800 flex items-center justify-between">
          <button
            onClick={onCerrar}
            className="px-4 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800 rounded-lg transition"
          >
            Cerrar
          </button>

          {resumen && resumen.filasValidas > 0 && !resultadoFinal && (
            <button
              onClick={manejarCommit}
              disabled={guardando}
              className="px-5 py-2 rounded-lg text-xs font-bold bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500 text-white shadow-lg transition"
            >
              {guardando ? 'Persistiendo Lote...' : `Confirmar y Guardar (${datosValidados.length} registros)`}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
