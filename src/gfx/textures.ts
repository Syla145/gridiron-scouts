// Platzhalter-Pixel-Art, im Code erzeugt. Wird später durch KI-generierte Sprites ersetzt.
import Phaser from 'phaser';
import { SPECIES } from '../data/players';
import { TYPE_COLORS } from '../data/types';

type Ctx = CanvasRenderingContext2D;

const hex = (c: number) => '#' + c.toString(16).padStart(6, '0');

function px(ctx: Ctx, x: number, y: number, w: number, h: number, c: number | string) {
  ctx.fillStyle = typeof c === 'number' ? hex(c) : c;
  ctx.fillRect(x, y, w, h);
}

function canvasTex(scene: Phaser.Scene, key: string, w: number, h: number, draw: (ctx: Ctx) => void) {
  if (scene.textures.exists(key)) return;
  const tex = scene.textures.createCanvas(key, w, h)!;
  const ctx = tex.getContext();
  ctx.imageSmoothingEnabled = false;
  draw(ctx);
  tex.refresh();
}

// Deterministisches „Rauschen“ für Grastexturen
const noise = (x: number, y: number, seed: number) => ((x * 73856093) ^ (y * 19349663) ^ (seed * 83492791)) & 7;

function grass(ctx: Ctx) {
  px(ctx, 0, 0, 16, 16, 0x5aa83c);
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if (noise(x, y, 1) === 0) px(ctx, x, y, 1, 1, 0x4c9433);
}

function wallBase(ctx: Ctx) {
  px(ctx, 0, 0, 16, 16, 0xe8d7b0);
  px(ctx, 0, 15, 16, 1, 0xb59f74);
}

// Diese Kacheln sind Objekte mit transparentem Grund; die Welt legt eine Graskachel darunter.
export const OVERLAY_TILES = new Set(['T', 'f', 'F', 'B']);

function drawTiles(scene: Phaser.Scene) {
  canvasTex(scene, 'tile_.', 16, 16, grass);
  canvasTex(scene, 'tile_,', 16, 16, (c) => {
    px(c, 0, 0, 16, 16, 0xd9b97a);
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if (noise(x, y, 2) === 0) px(c, x, y, 1, 1, 0xc4a364);
  });
  canvasTex(scene, 'tile_g', 16, 16, (c) => {
    px(c, 0, 0, 16, 16, 0x3e9a3a);
    px(c, 0, 0, 16, 8, 0x45a541);
    px(c, 0, 0, 16, 1, 0xf2f2f2);
    px(c, 3, 8, 1, 2, 0xf2f2f2);
    px(c, 12, 8, 1, 2, 0xf2f2f2);
  });
  canvasTex(scene, 'tile_T', 16, 16, (c) => {
    
    px(c, 7, 11, 2, 5, 0x6b4a2b);
    px(c, 3, 2, 10, 9, 0x2f6b2a);
    px(c, 2, 4, 12, 5, 0x2f6b2a);
    px(c, 5, 1, 6, 1, 0x2f6b2a);
    px(c, 5, 3, 3, 2, 0x3f8a37);
    px(c, 9, 6, 2, 2, 0x3f8a37);
  });
  canvasTex(scene, 'tile_W', 16, 16, (c) => {
    px(c, 0, 0, 16, 16, 0x3b7dd8);
    px(c, 2, 4, 4, 1, 0x7fb2f0);
    px(c, 9, 10, 5, 1, 0x7fb2f0);
  });
  canvasTex(scene, 'tile_f', 16, 16, (c) => {
    
    px(c, 3, 4, 2, 2, 0xe84a5f);
    px(c, 10, 9, 2, 2, 0xf7d046);
    px(c, 6, 12, 2, 2, 0xffffff);
  });
  canvasTex(scene, 'tile_F', 16, 16, (c) => {
    
    px(c, 0, 6, 16, 2, 0x8a5a2b);
    px(c, 0, 11, 16, 2, 0x8a5a2b);
    px(c, 2, 4, 2, 11, 0x6b4421);
    px(c, 12, 4, 2, 11, 0x6b4421);
  });
  canvasTex(scene, 'tile_R', 16, 16, (c) => {
    px(c, 0, 0, 16, 16, 0xb5443a);
    for (let y = 3; y < 16; y += 4) px(c, 0, y, 16, 1, 0x8e3129);
  });
  canvasTex(scene, 'tile_H', 16, 16, (c) => {
    wallBase(c);
    px(c, 4, 4, 8, 6, 0x5a4a3a);
    px(c, 5, 5, 6, 4, 0x8cc7f0);
    px(c, 7, 5, 1, 4, 0x5a4a3a);
  });
  const door = (key: string, awning: number | null, doorCol: number) =>
    canvasTex(scene, key, 16, 16, (c) => {
      wallBase(c);
      px(c, 4, 5, 8, 11, doorCol);
      px(c, 10, 10, 1, 1, 0xf2c230);
      if (awning !== null) {
        px(c, 1, 1, 14, 3, awning);
        for (let x = 1; x < 15; x += 4) px(c, x, 1, 2, 3, 0xffffff);
      }
    });
  door('tile_P', 0x2f7fd1, 0x4a6a8a);
  door('tile_S', 0xe0701c, 0x7a4a2a);
  door('tile_D', null, 0x7a4a2a);
  canvasTex(scene, 'tile_A', 16, 16, (c) => {
    px(c, 0, 0, 16, 16, 0x8a8f98);
    px(c, 0, 5, 16, 2, 0x6d727b);
    px(c, 0, 12, 16, 2, 0x6d727b);
    px(c, 3, 1, 2, 2, 0xf7e27a);
    px(c, 11, 1, 2, 2, 0xf7e27a);
  });
  canvasTex(scene, 'tile_G', 16, 16, (c) => {
    px(c, 0, 0, 16, 16, 0x2b2d33);
    for (let x = 1; x < 16; x += 3) px(c, x, 0, 1, 16, 0x6d727b);
  });
  canvasTex(scene, 'tile_B', 16, 16, (c) => {
    
    px(c, 7, 8, 2, 8, 0x6b4421);
    px(c, 2, 2, 12, 7, 0x8a5a2b);
    px(c, 3, 3, 10, 5, 0xd9b97a);
    px(c, 4, 4, 8, 1, 0x6b4421);
    px(c, 4, 6, 6, 1, 0x6b4421);
  });
}

