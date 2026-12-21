import Phaser from 'phaser';
import { MAPS, type CoachDef } from '../data/maps';
import { MOVES, type Move, type StatKey } from '../data/moves';
import { speciesByNo } from '../data/players';
import { getLang, t, type I18nKey } from '../i18n';
import { addXp, calcDamage, catchChance, chooseAiMove, effStat, newFighter, xpGain, type Fighter } from '../game/battleLogic';
import { itemName, pickItem, playerLine, useSpray } from '../game/menus';
import { addPlayer, createPlayer, healPlayer, markSeen, maxHp, saveGame, state, type Player } from '../game/state';
import { FONT, H, W, type Ui } from '../ui/Ui';
import { getUi } from './Hud';

type BattleData = { kind: 'wild'; no: number; level: number } | { kind: 'coach'; map: string; npc: number };

interface Side {
  fighter: Fighter;
  sprite: Phaser.GameObjects.Image;
  box: InfoBox;
  momentum: number;
}

interface InfoBox {
  name: Phaser.GameObjects.Text;
  hpBar: Phaser.GameObjects.Rectangle;
  hpText?: Phaser.GameObjects.Text;
  momBar: Phaser.GameObjects.Rectangle;
}

type Action = { kind: 'move'; idx: number; trick: boolean } | { kind: 'switch'; idx: number } | { kind: 'item' } | { kind: 'run' };

const HP_W = 180;
const MOM_W = 120;
const STRUGGLE = 'schubser';

export class Battle extends Phaser.Scene {
  private coach: CoachDef | null = null;
  private enemyTeam: Player[] = [];
  private enemyIdx = 0;
  private ownIdx = 0;
  private me!: Side;
  private foe!: Side;
  private participants = new Set<Player>();

  constructor() {
    super('Battle');
  }

  private get ui(): Ui {
    return getUi(this);
  }

  init(data: BattleData) {
    this.coach = null;
    this.enemyIdx = 0;
    this.participants = new Set();
    if (data.kind === 'wild') {
      this.enemyTeam = [createPlayer(data.no, data.level)];
    } else {
      this.coach = MAPS[data.map].npcs[data.npc].coach!;
      this.enemyTeam = this.coach.team.map(([no, lv]) => createPlayer(no, lv));
    }
  }

  create() {
    this.drawField();
    this.ownIdx = state.party.findIndex((p) => p.hp > 0);
    const own = state.party[this.ownIdx];
    this.participants.add(own);
    this.foe = this.makeSide(this.enemyTeam[0], false);
    this.me = this.makeSide(own, true);
    this.me.sprite.setX(-100);
    this.foe.sprite.setX(W + 100);
    this.cameras.main.fadeIn(250);
    this.scene.bringToTop('Hud');
    this.tweens.add({ targets: this.foe.sprite, x: 480, duration: 500, ease: 'Cubic.out' });
    this.tweens.add({ targets: this.me.sprite, x: 160, duration: 500, ease: 'Cubic.out' });
    this.time.delayedCall(550, () => this.run());
  }

  // ---------- Darstellung ----------

  private drawField() {
    const g = this.add.graphics();
    g.fillStyle(0x87c5e8).fillRect(0, 0, W, 120);
    g.fillStyle(0x6d727b).fillRect(0, 90, W, 30);
    for (let x = 0; x < W; x += 12) g.fillStyle([0xb5443a, 0xf7d046, 0x2f7fd1, 0xf5f0e1][(x / 12) % 4]).fillRect(x + 2, 96 + ((x / 12) % 2) * 8, 6, 6);
    g.fillStyle(0x3e9a3a).fillRect(0, 120, W, H - 120);
    for (let y = 120; y < H; y += 40) g.fillStyle(0x45a541).fillRect(0, y, W, 20);
    g.fillStyle(0xf2f2f2);
    for (let x = 40; x < W; x += 80) g.fillRect(x, 120, 3, H - 120);
    const nums = ['10', '20', '30', '40', '50', '40', '30', '20'];
    nums.forEach((n, i) => this.add.text(40 + i * 80 - 12, 380, n, { fontFamily: FONT, fontSize: '22px', color: '#f2f2f2', fontStyle: 'bold' }).setAlpha(0.7));
    g.fillStyle(0x2f7a32, 0.6).fillEllipse(480, 245, 220, 40);
    g.fillStyle(0x2f7a32, 0.6).fillEllipse(160, 365, 260, 46);
  }

