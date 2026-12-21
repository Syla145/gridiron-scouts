// Menüs, die in der Welt und teils im Kampf gebraucht werden.
import { MOVES } from '../data/moves';
import { SPECIES, speciesByNo } from '../data/players';
import { getLang, t, type I18nKey } from '../i18n';
import type { Ui } from '../ui/Ui';
import { calcStats, LEVEL_CAP, maxHp, state, xpForLevel, type ItemId, type Player } from './state';

export const playerLine = (p: Player) => {
  const sp = speciesByNo(p.no);
  return `${sp.name.padEnd(17)} ${sp.types.join('/').padEnd(3)} Lv${String(p.level).padStart(2)}  ${String(p.hp).padStart(3)}/${maxHp(p)}`;
};

export function playerDetails(p: Player): string[] {
  const sp = speciesByNo(p.no);
  const st = calcStats(p);
  const toNext = p.level >= LEVEL_CAP ? 0 : xpForLevel(p.level + 1) - p.xp;
  const lang = getLang();
  return [
    `#${String(sp.no).padStart(3, '0')}  ${sp.name}  ·  ${sp.types.join('/')}  ·  #${sp.number}`,
    '',
    t('stats.xp', { lv: p.level, n: toNext }),
    t('stats.line', { hp: p.hp, max: st.aus, kra: st.kra, har: st.har, tec: st.tec, ubs: st.ubs, tem: st.tem }),
    '',
    t('stats.moves', { list: '' }),
    ...p.moves.map((m) => {
      const mv = MOVES[m.id];
      const pow = mv.power ? `${mv.power}` : '–';
      return `  ${mv.name[lang].padEnd(18)} ${mv.type.padEnd(4)} ${pow.padStart(3)}  ${m.pp}/${mv.pp}`;
    }),
  ];
}

export async function squadMenu(ui: Ui) {
  if (state.party.length === 0) {
    await ui.say(t('squad.empty'));
    return;
  }
  let sel = 0;
  while (true) {
    const pick = await ui.choose(state.party.map(playerLine), { x: 20, y: 20, width: 600, fontSize: 18, initial: sel });
    if (pick < 0) return;
    sel = pick;
    const p = state.party[pick];
    const act = await ui.choose([t('squad.details'), t('squad.lead'), t('squad.cancel')], { fontSize: 18 });
    if (act === 0) await ui.info(playerDetails(p));
    if (act === 1 && pick > 0) {
      state.party.splice(pick, 1);
      state.party.unshift(p);
      sel = 0;
      await ui.say(t('squad.ledNow', { name: speciesByNo(p.no).name }));
    }
  }
}

export async function dexMenu(ui: Ui) {
  const lang = getLang();
  const header = t('dex.header', { seen: state.seen.length, caught: state.caught.length });
  const lines = SPECIES.map((sp) => {
    const no = String(sp.no).padStart(3, '0');
    if (state.caught.includes(sp.no)) return `${no} ${sp.name.padEnd(17)} ${sp.types.join('/').padEnd(3)} ★ ${t('dex.caught')}`;
    if (state.seen.includes(sp.no)) return `${no} ${sp.name.padEnd(17)} ${sp.types.join('/').padEnd(3)}   ${t('dex.seen')}`;
    return `${no} ${t('dex.unknown')}`;
  });
  let sel = 0;
  const close = await ui.say(header, { noWait: true });
  while (true) {
    const pick = await ui.choose(lines, { x: 20, y: 12, width: 600, fontSize: 16, initial: sel });
    if (pick < 0) break;
    sel = pick;
    const sp = SPECIES[pick];
    if (!state.seen.includes(sp.no) && !state.caught.includes(sp.no)) continue;
    const b = sp.base;
    await ui.info([
      t('dex.entry', { name: sp.name, type: sp.types.join('/'), found: sp.found[lang] }),
      '',
      t('dex.base', { aus: b.aus, kra: b.kra, har: b.har, tec: b.tec, ubs: b.ubs, tem: b.tem }),
    ]);
  }
  close();
}

export const ITEM_ORDER: ItemId[] = ['handshake', 'pro', 'spray'];
export const itemName = (id: ItemId) => t(`item.${id}` as I18nKey);

/** Tasche öffnen. Gibt das gewählte Item zurück (oder null). */
export async function pickItem(ui: Ui): Promise<ItemId | null> {
  const owned = ITEM_ORDER.filter((i) => state.items[i] > 0);
  if (owned.length === 0) {
    await ui.say(t('bag.empty'));
    return null;
  }
  const pick = await ui.choose(owned.map((i) => `${itemName(i).padEnd(18)} x${state.items[i]}`), { fontSize: 18 });
  return pick < 0 ? null : owned[pick];
}

/** Eisspray auf einen Spieler anwenden. Gibt true zurück, wenn es benutzt wurde. */
export async function useSpray(ui: Ui): Promise<boolean> {
  const close = await ui.say(t('bag.useWhere'), { noWait: true });
  const pick = await ui.choose(state.party.map(playerLine), { x: 20, y: 20, width: 600, fontSize: 18 });
  close();
  if (pick < 0) return false;
  const p = state.party[pick];
  const name = speciesByNo(p.no).name;
  const max = maxHp(p);
  if (p.hp >= max) {
    await ui.say(t('bag.full', { name }));
    return false;
  }
  const n = Math.min(25, max - p.hp);
  p.hp += n;
  state.items.spray--;
  await ui.say(t('bag.healed', { name, n }));
  return true;
}
