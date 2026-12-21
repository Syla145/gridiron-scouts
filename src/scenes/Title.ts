import Phaser from 'phaser';
import { getLang, setLang, t } from '../i18n';
import { hasSave, loadGame, newGame, setState } from '../game/state';
import { FONT, H, W } from '../ui/Ui';
import { getUi } from './Hud';

export class Title extends Phaser.Scene {
  constructor() {
    super('Title');
  }

  create() {
    // Hintergrund: Spielfeld mit Yard-Linien
    const g = this.add.graphics();
    g.fillStyle(0x2f7a32).fillRect(0, 0, W, H);
    g.fillStyle(0x358a38);
    for (let i = 0; i < 12; i += 2) g.fillRect(i * 56, 0, 56, H);
    g.fillStyle(0xf2f2f2);
    for (let i = 0; i <= 12; i++) g.fillRect(i * 56, 0, 2, H);
    this.add.image(W / 2, 92, 'logo').setDisplaySize(128, 128);
    this.add
      .text(W / 2, 175, 'GRIDIRON SCOUTS', { fontFamily: FONT, fontSize: '52px', fontStyle: 'bold', color: '#f7d046', stroke: '#1d2b53', strokeThickness: 8 })
      .setOrigin(0.5);
    for (const [no, x] of [[1, 170], [4, 320], [6, 470]] as const) {
      this.add.image(x, 290, `fighter_${no}_front`).setDisplaySize(96, 96);
    }
    this.hint = this.add.text(W / 2, H - 24, '', { fontFamily: FONT, fontSize: '16px', color: '#ffffff' }).setOrigin(0.5);
    this.time.delayedCall(50, () => this.menu());
  }

  private hint!: Phaser.GameObjects.Text;

  private async menu() {
    const ui = getUi(this);
    while (true) {
      this.hint.setText(t('title.hint'));
      const save = hasSave();
      const opts = [...(save ? [t('title.continue')] : []), t('title.new'), t('title.lang')];
      const pick = await ui.choose(opts, { cancelable: false, x: W / 2 - 150, y: 360, width: 300, fontSize: 20 });
      const label = opts[pick];
      if (label === t('title.continue')) {
        loadGame();
        this.scene.start('World');
        return;
      }
      if (label === t('title.new')) {
        if (save && (await ui.ask(t('title.overwrite'), [t('yes'), t('no')])) !== 0) continue;
        setState(newGame(getLang()));
        this.scene.start('World');
        return;
      }
      setLang(getLang() === 'de' ? 'en' : 'de');
    }
  }
}
