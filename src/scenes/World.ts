import Phaser from 'phaser';
import { MAPS, SOLID, type CoachDef, type Dir, type MapDef, type NpcDef } from '../data/maps';
import { STARTERS, speciesByNo } from '../data/players';
import { getLang, setLang, t } from '../i18n';
import { dexMenu, itemName, pickItem, playerLine, squadMenu, useSpray } from '../game/menus';
import { addPlayer, createPlayer, healPlayer, markSeen, saveGame, state, type ItemId } from '../game/state';
import { OVERLAY_TILES } from '../gfx/textures';
import { getUi } from './Hud';

const TILE = 16;
const STEP_MS = 150;
const DELTA: Record<Dir, [number, number]> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

interface NpcObj {
  def: NpcDef;
  sprite: Phaser.GameObjects.Sprite;
}

export class World extends Phaser.Scene {
  private map!: MapDef;
  private player!: Phaser.GameObjects.Sprite;
  private npcs: NpcObj[] = [];
  private moving = false;
  private locked = false;
  private leaving = false; // Szenenwechsel läuft (Kampf oder Kartenwechsel)
  private blockUntil = 0;
  private stepFrame = 0;
  private keys!: Record<string, Phaser.Input.Keyboard.Key>;

  constructor() {
    super('World');
  }

  private get ui() {
    return getUi(this);
  }

  create() {
    this.map = MAPS[state.map];
    this.npcs = [];
    this.moving = false;
    this.locked = false;
    this.leaving = false;
    const rows = this.map.rows;
    rows.forEach((row, y) =>
      [...row].forEach((ch, x) => {
        if (OVERLAY_TILES.has(ch)) this.add.image(x * TILE, y * TILE, 'tile_.').setOrigin(0);
        this.add.image(x * TILE, y * TILE, `tile_${ch}`).setOrigin(0);
      }),
    );

    for (const def of this.map.npcs) {
      const sprite = this.add.sprite(def.x * TILE, def.y * TILE, `person_${def.look}_${def.facing}_0`).setOrigin(0).setDepth(def.y);
      this.npcs.push({ def, sprite });
    }
    this.player = this.add.sprite(state.x * TILE, state.y * TILE, `person_0_${state.facing}_0`).setOrigin(0).setDepth(state.y + 0.5);

    const cam = this.cameras.main;
    cam.setZoom(3).setBounds(0, 0, rows[0].length * TILE, rows.length * TILE).startFollow(this.player, true);
    cam.setRoundPixels(true);
    cam.fadeIn(200);

    const kb = this.input.keyboard!;
    this.keys = kb.addKeys('UP,DOWN,LEFT,RIGHT,W,A,S,D,ENTER,SPACE,Z,ESC,M') as Record<string, Phaser.Input.Keyboard.Key>;
    this.scene.bringToTop('Hud');

    if (!state.flags.intro) this.time.delayedCall(250, () => this.runLocked(() => this.intro()));
  }

  // ---------- Steuerung ----------

  update(time: number) {
    if (this.leaving) return;
    const k = this.keys;
    if (this.ui.busy || this.locked || this.moving || time < this.blockUntil) {
      // Tastendrücke, die ein Dialog schon verarbeitet hat, verwerfen
      for (const key of [k.ENTER, k.SPACE, k.Z, k.ESC, k.M]) Phaser.Input.Keyboard.JustDown(key);
      if (this.ui.busy || this.locked) this.blockUntil = time + 150;
      return;
    }
    if (Phaser.Input.Keyboard.JustDown(k.ENTER) || Phaser.Input.Keyboard.JustDown(k.SPACE) || Phaser.Input.Keyboard.JustDown(k.Z)) {
      this.runLocked(() => this.interact());
      return;
    }
    if (Phaser.Input.Keyboard.JustDown(k.ESC) || Phaser.Input.Keyboard.JustDown(k.M)) {
      this.runLocked(() => this.mainMenu());
      return;
    }
    let dir: Dir | null = null;
    if (k.UP.isDown || k.W.isDown) dir = 'up';
    else if (k.DOWN.isDown || k.S.isDown) dir = 'down';
    else if (k.LEFT.isDown || k.A.isDown) dir = 'left';
    else if (k.RIGHT.isDown || k.D.isDown) dir = 'right';
    if (dir) this.tryMove(dir);
  }

  private async runLocked(fn: () => Promise<void>) {
    this.locked = true;
    try {
      await fn();
    } finally {
      this.locked = false;
    }
  }

  private tileAt(x: number, y: number): string {
    return this.map.rows[y]?.[x] ?? 'T';
  }

  private npcAt(x: number, y: number) {
    return this.npcs.find((n) => n.def.x === x && n.def.y === y);
  }

  private blocked(x: number, y: number) {
    return SOLID.has(this.tileAt(x, y)) || !!this.npcAt(x, y);
  }

  private setFacing(dir: Dir) {
    state.facing = dir;
    this.player.setTexture(`person_0_${dir}_0`);
  }

