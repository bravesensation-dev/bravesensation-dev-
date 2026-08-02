import React, { useState } from 'react';
import { Matriz, Borrego } from '../types';
import { Search, Tag, AlertTriangle, PlusCircle, ShieldAlert, Calendar, QrCode, Clock, Heart, Stethoscope, FileText, Check } from 'lucide-react';
import { checkEweMortalityWarning } from '../utils/eweHealth';
import { calculateGestation } from '../utils/gestation';
import { CLINICAL_PRESETS } from './AnimalIDCardModal';
import { playSuccessBeep } from '../utils/audioFeedback';
import { addToOfflineQueue } from '../utils/offlineQueue';

interface EwesListProps {
  ewes: Matriz[];
  lambs: Borrego[];
  onAddEwe: (tagNumber: string, breed?: string, matingDate?: string, batch?: string) => void;
  onUpdateEweMatingDate: (eweId: string, matingDate: string) => void;
  onUpdateEweNotes?: (eweId: string, notes: string) => void;
  onUpdateEweBatch?: (eweId: string, newBatch: string) => void;
  onMarkEweDead: (ewe: Matriz, reason: string) => void;
  onOpenBirthModalForEwe: (tagNumber: string) => void;
  onOpenIDCard: (ewe: Matriz) => void;
  outdoorMode?: boolean;
}

