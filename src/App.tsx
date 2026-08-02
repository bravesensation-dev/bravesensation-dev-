import React, { useState, useEffect } from 'react';
import {
  Matriz,
  Borrego,
  AdoptionRecord,
  SeasonStats
} from './types';
import {
  getStoredEwes,
  saveEwes,
  getStoredLambs,
  saveLambs,
  getStoredAdoptions,
  saveAdoptions,
  calculateSeasonStats,
  resetToSampleData,
  clearAllDataToZero,
  forceManualBackup,
  getLastBackupTime
} from './utils/storage';
import { generateBirthReportPDF, generateBirthReportExcel } from './utils/reportExport';
import { getEwesWithMortalityWarnings } from './utils/eweHealth';
import { INITIAL_SEASON } from './data/initialData';

import { Navbar } from './components/Navbar';
import { Dashboard } from './components/Dashboard';
import { LambsList } from './components/LambsList';
import { EwesList } from './components/EwesList';
import { BirthRegistrationModal } from './components/BirthRegistrationModal';
import { TagScannerModal } from './components/TagScannerModal';
import { AdoptionModal } from './components/AdoptionModal';
import { MortalityModal } from './components/MortalityModal';
import { ExportImportModal } from './components/ExportImportModal';
import { AnimalIDCardModal } from './components/AnimalIDCardModal';
import { OfflineQueueModal } from './components/OfflineQueueModal';
import { InstallPwaModal } from './components/InstallPwaModal';
import { BatchesView } from './components/BatchesView';
import { GestationCalendarView } from './components/GestationCalendarView';
import { getOfflineQueue, addToOfflineQueue } from './utils/offlineQueue';
import { playSuccessBeep } from './utils/audioFeedback';

