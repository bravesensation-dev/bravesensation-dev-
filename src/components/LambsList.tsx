import React, { useState } from 'react';
import { Borrego, FlockFilter } from '../types';
import { Search, Filter, AlertTriangle, HeartHandshake, PlusCircle, Trash2, Calendar, Scale, QrCode } from 'lucide-react';

interface LambsListProps {
  lambs: Borrego[];
  onOpenBirthModal: () => void;
  onOpenAdoptionModal: (lamb: Borrego) => void;
  onOpenMortalityModal: (lamb: Borrego) => void;
  onDeleteLamb: (id: string) => void;
  onOpenIDCard: (lamb: Borrego) => void;
  outdoorMode?: boolean;
}

export const LambsList: React.FC<LambsListProps> = ({
  lambs,
  onOpenBirthModal,
  onOpenAdoptionModal,
  onOpenMortalityModal,
  onDeleteLamb,
  onOpenIDCard,
  outdoorMode = false,
}) => {
  const [filter, setFilter] = useState<FlockFilter>({
    search: '',
    status: 'todos',
    sex: 'todos',
    motherTag: '',
    birthType: 'todos',
  });

  const filteredLambs = lambs.filter((lamb) => {
    // Search match (brinco number or birth date)
    if (filter.search) {
      const query = filter.search.trim().toLowerCase();
      const codeMatch = lamb.code.toLowerCase().includes(query);
      const motherMatch = lamb.biologicalMotherTag.toLowerCase().includes(query);
      const adoptiveMatch = (lamb.adoptiveMotherTag || '').toLowerCase().includes(query);
      const tagMatch = (lamb.tagNumber || '').toLowerCase().includes(query);
      
      // Match birth date in YYYY-MM-DD or DD/MM/YYYY formats
      const rawBirthDate = lamb.birthDate || '';
      const formattedBirthDate = rawBirthDate ? rawBirthDate.split('-').reverse().join('/') : '';
      const birthDateMatch = rawBirthDate.toLowerCase().includes(query) || formattedBirthDate.toLowerCase().includes(query);

      if (!codeMatch && !motherMatch && !adoptiveMatch && !tagMatch && !birthDateMatch) return false;
    }

    // Status filter
    if (filter.status === 'vivos' && lamb.status !== 'Vivo') return false;
    if (filter.status === 'mortos' && lamb.status !== 'Morto') return false;
    if (filter.status === 'adotados' && !lamb.isAdopted && !lamb.adoptiveMotherTag) return false;

    // Sex filter
    if (filter.sex !== 'todos' && lamb.sex !== filter.sex) return false;

    // Birth type filter
    if (filter.birthType !== 'todos' && lamb.birthType !== filter.birthType) return false;

    return true;
  });

  return (
    <div className="space-y-4">
      
      {/* Header & Main Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
        <div>
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <span>🐑 Registo Geral de Borregos</span>
            <span className="text-xs bg-emerald-100 text-emerald-800 px-2.5 py-0.5 rounded-full font-mono font-bold">
              {filteredLambs.length} Registos
            </span>
          </h2>
          <p className="text-xs text-slate-500">
            Ficha individual com rastreabilidade da mãe biológica e mãe adotiva
          </p>
        </div>

        <button
          onClick={onOpenBirthModal}
          id="btn-lambs-add-birth"
          className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold rounded-xl text-xs shadow-sm flex items-center gap-2 active:scale-95 transition-all self-start md:self-auto"
        >
          <PlusCircle className="w-4 h-4" />
          <span>Registar Novo Parto</span>
        </button>
      </div>

      {/* Filter Bar */}
      <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-sm space-y-3">
        
        {/* Search input & status tabs */}
        <div className="flex flex-col lg:flex-row gap-3">
          
          {/* Search Field */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={filter.search}
              onChange={(e) => setFilter({ ...filter, search: e.target.value })}
              placeholder="🔍 Pesquisar por brinco (mãe/borrego) ou data de nascimento (ex: PT 04111 ou 2026-07-31)..."
              className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 text-xs font-mono focus:outline-none focus:border-emerald-500 focus:bg-white"
            />
          </div>

          {/* Status Tabs */}
          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
            {[
              { key: 'todos', label: 'Todos' },
              { key: 'vivos', label: 'Vivos' },
              { key: 'mortos', label: 'Mortos' },
              { key: 'adotados', label: 'Adotados' },
            ].map((tab) => (
              <button
                key={tab.key}
                onClick={() => setFilter({ ...filter, status: tab.key as any })}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap ${
                  filter.status === tab.key
                    ? 'bg-emerald-800 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

        </div>

        {/* Secondary filters (Sex & Birth type) */}
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 text-xs">
          <span className="text-slate-400 font-semibold uppercase text-[10px] flex items-center gap-1">
            <Filter className="w-3 h-3" /> Sexo:
          </span>
          {(['todos', 'Macho', 'Fêmea'] as const).map((s) => (
            <button
              key={s}
              onClick={() => setFilter({ ...filter, sex: s })}
              className={`px-2.5 py-1 rounded-lg font-bold text-[11px] ${
                filter.sex === s ? 'bg-emerald-700 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {s === 'todos' ? 'Ambos' : s}
            </button>
          ))}

          <span className="text-slate-400 font-semibold uppercase text-[10px] ml-3 flex items-center gap-1">
            Parto:
          </span>
          {(['todos', 'Simples', 'Duplo', 'Triplo'] as const).map((bt) => (
            <button
              key={bt}
              onClick={() => setFilter({ ...filter, birthType: bt })}
              className={`px-2.5 py-1 rounded-lg font-bold text-[11px] ${
                filter.birthType === bt ? 'bg-purple-700 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {bt === 'todos' ? 'Todos os Partos' : bt}
            </button>
          ))}
        </div>

      </div>

      {/* Lambs Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredLambs.length === 0 ? (
          <div className="col-span-full p-12 bg-white rounded-xl border border-slate-200 text-center space-y-3">
            <p className="text-slate-500 font-bold text-sm">
              Nenhum borrego encontrado para os filtros selecionados.
            </p>
            <button
              onClick={() => setFilter({ search: '', status: 'todos', sex: 'todos', motherTag: '', birthType: 'todos' })}
              className="px-4 py-2 bg-slate-100 text-slate-700 font-bold text-xs rounded-lg hover:bg-slate-200"
            >
              Limpar Filtros
            </button>
          </div>
        ) : (
          filteredLambs.map((lamb) => (
            <div
              key={lamb.id}
              className={`p-4 rounded-xl border shadow-sm flex flex-col justify-between gap-3 relative transition-all bg-white ${
                lamb.status === 'Morto'
                  ? 'border-rose-200 bg-rose-50/20'
                  : lamb.isAdopted || lamb.adoptiveMotherTag
                  ? 'border-purple-200 bg-purple-50/20'
                  : 'border-slate-200 hover:border-slate-300'
              }`}
            >
              
              {/* Card Top Header */}
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-lg font-mono font-bold text-slate-900 bg-slate-100 px-2.5 py-1 rounded-lg border border-slate-200">
                      {lamb.code}
                    </span>
                    {lamb.tagNumber && (
                      <span className="text-xs font-mono bg-slate-100 text-slate-600 px-2 py-0.5 rounded border border-slate-200">
                        {lamb.tagNumber}
                      </span>
                    )}
                  </div>

                  <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                    lamb.status === 'Vivo'
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-rose-100 text-rose-700'
                  }`}>
                    {lamb.status === 'Vivo' ? '● VIVO' : '† MORTO'}
                  </span>
                </div>

                {/* Line: Mother Tag details */}
                <div className="mt-3 p-2.5 bg-slate-50 rounded-lg border border-slate-100 space-y-1">
                  <div className="text-xs font-bold text-slate-700 flex items-center justify-between">
                    <span className="text-slate-500">Mãe Biológica:</span>
                    <span className="font-mono text-amber-800 font-extrabold">{lamb.biologicalMotherTag}</span>
                  </div>

                  {(lamb.isAdopted || lamb.adoptiveMotherTag) && (
                    <div className="text-xs font-bold text-purple-800 flex items-center justify-between pt-1 border-t border-slate-200/60">
                      <span className="flex items-center gap-1 text-purple-700">
                        <HeartHandshake className="w-3 h-3" /> Mãe Adotiva:
                      </span>
                      <span className="font-mono text-purple-900 font-black">{lamb.adoptiveMotherTag || 'N/A'}</span>
                    </div>
                  )}
                </div>

                {/* Metadata tags */}
                <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                  <span className={`px-2.5 py-0.5 rounded-full font-bold text-[11px] ${
                    lamb.sex === 'Macho' ? 'bg-blue-100 text-blue-700' : 'bg-pink-100 text-pink-700'
                  }`}>
                    {lamb.sex === 'Macho' ? '♂ Macho' : '♀ Fêmea'}
                  </span>

                  <span className="px-2 py-0.5 bg-slate-100 text-slate-700 rounded-md font-medium text-[11px] flex items-center gap-1">
                    <Calendar className="w-3 h-3 text-emerald-600" /> {lamb.birthDate}
                  </span>

                  <span className="px-2 py-0.5 bg-slate-100 text-slate-600 rounded-md text-[11px]">
                    Parto {lamb.birthType}
                  </span>

                  {lamb.weightKg && (
                    <span className="px-2 py-0.5 bg-slate-100 text-emerald-800 rounded-md text-[11px] font-mono font-bold flex items-center gap-1">
                      <Scale className="w-3 h-3" /> {lamb.weightKg} kg
                    </span>
                  )}
                </div>

                {/* Notes or Death Info */}
                {lamb.status === 'Morto' && lamb.deathDate && (
                  <div className="mt-2.5 p-2 bg-rose-100/60 border border-rose-200 rounded-lg text-xs text-rose-800">
                    <p className="font-bold flex items-center gap-1 text-rose-900">
                      <AlertTriangle className="w-3.5 h-3.5" /> Óbito em {lamb.deathDate}
                    </p>
                    {lamb.deathReason && (
                      <p className="text-[11px] opacity-90 mt-0.5">{lamb.deathReason}</p>
                    )}
                  </div>
                )}

                {lamb.notes && lamb.status === 'Vivo' && (
                  <p className="mt-2 text-xs text-slate-600 italic bg-slate-50 p-2 rounded-lg border border-slate-100">
                    "{lamb.notes}"
                  </p>
                )}
              </div>

              {/* Card Actions */}
              <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                <button
                  onClick={() => onOpenIDCard(lamb)}
                  id={`btn-id-card-lamb-${lamb.id}`}
                  className="py-1.5 px-2 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-lg flex items-center gap-1 active:scale-95 transition-all shadow-xs"
                  title="Ver Cartão de Identificação com Código QR"
                >
                  <QrCode className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Cartão ID</span>
                </button>

                {lamb.status === 'Vivo' ? (
                  <div className="flex items-center gap-1.5 flex-1 justify-end">
                    <button
                      onClick={() => onOpenAdoptionModal(lamb)}
                      className="py-1.5 px-2.5 bg-purple-50 hover:bg-purple-100 text-purple-800 border border-purple-200 font-bold text-xs rounded-lg flex items-center gap-1 transition-all active:scale-95"
                    >
                      <HeartHandshake className="w-3.5 h-3.5" /> Adoção
                    </button>
                    <button
                      onClick={() => onOpenMortalityModal(lamb)}
                      className="py-1.5 px-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold text-xs rounded-lg flex items-center gap-1 transition-all active:scale-95"
                    >
                      <AlertTriangle className="w-3.5 h-3.5" /> Dar Baixa
                    </button>
                  </div>
                ) : (
                  <span className="text-[11px] text-rose-700 font-mono font-bold">
                    Óbito
                  </span>
                )}

                <button
                  onClick={() => {
                    if (confirm(`Eliminar registo do borrego ${lamb.code}?`)) {
                      onDeleteLamb(lamb.id);
                    }
                  }}
                  title="Eliminar este registo"
                  className="p-1.5 text-slate-400 hover:text-rose-600 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

            </div>
          ))
        )}
      </div>

    </div>
  );
};
