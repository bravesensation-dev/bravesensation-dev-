import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Borrego, Matriz, SeasonStats } from '../types';
import { getEwesWithMortalityWarnings } from './eweHealth';

/**
 * Renders the word "MaClaudi" in Segoe Script font into a PNG data URL for PDF insertion
 */
function getCursiveMaClaudiDataUrl(): string {
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 180;
    canvas.height = 40;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.font = 'bold 22px "Segoe Script", "Brush Script MT", "Comic Sans MS", cursive';
      ctx.fillStyle = '#064e3b';
      ctx.fillText('MaClaudi', 4, 28);
      return canvas.toDataURL('image/png');
    }
  } catch (e) {
    console.error('Error generating cursive text canvas', e);
  }
  return '';
}

/**
 * Generates a clean PDF Birth Report for the current season
 */
export function generateBirthReportPDF(
  lambs: Borrego[],
  ewes: Matriz[],
  stats: SeasonStats,
  season: string = '2026/2027',
  dateRangeLabel?: string
): void {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const currentDate = new Date().toLocaleDateString('pt-PT', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  // Colors
  const primaryGreen: [number, number, number] = [6, 78, 59]; // emerald-900
  const textDark: [number, number, number] = [30, 41, 59]; // slate-800
  const textLight: [number, number, number] = [100, 116, 139]; // slate-500
  const dangerRose: [number, number, number] = [190, 18, 60]; // rose-700

  // Header Banner
  doc.setFillColor(...primaryGreen);
  doc.rect(0, 0, 210, 30, 'F');

  // Title in Header (Top Left)
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.text('HERDADE DA CHAMINÉ - OviGest', 14, 12);

  // Emission Date in Header (Top Right)
  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.text(`Emitido em: ${currentDate}`, 196, 12, { align: 'right' });

  // Subtitle in Header (Bottom Line - Full Width)
  doc.setFontSize(9.5);
  doc.setFont('helvetica', 'normal');
  const subTitleText = `Relatório Oficial de Natalidade Ovina - Época ${season}${dateRangeLabel ? ` [${dateRangeLabel}]` : ''}`;
  doc.text(subTitleText, 14, 22);

  let currentY = 37;

  // Executive KPI Summary Title
  doc.setTextColor(...textDark);
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text('1. Resumo Executivo & Indicadores Globais', 14, currentY);
  currentY += 6;

  // KPI Grid Cards (2x4 table)
  const warningsList = getEwesWithMortalityWarnings(ewes, lambs);

  const kpiData = [
    [
      `Total Nascimentos: ${stats.totalBirths}`,
      `Borregos Vivos: ${stats.liveLambs}`,
      `Óbitos Infantil: ${stats.deadLambs}`,
      `Taxa Mortalidade: ${stats.mortalityRate}%`,
    ],
    [
      `Machos: ${stats.malesCount} | Fêmeas: ${stats.femalesCount}`,
      `Partos Múltiplos: ${stats.twinBirthsCount}`,
      `Adoções Activas: ${stats.activeAdoptions}`,
      `Alertas Mortalidade: ${warningsList.length} Matrizes`,
    ],
  ];

  autoTable(doc, {
    startY: currentY,
    body: kpiData,
    theme: 'grid',
    styles: {
      fontSize: 9,
      fontStyle: 'bold',
      cellPadding: 3,
      textColor: textDark,
      fillColor: [248, 250, 252],
      lineColor: [226, 232, 240],
      lineWidth: 0.2,
    },
    columnStyles: {
      0: { cellWidth: 45 },
      1: { cellWidth: 45 },
      2: { cellWidth: 45 },
      3: { cellWidth: 45 },
    },
  });

  currentY = (doc as any).lastAutoTable.finalY + 10;

  // Section 2: High Mortality Warning Ewes (if any)
  if (warningsList.length > 0) {
    doc.setTextColor(...dangerRose);
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.text(`2. ALERTA: Matrizes com Alta Mortalidade Infantil (${warningsList.length})`, 14, currentY);
    currentY += 4;

    const warningRows = warningsList.map(({ ewe, warning }) => [
      ewe.tagNumber,
      ewe.breed || 'Merino Branco',
      `${warning.deadLambs} de ${warning.totalLambs} mortos`,
      `${warning.mortalityRate}%`,
      warning.reason,
    ]);

    autoTable(doc, {
      startY: currentY,
      head: [['Brinco Matriz', 'Raça', 'Perdas Registadas', 'Taxa %', 'Observações e Alerta de Gestão']],
      body: warningRows,
      theme: 'striped',
      headStyles: {
        fillColor: dangerRose,
        textColor: [255, 255, 255],
        fontSize: 8,
        fontStyle: 'bold',
      },
      styles: {
        fontSize: 8,
        cellPadding: 2.5,
      },
      columnStyles: {
        0: { fontStyle: 'bold', cellWidth: 30 },
        1: { cellWidth: 30 },
        2: { cellWidth: 35 },
        3: { cellWidth: 20, fontStyle: 'bold' },
        4: { cellWidth: 65 },
      },
    });

    currentY = (doc as any).lastAutoTable.finalY + 10;
  }

  // Section 3: Registered Lambs Table
  doc.setTextColor(...textDark);
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text(`3. Registo Detalhado de Borregos (${lambs.length} Cabeças)`, 14, currentY);
  currentY += 4;

  const lambRows = lambs.map((l) => [
    l.code,
    l.biologicalMotherTag,
    l.sex === 'Macho' ? 'MACHO' : 'FÊMEA',
    l.birthType,
    `${l.birthDate} ${l.birthTime || ''}`,
    l.status === 'Vivo'
      ? (l.isAdopted ? `VIVO (Adotado ${l.adoptiveMotherTag})` : 'VIVO')
      : `MORTA (${l.deathReason || 'Óbito'})`,
    l.weightKg ? `${l.weightKg} kg` : '-',
  ]);

  autoTable(doc, {
    startY: currentY,
    head: [['Código', 'Brinco Mãe', 'Sexo', 'Parto', 'Data/Hora', 'Estado / Adoção', 'Peso']],
    body: lambRows,
    theme: 'striped',
    headStyles: {
      fillColor: primaryGreen,
      textColor: [255, 255, 255],
      fontSize: 8,
      fontStyle: 'bold',
    },
    styles: {
      fontSize: 8,
      cellPadding: 2,
    },
    columnStyles: {
      0: { fontStyle: 'bold', cellWidth: 20 },
      1: { fontStyle: 'bold', cellWidth: 28 },
      2: { cellWidth: 22 },
      3: { cellWidth: 22 },
      4: { cellWidth: 32 },
      5: { cellWidth: 46 },
      6: { cellWidth: 15 },
    },
    didParseCell: (data) => {
      if (data.section === 'body' && data.column.index === 5) {
        const text = String(data.cell.raw);
        if (text.startsWith('MORTA')) {
          data.cell.styles.textColor = dangerRose;
          data.cell.styles.fontStyle = 'bold';
        } else if (text.includes('Adotado')) {
          data.cell.styles.textColor = [126, 34, 206]; // purple-700
          data.cell.styles.fontStyle = 'bold';
        }
      }
    },
  });

  // Footer page numbers & Copyright
  const maClaudiImg = getCursiveMaClaudiDataUrl();
  const totalPages = (doc as any).internal.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setFontSize(7.5);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...textLight);

    const prefixText = `Pagina ${i} de ${totalPages} | Sistema OviGest Control - Rastreabilidade Animal | 2026 © Todos os direitos reservados by `;
    doc.text(prefixText, 12, 287);

    const prefixWidth = doc.getTextWidth(prefixText);

    if (maClaudiImg) {
      doc.addImage(maClaudiImg, 'PNG', 12 + prefixWidth, 284, 15, 3.5);
      doc.text('©', 12 + prefixWidth + 15.5, 287);
    } else {
      doc.text('MaClaudi ©', 12 + prefixWidth, 287);
    }
  }

  // Save PDF file
  const cleanSeason = season.replace('/', '_');
  doc.save(`Relatorio_Natalidade_Ovina_${cleanSeason}.pdf`);
}

