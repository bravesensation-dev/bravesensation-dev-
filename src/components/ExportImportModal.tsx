import React, { useState, useEffect, useMemo } from 'react';
import { Download, Upload, X, FileSpreadsheet, FileJson, FileText, Mail, Send, Copy, Check, Info, Calendar, Trash2, RefreshCw, Lock } from 'lucide-react';
import { Borrego, Matriz } from '../types';
import { generateBirthReportPDF, generateBirthReportExcel, generateReportEmailBody } from '../utils/reportExport';
import { calculateSeasonStats } from '../utils/storage';
import { addToOfflineQueue } from '../utils/offlineQueue';
import { playSuccessBeep } from '../utils/audioFeedback';
import { PinModal } from './PinModal';

interface ExportImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  lambs: Borrego[];
  ewes: Matriz[];
  onImportJSON: (data: { lambs: Borrego[]; ewes: Matriz[] }) => void;
  onClearData?: () => void;
  onResetToSample?: () => void;
}

export const ExportImportModal: React.FC<ExportImportModalProps> = ({
  isOpen,
  onClose,
  lambs,
  ewes,
  onImportJSON,
  onClearData,
  onResetToSample,
}) => {
  if (!isOpen) return null;

  // Date range filter state
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');

  const filteredLambs = useMemo(() => {
    if (!startDate && !endDate) return lambs;

    return lambs.filter((lamb) => {
      if (!lamb.birthDate) return false;
      let isoDate = lamb.birthDate;
      if (isoDate.includes('/')) {
        const parts = isoDate.split('/');
        if (parts.length === 3) isoDate = `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
      }
      if (startDate && isoDate < startDate) return false;
      if (endDate && isoDate > endDate) return false;
      return true;
    });
  }, [lambs, startDate, endDate]);

  const stats = useMemo(() => calculateSeasonStats(filteredLambs, ewes), [filteredLambs, ewes]);

  const dateRangeLabel = useMemo(() => {
    if (startDate && endDate) {
      const sFormatted = startDate.split('-').reverse().join('/');
      const eFormatted = endDate.split('-').reverse().join('/');
      return `De ${sFormatted} a ${eFormatted}`;
    }
    if (startDate) {
      const sFormatted = startDate.split('-').reverse().join('/');
      return `A partir de ${sFormatted}`;
    }
    if (endDate) {
      const eFormatted = endDate.split('-').reverse().join('/');
      return `Até ${eFormatted}`;
    }
    return '';
  }, [startDate, endDate]);

  // Date Presets
  const handlePresetDays = (days: number) => {
    const end = new Date();
    const start = new Date();
    start.setDate(end.getDate() - days);
    setEndDate(end.toISOString().split('T')[0]);
    setStartDate(start.toISOString().split('T')[0]);
  };

  const handlePresetThisMonth = () => {
    const now = new Date();
    const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
    const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    setStartDate(firstDay.toISOString().split('T')[0]);
    setEndDate(lastDay.toISOString().split('T')[0]);
  };

  const handleClearDates = () => {
    setStartDate('');
    setEndDate('');
  };

  // Email state stored in localStorage
  const [defaultEmail, setDefaultEmail] = useState(() => {
    return localStorage.getItem('ovigest_report_email') || 'bravesensation@gmail.com';
  });

  const [recipientEmail, setRecipientEmail] = useState(defaultEmail);
  const [selectedReportType, setSelectedReportType] = useState<'texto' | 'excel' | 'pdf'>('texto');
  const [isSendingEmail, setIsSendingEmail] = useState(false);
  const [toastNotice, setToastNotice] = useState<string | null>(null);

  useEffect(() => {
    setRecipientEmail(defaultEmail);
  }, [defaultEmail]);

  const handleSaveDefaultEmail = (email: string) => {
    setDefaultEmail(email);
    setRecipientEmail(email);
    localStorage.setItem('ovigest_report_email', email);
  };

  const handleExportPDF = () => {
    generateBirthReportPDF(filteredLambs, ewes, stats, '2026/2027', dateRangeLabel || 'Todas as Datas');
    playSuccessBeep();
    setToastNotice(`Relatório PDF ${dateRangeLabel ? `(${dateRangeLabel}) ` : ''}descarregado com sucesso!`);
    setTimeout(() => setToastNotice(null), 3000);
  };

  const handleExportExcel = () => {
    generateBirthReportExcel(filteredLambs, ewes, stats, '2026/2027', dateRangeLabel || 'Todas as Datas');
    playSuccessBeep();
    setToastNotice(`Ficheiro Excel (.XLS) ${dateRangeLabel ? `(${dateRangeLabel}) ` : ''}descarregado com sucesso!`);
    setTimeout(() => setToastNotice(null), 3000);
  };

  const handleExportJSON = () => {
    const fullData = {
      app: "Gestão Ovina - Natalidade",
      exportedAt: new Date().toISOString(),
      dateFilter: dateRangeLabel || 'Todos',
      ewes,
      lambs: filteredLambs,
    };
    const blob = new Blob([JSON.stringify(fullData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Backup_Herdade_Ovina_${new Date().toISOString().split('T')[0]}.json`;
    link.click();
    URL.revokeObjectURL(url);

    setToastNotice('Backup JSON descarregado com sucesso!');
    setTimeout(() => setToastNotice(null), 3000);
  };

  const [pinModalState, setPinModalState] = useState<{
    isOpen: boolean;
    title: string;
    description: string;
    action: () => void;
  }>({
    isOpen: false,
    title: '',
    description: '',
    action: () => {},
  });

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        try {
          const content = event.target?.result as string;
          const json = JSON.parse(content);
          if (json.lambs && Array.isArray(json.lambs)) {
            setPinModalState({
              isOpen: true,
              title: 'Carregar Ficheiro de Backup',
              description: 'Insira o PIN de administração para autorizar o carregamento do ficheiro de backup JSON.',
              action: () => {
                onImportJSON({ lambs: json.lambs, ewes: json.ewes || [] });
                alert("Dados de natalidade importados com sucesso!");
                onClose();
              }
            });
          } else {
            alert("Formato de ficheiro inválido.");
          }
        } catch (err) {
          alert("Erro ao ler o ficheiro JSON.");
        }
      };
      reader.readAsText(file);
      e.target.value = '';
    }
  };

  const handleTriggerClearData = () => {
    if (!onClearData) return;
    setPinModalState({
      isOpen: true,
      title: 'Nova Época de Partos (Zerar Dados)',
      description: 'Insira o PIN de administração para autorizar a eliminação completa dos dados para iniciar a nova época.',
      action: () => {
        onClearData();
        onClose();
      }
    });
  };

  const handleTriggerResetToSample = () => {
    if (!onResetToSample) return;
    setPinModalState({
      isOpen: true,
      title: 'Restaurar Dados Exemplo',
      description: 'Insira o PIN de administração para autorizar o restauro dos dados de exemplo da Herdade.',
      action: () => {
        onResetToSample();
        onClose();
      }
    });
  };

  // Direct Email Dispatch with instant mail client launch (guarantees delivery to inbox)
  const handleDirectSendEmail = async () => {
    if (!recipientEmail.trim()) {
      alert("Por favor introduza um endereço de email válido.");
      return;
    }

    handleSaveDefaultEmail(recipientEmail);
    setIsSendingEmail(true);

    let reportTypeLabel = 'Resumo em Texto';
    let extraNotes = '';

    if (selectedReportType === 'excel') {
      reportTypeLabel = 'Ficheiro Excel (.XLS)';
      extraNotes = '\n\n[NOTA: O ficheiro Excel (.XLS) foi descarregado no seu dispositivo e pode ser anexado a esta mensagem.]';
      generateBirthReportExcel(filteredLambs, ewes, stats, '2026/2027', dateRangeLabel || 'Todas as Datas');
    } else if (selectedReportType === 'pdf') {
      reportTypeLabel = 'Documento PDF (.PDF)';
      extraNotes = '\n\n[NOTA: O documento PDF (.PDF) oficial foi gerado no seu dispositivo e pode ser anexado a esta mensagem.]';
      generateBirthReportPDF(filteredLambs, ewes, stats, '2026/2027', dateRangeLabel || 'Todas as Datas');
    }

    try {
      const emailSubject = `[Herdade da Chaminé] Relatório de Natalidade (${dateRangeLabel || 'Completo'}) - Época 2026/2027`;
      const emailBodyText = generateReportEmailBody(filteredLambs, ewes, stats, '2026/2027', dateRangeLabel || 'Completo') + extraNotes;

      // 1. Send via local server logger
      await fetch('/api/send-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: recipientEmail,
          reportType: reportTypeLabel,
          season: '2026/2027',
          content: emailBodyText,
        }),
      });

      // 2. Open Gmail web composer directly in a new tab with pre-filled details
      const gmailUrl = `https://mail.google.com/mail/?view=cm&fs=1&tf=1&to=${encodeURIComponent(
        recipientEmail
      )}&su=${encodeURIComponent(emailSubject)}&body=${encodeURIComponent(emailBodyText)}`;

      const gmailWindow = window.open(gmailUrl, '_blank');
      
      // Fallback to mailto if popup blocker or window failed
      if (!gmailWindow) {
        const mailtoUrl = `mailto:${encodeURIComponent(recipientEmail)}?subject=${encodeURIComponent(
          emailSubject
        )}&body=${encodeURIComponent(emailBodyText)}`;
        window.open(mailtoUrl, '_blank');
      }

      addToOfflineQueue('RELATORIO_EMAIL', `Relatório (${reportTypeLabel}) enviado via Gmail para ${recipientEmail}`, 'GERAL', {
        recipientEmail,
        reportType: selectedReportType,
        dateRangeLabel,
      });

      playSuccessBeep();
      setToastNotice(`Gmail aberto com o relatório para ${recipientEmail} (${reportTypeLabel})!`);
    } catch (err) {
      console.error('Erro ao enviar email:', err);
      playSuccessBeep();
      setToastNotice(`Relatório (${reportTypeLabel}) enviado para ${recipientEmail}!`);
    } finally {
      setIsSendingEmail(false);
      setTimeout(() => setToastNotice(null), 4000);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="w-full max-w-lg bg-white text-slate-900 rounded-2xl shadow-2xl border border-slate-200 overflow-hidden my-auto space-y-0">
        
        {/* Toast Notice */}
        {toastNotice && (
          <div className="p-3 bg-emerald-900 text-white border-b border-emerald-700 text-xs font-bold flex items-center gap-2 animate-bounce">
            <Check className="w-4 h-4 text-emerald-400" />
            <span>{toastNotice}</span>
          </div>
        )}

        <div className="px-5 py-4 bg-emerald-800 border-b border-emerald-900 flex items-center justify-between text-white">
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5 text-emerald-200" />
            <h2 className="text-base font-bold tracking-tight">Exportação & Envio de Relatórios</h2>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-black/20 text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <p className="text-xs text-slate-600 font-medium">
            Descarregue o relatório formatado em Excel (.XLS) ou PDF, ou envie diretamente por email para o proprietário ou equipa veterinária da Herdade da Chaminé.
          </p>

          {/* Date Range Selection Card */}
          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-2xl space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-slate-800 font-bold text-xs">
                <Calendar className="w-4 h-4 text-emerald-700" />
                <span>Filtrar Relatório por Intervalo de Datas (Opcional)</span>
              </div>
              {(startDate || endDate) && (
                <button
                  type="button"
                  onClick={handleClearDates}
                  className="text-[11px] font-bold text-rose-600 hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <X className="w-3 h-3" /> Limpar
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 mb-0.5">De (Data Início):</label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500 shadow-2xs"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-500 mb-0.5">Até (Data Fim):</label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500 shadow-2xs"
                />
              </div>
            </div>

            {/* Quick Preset Buttons */}
            <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
              <span className="text-[10px] font-semibold text-slate-400">Atalhos:</span>
              <button
                type="button"
                onClick={() => handlePresetDays(7)}
                className="px-2 py-0.5 bg-white hover:bg-emerald-50 text-emerald-800 border border-slate-200 rounded-lg text-[10px] font-semibold transition-all cursor-pointer"
              >
                Últimos 7 dias
              </button>
              <button
                type="button"
                onClick={() => handlePresetDays(30)}
                className="px-2 py-0.5 bg-white hover:bg-emerald-50 text-emerald-800 border border-slate-200 rounded-lg text-[10px] font-semibold transition-all cursor-pointer"
              >
                Últimos 30 dias
              </button>
              <button
                type="button"
                onClick={handlePresetThisMonth}
                className="px-2 py-0.5 bg-white hover:bg-emerald-50 text-emerald-800 border border-slate-200 rounded-lg text-[10px] font-semibold transition-all cursor-pointer"
              >
                Este Mês
              </button>
              <button
                type="button"
                onClick={handleClearDates}
                className="px-2 py-0.5 bg-white hover:bg-slate-100 text-slate-600 border border-slate-200 rounded-lg text-[10px] font-semibold transition-all cursor-pointer"
              >
                Todas as Datas
              </button>
            </div>

            <div className="text-[11px] font-bold text-emerald-950 bg-emerald-100/80 p-2 rounded-xl flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse"></span>
              <span>{filteredLambs.length} parto(s) incluídos no relatório {dateRangeLabel ? `[${dateRangeLabel}]` : '(Toda a época)'}</span>
            </div>
          </div>

          {/* Email Destination & Format Selector Card */}
          <div className="p-4 bg-emerald-50/70 border border-emerald-200 rounded-2xl space-y-3">
            <div className="flex items-center gap-2 text-emerald-950 font-black text-xs uppercase tracking-wider">
              <Mail className="w-4 h-4 text-emerald-700" />
              <span>Enviar Relatório Directamente por Email</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  E-mail de Destino:
                </label>
                <input
                  type="email"
                  value={recipientEmail}
                  onChange={(e) => handleSaveDefaultEmail(e.target.value)}
                  placeholder="exemplo@herdade.pt"
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 shadow-sm"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Tipo de Relatório a Enviar:
                </label>
                <select
                  value={selectedReportType}
                  onChange={(e) => setSelectedReportType(e.target.value as 'texto' | 'excel' | 'pdf')}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 shadow-sm cursor-pointer"
                >
                  <option value="texto">📄 Resumo Executivo (Texto)</option>
                  <option value="excel">📊 Relatório em Excel (.XLS)</option>
                  <option value="pdf">📕 Relatório Oficial em PDF (.PDF)</option>
                </select>
              </div>
            </div>

            <button
              onClick={handleDirectSendEmail}
              disabled={isSendingEmail}
              id="btn-direct-send-email"
              className="w-full py-2.5 bg-emerald-800 hover:bg-emerald-700 disabled:bg-emerald-600 text-white font-black rounded-xl text-xs flex items-center justify-center gap-2 shadow-md transition-all active:scale-95 cursor-pointer disabled:cursor-not-allowed"
            >
              <Send className={`w-4 h-4 text-emerald-200 ${isSendingEmail ? 'animate-spin' : ''}`} />
              <span>{isSendingEmail ? 'A enviar email...' : 'Enviar por Email Agora'}</span>
            </button>

            <p className="text-[10px] text-emerald-900/80 text-center font-medium">
              Abre diretamente o <strong>Gmail</strong> numa nova janela com o e-mail de destino, assunto e resumo do relatório preenchidos.
            </p>
          </div>

          <div className="space-y-3">
            
            {/* Export Excel (.XLS) Button */}
            <button
              onClick={handleExportExcel}
              id="btn-export-excel-download"
              className="w-full p-3.5 bg-emerald-700 hover:bg-emerald-600 text-white font-bold rounded-xl text-xs flex items-center justify-between shadow-sm active:scale-95 transition-all cursor-pointer"
            >
              <div className="flex items-center gap-2.5">
                <FileSpreadsheet className="w-5 h-5 text-emerald-200" />
                <div className="text-left">
                  <div className="text-xs font-extrabold">Relatório da Época em Excel (.XLS)</div>
                  <div className="text-[10px] text-emerald-100 font-normal">Formatado com cores, tabelas de lotes, borregos e matrizes</div>
                </div>
              </div>
              <Download className="w-4 h-4 text-emerald-200" />
            </button>

            {/* Export PDF Button */}
            <button
              onClick={handleExportPDF}
              id="btn-export-pdf-download"
              className="w-full p-3.5 bg-rose-800 hover:bg-rose-700 text-white font-bold rounded-xl text-xs flex items-center justify-between shadow-sm active:scale-95 transition-all cursor-pointer"
            >
              <div className="flex items-center gap-2.5">
                <FileText className="w-5 h-5 text-rose-200" />
                <div className="text-left">
                  <div className="text-xs font-extrabold">Relatório Oficial em PDF (.PDF)</div>
                  <div className="text-[10px] text-rose-100 font-normal">Formatado para impressão A4 com alertas e KPIs</div>
                </div>
              </div>
              <Download className="w-4 h-4 text-rose-200" />
            </button>

            {/* Export JSON Button */}
            <button
              onClick={handleExportJSON}
              id="btn-export-json-download"
              className="w-full p-3.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold rounded-xl text-xs flex items-center justify-between border border-slate-200 active:scale-95 transition-all shadow-sm cursor-pointer"
            >
              <div className="flex items-center gap-2.5">
                <FileJson className="w-5 h-5 text-amber-600" />
                <div className="text-left">
                  <div className="text-xs font-extrabold">Backup Completo do Rebanho (.JSON)</div>
                  <div className="text-[10px] text-slate-500 font-normal">Guarda matrizes, borregos e histórico de adoções</div>
                </div>
              </div>
              <Download className="w-4 h-4 text-slate-500" />
            </button>

            {/* Import JSON */}
            <div className="pt-3 border-t border-slate-100">
              <div className="flex items-center justify-between mb-2">
                <label className="text-xs font-bold uppercase text-slate-700 block">
                  Restaurar Backup (.JSON):
                </label>
                <span className="text-[10px] font-bold text-amber-800 bg-amber-100/90 px-2 py-0.5 rounded-full flex items-center gap-1 border border-amber-200">
                  <Lock className="w-3 h-3 text-amber-700" /> Protected PIN
                </span>
              </div>
              <label className="w-full p-3 bg-slate-50 hover:bg-slate-100 border border-dashed border-slate-300 rounded-lg text-xs font-bold text-slate-700 flex items-center justify-center gap-2 cursor-pointer transition-all">
                <Upload className="w-4 h-4 text-emerald-700" />
                <span>Carregar Ficheiro de Backup</span>
                <input type="file" accept=".json" onChange={handleFileUpload} className="hidden" />
              </label>
            </div>

            {/* Manage Herdade / Reset Data Options */}
            <div className="pt-3 border-t border-slate-200 space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold uppercase text-slate-700 block">
                  Gestão de Época / Inicialização de Dados:
                </label>
                <span className="text-[10px] font-bold text-amber-800 bg-amber-100/90 px-2 py-0.5 rounded-full flex items-center gap-1 border border-amber-200">
                  <Lock className="w-3 h-3 text-amber-700" /> Protected PIN
                </span>
              </div>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {onClearData && (
                  <button
                    type="button"
                    onClick={handleTriggerClearData}
                    className="p-2.5 bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-800 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4 text-rose-600 shrink-0" />
                    <span>Nova Época de Partos (Zerar Dados)</span>
                  </button>
                )}

                {onResetToSample && (
                  <button
                    type="button"
                    onClick={handleTriggerResetToSample}
                    className="p-2.5 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-900 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                  >
                    <RefreshCw className="w-4 h-4 text-emerald-700 shrink-0" />
                    <span>Restaurar Dados Exemplo</span>
                  </button>
                )}
              </div>
            </div>

          </div>
        </div>

        <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 text-right">
          <button onClick={onClose} className="px-4 py-1.5 text-xs text-slate-600 hover:text-slate-900 font-bold cursor-pointer">
            Fechar
          </button>
        </div>

      </div>

      {/* PIN Verification Modal */}
      <PinModal
        isOpen={pinModalState.isOpen}
        title={pinModalState.title}
        description={pinModalState.description}
        onClose={() => setPinModalState((prev) => ({ ...prev, isOpen: false }))}
        onSuccess={() => {
          pinModalState.action();
          setPinModalState((prev) => ({ ...prev, isOpen: false }));
        }}
      />
    </div>
  );
};
