import React, { useState, useMemo } from 'react'
import { Navbar } from '../components/Navbar'
import { FilterToolbar } from '../components/FilterToolbar'
import { TaxRatingTable } from '../components/TaxRatingTable'
import { FactorEditorModal } from '../components/FactorEditorModal'
import { CsvImportModal } from '../components/CsvImportModal'
import { AuditTrailModal } from '../components/AuditTrailModal'
import { useTaxRatings } from '../hooks/useTaxRatings'
import { useRealtimeSubscription } from '../hooks/useRealtimeSubscription'
import { useAuth } from '../hooks/useAuth'
import { CalificacionTributaria, FiltrosBusqueda } from '../types/taxRatings.types'
import { BarChart3, TrendingUp, CheckCircle, Database } from 'lucide-react'

export const RatingsDashboardPage: React.FC = () => {
  const { usuario } = useAuth()
  const {
    calificaciones,
    auditorias,
    guardarCalificacion,
    guardarLoteCSV,
    obtenerCalificacionesFiltradas,
    recargar,
  } = useTaxRatings()

  const { estaConectado, ultimoEvento } = useRealtimeSubscription(recargar)

  // Estado de filtros
  const [filtros, setFiltros] = useState<FiltrosBusqueda>({
    mercado: 'TODOS',
    ejercicioComercial: 2026,
    origen: 'TODOS',
    terminoBusqueda: '',
  })

  // Estado de Modales
  const [modalEditorAbierto, setModalEditorAbierto] = useState<boolean>(false)
  const [calificacionSeleccionada, setCalificacionSeleccionada] = useState<CalificacionTributaria | null>(null)
  const [modalCsvAbierto, setModalCsvAbierto] = useState<boolean>(false)
  const [modalAuditoriaAbierto, setModalAuditoriaAbierto] = useState<boolean>(false)

  // Calificaciones filtradas
  const filtradas = useMemo(() => {
    return obtenerCalificacionesFiltradas(filtros)
  }, [obtenerCalificacionesFiltradas, filtros])

  // Cálculo de la próxima secuencia automática basada en la anterior
  const proximaSecuenciaSugerida = useMemo(() => {
    if (!calificaciones || calificaciones.length === 0) return 10001
    const maxSec = Math.max(...calificaciones.map((c) => Number(c.secuencia_evento) || 10000))
    return Math.max(maxSec + 1, 10001)
  }, [calificaciones])

  // Estadísticas rápidas
  const estadisticas = useMemo(() => {
    const oficiales = filtradas.filter((c) => !c.es_local).length
    const locales = filtradas.filter((c) => c.es_local).length
    const cuadranSuma = filtradas.filter((c) => c.suma_factores_8_16 <= 1.00000000).length

    return { total: filtradas.length, oficiales, locales, cuadranSuma }
  }, [filtradas])

  const abrirEdicion = (item: CalificacionTributaria) => {
    setCalificacionSeleccionada(item)
    setModalEditorAbierto(true)
  }

  const abrirNuevo = () => {
    setCalificacionSeleccionada(null)
    setModalEditorAbierto(true)
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {/* Barra de Navegación Superior */}
      <Navbar
        estaConectadoRealtime={estaConectado}
        ultimoEventoRealtime={ultimoEvento}
        onAbrirAuditoria={() => setModalAuditoriaAbierto(true)}
        onAbrirCargaMasiva={() => setModalCsvAbierto(true)}
        onNuevaCalificacion={abrirNuevo}
      />

      {/* Contenedor Principal */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Banner de Contexto y Bienvenida */}
        <div className="bg-gradient-to-r from-slate-900 via-slate-900 to-cyan-950/40 border border-slate-800 rounded-2xl p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2">
              <span className="text-xs font-mono font-bold text-cyan-400 uppercase tracking-wider bg-cyan-950 border border-cyan-800 px-2 py-0.5 rounded">
                nuam Exchange Holding
              </span>
              <span className="text-xs text-slate-400">| Bolsa de Santiago • Lima • Colombia</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-white mt-1">
              Mantenedor de Calificaciones Tributarias (SII)
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 mt-1 max-w-2xl">
              Plataforma para determinar los 29 factores proporcionales (DJ 1948 / DJ 1949), con aislamiento privado por corredora y actualización en vivo.
            </p>
          </div>

          {/* Tarjeta de Usuario Activo */}
          <div className="bg-slate-950/90 border border-slate-800 rounded-xl p-3 shrink-0 text-right">
            <div className="text-[11px] text-slate-400">Sesión Autenticada</div>
            <div className="text-xs font-bold text-white">{usuario?.nombre}</div>
            <div className="text-[10px] text-slate-400 font-mono">{usuario?.email}</div>
            <div className="text-[10px] text-cyan-400 font-mono mt-0.5">
              {usuario?.corredor ? usuario.corredor.nombre_corredor : 'Bolsa nuam Central'} ({usuario?.rol})
            </div>
          </div>
        </div>

        {/* Tarjetas de Métricas Rápidas */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl flex items-center justify-between">
            <div>
              <div className="text-xs text-slate-400">Total Eventos</div>
              <div className="text-xl font-bold text-white font-mono mt-0.5">{estadisticas.total}</div>
            </div>
            <Database className="w-7 h-7 text-cyan-400 opacity-60" />
          </div>

          <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl flex items-center justify-between">
            <div>
              <div className="text-xs text-blue-400">Oficiales nuam</div>
              <div className="text-xl font-bold text-blue-400 font-mono mt-0.5">{estadisticas.oficiales}</div>
            </div>
            <TrendingUp className="w-7 h-7 text-blue-400 opacity-60" />
          </div>

          <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl flex items-center justify-between">
            <div>
              <div className="text-xs text-amber-400">Ajustes Locales</div>
              <div className="text-xl font-bold text-amber-400 font-mono mt-0.5">{estadisticas.locales}</div>
            </div>
            <BarChart3 className="w-7 h-7 text-amber-400 opacity-60" />
          </div>

          <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl flex items-center justify-between">
            <div>
              <div className="text-xs text-emerald-400">Cuadre SII (≤ 1.0)</div>
              <div className="text-xl font-bold text-emerald-400 font-mono mt-0.5">{estadisticas.cuadranSuma}</div>
            </div>
            <CheckCircle className="w-7 h-7 text-emerald-400 opacity-60" />
          </div>
        </div>

        {/* Barra de Filtros y Búsqueda */}
        <FilterToolbar
          filtros={filtros}
          onCambiarFiltro={(nuevos) => setFiltros((prev) => ({ ...prev, ...nuevos }))}
          totalResultados={filtradas.length}
        />

        {/* Grilla Principal de Factores */}
        <TaxRatingTable
          calificaciones={filtradas}
          onEditarCalificacion={abrirEdicion}
        />
      </main>

      {/* Modales */}
      {modalEditorAbierto && (
        <FactorEditorModal
          calificacionParaEditar={calificacionSeleccionada}
          siguienteSecuencia={proximaSecuenciaSugerida}
          onCerrar={() => setModalEditorAbierto(false)}
          onGuardar={guardarCalificacion}
        />
      )}

      {modalCsvAbierto && (
        <CsvImportModal
          onCerrar={() => setModalCsvAbierto(false)}
          onConfirmarCarga={guardarLoteCSV}
        />
      )}

      {modalAuditoriaAbierto && (
        <AuditTrailModal
          auditorias={auditorias}
          onCerrar={() => setModalAuditoriaAbierto(false)}
        />
      )}

      {/* Pie de Página Institucional */}
      <footer className="border-t border-slate-800/80 bg-slate-950 py-4 text-center text-xs text-slate-500 font-mono">
        Proyecto Integrado (TIHI43) — INACAP Sede Santiago Sur • Docente: Helton Smith Bustos Sáez • Matías Córdova Garrido
      </footer>
    </div>
  )
}
