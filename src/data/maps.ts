import type { I18nKey } from '../i18n';

// Kachel-Legende:
//  T Baum   . Gras   , Weg   g Bolzplatz-Rasen (Begegnungen)   W Wasser   f Blumen   F Zaun
//  R Dach   H Hauswand   P Tür Physio-Station   S Tür Fanshop   D Haustür
//  A Stadionmauer   G Stadiontor   B Schild

export type Dir = 'up' | 'down' | 'left' | 'right';

export interface Warp {
  x: number;
  y: number;
  to: string;
  tx: number;
  ty: number;
}

export interface CoachDef {
  id: string;
  name: string;
  team: [number, number][]; // [Spieler-Nr., Level]
  pre: I18nKey;
  post: I18nKey;
  reward: number;
  sight: number; // 0 = nur ansprechen
  boss?: boolean;
}

export interface NpcDef {
  x: number;
  y: number;
  facing: Dir;
  look: number; // Farbvariante der Figur
  talk?: I18nKey[];
  special?: 'elsbeth' | 'bjarne';
  coach?: CoachDef;
}

export interface Encounter {
  no: number;
  weight: number;
  min: number;
  max: number;
}

export interface MapDef {
  id: string;
  rows: string[];
  warps: Warp[];
  npcs: NpcDef[];
  sign: I18nKey;
  physioSpot?: { x: number; y: number };
  encounters?: Encounter[];
  encounterRate?: number;
}

