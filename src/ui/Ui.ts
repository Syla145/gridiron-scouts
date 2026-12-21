// Dialogfenster und Auswahlmenüs, Promise-basiert: `await ui.say(...)`, `await ui.choose([...])`.
import Phaser from 'phaser';

export const FONT = '"Courier New", Courier, monospace';
export const W = 640;
export const H = 480;

type KeyHandler = (key: string) => void;

export interface ChooseOptions {
  x?: number;
  y?: number;
  width?: number;
  cancelable?: boolean;
  initial?: number;
  columns?: number;
  fontSize?: number;
}

const CONFIRM = new Set(['Enter', ' ', 'z', 'Z']);
const CANCEL = new Set(['Escape', 'Backspace', 'x', 'X']);

export const keyKind = (k: string) => (CONFIRM.has(k) ? 'ok' : CANCEL.has(k) ? 'cancel' : k);

export function panel(scene: Phaser.Scene, x: number, y: number, w: number, h: number, depth = 1000) {
  const g = scene.add.graphics().setDepth(depth).setScrollFactor(0);
  g.fillStyle(0x1d2b53, 1).fillRoundedRect(x, y, w, h, 6);
  g.fillStyle(0xf5f0e1, 1).fillRoundedRect(x + 3, y + 3, w - 6, h - 6, 4);
  return g;
}

export class Ui {
  private handlers: KeyHandler[] = [];
  private clickHandlers: (() => void)[] = [];

  constructor(private scene: Phaser.Scene) {
    scene.input.keyboard!.on('keydown', (e: KeyboardEvent) => {
      const h = this.handlers[this.handlers.length - 1];
      if (h) {
        e.preventDefault();
        h(keyKind(e.key));
      }
    });
    scene.input.on('pointerdown', (_p: Phaser.Input.Pointer, over: Phaser.GameObjects.GameObject[]) => {
      if (over.length > 0) return;
      const c = this.clickHandlers[this.clickHandlers.length - 1];
      if (c) c();
    });
  }

  get busy() {
    return this.handlers.length > 0;
  }

  private push(h: KeyHandler, click?: () => void) {
    this.handlers.push(h);
    this.clickHandlers.push(click ?? (() => {}));
  }

  private pop() {
    this.handlers.pop();
    this.clickHandlers.pop();
  }

  /** Text im Dialogfenster unten zeigen und auf Bestätigung warten. keep = Fenster stehen lassen. */
  say(text: string, opts: { keep?: boolean; noWait?: boolean } = {}): Promise<() => void> {
    const s = this.scene;
    const box = panel(s, 8, H - 120, W - 16, 112);
    const txt = s.add
      .text(28, H - 104, '', { fontFamily: FONT, fontSize: '20px', color: '#1d2b53', wordWrap: { width: W - 64 }, lineSpacing: 4 })
      .setDepth(1001)
      .setScrollFactor(0);
    const arrow = s.add.text(W - 40, H - 36, '▼', { fontFamily: FONT, fontSize: '16px', color: '#b5443a' }).setDepth(1001).setScrollFactor(0).setVisible(false);
    const destroy = () => {
      box.destroy();
      txt.destroy();
      arrow.destroy();
    };
    return new Promise((resolve) => {
      let shown = 0;
      const timer = s.time.addEvent({
        delay: 18,
        loop: true,
        callback: () => {
          shown++;
          txt.setText(text.slice(0, shown));
          if (shown >= text.length) finishTyping();
        },
      });
      const finishTyping = () => {
        timer.remove();
        txt.setText(text);
        shown = text.length;
        arrow.setVisible(true);
        s.tweens.add({ targets: arrow, y: H - 32, yoyo: true, repeat: -1, duration: 300 });
      };
      if (opts.noWait) {
        // Überschrift zu einem Menü: sofort ganz zeigen, der Aufrufer räumt das Fenster selbst weg
        timer.remove();
        txt.setText(text);
        resolve(destroy);
        return;
      }
      const advance = () => {
        if (shown < text.length) {
          finishTyping();
          return;
        }
        this.pop();
        if (!opts.keep) destroy();
        resolve(destroy);
      };
      this.push((k) => {
        if (k === 'ok' || k === 'cancel') advance();
      }, advance);
    });
  }

  /** Auswahlmenü. Gibt den Index zurück oder -1 bei Abbruch. */
  choose(options: string[], o: ChooseOptions = {}): Promise<number> {
    const s = this.scene;
    const fs = o.fontSize ?? 20;
    const lineH = fs + 10;
    const cols = o.columns ?? 1;
    const rows = Math.ceil(options.length / cols);
    const width = o.width ?? Math.min(W - 16, Math.max(...options.map((t) => t.length)) * fs * 0.62 + 70);
    const colW = (width - 40) / cols;
    const height = rows * lineH + 24;
    const x = o.x ?? W - width - 8;
    const y = o.y ?? H - 128 - height;
    const box = panel(s, x, y, width, height, 1100);
    const texts = options.map((t, i) =>
      s.add
        .text(x + 36 + (i % cols) * colW, y + 14 + Math.floor(i / cols) * lineH, t, { fontFamily: FONT, fontSize: `${fs}px`, color: '#1d2b53' })
        .setDepth(1101)
        .setScrollFactor(0)
        .setInteractive({ useHandCursor: true }),
    );
    const cursor = s.add.text(0, 0, '▶', { fontFamily: FONT, fontSize: `${fs}px`, color: '#b5443a' }).setDepth(1101).setScrollFactor(0);
    let idx = Math.min(o.initial ?? 0, options.length - 1);
    const place = () => cursor.setPosition(texts[idx].x - 24, texts[idx].y);
    place();
    return new Promise((resolve) => {
      const done = (v: number) => {
        this.pop();
        box.destroy();
        texts.forEach((t) => t.destroy());
        cursor.destroy();
        resolve(v);
      };
      texts.forEach((t, i) => {
        t.on('pointerover', () => {
          idx = i;
          place();
        });
        t.on('pointerdown', () => done(i));
      });
      this.push(
        (k) => {
          if (k === 'ok') done(idx);
          else if (k === 'cancel' && o.cancelable !== false) done(-1);
          else if (k === 'ArrowDown') idx = Math.min(options.length - 1, idx + cols);
          else if (k === 'ArrowUp') idx = Math.max(0, idx - cols);
          else if (k === 'ArrowRight' && cols > 1) idx = Math.min(options.length - 1, idx + 1);
          else if (k === 'ArrowLeft' && cols > 1) idx = Math.max(0, idx - 1);
          place();
        },
        () => {},
      );
    });
  }

  /** Frage im Dialogfenster mit Antwortmenü daneben. */
  async ask(text: string, options: string[], o: ChooseOptions = {}): Promise<number> {
    const close = await this.say(text, { noWait: true });
    const v = await this.choose(options, o);
    close();
    return v;
  }

  /** Großes Infofenster (z. B. Spielerdetails). */
  info(lines: string[], fontSize = 18): Promise<void> {
    const s = this.scene;
    const box = panel(s, 20, 20, W - 40, H - 40, 1200);
    const txt = s.add
      .text(44, 44, lines.join('\n'), { fontFamily: FONT, fontSize: `${fontSize}px`, color: '#1d2b53', wordWrap: { width: W - 90 }, lineSpacing: 6 })
      .setDepth(1201)
      .setScrollFactor(0);
    return new Promise((resolve) => {
      const done = () => {
        this.pop();
        box.destroy();
        txt.destroy();
        resolve();
      };
      this.push((k) => {
        if (k === 'ok' || k === 'cancel') done();
      }, done);
    });
  }
}
