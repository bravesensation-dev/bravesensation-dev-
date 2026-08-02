export type EweStatus = 'Ativa' | 'Morta' | 'Inativa';

export interface Matriz {
  id: string;
  tagNumber: string; // Brinco da Ovelha (ex: PT 04821)
  status: EweStatus;
  breed?: string; // ex: Merino Branco, Campaniça
  birthYear?: number;
  totalBirthsRecorded?: number;
  matingDate?: string; // Data de Cobrição (YYYY-MM-DD)
  batch?: string; // Lote de Pastagem ou Cobrição (ex: "Lote Maternidade 1", "Lote Pasto Norte")
  notes?: string;
  createdAt: string;
  deathDate?: string;
  deathReason?: string;
}

export type LambSex = 'Macho' | 'Fêmea';
export type LambStatus = 'Vivo' | 'Morto';
export type BirthType = 'Simples' | 'Duplo' | 'Triplo';

export interface Borrego {
  id: string;
  orderNumber: number; // Número de Ordem de Nascimento
  code: string; // Ex: #001
  tagNumber?: string; // Brinco próprio do borrego (se aplicado)
  sex: LambSex;
  birthDate: string; // YYYY-MM-DD
  birthTime?: string; // HH:mm
  birthType: BirthType;
  biologicalMotherTag: string; // Brinco da Mãe Biológica
  adoptiveMotherTag?: string; // Brinco da Mãe Adotiva (se orfão/amamentado por outra)
  isAdopted?: boolean;
  status: LambStatus;
  deathDate?: string; // Data de Óbito
  deathReason?: string; // Causa do óbito / dados
  weightKg?: number;
  notes?: string;
  season: string; // Época (ex: 2026/2027)
}

export interface AdoptionRecord {
  id: string;
  lambId: string;
  lambOrderNumber: number;
  biologicalMotherTag: string;
  adoptiveMotherTag: string;
  reason: string; // ex: "Morte da mãe biológica", "Rejeição maternal", "Insuficiência de leite"
  date: string;
  notes?: string;
}

export interface FlockFilter {
  search: string;
  status: 'todos' | 'vivos' | 'mortos' | 'adotados';
  sex: 'todos' | 'Macho' | 'Fêmea';
  motherTag: string;
  birthType: 'todos' | 'Simples' | 'Duplo' | 'Triplo';
}

export interface SeasonStats {
  totalBirths: number;
  liveLambs: number;
  deadLambs: number;
  malesCount: number;
  femalesCount: number;
  mortalityRate: number; // %
  activeAdoptions: number;
  activeEwesCount: number;
  deadEwesCount: number;
  twinBirthsCount: number;
}
