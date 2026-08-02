import React, { useState } from 'react';
import { Matriz, Borrego } from '../types';
import { calculateGestation } from '../utils/gestation';
import { Calendar, Clock, AlertTriangle, ShieldAlert, ArrowRight, Tag, PlusCircle, Check, Filter, Layers, ChevronRight, Stethoscope } from 'lucide-react';
import { playSuccessBeep } from '../utils/audioFeedback';
import { addToOfflineQueue } from '../utils/offlineQueue';

interface GestationCalendarViewProps {
  ewes: Matriz[];
  lambs: Borrego[];
  onOpenBirthModalForEwe: (eweTag: string) => void;
  onOpenIDCard: (ewe: Matriz) => void;
  onUpdateEweBatch: (eweId: string, newBatch: string) => void;
  outdoorMode?: boolean;
}

export const GestationCalendarView: React.FC<GestationCalendarViewProps> = ({
  ewes,
  lambs,
  onOpenBirthModalForEwe,
  onOpenIDCard,
  onUpdateEweBatch,
  outdoorMode = false,
}) => {
  const [selectedMonthFilter, setSelectedMonthFilter] = useState<string>('Todos');
  const [selectedUrgencyFilter, setSelectedUrgencyFilter] = useState<'Todos' | 'Imminente' | 'Proximo15'>('Todos');
  const [selectedBatchFilter, setSelectedBatchFilter] = useState<string>('Todos');
  const [toastNotice, setToastNotice] = useState<string | null>(null);

  // Active ewes with mating date
  const gestatingEwes = ewes.filter(e => e.status === 'Ativa' && !!e.matingDate);

  // Map each ewe to gestation data + expected month key (e.g. "2026-08" -> "Agosto 2026")
  const ewesWithGestation = gestatingEwes.map(ewe => {
    const gestInfo = calculateGestation(ewe.matingDate);
    if (!gestInfo) return null;

    const matingDateObj = new Date(ewe.matingDate!);
    const expectedDateObj = new Date(matingDateObj);
    expectedDateObj.setDate(expectedDateObj.getDate() + 150);

    const yearMonthKey = `${expectedDateObj.getFullYear()}-${(expectedDateObj.getMonth() + 1).toString().padStart(2, '0')}`;
    const monthLabelFormatted = expectedDateObj.toLocaleDateString('pt-PT', { month: 'long', year: 'numeric' });
    const capitalizedMonthLabel = monthLabelFormatted.charAt(0).toUpperCase() + monthLabelFormatted.slice(1);

    return {
      ewe,
      gestInfo,
      expectedDateObj,
      yearMonthKey,
      monthLabel: capitalizedMonthLabel,
    };
  }).filter((item): item is NonNullable<typeof item> => item !== null);

  // Sort by expected birth date ascending (soonest first)
  ewesWithGestation.sort((a, b) => a.expectedDateObj.getTime() - b.expectedDateObj.getTime());

  // Extract unique available months
  const availableMonths = Array.from(
    new Set(ewesWithGestation.map(item => item.monthLabel))
  );

  // Extract available batches
  const availableBatches = Array.from(
    new Set(ewes.map(e => e.batch).filter((b): b is string => !!b && b.trim().length > 0))
  );

  // Metrics
  const totalGestatingCount = ewesWithGestation.length;
  const imminentCount = ewesWithGestation.filter(item => item.gestInfo.remainingDays <= 14).length;
  const urgentCount = ewesWithGestation.filter(item => item.gestInfo.remainingDays <= 30).length;

  // Filtered ewes list
  const filteredItems = ewesWithGestation.filter(item => {
    if (selectedMonthFilter !== 'Todos' && item.monthLabel !== selectedMonthFilter) {
      return false;
    }
    if (selectedBatchFilter !== 'Todos' && item.ewe.batch !== selectedBatchFilter) {
      return false;
    }
    if (selectedUrgencyFilter === 'Imminente' && item.gestInfo.remainingDays > 7) {
      return false;
    }
    if (selectedUrgencyFilter === 'Proximo15' && item.gestInfo.remainingDays > 15) {
      return false;
    }
    return true;
  });

  // Group filtered items by Month
  const groupedByMonth: { [monthLabel: string]: typeof ewesWithGestation } = {};
  filteredItems.forEach(item => {
    if (!groupedByMonth[item.monthLabel]) {
      groupedByMonth[item.monthLabel] = [];
    }
    groupedByMonth[item.monthLabel].push(item);
  });

  const handleMoveToMaternity = (ewe: Matriz) => {
    const maternityBatch = 'Lote Maternidade Sul';
    onUpdateEweBatch(ewe.id, maternityBatch);
    addToOfflineQueue('MOVER_MATERNIDADE', `Matriz ${ewe.tagNumber} isolada para Maternidade`, ewe.tagNumber, { eweId: ewe.id, batch: maternityBatch });
    playSuccessBeep();

    setToastNotice(`Matriz ${ewe.tagNumber} isolada com sucesso para o "${maternityBatch}"!`);
    setTimeout(() => setToastNotice(null), 3000);
  };

  return (
    <div className="space-y-6">

      {/* Toast Notification */}
      {toastNotice && (
        <div className="fixed top-20 right-6 z-50 p-3 bg-emerald-900 text-white border border-emerald-700 rounded-xl shadow-2xl text-xs font-bold flex items-center gap-2 animate-bounce">
          <Check className="w-4 h-4 text-emerald-400" />
          <span>{toastNotice}</span>
        </div>
      )}

      {/* Header Banner */}
      <div className={`p-5 rounded-2xl border ${outdoorMode ? 'bg-amber-950/90 text-yellow-200 border-yellow-500' : 'bg-gradient-to-r from-emerald-900 via-teal-900 to-indigo-950 text-white border-emerald-800'} shadow-md flex flex-col md:flex-row md:items-center justify-between gap-4`}>
        <div>
          <div className="flex items-center gap-2">
            <div className="p-2 bg-emerald-700/60 rounded-xl text-emerald-200">
              <Calendar className="w-6 h-6" />
            </div>
            <h2 className="text-xl font-black tracking-tight">
              Calendário de Previsão de Partos
            </h2>
          </div>
          <p className="text-xs text-emerald-100/80 mt-1 max-w-2xl font-medium">
            Acompanhe o cronograma de gestação (150 dias). Planeie antecipadamente a logística de isolamento das matrizes prestes a parir nas boxes da maternidade.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => setSelectedUrgencyFilter('Proximo15')}
            className={`px-3.5 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition-all cursor-pointer ${
              selectedUrgencyFilter === 'Proximo15'
                ? 'bg-amber-400 text-slate-950 ring-2 ring-amber-300'
                : 'bg-emerald-800 text-emerald-100 hover:bg-emerald-700'
            }`}
          >
            <Clock className="w-4 h-4 text-amber-900" />
            <span>Próximos 15 Dias ({imminentCount})</span>
          </button>
        </div>
      </div>

      {/* Overview Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="p-4 bg-white border border-slate-200 rounded-2xl shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-[10px] text-slate-500 uppercase font-bold tracking-wider">Matrizes Gestantes</p>
            <p className="text-2xl font-black text-slate-900 mt-0.5">{totalGestatingCount}</p>
            <p className="text-[10px] text-emerald-700 font-semibold mt-0.5">Cobrição Confirmada</p>
          </div>
          <div className="p-3 bg-emerald-50 rounded-2xl text-emerald-700">
            <Calendar className="w-6 h-6" />
          </div>
        </div>

        <div className="p-4 bg-amber-50/80 border border-amber-200 rounded-2xl shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-[10px] text-amber-900 uppercase font-bold tracking-wider">Maternidade (&lt; 14 Dias)</p>
            <p className="text-2xl font-black text-amber-950 mt-0.5">{imminentCount}</p>
            <p className="text-[10px] text-amber-800 font-bold mt-0.5 animate-pulse">Isolamento Urgente</p>
          </div>
          <div className="p-3 bg-amber-200/60 rounded-2xl text-amber-900">
            <AlertTriangle className="w-6 h-6 text-amber-800" />
          </div>
        </div>

        <div className="p-4 bg-blue-50/80 border border-blue-200 rounded-2xl shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-[10px] text-blue-900 uppercase font-bold tracking-wider">Partos no Próximo Mês</p>
            <p className="text-2xl font-black text-blue-950 mt-0.5">{urgentCount}</p>
            <p className="text-[10px] text-blue-800 font-semibold mt-0.5">Planeamento de Ração</p>
          </div>
          <div className="p-3 bg-blue-100 rounded-2xl text-blue-800">
            <Clock className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Filter Controls Bar */}
      <div className="p-4 bg-white border border-slate-200 rounded-2xl shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5 font-bold text-slate-700">
            <Filter className="w-4 h-4 text-emerald-700" />
            <span>Filtrar por Mês:</span>
          </div>

          <div className="flex flex-wrap gap-1">
            <button
              onClick={() => setSelectedMonthFilter('Todos')}
              className={`px-3 py-1.5 rounded-xl font-bold transition-all cursor-pointer ${
                selectedMonthFilter === 'Todos'
                  ? 'bg-emerald-900 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              Todos os Meses
            </button>
            {availableMonths.map((m) => (
              <button
                key={m}
                onClick={() => setSelectedMonthFilter(m)}
                className={`px-3 py-1.5 rounded-xl font-bold transition-all cursor-pointer ${
                  selectedMonthFilter === m
                    ? 'bg-emerald-900 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        </div>

        {/* Filter by Batch */}
        <div className="flex items-center gap-2">
          <span className="font-bold text-slate-600">Lote:</span>
          <select
            value={selectedBatchFilter}
            onChange={(e) => setSelectedBatchFilter(e.target.value)}
            className="px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-xl font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer"
          >
            <option value="Todos">Todos os Lotes</option>
            {availableBatches.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Timeline Groups by Month */}
      {Object.keys(groupedByMonth).length === 0 ? (
        <div className="p-12 text-center bg-white border border-slate-200 rounded-2xl shadow-2xs space-y-2">
          <Calendar className="w-8 h-8 text-slate-400 mx-auto" />
          <p className="text-sm font-bold text-slate-800">Nenhum parto previsto encontrado com os filtros selecionados.</p>
          <p className="text-xs text-slate-500">Altere o filtro de mês ou certifique-se de introduzir a Data de Cobrição nas fichas das ovelhas.</p>
        </div>
      ) : (
        <div className="space-y-6">
          {Object.entries(groupedByMonth).map(([monthLabel, items]) => (
            <div key={monthLabel} className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
              
              {/* Month Group Header */}
              <div className="p-4 bg-slate-900 text-white flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-amber-400" />
                  <h3 className="text-sm font-black uppercase tracking-wider">{monthLabel}</h3>
                </div>
                <span className="px-3 py-1 bg-emerald-800 text-emerald-100 text-xs font-black rounded-full">
                  {items.length} Partos Previstos
                </span>
              </div>

              {/* Ewes Gestation Cards Grid */}
              <div className="p-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {items.map(({ ewe, gestInfo }) => {
                  const isImminent = gestInfo.remainingDays <= 14;

                  return (
                    <div
                      key={ewe.id}
                      className={`p-4 rounded-2xl border transition-all space-y-3 ${
                        isImminent
                          ? 'bg-amber-50/90 border-amber-300 shadow-md ring-1 ring-amber-400/80'
                          : 'bg-slate-50/70 hover:bg-white border-slate-200 shadow-2xs'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <button
                            onClick={() => onOpenIDCard(ewe)}
                            className="text-base font-black text-slate-900 hover:text-emerald-700 underline underline-offset-2 cursor-pointer flex items-center gap-1"
                          >
                            <span>{ewe.tagNumber}</span>
                          </button>
                          <p className="text-[10px] text-slate-500 font-bold uppercase">{ewe.breed || 'Merino Branco'}</p>
                        </div>

                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-black border ${gestInfo.badgeColorClass}`}>
                          {gestInfo.statusText}
                        </span>
                      </div>

                      {/* Progress bar */}
                      <div>
                        <div className="flex justify-between text-[10px] font-extrabold text-slate-600 mb-1">
                          <span>Gestação ({gestInfo.progressPercent}%)</span>
                          <span>{gestInfo.elapsedDays} / 150 dias</span>
                        </div>
                        <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                          <div
                            className={`h-full transition-all ${gestInfo.barColorClass}`}
                            style={{ width: `${gestInfo.progressPercent}%` }}
                          />
                        </div>
                      </div>

                      {/* Gestation detail breakdown */}
                      <div className="p-2.5 bg-white border border-slate-200/80 rounded-xl text-xs space-y-1">
                        <div className="flex justify-between text-slate-600 font-medium">
                          <span>Data da Cobrição:</span>
                          <strong className="text-slate-900">{gestInfo.matingDateFormatted}</strong>
                        </div>
                        <div className="flex justify-between text-slate-800 font-bold border-t border-slate-100 pt-1">
                          <span>Previsão de Parto:</span>
                          <strong className="text-emerald-800">{gestInfo.expectedBirthFormatted}</strong>
                        </div>
                        {ewe.batch && (
                          <div className="flex justify-between text-slate-600 text-[10px] pt-1 border-t border-slate-100">
                            <span>Lote de Origem:</span>
                            <span className="font-bold text-teal-800">{ewe.batch}</span>
                          </div>
                        )}
                      </div>

                      {/* Quick Action Buttons */}
                      <div className="flex gap-2 pt-1">
                        {ewe.batch !== 'Lote Maternidade Sul' && (
                          <button
                            onClick={() => handleMoveToMaternity(ewe)}
                            id={`btn-isolate-maternity-${ewe.id}`}
                            title="Isolar para Lote Maternidade Sul"
                            className="flex-1 py-1.5 px-2 bg-amber-200 hover:bg-amber-300 text-amber-950 font-bold rounded-xl text-[10px] flex items-center justify-center gap-1 shadow-2xs transition-all active:scale-95 cursor-pointer"
                          >
                            <ArrowRight className="w-3 h-3 text-amber-900" />
                            <span>Maternidade</span>
                          </button>
                        )}

                        <button
                          onClick={() => onOpenBirthModalForEwe(ewe.tagNumber)}
                          id={`btn-direct-birth-${ewe.id}`}
                          className="flex-1 py-1.5 px-2 bg-emerald-700 hover:bg-emerald-600 text-white font-extrabold rounded-xl text-[10px] flex items-center justify-center gap-1 shadow-2xs transition-all active:scale-95 cursor-pointer"
                        >
                          <PlusCircle className="w-3 h-3" />
                          <span>Registar Parto</span>
                        </button>
                      </div>

                    </div>
                  );
                })}
              </div>

            </div>
          ))}
        </div>
      )}

    </div>
  );
};
