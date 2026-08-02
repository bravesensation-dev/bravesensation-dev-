import React, { useState } from 'react';
import { Matriz, Borrego } from '../types';
import { Layers, Plus, Tag, Heart, Users, ShieldAlert, Check, Search, ArrowRightLeft, FileSpreadsheet, FileText, Info, ChevronRight, Edit, Trash2, X, Download } from 'lucide-react';
import { calculateGestation } from '../utils/gestation';
import { playSuccessBeep } from '../utils/audioFeedback';
import { addToOfflineQueue } from '../utils/offlineQueue';
import { generateBirthReportExcel, generateBirthReportPDF } from '../utils/reportExport';
import { calculateSeasonStats } from '../utils/storage';

interface BatchesViewProps {
  ewes: Matriz[];
  lambs: Borrego[];
  onUpdateEweBatch: (eweId: string, newBatch: string) => void;
  onRenameBatch: (oldBatchName: string, newBatchName: string) => void;
  onDeleteBatch: (batchName: string) => void;
  onOpenIDCard: (ewe: Matriz) => void;
  outdoorMode?: boolean;
}

export const PRESET_BATCH_TYPES = [
  { name: 'Lote Pasto da Chaminé', type: 'Pastagem' },
  { name: 'Lote Pasto Norte', type: 'Pastagem' },
  { name: 'Lote Maternidade Sul', type: 'Maternidade' },
  { name: 'Lote Cobrição Primavera 2026', type: 'Cobrição' },
  { name: 'Lote Merino Principal', type: 'Raça' },
];

