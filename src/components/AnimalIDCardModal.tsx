import React from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { X, QrCode, Shield, Calendar, Tag, Heart, Weight, Printer, Copy, Check, Info, FileText, Plus, Stethoscope } from 'lucide-react';
import { Matriz, Borrego } from '../types';
import { calculateGestation } from '../utils/gestation';
import { playSuccessBeep } from '../utils/audioFeedback';
import { addToOfflineQueue } from '../utils/offlineQueue';

interface AnimalIDCardModalProps {
  isOpen: boolean;
  onClose: () => void;
  ewe?: Matriz | null;
  lamb?: Borrego | null;
  onUpdateEweNotes?: (eweId: string, notes: string) => void;
  outdoorMode?: boolean;
}

export const CLINICAL_PRESETS = [
  { label: 'Mastite', icon: '🩹', color: 'bg-rose-50 text-rose-800 border-rose-200 hover:bg-rose-100' },
  { label: 'Claudicação', icon: '🦵', color: 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100' },
  { label: 'Desparasitada', icon: '💉', color: 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100' },
  { label: 'Pós-Parto', icon: '💊', color: 'bg-blue-50 text-blue-800 border-blue-200 hover:bg-blue-100' },
  { label: 'Suplementação', icon: '🌾', color: 'bg-yellow-50 text-yellow-800 border-yellow-200 hover:bg-yellow-100' },
  { label: 'Retenção Placentária', icon: '⚠️', color: 'bg-orange-50 text-orange-800 border-orange-200 hover:bg-orange-100' },
];

export const AnimalIDCardModal: React.FC<AnimalIDCardModalProps> = ({
  isOpen,
  onClose,
  ewe,
  lamb,
  onUpdateEweNotes,
  outdoorMode = false,
}) => {
  const [copied, setCopied] = React.useState(false);
  const [customNoteInput, setCustomNoteInput] = React.useState('');
  const [saveSuccessNotice, setSaveSuccessNotice] = React.useState<string | null>(null);

  if (!isOpen || (!ewe && !lamb)) return null;

  const isEwe = !!ewe;
  const tagOrCode = isEwe ? ewe.tagNumber : lamb?.code || lamb?.tagNumber || 'Sem código';
  
  // Construct direct link for QR Code
  const baseUrl = typeof window !== 'undefined' ? window.location.origin + window.location.pathname : 'https://ovigest.app';
  const qrParam = isEwe 
    ? `?type=ewe&tag=${encodeURIComponent(ewe.tagNumber)}`
    : `?type=lamb&code=${encodeURIComponent(lamb?.code || '')}&id=${encodeURIComponent(lamb?.id || '')}`;
  const fullQRUrl = `${baseUrl}${qrParam}`;

  const gestation = isEwe ? calculateGestation(ewe.matingDate) : null;

  const handleCopyLink = () => {
    navigator.clipboard.writeText(fullQRUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handlePrint = () => {
    window.print();
  };

  const handleAppendClinicalPreset = (presetLabel: string) => {
    if (!ewe || !onUpdateEweNotes) return;
    const nowStr = new Date().toLocaleDateString('pt-PT');
    const noteEntry = `[${nowStr}] ${presetLabel}`;
    const newNotes = ewe.notes ? `${ewe.notes} | ${noteEntry}` : noteEntry;

    onUpdateEweNotes(ewe.id, newNotes);
    addToOfflineQueue('NOTA_CLINICA', `Registo Clínico Rápido: ${presetLabel}`, ewe.tagNumber, { eweId: ewe.id, noteEntry });
    playSuccessBeep();

    setSaveSuccessNotice(`Nota clínica registada: "${presetLabel}"`);
    setTimeout(() => setSaveSuccessNotice(null), 3000);
  };

  const handleAddCustomNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ewe || !onUpdateEweNotes || !customNoteInput.trim()) return;
    const nowStr = new Date().toLocaleDateString('pt-PT');
    const noteEntry = `[${nowStr}] ${customNoteInput.trim()}`;
    const newNotes = ewe.notes ? `${ewe.notes} | ${noteEntry}` : noteEntry;

    onUpdateEweNotes(ewe.id, newNotes);
    addToOfflineQueue('NOTA_CLINICA', `Nota Personalizada: ${customNoteInput.trim()}`, ewe.tagNumber, { eweId: ewe.id, noteEntry });
    playSuccessBeep();

    setCustomNoteInput('');
    setSaveSuccessNotice('Nota guardada com sucesso!');
    setTimeout(() => setSaveSuccessNotice(null), 3000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-sm animate-fade-in overflow-y-auto">
      <div className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden my-6">
        
        {/* Modal Top Action Bar */}
        <div className="px-5 py-3.5 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-2">
            <QrCode className="w-5 h-5 text-emerald-400" />
            <span className="text-xs font-bold uppercase tracking-wider text-slate-200">
              Cartão de Identificação ID • QR Code
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              id="btn-print-id-card"
              className="p-1.5 text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-lg text-xs flex items-center gap-1 px-2.5 transition-all"
              title="Imprimir Cartão de Identificação"
            >
              <Printer className="w-3.5 h-3.5 text-amber-300" />
              <span className="hidden sm:inline font-semibold">Imprimir</span>
            </button>
            <button
              onClick={onClose}
              id="btn-close-id-card-modal"
              className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Identification Badge Container */}
        <div className="p-6 space-y-5 bg-gradient-to-b from-slate-50 to-white">
          
          {/* ID Card Visual Shell */}
          <div className="p-5 bg-white border-2 border-emerald-800/80 rounded-2xl shadow-md relative overflow-hidden">
            {/* Background Stamp */}
            <div className="absolute -right-6 -bottom-6 opacity-5 pointer-events-none">
              <Shield className="w-48 h-48 text-emerald-900" />
            </div>

            {/* Herdade Header Header */}
            <div className="flex items-center justify-between border-b border-slate-200 pb-3 mb-4">
              <div>
                <p className="text-[10px] font-black uppercase text-emerald-800 tracking-widest">
                  Herdade da Chaminé • OviGest
                </p>
                <h3 className="text-sm font-black text-slate-900 uppercase tracking-tight">
                  {isEwe ? 'Ficha de Matriz Ovina' : 'Ficha de Borrego / Cria'}
                </h3>
              </div>
              <span className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wide border ${
                isEwe
                  ? ewe?.status === 'Ativa' ? 'bg-emerald-100 text-emerald-800 border-emerald-300' : 'bg-rose-100 text-rose-800 border-rose-300'
                  : lamb?.status === 'Vivo' ? 'bg-emerald-100 text-emerald-800 border-emerald-300' : 'bg-rose-100 text-rose-800 border-rose-300'
              }`}>
                {isEwe ? ewe?.status : lamb?.status}
              </span>
            </div>

            {/* Main Content Layout: Details + QR Code */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">
              
              {/* Left Column: Key Details */}
              <div className="sm:col-span-2 space-y-2.5 text-xs text-slate-700">
                <div>
                  <p className="text-[10px] text-slate-500 uppercase font-bold">Identificador / Brinco</p>
                  <p className="text-xl font-black text-slate-900 font-mono tracking-tight flex items-center gap-2">
                    <Tag className="w-5 h-5 text-emerald-700" />
                    <span>{tagOrCode}</span>
                  </p>
                </div>

                {isEwe && ewe && (
                  <>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <p className="text-[10px] text-slate-500 uppercase font-bold">Raça</p>
                        <p className="font-bold text-slate-800">{ewe.breed || 'Merino Branco'}</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-slate-500 uppercase font-bold">Partos Registados</p>
                        <p className="font-bold text-slate-800">{ewe.totalBirthsRecorded || 0} partos</p>
                      </div>
                    </div>

                    {ewe.matingDate ? (
                      <div className="p-2.5 bg-amber-50 border border-amber-200 rounded-xl space-y-1">
                        <p className="text-[10px] font-extrabold text-amber-900 uppercase flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5 text-amber-700" />
                          <span>Cobrição & Gestação</span>
                        </p>
                        <p className="text-[11px] text-amber-950 font-bold">
                          Cobrição: {new Date(ewe.matingDate).toLocaleDateString('pt-PT')}
                        </p>
                        {gestation && (
                          <div className="space-y-1 pt-1">
                            <div className="w-full bg-amber-200/80 rounded-full h-2 overflow-hidden">
                              <div
                                className={`h-full ${gestation.barColorClass} transition-all duration-500`}
                                style={{ width: `${gestation.progressPercent}%` }}
                              />
                            </div>
                            <p className="text-[10px] font-bold text-amber-900">
                              {gestation.statusText}
                            </p>
                          </div>
                        )}
                      </div>
                    ) : (
                      <p className="text-[11px] text-slate-500 italic">Data de cobrição não registada</p>
                    )}
                  </>
                )}

                {!isEwe && lamb && (
                  <>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <p className="text-[10px] text-slate-500 uppercase font-bold">Sexo / Tipo Parto</p>
                        <p className="font-bold text-slate-800">{lamb.sex} ({lamb.birthType})</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-slate-500 uppercase font-bold">Data do Parto</p>
                        <p className="font-bold text-slate-800">
                          {new Date(lamb.birthDate).toLocaleDateString('pt-PT')} {lamb.birthTime && `(${lamb.birthTime})`}
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <p className="text-[10px] text-slate-500 uppercase font-bold flex items-center gap-1">
                          <Heart className="w-3 h-3 text-rose-600" />
                          <span>Mãe Biológica</span>
                        </p>
                        <p className="font-bold text-slate-900 font-mono">{lamb.biologicalMotherTag}</p>
                      </div>
                      {lamb.weightKg && (
                        <div>
                          <p className="text-[10px] text-slate-500 uppercase font-bold flex items-center gap-1">
                            <Weight className="w-3 h-3 text-emerald-600" />
                            <span>Peso Nasc.</span>
                          </p>
                          <p className="font-bold text-slate-900">{lamb.weightKg} kg</p>
                        </div>
                      )}
                    </div>

                    {lamb.isAdopted && lamb.adoptiveMotherTag && (
                      <div className="p-2 bg-purple-50 border border-purple-200 rounded-lg text-[11px] text-purple-900 font-semibold">
                        🍼 Amamentado por Mãe Adotiva: <span className="font-mono font-bold">{lamb.adoptiveMotherTag}</span>
                      </div>
                    )}
                  </>
                )}
              </div>

              {/* Right Column: Live QR Code Display */}
              <div className="flex flex-col items-center justify-center p-3 bg-slate-50 border border-slate-200 rounded-xl text-center">
                <div className="p-2 bg-white rounded-lg shadow-sm border border-slate-200 inline-block mb-1">
                  <QRCodeSVG
                    value={fullQRUrl}
                    size={110}
                    level="H"
                    includeMargin={false}
                  />
                </div>
                <p className="text-[9px] font-bold text-slate-500 uppercase tracking-widest mt-1">
                  Código QR de Campo
                </p>
              </div>

            </div>

            {/* Footer stamp inside card */}
            <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-400 font-mono">
              <span>SISTEMA OVIGEST RASTREABILIDADE</span>
              <span>HERDADE DA CHAMINÉ</span>
            </div>
          </div>

          {/* Quick Clinical Notes for Matriz */}
          {isEwe && ewe && onUpdateEweNotes && (
            <div className="p-4 bg-amber-50/70 border border-amber-200/90 rounded-2xl space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-black uppercase text-amber-950 flex items-center gap-1.5">
                  <Stethoscope className="w-4 h-4 text-amber-700" />
                  <span>Notas Rápidas Clínicas (1-Clique)</span>
                </h4>
                <span className="text-[10px] text-amber-800 font-semibold">Sem necessidade de escrever</span>
              </div>

              {saveSuccessNotice && (
                <div className="p-2 bg-emerald-100 border border-emerald-300 rounded-lg text-emerald-900 text-xs font-bold flex items-center gap-1.5 animate-fade-in">
                  <Check className="w-4 h-4 text-emerald-700" />
                  <span>{saveSuccessNotice}</span>
                </div>
              )}

              {/* Preset Buttons Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {CLINICAL_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    onClick={() => handleAppendClinicalPreset(preset.label)}
                    type="button"
                    className={`p-2 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 shadow-2xs transition-all active:scale-95 cursor-pointer ${preset.color}`}
                  >
                    <span>{preset.icon}</span>
                    <span>{preset.label}</span>
                  </button>
                ))}
              </div>

              {/* Existing notes list */}
              {ewe.notes && (
                <div className="p-2.5 bg-white border border-amber-200/80 rounded-xl text-xs space-y-1">
                  <p className="text-[10px] text-slate-500 uppercase font-bold flex items-center gap-1">
                    <FileText className="w-3 h-3 text-amber-700" /> Histórico de Notas da Matriz:
                  </p>
                  <p className="text-slate-800 font-medium whitespace-pre-wrap">{ewe.notes}</p>
                </div>
              )}

              {/* Custom note form */}
              <form onSubmit={handleAddCustomNote} className="flex gap-2 pt-1">
                <input
                  type="text"
                  placeholder="Ou escreva uma observação adicional..."
                  value={customNoteInput}
                  onChange={(e) => setCustomNoteInput(e.target.value)}
                  className="flex-1 px-3 py-1.5 bg-white border border-amber-300 rounded-xl text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
                <button
                  type="submit"
                  className="px-3 py-1.5 bg-amber-600 hover:bg-amber-500 text-white rounded-xl text-xs font-bold flex items-center gap-1 shrink-0 shadow-2xs"
                >
                  <Plus className="w-3.5 h-3.5" /> Adicionar
                </button>
              </form>
            </div>
          )}

          {/* Helper Instructions & Quick Copy Link */}
          <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl flex items-start gap-2.5 text-xs text-emerald-900">
            <Info className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
            <div className="space-y-1.5 w-full">
              <p className="text-xs font-semibold leading-tight">
                <strong>Leitura no Terreno:</strong> Ao apontar a câmara do telemóvel a este QR Code, o sistema abre diretamente a ficha individual do animal.
              </p>
              <div className="flex items-center gap-2">
                <button
                  onClick={handleCopyLink}
                  id="btn-copy-qr-link"
                  className="px-2.5 py-1 bg-emerald-700 hover:bg-emerald-600 text-white rounded-md text-[11px] font-bold flex items-center gap-1 active:scale-95 transition-all"
                >
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'Link Copiado!' : 'Copiar Link Directo'}</span>
                </button>
              </div>
            </div>
          </div>

        </div>

      </div>
    </div>
  );
};
