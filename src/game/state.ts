import { MOVES, type StatKey } from '../data/moves';
import { speciesByNo } from '../data/players';
import { setLang, type Lang } from '../i18n';

export const LEVEL_CAP = 15;
export const PARTY_MAX = 6;

export interface MoveSlot {
  id: string;
  pp: number;
}

export interface Player {
  no: number;
  level: number;
  xp: number; // Gesamt-EP
  hp: number;
  moves: MoveSlot[];
}

export type ItemId = 'handshake' | 'pro' | 'spray';

export interface GameState {
  lang: Lang;
  party: Player[];
  bench: Player[];
  money: number;
  items: Record<ItemId, number>;
  seen: number[];
  caught: number[];
  flags: Record<string, boolean>;
  pennants: number;
  map: string;
  x: number;
  y: number;
  facing: 'up' | 'down' | 'left' | 'right';
  lastPhysio: { map: string; x: number; y: number };
}

const SAVE_KEY = 'gridiron-scouts-save-v1';

export const xpForLevel = (lv: number) => lv * lv * lv;

export function calcStats(p: Player): Record<'aus' | StatKey, number> {
  const b = speciesByNo(p.no).base;
  const s = (v: number) => Math.floor((v * 2 * p.level) / 100) + 5;
  return {
    aus: Math.floor((b.aus * 2 * p.level) / 100) + p.level + 10,
    kra: s(b.kra),
    har: s(b.har),
    tec: s(b.tec),
    ubs: s(b.ubs),
    tem: s(b.tem),
  };
}

export const maxHp = (p: Player) => calcStats(p).aus;

export function createPlayer(no: number, level: number): Player {
  const sp = speciesByNo(no);
  const known = sp.learnset.filter(([lv]) => lv <= level).map(([, id]) => id);
  const moves = known.slice(-4).map((id) => ({ id, pp: MOVES[id].pp }));
  const p: Player = { no, level, xp: xpForLevel(level), hp: 0, moves };
  p.hp = maxHp(p);
  return p;
}

export function healPlayer(p: Player) {
  p.hp = maxHp(p);
  p.moves.forEach((m) => (m.pp = MOVES[m.id].pp));
}

export function newGame(lang: Lang): GameState {
  return {
    lang,
    party: [],
    bench: [],
    money: 500,
    items: { handshake: 0, pro: 0, spray: 0 },
    seen: [],
    caught: [],
    flags: {},
    pennants: 0,
    map: 'anker',
    x: 15,
    y: 12,
    facing: 'down',
    lastPhysio: { map: 'anker', x: 3, y: 5 },
  };
}

// Aktueller Spielstand (eine Instanz für das ganze Spiel)
export let state: GameState = newGame('de');

export function setState(s: GameState) {
  state = s;
  setLang(s.lang);
}

// localStorage kann in eingebetteten Seiten fehlen oder Fehler werfen, daher abgesichert.
const storage = {
  get: (): string | null => {
    try {
      return localStorage.getItem(SAVE_KEY);
    } catch {
      return null;
    }
  },
  set: (v: string) => {
    try {
      localStorage.setItem(SAVE_KEY, v);
    } catch {
      /* Speichern nicht möglich, Spiel läuft trotzdem weiter */
    }
  },
};

export function saveGame() {
  storage.set(JSON.stringify(state));
}

export function hasSave(): boolean {
  return !!storage.get();
}

export function loadGame(): boolean {
  const raw = storage.get();
  if (!raw) return false;
  try {
    setState({ ...newGame('de'), ...JSON.parse(raw) });
    return true;
  } catch {
    return false;
  }
}

export function markSeen(no: number) {
  if (!state.seen.includes(no)) state.seen.push(no);
}

// Neuer Spieler: in den Kader, sonst auf die Ersatzbank. Gibt true zurück, wenn er auf der Bank landet.
export function addPlayer(p: Player): boolean {
  markSeen(p.no);
  if (!state.caught.includes(p.no)) state.caught.push(p.no);
  if (state.party.length < PARTY_MAX) {
    state.party.push(p);
    return false;
  }
  state.bench.push(p);
  return true;
}

export const partyAlive = () => state.party.some((p) => p.hp > 0);
