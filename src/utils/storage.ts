import { Matriz, Borrego, AdoptionRecord, SeasonStats } from '../types';
import { INITIAL_EWES, INITIAL_LAMBS, INITIAL_ADOPTIONS, INITIAL_SEASON } from '../data/initialData';

const EWES_KEY = 'gestao_ovina_ewes_v1';
const LAMBS_KEY = 'gestao_ovina_lambs_v1';
const ADOPTIONS_KEY = 'gestao_ovina_adoptions_v1';
const OUTDOOR_MODE_KEY = 'gestao_ovina_outdoor_mode';

export function getStoredEwes(): Matriz[] {
  try {
    const raw = localStorage.getItem(EWES_KEY);
    if (!raw) {
      localStorage.setItem(EWES_KEY, JSON.stringify(INITIAL_EWES));
      return INITIAL_EWES;
    }
    return JSON.parse(raw);
  } catch (e) {
    console.error("Error reading ewes storage", e);
    return INITIAL_EWES;
  }
}

export function saveEwes(ewes: Matriz[]): void {
  try {
    localStorage.setItem(EWES_KEY, JSON.stringify(ewes));
  } catch (e) {
    console.error("Error saving ewes storage", e);
  }
}

export function getStoredLambs(): Borrego[] {
  try {
    const raw = localStorage.getItem(LAMBS_KEY);
    if (!raw) {
      localStorage.setItem(LAMBS_KEY, JSON.stringify(INITIAL_LAMBS));
      return INITIAL_LAMBS;
    }
    return JSON.parse(raw);
  } catch (e) {
    console.error("Error reading lambs storage", e);
    return INITIAL_LAMBS;
  }
}

export function saveLambs(lambs: Borrego[]): void {
  try {
    localStorage.setItem(LAMBS_KEY, JSON.stringify(lambs));
  } catch (e) {
    console.error("Error saving lambs storage", e);
  }
}

export function getStoredAdoptions(): AdoptionRecord[] {
  try {
    const raw = localStorage.getItem(ADOPTIONS_KEY);
    if (!raw) {
      localStorage.setItem(ADOPTIONS_KEY, JSON.stringify(INITIAL_ADOPTIONS));
      return INITIAL_ADOPTIONS;
    }
    return JSON.parse(raw);
  } catch (e) {
    console.error("Error reading adoptions storage", e);
    return INITIAL_ADOPTIONS;
  }
}

export function saveAdoptions(adoptions: AdoptionRecord[]): void {
  try {
    localStorage.setItem(ADOPTIONS_KEY, JSON.stringify(adoptions));
  } catch (e) {
    console.error("Error saving adoptions storage", e);
  }
}

export function calculateSeasonStats(lambs: Borrego[], ewes: Matriz[]): SeasonStats {
  const totalBirths = lambs.length;
  const liveLambs = lambs.filter(l => l.status === 'Vivo').length;
  const deadLambs = lambs.filter(l => l.status === 'Morto').length;
  const malesCount = lambs.filter(l => l.sex === 'Macho').length;
  const femalesCount = lambs.filter(l => l.sex === 'Fêmea').length;
  const mortalityRate = totalBirths > 0 ? Math.round((deadLambs / totalBirths) * 1000) / 10 : 0;
  
  const activeAdoptions = lambs.filter(l => l.isAdopted || !!l.adoptiveMotherTag).length;
  const activeEwesCount = ewes.filter(e => e.status === 'Ativa').length;
  const deadEwesCount = ewes.filter(e => e.status === 'Morta').length;
  const twinBirthsCount = lambs.filter(l => l.birthType === 'Duplo' || l.birthType === 'Triplo').length;

  return {
    totalBirths,
    liveLambs,
    deadLambs,
    malesCount,
    femalesCount,
    mortalityRate,
    activeAdoptions,
    activeEwesCount,
    deadEwesCount,
    twinBirthsCount,
  };
}

// Get next available lamb order number
export function getNextOrderNumber(lambs: Borrego[]): number {
  if (lambs.length === 0) return 1;
  const max = Math.max(...lambs.map(l => l.orderNumber || 0));
  return max + 1;
}

// Format order number for display (e.g. 1 -> #001)
export function formatLambCode(num: number): string {
  return `#${num.toString().padStart(3, '0')}`;
}

