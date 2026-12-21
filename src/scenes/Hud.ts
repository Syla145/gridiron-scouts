import Phaser from 'phaser';
import { Ui } from '../ui/Ui';

// Läuft dauerhaft über allen anderen Szenen und hält Dialoge und Menüs (ohne Kamera-Zoom).
export class Hud extends Phaser.Scene {
  ui!: Ui;

  constructor() {
    super('Hud');
  }

  create() {
    this.ui = new Ui(this);
  }
}

export const getUi = (scene: Phaser.Scene) => (scene.scene.get('Hud') as Hud).ui;