// Figuren auf der Karte: [Haut, Haare/Kappe, Oberteil, Hose]
const LOOKS: [number, number, number, number][] = [
  [0xf1c27d, 0xb5443a, 0x8a4b2a, 0x2b3a55], // Spieler-Coach (Underdogs-Rostbraun)
  [0xe0ac69, 0xc8c8c8, 0x2f7a46, 0x3a3a3a], // Coach Elsbeth
  [0xffdbac, 0xf7d046, 0x2f7fd1, 0x3a5a8a], // Kind
  [0x8d5524, 0x1c1c1c, 0xe84a5f, 0x3a3a3a], // Fan
  [0xc68642, 0x1c1c1c, 0x14a3a8, 0x2b2b2b], // Coach Lasse
  [0xf1c27d, 0x7a3a1a, 0xa7adb5, 0x15233f], // Coach Mira
  [0x6b3e26, 0x1c1c1c, 0x1c1c1c, 0xf07a1a], // Coach Henrik
  [0xe0ac69, 0x2f6b3a, 0x2f6b3a, 0xf2c230], // Coach Bjarne (Holzfäller)
];

function drawPeople(scene: Phaser.Scene) {
  LOOKS.forEach(([skin, hair, shirt, pants], i) => {
    for (const dir of ['down', 'up', 'left', 'right'] as const) {
      for (const step of [0, 1]) {
        canvasTex(scene, `person_${i}_${dir}_${step}`, 16, 16, (c) => {
          px(c, 4, 15, 8, 1, 'rgba(0,0,0,0.25)');
          // Kopf
          px(c, 5, 1, 6, 6, skin);
          px(c, 4, 1, 8, 2, hair);
          if (dir === 'up') px(c, 5, 3, 6, 3, hair);
          if (dir === 'down') {
            px(c, 6, 4, 1, 1, 0x1c1c1c);
            px(c, 9, 4, 1, 1, 0x1c1c1c);
          }
          if (dir === 'left') px(c, 5, 4, 1, 1, 0x1c1c1c);
          if (dir === 'right') px(c, 10, 4, 1, 1, 0x1c1c1c);
          // Körper
          px(c, 4, 7, 8, 5, shirt);
          px(c, 3, 8, 1, 3, skin);
          px(c, 12, 8, 1, 3, skin);
          // Beine (zwei Laufphasen)
          if (step === 0) {
            px(c, 5, 12, 2, 3, pants);
            px(c, 9, 12, 2, 3, pants);
          } else {
            px(c, 5, 12, 2, 2, pants);
            px(c, 9, 12, 2, 3, pants);
            px(c, 5, 14, 2, 1, 0x1c1c1c);
          }
        });
      }
    }
  });
}