/**
 * Generates a structured HTML Spreadsheet (.xls) with custom styling,
 * perfect column layout, background colors, and no character encoding issues in Excel / LibreOffice Calc.
 */
export function generateBirthReportExcel(
  lambs: Borrego[],
  ewes: Matriz[],
  stats: SeasonStats,
  season: string = '2026/2027',
  dateRangeLabel?: string
): void {
  const currentDate = new Date().toLocaleDateString('pt-PT', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  const warningsList = getEwesWithMortalityWarnings(ewes, lambs);

  // Group stats by batch
  const batchNames = Array.from(
    new Set(ewes.map(e => e.batch).filter((b): b is string => !!b && b.trim().length > 0))
  );

  const batchRowsHtml = batchNames.map(batchName => {
    const batchEwes = ewes.filter(e => e.batch === batchName);
    const batchEweTags = new Set(batchEwes.map(e => e.tagNumber));
    const batchLambs = lambs.filter(l => batchEweTags.has(l.biologicalMotherTag));
    const totalLambs = batchLambs.length;
    const deadLambs = batchLambs.filter(l => l.status === 'Morto').length;
    const mortality = totalLambs > 0 ? ((deadLambs / totalLambs) * 100).toFixed(1) : '0.0';

    return `
      <tr>
        <td style="font-weight:bold; background-color:#f1f5f9;">${escapeXml(batchName)}</td>
        <td style="text-align:center;">${batchEwes.length}</td>
        <td style="text-align:center; font-weight:bold; color:#047857;">${totalLambs}</td>
        <td style="text-align:center; color:#b91c1c;">${deadLambs}</td>
        <td style="text-align:center; font-weight:bold; color:${Number(mortality) > 10 ? '#b91c1c' : '#334155'};">${mortality}%</td>
      </tr>
    `;
  }).join('');

  const htmlContent = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
    <head>
      <meta http-equiv="Content-Type" content="text/html; charset=utf-8">
      <!--[if gte mso 9]>
      <xml>
        <x:ExcelWorkbook>
          <x:ExcelWorksheets>
            <x:ExcelWorksheet>
              <x:Name>Relatorio Natalidade</x:Name>
              <x:WorksheetOptions>
                <x:DisplayGridlines/>
              </x:WorksheetOptions>
            </x:ExcelWorksheet>
          </x:ExcelWorksheets>
        </x:ExcelWorkbook>
      </xml>
      <![endif]-->
      <style>
        body { font-family: Arial, sans-serif; font-size: 11pt; color: #1e293b; }
        table { border-collapse: collapse; width: 100%; margin-bottom: 20px; }
        th, td { border: 1px solid #cbd5e1; padding: 8px 12px; text-align: left; }
        .header-banner { background-color: #064e3b; color: #ffffff; font-size: 14pt; font-weight: bold; text-align: center; padding: 12px; }
        .subheader { background-color: #047857; color: #ffffff; font-weight: bold; font-size: 11pt; }
        .kpi-title { background-color: #0f172a; color: #f8fafc; font-weight: bold; font-size: 11pt; }
        .kpi-value { font-weight: bold; font-size: 12pt; color: #0f172a; background-color: #f8fafc; text-align: center; }
        .alert-row { background-color: #fef2f2; color: #991b1b; }
        .danger-header { background-color: #be123c; color: #ffffff; font-weight: bold; }
        .section-title { font-size: 12pt; font-weight: bold; color: #064e3b; margin-top: 20px; margin-bottom: 8px; }
      </style>
    </head>
    <body>
      <table>
        <tr>
          <td colspan="8" class="header-banner">
            HERDADE DA CHAMINÉ — OVIGEST<br>
            <span style="font-size:10pt; font-weight:normal;">Relatório Oficial de Natalidade Ovina & Rastreabilidade • Época ${escapeXml(season)}${dateRangeLabel ? ` • [${escapeXml(dateRangeLabel)}]` : ''}</span>
          </td>
        </tr>
        <tr>
          <td colspan="4" style="background-color:#f8fafc; font-weight:bold;">Emitido em: ${escapeXml(currentDate)}</td>
          <td colspan="4" style="background-color:#f8fafc; text-align:right; font-weight:bold; color:#047857;">Estado do Rebanho: ATIVO</td>
        </tr>
      </table>

      <div class="section-title">1. RESUMO EXECUTIVO & INDICADORES GLOBAIS DA HERDADE</div>
      <table>
        <tr class="kpi-title">
          <td colspan="2" style="text-align:center;">NASCIMENTOS TOTAIS</td>
          <td colspan="2" style="text-align:center;">BORREGOS VIVOS</td>
          <td colspan="2" style="text-align:center;">ÓBITOS / BAIXAS</td>
          <td colspan="2" style="text-align:center;">TAXA MORTALIDADE</td>
        </tr>
        <tr>
          <td colspan="2" class="kpi-value" style="color:#0f172a;">${stats.totalBirths}</td>
          <td colspan="2" class="kpi-value" style="color:#047857;">${stats.liveLambs}</td>
          <td colspan="2" class="kpi-value" style="color:#b91c1c;">${stats.deadLambs}</td>
          <td colspan="2" class="kpi-value" style="color:${Number(stats.mortalityRate) > 10 ? '#b91c1c' : '#047857'};">${stats.mortalityRate}%</td>
        </tr>
        <tr class="kpi-title">
          <td colspan="2" style="text-align:center;">MACHOS / FÊMEAS</td>
          <td colspan="2" style="text-align:center;">PARTOS MÚLTIPLOS</td>
          <td colspan="2" style="text-align:center;">ADOÇÕES / MÃES LEITE</td>
          <td colspan="2" style="text-align:center;">ALERTAS MORTALIDADE</td>
        </tr>
        <tr>
          <td colspan="2" class="kpi-value">${stats.malesCount} Machos / ${stats.femalesCount} Fêmeas</td>
          <td colspan="2" class="kpi-value">${stats.twinBirthsCount} Partos</td>
          <td colspan="2" class="kpi-value">${stats.activeAdoptions} Ativas</td>
          <td colspan="2" class="kpi-value" style="color:${warningsList.length > 0 ? '#b91c1c' : '#047857'};">${warningsList.length} Matrizes</td>
        </tr>
      </table>

      ${batchNames.length > 0 ? `
        <div class="section-title">2. DESEMPENHO REPRODUTIVO POR LOTE DE PASTAGEM / COBRIÇÃO</div>
        <table>
          <tr class="subheader">
            <th>Nome do Lote / Cerca</th>
            <th style="text-align:center;">Matrizes no Lote</th>
            <th style="text-align:center;">Nascimentos</th>
            <th style="text-align:center;">Óbitos</th>
            <th style="text-align:center;">Mortalidade %</th>
          </tr>
          ${batchRowsHtml}
        </table>
      ` : ''}

      ${warningsList.length > 0 ? `
        <div class="section-title" style="color:#be123c;">3. ⚠️ MATRIZES COM ALERTA SANITÁRIO DE ALTA MORTALIDADE</div>
        <table>
          <tr class="danger-header">
            <th>Brinco Matriz</th>
            <th>Raça</th>
            <th>Estado</th>
            <th style="text-align:center;">Perdas / Totais</th>
            <th style="text-align:center;">Taxa Mortalidade %</th>
            <th>Causa e Observações Sanidade</th>
          </tr>
          ${warningsList.map(({ ewe, warning }) => `
            <tr class="alert-row">
              <td style="font-weight:bold;">${escapeXml(ewe.tagNumber)}</td>
              <td>${escapeXml(ewe.breed || 'Merino Branco')}</td>
              <td>${escapeXml(ewe.status)}</td>
              <td style="text-align:center; font-weight:bold;">${warning.deadLambs} de ${warning.totalLambs}</td>
              <td style="text-align:center; font-weight:bold; color:#be123c;">${warning.mortalityRate}%</td>
              <td>${escapeXml(warning.reason)}</td>
            </tr>
          `).join('')}
        </table>
      ` : ''}

      <div class="section-title">4. REGISTO DETALHADO DE BORREGOS (${lambs.length} REGISTOS)</div>
      <table>
        <tr class="subheader">
          <th>Nº Ordem</th>
          <th>Código</th>
          <th>Brinco Borrego</th>
          <th>Sexo</th>
          <th>Data Nascimento</th>
          <th>Hora</th>
          <th>Tipo Parto</th>
          <th>Brinco Mãe Biológica</th>
          <th>Mãe Adotiva</th>
          <th>Estado</th>
          <th>Peso (kg)</th>
          <th>Causa Óbito / Observações</th>
        </tr>
        ${lambs.map((l) => `
          <tr style="${l.status === 'Morto' ? 'background-color:#fff1f2;' : ''}">
            <td style="font-weight:bold;">${l.orderNumber}</td>
            <td style="font-weight:bold; color:#047857;">${escapeXml(l.code)}</td>
            <td>${escapeXml(l.tagNumber || '-')}</td>
            <td style="font-weight:bold; color:${l.sex === 'Macho' ? '#1d4ed8' : '#be185d'};">${escapeXml(l.sex.toUpperCase())}</td>
            <td>${escapeXml(l.birthDate)}</td>
            <td>${escapeXml(l.birthTime || '-')}</td>
            <td>${escapeXml(l.birthType)}</td>
            <td style="font-weight:bold;">${escapeXml(l.biologicalMotherTag)}</td>
            <td>${l.adoptiveMotherTag ? escapeXml(l.adoptiveMotherTag) : '-'}</td>
            <td style="font-weight:bold; color:${l.status === 'Vivo' ? '#047857' : '#b91c1c'};">
              ${l.status === 'Vivo' ? (l.isAdopted ? 'VIVO (Adotado)' : 'VIVO') : 'MORTO'}
            </td>
            <td>${l.weightKg ? `${l.weightKg} kg` : '-'}</td>
            <td>${escapeXml(l.deathReason || l.notes || '-')}</td>
          </tr>
        `).join('')}
      </table>

      <div class="section-title">5. INVENTÁRIO COMPLETO DE MATRIZES (${ewes.length} OVELHAS)</div>
      <table>
        <tr class="subheader">
          <th>Brinco Matriz</th>
          <th>Raça</th>
          <th>Estado</th>
          <th>Lote de Pastagem</th>
          <th>Data Cobrição</th>
          <th>Partos Registados</th>
          <th>Observações / Baixa</th>
        </tr>
        ${ewes.map((e) => `
          <tr style="${e.status === 'Morta' ? 'background-color:#fff1f2;' : ''}">
            <td style="font-weight:bold;">${escapeXml(e.tagNumber)}</td>
            <td>${escapeXml(e.breed || 'Merino Branco')}</td>
            <td style="font-weight:bold; color:${e.status === 'Ativa' ? '#047857' : '#b91c1c'};">${escapeXml(e.status)}</td>
            <td>${escapeXml(e.batch || 'Sem Lote')}</td>
            <td>${escapeXml(e.matingDate || '-')}</td>
            <td style="text-align:center; font-weight:bold;">${e.totalBirthsRecorded || 0}</td>
            <td>${escapeXml(e.deathReason || e.notes || '-')}</td>
          </tr>
        `).join('')}
      </table>

      <div style="margin-top: 30px; text-align: center; font-size: 9.5pt; color: #475569; font-family: Arial, sans-serif; border-top: 1px solid #cbd5e1; padding-top: 12px; margin-bottom: 20px;">
        Sistema OviGest Control - Rastreabilidade Animal &nbsp;|&nbsp; 2026 &copy; Todos os direitos reservados by <span style="font-family: 'Segoe Script', 'Brush Script MT', 'Comic Sans MS', cursive; font-weight: bold; font-size: 11pt; color: #064e3b;">MaClaudi</span> &copy;
      </div>
    </body>
    </html>
  `;

  const blob = new Blob(['\uFEFF' + htmlContent], {
    type: 'application/vnd.ms-excel;charset=utf-8;',
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  const cleanSeason = season.replace('/', '_');
  link.setAttribute('download', `Relatorio_Natalidade_Ovina_${cleanSeason}.xls`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Generates plain formatted text suitable for email body or clipboard
 */
export function generateReportEmailBody(
  lambs: Borrego[],
  ewes: Matriz[],
  stats: SeasonStats,
  season: string = '2026/2027',
  dateRangeLabel?: string
): string {
  const currentDate = new Date().toLocaleDateString('pt-PT', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  const warningsList = getEwesWithMortalityWarnings(ewes, lambs);

  let text = `=====================================================\n`;
  text += `   HERDADE DA CHAMINÉ — RELATÓRIO DE NATALIDADE OVINA\n`;
  text += `   Época: ${season}${dateRangeLabel ? ` | Intervalo: ${dateRangeLabel}` : ''} | Emitido em: ${currentDate}\n`;
  text += `=====================================================\n\n`;

  text += `1. INDICADORES GLOBAIS DA HERDADE:\n`;
  text += `-----------------------------------------------------\n`;
  text += `• Total Nascimentos Registados: ${stats.totalBirths}\n`;
  text += `• Borregos Vivos: ${stats.liveLambs}\n`;
  text += `• Óbitos Infantis (Baixas): ${stats.deadLambs}\n`;
  text += `• Taxa de Mortalidade Infantil: ${stats.mortalityRate}%\n`;
  text += `• Machos: ${stats.malesCount} | Fêmeas: ${stats.femalesCount}\n`;
  text += `• Partos Múltiplos (Gémeos/Triplos): ${stats.twinBirthsCount}\n`;
  text += `• Adoções Ativas: ${stats.activeAdoptions}\n`;
  text += `• Ovelhas Matrizes Ativas: ${stats.activeEwesCount}\n\n`;

  if (warningsList.length > 0) {
    text += `2. ⚠️ MATRIZES COM ALERTA DE ALTA MORTALIDADE (${warningsList.length}):\n`;
    text += `-----------------------------------------------------\n`;
    warningsList.forEach(({ ewe, warning }) => {
      text += `• Brinco: ${ewe.tagNumber} (${ewe.breed || 'Merino'})\n`;
      text += `  Perdas: ${warning.deadLambs} de ${warning.totalLambs} (${warning.mortalityRate}% mortalidade)\n`;
      text += `  Motivo: ${warning.reason}\n\n`;
    });
  }

  text += `3. ÚLTIMOS BORREGOS REGISTADOS:\n`;
  text += `-----------------------------------------------------\n`;
  const recentLambs = lambs.slice(0, 10);
  recentLambs.forEach((l) => {
    text += `• Code: ${l.code} | Brinco Mãe: ${l.biologicalMotherTag} | Sexo: ${l.sex} | Data: ${l.birthDate} | Estado: ${l.status}\n`;
  });

  text += `\n-----------------------------------------------------\n`;
  text += `Relatório gerado automaticamente pelo Sistema OviGest — Herdade da Chaminé.\n`;
  text += `2026 © Todos os direitos reservados by MaClaudi ©\n`;

  return text;
}

function escapeXml(unsafe: string): string {
  if (!unsafe) return '';
  return unsafe
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}