export default function App() {
  const [ewes, setEwes] = useState<Matriz[]>(() => getStoredEwes());
  const [lambs, setLambs] = useState<Borrego[]>(() => getStoredLambs());
  const [adoptions, setAdoptions] = useState<AdoptionRecord[]>(() => getStoredAdoptions());
  
  const [activeTab, setActiveTab] = useState<'dashboard' | 'lambs' | 'ewes' | 'batches' | 'calendar' | 'adoptions'>('dashboard');
  const [outdoorMode, setOutdoorMode] = useState(false);

  // Modals state
  const [isBirthModalOpen, setIsBirthModalOpen] = useState(false);
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [isAdoptionModalOpen, setIsAdoptionModalOpen] = useState(false);
  const [isMortalityModalOpen, setIsMortalityModalOpen] = useState(false);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [isOfflineQueueOpen, setIsOfflineQueueOpen] = useState(false);
  const [isInstallModalOpen, setIsInstallModalOpen] = useState(false);
  const [pendingSyncCount, setPendingSyncCount] = useState<number>(() => getOfflineQueue().length);
  const [selectedIDCardAnimal, setSelectedIDCardAnimal] = useState<{ ewe?: Matriz | null; lamb?: Borrego | null } | null>(null);

  // Sync offline queue count
  const refreshOfflineQueueCount = () => {
    setPendingSyncCount(getOfflineQueue().length);
  };

  useEffect(() => {
    const interval = setInterval(refreshOfflineQueueCount, 3000);
    return () => clearInterval(interval);
  }, []);

  // Auto-detect QR link scan on initial load or popstate
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const type = params.get('type');
    const tag = params.get('tag');
    const code = params.get('code');
    const id = params.get('id');

    if (type === 'ewe' && tag) {
      const foundEwe = ewes.find(e => e.tagNumber.toLowerCase() === tag.toLowerCase());
      if (foundEwe) {
        setActiveTab('ewes');
        setSelectedIDCardAnimal({ ewe: foundEwe });
      }
    } else if (type === 'lamb') {
      const foundLamb = lambs.find(l => 
        (id && l.id === id) || 
        (code && l.code.toLowerCase() === code.toLowerCase()) || 
        (tag && l.tagNumber && l.tagNumber.toLowerCase() === tag.toLowerCase())
      );
      if (foundLamb) {
        setActiveTab('lambs');
        setSelectedIDCardAnimal({ lamb: foundLamb });
      }
    }
  }, []);

  // Selected entities for actions
  const [selectedLambForAction, setSelectedLambForAction] = useState<Borrego | null>(null);
  const [scannedTagTarget, setScannedTagTarget] = useState<'birth' | 'adoption'>('birth');
  const [suggestedMotherTag, setSuggestedMotherTag] = useState<string>('');
  const [suggestedAdoptiveTag, setSuggestedAdoptiveTag] = useState<string>('');

  // Auto save when state updates
  useEffect(() => {
    saveEwes(ewes);
  }, [ewes]);

  useEffect(() => {
    saveLambs(lambs);
  }, [lambs]);

  useEffect(() => {
    saveAdoptions(adoptions);
  }, [adoptions]);

  const stats: SeasonStats = calculateSeasonStats(lambs, ewes);

  // Unique mother tags list for autocomplete
  const existingMotherTags = Array.from(new Set(ewes.map(e => e.tagNumber)));

  // Handlers
  const handleOpenScannerForBirth = () => {
    setScannedTagTarget('birth');
    setIsScannerOpen(true);
  };

  const handleOpenScannerForAdoption = () => {
    setScannedTagTarget('adoption');
    setIsScannerOpen(true);
  };

  const handleTagDetectedByCamera = (tagNumber: string) => {
    const cleanTag = tagNumber.trim().toUpperCase();
    
    // Auto add mother ewe if not in list
    if (!ewes.some(e => e.tagNumber === cleanTag)) {
      const newEwe: Matriz = {
        id: `ewe-${Date.now()}`,
        tagNumber: cleanTag,
        status: 'Ativa',
        breed: 'Merino Branco',
        totalBirthsRecorded: 1,
        createdAt: new Date().toISOString().split('T')[0]
      };
      setEwes(prev => [newEwe, ...prev]);
    }

    if (scannedTagTarget === 'birth') {
      setSuggestedMotherTag(cleanTag);
      setIsBirthModalOpen(true);
    } else {
      setSuggestedAdoptiveTag(cleanTag);
      setIsAdoptionModalOpen(true);
    }
  };

  const handleSaveNewBirths = (newLambs: Omit<Borrego, 'id'>[], motherTag: string) => {
    const createdWithIds: Borrego[] = newLambs.map((nl, index) => ({
      ...nl,
      id: `lamb-${Date.now()}-${index}`,
    }));

    setLambs(prev => [...createdWithIds, ...prev]);

    // Update or add mother ewe in matrizes list
    setEwes(prev => {
      const exists = prev.find(e => e.tagNumber === motherTag);
      if (exists) {
        return prev.map(e =>
          e.tagNumber === motherTag
            ? { ...e, totalBirthsRecorded: (e.totalBirthsRecorded || 0) + newLambs.length }
            : e
        );
      } else {
        const newEwe: Matriz = {
          id: `ewe-${Date.now()}`,
          tagNumber: motherTag,
          status: 'Ativa',
          breed: 'Merino Branco',
          totalBirthsRecorded: newLambs.length,
          createdAt: new Date().toISOString().split('T')[0]
        };
        return [newEwe, ...prev];
      }
    });

    setSuggestedMotherTag('');
  };

  const handleConfirmAdoption = (
    lambId: string,
    adoptiveMotherTag: string,
    reason: string,
    markBioMotherDead: boolean
  ) => {
    const lamb = lambs.find(l => l.id === lambId);
    if (!lamb) return;

    // Update lamb with adoptive mother
    setLambs(prev =>
      prev.map(l =>
        l.id === lambId
          ? {
              ...l,
              isAdopted: true,
              adoptiveMotherTag,
              notes: `${l.notes ? l.notes + ' | ' : ''}Adotado por ${adoptiveMotherTag} (${reason})`
            }
          : l
      )
    );

    // Create adoption record
    const newAdoptionRecord: AdoptionRecord = {
      id: `adop-${Date.now()}`,
      lambId,
      lambOrderNumber: lamb.orderNumber,
      biologicalMotherTag: lamb.biologicalMotherTag,
      adoptiveMotherTag,
      reason,
      date: new Date().toISOString().split('T')[0],
    };
    setAdoptions(prev => [newAdoptionRecord, ...prev]);

    // Ensure adoptive ewe exists
    setEwes(prev => {
      const adoptiveExists = prev.some(e => e.tagNumber === adoptiveMotherTag);
      let updated = prev;
      if (!adoptiveExists) {
        const newEwe: Matriz = {
          id: `ewe-${Date.now()}`,
          tagNumber: adoptiveMotherTag,
          status: 'Ativa',
          breed: 'Merino Branco',
          totalBirthsRecorded: 0,
          createdAt: new Date().toISOString().split('T')[0]
        };
        updated = [newEwe, ...prev];
      }

      if (markBioMotherDead && lamb.biologicalMotherTag) {
        updated = updated.map(e =>
          e.tagNumber === lamb.biologicalMotherTag
            ? {
                ...e,
                status: 'Morta',
                deathDate: new Date().toISOString().split('T')[0],
                deathReason: `Óbito pós-parto (${reason})`
              }
            : e
        );
      }

      return updated;
    });

    setSelectedLambForAction(null);
    setSuggestedAdoptiveTag('');
  };

  const handleConfirmMortality = (lambId: string, deathDate: string, deathReason: string) => {
    setLambs(prev =>
      prev.map(l =>
        l.id === lambId
          ? {
              ...l,
              status: 'Morto',
              deathDate,
              deathReason,
            }
          : l
      )
    );
    setSelectedLambForAction(null);
  };

  const handleDeleteLamb = (lambId: string) => {
    setLambs(prev => prev.filter(l => l.id !== lambId));
  };

  const handleAddEwe = (tagNumber: string, breed?: string, matingDate?: string, batch?: string) => {
    if (ewes.some(e => e.tagNumber === tagNumber)) return;
    const newEwe: Matriz = {
      id: `ewe-${Date.now()}`,
      tagNumber,
      status: 'Ativa',
      breed: breed || 'Merino Branco',
      matingDate,
      batch: batch || 'Lote Pasto da Chaminé',
      totalBirthsRecorded: 0,
      createdAt: new Date().toISOString().split('T')[0],
    };
    setEwes(prev => [newEwe, ...prev]);
    addToOfflineQueue('NOVA_MATRIZ', `Nova Matriz adicionada: ${tagNumber}`, tagNumber, { breed, matingDate, batch });
    playSuccessBeep();
    refreshOfflineQueueCount();
  };

  const handleUpdateEweBatch = (eweId: string, batch: string) => {
    setEwes(prev =>
      prev.map(e =>
        e.id === eweId
          ? { ...e, batch }
          : e
      )
    );
    refreshOfflineQueueCount();
  };

  const handleRenameBatch = (oldBatchName: string, newBatchName: string) => {
    setEwes(prev =>
      prev.map(e =>
        e.batch === oldBatchName ? { ...e, batch: newBatchName } : e
      )
    );
    addToOfflineQueue('EDITAR_LOTE', `Lote alterado de "${oldBatchName}" para "${newBatchName}"`, 'GERAL', { oldBatchName, newBatchName });
    playSuccessBeep();
    refreshOfflineQueueCount();
  };

  const handleDeleteBatch = (batchName: string) => {
    setEwes(prev =>
      prev.map(e =>
        e.batch === batchName ? { ...e, batch: undefined } : e
      )
    );
    addToOfflineQueue('ELIMINAR_LOTE', `Lote eliminado: "${batchName}"`, 'GERAL', { batchName });
    playSuccessBeep();
    refreshOfflineQueueCount();
  };

  const handleUpdateEweMatingDate = (eweId: string, matingDate: string) => {
    const ewe = ewes.find(e => e.id === eweId);
    setEwes(prev =>
      prev.map(e =>
        e.id === eweId
          ? { ...e, matingDate }
          : e
      )
    );
    if (ewe) {
      addToOfflineQueue('COBRICAO', `Data de cobrição atualizada: ${matingDate}`, ewe.tagNumber, { eweId, matingDate });
      playSuccessBeep();
      refreshOfflineQueueCount();
    }
  };

  const handleUpdateEweNotes = (eweId: string, notes: string) => {
    setEwes(prev =>
      prev.map(e =>
        e.id === eweId
          ? { ...e, notes }
          : e
      )
    );
    refreshOfflineQueueCount();
  };

  const handleMarkEweDead = (ewe: Matriz, reason: string) => {
    setEwes(prev =>
      prev.map(e =>
        e.id === ewe.id
          ? {
              ...e,
              status: 'Morta',
              deathDate: new Date().toISOString().split('T')[0],
              deathReason: reason,
            }
          : e
      )
    );
    addToOfflineQueue('BAIXA_MATRIZ', `Baixa de Matriz (${reason})`, ewe.tagNumber, { eweId: ewe.id, reason });
    playSuccessBeep();
    refreshOfflineQueueCount();
  };

  const [backupNotice, setBackupNotice] = useState<string | null>(null);
  const [lastBackupTime, setLastBackupTime] = useState<string | null>(() => getLastBackupTime());

  const handleManualBackup = () => {
    const res = forceManualBackup(ewes, lambs, adoptions);
    setLastBackupTime(res.timestamp);
    setBackupNotice(`Backup manual concluído (${res.sizeKB} KB)`);
    setTimeout(() => {
      setBackupNotice(null);
    }, 4000);
  };

  const handleResetData = () => {
    if (confirm("Deseja restaurar os dados de exemplo do rebanho (Herdade da Chaminé)?")) {
      const restored = resetToSampleData();
      setEwes(restored.ewes);
      setLambs(restored.lambs);
      setAdoptions(restored.adoptions);
    }
  };

  const handleClearAllData = () => {
    if (confirm("ATENÇÃO: Deseja ZERAR TODOS os dados para iniciar uma NOVA ÉPOCA DE PARTOS do zero?\n\nIsto irá remover todas as matrizes, borregos e registos atuais.")) {
      const cleared = clearAllDataToZero();
      setEwes(cleared.ewes);
      setLambs(cleared.lambs);
      setAdoptions(cleared.adoptions);
    }
  };

  return (
    <div className={`min-h-screen ${
      outdoorMode ? 'bg-amber-950 text-yellow-100 font-sans' : 'bg-slate-100 text-slate-900 font-sans'
    } transition-colors duration-200 pb-20`}>
      
      {/* Top Navbar */}
      <Navbar
        onOpenBirthModal={() => setIsBirthModalOpen(true)}
        onOpenScanner={handleOpenScannerForBirth}
        onOpenExportModal={() => setIsExportModalOpen(true)}
        onOpenOfflineQueue={() => setIsOfflineQueueOpen(true)}
        onOpenInstallModal={() => setIsInstallModalOpen(true)}
        pendingSyncCount={pendingSyncCount}
        onResetData={handleResetData}
        outdoorMode={outdoorMode}
        setOutdoorMode={setOutdoorMode}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        season={INITIAL_SEASON}
      />

      {/* Main Container */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-6">
        
        {activeTab === 'dashboard' && (
          <Dashboard
            stats={stats}
            recentLambs={lambs}
            ewes={ewes}
            ewesWithWarningCount={getEwesWithMortalityWarnings(ewes, lambs).length}
            onOpenBirthModal={() => setIsBirthModalOpen(true)}
            onOpenScanner={handleOpenScannerForBirth}
            onOpenAdoptionModal={(lamb) => {
              setSelectedLambForAction(lamb);
              setIsAdoptionModalOpen(true);
            }}
            onOpenMortalityModal={(lamb) => {
              setSelectedLambForAction(lamb);
              setIsMortalityModalOpen(true);
            }}
            onSelectTab={setActiveTab}
            onExportPDF={() => generateBirthReportPDF(lambs, ewes, stats, INITIAL_SEASON)}
            onExportExcel={() => generateBirthReportExcel(lambs, ewes, stats, INITIAL_SEASON)}
            onOpenExportModal={() => setIsExportModalOpen(true)}
            onResetData={handleResetData}
            outdoorMode={outdoorMode}
          />
        )}

        {activeTab === 'lambs' && (
          <LambsList
            lambs={lambs}
            onOpenBirthModal={() => setIsBirthModalOpen(true)}
            onOpenAdoptionModal={(lamb) => {
              setSelectedLambForAction(lamb);
              setIsAdoptionModalOpen(true);
            }}
            onOpenMortalityModal={(lamb) => {
              setSelectedLambForAction(lamb);
              setIsMortalityModalOpen(true);
            }}
            onDeleteLamb={handleDeleteLamb}
            onOpenIDCard={(lamb) => setSelectedIDCardAnimal({ lamb })}
            outdoorMode={outdoorMode}
          />
        )}

        {activeTab === 'ewes' && (
          <EwesList
            ewes={ewes}
            lambs={lambs}
            onAddEwe={handleAddEwe}
            onUpdateEweMatingDate={handleUpdateEweMatingDate}
            onUpdateEweNotes={handleUpdateEweNotes}
            onUpdateEweBatch={handleUpdateEweBatch}
            onMarkEweDead={handleMarkEweDead}
            onOpenBirthModalForEwe={(tagNumber) => {
              setSuggestedMotherTag(tagNumber);
              setIsBirthModalOpen(true);
            }}
            onOpenIDCard={(ewe) => setSelectedIDCardAnimal({ ewe })}
            outdoorMode={outdoorMode}
          />
        )}

        {activeTab === 'batches' && (
          <BatchesView
            ewes={ewes}
            lambs={lambs}
            onUpdateEweBatch={handleUpdateEweBatch}
            onRenameBatch={handleRenameBatch}
            onDeleteBatch={handleDeleteBatch}
            onOpenIDCard={(ewe) => setSelectedIDCardAnimal({ ewe })}
            outdoorMode={outdoorMode}
          />
        )}

        {activeTab === 'calendar' && (
          <GestationCalendarView
            ewes={ewes}
            lambs={lambs}
            onOpenBirthModalForEwe={(tagNumber) => {
              setSuggestedMotherTag(tagNumber);
              setIsBirthModalOpen(true);
            }}
            onOpenIDCard={(ewe) => setSelectedIDCardAnimal({ ewe })}
            onUpdateEweBatch={handleUpdateEweBatch}
            outdoorMode={outdoorMode}
          />
        )}

        {activeTab === 'adoptions' && (
          <div className="space-y-4">
            <div className="p-5 bg-white border border-purple-200 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm">
              <div>
                <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                  <span>🍼 Registo de Maternidade e Adoções</span>
                  <span className="text-xs bg-purple-100 text-purple-800 px-2.5 py-0.5 rounded-full font-mono font-bold">
                    {adoptions.length} Adoções
                  </span>
                </h2>
                <p className="text-xs text-slate-500">
                  Rastreio de borregos orfãos amamentados por mães adotivas
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {adoptions.length === 0 ? (
                <div className="col-span-full p-8 bg-white rounded-xl border border-slate-200 text-center text-slate-500 text-sm">
                  Nenhuma adoção/amamentação registada até ao momento.
                </div>
              ) : (
                adoptions.map((adop) => (
                  <div key={adop.id} className="p-4 bg-white border border-purple-200 rounded-xl space-y-2 shadow-sm">
                    <div className="flex items-center justify-between">
                      <span className="text-base font-bold font-mono text-slate-900">
                        Borrego #{adop.lambOrderNumber.toString().padStart(3, '0')}
                      </span>
                      <span className="text-xs text-purple-700 font-mono font-semibold">{adop.date}</span>
                    </div>

                    <div className="p-2.5 bg-slate-50 rounded-lg text-xs space-y-1 border border-slate-100">
                      <div className="flex justify-between">
                        <span className="text-slate-500">Mãe Biológica:</span>
                        <span className="font-mono text-amber-800 font-bold">{adop.biologicalMotherTag}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-purple-700 font-bold">Mãe Adotiva:</span>
                        <span className="font-mono text-purple-900 font-black">{adop.adoptiveMotherTag}</span>
                      </div>
                    </div>

                    <p className="text-xs text-slate-600 italic">
                      Motivo: "{adop.reason}"
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

      </main>

      {/* Bottom Status Bar */}
      <footer className="bg-white border-t border-slate-200 px-4 sm:px-6 py-2.5 flex flex-col md:flex-row justify-between items-center text-[11px] font-bold text-slate-600 tracking-wider fixed bottom-0 left-0 right-0 z-20 shadow-md gap-2">
        
        {/* Left: Storage status & manual backup button */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1.5 text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-md border border-emerald-200">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse inline-block"></span>
            <span>Armazenamento Local: Protegido (localStorage)</span>
          </div>

          <button
            onClick={handleManualBackup}
            id="btn-manual-localstorage-backup"
            className="px-2.5 py-1 bg-emerald-700 hover:bg-emerald-600 active:scale-95 text-white font-bold rounded-md text-[11px] flex items-center gap-1 shadow-xs transition-all cursor-pointer"
            title="Forçar backup manual imediato no navegador"
          >
            <span>💾 Forçar Backup Manual</span>
          </button>

          {lastBackupTime && (
            <span className="text-[10px] text-slate-500 font-mono hidden lg:inline">
              Último backup: {lastBackupTime}
            </span>
          )}

          {backupNotice && (
            <span className="text-[11px] font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded border border-emerald-300">
              ✓ {backupNotice}
            </span>
          )}
        </div>

        {/* Right: Custom copyright with Segoe Script by MaClaudi and Herdade da Chaminé */}
        <div className="flex flex-wrap items-center justify-center md:justify-end gap-1 text-slate-700 text-[11px] font-medium">
          <span>2026 © Todos os direitos reservados</span>
          <span style={{ fontFamily: "'Segoe Script', 'Comic Sans MS', cursive" }} className="normal-case font-black text-emerald-950 text-xs px-1">
            by MaClaudi
          </span>
          <span>©</span>
          <span className="text-slate-400 font-semibold ml-2">• Herdade da Chaminé</span>
        </div>

      </footer>

      {/* Modals */}
      <AnimalIDCardModal
        isOpen={!!selectedIDCardAnimal}
        onClose={() => setSelectedIDCardAnimal(null)}
        ewe={selectedIDCardAnimal?.ewe || undefined}
        lamb={selectedIDCardAnimal?.lamb || undefined}
        onUpdateEweNotes={handleUpdateEweNotes}
        outdoorMode={outdoorMode}
      />

      <OfflineQueueModal
        isOpen={isOfflineQueueOpen}
        onClose={() => {
          setIsOfflineQueueOpen(false);
          refreshOfflineQueueCount();
        }}
        outdoorMode={outdoorMode}
      />
      <BirthRegistrationModal
        isOpen={isBirthModalOpen}
        onClose={() => setIsBirthModalOpen(false)}
        onSave={handleSaveNewBirths}
        onOpenScanner={handleOpenScannerForBirth}
        existingMotherTags={existingMotherTags}
        suggestedMotherTag={suggestedMotherTag}
        lambsList={lambs}
        outdoorMode={outdoorMode}
      />

      <TagScannerModal
        isOpen={isScannerOpen}
        onClose={() => setIsScannerOpen(false)}
        onTagDetected={handleTagDetectedByCamera}
        outdoorMode={outdoorMode}
      />

      <AdoptionModal
        isOpen={isAdoptionModalOpen}
        onClose={() => setIsAdoptionModalOpen(false)}
        lamb={selectedLambForAction}
        ewes={ewes}
        onConfirmAdoption={handleConfirmAdoption}
        onOpenScannerForAdoptiveMother={handleOpenScannerForAdoption}
        suggestedAdoptiveTag={suggestedAdoptiveTag}
        outdoorMode={outdoorMode}
      />

      <MortalityModal
        isOpen={isMortalityModalOpen}
        onClose={() => setIsMortalityModalOpen(false)}
        lamb={selectedLambForAction}
        onConfirmMortality={handleConfirmMortality}
        outdoorMode={outdoorMode}
      />

      <ExportImportModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        lambs={lambs}
        ewes={ewes}
        onImportJSON={({ lambs: impLambs, ewes: impEwes }) => {
          setLambs(impLambs);
          if (impEwes.length) setEwes(impEwes);
        }}
        onClearData={handleClearAllData}
        onResetToSample={handleResetData}
      />

      <InstallPwaModal
        isOpen={isInstallModalOpen}
        onClose={() => setIsInstallModalOpen(false)}
      />

    </div>
  );
}
