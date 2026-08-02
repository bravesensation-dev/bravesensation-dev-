import React, { useState, useEffect } from 'react';
import { X, Smartphone, Download, Share2, Check, ExternalLink, QrCode, Sparkles, Apple } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';

interface InstallPwaModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const InstallPwaModal: React.FC<InstallPwaModalProps> = ({ isOpen, onClose }) => {
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [isInstalled, setIsInstalled] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<'android' | 'ios' | 'qr'>('android');
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    // Check if app is already running in standalone mode (installed as PWA)
    if (window.matchMedia('(display-mode: standalone)').matches || (window.navigator as any).standalone) {
      setIsInstalled(true);
    }

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
  }, []);

  if (!isOpen) return null;

  const currentUrl = window.location.href;

  const handleInstallClick = async () => {
    if (!deferredPrompt) {
      alert("Aviso: O seu navegador não suporta a instalação direta automática. Siga as instruções abaixo para adicionar manualmente ao Ecrã Principal.");
      return;
    }

    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setIsInstalled(true);
    }
    setDeferredPrompt(null);
  };

  const handleCopyLink = () => {
    navigator.clipboard.writeText(currentUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fadeIn">
      <div className="relative w-full max-w-lg bg-slate-900 border border-emerald-500/30 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="p-5 bg-gradient-to-r from-emerald-900 via-slate-900 to-emerald-950 border-b border-emerald-800/60 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 bg-emerald-600 rounded-2xl flex items-center justify-center text-white text-2xl shadow-md border border-emerald-400/30">
              📱
            </div>
            <div>
              <h2 className="text-lg font-black text-white flex items-center gap-2">
                Instalar no Telemóvel
                <span className="px-2 py-0.5 bg-emerald-500/20 text-emerald-300 text-[10px] font-bold uppercase rounded-full border border-emerald-500/30">
                  App PWA
                </span>
              </h2>
              <p className="text-xs text-emerald-200/80 font-medium">
                Aceda rapidamente no ecrã principal sem depender de app stores
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white bg-slate-800/80 hover:bg-slate-700 rounded-xl transition-all"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-6">

          {/* Quick Action Box */}
          {isInstalled ? (
            <div className="p-4 bg-emerald-950/60 border border-emerald-500/40 rounded-2xl flex items-center gap-3">
              <div className="w-10 h-10 bg-emerald-500 text-slate-950 rounded-xl flex items-center justify-center font-bold text-xl shrink-0">
                ✓
              </div>
              <div>
                <p className="text-sm font-bold text-emerald-200">Aplicação Já Instalada!</p>
                <p className="text-xs text-slate-300">
                  O OviGest já está a funcionar como aplicação instalada neste dispositivo.
                </p>
              </div>
            </div>
          ) : (
            deferredPrompt && (
              <div className="p-4 bg-gradient-to-r from-emerald-600 to-emerald-700 rounded-2xl shadow-lg border border-emerald-400/40 text-white flex flex-col sm:flex-row items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <Download className="w-8 h-8 text-amber-300 shrink-0 animate-bounce" />
                  <div>
                    <p className="text-sm font-black">Instalação Automática Disponível</p>
                    <p className="text-xs text-emerald-100">Clique para instalar diretamente com 1 clique</p>
                  </div>
                </div>
                <button
                  onClick={handleInstallClick}
                  className="w-full sm:w-auto px-5 py-2.5 bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs rounded-xl shadow-md active:scale-95 transition-all whitespace-nowrap flex items-center justify-center gap-2"
                >
                  <Sparkles className="w-4 h-4 fill-slate-950" />
                  Instalar Agora
                </button>
              </div>
            )
          )}

          {/* Device Tabs */}
          <div className="flex bg-slate-950 p-1 rounded-2xl border border-slate-800 text-xs font-bold">
            <button
              onClick={() => setActiveTab('android')}
              className={`flex-1 py-2.5 rounded-xl transition-all flex items-center justify-center gap-2 ${
                activeTab === 'android' ? 'bg-emerald-600 text-white shadow-md' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Smartphone className="w-4 h-4" />
              Android (Chrome)
            </button>
            <button
              onClick={() => setActiveTab('ios')}
              className={`flex-1 py-2.5 rounded-xl transition-all flex items-center justify-center gap-2 ${
                activeTab === 'ios' ? 'bg-emerald-600 text-white shadow-md' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Apple className="w-4 h-4" />
              iPhone / iPad (Safari)
            </button>
            <button
              onClick={() => setActiveTab('qr')}
              className={`flex-1 py-2.5 rounded-xl transition-all flex items-center justify-center gap-2 ${
                activeTab === 'qr' ? 'bg-emerald-600 text-white shadow-md' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <QrCode className="w-4 h-4" />
              Código QR
            </button>
          </div>

          {/* Android Instructions */}
          {activeTab === 'android' && (
            <div className="space-y-3 bg-slate-950/60 p-4 rounded-2xl border border-slate-800 text-xs">
              <h3 className="font-bold text-slate-200 text-sm flex items-center gap-2">
                <span className="w-5 h-5 bg-emerald-500/20 text-emerald-400 rounded-full flex items-center justify-center font-mono text-xs">1</span>
                Instruções para Android (Google Chrome)
              </h3>
              <ol className="space-y-2.5 text-slate-300 pl-2">
                <li className="flex items-start gap-2">
                  <span className="font-bold text-emerald-400">•</span>
                  <span>Abra o link desta aplicação no navegador <strong>Google Chrome</strong> do telemóvel.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="font-bold text-emerald-400">•</span>
                  <span>Toque nos <strong>3 pontos verticais (⋮)</strong> no canto superior direito do Chrome.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="font-bold text-emerald-400">•</span>
                  <span>Selecione a opção <strong>"Instalar aplicação"</strong> ou <strong>"Adicionar ao Ecrã Principal"</strong>.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="font-bold text-emerald-400">•</span>
                  <span>Confirme a instalação. O ícone do <strong>OviGest 🐑</strong> aparecerá na lista de apps do seu telemóvel!</span>
                </li>
              </ol>
            </div>
          )}

          {/* iOS / iPhone Instructions */}
          {activeTab === 'ios' && (
            <div className="space-y-3 bg-slate-950/60 p-4 rounded-2xl border border-slate-800 text-xs">
              <h3 className="font-bold text-slate-200 text-sm flex items-center gap-2">
                <span className="w-5 h-5 bg-emerald-500/20 text-emerald-400 rounded-full flex items-center justify-center font-mono text-xs">2</span>
                Instruções para iPhone / iPad (Safari)
              </h3>
              <ol className="space-y-2.5 text-slate-300 pl-2">
                <li className="flex items-start gap-2">
                  <span className="font-bold text-emerald-400">•</span>
                  <span>Abra esta página obrigatoriamente no <strong>Safari</strong> do iPhone.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="font-bold text-emerald-400">•</span>
                  <span>Toque no botão de <strong>Partilhar <Share2 className="w-3.5 h-3.5 inline text-blue-400 mx-0.5" /></strong> na barra inferior do Safari.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="font-bold text-emerald-400">•</span>
                  <span>Deslize pelas opções e clique em <strong>"Adicionar ao Ecrã Principal" (Add to Home Screen)</strong>.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="font-bold text-emerald-400">•</span>
                  <span>Toque em <strong>"Adicionar"</strong>. O ícone da aplicação fica guardado no iPhone como uma App nativa!</span>
                </li>
              </ol>
            </div>
          )}

          {/* QR Code Tab */}
          {activeTab === 'qr' && (
            <div className="flex flex-col items-center justify-center p-4 bg-slate-950/60 rounded-2xl border border-slate-800 text-center space-y-4">
              <div className="p-3 bg-white rounded-2xl shadow-xl inline-block border-2 border-emerald-500">
                <QRCodeSVG value={currentUrl} size={180} level="M" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-200">Digitalize com a Câmara do Telemóvel</p>
                <p className="text-[11px] text-slate-400 max-w-xs mt-0.5">
                  Aponte a câmara do telemóvel para este código QR para abrir a aplicação e instalá-la no seu dispositivo.
                </p>
              </div>
            </div>
          )}

          {/* Copy Link Section */}
          <div className="p-3.5 bg-slate-950 rounded-2xl border border-slate-800 flex items-center justify-between gap-2">
            <div className="truncate text-xs font-mono text-slate-400 px-2">
              {currentUrl}
            </div>
            <button
              onClick={handleCopyLink}
              className={`px-3 py-2 rounded-xl text-xs font-bold shrink-0 transition-all flex items-center gap-1.5 ${
                copiedLink ? 'bg-emerald-600 text-white' : 'bg-slate-800 hover:bg-slate-700 text-slate-200'
              }`}
            >
              {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Share2 className="w-3.5 h-3.5" />}
              <span>{copiedLink ? 'Copiado!' : 'Copiar Link'}</span>
            </button>
          </div>

        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-950/80 border-t border-slate-800/80 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs rounded-xl transition-all"
          >
            Fechar
          </button>
        </div>

      </div>
    </div>
  );
};
