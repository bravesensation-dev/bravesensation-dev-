import React, { useState, useEffect } from 'react';
import { Camera, X, PlusCircle, Calendar, Hash, Tag, Layers, CheckCircle, ShieldAlert } from 'lucide-react';
import { LambSex, BirthType, Borrego, Matriz } from '../types';
import { getNextOrderNumber, formatLambCode } from '../utils/storage';
import { checkEweMortalityWarning } from '../utils/eweHealth';
import { playSuccessBeep } from '../utils/audioFeedback';
import { addToOfflineQueue } from '../utils/offlineQueue';

interface BirthRegistrationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (newLambs: Omit<Borrego, 'id'>[], motherTag: string) => void;
  onOpenScanner: () => void;
  existingMotherTags: string[];
  suggestedMotherTag?: string;
  lambsList: Borrego[];
  outdoorMode?: boolean;
}

export const BirthRegistrationModal: React.FC<BirthRegistrationModalProps> = ({
  isOpen,
  onClose,
  onSave,
  onOpenScanner,
  existingMotherTags,
  suggestedMotherTag,
  lambsList,
  outdoorMode = false,
}) => {
  const [motherTag, setMotherTag] = useState('');
  const [birthDate, setBirthDate] = useState(new Date().toISOString().split('T')[0]);
  const [birthTime, setBirthTime] = useState(
    new Date().toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' })
  );
  const [birthType, setBirthType] = useState<BirthType>('Simples');
  
  // Sex for lamb 1, 2, 3 in case of twin/triplet birth
  const [sex1, setSex1] = useState<LambSex>('Fêmea');
  const [sex2, setSex2] = useState<LambSex>('Macho');
  const [sex3, setSex3] = useState<LambSex>('Fêmea');
  
  const [weight1, setWeight1] = useState<string>('');
  const [weight2, setWeight2] = useState<string>('');
  const [weight3, setWeight3] = useState<string>('');

  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);

  const nextOrderNum = getNextOrderNumber(lambsList);

  useEffect(() => {
    if (suggestedMotherTag) {
      setMotherTag(suggestedMotherTag);
    }
  }, [suggestedMotherTag]);

  useEffect(() => {
    if (!isOpen) {
      setError(null);
      setMotherTag('');
      setBirthType('Simples');
      setSex1('Fêmea');
      setSex2('Macho');
      setSex3('Fêmea');
      setWeight1('');
      setWeight2('');
      setWeight3('');
      setNotes('');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanMotherTag = motherTag.trim().toUpperCase();

    if (!cleanMotherTag) {
      setError('Por favor insira ou fotografe o Brinco da Mãe.');
      return;
    }

    const seasonStr = "2026/2027";
    const createdLambs: Omit<Borrego, 'id'>[] = [];

    // First lamb
    createdLambs.push({
      orderNumber: nextOrderNum,
      code: formatLambCode(nextOrderNum),
      sex: sex1,
      birthDate,
      birthTime,
      birthType,
      biologicalMotherTag: cleanMotherTag,
      status: 'Vivo',
      weightKg: weight1 ? parseFloat(weight1) : undefined,
      notes: notes ? notes : (birthType !== 'Simples' ? `Par gémeo 1/2 do parto de ${cleanMotherTag}` : undefined),
      season: seasonStr,
    });

    // If twin birth, add second lamb
    if (birthType === 'Duplo' || birthType === 'Triplo') {
      const order2 = nextOrderNum + 1;
      createdLambs.push({
        orderNumber: order2,
        code: formatLambCode(order2),
        sex: sex2,
        birthDate,
        birthTime,
        birthType,
        biologicalMotherTag: cleanMotherTag,
        status: 'Vivo',
        weightKg: weight2 ? parseFloat(weight2) : undefined,
        notes: `Par gémeo 2/2 do parto de ${cleanMotherTag}`,
        season: seasonStr,
      });
    }

    // If triplet birth, add third lamb
    if (birthType === 'Triplo') {
      const order3 = nextOrderNum + 2;
      createdLambs.push({
        orderNumber: order3,
        code: formatLambCode(order3),
        sex: sex3,
        birthDate,
        birthTime,
        birthType,
        biologicalMotherTag: cleanMotherTag,
        status: 'Vivo',
        weightKg: weight3 ? parseFloat(weight3) : undefined,
        notes: `Par gémeo 3/3 do parto de ${cleanMotherTag}`,
        season: seasonStr,
      });
    }

    addToOfflineQueue(
      'REGISTO_PARTO',
      `Registo de Parto (${birthType}): ${createdLambs.map(l => l.code).join(', ')}`,
      cleanMotherTag,
      { count: createdLambs.length, birthType, birthDate }
    );
    playSuccessBeep();

    onSave(createdLambs, cleanMotherTag);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className={`w-full max-w-xl rounded-xl shadow-2xl overflow-hidden border my-auto ${
        outdoorMode ? 'bg-amber-950 text-white border-yellow-400' : 'bg-white text-slate-900 border-slate-200'
      }`}>
        
        {/* Header */}
        <div className={`px-5 py-4 flex items-center justify-between border-b ${
          outdoorMode ? 'bg-yellow-500 text-black border-yellow-600' : 'bg-emerald-800 border-emerald-900 text-white'
        }`}>
          <div className="flex items-center gap-2">
            <PlusCircle className="w-5 h-5 text-emerald-200" />
            <div>
              <h2 className="text-base font-bold tracking-tight">Registo de Novo Parto</h2>
              <p className="text-xs text-emerald-100">Preenchimento rápido no campo • Herdade Ovina</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-black/20 transition-colors text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-5 space-y-5">
          
          {/* Order number preview & Date */}
          <div className="grid grid-cols-2 gap-3 p-3 bg-slate-50 rounded-lg border border-slate-200">
            <div>
              <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1 mb-1">
                <Hash className="w-3.5 h-3.5 text-amber-600" /> N.º Ordem Previsto
              </label>
              <div className="text-lg font-bold font-mono text-emerald-900">
                {formatLambCode(nextOrderNum)}
                {birthType === 'Duplo' && <span className="text-xs text-slate-600 ml-1">e {formatLambCode(nextOrderNum + 1)}</span>}
                {birthType === 'Triplo' && <span className="text-xs text-slate-600 ml-1">a {formatLambCode(nextOrderNum + 2)}</span>}
              </div>
            </div>
            <div>
              <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1 mb-1">
                <Calendar className="w-3.5 h-3.5 text-emerald-600" /> Data e Hora
              </label>
              <div className="flex items-center gap-1.5">
                <input
                  type="date"
                  value={birthDate}
                  onChange={(e) => setBirthDate(e.target.value)}
                  className="bg-white border border-slate-300 text-slate-900 font-mono text-xs rounded-lg p-1.5 w-full focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  required
                />
                <input
                  type="time"
                  value={birthTime}
                  onChange={(e) => setBirthTime(e.target.value)}
                  className="bg-white border border-slate-300 text-slate-900 font-mono text-xs rounded-lg p-1.5 w-24 focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Mother Tag Input with Camera OCR Button */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-800 flex items-center gap-1">
                <Tag className="w-4 h-4 text-amber-600" /> Brinco da Mãe (Ovelha Matriz) *
              </label>
              <button
                type="button"
                onClick={onOpenScanner}
                id="btn-scan-tag-in-modal"
                className="px-3 py-1 bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs rounded-lg shadow-sm flex items-center gap-1.5 active:scale-95 transition-all"
              >
                <Camera className="w-3.5 h-3.5" />
                Fotografar Brinco
              </button>
            </div>

            <div className="relative">
              <input
                type="text"
                value={motherTag}
                onChange={(e) => setMotherTag(e.target.value.toUpperCase())}
                placeholder="Ex: PT 04101"
                id="input-mother-tag"
                className="w-full px-4 py-2.5 bg-slate-50 border-2 border-amber-400 rounded-lg font-mono text-base font-bold text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500 uppercase tracking-wider shadow-inner"
                required
              />
            </div>

            {/* Quick list of existing mothers */}
            {existingMotherTags.length > 0 && (
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                <span className="text-[10px] text-slate-500 font-bold uppercase">Mães Recentes:</span>
                {existingMotherTags.slice(0, 5).map(tag => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => setMotherTag(tag)}
                    className="px-2 py-0.5 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 rounded text-xs font-mono font-bold"
                  >
                    {tag}
                  </button>
                ))}
              </div>
            )}

            {/* Mother High Mortality Alert Warning Banner */}
            {(() => {
              const warning = checkEweMortalityWarning(motherTag.trim().toUpperCase(), lambsList);
              if (!warning.hasWarning) return null;
              return (
                <div className="mt-3 p-3 bg-rose-50 border-2 border-rose-300 rounded-xl text-xs text-rose-900 space-y-1 shadow-sm">
                  <div className="font-bold text-rose-800 flex items-center gap-1.5 uppercase tracking-wide text-[11px]">
                    <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0" />
                    <span>⚠️ Alerta Sanitário da Mãe ({motherTag.trim().toUpperCase()})</span>
                  </div>
                  <p className="text-xs text-rose-900 font-medium leading-relaxed">
                    {warning.reason}
                  </p>
                  <p className="text-[10px] text-rose-700 italic font-bold pt-1 border-t border-rose-200/80">
                    💡 Assistência ao Parto: Assegurar suporte na mamada do colostro na 1.ª hora de vida e secagem contra hipotermia.
                  </p>
                </div>
              );
            })()}
          </div>

          {/* Birth Type Selector (Simples / Duplo / Triplo) */}
          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1 mb-2">
              <Layers className="w-4 h-4 text-emerald-600" /> Tipo de Parto
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(['Simples', 'Duplo', 'Triplo'] as BirthType[]).map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setBirthType(type)}
                  className={`py-2 px-3 rounded-lg font-bold text-xs transition-all border flex flex-col items-center justify-center gap-0.5 ${
                    birthType === type
                      ? 'bg-emerald-800 text-white border-emerald-900 shadow-sm'
                      : 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200'
                  }`}
                >
                  <span>{type}</span>
                  <span className="text-[10px] opacity-80 font-normal">
                    {type === 'Simples' ? '1 Borrego' : type === 'Duplo' ? '2 Borregos (Gémeos)' : '3 Borregos'}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Sex & Weight Selectors for each Lamb */}
          <div className="space-y-3 p-3 bg-slate-50 rounded-lg border border-slate-200">
            <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-900">
              Dados do(s) Borrego(s) Nascido(s):
            </h3>

            {/* Lamb 1 */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center bg-white p-3 rounded-lg border border-slate-200 shadow-sm">
              <div>
                <span className="text-xs font-bold text-slate-900 font-mono block">
                  Borrego 1 ({formatLambCode(nextOrderNum)})
                </span>
                <div className="flex items-center gap-2 mt-1.5">
                  <button
                    type="button"
                    onClick={() => setSex1('Fêmea')}
                    className={`flex-1 py-1.5 rounded-lg font-bold text-xs transition-all border ${
                      sex1 === 'Fêmea'
                        ? 'bg-pink-600 text-white border-pink-700'
                        : 'bg-slate-100 text-slate-700 border-slate-200'
                    }`}
                  >
                    ♀ FÊMEA
                  </button>
                  <button
                    type="button"
                    onClick={() => setSex1('Macho')}
                    className={`flex-1 py-1.5 rounded-lg font-bold text-xs transition-all border ${
                      sex1 === 'Macho'
                        ? 'bg-blue-600 text-white border-blue-700'
                        : 'bg-slate-100 text-slate-700 border-slate-200'
                    }`}
                  >
                    ♂ MACHO
                  </button>
                </div>
              </div>
              <div>
                <label className="text-[10px] text-slate-500 font-bold uppercase block mb-1">
                  Peso Inicial (kg) - Opcional
                </label>
                <input
                  type="number"
                  step="0.1"
                  min="0.5"
                  max="10.0"
                  value={weight1}
                  onChange={(e) => setWeight1(e.target.value)}
                  placeholder="Ex: 4.2"
                  className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 text-xs font-mono focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            {/* Lamb 2 if Twin / Triplet */}
            {(birthType === 'Duplo' || birthType === 'Triplo') && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center bg-slate-900 p-3 rounded-lg border border-slate-700">
                <div>
                  <span className="text-xs font-bold text-slate-900 font-mono block">
                    Borrego 2 ({formatLambCode(nextOrderNum + 1)})
                  </span>
                  <div className="flex items-center gap-2 mt-1.5">
                    <button
                      type="button"
                      onClick={() => setSex2('Fêmea')}
                      className={`flex-1 py-1.5 rounded-lg font-bold text-xs transition-all border ${
                        sex2 === 'Fêmea'
                          ? 'bg-pink-600 text-white border-pink-700'
                          : 'bg-slate-100 text-slate-700 border-slate-200'
                      }`}
                    >
                      ♀ FÊMEA
                    </button>
                    <button
                      type="button"
                      onClick={() => setSex2('Macho')}
                      className={`flex-1 py-1.5 rounded-lg font-bold text-xs transition-all border ${
                        sex2 === 'Macho'
                          ? 'bg-blue-600 text-white border-blue-700'
                          : 'bg-slate-100 text-slate-700 border-slate-200'
                      }`}
                    >
                      ♂ MACHO
                    </button>
                  </div>
                </div>
                <div>
                  <label className="text-[10px] text-slate-500 font-bold uppercase block mb-1">
                    Peso Inicial (kg)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="0.5"
                    max="10.0"
                    value={weight2}
                    onChange={(e) => setWeight2(e.target.value)}
                    placeholder="Ex: 3.8"
                    className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 text-xs font-mono focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>
            )}

            {/* Lamb 3 if Triplet */}
            {birthType === 'Triplo' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center bg-white p-3 rounded-lg border border-slate-200 shadow-sm">
                <div>
                  <span className="text-xs font-bold text-slate-900 font-mono block">
                    Borrego 3 ({formatLambCode(nextOrderNum + 2)})
                  </span>
                  <div className="flex items-center gap-2 mt-1.5">
                    <button
                      type="button"
                      onClick={() => setSex3('Fêmea')}
                      className={`flex-1 py-1.5 rounded-lg font-bold text-xs transition-all border ${
                        sex3 === 'Fêmea'
                          ? 'bg-pink-600 text-white border-pink-700'
                          : 'bg-slate-100 text-slate-700 border-slate-200'
                      }`}
                    >
                      ♀ FÊMEA
                    </button>
                    <button
                      type="button"
                      onClick={() => setSex3('Macho')}
                      className={`flex-1 py-1.5 rounded-lg font-bold text-xs transition-all border ${
                        sex3 === 'Macho'
                          ? 'bg-blue-600 text-white border-blue-700'
                          : 'bg-slate-100 text-slate-700 border-slate-200'
                      }`}
                    >
                      ♂ MACHO
                    </button>
                  </div>
                </div>
                <div>
                  <label className="text-[10px] text-slate-500 font-bold uppercase block mb-1">
                    Peso Inicial (kg)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="0.5"
                    max="10.0"
                    value={weight3}
                    onChange={(e) => setWeight3(e.target.value)}
                    placeholder="Ex: 3.5"
                    className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 text-xs font-mono focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Notes */}
          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-slate-700 block mb-1">
              Observações do Parto (Opcional)
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Ex: Parto sem assistência, mamou colostro de imediato..."
              rows={2}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 text-xs focus:outline-none focus:border-emerald-500"
            />
          </div>

          {/* Error display */}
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
              id="btn-save-birth-submit"
              className="px-5 py-2.5 bg-emerald-700 hover:bg-emerald-600 text-white font-extrabold rounded-lg text-xs shadow-sm active:scale-95 transition-all flex items-center gap-2"
            >
              <CheckCircle className="w-4 h-4" />
              <span>Concluir e Guardar Parto</span>
            </button>
          </div>

        </form>

      </div>
    </div>
  );
};