  private makeSide(p: Player, own: boolean): Side {
    const sprite = this.add.image(own ? 160 : 480, own ? 270 : 175, `fighter_${p.no}_${own ? 'back' : 'front'}`).setDisplaySize(own ? 160 : 128, own ? 160 : 128);
    const bx = own ? 360 : 20;
    const by = own ? 250 : 20;
    const g = this.add.graphics();
    g.fillStyle(0x1d2b53).fillRoundedRect(bx, by, 260, own ? 96 : 80, 6);
    g.fillStyle(0xf5f0e1).fillRoundedRect(bx + 3, by + 3, 254, (own ? 96 : 80) - 6, 4);
    const name = this.add.text(bx + 14, by + 10, '', { fontFamily: FONT, fontSize: '16px', color: '#1d2b53', fontStyle: 'bold' });
    this.add.text(bx + 14, by + 38, 'AUS', { fontFamily: FONT, fontSize: '13px', color: '#b5443a', fontStyle: 'bold' });
    this.add.rectangle(bx + 52, by + 40, HP_W + 4, 12, 0x1d2b53).setOrigin(0);
    const hpBar = this.add.rectangle(bx + 54, by + 42, HP_W, 8, 0x3cb043).setOrigin(0);
    this.add.text(bx + 14, by + 56, 'MOM', { fontFamily: FONT, fontSize: '11px', color: '#1d2b53' });
    this.add.rectangle(bx + 52, by + 58, MOM_W + 4, 8, 0x1d2b53).setOrigin(0);
    const momBar = this.add.rectangle(bx + 54, by + 60, 0, 4, 0xf7d046).setOrigin(0);
    const hpText = own ? this.add.text(bx + 150, by + 70, '', { fontFamily: FONT, fontSize: '16px', color: '#1d2b53' }) : undefined;
    const side: Side = { fighter: newFighter(p), sprite, box: { name, hpBar, hpText, momBar }, momentum: 0 };
    this.refreshBox(side, false);
    return side;
  }

  private refreshBox(side: Side, animate = true): Promise<void> {
    const p = side.fighter.p;
    const sp = speciesByNo(p.no);
    side.box.name.setText(`${sp.name}  ${sp.types.join('/')}  Lv${p.level}`);
    const max = maxHp(p);
    const ratio = Math.max(0, p.hp / max);
    const color = ratio > 0.5 ? 0x3cb043 : ratio > 0.2 ? 0xf2c230 : 0xd64535;
    side.box.hpBar.setFillStyle(color);
    side.box.momBar.width = (MOM_W * side.momentum) / 100;
    side.box.hpText?.setText(`${p.hp}/${max}`);
    if (!animate) {
      side.box.hpBar.width = HP_W * ratio;
      return Promise.resolve();
    }
    return new Promise((r) => this.tweens.add({ targets: side.box.hpBar, width: HP_W * ratio, duration: 400, onComplete: () => r() }));
  }

  private say(key: I18nKey, params: Record<string, string | number> = {}) {
    return this.ui.say(t(key, params));
  }

  private nameOf(side: Side) {
    return speciesByNo(side.fighter.p.no).name;
  }

  // ---------- Ablauf ----------

  private async run() {
    const foeName = this.nameOf(this.foe);
    markSeen(this.foe.fighter.p.no);
    if (this.coach) {
      await this.say('battle.coach', { coach: this.coach.name });
      await this.say('battle.coachSends', { coach: this.coach.name, name: foeName });
    } else {
      await this.say('battle.wild', { name: foeName });
    }
    await this.say('battle.go', { name: this.nameOf(this.me) });

    while (true) {
      const action = await this.chooseAction();
      const result = await this.playTurn(action);
      if (result !== 'continue') {
        await this.finish(result);
        return;
      }
    }
  }

