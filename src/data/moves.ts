import type { PosType } from './types';

export type MoveCategory = 'phys' | 'tech' | 'status';
export type StatKey = 'kra' | 'har' | 'tec' | 'ubs' | 'tem';

export interface MoveEffect {
  // Werte-Stufen für den Gegner (foe) oder sich selbst (self)
  foe?: Partial<Record<StatKey, number>>;
  self?: Partial<Record<StatKey, number>>;
  confuseChance?: number; // Chance, den Gegner zu verunsichern
  flinchChance?: number; // Chance, dass der Gegner eine Runde aussetzt
  priority?: number; // > 0 = handelt zuerst
  fixed?: number; // fester Schaden, ignoriert Typen und Werte
  highCrit?: boolean;
}

export interface Move {
  id: string;
  name: { de: string; en: string };
  type: PosType;
  cat: MoveCategory;
  power: number;
  acc: number; // 0..100
  pp: number;
  effect?: MoveEffect;
}

const list: Move[] = [
  { id: 'schubser', name: { de: 'Schubser', en: 'Shove' }, type: 'NEU', cat: 'phys', power: 35, acc: 100, pp: 35 },
  { id: 'jubel', name: { de: 'Anheizen', en: 'Hype Up' }, type: 'NEU', cat: 'status', power: 0, acc: 100, pp: 15, effect: { self: { kra: 1, tec: 1 } } },
  { id: 'kurzpass', name: { de: 'Kurzpass', en: 'Short Pass' }, type: 'QB', cat: 'tech', power: 40, acc: 100, pp: 30 },
  { id: 'bombe', name: { de: 'Bombe', en: 'Deep Bomb' }, type: 'QB', cat: 'tech', power: 110, acc: 70, pp: 5 },
  { id: 'playaction', name: { de: 'Play-Action', en: 'Play Action' }, type: 'QB', cat: 'status', power: 0, acc: 100, pp: 15, effect: { foe: { ubs: -1 } } },
  { id: 'powerlauf', name: { de: 'Power-Lauf', en: 'Power Run' }, type: 'RB', cat: 'phys', power: 70, acc: 95, pp: 15 },
  { id: 'spinmove', name: { de: 'Spin-Move', en: 'Spin Move' }, type: 'RB', cat: 'tech', power: 60, acc: 100, pp: 20, effect: { priority: 1 } },
  { id: 'stiffarm', name: { de: 'Stiff-Arm', en: 'Stiff Arm' }, type: 'RB', cat: 'phys', power: 45, acc: 100, pp: 25, effect: { flinchChance: 0.1 } },
  { id: 'slant', name: { de: 'Slant-Route', en: 'Slant Route' }, type: 'WR', cat: 'tech', power: 65, acc: 95, pp: 20 },
  { id: 'fang', name: { de: 'Einhändiger Fang', en: 'One-Hand Catch' }, type: 'WR', cat: 'tech', power: 90, acc: 80, pp: 10, effect: { highCrit: true } },
  { id: 'doppelmove', name: { de: 'Doppel-Move', en: 'Double Move' }, type: 'WR', cat: 'status', power: 0, acc: 100, pp: 15, effect: { self: { tem: 2 } } },
  { id: 'pancake', name: { de: 'Pancake-Block', en: 'Pancake Block' }, type: 'OL', cat: 'phys', power: 75, acc: 90, pp: 15, effect: { foe: { tem: -1 } } },
  { id: 'mauer', name: { de: 'Mauer', en: 'The Wall' }, type: 'OL', cat: 'status', power: 0, acc: 100, pp: 10, effect: { self: { har: 2 } } },
  { id: 'chipblock', name: { de: 'Chip-Block', en: 'Chip Block' }, type: 'OL', cat: 'phys', power: 40, acc: 100, pp: 30 },
  { id: 'sack', name: { de: 'Sack', en: 'Sack' }, type: 'DL', cat: 'phys', power: 95, acc: 85, pp: 10, effect: { confuseChance: 0.2 } },
  { id: 'bullrush', name: { de: 'Bull-Rush', en: 'Bull Rush' }, type: 'DL', cat: 'phys', power: 60, acc: 100, pp: 25 },
  { id: 'swim', name: { de: 'Swim-Move', en: 'Swim Move' }, type: 'DL', cat: 'tech', power: 55, acc: 100, pp: 20 },
  { id: 'press', name: { de: 'Press-Coverage', en: 'Press Coverage' }, type: 'DB', cat: 'status', power: 0, acc: 100, pp: 15, effect: { foe: { tec: -1 } } },
  { id: 'picksix', name: { de: 'Pick-Six', en: 'Pick Six' }, type: 'DB', cat: 'tech', power: 100, acc: 75, pp: 5 },
  { id: 'blitz', name: { de: 'Blitz', en: 'Blitz' }, type: 'LB', cat: 'phys', power: 80, acc: 90, pp: 15 },
  { id: 'hitstick', name: { de: 'Hit-Stick', en: 'Hit Stick' }, type: 'LB', cat: 'phys', power: 70, acc: 95, pp: 15, effect: { flinchChance: 0.1 } },
  { id: 'zonedrop', name: { de: 'Zonen-Drop', en: 'Zone Drop' }, type: 'LB', cat: 'status', power: 0, acc: 100, pp: 15, effect: { self: { ubs: 1, har: 1 } } },
  { id: 'seam', name: { de: 'Seam-Route', en: 'Seam Route' }, type: 'TE', cat: 'tech', power: 70, acc: 95, pp: 15 },
  { id: 'blockroute', name: { de: 'Block und Route', en: 'Block and Release' }, type: 'TE', cat: 'phys', power: 60, acc: 100, pp: 20, effect: { self: { har: 1 } } },
  { id: 'punt', name: { de: 'Punt', en: 'Punt' }, type: 'K', cat: 'tech', power: 50, acc: 100, pp: 25 },
  { id: 'feldtor', name: { de: 'Feldtor', en: 'Field Goal' }, type: 'K', cat: 'tech', power: 1, acc: 90, pp: 10, effect: { fixed: 30 } },
  { id: 'onside', name: { de: 'Onside-Kick', en: 'Onside Kick' }, type: 'K', cat: 'status', power: 0, acc: 100, pp: 10, effect: { foe: { tem: -1 }, self: { tem: 1 } } },
  { id: 'jam', name: { de: 'Jam', en: 'Jam' }, type: 'DB', cat: 'phys', power: 45, acc: 100, pp: 25, effect: { flinchChance: 0.1 } },
];

export const MOVES: Record<string, Move> = Object.fromEntries(list.map((m) => [m.id, m]));