  private tryMove(dir: Dir) {
    this.setFacing(dir);
    const [dx, dy] = DELTA[dir];
    const nx = state.x + dx;
    const ny = state.y + dy;
    const warp = this.map.warps.find((w) => w.x === nx && w.y === ny);
    if (warp && state.party.length === 0) {
      this.runLocked(() => this.ui.say(t('world.needTeam')).then(() => undefined));
      return;
    }
    if (this.blocked(nx, ny)) return;
    this.moving = true;
    this.stepFrame ^= 1;
    this.player.setTexture(`person_0_${dir}_${this.stepFrame}`);
    this.tweens.add({
      targets: this.player,
      x: nx * TILE,
      y: ny * TILE,
      duration: STEP_MS,
      onComplete: () => {
        state.x = nx;
        state.y = ny;
        this.player.setDepth(ny + 0.5);
        this.player.setTexture(`person_0_${dir}_0`);
        this.moving = false;
        this.afterStep();
      },
    });
  }

  private afterStep() {
    const warp = this.map.warps.find((w) => w.x === state.x && w.y === state.y);
    if (warp) {
      this.leaving = true;
      this.cameras.main.fadeOut(200);
      this.cameras.main.once('camerafadeoutcomplete', () => {
        state.map = warp.to;
        state.x = warp.tx;
        state.y = warp.ty;
        this.scene.restart();
      });
      return;
    }
    // Wird man von einem Coach gesehen?
    for (const n of this.npcs) {
      const c = n.def.coach;
      if (!c || c.sight === 0 || state.flags[`beat_${c.id}`]) continue;
      if (this.inSight(n.def, c.sight)) {
        this.runLocked(() => this.coachSpotted(n));
        return;
      }
    }
    // Zufallsbegegnung auf dem Bolzplatz-Rasen
    if (this.tileAt(state.x, state.y) === 'g' && this.map.encounters && Math.random() < (this.map.encounterRate ?? 0.1)) {
      const list = this.map.encounters;
      let r = Math.random() * list.reduce((a, e) => a + e.weight, 0);
      const enc = list.find((e) => (r -= e.weight) < 0) ?? list[0];
      const level = Phaser.Math.Between(enc.min, enc.max);
      this.startBattle({ kind: 'wild', no: enc.no, level });
    }
  }

  private inSight(def: NpcDef, range: number) {
    const [dx, dy] = DELTA[def.facing];
    for (let i = 1; i <= range; i++) {
      const x = def.x + dx * i;
      const y = def.y + dy * i;
      if (SOLID.has(this.tileAt(x, y))) return false;
      if (x === state.x && y === state.y) return true;
    }
    return false;
  }

  private startBattle(data: object) {
    if (this.leaving) return;
    this.leaving = true;
    const cam = this.cameras.main;
    cam.flash(300, 255, 255, 255);
    this.time.delayedCall(320, () => {
      cam.fadeOut(250);
      cam.once('camerafadeoutcomplete', () => this.scene.start('Battle', data));
    });
  }

  // ---------- Interaktion ----------

  private async interact() {
    const [dx, dy] = DELTA[state.facing];
    const fx = state.x + dx;
    const fy = state.y + dy;
    const npc = this.npcAt(fx, fy);
    if (npc) {
      const opposite: Record<Dir, Dir> = { up: 'down', down: 'up', left: 'right', right: 'left' };
      npc.sprite.setTexture(`person_${npc.def.look}_${opposite[state.facing]}_0`);
      await this.talkTo(npc);
      return;
    }
    switch (this.tileAt(fx, fy)) {
      case 'P':
        return this.physio();
      case 'S':
        return this.shop();
      case 'D':
        await this.ui.say(t('world.home'));
        return;
      case 'G':
        await this.ui.say(this.map.id === 'anker' ? t('world.locked') : state.flags.beat_bjarne ? t('coach.bjarne.after') : t('npc.fan'));
        return;
      case 'B':
        await this.ui.say(t(this.map.sign));
        return;
    }
  }

  private async talkTo(n: NpcObj) {
    const d = n.def;
    if (d.special === 'elsbeth') {
      await this.ui.say(t('npc.elsbeth.1'));
      await this.ui.say(t('npc.elsbeth.2'));
      return;
    }
    if (d.coach) {
      if (state.flags[`beat_${d.coach.id}`]) {
        await this.ui.say(d.special === 'bjarne' ? t('coach.bjarne.after') : t('coach.again'));
        return;
      }
      await this.challenge(d.coach);
      return;
    }
    for (const key of d.talk ?? []) await this.ui.say(t(key));
  }

  private async coachSpotted(n: NpcObj) {
    const s = n.sprite;
    const mark = this.add.text(s.x + 5, s.y - 12, '!', { fontFamily: 'monospace', fontSize: '12px', color: '#b5443a', fontStyle: 'bold' }).setDepth(100);
    await new Promise((r) => this.time.delayedCall(500, r));
    mark.destroy();
    await this.challenge(n.def.coach!);
  }

  private async challenge(c: CoachDef) {
    await this.ui.say(`${c.name}: ${t(c.pre)}`);
    const idx = this.map.npcs.findIndex((n) => n.coach?.id === c.id);
    this.startBattle({ kind: 'coach', map: this.map.id, npc: idx });
  }