  private async chooseAction(): Promise<Action> {
    const ui = this.ui;
    while (true) {
      const opts = [t('battle.fight'), t('battle.squad'), t('battle.bag'), t('battle.run')];
      if (this.me.momentum >= 100) opts.push(t('battle.trick'));
      const close = await ui.say(t('battle.what', { name: this.nameOf(this.me) }), { noWait: true });
      const pick = await ui.choose(opts, { cancelable: false, columns: 2, width: 330, x: W - 342, y: opts.length > 4 ? H - 118 : H - 102 });
      close();
      if (pick === 0) {
        const mv = await this.chooseMove();
        if (mv === null) continue;
        return { kind: 'move', idx: mv, trick: false };
      }
      if (pick === 1) {
        const idx = await this.chooseSwitch(true);
        if (idx < 0) continue;
        return { kind: 'switch', idx };
      }
      if (pick === 2) return { kind: 'item' };
      if (pick === 3) return { kind: 'run' };
      return { kind: 'move', idx: this.bestMoveIdx(this.me), trick: true };
    }
  }

  private async chooseMove(): Promise<number | null> {
    const p = this.me.fighter.p;
    if (p.moves.every((m) => m.pp <= 0)) return -1;
    const lang = getLang();
    const opts = p.moves.map((m) => {
      const mv = MOVES[m.id];
      return `${mv.name[lang].padEnd(17)}${mv.type.padEnd(4)}${String(m.pp).padStart(2)}/${mv.pp}`;
    });
    while (true) {
      const pick = await this.ui.choose(opts, { x: 8, y: H - 128 - (opts.length * 30 + 24), width: 440, fontSize: 18 });
      if (pick < 0) return null;
      if (p.moves[pick].pp <= 0) {
        await this.say('battle.noPP');
        continue;
      }
      return pick;
    }
  }

  private async chooseSwitch(cancelable: boolean): Promise<number> {
    while (true) {
      const close = await this.ui.say(t('battle.switchWho'), { noWait: true });
      const pick = await this.ui.choose(state.party.map(playerLine), { x: 20, y: 20, width: 600, fontSize: 18, cancelable });
      close();
      if (pick < 0) return -1;
      const p = state.party[pick];
      const name = speciesByNo(p.no).name;
      if (pick === this.ownIdx && p.hp > 0) await this.say('battle.alreadyIn', { name });
      else if (p.hp <= 0) await this.say('battle.cantSwitch', { name });
      else return pick;
    }
  }

  private bestMoveIdx(side: Side): number {
    const other = side === this.me ? this.foe : this.me;
    let best = 0;
    let bestDmg = -1;
    side.fighter.p.moves.forEach((m, i) => {
      const mv = MOVES[m.id];
      if (mv.cat === 'status') return;
      const d = calcDamage(side.fighter, other.fighter, mv, () => 0.5).damage;
      if (d > bestDmg) {
        bestDmg = d;
        best = i;
      }
    });
    return best;
  }

