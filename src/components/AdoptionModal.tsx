import React, { useState, useEffect } from 'react';
import { Borrego, Matriz } from '../types';
import { HeartHandshake, X, Camera, Check, AlertTriangle, Tag, Sparkles } from 'lucide-react';

interface AdoptionModalProps {
  isOpen: boolean;
  onClose: () => void;
  lamb: Borrego | null;
  ewes: Matriz[];
  onConfirmAdoption: (
    lambId: string,
    adoptiveMotherTag: string,
    reason: string,
    markBioMotherDead: boolean
  ) => void;
  onOpenScannerForAdoptiveMother: () => void;
  suggestedAdoptiveTag?: string;
  outdoorMode?: boolean;
}

export const AdoptionModal: React.FC<AdoptionModalProps> = ({
  isOpen,
  onClose,
  lamb,
  ewes,
  onConfirmAdoption,
  onOpenScannerForAdoptiveMother,
  suggestedAdoptiveTag,
  outdoorMode = false,
}) => {
  const [adoptiveTag, setAdoptiveTag] = useState('');
  const [reason, setReason] = useState('Morte da mãe biológica');
  const [markBioMotherDead, setMarkBioMotherDead] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (suggestedAdoptiveTag) {
      setAdoptiveTag(suggestedAdoptiveTag);
    }
  }, [suggestedAdoptiveTag]);

  useEffect(() => {
    if (!isOpen) {
      setAdoptiveTag('');
      setReason('Morte da mãe biológica');
      setMarkBioMotherDead(true);
      setError(null);
    }
  }, [isOpen]);

  if (!isOpen || !lamb) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTag = adoptiveTag.trim().toUpperCase();

    if (!cleanTag) {
      setError('Por favor insira o Brinco da Ovelha (Mãe Adotiva).');
      return;
    }

    if (cleanTag === lamb.biologicalMotherTag) {
      setError('O brinco da mãe adotiva não pode ser idêntico ao da mãe biológica.');
      return;
    }

    onConfirmAdoption(lamb.id, cleanTag, reason, markBioMotherDead);
    onClose();
  };

  // Filter available active ewes excluding bio mother
  const availableEwes = ewes.filter(e => e.status === 'Ativa' && e.tagNumber !== lamb.biologicalMotherTag);

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className={`w-full max-w-lg rounded-xl shadow-2xl overflow-hidden border my-auto ${
        outdoorMode ? 'bg-amber-950 text-white border-yellow-400' : 'bg-white text-slate-900 border-slate-200'
      }`}>
        
        {/* Header */}
        <div className="px-5 py-4 bg-purple-900 border-b border-purple-950 text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <HeartHandshake className="w-5 h-5 text-purple-200" />
            <div>
              <h2 className="text-base font-bold tracking-tight">Atribuir Mãe Adotiva / Amamentação</h2>
              <p className="text-xs text-purple-200">Garantir rastreabilidade de orfandade</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-black/20 text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          
          {/* Summary Box */}
          <div className="p-3 bg-purple-50 border border-purple-200 rounded-lg space-y-1">
            <div className="text-xs font-bold text-slate-700 flex items-center justify-between">
              <span>Borrego:</span>
              <span className="font-mono text-slate-900 text-sm font-bold">{lamb.code}</span>
            </div>
            <div className="text-xs font-bold text-slate-700 flex items-center justify-between">
              <span>Mãe Biológica Atual:</span>
              <span className="font-mono text-amber-800 font-bold">{lamb.biologicalMotherTag}</span>
            </div>
          </div>

          {/* Option to mark biological mother dead */}
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg flex items-start gap-3">
            <input
              type="checkbox"
              id="chk-mark-bio-dead"
              checked={markBioMotherDead}
              onChange={(e) => setMarkBioMotherDead(e.target.checked)}
              className="mt-0.5 w-4 h-4 accent-rose-600 rounded cursor-pointer"
            />
            <label htmlFor="chk-mark-bio-dead" className="text-xs text-rose-900 font-medium cursor-pointer">
              Dar Baixa automática à Mãe Biológica ({lamb.biologicalMotherTag}) como <span className="text-rose-700 font-bold uppercase">Morta</span>.
            </label>
          </div>

          {/* Adoptive Mother Tag Input + Camera OCR */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-bold uppercase tracking-wider text-purple-900 flex items-center gap-1">
                <Tag className="w-4 h-4 text-purple-700" /> Brinco da Mãe Adotiva *
              </label>
              <button
                type="button"
                onClick={onOpenScannerForAdoptiveMother}
                className="px-3 py-1 bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs rounded-lg shadow-sm flex items-center gap-1 active:scale-95 transition-all"
              >
                <Camera className="w-3.5 h-3.5" />
                Fotografar Brinco
              </button>
            </div>

            <input
              type="text"
              value={adoptiveTag}
              onChange={(e) => setAdoptiveTag(e.target.value.toUpperCase())}
              placeholder="Ex: PT 04104"
              className="w-full px-4 py-2.5 bg-slate-50 border-2 border-purple-300 rounded-lg font-mono text-base font-bold text-slate-900 uppercase tracking-wider focus:outline-none focus:ring-2 focus:ring-purple-500 shadow-inner"
              required
            />

            {/* Quick list of available active ewes */}
            {availableEwes.length > 0 && (
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                <span className="text-[10px] text-slate-500 font-bold uppercase">Ovelhas Disponíveis:</span>
                {availableEwes.slice(0, 6).map(e => (
                  <button
                    key={e.id}
                    type="button"
                    onClick={() => setAdoptiveTag(e.tagNumber)}
                    className="px-2 py-0.5 bg-purple-100 hover:bg-purple-200 text-purple-900 border border-purple-200 rounded text-xs font-mono font-bold"
                  >
                    {e.tagNumber}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Reason for Adoption */}
          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-slate-700 block mb-1">
              Motivo da Adoção / Amamentação
            </label>
            <select
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-purple-500"
            >
              <option value="Morte da mãe biológica">Morte da Mãe Biológica</option>
              <option value="Rejeição maternal / Abandono">Rejeição Maternal / Abandono</option>
              <option value="Insuficiência de leite">Insuficiência de Leite na Mãe Biológica</option>
              <option value="Parto Triplo - Sobrecarga">Parto Triplo - Sobrecarga de Amamentação</option>
              <option value="Outro motivo pecuário">Outro Motivo Pecuário</option>
            </select>
          </div>

          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-rose-800 text-xs font-bold">
              {error}
            </div>
          )}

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
              className="px-5 py-2.5 bg-purple-700 hover:bg-purple-600 text-white font-bold text-xs rounded-lg shadow-sm flex items-center gap-2 active:scale-95 transition-all"
            >
              <Check className="w-4 h-4" />
              <span>Confirmar Adoção</span>
            </button>
          </div>

        </form>

      </div>
    </div>
  );
};
