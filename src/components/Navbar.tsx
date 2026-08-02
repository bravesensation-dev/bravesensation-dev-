import React from 'react';
import { PlusCircle, Camera, Sun, Moon, FileSpreadsheet, UserCheck, Volume2, VolumeX, WifiOff, Smartphone } from 'lucide-react';
import { isSoundEnabled, setSoundEnabled, playSuccessBeep } from '../utils/audioFeedback';

interface NavbarProps {
  onOpenBirthModal: () => void;
  onOpenScanner: () => void;
  onOpenExportModal: () => void;
  onOpenOfflineQueue?: () => void;
  onOpenInstallModal?: () => void;
  pendingSyncCount?: number;
  onResetData: () => void;
  outdoorMode: boolean;
  setOutdoorMode: (mode: boolean) => void;
  activeTab: 'dashboard' | 'lambs' | 'ewes' | 'batches' | 'calendar' | 'adoptions';
  setActiveTab: (tab: 'dashboard' | 'lambs' | 'ewes' | 'batches' | 'calendar' | 'adoptions') => void;
  season: string;
}

export const Navbar: React.FC<NavbarProps> = ({
  onOpenBirthModal,
  onOpenScanner,
  onOpenExportModal,
  onOpenOfflineQueue,
  onOpenInstallModal,
  pendingSyncCount = 0,
  onResetData,
  outdoorMode,
  setOutdoorMode,
  activeTab,
  setActiveTab,
  season,
}) => {
  const [soundActive, setSoundActive] = React.useState(isSoundEnabled());

  const toggleSound = () => {
    const nextState = !soundActive;
    setSoundEnabled(nextState);
    setSoundActive(nextState);
    if (nextState) {
      playSuccessBeep();
    }
  };
  return (
    <header className={`${outdoorMode ? 'bg-amber-950 text-yellow-300 border-b-4 border-yellow-500' : 'bg-emerald-900 text-white border-b border-emerald-800'} transition-colors shadow-md sticky top-0 z-30`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          
          {/* Brand Logo & Season */}
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className={`p-2.5 rounded-xl ${outdoorMode ? 'bg-yellow-500 text-black' : 'bg-emerald-800 text-white'} font-black text-2xl shadow-sm border border-emerald-700/50 flex items-center justify-center`}>
                🐑
              </div>
              <div>
                <h1 className="text-xl sm:text-2xl font-bold tracking-tight flex items-center gap-2">
                  <span>OviGest</span>
                  <span className={`text-[10px] sm:text-xs px-2.5 py-0.5 rounded-full font-semibold uppercase tracking-wider ${outdoorMode ? 'bg-yellow-400 text-black' : 'bg-emerald-800 text-emerald-200 border border-emerald-700'}`}>
                    <span style={{ fontFamily: "'Segoe Script', 'Comic Sans MS', cursive" }} className="normal-case font-bold text-amber-300">by MaClaudi</span>
                  </span>
                </h1>
                <p className={`text-xs ${outdoorMode ? 'text-yellow-200' : 'text-emerald-200/90'} font-medium`}>
                  Herdade da Chaminé • Gestão de Rebanho (&gt;1000 Matrizes)
                </p>
              </div>
            </div>

            {/* Operator Info (Desktop) */}
            <div className="hidden lg:flex items-center gap-3 px-4 border-l border-emerald-700/50">
              <div className="text-right">
                <p className="text-[10px] text-emerald-300 uppercase font-semibold">Operador</p>
                <p className="text-xs font-bold text-white flex items-center gap-1">
                  <UserCheck className="w-3.5 h-3.5 text-emerald-300" />
                  Eng.º Agrónomo
                </p>
              </div>
            </div>

            {/* Quick Mobile Action Buttons */}
            <div className="flex md:hidden items-center gap-1.5">
              <button
                onClick={onOpenScanner}
                id="btn-quick-scan-mobile"
                title="Fotografar Brinco (OCR)"
                className="p-2 bg-amber-400 text-slate-950 font-bold rounded-lg shadow-sm hover:bg-amber-300 active:scale-95 transition-all flex items-center justify-center text-sm"
              >
                <Camera className="w-5 h-5 text-slate-900" />
              </button>
              <button
                onClick={onOpenBirthModal}
                id="btn-quick-birth-mobile"
                className="px-3 py-2 bg-emerald-600 text-white font-bold rounded-lg shadow-sm hover:bg-emerald-500 active:scale-95 transition-all text-xs flex items-center gap-1"
              >
                <PlusCircle className="w-4 h-4" />
                Parto
              </button>
            </div>
          </div>

          {/* Desktop & Tablet Header Actions Row */}
          <div className="hidden md:flex items-center justify-end gap-2 py-1">
            
            {/* Quick Action Buttons */}
            <div className="flex items-center gap-2">
              <button
                onClick={onOpenScanner}
                id="btn-ocr-camera-desktop"
                className={`px-3.5 py-2 font-bold rounded-xl shadow-sm hover:brightness-105 active:scale-95 transition-all flex items-center gap-2 text-xs text-slate-900 ${
                  outdoorMode ? 'bg-yellow-400 hover:bg-yellow-300 ring-2 ring-yellow-200' : 'bg-emerald-100 text-emerald-950 hover:bg-white'
                }`}
              >
                <Camera className="w-4 h-4 text-emerald-800" />
                <span>Ler Brinco (Câmara OCR)</span>
              </button>

              <button
                onClick={onOpenBirthModal}
                id="btn-register-birth-main"
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-black rounded-xl shadow-sm active:scale-95 transition-all flex items-center gap-2 text-xs ring-1 ring-emerald-400/40"
              >
                <PlusCircle className="w-4 h-4" />
                <span>Registar Novo Parto</span>
              </button>
            </div>

            {/* Tools & Utility Buttons */}
            <div className="flex items-center gap-1.5 pl-2 border-l border-emerald-700/50">
              {/* Sound Feedback Toggle Button */}
              <button
                onClick={toggleSound}
                id="btn-toggle-sound-feedback"
                title={soundActive ? "Som de Confirmação Ativado (Clique para silenciar)" : "Som Desativado (Clique para ativar)"}
                className={`p-2 rounded-lg text-xs font-bold flex items-center gap-1 transition-all ${
                  soundActive
                    ? 'bg-emerald-800 text-emerald-200 hover:bg-emerald-700 ring-1 ring-emerald-500/40'
                    : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
                }`}
              >
                {soundActive ? <Volume2 className="w-4 h-4 text-emerald-300" /> : <VolumeX className="w-4 h-4 text-slate-400" />}
                <span className="hidden xl:inline">{soundActive ? "Som On" : "Mute"}</span>
              </button>

              {/* Offline Sync Queue Button */}
              {onOpenOfflineQueue && (
                <button
                  onClick={onOpenOfflineQueue}
                  id="btn-open-offline-queue-nav"
                  title="Fila de Sincronização Offline em Campo"
                  className={`relative p-2 rounded-lg text-xs font-bold flex items-center gap-1 transition-all ${
                    pendingSyncCount > 0
                      ? 'bg-amber-500 text-amber-950 font-black animate-pulse shadow-md'
                      : 'bg-emerald-800 text-emerald-100 hover:bg-emerald-700'
                  }`}
                >
                  <WifiOff className="w-4 h-4" />
                  <span className="hidden lg:inline">Fila Offline</span>
                  {pendingSyncCount > 0 && (
                    <span className="ml-0.5 px-1.5 py-0.2 bg-rose-600 text-white text-[10px] font-black rounded-full shadow-xs">
                      {pendingSyncCount}
                    </span>
                  )}
                </button>
              )}

              <button
                onClick={() => setOutdoorMode(!outdoorMode)}
                id="btn-toggle-outdoor-mode"
                title={outdoorMode ? "Desativar Modo Sol Intenso" : "Modo Campo / Sol Intenso"}
                className={`p-2 rounded-lg font-semibold text-xs flex items-center gap-1 transition-all ${
                  outdoorMode ? 'bg-yellow-500 text-black font-extrabold' : 'bg-emerald-800 text-emerald-100 hover:bg-emerald-700'
                }`}
              >
                {outdoorMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                <span className="hidden lg:inline">{outdoorMode ? "Modo Sol Ativo" : "Modo Campo"}</span>
              </button>

              {/* Install App / PWA Button */}
              {onOpenInstallModal && (
                <button
                  onClick={onOpenInstallModal}
                  id="btn-open-install-pwa-nav"
                  title="Instalar App OviGest no Telemóvel"
                  className="px-3 py-2 bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 font-black rounded-lg text-xs flex items-center gap-1.5 shadow-sm active:scale-95 transition-all"
                >
                  <Smartphone className="w-4 h-4 text-slate-900" />
                  <span>Instalar App</span>
                </button>
              )}

              <button
                onClick={onOpenExportModal}
                id="btn-export-data"
                title="Exportar / Importar Ficheiros CSV"
                className="px-3 py-2 bg-emerald-800 hover:bg-emerald-700 text-emerald-100 font-bold rounded-lg text-xs flex items-center gap-1.5 border border-emerald-700 shadow-2xs"
              >
                <FileSpreadsheet className="w-4 h-4 text-emerald-300" />
                <span>Exportar / Importar CSV</span>
              </button>
            </div>

          </div>

          {/* Dedicated Mobile Utility Toolbar (Visible explicitly on phones) */}
          <div className="flex md:hidden flex-wrap items-center justify-between gap-1.5 pt-2 pb-1 border-t border-emerald-800/80 mt-1">
            {onOpenInstallModal && (
              <button
                onClick={onOpenInstallModal}
                id="btn-open-install-pwa-mobile"
                title="Instalar App no Telemóvel"
                className="py-1.5 px-2.5 bg-amber-400 hover:bg-amber-300 active:scale-95 text-slate-950 font-black rounded-xl text-xs flex items-center justify-center gap-1 shadow-xs transition-all cursor-pointer"
              >
                <Smartphone className="w-3.5 h-3.5 text-slate-950 shrink-0" />
                <span>Instalar App</span>
              </button>
            )}

            <button
              onClick={onOpenExportModal}
              id="btn-export-data-mobile"
              title="Exportar / Importar Ficheiros CSV"
              className="flex-1 min-w-[100px] py-1.5 px-2.5 bg-emerald-800 hover:bg-emerald-700 active:scale-95 text-emerald-100 font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 border border-emerald-700/80 shadow-2xs transition-all cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4 text-amber-300 shrink-0" />
              <span className="whitespace-nowrap">CSV</span>
            </button>

            <button
              onClick={() => setOutdoorMode(!outdoorMode)}
              id="btn-toggle-outdoor-mode-mobile"
              title={outdoorMode ? "Desativar Modo Sol Intenso" : "Modo Campo / Sol Intenso"}
              className={`py-1.5 px-2.5 rounded-xl font-bold text-xs flex items-center justify-center gap-1 transition-all cursor-pointer ${
                outdoorMode ? 'bg-yellow-400 text-black font-extrabold' : 'bg-emerald-800 text-emerald-100 border border-emerald-700/80'
              }`}
            >
              {outdoorMode ? <Sun className="w-3.5 h-3.5 text-black shrink-0" /> : <Moon className="w-3.5 h-3.5 text-emerald-300 shrink-0" />}
              <span>{outdoorMode ? "Sol" : "Campo"}</span>
            </button>

            <button
              onClick={toggleSound}
              id="btn-toggle-sound-mobile"
              title={soundActive ? "Som Ativado" : "Som Desativado"}
              className={`p-1.5 rounded-xl text-xs font-bold flex items-center justify-center transition-all cursor-pointer ${
                soundActive ? 'bg-emerald-800 text-emerald-200 border border-emerald-700/80' : 'bg-slate-800 text-slate-400'
              }`}
            >
              {soundActive ? <Volume2 className="w-4 h-4 text-emerald-300 shrink-0" /> : <VolumeX className="w-4 h-4 text-slate-400 shrink-0" />}
            </button>

            {onOpenOfflineQueue && (
              <button
                onClick={onOpenOfflineQueue}
                id="btn-open-offline-queue-mobile"
                title="Fila Offline"
                className={`p-1.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1 transition-all cursor-pointer ${
                  pendingSyncCount > 0 ? 'bg-amber-500 text-amber-950 font-black animate-pulse' : 'bg-emerald-800 text-emerald-100 border border-emerald-700/80'
                }`}
              >
                <WifiOff className="w-4 h-4 shrink-0" />
                {pendingSyncCount > 0 && (
                  <span className="px-1 bg-rose-600 text-white text-[10px] font-black rounded-full">
                    {pendingSyncCount}
                  </span>
                )}
              </button>
            )}
          </div>
        </div>

        {/* Navigation Tabs */}
        <nav className="flex items-center space-x-2 mt-2 pt-2 border-t border-emerald-800/60 overflow-x-auto no-scrollbar text-xs font-bold">
          <button
            onClick={() => setActiveTab('dashboard')}
            id="tab-nav-dashboard"
            className={`px-4 py-2 rounded-lg transition-all whitespace-nowrap flex items-center gap-2 ${
              activeTab === 'dashboard'
                ? outdoorMode
                  ? 'bg-yellow-400 text-slate-950 font-black shadow-sm'
                  : 'bg-white text-emerald-900 font-black shadow-sm'
                : outdoorMode
                ? 'text-yellow-200 hover:bg-amber-900'
                : 'text-emerald-100 hover:bg-emerald-800/60'
            }`}
          >
            📊 Dashboard
          </button>

          <button
            onClick={() => setActiveTab('lambs')}
            id="tab-nav-lambs"
            className={`px-4 py-2 rounded-lg transition-all whitespace-nowrap flex items-center gap-2 ${
              activeTab === 'lambs'
                ? outdoorMode
                  ? 'bg-yellow-400 text-slate-950 font-black shadow-sm'
                  : 'bg-white text-emerald-900 font-black shadow-sm'
                : outdoorMode
                ? 'text-yellow-200 hover:bg-amber-900'
                : 'text-emerald-100 hover:bg-emerald-800/60'
            }`}
          >
            🐑 Registo de Borregos
          </button>

          <button
            onClick={() => setActiveTab('ewes')}
            id="tab-nav-ewes"
            className={`px-4 py-2 rounded-lg transition-all whitespace-nowrap flex items-center gap-2 ${
              activeTab === 'ewes'
                ? outdoorMode
                  ? 'bg-yellow-400 text-slate-950 font-black shadow-sm'
                  : 'bg-white text-emerald-900 font-black shadow-sm'
                : outdoorMode
                ? 'text-yellow-200 hover:bg-amber-900'
                : 'text-emerald-100 hover:bg-emerald-800/60'
            }`}
          >
            🏷️ Matrizes (Mães)
          </button>

          <button
            onClick={() => setActiveTab('batches')}
            id="tab-nav-batches"
            className={`px-4 py-2 rounded-lg transition-all whitespace-nowrap flex items-center gap-2 ${
              activeTab === 'batches'
                ? outdoorMode
                  ? 'bg-yellow-400 text-slate-950 font-black shadow-sm'
                  : 'bg-white text-emerald-900 font-black shadow-sm'
                : outdoorMode
                ? 'text-yellow-200 hover:bg-amber-900'
                : 'text-emerald-100 hover:bg-emerald-800/60'
            }`}
          >
            🌾 Lotes & Pastagens
          </button>

          <button
            onClick={() => setActiveTab('calendar')}
            id="tab-nav-calendar"
            className={`px-4 py-2 rounded-lg transition-all whitespace-nowrap flex items-center gap-2 ${
              activeTab === 'calendar'
                ? outdoorMode
                  ? 'bg-yellow-400 text-slate-950 font-black shadow-sm'
                  : 'bg-white text-emerald-900 font-black shadow-sm'
                : outdoorMode
                ? 'text-yellow-200 hover:bg-amber-900'
                : 'text-emerald-100 hover:bg-emerald-800/60'
            }`}
          >
            📅 Previsão de Partos
          </button>

          <button
            onClick={() => setActiveTab('adoptions')}
            id="tab-nav-adoptions"
            className={`px-4 py-2 rounded-lg transition-all whitespace-nowrap flex items-center gap-2 ${
              activeTab === 'adoptions'
                ? outdoorMode
                  ? 'bg-yellow-400 text-slate-950 font-black shadow-sm'
                  : 'bg-white text-emerald-900 font-black shadow-sm'
                : outdoorMode
                ? 'text-yellow-200 hover:bg-amber-900'
                : 'text-emerald-100 hover:bg-emerald-800/60'
            }`}
          >
            🍼 Maternidade & Adoções
          </button>
        </nav>

      </div>
    </header>
  );
};
