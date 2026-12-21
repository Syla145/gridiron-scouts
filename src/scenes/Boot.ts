import Phaser from 'phaser';
import { generateTextures } from '../gfx/textures';

export class Boot extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  preload() {
    // Importierte KI-Sprites laden (falls vorhanden). Was fehlt, erzeugt generateTextures als Platzhalter.
    this.load.on('filecomplete-json-sprites', (_key: string, _type: string, data: Record<string, string>) => {
      for (const [key, file] of Object.entries(data)) this.load.image(key, `sprites/${file}`);
    });
    this.load.on('loaderror', (file: Phaser.Loader.File) => console.warn(`Grafik fehlt: ${file.src}`));
    this.load.json('sprites', 'sprites/manifest.json');
  }

  create() {
    generateTextures(this);
    this.scene.launch('Hud');
    this.scene.start('Title');
  }
}
