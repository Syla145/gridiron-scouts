import type { PosType } from './types';

// Alle Namen sind frei erfunden und beziehen sich nicht auf echte Personen.

export type Rarity = 'common' | 'mid' | 'rare';

export interface BaseStats {
  aus: number;
  kra: number;
  har: number;
  tec: number;
  ubs: number;
  tem: number;
}

export interface PlayerSpecies {
  no: number;
  name: string;
  types: PosType[];
  rarity: Rarity;
  base: BaseStats;
  xpBase: number;
  number: number; // Trikotnummer fürs Sprite
  skin: number; // Hautton fürs Sprite
  learnset: [number, string][]; // [Level, Spielzug-ID]
  found: { de: string; en: string };
}

const SKINS = [0xf1c27d, 0xc68642, 0x8d5524, 0xe0ac69, 0xffdbac, 0x6b3e26];

const S = (
  no: number,
  name: string,
  types: PosType[],
  rarity: Rarity,
  base: [number, number, number, number, number, number],
  number: number,
  learnset: [number, string][],
  found: [string, string],
): PlayerSpecies => ({
  no,
  name,
  types,
  rarity,
  base: { aus: base[0], kra: base[1], har: base[2], tec: base[3], ubs: base[4], tem: base[5] },
  xpBase: Math.round((base.reduce((a, b) => a + b, 0) / 6) * 1.1),
  number,
  skin: SKINS[no % SKINS.length],
  learnset,
  found: { de: found[0], en: found[1] },
});

export const SPECIES: PlayerSpecies[] = [
  S(1, 'Dario Vennick', ['QB'], 'rare', [55, 45, 40, 80, 70, 65], 7, [[1, 'schubser'], [1, 'kurzpass'], [5, 'playaction'], [9, 'jubel'], [13, 'bombe']], ['Startspieler', 'Starter']),
  S(2, 'Tobin Kessler', ['RB'], 'rare', [65, 75, 55, 45, 50, 70], 22, [[1, 'schubser'], [1, 'stiffarm'], [6, 'spinmove'], [9, 'jubel'], [12, 'powerlauf']], ['Startspieler', 'Starter']),
  S(3, 'Nico Fairweather', ['DB'], 'rare', [58, 55, 50, 60, 70, 75], 24, [[1, 'schubser'], [1, 'jam'], [5, 'press'], [13, 'picksix']], ['Startspieler', 'Starter']),
  S(4, 'Malik Ostrander', ['WR'], 'common', [50, 45, 40, 70, 55, 90], 81, [[1, 'schubser'], [3, 'slant'], [8, 'doppelmove'], [13, 'fang']], ['Route 1', 'Route 1']),
  S(5, 'Grant Mulvey', ['OL'], 'common', [85, 70, 85, 30, 50, 30], 64, [[1, 'schubser'], [1, 'chipblock'], [6, 'mauer'], [12, 'pancake']], ['Route 1', 'Route 1']),
  S(6, 'Ezra Torvik', ['DL'], 'mid', [65, 85, 60, 40, 45, 55], 93, [[1, 'schubser'], [1, 'bullrush'], [7, 'swim'], [13, 'sack']], ['Route 1', 'Route 1']),
  S(7, 'Otis Pembrook', ['RB'], 'common', [60, 65, 60, 50, 50, 60], 30, [[1, 'schubser'], [4, 'stiffarm'], [9, 'powerlauf']], ['Route 1', 'Route 1']),
  S(8, 'Jules Marchetti', ['WR'], 'mid', [52, 50, 45, 65, 60, 80], 11, [[1, 'schubser'], [5, 'slant'], [10, 'fang']], ['Route 1', 'Route 1']),
  S(9, 'Bo Stellan', ['OL'], 'mid', [90, 65, 80, 35, 55, 25], 71, [[1, 'chipblock'], [8, 'mauer'], [14, 'pancake']], ['Route 1', 'Route 1']),
  S(10, 'Ivo Rask', ['DL'], 'mid', [70, 80, 65, 35, 45, 50], 97, [[1, 'schubser'], [1, 'bullrush'], [9, 'swim'], [15, 'sack']], ['Route 1', 'Route 1']),
  S(11, 'Fenn Albright', ['DB'], 'common', [55, 50, 55, 55, 65, 70], 39, [[1, 'jam'], [6, 'press'], [14, 'picksix']], ['Route 1', 'Route 1']),
  S(12, 'Casimir Lund', ['QB'], 'rare', [60, 50, 45, 85, 75, 60], 12, [[1, 'kurzpass'], [6, 'playaction'], [11, 'bombe']], ['Route 1, selten', 'Route 1, rare']),
];

export const speciesByNo = (no: number): PlayerSpecies => {
  const s = SPECIES.find((p) => p.no === no);
  if (!s) throw new Error(`Unbekannter Spieler ${no}`);
  return s;
};

export const STARTERS = [1, 2, 3];

export const RARITY_BASE: Record<Rarity, number> = { common: 0.45, mid: 0.25, rare: 0.08 };