  /** Spielt eine Runde. Ergebnis: weiter, gewonnen, verloren, geflohen oder verpflichtet. */
  private async playTurn(action: Action): Promise<'continue' | 'win' | 'lose' | 'run' | 'caught'> {
    if (action.kind === 'run') {
      if (this.coach) {
        await this.say('battle.noRun');
        return 'continue';
      }
      await this.say('battle.ranAway');
      return 'run';
    }
    if (action.kind === 'switch') {
      await this.switchTo(action.idx);
    } else if (action.kind === 'item') {
      const item = await pickItem(this.ui);
      if (!item) return 'continue';
      if (item === 'spray') {
        if (!(await useSpray(this.ui))) return 'continue';
        await this.refreshBox(this.me);
      } else {
        if (this.coach) {
          await this.say('battle.noOfferCoach');
          return 'continue';
        }
        state.items[item]--;
        if (await this.tryContract(item === 'pro' ? 1.5 : 1, itemName(item))) return 'caught';
      }
    }

    // Spielzüge in Tempo-Reihenfolge ausführen
    const foeTrick = !!this.coach && this.foe.momentum >= 100;
    const foeIdx = foeTrick ? this.bestMoveIdx(this.foe) : chooseAiMove(this.foe.fighter, this.me.fighter);
    type Turn = { side: Side; idx: number; trick: boolean };
    const turns: Turn[] = [{ side: this.foe, idx: foeIdx, trick: foeTrick }];
    if (action.kind === 'move') {
      const mine: Turn = { side: this.me, idx: action.idx, trick: action.trick };
      const prio = (tn: Turn) => (tn.idx >= 0 ? (MOVES[tn.side.fighter.p.moves[tn.idx].id].effect?.priority ?? 0) : 0);
      const speed = (tn: Turn) => effStat(tn.side.fighter, 'tem');
      const meFirst = prio(mine) !== prio(turns[0]) ? prio(mine) > prio(turns[0]) : speed(mine) !== speed(turns[0]) ? speed(mine) > speed(turns[0]) : Math.random() < 0.5;
      if (meFirst) turns.unshift(mine);
      else turns.push(mine);
    }
    for (const tn of turns) {
      const target = tn.side === this.me ? this.foe : this.me;
      await this.executeMove(tn.side, target, tn.idx, tn.trick);
      const r = await this.checkFaints();
      if (r !== 'continue') return r;
      if (r === 'continue' && this.lastSwapped) {
        this.lastSwapped = false;
        break;
      }
    }
    this.me.fighter.flinch = false;
    this.foe.fighter.flinch = false;
    return 'continue';
  }

  private lastSwapped = false;

  private async switchTo(idx: number) {
    await this.say('battle.comeBack', { name: this.nameOf(this.me) });
    await new Promise((r) => this.tweens.add({ targets: this.me.sprite, x: -100, duration: 300, onComplete: r }));
    this.ownIdx = idx;
    const p = state.party[idx];
    this.participants.add(p);
    this.me.fighter = newFighter(p);
    this.me.sprite.setTexture(`fighter_${p.no}_back`).setDisplaySize(160, 160);
    await this.refreshBox(this.me, false);
    await new Promise((r) => this.tweens.add({ targets: this.me.sprite, x: 160, duration: 300, onComplete: r }));
    await this.say('battle.go', { name: this.nameOf(this.me) });
  }

  private async executeMove(att: Side, def: Side, idx: number, trick: boolean) {
    const f = att.fighter;
    const name = this.nameOf(att);
    if (f.p.hp <= 0) return;
    if (f.flinch) {
      f.flinch = false;
      await this.say('battle.flinch', { name });
      return;
    }
    if (f.confused > 0) {
      f.confused--;
      if (Math.random() < 0.3) {
        await this.say('battle.confusedFail', { name });
        return;
      }
      if (f.confused === 0) await this.say('battle.confusedEnd', { name });
    }
    let move: Move;
    if (idx < 0) {
      move = MOVES[STRUGGLE];
      await this.say('battle.noMoves', { name });
    } else {
      const slot = f.p.moves[idx];
      move = MOVES[slot.id];
      if (!trick) slot.pp--;
    }
    const mvName = move.name[getLang()];
    if (trick) {
      att.momentum = 0;
      await this.refreshBox(att, false);
      await this.say('battle.trickUse', { name, move: mvName });
    } else {
      await this.say('battle.uses', { name, move: mvName });
    }

    if (move.cat === 'status') {
      await this.applyStages(att, move.effect?.self);
      await this.applyStages(def, move.effect?.foe);
      return;
    }
    if (!trick && Math.random() * 100 >= move.acc) {
      await this.say('battle.miss');
      return;
    }
    const res = calcDamage(f, def.fighter, move, Math.random, trick ? 2 : 1);
    await this.attackAnim(att, def);
    def.fighter.p.hp = Math.max(0, def.fighter.p.hp - res.damage);
    if (!trick) {
      const wasFull = att.momentum >= 100;
      att.momentum = Math.min(100, att.momentum + 25);
      if (att === this.me && !wasFull && att.momentum >= 100) this.momentumPending = true;
    }
    await Promise.all([this.refreshBox(def), this.refreshBox(att, false)]);
    if (res.crit) await this.say('battle.crit');
    if (res.factor > 1) await this.say('battle.super');
    if (res.factor < 1) await this.say('battle.weak');
    if (def.fighter.p.hp > 0) {
      await this.applyStages(def, move.effect?.foe);
      if (move.effect?.confuseChance && def.fighter.confused === 0 && Math.random() < move.effect.confuseChance) {
        def.fighter.confused = 3;
        await this.say('battle.confused', { name: this.nameOf(def) });
      }
      if (move.effect?.flinchChance && Math.random() < move.effect.flinchChance) def.fighter.flinch = true;
    }
    if (this.momentumPending) {
      this.momentumPending = false;
      await this.say('battle.momentum');
    }
  }

