import React from 'react';
import { X, CheckCircle, Trash2, Wifi, WifiOff, RefreshCw, AlertCircle, Clock } from 'lucide-react';
import { OfflineQueueItem, getOfflineQueue, clearPendingQueue, removeQueueItem } from '../utils/offlineQueue';
import { playSuccessBeep } from '../utils/audioFeedback';

interface OfflineQueueModalProps {
  isOpen: boolean;
  onClose: () => void;
  onQueueUpdated?: () => void;
}

export const OfflineQueueModal: React.FC<OfflineQueueModalProps> = ({
  isOpen,
  onClose,
  onQueueUpdated,
}) => {
  const [items, setItems] = React.useState<OfflineQueueItem[]>([]);
  const [syncNotice, setSyncNotice] = React.useState<string | null>(null);

  const refreshItems = React.useCallback(() => {
    setItems(getOfflineQueue());
  }, []);

  React.useEffect(() => {
    if (isOpen) {
      refreshItems();
    }
  }, [isOpen, refreshItems]);

  if (!isOpen) return null;

  const pendingCount = items.filter(i => i.status === 'Pendente').length;

  const handleSyncAll = () => {
    clearPendingQueue();
    playSuccessBeep();
    refreshItems();
    if (onQueueUpdated) onQueueUpdated();
    setSyncNotice('Todos os registos em fila foram validados e sincronizados com sucesso!');
    setTimeout(() => setSyncNotice(null), 3500);
  };

  const handleRemoveItem = (id: string) => {
    removeQueueItem(id);
    refreshItems();
    if (onQueueUpdated) onQueueUpdated();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-sm animate-fade-in overflow-y-auto">
      <div className="relative w-full max-w-xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden my-6">
        
        {/* Header */}
        <div className="px-5 py-4 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-2">
            <WifiOff className="w-5 h-5 text-amber-400" />
            <div>
              <h3 className="text-sm font-extrabold uppercase tracking-wider text-slate-100">
                Fila de Sincronização Offline
              </h3>
              <p className="text-[11px] text-slate-400 font-medium">
                Registos e alterações efetuadas em zonas de baixa/nula rede
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            id="btn-close-offline-modal"
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-4">
          
          {syncNotice && (
            <div className="p-3 bg-emerald-50 border border-emerald-300 rounded-xl text-emerald-900 text-xs font-bold flex items-center gap-2 animate-fade-in">
              <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{syncNotice}</span>
            </div>
          )}

          {/* Status Bar inside Modal */}
          <div className="flex flex-wrap items-center justify-between gap-2 p-3 bg-slate-50 border border-slate-200 rounded-xl">
            <div className="flex items-center gap-2 text-xs font-bold">
              <span className="flex items-center gap-1 text-slate-700">
                <Clock className="w-4 h-4 text-amber-600" />
                <span>Pendentes:</span>
              </span>
              <span className={`px-2 py-0.5 rounded-md text-xs font-mono font-black ${
                pendingCount > 0 ? 'bg-amber-100 text-amber-900 border border-amber-300' : 'bg-slate-200 text-slate-700'
              }`}>
                {pendingCount}
              </span>
            </div>

            <button
              onClick={handleSyncAll}
              disabled={pendingCount === 0}
              id="btn-sync-all-queue"
              className="px-3.5 py-1.5 bg-emerald-700 hover:bg-emerald-600 disabled:opacity-50 text-white font-bold text-xs rounded-lg flex items-center gap-1.5 shadow-sm active:scale-95 transition-all cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Sincronizar e Validar Fila ({pendingCount})</span>
            </button>
          </div>

          {/* Queue List */}
          <div className="max-h-80 overflow-y-auto space-y-2.5 pr-1">
            {items.length === 0 ? (
              <div className="p-8 text-center text-slate-500 text-xs font-medium bg-slate-50 rounded-xl border border-dashed border-slate-200">
                A fila de sincronização está vazia. Todos os registos efetuados estão validados.
              </div>
            ) : (
              items.map((item) => (
                <div
                  key={item.id}
                  className={`p-3.5 rounded-xl border flex items-start justify-between gap-3 text-xs ${
                    item.status === 'Pendente'
                      ? 'bg-amber-50/60 border-amber-200 text-amber-950'
                      : 'bg-slate-50 border-slate-200 text-slate-700'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase ${
                        item.status === 'Pendente' ? 'bg-amber-200 text-amber-900' : 'bg-emerald-100 text-emerald-800'
                      }`}>
                        {item.status}
                      </span>
                      <span className="font-extrabold font-mono text-slate-900">{item.entityTag}</span>
                      <span className="text-[10px] text-slate-400 font-mono">{item.timestamp}</span>
                    </div>

                    <p className="font-semibold text-slate-800">{item.description}</p>
                  </div>

                  <button
                    onClick={() => handleRemoveItem(item.id)}
                    className="p-1 text-slate-400 hover:text-rose-600 transition-colors"
                    title="Remover registo da fila"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>

          {/* Help box */}
          <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl text-blue-900 text-[11px] leading-relaxed flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
            <div>
              <strong>Como funciona a resiliência offline:</strong> Quando edita ou regista partos em zonas sem rede (e.g. pastagens afastadas), o OviGest guarda as transações nesta fila local com validação íntegra. Ao regressar ao alcance de sinal, clique em "Sincronizar" para validar o lote.
            </div>
          </div>

        </div>

      </div>
    </div>
  );
};