export const BatchesView: React.FC<BatchesViewProps> = ({
  ewes,
  lambs,
  onUpdateEweBatch,
  onRenameBatch,
  onDeleteBatch,
  onOpenIDCard,
  outdoorMode = false,
}) => {
  const [selectedBatch, setSelectedBatch] = useState<string>('Todos');
  const [searchEwe, setSearchEwe] = useState('');
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [newBatchName, setNewBatchName] = useState('');
  const [newBatchType, setNewBatchType] = useState('Pastagem');
  
  // Edit batch modal state
  const [editingBatchName, setEditingBatchName] = useState<string | null>(null);
  const [editBatchNameInput, setEditBatchNameInput] = useState('');
  const [editBatchTypeInput, setEditBatchTypeInput] = useState('Pastagem');

  // Delete batch modal state
  const [deletingBatchName, setDeletingBatchName] = useState<string | null>(null);

  const [toastNotice, setToastNotice] = useState<string | null>(null);

  // Extract all unique batch names from ewes + presets + custom
  const existingBatchesFromEwes = Array.from(
    new Set(ewes.map(e => e.batch).filter((b): b is string => !!b && b.trim().length > 0))
  );

  const [customBatches, setCustomBatches] = useState<string[]>([]);

  const allBatchNames = Array.from(
    new Set([...PRESET_BATCH_TYPES.map(p => p.name), ...existingBatchesFromEwes, ...customBatches])
  );

  // Calculate statistics per batch
  const getBatchStats = (batchName: string) => {
    const batchEwes = ewes.filter(e => e.batch === batchName);
    const activeEwes = batchEwes.filter(e => e.status === 'Ativa');
    const gestatingEwes = activeEwes.filter(e => !!e.matingDate);

    // Get biological mothers tags in this batch
    const batchEweTags = new Set(batchEwes.map(e => e.tagNumber));
    const batchLambs = lambs.filter(l => batchEweTags.has(l.biologicalMotherTag));

    const totalLambs = batchLambs.length;
    const liveLambs = batchLambs.filter(l => l.status === 'Vivo').length;
    const deadLambs = batchLambs.filter(l => l.status === 'Morto').length;
    const mortalityRate = totalLambs > 0 ? ((deadLambs / totalLambs) * 100).toFixed(1) : '0.0';

    // Unique births count
    const uniqueBirths = new Set(batchLambs.map(l => `${l.biologicalMotherTag}-${l.birthDate}`)).size;
    const prolificacy = uniqueBirths > 0 ? (totalLambs / uniqueBirths).toFixed(2) : '1.00';

    return {
      totalEwes: batchEwes.length,
      activeEwes: activeEwes.length,
      gestatingEwes: gestatingEwes.length,
      totalLambs,
      liveLambs,
      deadLambs,
      mortalityRate,
      prolificacy,
      uniqueBirths,
    };
  };

  const handleCreateBatch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBatchName.trim()) return;

    const formattedName = `${newBatchName.trim()} (${newBatchType})`;
    if (!allBatchNames.includes(formattedName)) {
      setCustomBatches(prev => [...prev, formattedName]);
      setSelectedBatch(formattedName);
    }
    setNewBatchName('');
    setIsCreateModalOpen(false);

    addToOfflineQueue('CRIAR_LOTE', `Novo Lote Criado: ${formattedName}`, 'GERAL', { name: formattedName, type: newBatchType });
    playSuccessBeep();

    setToastNotice(`Lote "${formattedName}" criado com sucesso!`);
    setTimeout(() => setToastNotice(null), 3000);
  };

  const handleOpenEditModal = (batchName: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingBatchName(batchName);

    // Extract type if present in parentheses e.g. "Lote X (Pastagem)"
    const match = batchName.match(/^(.*?)\s*\((.*?)\)$/);
    if (match) {
      setEditBatchNameInput(match[1]);
      setEditBatchTypeInput(match[2]);
    } else {
      setEditBatchNameInput(batchName);
      setEditBatchTypeInput('Pastagem');
    }
  };

  const handleSaveBatchEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBatchName || !editBatchNameInput.trim()) return;

    const newFormattedName = `${editBatchNameInput.trim()} (${editBatchTypeInput})`;
    
    // Call parent handler to rename across ewes
    onRenameBatch(editingBatchName, newFormattedName);

    // Update customBatches
    setCustomBatches(prev =>
      prev.map(b => (b === editingBatchName ? newFormattedName : b))
    );

    if (selectedBatch === editingBatchName) {
      setSelectedBatch(newFormattedName);
    }

    setEditingBatchName(null);
    setToastNotice(`Lote alterado para "${newFormattedName}" com sucesso!`);
    setTimeout(() => setToastNotice(null), 3000);
  };

  const handleConfirmDeleteBatch = () => {
    if (!deletingBatchName) return;

    onDeleteBatch(deletingBatchName);

    setCustomBatches(prev => prev.filter(b => b !== deletingBatchName));

    if (selectedBatch === deletingBatchName) {
      setSelectedBatch('Todos');
    }

    const deletedName = deletingBatchName;
    setDeletingBatchName(null);

    setToastNotice(`Lote "${deletedName}" eliminado. As ovelhas foram movidas para 'Sem Lote'.`);
    setTimeout(() => setToastNotice(null), 3500);
  };

  const handleAssignBatch = (eweId: string, eweTag: string, newBatchVal: string) => {
    onUpdateEweBatch(eweId, newBatchVal);
    addToOfflineQueue('MUDAR_LOTE', `Matriz ${eweTag} movida para ${newBatchVal || 'Sem Lote'}`, eweTag, { eweId, newBatchVal });
    playSuccessBeep();

    setToastNotice(`Matriz ${eweTag} associada ao lote "${newBatchVal || 'Sem Lote'}"`);
    setTimeout(() => setToastNotice(null), 2500);
  };

  const handleExportBatchesPDF = () => {
    const stats = calculateSeasonStats(lambs, ewes);
    generateBirthReportPDF(lambs, ewes, stats, '2026/2027');
    setToastNotice('Relatório PDF dos Lotes descarregado com sucesso!');
    setTimeout(() => setToastNotice(null), 3000);
  };

  const handleExportBatchesExcel = () => {
    const stats = calculateSeasonStats(lambs, ewes);
    generateBirthReportExcel(lambs, ewes, stats, '2026/2027');
    setToastNotice('Ficheiro Excel dos Lotes descarregado com sucesso!');
    setTimeout(() => setToastNotice(null), 3000);
  };

  // Filtered ewes display
  const displayedEwes = ewes.filter(e => {
    const matchesBatch =
      selectedBatch === 'Todos'
        ? true
        : selectedBatch === 'Sem Lote'
        ? !e.batch
        : e.batch === selectedBatch;

    const matchesSearch =
      e.tagNumber.toLowerCase().includes(searchEwe.toLowerCase()) ||
      (e.breed && e.breed.toLowerCase().includes(searchEwe.toLowerCase()));

    return matchesBatch && matchesSearch;
  });

  const unassignedCount = ewes.filter(e => !e.batch).length;

  return (
    <div className="space-y-6">
      
      {/* Toast Notice */}
      {toastNotice && (
        <div className="fixed top-20 right-6 z-50 p-3 bg-emerald-900 text-white border border-emerald-700 rounded-xl shadow-2xl text-xs font-bold flex items-center gap-2 animate-bounce">
          <Check className="w-4 h-4 text-emerald-400" />
          <span>{toastNotice}</span>
        </div>
      )}

      {/* Header Banner */}
      <div className={`p-5 rounded-2xl border ${outdoorMode ? 'bg-amber-950/90 text-yellow-200 border-yellow-500' : 'bg-gradient-to-r from-emerald-900 via-teal-900 to-slate-900 text-white border-emerald-800'} shadow-md flex flex-col md:flex-row md:items-center justify-between gap-4`}>
        <div>
          <div className="flex items-center gap-2">
            <div className="p-2 bg-emerald-700/60 rounded-xl text-emerald-200">
              <Layers className="w-6 h-6" />
            </div>
            <h2 className="text-xl font-black tracking-tight">
              Gestão de Lotes de Pastagem & Cobrição
            </h2>
          </div>
          <p className="text-xs text-emerald-100/80 mt-1 max-w-2xl font-medium">
            Agrupe as ovelhas por cerca de pasto, lote de cobrição ou maternidade. Edite, ajuste ou renomeie os lotes para alinhar com a rotação de cercas na Herdade da Chaminé.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            onClick={handleExportBatchesPDF}
            id="btn-export-pdf-batches"
            className="px-3.5 py-2.5 bg-rose-800 hover:bg-rose-700 text-white font-extrabold rounded-xl shadow-md transition-all active:scale-95 flex items-center justify-center gap-1.5 text-xs cursor-pointer"
          >
            <FileText className="w-4 h-4 text-rose-200" />
            <span>Exportar PDF (.PDF)</span>
          </button>

          <button
            onClick={handleExportBatchesExcel}
            id="btn-export-excel-batches"
            className="px-3.5 py-2.5 bg-emerald-700 hover:bg-emerald-600 text-white font-extrabold rounded-xl shadow-md transition-all active:scale-95 flex items-center justify-center gap-1.5 text-xs cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-200" />
            <span>Exportar Excel (.XLS)</span>
          </button>

          <button
            onClick={() => setIsCreateModalOpen(true)}
            id="btn-create-batch-modal"
            className="px-4 py-2.5 bg-amber-400 hover:bg-amber-300 text-slate-950 font-black rounded-xl shadow-md transition-all active:scale-95 flex items-center justify-center gap-1.5 text-xs cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Criar Lote</span>
          </button>
        </div>
      </div>

      {/* Batches Overview Cards Grid */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-xs font-black uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
            <Tag className="w-4 h-4 text-emerald-700" />
            <span>Desempenho Reprodutivo por Lote</span>
          </h3>
          <span className="text-xs text-slate-500 font-semibold">
            {allBatchNames.length} Lotes Registados
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          
          {/* Card for "Todos" */}
          <div
            onClick={() => setSelectedBatch('Todos')}
            className={`p-4 rounded-2xl border transition-all cursor-pointer ${
              selectedBatch === 'Todos'
                ? 'bg-emerald-900 text-white border-emerald-700 shadow-md ring-2 ring-emerald-500/50'
                : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-800'
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-black uppercase">Visão Global de Todos os Lotes</span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700">
                {ewes.length} Matrizes
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs mt-3">
              <div className="p-2 rounded-xl bg-slate-800/20">
                <p className="text-[10px] opacity-75 uppercase font-bold">Gestantes</p>
                <p className="text-base font-black">{ewes.filter(e => !!e.matingDate).length}</p>
              </div>
              <div className="p-2 rounded-xl bg-slate-800/20">
                <p className="text-[10px] opacity-75 uppercase font-bold">Borregos Totais</p>
                <p className="text-base font-black">{lambs.length}</p>
              </div>
            </div>
          </div>

          {/* Cards for each Batch */}
          {allBatchNames.map((batchName) => {
            const stats = getBatchStats(batchName);
            const isSelected = selectedBatch === batchName;

            return (
              <div
                key={batchName}
                onClick={() => setSelectedBatch(batchName)}
                className={`p-4 rounded-2xl border transition-all cursor-pointer relative group ${
                  isSelected
                    ? 'bg-emerald-900 text-white border-emerald-700 shadow-md ring-2 ring-emerald-500/50'
                    : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-800'
                }`}
              >
                <div className="flex items-start justify-between gap-2 mb-2">
                  <h4 className="text-xs font-bold truncate max-w-[170px]" title={batchName}>{batchName}</h4>
                  
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={(e) => handleOpenEditModal(batchName, e)}
                      title="Editar Nome do Lote"
                      className={`p-1 rounded-md transition-colors ${
                        isSelected ? 'hover:bg-emerald-800 text-emerald-200' : 'hover:bg-slate-200 text-slate-600'
                      }`}
                    >
                      <Edit className="w-3.5 h-3.5" />
                    </button>

                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setDeletingBatchName(batchName);
                      }}
                      title="Eliminar Lote"
                      className={`p-1 rounded-md transition-colors ${
                        isSelected ? 'hover:bg-rose-900 text-rose-200' : 'hover:bg-rose-100 text-rose-600'
                      }`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>

                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                      isSelected ? 'bg-amber-400 text-slate-950' : 'bg-emerald-100 text-emerald-900'
                    }`}>
                      {stats.totalEwes}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 text-center mt-3 pt-2 border-t border-slate-200/40">
                  <div>
                    <p className="text-[10px] opacity-70 uppercase font-bold">Gestantes</p>
                    <p className="text-sm font-extrabold">{stats.gestatingEwes}</p>
                  </div>
                  <div>
                    <p className="text-[10px] opacity-70 uppercase font-bold">Nascimentos</p>
                    <p className="text-sm font-extrabold text-emerald-400">{stats.liveLambs}</p>
                  </div>
                  <div>
                    <p className="text-[10px] opacity-70 uppercase font-bold">Mortalidade</p>
                    <p className={`text-sm font-extrabold ${Number(stats.mortalityRate) > 10 ? 'text-rose-400 font-black' : 'text-slate-300'}`}>
                      {stats.mortalityRate}%
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between text-[10px] opacity-80 pt-2.5 mt-2 border-t border-slate-200/20">
                  <span>Prolificidade: <strong>{stats.prolificacy} borregos/parto</strong></span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </div>
              </div>
            );
          })}

          {/* Unassigned Card */}
          <div
            onClick={() => setSelectedBatch('Sem Lote')}
            className={`p-4 rounded-2xl border transition-all cursor-pointer ${
              selectedBatch === 'Sem Lote'
                ? 'bg-amber-950 text-amber-100 border-amber-700 shadow-md ring-2 ring-amber-500/50'
                : 'bg-amber-50/60 hover:bg-amber-50 border-amber-200 text-amber-900'
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-black uppercase text-amber-950">Sem Lote Atribuído</span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-200 text-amber-900">
                {unassignedCount} Ovelhas
              </span>
            </div>
            <p className="text-[11px] text-amber-800 font-medium mt-2">
              Matrizes sem agrupamento definido. Atribua-as rapidamente a um lote na lista abaixo.
            </p>
          </div>

        </div>
      </div>

      {/* Filtered Ewes Table / List in Batch */}
      <div className="p-5 bg-white border border-slate-200 rounded-2xl shadow-sm space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
              <span>Lista de Matrizes do Lote:</span>
              <span className="px-2.5 py-0.5 bg-emerald-100 text-emerald-900 text-xs font-extrabold rounded-full">
                {selectedBatch}
              </span>
              <span className="text-xs text-slate-500 font-normal">({displayedEwes.length} animais)</span>
            </h3>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative flex-1 md:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Pesquisar brinco..."
                value={searchEwe}
                onChange={(e) => setSearchEwe(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>
        </div>

        {displayedEwes.length === 0 ? (
          <div className="p-8 text-center bg-slate-50 border border-dashed border-slate-200 rounded-xl text-slate-500">
            <Info className="w-6 h-6 mx-auto mb-2 text-slate-400" />
            <p className="text-xs font-semibold">Nenhuma ovelha encontrada neste lote.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-100/80 text-slate-700 font-bold uppercase text-[10px] border-b border-slate-200">
                  <th className="p-3">Brinco / Identificação</th>
                  <th className="p-3">Raça</th>
                  <th className="p-3">Cobrição & Previsão</th>
                  <th className="p-3">Lote Atual</th>
                  <th className="p-3 text-right">Alterar Lote</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium text-slate-800">
                {displayedEwes.map((ewe) => {
                  const gestInfo = calculateGestation(ewe.matingDate);

                  return (
                    <tr key={ewe.id} className="hover:bg-slate-50 transition-colors">
                      <td className="p-3">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => onOpenIDCard(ewe)}
                            className="font-black text-slate-900 hover:text-emerald-700 underline underline-offset-2 flex items-center gap-1 cursor-pointer"
                          >
                            <span>{ewe.tagNumber}</span>
                          </button>
                          {ewe.status === 'Morta' && (
                            <span className="px-1.5 py-0.2 bg-rose-100 text-rose-800 text-[10px] font-extrabold rounded">
                              Óbito
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="p-3 text-slate-600">{ewe.breed || 'Merino Branco'}</td>

                      <td className="p-3">
                        {gestInfo ? (
                          <div className="space-y-0.5">
                            <p className="text-[11px] font-bold text-emerald-800">
                              Parto Previsto: {gestInfo.expectedBirthFormatted}
                            </p>
                            <p className="text-[10px] text-slate-500">{gestInfo.statusText}</p>
                          </div>
                        ) : (
                          <span className="text-slate-400 italic text-[11px]">Sem cobrição registada</span>
                        )}
                      </td>

                      <td className="p-3">
                        {ewe.batch ? (
                          <span className="px-2.5 py-1 bg-teal-50 border border-teal-200 text-teal-900 rounded-lg text-xs font-bold flex items-center gap-1 w-fit">
                            <Tag className="w-3 h-3 text-teal-700" />
                            <span>{ewe.batch}</span>
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 bg-amber-50 border border-amber-200 text-amber-800 text-[10px] font-bold rounded">
                            Sem Lote
                          </span>
                        )}
                      </td>

                      <td className="p-3 text-right">
                        <select
                          value={ewe.batch || ''}
                          onChange={(e) => handleAssignBatch(ewe.id, ewe.tagNumber, e.target.value)}
                          className="px-2.5 py-1 bg-white border border-slate-300 rounded-lg text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer shadow-2xs"
                        >
                          <option value="">-- Sem Lote --</option>
                          {allBatchNames.map((b) => (
                            <option key={b} value={b}>
                              {b}
                            </option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal to Create New Batch */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 p-6 w-full max-w-md space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                <Plus className="w-4 h-4 text-emerald-700" />
                <span>Criar Novo Lote de Pastagem / Cobrição</span>
              </h3>
              <button
                onClick={() => setIsCreateModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateBatch} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Nome do Lote / Cerca:
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Lote Pasto Vale da Chaminé"
                  value={newBatchName}
                  onChange={(e) => setNewBatchName(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Tipo de Lote:
                </label>
                <select
                  value={newBatchType}
                  onChange={(e) => setNewBatchType(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="Pastagem">Pastagem / Cercado</option>
                  <option value="Cobrição">Lote de Cobrição / Réguas</option>
                  <option value="Maternidade">Maternidade / Isolamento</option>
                  <option value="Sanitário">Tratamento Sanitário</option>
                </select>
              </div>

              <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 font-medium">
                <p>
                  💡 <strong>Dica Herdade:</strong> Os lotes criados ficam imediatamente disponíveis para atribuir ovelhas individualmente ou em massa.
                </p>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-4 py-2 border border-slate-300 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-700 hover:bg-emerald-600 text-white rounded-xl text-xs font-black shadow-sm"
                >
                  Criar Lote
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal to Edit Existing Batch */}
      {editingBatchName && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 p-6 w-full max-w-md space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                <Edit className="w-4 h-4 text-emerald-700" />
                <span>Editar Lote de Pastagem</span>
              </h3>
              <button
                onClick={() => setEditingBatchName(null)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveBatchEdit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Nome do Lote / Cerca:
                </label>
                <input
                  type="text"
                  required
                  value={editBatchNameInput}
                  onChange={(e) => setEditBatchNameInput(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Tipo de Lote:
                </label>
                <select
                  value={editBatchTypeInput}
                  onChange={(e) => setEditBatchTypeInput(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="Pastagem">Pastagem / Cercado</option>
                  <option value="Cobrição">Lote de Cobrição / Réguas</option>
                  <option value="Maternidade">Maternidade / Isolamento</option>
                  <option value="Sanitário">Tratamento Sanitário</option>
                </select>
              </div>

              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-900 font-medium">
                <p>
                  🔄 Ao renomear este lote, todas as ovelhas associadas a <strong>"{editingBatchName}"</strong> serão automaticamente atualizadas para o novo nome.
                </p>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingBatchName(null)}
                  className="px-4 py-2 border border-slate-300 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-700 hover:bg-emerald-600 text-white rounded-xl text-xs font-black shadow-sm"
                >
                  Guardar Alterações
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal to Confirm Delete Batch */}
      {deletingBatchName && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-2xl shadow-2xl border border-rose-200 p-6 w-full max-w-md space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="text-sm font-black text-rose-900 flex items-center gap-2">
                <Trash2 className="w-4 h-4 text-rose-700" />
                <span>Eliminar Lote "{deletingBatchName}"</span>
              </h3>
              <button
                onClick={() => setDeletingBatchName(null)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs font-semibold text-slate-700">
              Tem a certeza que pretende eliminar este lote da Herdade?
            </p>

            <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 font-medium">
              <p>
                ⚠️ As ovelhas pertencentes a este lote não serão apagadas; passarão apenas para a categoria <strong>"Sem Lote Atribuído"</strong>.
              </p>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeletingBatchName(null)}
                className="px-4 py-2 border border-slate-300 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteBatch}
                className="px-4 py-2 bg-rose-700 hover:bg-rose-600 text-white rounded-xl text-xs font-black shadow-sm"
              >
                Sim, Eliminar Lote
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