  private momentumPending = false;

  private async applyStages(side: Side, change?: Partial<Record<StatKey, number>>) {
    if (!change) return;
    const name = this.nameOf(side);
    for (const [k, v] of Object.entries(change) as [StatKey, number][]) {
      const before = side.fighter.stages[k];
      const after = Math.max(-6, Math.min(6, before + v));
      side.fighter.stages[k] = after;
      const stat = t(`stat.${k}` as I18nKey);
      if (after === before) await this.say('battle.statNo', { name, stat });
      else if (v >= 2) await this.say('battle.statUp2', { name, stat });
      else if (v > 0) await this.say('battle.statUp', { name, stat });
      else await this.say('battle.statDown', { name, stat });
    }
  }

  private attackAnim(att: Side, def: Side): Promise<void> {
    const dx = att === this.me ? 40 : -40;
    return new Promise((r) => {
      this.tweens.add({
        targets: att.sprite,
        x: att.sprite.x + dx,
        yoyo: true,
        duration: 120,
        onComplete: () => {
          this.tweens.add({ targets: def.sprite, alpha: 0.2, yoyo: true, repeat: 2, duration: 70, onComplete: () => r() });
        },
      });
    });
  }

  private async checkFaints(): Promise<'continue' | 'win' | 'lose'> {
    if (this.foe.fighter.p.hp <= 0) {
      await this.faintAnim(this.foe);
      await this.say('battle.faint', { name: this.nameOf(this.foe) });
      await this.giveXp(this.foe.fighter.p);
      if (this.coach && this.enemyIdx < this.enemyTeam.length - 1) {
        this.enemyIdx++;
        const next = this.enemyTeam[this.enemyIdx];
        markSeen(next.no);
        this.foe.fighter = newFighter(next);
        this.foe.momentum = 0;
        this.foe.sprite.setTexture(`fighter_${next.no}_front`).setDisplaySize(128, 128).setAlpha(1).setY(175).setX(W + 100);
        await this.refreshBox(this.foe, false);
        this.tweens.add({ targets: this.foe.sprite, x: 480, duration: 400 });
        await this.say('battle.coachSends', { coach: this.coach.name, name: this.nameOf(this.foe) });
        this.lastSwapped = true;
        return 'continue';
      }
      return 'win';
    }
    if (this.me.fighter.p.hp <= 0) {
      await this.faintAnim(this.me);
      await this.say('battle.faint', { name: this.nameOf(this.me) });
      if (!state.party.some((p) => p.hp > 0)) return 'lose';
      const idx = await this.chooseSwitch(false);
      this.ownIdx = idx;
      const p = state.party[idx];
      this.participants.add(p);
      this.me.fighter = newFighter(p);
      this.me.sprite.setTexture(`fighter_${p.no}_back`).setDisplaySize(160, 160).setAlpha(1).setY(270).setX(-100);
      await this.refreshBox(this.me, false);
      this.tweens.add({ targets: this.me.sprite, x: 160, duration: 300 });
      await this.say('battle.go', { name: this.nameOf(this.me) });
      this.lastSwapped = true;
    }
    return 'continue';
  }

  private faintAnim(side: Side): Promise<void> {
    return new Promise((r) => this.tweens.add({ targets: side.sprite, y: side.sprite.y + 60, alpha: 0, duration: 400, onComplete: () => r() }));
  }

