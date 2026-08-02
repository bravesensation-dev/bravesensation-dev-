import React, { useState, useEffect } from 'react';
import { Borrego } from '../types';
import { AlertTriangle, X, Check } from 'lucide-react';

interface MortalityModalProps {
  isOpen: boolean;
  onClose: () => void;
  lamb: Borrego | null;
  onConfirmMortality: (lambId: string, deathDate: string, deathReason: string) => void;
  outdoorMode?: boolean;
}

export const MortalityModal: React.FC<MortalityModalProps> = ({
  isOpen,
  onClose,
  lamb,
  onConfirmMortality,
  outdoorMode = false,
}) => {
  const [deathDate, setDeathDate] = useState(new Date().toISOString().split('T')[0]);
  const [deathReason, setDeathReason] = useState('Hipotermia / Debilidade inicial');

  useEffect(() => {
    if (!isOpen) {
      setDeathDate(new Date().toISOString().split('T')[0]);
      setDeathReason('Hipotermia / Debilidade inicial');
    }
  }, [isOpen]);

  if (!isOpen || !lamb) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onConfirmMortality(lamb.id, deathDate, deathReason || 'Sem motivo especificado');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="w-full max-w-md bg-white text-slate-900 rounded-xl shadow-2xl border border-slate-200 overflow-hidden my-auto">
        
        {/* Header */}
        <div className="px-5 py-4 bg-rose-900 border-b border-rose-950 text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-rose-200" />
            <div>
              <h2 className="text-base font-bold tracking-tight text-white">Registo de Óbito de Borrego</h2>
              <p className="text-xs text-rose-200">Registo de mortalidade infantil de campo</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-black/20 text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg space-y-1">
            <div className="text-xs font-bold text-slate-700 flex items-center justify-between">
              <span>Borrego Afetado:</span>
              <span className="font-mono text-slate-900 font-bold text-sm">{lamb.code}</span>
            </div>
            <div className="text-xs font-bold text-slate-700 flex items-center justify-between">
              <span>Mãe Biológica:</span>
              <span className="font-mono text-amber-800 font-bold">{lamb.biologicalMotherTag}</span>
            </div>
          </div>

          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-slate-700 block mb-1">
              Data do Óbito *
            </label>
            <input
              type="date"
              value={deathDate}
              onChange={(e) => setDeathDate(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 font-mono text-xs focus:outline-none focus:border-rose-500"
              required
            />
          </div>

          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-slate-700 block mb-1">
              Causa do Óbito *
            </label>
            <select
              value={deathReason}
              onChange={(e) => setDeathReason(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 text-xs font-bold mb-2 focus:outline-none focus:border-rose-500"
            >
              <option value="Hipotermia / Debilidade inicial">Hipotermia / Debilidade Inicial</option>
              <option value="Causa desconhecida / Encontrado morto">Causa Desconhecida / Encontrado Morto</option>
              <option value="Infecção umbilical / Diarreia">Infecção Umbilical / Diarreia</option>
              <option value="Afixia no parto">Asfixia no Parto</option>
              <option value="Abandono / Falta de leite">Abandono / Falta de Leite</option>
              <option value="Predação (Raposa/Cão)">Predação (Raposa/Cão)</option>
              <option value="Outro motivo">Outro Motivo</option>
            </select>
          </div>

          {/* Submit Action */}
          <div className="pt-2 flex items-center justify-end gap-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 text-slate-500 hover:text-slate-800 font-bold text-xs"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 bg-rose-700 hover:bg-rose-600 text-white font-bold text-xs rounded-lg shadow-sm flex items-center gap-2 active:scale-95 transition-all"
            >
              <Check className="w-4 h-4" />
              <span>Confirmar Óbito</span>
            </button>
          </div>

        </form>

      </div>
    </div>
  );
};
