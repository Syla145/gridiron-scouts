// Reine Kampflogik ohne Grafik, damit sie leicht testbar bleibt.
import { MOVES, type Move, type StatKey } from '../data/moves';
import { RARITY_BASE, speciesByNo } from '../data/players';
import { typeFactor } from '../data/types';
import { calcStats, LEVEL_CAP, maxHp, xpForLevel, type Player } from './state';

export type Stages = Record<StatKey, number>;

export interface Fighter {
  p: Player;
  stages: Stages;
  confused: number; // Runden, die der Spieler noch verunsichert ist
  flinch: boolean;
}

export const newFighter = (p: Player): Fighter => ({
  p,
  stages: { kra: 0, har: 0, tec: 0, ubs: 0, tem: 0 },
  confused: 0,
  flinch: false,
});

export const stageMult = (s: number) => (s >= 0 ? (2 + s) / 2 : 2 / (2 - s));

export function effStat(f: Fighter, k: StatKey): number {
  return calcStats(f.p)[k] * stageMult(f.stages[k]);
}

export interface DamageResult {
  damage: number;
  factor: number;
  crit: boolean;
}

export function calcDamage(
  att: Fighter,
  def: Fighter,
  move: Move,
  rng: () => number = Math.random,
  powerMult = 1,
): DamageResult {
  if (move.effect?.fixed) return { damage: move.effect.fixed, factor: 1, crit: false };
  const physical = move.cat === 'phys';
  const a = effStat(att, physical ? 'kra' : 'tec');
  const d = effStat(def, physical ? 'har' : 'ubs');
  const factor = typeFactor(move.type, speciesByNo(def.p.no).types);
  const stab = speciesByNo(att.p.no).types.includes(move.type) ? 1.2 : 1;
  const critChance = move.effect?.highCrit ? 0.2 : 0.06;
  const crit = rng() < critChance;
  const rand = 0.9 + rng() * 0.2;
  let dmg = ((move.power * powerMult * (a / d) * (att.p.level / 10 + 1)) / 12) * factor * stab * rand;
  if (crit) dmg *= 1.5;
  return { damage: factor === 0 ? 0 : Math.max(1, Math.round(dmg)), factor, crit };
}

export function catchChance(target: Player, contractFactor: number, bonus: boolean): number {
  const base = RARITY_BASE[speciesByNo(target.no).rarity];
  const hpPart = 1 - (target.hp / maxHp(target)) * 0.7;
  return Math.min(1, base * hpPart * contractFactor * (bonus ? 1.5 : 1));
}

export function xpGain(defeated: Player, fromCoach: boolean): number {
  return Math.floor((speciesByNo(defeated.no).xpBase * defeated.level) / 7 * (fromCoach ? 1.5 : 1));
}

export interface LevelUpResult {
  levels: number[];
  newMoves: string[];
}

// EP gutschreiben, Level-Ups und neu lernbare Spielzüge zurückgeben.
export function addXp(p: Player, amount: number): LevelUpResult {
  const res: LevelUpResult = { levels: [], newMoves: [] };
  if (p.level >= LEVEL_CAP) return res;
  p.xp += amount;
  while (p.level < LEVEL_CAP && p.xp >= xpForLevel(p.level + 1)) {
    const oldMax = maxHp(p);
    p.level++;
    p.hp += maxHp(p) - oldMax;
    res.levels.push(p.level);
    for (const [lv, id] of speciesByNo(p.no).learnset) {
      if (lv === p.level && !p.moves.some((m) => m.id === id)) res.newMoves.push(id);
    }
  }
  if (p.level >= LEVEL_CAP) p.xp = xpForLevel(LEVEL_CAP);
  return res;
}

// Gegner-KI: meistens der Spielzug mit dem höchsten erwarteten Schaden.
export function chooseAiMove(me: Fighter, foe: Fighter, rng: () => number = Math.random): number {
  const usable = me.p.moves.map((m, i) => ({ m, i })).filter(({ m }) => m.pp > 0);
  if (usable.length === 0) return -1;
  if (rng() < 0.3) return usable[Math.floor(rng() * usable.length)].i;
  let best = usable[0];
  let bestScore = -1;
  for (const u of usable) {
    const mv = MOVES[u.m.id];
    const score = mv.cat === 'status' ? 15 : calcDamage(me, foe, mv, () => 0.5).damage * (mv.acc / 100);
    if (score > bestScore) {
      bestScore = score;
      best = u;
    }
  }
  return best.i;
}
