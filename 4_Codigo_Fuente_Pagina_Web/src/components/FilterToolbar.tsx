import React from 'react'
import { FiltrosBusqueda, MercadoType, OrigenFiltroType } from '../types/taxRatings.types'
import { Search, Filter, Layers, Calendar } from 'lucide-react'

interface FilterToolbarProps {
  filtros: FiltrosBusqueda
  onCambiarFiltro: (nuevosFiltros: Partial<FiltrosBusqueda>) => void
  totalResultados: number
}

export const FilterToolbar: React.FC<FilterToolbarProps> = ({
  filtros,
  onCambiarFiltro,
  totalResultados,
}) => {
  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 shadow-sm mb-6 space-y-4">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        {/* Barra de búsqueda por Instrumento o Razón Social */}
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={filtros.terminoBusqueda}
            onChange={(e) => onCambiarFiltro({ terminoBusqueda: e.target.value })}
            placeholder="Buscar por código bursátil (ej. LTM, CHILE, SQM) o N° de evento..."
            className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-9 pr-4 py-2 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-500 transition"
          />
        </div>

        {/* Filtros Dropdown */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Mercado */}
          <div className="flex items-center space-x-2 bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5">
            <Layers className="w-4 h-4 text-slate-400" />
            <select
              value={filtros.mercado}
              onChange={(e) => onCambiarFiltro({ mercado: e.target.value as MercadoType | 'TODOS' })}
              className="bg-transparent text-xs text-slate-200 focus:outline-none cursor-pointer"
            >
              <option value="TODOS" className="bg-slate-900">Todos los Mercados</option>
              <option value="ACCIONES" className="bg-slate-900">Acciones</option>
              <option value="CFI" className="bg-slate-900">Cuotas Fondos Inversión (CFI)</option>
              <option value="FM" className="bg-slate-900">Fondos Mutuos (FM)</option>
            </select>
          </div>

          {/* Ejercicio Comercial */}
          <div className="flex items-center space-x-2 bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5">
            <Calendar className="w-4 h-4 text-slate-400" />
            <select
              value={filtros.ejercicioComercial}
              onChange={(e) => onCambiarFiltro({ ejercicioComercial: e.target.value === 'TODOS' ? 'TODOS' : Number(e.target.value) })}
              className="bg-transparent text-xs text-slate-200 focus:outline-none cursor-pointer"
            >
              <option value="TODOS" className="bg-slate-900">Todos los Periodos</option>
              <option value="2026" className="bg-slate-900">Año Comercial 2026</option>
              <option value="2025" className="bg-slate-900">Año Comercial 2025</option>
            </select>
          </div>

          {/* Origen (Oficial nuam vs Local Corredor) */}
          <div className="flex items-center space-x-2 bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5">
            <Filter className="w-4 h-4 text-slate-400" />
            <select
              value={filtros.origen}
              onChange={(e) => onCambiarFiltro({ origen: e.target.value as OrigenFiltroType })}
              className="bg-transparent text-xs text-slate-200 focus:outline-none cursor-pointer"
            >
              <option value="TODOS" className="bg-slate-900">Origen: Todos</option>
              <option value="OFICIAL" className="bg-slate-900">Solo Oficial nuam</option>
              <option value="LOCAL" className="bg-slate-900">Solo Ajustes Locales</option>
            </select>
          </div>

          <div className="text-xs text-slate-400 font-mono ml-auto">
            {totalResultados} {totalResultados === 1 ? 'registro' : 'registros'}
          </div>
        </div>
      </div>
    </div>
  )
}
