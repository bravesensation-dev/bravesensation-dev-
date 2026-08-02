export interface GestationInfo {
  matingDateFormatted: string;
  expectedBirthFormatted: string;
  elapsedDays: number;
  remainingDays: number;
  progressPercent: number;
  isOverdueOrImminent: boolean;
  statusText: string;
  badgeColorClass: string;
  barColorClass: string;
}

export function calculateGestation(matingDateStr?: string): GestationInfo | null {
  if (!matingDateStr) return null;

  const matingDate = new Date(matingDateStr);
  if (isNaN(matingDate.getTime())) return null;

  const GESTATION_PERIOD_DAYS = 150; // Standard ewe gestation is ~150 days

  // Expected birth date = mating date + 150 days
  const expectedDate = new Date(matingDate);
  expectedDate.setDate(expectedDate.getDate() + GESTATION_PERIOD_DAYS);

  const now = new Date();
  
  // Calculate elapsed days
  const diffTime = now.getTime() - matingDate.getTime();
  const elapsedDays = Math.max(0, Math.floor(diffTime / (1000 * 60 * 60 * 24)));
  const remainingDays = Math.max(0, GESTATION_PERIOD_DAYS - elapsedDays);
  const progressPercent = Math.min(100, Math.round((elapsedDays / GESTATION_PERIOD_DAYS) * 100));

  const matingDateFormatted = matingDate.toLocaleDateString('pt-PT');
  const expectedBirthFormatted = expectedDate.toLocaleDateString('pt-PT');

  let statusText = '';
  let badgeColorClass = 'bg-emerald-100 text-emerald-800 border-emerald-300';
  let barColorClass = 'bg-emerald-500';
  let isOverdueOrImminent = false;

  if (progressPercent >= 100 || remainingDays <= 0) {
    statusText = 'Parto Iminente / Concluído (100%)';
    badgeColorClass = 'bg-rose-100 text-rose-800 border-rose-300 animate-pulse';
    barColorClass = 'bg-rose-600';
    isOverdueOrImminent = true;
  } else if (remainingDays <= 15) {
    statusText = `Parto Próximo! Faltam ${remainingDays} dias (${progressPercent}%)`;
    badgeColorClass = 'bg-amber-100 text-amber-900 border-amber-300 font-bold';
    barColorClass = 'bg-amber-500';
    isOverdueOrImminent = true;
  } else {
    statusText = `Faltam ${remainingDays} dias (Previsto: ${expectedBirthFormatted})`;
    if (progressPercent > 60) {
      badgeColorClass = 'bg-blue-100 text-blue-800 border-blue-300';
      barColorClass = 'bg-blue-600';
    } else {
      badgeColorClass = 'bg-emerald-100 text-emerald-800 border-emerald-300';
      barColorClass = 'bg-emerald-500';
    }
  }

  return {
    matingDateFormatted,
    expectedBirthFormatted,
    elapsedDays,
    remainingDays,
    progressPercent,
    isOverdueOrImminent,
    statusText,
    badgeColorClass,
    barColorClass
  };
}
