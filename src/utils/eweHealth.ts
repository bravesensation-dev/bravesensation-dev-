import { Matriz, Borrego } from '../types';

export interface EweMortalityWarning {
  hasWarning: boolean;
  totalLambs: number;
  deadLambs: number;
  liveLambs: number;
  mortalityRate: number; // percentage 0-100
  reason: string;
  severity: 'high' | 'medium';
}

/**
  Checks if a ewe (matriz) has a history of high lamb mortality
  Criteria:
  - 2 or more dead lambs registered
  - OR 50%+ mortality rate with at least 2 total lambs registered
 */
export function checkEweMortalityWarning(
  eweTag: string,
  lambs: Borrego[]
): EweMortalityWarning {
  const eweLambs = lambs.filter(
    (l) => l.biologicalMotherTag === eweTag
  );

  const totalLambs = eweLambs.length;
  const deadLambs = eweLambs.filter((l) => l.status === 'Morto').length;
  const liveLambs = eweLambs.filter((l) => l.status === 'Vivo').length;

  if (totalLambs === 0) {
    return {
      hasWarning: false,
      totalLambs: 0,
      deadLambs: 0,
      liveLambs: 0,
      mortalityRate: 0,
      reason: '',
      severity: 'medium',
    };
  }

  const mortalityRate = Math.round((deadLambs / totalLambs) * 100);

  if (deadLambs >= 2) {
    return {
      hasWarning: true,
      totalLambs,
      deadLambs,
      liveLambs,
      mortalityRate,
      reason: `Histórico crítico: ${deadLambs} óbitos de borregos registados (${mortalityRate}% de mortalidade).`,
      severity: 'high',
    };
  }

  if (totalLambs >= 2 && mortalityRate >= 50) {
    return {
      hasWarning: true,
      totalLambs,
      deadLambs,
      liveLambs,
      mortalityRate,
      reason: `Taxa de mortalidade elevada (${mortalityRate}%) com ${deadLambs} óbitos em ${totalLambs} borregos.`,
      severity: 'high',
    };
  }

  if (totalLambs === 1 && deadLambs === 1) {
    return {
      hasWarning: true,
      totalLambs,
      deadLambs,
      liveLambs,
      mortalityRate: 100,
      reason: `Perda da única cria registada (100% de mortalidade). Necessita acompanhamento ao próximo parto.`,
      severity: 'medium',
    };
  }

  return {
    hasWarning: false,
    totalLambs,
    deadLambs,
    liveLambs,
    mortalityRate,
    reason: '',
    severity: 'medium',
  };
}

export function getEwesWithMortalityWarnings(
  ewes: Matriz[],
  lambs: Borrego[]
): { ewe: Matriz; warning: EweMortalityWarning }[] {
  return ewes
    .map((ewe) => ({
      ewe,
      warning: checkEweMortalityWarning(ewe.tagNumber, lambs),
    }))
    .filter((item) => item.warning.hasWarning);
}