export const MAPS: Record<string, MapDef> = {
  anker: {
    id: 'anker',
    rows: [
      'TTTTTTTTT,,TTTTTTTTT',
      'T......f.,,.f......T',
      'T.RRRR...,,...RRRR.T',
      'T.HHHH...,,...HHHH.T',
      'T.HPHH...,,...HHSH.T',
      'T.......B,,........T',
      'T.,,,,,,,,,,,,,,,,.T',
      'T..........,.......T',
      'T..AAAAAA..,..RRR..T',
      'T..AAAAAA..,..HHH..T',
      'T..AAGAAA..,..HDH..T',
      'T..........,.......T',
      'T.f....f...,....f..T',
      'TWWWWWWWWWWWWWWWWWWT',
      'TWWWWWWWWWWWWWWWWWWT',
      'TTTTTTTTTTTTTTTTTTTT',
    ],
    warps: [
      { x: 9, y: 0, to: 'route1', tx: 9, ty: 28 },
      { x: 10, y: 0, to: 'route1', tx: 10, ty: 28 },
    ],
    npcs: [
      { x: 12, y: 7, facing: 'left', look: 1, special: 'elsbeth' },
      { x: 6, y: 11, facing: 'down', look: 2, talk: ['npc.kid'] },
      { x: 18, y: 12, facing: 'left', look: 3, talk: ['npc.fisher'] },
    ],
    sign: 'world.sign.anker',
    physioSpot: { x: 3, y: 5 },
  },
  route1: {
    id: 'route1',
    rows: [
      'TTTTTTTTT,,TTTTTTTTT',
      'T........,,........T',
      'T.ggggg..,,..ggggg.T',
      'T.ggggg..,,..ggggg.T',
      'T.ggggg..,,..ggggg.T',
      'T........,,........T',
      'TTTTTTT..,,..TTTTTTT',
      'T........,,........T',
      'T..gggggg,,gggggg..T',
      'T..gggggg,,gggggg..T',
      'T..gggggg,,gggggg..T',
      'T........,,........T',
      'TFFFFFF..,,..FFFFFFT',
      'T........,,........T',
      'T.TT.....,,.....TT.T',
      'T........,,........T',
      'T..ggg...,,...ggg..T',
      'T..ggg...,,...ggg..T',
      'T........,,........T',
      'TTTTT....,,....TTTTT',
      'T........,,........T',
      'T.ggggggg,,ggggggg.T',
      'T.ggggggg,,ggggggg.T',
      'T........,,........T',
      'T..f.....,,.....f..T',
      'T........,,..B.....T',
      'TTTTTT...,,...TTTTTT',
      'T........,,........T',
      'T........,,........T',
      'TTTTTTTTT,,TTTTTTTTT',
    ],
    warps: [
      { x: 9, y: 0, to: 'ahorn', tx: 9, ty: 14 },
      { x: 10, y: 0, to: 'ahorn', tx: 10, ty: 14 },
      { x: 9, y: 29, to: 'anker', tx: 9, ty: 1 },
      { x: 10, y: 29, to: 'anker', tx: 10, ty: 1 },
    ],
    npcs: [
      {
        x: 8, y: 20, facing: 'right', look: 4,
        coach: { id: 'lasse', name: 'Coach Lasse', team: [[7, 4]], pre: 'coach.lasse.pre', post: 'coach.lasse.post', reward: 120, sight: 3 },
      },
      {
        x: 11, y: 13, facing: 'left', look: 5,
        coach: { id: 'mira', name: 'Coach Mira', team: [[4, 5], [11, 5]], pre: 'coach.mira.pre', post: 'coach.mira.post', reward: 180, sight: 3 },
      },
      {
        x: 8, y: 7, facing: 'right', look: 6,
        coach: { id: 'henrik', name: 'Coach Henrik', team: [[10, 7]], pre: 'coach.henrik.pre', post: 'coach.henrik.post', reward: 240, sight: 3 },
      },
    ],
    sign: 'world.sign.route1',
    encounterRate: 0.12,
    encounters: [
      { no: 4, weight: 20, min: 2, max: 5 },
      { no: 5, weight: 18, min: 2, max: 5 },
      { no: 7, weight: 20, min: 2, max: 5 },
      { no: 11, weight: 18, min: 3, max: 5 },
      { no: 8, weight: 8, min: 3, max: 6 },
      { no: 6, weight: 6, min: 4, max: 6 },
      { no: 9, weight: 6, min: 4, max: 6 },
      { no: 10, weight: 6, min: 4, max: 6 },
      { no: 12, weight: 2, min: 5, max: 7 },
    ],
  },
  ahorn: {
    id: 'ahorn',
    rows: [
      'TTTTTTTTTTTTTTTTTTTT',
      'T..AAAAAAAAAAAAAA..T',
      'T..AAAAAAAAAAAAAA..T',
      'T..AAAAAAGGAAAAAA..T',
      'T........,,........T',
      'T.f......,,.....f..T',
      'T.,,,,,,,,,,,,,,,,.T',
      'T.RRRR...,,...RRRR.T',
      'T.HHHH...,,...HHHH.T',
      'T.HPHH...,,.B.HHSH.T',
      'T........,,........T',
      'T.f......,,.....f..T',
      'T........,,........T',
      'TTTTTTT..,,..TTTTTTT',
      'T........,,........T',
      'TTTTTTTTT,,TTTTTTTTT',
    ],
    warps: [
      { x: 9, y: 15, to: 'route1', tx: 9, ty: 1 },
      { x: 10, y: 15, to: 'route1', tx: 10, ty: 1 },
    ],
    npcs: [
      {
        x: 9, y: 4, facing: 'down', look: 7, special: 'bjarne',
        coach: { id: 'bjarne', name: 'Coach Bjarne', team: [[9, 9], [5, 10]], pre: 'coach.bjarne.pre', post: 'coach.bjarne.post', reward: 800, sight: 0, boss: true },
      },
      { x: 4, y: 11, facing: 'right', look: 2, talk: ['npc.ahornkid'] },
      { x: 15, y: 4, facing: 'left', look: 3, talk: ['npc.fan'] },
    ],
    sign: 'world.sign.ahorn',
    physioSpot: { x: 3, y: 10 },
  },
};

export const SOLID = new Set(['T', 'W', 'R', 'H', 'P', 'S', 'D', 'A', 'G', 'F', 'B']);