  private async physio() {
    const ui = this.ui;
    const pick = await ui.ask(t('physio.hello'), [t('physio.heal'), t('physio.bench'), t('physio.bye')]);
    if (pick === 0) {
      state.party.forEach(healPlayer);
      state.bench.forEach(healPlayer);
      if (this.map.physioSpot) state.lastPhysio = { map: this.map.id, ...this.map.physioSpot };
      saveGame();
      await ui.say(t('physio.done'));
    } else if (pick === 1) {
      await this.benchMenu();
    } else {
      await ui.say(t('physio.bye'));
    }
  }

  private async benchMenu() {
    const ui = this.ui;
    if (state.bench.length === 0) {
      await ui.say(t('physio.benchEmpty'));
      return;
    }
    let close = await ui.say(t('physio.pickBench'), { noWait: true });
    const b = await ui.choose(state.bench.map(playerLine), { x: 20, y: 20, width: 600, fontSize: 18 });
    close();
    if (b < 0) return;
    const incoming = state.bench[b];
    const inName = speciesByNo(incoming.no).name;
    if (state.party.length < 6) {
      state.bench.splice(b, 1);
      state.party.push(incoming);
      await ui.say(t('physio.added', { a: inName }));
      return;
    }
    close = await ui.say(t('physio.pickSlot'), { noWait: true });
    const p = await ui.choose(state.party.map(playerLine), { x: 20, y: 20, width: 600, fontSize: 18 });
    close();
    if (p < 0) return;
    const outgoing = state.party[p];
    state.party[p] = incoming;
    state.bench[b] = outgoing;
    await ui.say(t('physio.swapped', { a: inName, b: speciesByNo(outgoing.no).name }));
  }

  private async shop() {
    const ui = this.ui;
    const wares: [ItemId, number][] = [['handshake', 200], ['spray', 150]];
    if (state.pennants > 0) wares.push(['pro', 600]);
    let close = await ui.say(`${t('shop.hello')}  ${t('menu.money', { n: state.money })}`, { noWait: true });
    while (true) {
      const pick = await ui.choose(wares.map(([id, price]) => t('shop.price', { item: itemName(id), n: price })), { fontSize: 18 });
      if (pick < 0) break;
      const [id, price] = wares[pick];
      close();
      if (state.money < price) await ui.say(t('shop.noMoney'));
      else {
        state.money -= price;
        state.items[id]++;
        await ui.say(t('shop.bought', { item: itemName(id) }));
      }
      close = await ui.say(t('menu.money', { n: state.money }), { noWait: true });
    }
    close();
    await ui.say(t('shop.bye'));
  }

  private async mainMenu() {
    const ui = this.ui;
    while (true) {
      const opts = [t('menu.squad'), t('menu.dex'), t('menu.bag'), t('menu.save'), t('menu.lang'), t('menu.close')];
      const close = await ui.say(`${t('menu.money', { n: state.money })}   ${t('menu.pennants', { n: state.pennants })}`, { noWait: true });
      const pick = await ui.choose(opts, { x: 640 - 260, y: 8, width: 250, fontSize: 18 });
      close();
      if (pick === 0) await squadMenu(ui);
      else if (pick === 1) await dexMenu(ui);
      else if (pick === 2) {
        const item = await pickItem(ui);
        if (item === 'spray') await useSpray(ui);
        else if (item) await ui.say(t('bag.notHere'));
      } else if (pick === 3) {
        saveGame();
        await ui.say(t('menu.saved'));
      } else if (pick === 4) {
        setLang(getLang() === 'de' ? 'en' : 'de');
        state.lang = getLang();
      } else return;
    }
  }

  // ---------- Spielstart ----------

  private async intro() {
    const ui = this.ui;
    await ui.say(t('intro.1'));
    await ui.say(t('intro.2'));
    await ui.say(t('intro.3'));
    let chosen = -1;
    while (chosen < 0) {
      const opts = STARTERS.map((no) => {
        const sp = speciesByNo(no);
        return `${sp.name} (${sp.types.join('/')})`;
      });
      const pick = await ui.choose(opts, { cancelable: false, x: 140, y: 180, width: 360 });
      const sp = speciesByNo(STARTERS[pick]);
      const preview = this.add.image(this.cameras.main.worldView.centerX, this.cameras.main.worldView.centerY - 20, `fighter_${sp.no}_front`).setDisplaySize(32, 32).setDepth(200);
      const yes = await ui.ask(t('intro.pick', { name: sp.name, type: sp.types.join('/') }), [t('yes'), t('no')]);
      preview.destroy();
      if (yes === 0) chosen = STARTERS[pick];
    }
    STARTERS.forEach(markSeen);
    addPlayer(createPlayer(chosen, 5));
    await ui.say(t('intro.signed', { name: speciesByNo(chosen).name }));
    state.items.handshake += 5;
    state.items.spray += 3;
    await ui.say(`Coach Elsbeth: ${t('npc.elsbeth.gift')}`);
    await ui.say(t('intro.go'));
    state.flags.intro = true;
    saveGame();
  }
}
