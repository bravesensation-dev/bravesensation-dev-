import React, { useState, useMemo } from 'react';
import { SeasonStats, Borrego, Matriz } from '../types';
import { PlusCircle, Camera, AlertTriangle, HeartHandshake, Eye, FileText, FileSpreadsheet, ShieldAlert, Calendar, Filter, Send, X, Check } from 'lucide-react';
import { generateBirthReportPDF, generateBirthReportExcel, generateReportEmailBody } from '../utils/reportExport';
import { calculateSeasonStats } from '../utils/storage';
import { playSuccessBeep } from '../utils/audioFeedback';

interface DashboardProps {
  stats: SeasonStats;
  recentLambs: Borrego[];
  ewes?: Matriz[];
  ewesWithWarningCount: number;
  onOpenBirthModal: () => void;
  onOpenScanner: () => void;
  onOpenAdoptionModal: (lamb: Borrego) => void;
  onOpenMortalityModal: (lamb: Borrego) => void;
  onSelectTab: (tab: 'lambs' | 'ewes' | 'adoptions') => void;
  onExportPDF: () => void;
  onExportExcel: () => void;
  onOpenExportModal?: () => void;
  onResetData?: () => void;
  outdoorMode?: boolean;
}

export const Dashboard: React.FC<DashboardProps> = ({
  stats,
  recentLambs,
  ewes = [],
  ewesWithWarningCount,
  onOpenBirthModal,
  onOpenScanner,
  onOpenAdoptionModal,
  onOpenMortalityModal,
  onSelectTab,
  onExportPDF,
  onExportExcel,
  onOpenExportModal,
  onResetData,
  outdoorMode = false,
}) => {
  // Date filter state
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [toastNotice, setToastNotice] = useState<string | null>(null);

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

  // Filtered lambs by date range
  const filteredLambs = useMemo(() => {
    if (!startDate && !endDate) return recentLambs;

    return recentLambs.filter((lamb) => {
      if (!lamb.birthDate) return false;
      let isoDate = lamb.birthDate;
      if (isoDate.includes('/')) {
        const parts = isoDate.split('/');
        if (parts.length === 3) {
          isoDate = `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
        }
      }
      if (startDate && isoDate < startDate) return false;
      if (endDate && isoDate > endDate) return false;
      return true;
    });
  }, [recentLambs, startDate, endDate]);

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

  // Export handlers for date interval
  const handleExportDateFilteredPDF = () => {
    const customStats = calculateSeasonStats(filteredLambs, ewes);
    generateBirthReportPDF(filteredLambs, ewes, customStats, '2026/2027', dateRangeLabel || 'Todas as Datas');
    playSuccessBeep();
    setToastNotice('Relatório PDF por datas gerado com sucesso!');
    setTimeout(() => setToastNotice(null), 3000);
  };

  const handleExportDateFilteredExcel = () => {
    const customStats = calculateSeasonStats(filteredLambs, ewes);
    generateBirthReportExcel(filteredLambs, ewes, customStats, '2026/2027', dateRangeLabel || 'Todas as Datas');
    playSuccessBeep();
    setToastNotice('Relatório Excel por datas gerado com sucesso!');
    setTimeout(() => setToastNotice(null), 3000);
  };

  const handleSendDateFilteredEmail = () => {
    const recipientEmail = localStorage.getItem('ovigest_report_email') || 'bravesensation@gmail.com';
    const customStats = calculateSeasonStats(filteredLambs, ewes);
    const emailSubject = `[Herdade da Chaminé] Relatório de Partos (${dateRangeLabel || 'Completo'}) - Época 2026/2027`;
    const emailBody = generateReportEmailBody(filteredLambs, ewes, customStats, '2026/2027', dateRangeLabel || 'Completo');

    const gmailUrl = `https://mail.google.com/mail/?view=cm&fs=1&tf=1&to=${encodeURIComponent(
      recipientEmail
    )}&su=${encodeURIComponent(emailSubject)}&body=${encodeURIComponent(emailBody)}`;

    const win = window.open(gmailUrl, '_blank');
    if (!win) {
      window.open(`mailto:${encodeURIComponent(recipientEmail)}?subject=${encodeURIComponent(emailSubject)}&body=${encodeURIComponent(emailBody)}`, '_blank');
    }

    playSuccessBeep();
    setToastNotice(`Gmail aberto com relatório (${dateRangeLabel || 'Geral'}) para ${recipientEmail}!`);
    setTimeout(() => setToastNotice(null), 3500);
  };

  return (
    <div className="space-y-6">

      {/* Toast Notice */}
      {toastNotice && (
        <div className="p-3 bg-emerald-900 text-white border border-emerald-700 rounded-xl text-xs font-bold flex items-center justify-between shadow-lg animate-bounce">
          <div className="flex items-center gap-2">
            <Check className="w-4 h-4 text-emerald-400" />
            <span>{toastNotice}</span>
          </div>
          <button onClick={() => setToastNotice(null)} className="text-emerald-300 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
      
      {/* Quick Action Outdoor Field Banner */}
      <div className={`p-5 rounded-xl shadow-sm border ${
        outdoorMode ? 'bg-yellow-500 text-slate-950 border-yellow-300' : 'bg-emerald-900 text-white border-emerald-800'
      }`}>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <span className={`text-[11px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
              outdoorMode ? 'bg-slate-950 text-yellow-300' : 'bg-emerald-800 text-emerald-200 border border-emerald-700'
            }`}>
              Painel do Engenheiro Agrônomo
            </span>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight">
              Controlo de Natalidade Ovina & Rastreabilidade
            </h2>
            <p className={`text-xs ${outdoorMode ? 'text-slate-900 font-semibold' : 'text-emerald-200/90'}`}>
              Registo direto no terreno com leitura OCR de brincos, relatórios e alertas de mortalidade.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onOpenExportModal && (
              <button
                onClick={onOpenExportModal}
                id="btn-dash-export-modal"
                className="px-3 py-2 bg-emerald-800 hover:bg-emerald-700 text-emerald-100 font-bold rounded-xl text-xs border border-emerald-700 shadow-sm flex items-center gap-1.5 active:scale-95 transition-all"
                title="Exportar / Importar Ficheiros CSV"
              >
                <FileSpreadsheet className="w-4 h-4 text-amber-300" />
                <span>Exportar / Importar CSV</span>
              </button>
            )}

            <button
              onClick={onExportPDF}
              id="btn-dash-export-pdf"
              className="px-3 py-2 bg-emerald-800 hover:bg-emerald-700 text-emerald-100 font-bold rounded-xl text-xs border border-emerald-700 shadow-sm flex items-center gap-1.5 active:scale-95 transition-all"
              title="Exportar Relatório em PDF"
            >
              <FileText className="w-4 h-4 text-emerald-300" />
              <span>Relatório PDF</span>
            </button>

            <button
              onClick={onExportExcel}
              id="btn-dash-export-excel"
              className="px-3 py-2 bg-emerald-800 hover:bg-emerald-700 text-emerald-100 font-bold rounded-xl text-xs border border-emerald-700 shadow-sm flex items-center gap-1.5 active:scale-95 transition-all"
              title="Exportar Relatório em Excel"
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-300" />
              <span>Excel (.csv)</span>
            </button>

            <button
              onClick={onOpenScanner}
              id="btn-dash-ocr-scan"
              className="px-3.5 py-2 bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold rounded-xl text-xs shadow-sm flex items-center gap-1.5 active:scale-95 transition-all"
            >
              <Camera className="w-4 h-4 text-slate-900" />
              <span>Leitor OCR</span>
            </button>

            <button
              onClick={onOpenBirthModal}
              id="btn-dash-add-birth"
              className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-black rounded-xl text-xs shadow-sm flex items-center gap-1.5 active:scale-95 transition-all ring-1 ring-emerald-400/40"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Registar Parto</span>
            </button>
          </div>
        </div>
      </div>

      {/* High Mortality Warning Alert Banner if active */}
      {ewesWithWarningCount > 0 && (
        <div className="p-4 bg-rose-50 border-2 border-rose-300 rounded-xl shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-pulse">
          <div className="flex items-start gap-3">
            <div className="p-2 bg-rose-100 text-rose-700 rounded-lg shrink-0">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-rose-900 flex items-center gap-2">
                <span>⚠️ ALERTA SANITÁRIO: {ewesWithWarningCount} Matrizes com Elevada Mortalidade</span>
              </h3>
              <p className="text-xs text-rose-800 font-medium">
                Identificadas ovelhas com múltiplos partos/óbitos de borregos. Recomenda-se triagem nutricional ou veterinária no separador 'Matrizes'.
              </p>
            </div>
          </div>

          <button
            onClick={() => onSelectTab('ewes')}
            id="btn-dash-view-mortality-ewes"
            className="px-4 py-2 bg-rose-700 hover:bg-rose-600 text-white font-bold rounded-lg text-xs shadow-sm whitespace-nowrap self-start sm:self-auto flex items-center gap-1"
          >
            <span>Ver Matrizes em Risco</span>
            <Eye className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* KPI 1: Total Births */}
        <div
          onClick={() => onSelectTab('lambs')}
          className={`p-5 rounded-xl border shadow-sm cursor-pointer hover:border-slate-300 transition-all ${
            outdoorMode ? 'bg-amber-950 border-yellow-500/60 text-white' : 'bg-white border-slate-200 text-slate-900'
          }`}
        >
          <div className="flex items-center justify-between text-slate-500 text-xs font-bold uppercase tracking-wider mb-2">
            <span>Nascimentos Totais</span>
            <span className="p-1 rounded bg-emerald-50 text-emerald-700 font-bold">🐑</span>
          </div>
          <div className="text-3xl font-black text-emerald-700">
            {stats.totalBirths}
          </div>
          <p className="text-xs text-slate-500 mt-2 font-medium">
            {stats.liveLambs} vivos • {stats.deadLambs} mortos
          </p>
        </div>

        {/* KPI 2: Male vs Female Ratio */}
        <div
          onClick={() => onSelectTab('lambs')}
          className={`p-5 rounded-xl border shadow-sm cursor-pointer hover:border-slate-300 transition-all ${
            outdoorMode ? 'bg-amber-950 border-yellow-500/60 text-white' : 'bg-white border-slate-200 text-slate-900'
          }`}
        >
          <div className="flex items-center justify-between text-slate-500 text-xs font-bold uppercase tracking-wider mb-2">
            <span>Rácio Machos / Fêmeas</span>
            <span className="p-1 rounded bg-blue-50 text-blue-600 font-bold">♂/♀</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-2xl font-bold text-blue-600">{stats.malesCount} <span className="text-xs font-normal text-slate-400">M</span></span>
            <span className="text-2xl font-bold text-pink-600">{stats.femalesCount} <span className="text-xs font-normal text-slate-400">F</span></span>
          </div>
          {/* Visual progress bar */}
          <div className="w-full bg-slate-100 h-1.5 rounded-full mt-3 overflow-hidden flex">
            <div
              className="bg-blue-500 h-1.5 rounded-full transition-all"
              style={{ width: `${stats.totalBirths > 0 ? (stats.malesCount / stats.totalBirths) * 100 : 50}%` }}
              title={`Machos: ${stats.malesCount}`}
            />
            <div
              className="bg-pink-500 h-1.5 rounded-full transition-all"
              style={{ width: `${stats.totalBirths > 0 ? (stats.femalesCount / stats.totalBirths) * 100 : 50}%` }}
              title={`Fêmeas: ${stats.femalesCount}`}
            />
          </div>
        </div>

        {/* KPI 3: Infant Mortality Rate */}
        <div
          onClick={() => onSelectTab('lambs')}
          className={`p-5 rounded-xl border shadow-sm cursor-pointer hover:border-slate-300 transition-all ${
            stats.mortalityRate > 5 ? 'bg-rose-50/50 border-rose-200' : outdoorMode ? 'bg-amber-950 border-yellow-500/60' : 'bg-white border-slate-200'
          }`}
        >
          <div className="flex items-center justify-between text-slate-500 text-xs font-bold uppercase tracking-wider mb-2">
            <span>Mortalidade Infantil</span>
            <AlertTriangle className={`w-4 h-4 ${stats.mortalityRate > 5 ? 'text-rose-600' : 'text-emerald-600'}`} />
          </div>
          <div className={`text-3xl font-black ${
            stats.mortalityRate > 5 ? 'text-rose-600' : 'text-emerald-700'
          }`}>
            {stats.mortalityRate}%
          </div>
          <p className="text-xs text-rose-500 mt-2 font-medium">
            {stats.deadLambs} baixas registadas
          </p>
        </div>

        {/* KPI 4: Active Adoptions / Orphan Nursing */}
        <div
          onClick={() => onSelectTab('adoptions')}
          className={`p-5 rounded-xl border shadow-sm cursor-pointer hover:border-slate-300 transition-all ${
            outdoorMode ? 'bg-amber-950 border-yellow-500/60 text-white' : 'bg-white border-slate-200 text-slate-900'
          }`}
        >
          <div className="flex items-center justify-between text-slate-500 text-xs font-bold uppercase tracking-wider mb-2">
            <span>Maternidade / Adoções</span>
            <HeartHandshake className="w-4 h-4 text-purple-600" />
          </div>
          <div className="text-3xl font-black text-purple-700">
            {stats.activeAdoptions}
          </div>
          <p className="text-xs text-slate-500 mt-2 font-medium">
            Mães adotivas associadas
          </p>
        </div>

      </div>

      {/* Secondary Flock Health Status Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="p-4 bg-white rounded-xl border border-slate-200 flex items-center justify-between shadow-sm">
          <div>
            <span className="text-[11px] text-slate-500 font-bold uppercase block">Matrizes Ativas no Rebanho</span>
            <span className="text-lg font-bold font-mono text-emerald-800">{stats.activeEwesCount} Ovelhas</span>
          </div>
          <button
            onClick={() => onSelectTab('ewes')}
            className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-bold"
          >
            Ver Matrizes
          </button>
        </div>

        <div className="p-4 bg-white rounded-xl border border-slate-200 flex items-center justify-between shadow-sm">
          <div>
            <span className="text-[11px] text-slate-500 font-bold uppercase block">Óbitos de Ovelhas Mãe</span>
            <span className="text-lg font-bold font-mono text-rose-700">{stats.deadEwesCount} Mortas</span>
          </div>
          <button
            onClick={() => onSelectTab('ewes')}
            className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-bold"
          >
            Ver Histórico
          </button>
        </div>

        <div className="p-4 bg-white rounded-xl border border-slate-200 flex items-center justify-between shadow-sm">
          <div>
            <span className="text-[11px] text-slate-500 font-bold uppercase block">Partos Gémeos / Múltiplos</span>
            <span className="text-lg font-bold font-mono text-amber-700">{stats.twinBirthsCount} Registados</span>
          </div>
          <span className="text-xs bg-amber-100 text-amber-800 font-bold px-2.5 py-1 rounded-full">
            Alta Produtividade
          </span>
        </div>
      </div>

      {/* Recent Activity Table Container */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
          <div>
            <h3 className="font-bold text-slate-800 text-base flex items-center gap-2">
              <span>📋 Registos Recentes de Parto</span>
              <span className="text-xs font-mono bg-emerald-100 text-emerald-800 px-2.5 py-0.5 rounded-full font-bold">
                Época 2026/2027
              </span>
            </h3>
            <p className="text-xs text-slate-500">
              Registos efetuados no campo ordenados por data e número de ordem
            </p>
          </div>

          <button
            onClick={() => onSelectTab('lambs')}
            className="text-xs text-emerald-800 font-bold hover:underline flex items-center gap-1"
          >
            <Eye className="w-4 h-4" /> Ver Todos os Borregos
          </button>
        </div>

        {/* Date Filter & Export Bar for Recent Births */}
        <div className="p-4 bg-slate-50/80 border-b border-slate-200 space-y-3">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-slate-700 flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-emerald-700" />
                <span>Filtrar por Datas:</span>
              </span>

              <div className="flex items-center gap-1.5">
                <span className="text-[11px] font-medium text-slate-500">De:</span>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="px-2 py-1 bg-white border border-slate-300 rounded-lg text-xs font-medium text-slate-800 focus:ring-1 focus:ring-emerald-500 shadow-2xs"
                />
              </div>

              <div className="flex items-center gap-1.5">
                <span className="text-[11px] font-medium text-slate-500">Até:</span>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="px-2 py-1 bg-white border border-slate-300 rounded-lg text-xs font-medium text-slate-800 focus:ring-1 focus:ring-emerald-500 shadow-2xs"
                />
              </div>

              {(startDate || endDate) && (
                <button
                  onClick={handleClearDates}
                  className="px-2 py-1 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-lg text-[11px] font-bold flex items-center gap-1 transition-all cursor-pointer"
                  title="Limpar filtro de datas"
                >
                  <X className="w-3 h-3" /> Limpar
                </button>
              )}
            </div>

            {/* Presets */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] text-slate-400 font-semibold">Atalhos:</span>
              <button
                onClick={() => handlePresetDays(7)}
                className="px-2.5 py-1 bg-white hover:bg-emerald-50 text-emerald-800 border border-slate-200 hover:border-emerald-300 rounded-lg text-[11px] font-semibold transition-all cursor-pointer shadow-2xs"
              >
                Últimos 7 dias
              </button>
              <button
                onClick={() => handlePresetDays(30)}
                className="px-2.5 py-1 bg-white hover:bg-emerald-50 text-emerald-800 border border-slate-200 hover:border-emerald-300 rounded-lg text-[11px] font-semibold transition-all cursor-pointer shadow-2xs"
              >
                Últimos 30 dias
              </button>
              <button
                onClick={handlePresetThisMonth}
                className="px-2.5 py-1 bg-white hover:bg-emerald-50 text-emerald-800 border border-slate-200 hover:border-emerald-300 rounded-lg text-[11px] font-semibold transition-all cursor-pointer shadow-2xs"
              >
                Este Mês
              </button>
              <button
                onClick={handleClearDates}
                className="px-2.5 py-1 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-lg text-[11px] font-semibold transition-all cursor-pointer shadow-2xs"
              >
                Ver Todos
              </button>
            </div>
          </div>

          {/* Action Row for Date Filtered Report */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2 border-t border-slate-200/60">
            <div className="text-xs font-bold text-emerald-950 flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
              <span>
                {filteredLambs.length} parto(s) encontrado(s) {dateRangeLabel ? `[${dateRangeLabel}]` : 'em toda a época'}
              </span>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <button
                onClick={handleExportDateFilteredPDF}
                className="px-3 py-1.5 bg-emerald-800 hover:bg-emerald-700 text-white font-bold rounded-lg text-xs border border-emerald-900 shadow-2xs flex items-center gap-1.5 transition-all cursor-pointer"
                title="Descarregar relatório em PDF para o período selecionado"
              >
                <FileText className="w-3.5 h-3.5 text-emerald-300" />
                <span>PDF (Datas)</span>
              </button>

              <button
                onClick={handleExportDateFilteredExcel}
                className="px-3 py-1.5 bg-emerald-800 hover:bg-emerald-700 text-white font-bold rounded-lg text-xs border border-emerald-900 shadow-2xs flex items-center gap-1.5 transition-all cursor-pointer"
                title="Descarregar relatório em Excel para o período selecionado"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-300" />
                <span>Excel (Datas)</span>
              </button>

              <button
                onClick={handleSendDateFilteredEmail}
                className="px-3 py-1.5 bg-amber-400 hover:bg-amber-300 text-slate-950 font-black rounded-lg text-xs shadow-2xs flex items-center gap-1.5 transition-all cursor-pointer"
                title="Enviar relatório por Gmail para o período selecionado"
              >
                <Send className="w-3.5 h-3.5 text-slate-900" />
                <span>Enviar por Email (Gmail)</span>
              </button>
            </div>
          </div>
        </div>

        {/* Table View */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="text-xs uppercase text-slate-400 font-medium bg-slate-50 border-b border-slate-100">
              <tr>
                <th className="px-6 py-3">Código</th>
                <th className="px-6 py-3">Brinco Mãe</th>
                <th className="px-6 py-3">Sexo</th>
                <th className="px-6 py-3">Data / Hora</th>
                <th className="px-6 py-3">Estado / Adoção</th>
                <th className="px-6 py-3 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="text-sm divide-y divide-slate-100">
              {filteredLambs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-slate-400 text-xs">
                    {startDate || endDate
                      ? `Nenhum borrego registado no período de datas selecionado (${dateRangeLabel}).`
                      : 'Nenhum borrego registado até ao momento. Clique em "Registar Novo Parto".'}
                  </td>
                </tr>
              ) : (
                filteredLambs.slice(0, 12).map((lamb) => (
                  <tr key={lamb.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-4 font-mono font-bold text-slate-900">
                      {lamb.code}
                    </td>
                    <td className="px-6 py-4 font-mono font-bold text-amber-700">
                      {lamb.biologicalMotherTag}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                        lamb.sex === 'Macho' ? 'bg-blue-100 text-blue-700' : 'bg-pink-100 text-pink-700'
                      }`}>
                        {lamb.sex === 'Macho' ? 'MACHO' : 'FÊMEA'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-xs text-slate-500 font-mono">
                      {lamb.birthDate} {lamb.birthTime && `às ${lamb.birthTime}`}
                    </td>
                    <td className="px-6 py-4 text-xs font-semibold">
                      {lamb.status === 'Morto' ? (
                        <span className="bg-rose-100 text-rose-700 px-2.5 py-1 rounded-full text-xs font-bold">
                          † MORTA
                        </span>
                      ) : lamb.isAdopted ? (
                        <span className="bg-purple-100 text-purple-700 px-2.5 py-1 rounded-full text-xs font-bold">
                          ADOTADO ({lamb.adoptiveMotherTag})
                        </span>
                      ) : (
                        <span className="bg-emerald-100 text-emerald-800 px-2.5 py-1 rounded-full text-xs font-bold">
                          ● VIVO
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-right">
                      {lamb.status === 'Vivo' ? (
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => onOpenAdoptionModal(lamb)}
                            className="text-purple-700 hover:text-purple-900 text-xs font-bold"
                          >
                            Adoção
                          </button>
                          <button
                            onClick={() => onOpenMortalityModal(lamb)}
                            className="text-rose-600 hover:text-rose-800 text-xs font-bold"
                          >
                            BAIXA
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400 font-mono">
                          {lamb.deathDate}
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

      </div>

    </div>
  );
};
