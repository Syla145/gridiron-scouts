import Phaser from 'phaser';
import { generateTextures } from '../gfx/textures';

export class Boot extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  create() {
    generateTextures(this);
    this.scene.launch('Hud');
    this.scene.start('Title');
  }
}
