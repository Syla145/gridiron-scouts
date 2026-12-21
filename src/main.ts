import Phaser from 'phaser';
import { Battle } from './scenes/Battle';
import { Boot } from './scenes/Boot';
import { Hud } from './scenes/Hud';
import { Title } from './scenes/Title';
import { World } from './scenes/World';
import { H, W } from './ui/Ui';

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: W,
  height: H,
  backgroundColor: '#10131a',
  pixelArt: true,
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  scene: [Boot, Title, World, Battle, Hud],
});

// Für Tests und Debugging in der Browser-Konsole
(window as unknown as { game: Phaser.Game }).game = game;