// Export data to CSV
export function exportLambsToCSV(lambs: Borrego[]): string {
  const headers = [
    'N_Ordem',
    'Codigo',
    'Brinco_Borrego',
    'Sexo',
    'Data_Nascimento',
    'Hora',
    'Tipo_Parto',
    'Brinco_Mae_Biologica',
    'Brinco_Mae_Adotiva',
    'Estado',
    'Data_Obito',
    'Causa_Obito',
    'Peso_Kg',
    'Observacoes'
  ];

  const rows = lambs.map(l => [
    l.orderNumber,
    l.code,
    l.tagNumber || '',
    l.sex,
    l.birthDate,
    l.birthTime || '',
    l.birthType,
    l.biologicalMotherTag,
    l.adoptiveMotherTag || '',
    l.status,
    l.deathDate || '',
    `"${(l.deathReason || '').replace(/"/g, '""')}"`,
    l.weightKg || '',
    `"${(l.notes || '').replace(/"/g, '""')}"`
  ]);

  return [headers.join(';'), ...rows.map(r => r.join(';'))].join('\n');
}

export function downloadCSV(content: string, filename: string): void {
  const blob = new Blob(['\uFEFF' + content], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export function resetToSampleData(): { ewes: Matriz[]; lambs: Borrego[]; adoptions: AdoptionRecord[] } {
  localStorage.setItem(EWES_KEY, JSON.stringify(INITIAL_EWES));
  localStorage.setItem(LAMBS_KEY, JSON.stringify(INITIAL_LAMBS));
  localStorage.setItem(ADOPTIONS_KEY, JSON.stringify(INITIAL_ADOPTIONS));
  return {
    ewes: INITIAL_EWES,
    lambs: INITIAL_LAMBS,
    adoptions: INITIAL_ADOPTIONS,
  };
}

export function clearAllDataToZero(): { ewes: Matriz[]; lambs: Borrego[]; adoptions: AdoptionRecord[] } {
  const emptyEwes: Matriz[] = [];
  const emptyLambs: Borrego[] = [];
  const emptyAdoptions: AdoptionRecord[] = [];
  localStorage.setItem(EWES_KEY, JSON.stringify(emptyEwes));
  localStorage.setItem(LAMBS_KEY, JSON.stringify(emptyLambs));
  localStorage.setItem(ADOPTIONS_KEY, JSON.stringify(emptyAdoptions));
  return {
    ewes: emptyEwes,
    lambs: emptyLambs,
    adoptions: emptyAdoptions,
  };
}

const LAST_BACKUP_KEY = 'gestao_ovina_last_backup_time';

export function forceManualBackup(ewes: Matriz[], lambs: Borrego[], adoptions: AdoptionRecord[]): { timestamp: string; sizeKB: string } {
  try {
    saveEwes(ewes);
    saveLambs(lambs);
    saveAdoptions(adoptions);
    const now = new Date().toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' });
    localStorage.setItem(LAST_BACKUP_KEY, now);

    const totalBytes = (localStorage.getItem(EWES_KEY)?.length || 0) +
                       (localStorage.getItem(LAMBS_KEY)?.length || 0) +
                       (localStorage.getItem(ADOPTIONS_KEY)?.length || 0);
    const sizeKB = (totalBytes / 1024).toFixed(1);

    return { timestamp: now, sizeKB };
  } catch (e) {
    console.error("Error performing manual backup", e);
    return { timestamp: 'Erro', sizeKB: '0' };
  }
}

export function getLastBackupTime(): string | null {
  try {
    return localStorage.getItem(LAST_BACKUP_KEY);
  } catch {
    return null;
  }
}

const ADMIN_PIN_KEY = 'gestao_ovina_admin_pin_v1';
const DEFAULT_PIN = '1234';

export function getStoredPin(): string {
  try {
    const raw = localStorage.getItem(ADMIN_PIN_KEY);
    if (!raw) {
      localStorage.setItem(ADMIN_PIN_KEY, DEFAULT_PIN);
      return DEFAULT_PIN;
    }
    return raw;
  } catch {
    return DEFAULT_PIN;
  }
}

export function savePin(newPin: string): void {
  try {
    localStorage.setItem(ADMIN_PIN_KEY, newPin);
  } catch (e) {
    console.error("Error saving PIN", e);
  }
}

export function verifyPin(inputPin: string): boolean {
  const currentPin = getStoredPin();
  return inputPin.trim() === currentPin.trim();
}