export const EwesList: React.FC<EwesListProps> = ({
  ewes,
  lambs,
  onAddEwe,
  onUpdateEweMatingDate,
  onUpdateEweNotes,
  onUpdateEweBatch,
  onMarkEweDead,
  onOpenBirthModalForEwe,
  onOpenIDCard,
  outdoorMode = false,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'todas' | 'ativas' | 'gestantes' | 'alertas' | 'mortas'>('todas');
  const [batchFilter, setBatchFilter] = useState<string>('todos');
  const [newTagInput, setNewTagInput] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [breedInput, setBreedInput] = useState('Merino Branco');
  const [matingDateInput, setMatingDateInput] = useState('');
  const [batchInput, setBatchInput] = useState('Lote Pasto da Chaminé');
  const [selectedEweForDeath, setSelectedEweForDeath] = useState<Matriz | null>(null);
  const [deathReasonInput, setDeathReasonInput] = useState('');

  // State for setting/editing mating date for an ewe
  const [editingMatingEwe, setEditingMatingEwe] = useState<Matriz | null>(null);
  const [editMatingDateVal, setEditMatingDateVal] = useState('');
  const [activeNoteToast, setActiveNoteToast] = useState<{ eweTag: string; note: string } | null>(null);

  const handleQuickAddNote = (ewe: Matriz, presetLabel: string) => {
    if (!onUpdateEweNotes) return;
    const nowStr = new Date().toLocaleDateString('pt-PT');
    const noteEntry = `[${nowStr}] ${presetLabel}`;
    const newNotes = ewe.notes ? `${ewe.notes} | ${noteEntry}` : noteEntry;

    onUpdateEweNotes(ewe.id, newNotes);
    addToOfflineQueue('NOTA_CLINICA', `Registo Clínico Rápido: ${presetLabel}`, ewe.tagNumber, { eweId: ewe.id, noteEntry });
    playSuccessBeep();

    setActiveNoteToast({ eweTag: ewe.tagNumber, note: presetLabel });
    setTimeout(() => setActiveNoteToast(null), 2500);
  };

  // Calculate counts
  const ewesWithWarning = ewes.map(ewe => ({
    ewe,
    warning: checkEweMortalityWarning(ewe.tagNumber, lambs)
  }));

  const warningsCount = ewesWithWarning.filter(item => item.warning.hasWarning).length;
  const activeCount = ewes.filter(e => e.status === 'Ativa').length;
  const gestatingCount = ewes.filter(e => e.status === 'Ativa' && !!e.matingDate).length;
  const deadCount = ewes.filter(e => e.status === 'Morta').length;

  const filteredEwes = ewes.filter((e) => {
    const query = search.trim().toLowerCase();
    const matchesTag = e.tagNumber.toLowerCase().includes(query);
    const matchesBreed = (e.breed || '').toLowerCase().includes(query);
    const matchesDate = (e.createdAt || '').toLowerCase().includes(query) || 
                        (e.deathDate || '').toLowerCase().includes(query) ||
                        (e.matingDate || '').toLowerCase().includes(query);

    // Check if any associated lamb matches birth date or tag number
    const eweLambs = lambs.filter(l => l.biologicalMotherTag === e.tagNumber || l.adoptiveMotherTag === e.tagNumber);
    const matchesLambSearch = eweLambs.some(l => {
      const bDate = l.birthDate || '';
      const formattedDate = bDate ? bDate.split('-').reverse().join('/') : '';
      return (
        bDate.toLowerCase().includes(query) ||
        formattedDate.toLowerCase().includes(query) ||
        (l.tagNumber || '').toLowerCase().includes(query) ||
        l.code.toLowerCase().includes(query)
      );
    });

    const matchesSearch = matchesTag || matchesBreed || matchesDate || matchesLambSearch;

    if (!matchesSearch) return false;

    if (batchFilter !== 'todos') {
      if (batchFilter === 'sem_lote' && e.batch) return false;
      if (batchFilter !== 'sem_lote' && e.batch !== batchFilter) return false;
    }

    const warningInfo = checkEweMortalityWarning(e.tagNumber, lambs);

    if (statusFilter === 'ativas') return e.status === 'Ativa';
    if (statusFilter === 'gestantes') return e.status === 'Ativa' && !!e.matingDate;
    if (statusFilter === 'mortas') return e.status === 'Morta';
    if (statusFilter === 'alertas') return warningInfo.hasWarning;

    return true;
  });

  const handleCreateEwe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTagInput.trim()) return;
    onAddEwe(newTagInput.trim().toUpperCase(), breedInput, matingDateInput || undefined, batchInput || undefined);
    setNewTagInput('');
    setMatingDateInput('');
    setShowAddForm(false);
  };

  const handleConfirmDeath = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEweForDeath) return;
    onMarkEweDead(selectedEweForDeath, deathReasonInput || 'Morte em campo');
    setSelectedEweForDeath(null);
    setDeathReasonInput('');
  };

  const handleSaveMatingDate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMatingEwe) return;
    onUpdateEweMatingDate(editingMatingEwe.id, editMatingDateVal);
    setEditingMatingEwe(null);
    setEditMatingDateVal('');
  };

  return (
    <div className="space-y-4">
      
      {/* Toast notification for 1-click clinical note */}
      {activeNoteToast && (
        <div className="fixed top-20 right-6 z-50 p-3 bg-emerald-900 text-white border border-emerald-700 rounded-xl shadow-xl text-xs font-bold flex items-center gap-2 animate-bounce">
          <Check className="w-4 h-4 text-emerald-400" />
          <span>Matriz {activeNoteToast.eweTag}: Nota "{activeNoteToast.note}" gravada com sucesso!</span>
        </div>
      )}

      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
        <div>
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <span>🏷️ Gestão de Matrizes (Ovelhas Mães)</span>
            <span className="text-xs bg-emerald-100 text-emerald-800 px-2.5 py-0.5 rounded-full font-mono font-bold">
              {ewes.length} Matrizes Registadas
            </span>
          </h2>
          <p className="text-xs text-slate-500">
            Registo de ovelhas matrizes no rebanho, controlo de cobrição/gestação e cartões de identificação QR
          </p>
        </div>

        <button
          onClick={() => setShowAddForm(!showAddForm)}
          id="btn-add-ewe-toggle"
          className="px-4 py-2.5 bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold rounded-xl text-xs shadow-sm flex items-center gap-2 active:scale-95 transition-all self-start md:self-auto"
        >
          <PlusCircle className="w-4 h-4 text-slate-900" />
          <span>Registar Nova Ovelha</span>
        </button>
      </div>

      {/* Add New Ewe Form */}
      {showAddForm && (
        <form onSubmit={handleCreateEwe} className="p-4 bg-amber-50 border border-amber-200 rounded-xl space-y-3 shadow-sm">
          <h3 className="text-xs font-bold text-amber-900 uppercase tracking-wider flex items-center gap-1.5">
            <Tag className="w-4 h-4" /> Adicionar Ovelha Matriz ao Rebanho
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="text-[11px] font-bold text-slate-700 uppercase block mb-1">
                Brinco da Ovelha *
              </label>
              <input
                type="text"
                value={newTagInput}
                onChange={(e) => setNewTagInput(e.target.value.toUpperCase())}
                placeholder="Ex: PT 04120"
                className="w-full px-3 py-2 bg-white border border-amber-300 rounded-lg text-amber-900 font-mono font-bold text-sm uppercase focus:outline-none focus:ring-2 focus:ring-amber-400"
                required
              />
            </div>

            <div>
              <label className="text-[11px] font-bold text-slate-700 uppercase block mb-1">
                Raça
              </label>
              <select
                value={breedInput}
                onChange={(e) => setBreedInput(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-slate-900 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="Merino Branco">Merino Branco</option>
                <option value="Merino Preto">Merino Preto</option>
                <option value="Campaniça">Campaniça</option>
                <option value="Saloia">Saloia</option>
                <option value="Cruzada / Outra">Cruzada / Outra</option>
              </select>
            </div>

            <div>
              <label className="text-[11px] font-bold text-slate-700 uppercase block mb-1 flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-amber-700" />
                <span>Data de Cobrição (Opcional)</span>
              </label>
              <input
                type="date"
                value={matingDateInput}
                onChange={(e) => setMatingDateInput(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-slate-900 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-amber-400"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="px-3 py-1.5 text-xs text-slate-500 font-bold hover:text-slate-700"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-emerald-700 hover:bg-emerald-600 text-white font-bold text-xs rounded-lg shadow-sm"
            >
              Guardar Matriz
            </button>
          </div>
        </form>
      )}

      {/* Search & Filter Bar */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="🔍 Pesquisar por brinco da matriz ou data de nascimento (ex: PT 04111 ou 2026-07-31)..."
            className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-slate-900 text-xs font-mono focus:outline-none focus:border-emerald-500 shadow-sm"
          />
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 text-xs font-bold">
          <button
            onClick={() => setStatusFilter('todas')}
            className={`px-3 py-1.5 rounded-lg border transition-all whitespace-nowrap ${
              statusFilter === 'todas'
                ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            }`}
          >
            Todas ({ewes.length})
          </button>

          <button
            onClick={() => setStatusFilter('ativas')}
            className={`px-3 py-1.5 rounded-lg border transition-all whitespace-nowrap ${
              statusFilter === 'ativas'
                ? 'bg-emerald-700 text-white border-emerald-800 shadow-sm'
                : 'bg-white text-emerald-800 border-emerald-200 hover:bg-emerald-50'
            }`}
          >
            Ativas ({activeCount})
          </button>

          <button
            onClick={() => setStatusFilter('gestantes')}
            className={`px-3 py-1.5 rounded-lg border transition-all whitespace-nowrap flex items-center gap-1 ${
              statusFilter === 'gestantes'
                ? 'bg-amber-500 text-slate-950 border-amber-600 shadow-sm font-black'
                : 'bg-amber-50 text-amber-900 border-amber-200 hover:bg-amber-100'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>Gestantes ({gestatingCount})</span>
          </button>

          <button
            onClick={() => setStatusFilter('alertas')}
            id="btn-filter-mortality-warnings"
            className={`px-3 py-1.5 rounded-lg border transition-all whitespace-nowrap flex items-center gap-1.5 ${
              statusFilter === 'alertas'
                ? 'bg-rose-700 text-white border-rose-800 shadow-sm ring-2 ring-rose-300'
                : 'bg-rose-50 text-rose-800 border-rose-200 hover:bg-rose-100'
            }`}
          >
            <ShieldAlert className="w-3.5 h-3.5 text-rose-600" />
            <span>⚠️ Alta Mortalidade ({warningsCount})</span>
          </button>

          <button
            onClick={() => setStatusFilter('mortas')}
            className={`px-3 py-1.5 rounded-lg border transition-all whitespace-nowrap ${
              statusFilter === 'mortas'
                ? 'bg-slate-700 text-white border-slate-800 shadow-sm'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            }`}
          >
            Mortas ({deadCount})
          </button>
        </div>
      </div>

      {/* Ewes List Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredEwes.length === 0 ? (
          <div className="col-span-full p-8 bg-white rounded-xl border border-slate-200 text-center text-slate-500 text-xs font-medium">
            Nenhuma ovelha matriz encontrada para o filtro selecionado.
          </div>
        ) : (
          filteredEwes.map((ewe) => {
            const eweLambs = lambs.filter(
              (l) => l.biologicalMotherTag === ewe.tagNumber || l.adoptiveMotherTag === ewe.tagNumber
            );
            const liveLambsCount = eweLambs.filter((l) => l.status === 'Vivo').length;
            const mortalityWarning = checkEweMortalityWarning(ewe.tagNumber, lambs);
            const gestation = calculateGestation(ewe.matingDate);

            return (
              <div
                key={ewe.id}
                className={`p-4 rounded-xl border shadow-sm flex flex-col justify-between gap-3 transition-all ${
                  ewe.status === 'Morta'
                    ? 'border-rose-200 bg-rose-50/20'
                    : mortalityWarning.hasWarning
                    ? 'border-rose-300 bg-rose-50/10 shadow-rose-100 ring-1 ring-rose-200'
                    : 'bg-white border-slate-200 hover:border-slate-300'
                }`}
              >
                
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-lg font-bold font-mono text-slate-900 bg-slate-100 px-3 py-1 rounded-lg border border-slate-200">
                      {ewe.tagNumber}
                    </span>

                    <div className="flex items-center gap-1.5">
                      {mortalityWarning.hasWarning && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-rose-600 text-white animate-pulse flex items-center gap-1 shadow-sm">
                          <ShieldAlert className="w-3 h-3" />
                          ALERTA
                        </span>
                      )}

                      <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                        ewe.status === 'Ativa'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-rose-100 text-rose-700'
                      }`}>
                        {ewe.status === 'Ativa' ? '● ATIVA' : '† MORTA'}
                      </span>
                    </div>
                  </div>

                  {/* High Mortality Warning Banner */}
                  {mortalityWarning.hasWarning && (
                    <div className="mt-3 p-2.5 bg-rose-50 border border-rose-300 rounded-lg text-xs text-rose-900 space-y-1 shadow-sm">
                      <div className="font-bold text-rose-800 flex items-center gap-1.5 uppercase tracking-wide text-[11px]">
                        <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                        <span>Aviso: Elevada Mortalidade Infantil</span>
                      </div>
                      <p className="text-xs text-rose-800 font-medium leading-relaxed">
                        {mortalityWarning.reason}
                      </p>
                      <p className="text-[10px] text-rose-700 italic font-semibold pt-1 border-t border-rose-200/60">
                        💡 Ação Recomendada: Avaliação veterinária, rastreio de toxemia/hipotermia ou triagem para descarte.
                      </p>
                    </div>
                  )}

                  {/* Gestation Progress Bar if mating date is set */}
                  {ewe.status === 'Ativa' && (
                    <div className="mt-3 p-2.5 bg-amber-50/70 border border-amber-200/80 rounded-xl space-y-1.5 shadow-2xs">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-extrabold text-amber-950 flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-amber-700" />
                          <span>Data de Cobrição:</span>
                        </span>
                        
                        {ewe.matingDate ? (
                          <span className="font-mono font-bold text-amber-900">
                            {new Date(ewe.matingDate).toLocaleDateString('pt-PT')}
                          </span>
                        ) : (
                          <button
                            onClick={() => {
                              setEditingMatingEwe(ewe);
                              setEditMatingDateVal('');
                            }}
                            className="text-[10px] text-amber-800 underline font-bold hover:text-amber-950"
                          >
                            + Inserir Cobrição
                          </button>
                        )}
                      </div>

                      {gestation ? (
                        <div className="space-y-1 pt-0.5">
                          {/* Visual Progress Bar */}
                          <div className="flex justify-between items-center text-[10px] font-bold">
                            <span className="text-slate-600">Gestação: {gestation.elapsedDays}/150 dias</span>
                            <span className={`px-1.5 py-0.5 rounded border text-[9px] font-extrabold ${gestation.badgeColorClass}`}>
                              {gestation.progressPercent}%
                            </span>
                          </div>

                          <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
                            <div
                              className={`h-full ${gestation.barColorClass} transition-all duration-500`}
                              style={{ width: `${gestation.progressPercent}%` }}
                            />
                          </div>

                          <div className="flex items-center justify-between text-[10px] font-bold text-amber-950 pt-0.5">
                            <span>Parto Previsto: {gestation.expectedBirthFormatted}</span>
                            <button
                              onClick={() => {
                                setEditingMatingEwe(ewe);
                                setEditMatingDateVal(ewe.matingDate || '');
                              }}
                              className="text-slate-500 hover:text-slate-800 text-[9px] underline"
                            >
                              Editar
                            </button>
                          </div>
                        </div>
                      ) : null}
                    </div>
                  )}

                  <div className="mt-3 text-xs text-slate-700 space-y-1 font-medium">
                    <p className="flex justify-between">
                      <span className="text-slate-500">Raça:</span>
                      <span className="font-bold">{ewe.breed || 'Merino'}</span>
                    </p>
                    <p className="flex justify-between">
                      <span className="text-slate-500">Crias Registadas:</span>
                      <span className="font-mono font-bold text-slate-900">
                        {liveLambsCount} vivas / {eweLambs.filter(l => l.status === 'Morto').length} mortas ({eweLambs.length} total)
                      </span>
                    </p>
                  </div>

                  {/* List of associated lambs */}
                  {eweLambs.length > 0 && (
                    <div className="mt-3 pt-2 border-t border-slate-100">
                      <span className="text-[10px] text-slate-400 font-bold uppercase block mb-1">
                        Borregos Associados:
                      </span>
                      <div className="flex flex-wrap gap-1">
                        {eweLambs.map((l) => (
                          <span
                            key={l.id}
                            className={`text-[10px] font-mono px-2 py-0.5 rounded font-bold border ${
                              l.adoptiveMotherTag === ewe.tagNumber
                                ? 'bg-purple-100 text-purple-800 border-purple-200'
                                : l.status === 'Vivo'
                                ? 'bg-slate-100 text-slate-800 border-slate-200'
                                : 'bg-rose-100 text-rose-800 border-rose-200'
                            }`}
                          >
                            {l.code} {l.status === 'Morto' && '†'} {l.adoptiveMotherTag === ewe.tagNumber && '(Adotado)'}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Quick Clinical Presets toolbar */}
                  {ewe.status === 'Ativa' && onUpdateEweNotes && (
                    <div className="mt-3 p-2.5 bg-slate-50 border border-slate-200 rounded-xl space-y-1.5">
                      <div className="flex items-center justify-between text-[10px] font-extrabold uppercase text-slate-700">
                        <span className="flex items-center gap-1">
                          <Stethoscope className="w-3.5 h-3.5 text-amber-700" />
                          <span>Notas Clínicas Rápidas:</span>
                        </span>
                        <span className="text-slate-400 font-normal">1-Clique</span>
                      </div>

                      <div className="flex flex-wrap gap-1.5 pt-0.5">
                        {CLINICAL_PRESETS.map((preset) => (
                          <button
                            key={preset.label}
                            onClick={() => handleQuickAddNote(ewe, preset.label)}
                            id={`btn-preset-${preset.label.toLowerCase().replace(/[^a-z]/g, '')}-${ewe.id}`}
                            className={`px-2 py-1 rounded-lg border text-[10px] font-bold flex items-center gap-1 transition-all active:scale-95 shadow-2xs cursor-pointer ${preset.color}`}
                            title={`Registar ${preset.label} sem escrever`}
                          >
                            <span>{preset.icon}</span>
                            <span>{preset.label}</span>
                          </button>
                        ))}
                      </div>

                      {ewe.notes && (
                        <p className="text-[10px] text-slate-600 italic font-medium pt-1 border-t border-slate-200/60 flex items-center gap-1">
                          <FileText className="w-3 h-3 text-amber-600 shrink-0" />
                          <span className="line-clamp-2">{ewe.notes}</span>
                        </p>
                      )}
                    </div>
                  )}

                  {/* Death note if dead */}
                  {ewe.status === 'Morta' && (
                    <div className="mt-3 p-2 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-800">
                      <p className="font-bold">Morte Registada: {ewe.deathDate || 'Sim'}</p>
                      {ewe.deathReason && <p className="opacity-90">{ewe.deathReason}</p>}
                    </div>
                  )}
                </div>

                {/* Actions */}
                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                  <button
                    onClick={() => onOpenIDCard(ewe)}
                    id={`btn-id-card-ewe-${ewe.id}`}
                    className="py-1.5 px-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-lg flex items-center gap-1 active:scale-95 transition-all shadow-xs"
                    title="Ver Cartão de Identificação com Código QR"
                  >
                    <QrCode className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Cartão ID</span>
                  </button>

                  {ewe.status === 'Ativa' ? (
                    <div className="flex items-center gap-1.5 flex-1 justify-end">
                      <button
                        onClick={() => onOpenBirthModalForEwe(ewe.tagNumber)}
                        className="py-1.5 px-3 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-lg flex items-center gap-1 active:scale-95 transition-all shadow-sm"
                      >
                        <PlusCircle className="w-3.5 h-3.5" /> Registar Parto
                      </button>

                      <button
                        onClick={() => setSelectedEweForDeath(ewe)}
                        className="py-1.5 px-2.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold text-xs rounded-lg flex items-center gap-1 active:scale-95 transition-all"
                        title="Dar baixa"
                      >
                        <AlertTriangle className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <span className="text-xs text-rose-700 font-bold font-mono">
                      Inativa
                    </span>
                  )}
                </div>

              </div>
            );
          })
        )}
      </div>

      {/* Edit Mating Date Modal */}
      {editingMatingEwe && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-amber-300 rounded-xl max-w-md w-full p-5 space-y-4 shadow-xl">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Calendar className="w-4 h-4 text-amber-600" />
              <span>Inserir / Editar Data de Cobrição ({editingMatingEwe.tagNumber})</span>
            </h3>
            <p className="text-xs text-slate-600">
              A data de cobrição calcula automaticamente a estimativa do parto (150 dias de gestação) e a barra de progresso visual.
            </p>

            <form onSubmit={handleSaveMatingDate} className="space-y-3">
              <div>
                <label className="text-xs font-bold text-slate-700 uppercase block mb-1">
                  Data de Cobrição da Matriz
                </label>
                <input
                  type="date"
                  value={editMatingDateVal}
                  onChange={(e) => setEditMatingDateVal(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-slate-900 text-xs font-bold focus:outline-none focus:border-amber-500"
                  required
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingMatingEwe(null)}
                  className="px-3 py-2 text-slate-500 text-xs font-bold hover:text-slate-700"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-lg shadow-sm"
                >
                  Guardar Data de Cobrição
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Mark Ewe Dead Modal */}
      {selectedEweForDeath && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-rose-300 rounded-xl max-w-md w-full p-5 space-y-4 shadow-xl">
            <h3 className="text-lg font-bold text-rose-800 flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-rose-600" /> Dar Baixa à Mãe ({selectedEweForDeath.tagNumber})
            </h3>
            <p className="text-xs text-slate-600">
              Esta ação marca a ovelha como **Morta**. Caso existam borregos amamentados por esta mãe, será sugerido redirecioná-los para uma **Mãe Adotiva**.
            </p>

            <form onSubmit={handleConfirmDeath} className="space-y-3">
              <div>
                <label className="text-xs font-bold text-slate-700 uppercase block mb-1">
                  Causa / Motivo do Óbito
                </label>
                <input
                  type="text"
                  value={deathReasonInput}
                  onChange={(e) => setDeathReasonInput(e.target.value)}
                  placeholder="Ex: Toxemia de gravidez, complicação pós-parto..."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 text-xs focus:outline-none focus:border-rose-500"
                  required
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setSelectedEweForDeath(null)}
                  className="px-3 py-2 text-slate-500 text-xs font-bold hover:text-slate-700"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs rounded-lg shadow-sm"
                >
                  Confirmar Morte da Mãe
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};

