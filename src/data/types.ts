// Positionstypen und Typtabelle (siehe Konzept-Doc, Abschnitt „Positionen als Typen“).

export type PosType = 'QB' | 'RB' | 'WR' | 'TE' | 'OL' | 'DL' | 'LB' | 'DB' | 'K' | 'NEU';

// Angreifer-Typ -> Verteidiger-Typ -> Faktor (fehlende Einträge = 1).
const CHART: Partial<Record<PosType, Partial<Record<PosType, number>>>> = {
  QB: { DB: 2, LB: 2, DL: 0.5 },
  RB: { DL: 2, LB: 0.5 },
  WR: { LB: 2, OL: 2, DB: 0.5 },
  TE: { DB: 2, DL: 0.5 },
  OL: { DL: 2, WR: 0.5 },
  DL: { QB: 2, TE: 2, K: 2, OL: 0.5, RB: 0.5 },
  LB: { RB: 2, QB: 0.5, WR: 0.5 },
  DB: { WR: 2, QB: 0.5, TE: 0.5 },
  K: { DL: 0.5 },
};

export function typeFactor(attack: PosType, defenders: PosType[]): number {
  return defenders.reduce((f, d) => f * (CHART[attack]?.[d] ?? 1), 1);
}

// Farben für Trikot, Helm und Typ-Abzeichen.
export const TYPE_COLORS: Record<PosType, { jersey: number; trim: number; helmet: number }> = {
  QB: { jersey: 0xb3262e, trim: 0xffffff, helmet: 0xd9d9d9 },
  RB: { jersey: 0xe0701c, trim: 0x1d2b53, helmet: 0x1d2b53 },
  WR: { jersey: 0x14a3a8, trim: 0xf5f5f5, helmet: 0xf28c28 },
  TE: { jersey: 0x2c4a7a, trim: 0xc0c8d4, helmet: 0xc0c8d4 },
  OL: { jersey: 0x6b4a2b, trim: 0xf2c230, helmet: 0x2f6b3a },
  DL: { jersey: 0x1c1c1c, trim: 0xf07a1a, helmet: 0xf07a1a },
  LB: { jersey: 0x5b2a86, trim: 0xd8b13a, helmet: 0xd8b13a },
  DB: { jersey: 0xa7adb5, trim: 0x15233f, helmet: 0x15233f },
  K: { jersey: 0xf2f2f2, trim: 0x3a3a3a, helmet: 0x3a3a3a },
  NEU: { jersey: 0x888888, trim: 0xffffff, helmet: 0x666666 },
};