// 3x5-Ziffern für Trikotnummern
const DIGITS = ['111101101101111', '010110010010111', '111001111100111', '111001111001111', '101101111001001', '111100111001111', '111100111101111', '111001001001001', '111101111101111', '111101111001111'];

function digit(c: Ctx, d: number, x: number, y: number, col: number) {
  const bits = DIGITS[d];
  for (let i = 0; i < 15; i++) if (bits[i] === '1') px(c, x + (i % 3), y + Math.floor(i / 3), 1, 1, col);
}

function drawFighters(scene: Phaser.Scene) {
  for (const sp of SPECIES) {
    const col = TYPE_COLORS[sp.types[0]];
    for (const view of ['front', 'back'] as const) {
      canvasTex(scene, `fighter_${sp.no}_${view}`, 32, 32, (c) => {
        // Helm
        px(c, 12, 2, 8, 1, col.helmet);
        px(c, 11, 3, 10, 8, col.helmet);
        if (view === 'front') {
          px(c, 13, 6, 6, 5, sp.skin);
          px(c, 14, 7, 1, 1, 0x1c1c1c);
          px(c, 17, 7, 1, 1, 0x1c1c1c);
          px(c, 12, 8, 8, 1, 0xbdbdbd);
          px(c, 12, 10, 8, 1, 0xbdbdbd);
          px(c, 15, 8, 2, 3, 0xbdbdbd);
        } else {
          px(c, 15, 2, 2, 9, col.trim);
        }
        // Hals
        px(c, 14, 11, 4, 2, sp.skin);
        // Schulterpolster und Trikot
        px(c, 6, 13, 20, 3, col.jersey);
        px(c, 8, 16, 16, 7, col.jersey);
        px(c, 6, 13, 3, 1, col.trim);
        px(c, 23, 13, 3, 1, col.trim);
        // Arme
        px(c, 4, 15, 3, 2, col.jersey);
        px(c, 25, 15, 3, 2, col.jersey);
        px(c, 4, 17, 3, 5, sp.skin);
        px(c, 25, 17, 3, 5, sp.skin);
        // Nummer
        const n = sp.number;
        if (n >= 10) {
          digit(c, Math.floor(n / 10), 12, 16, col.trim);
          digit(c, n % 10, 17, 16, col.trim);
        } else digit(c, n, 15, 16, col.trim);
        // Hose
        px(c, 9, 23, 14, 5, 0xe6e6e6);
        px(c, 9, 23, 1, 5, col.trim);
        px(c, 22, 23, 1, 5, col.trim);
        // Stutzen und Schuhe
        px(c, 10, 28, 4, 2, col.jersey);
        px(c, 18, 28, 4, 2, col.jersey);
        px(c, 9, 30, 5, 2, 0x1c1c1c);
        px(c, 18, 30, 5, 2, 0x1c1c1c);
      });
    }
  }
}

function drawMisc(scene: Phaser.Scene) {
  canvasTex(scene, 'contract', 12, 14, (c) => {
    px(c, 0, 0, 12, 14, 0xf5f0e1);
    px(c, 0, 0, 12, 1, 0xb59f74);
    for (let y = 3; y < 11; y += 2) px(c, 2, y, 8, 1, 0x8a8f98);
    px(c, 6, 11, 5, 1, 0x2f7fd1);
  });
  canvasTex(scene, 'logo', 32, 32, (c) => {
    // Underdogs-Logo: Anker mit Football als Querstück
    px(c, 15, 4, 2, 22, 0x8a4b2a);
    px(c, 12, 2, 8, 3, 0x8a4b2a);
    px(c, 8, 22, 16, 2, 0x8a4b2a);
    px(c, 6, 18, 3, 5, 0x8a4b2a);
    px(c, 23, 18, 3, 5, 0x8a4b2a);
    px(c, 9, 9, 14, 6, 0x6b3a1e);
    px(c, 7, 10, 2, 4, 0x6b3a1e);
    px(c, 23, 10, 2, 4, 0x6b3a1e);
    px(c, 12, 11, 8, 1, 0xf5f0e1);
    for (let x = 13; x < 20; x += 2) px(c, x, 10, 1, 3, 0xf5f0e1);
  });
}

export function generateTextures(scene: Phaser.Scene) {
  drawTiles(scene);
  drawPeople(scene);
  drawFighters(scene);
  drawMisc(scene);
}