  private async giveXp(defeated: Player) {
    const alive = [...this.participants].filter((p) => p.hp > 0 && state.party.includes(p));
    if (alive.length === 0) return;
    const each = Math.max(1, Math.floor(xpGain(defeated, !!this.coach) / alive.length));
    for (const p of alive) {
      const name = speciesByNo(p.no).name;
      await this.say('battle.xp', { name, n: each });
      const res = addXp(p, each);
      for (const lv of res.levels) await this.say('battle.levelUp', { name, lv });
      if (res.levels.length && p === this.me.fighter.p) await this.refreshBox(this.me);
      for (const id of res.newMoves) await this.learnMove(p, id);
    }
    this.participants = new Set([this.me.fighter.p]);
  }

  private async learnMove(p: Player, id: string) {
    const lang = getLang();
    const name = speciesByNo(p.no).name;
    const move = MOVES[id].name[lang];
    if (p.moves.length < 4) {
      p.moves.push({ id, pp: MOVES[id].pp });
      await this.say('battle.learned', { name, move });
      return;
    }
    const opts = [...p.moves.map((m) => MOVES[m.id].name[lang]), t('battle.learnSkip', { move })];
    const pick = await this.ui.ask(t('battle.learnFull', { name, move }), opts, { cancelable: false, fontSize: 18 });
    if (pick >= 4) {
      await this.say('battle.noLearn', { name, move });
      return;
    }
    const old = MOVES[p.moves[pick].id].name[lang];
    p.moves[pick] = { id, pp: MOVES[id].pp };
    await this.say('battle.forgot', { name, old, move });
  }

  private async tryContract(factor: number, label: string): Promise<boolean> {
    const target = this.foe.fighter.p;
    const name = this.nameOf(this.foe);
    await this.say('battle.offer', { name, item: label });
    const paper = this.add.image(160, 300, 'contract').setScale(3);
    await new Promise((r) => this.tweens.add({ targets: paper, x: 480, y: 170, angle: 360, duration: 500, onComplete: r }));
    await new Promise((r) => this.tweens.add({ targets: this.foe.sprite, scaleX: this.foe.sprite.scaleX / 2, scaleY: this.foe.sprite.scaleY / 2, alpha: 0, duration: 300, onComplete: r }));
    const bonus = this.foe.fighter.confused > 0 || this.foe.fighter.flinch;
    const chance = catchChance(target, factor, bonus);
    // Drei Prüfungen wie ein Zögern: jede muss bestehen
    const perCheck = Math.pow(chance, 1 / 3);
    let checks = 0;
    while (checks < 3 && Math.random() < perCheck) {
      checks++;
      await new Promise((r) => this.tweens.add({ targets: paper, angle: '+=20', yoyo: true, duration: 150, onComplete: r }));
      await new Promise((r) => this.time.delayedCall(250, r));
    }
    if (checks === 3) {
      paper.setTint(0xf7d046);
      await this.say('battle.signed', { name });
      const benched = addPlayer(target);
      if (benched) await this.say('battle.toBench', { name });
      paper.destroy();
      return true;
    }
    paper.destroy();
    this.foe.sprite.setDisplaySize(128, 128).setAlpha(1);
    await this.say(checks >= 2 ? 'battle.declinedClose' : 'battle.declined', { name });
    return false;
  }

  private async finish(result: 'win' | 'lose' | 'run' | 'caught') {
    if (result === 'win' && this.coach) {
      const c = this.coach;
      await this.say('battle.win', { coach: c.name });
      await this.ui.say(`${c.name}: ${t(c.post)}`);
      state.money += c.reward;
      await this.say('coach.reward', { n: c.reward });
      state.flags[`beat_${c.id}`] = true;
      if (c.boss) {
        state.pennants++;
        await this.say('coach.pennant');
        await this.ui.say(`${c.name}: ${t('coach.bjarne.after')}`);
      }
    }
    if (result === 'lose') {
      await this.say('battle.lose');
      const loss = Math.floor(state.money / 10);
      state.money -= loss;
      await this.say('world.blackout', { n: loss });
      state.party.forEach(healPlayer);
      state.map = state.lastPhysio.map;
      state.x = state.lastPhysio.x;
      state.y = state.lastPhysio.y;
      state.facing = 'up';
    }
    saveGame();
    this.cameras.main.fadeOut(300);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('World'));
  }
}
