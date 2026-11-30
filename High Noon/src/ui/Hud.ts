import * as Phaser from 'phaser';
import { BALANCE } from '../config/balance.ts';
import type { Player } from '../entities/Player.ts';
import type { Level } from '../world/Level.ts';

const PANEL_PADDING = { padding: { x: 8, y: 4 } };

export class Hud {
  private static readonly HOTBAR_DURATION = 2000;
  private cashText: Phaser.GameObjects.Text;
  private ammoText: Phaser.GameObjects.Text;
  private revolverText: Phaser.GameObjects.Text;
  private rifleText: Phaser.GameObjects.Text;
  private shotgunText: Phaser.GameObjects.Text;
  private dynamiteText: Phaser.GameObjects.Text;
  private killText: Phaser.GameObjects.Text;
  private bountyText: Phaser.GameObjects.Text;
  private bossWarning: Phaser.GameObjects.Container;
  private healthBar: Phaser.GameObjects.Image;
  private hotbarGroup: Phaser.GameObjects.Group;
  private hotbarHideTimer?: Phaser.Time.TimerEvent;

  hudGroup: Phaser.GameObjects.Group;
  minimap;
  uiCamera: Phaser.Cameras.Scene2D.Camera;
  playerDot: Phaser.GameObjects.Arc;

  constructor(scene: Phaser.Scene, player: Player, level: Level) {
    const addPanel = (texture: string, x: number, y: number, width: number, height: number) =>
      
    scene.add.image(x, y, texture)
    .setOrigin(0)
    .setDisplaySize(width, height)
    .setScrollFactor(0)
    .setDepth(99);

    this.cashText = this.pin(scene.add.text(908, 30, '', {
      fontSize: '26px', color: '#fff5da', ...PANEL_PADDING,
    }).setOrigin(0.5));
    this.ammoText = this.pin(scene.add.text(808, 74, '', {
      fontSize: '22px', color: '#742d1e', ...PANEL_PADDING,
    }).setOrigin(0, 0.5));
    this.revolverText = this.pin(scene.add.text(20, 240, '1: revolver', {
      fontSize: '24px', ...PANEL_PADDING,
    }));
    this.rifleText = this.pin(scene.add.text(20, 280, '2: rifle', {
      fontSize: '24px', ...PANEL_PADDING,
    }));
    this.shotgunText = this.pin(scene.add.text(20, 320, '3: shotgun', {
      fontSize: '24px', ...PANEL_PADDING,
    }));
    this.dynamiteText = this.pin(scene.add.text(20, 360, '4: dynamite', {
      fontSize: '24px', ...PANEL_PADDING,
    }));
    this.bountyText = this.pin(scene.add.text(808, 713, '', {
      fontSize: '22px', color: '#812f20', ...PANEL_PADDING,
    }).setOrigin(0, 0.5));
    this.bossWarning = scene.add.container(scene.scale.width / 2, scene.scale.height / 2, [
      scene.add.image(0, 0, 'hud-banner').setDisplaySize(760, 104),
      scene.add.text(0, 0, 'Deadman Dan has heard wind of your tales.\nPrepare to fight!', {
        fontSize: '28px',
        color: '#ffd447',
        align: 'center',
      }).setOrigin(0.5),
    ]).setScrollFactor(0).setDepth(110).setVisible(false);
    this.killText = this.pin(scene.add.text(808, 740, '', {
      fontSize: '22px', color: '#4d3322', ...PANEL_PADDING,
    }).setOrigin(0, 0.5));
    this.healthBar = scene.add.image(8, 8, 'health4')
    .setOrigin(0)
    .setDisplaySize(120,120)
    .setScrollFactor(0)
    .setDepth(100);

    this.hotbarGroup = scene.add.group([
      addPanel('hud-weapons', 12, 232, 360, 164),
      this.revolverText,
      this.rifleText,
      this.shotgunText,
      this.dynamiteText,
    ]);
    this.hotbarGroup.setVisible(false);

    this.hudGroup = scene.add.group([ 
    addPanel('hud-banner', 800, 8, 216, 44),
    addPanel('hud-ammo', 800, 56, 216, 36),
    addPanel('hud-bounty', 800, 696, 216, 64),
    this.cashText,
    this.ammoText,
    this.bountyText,
    this.killText,
    this.healthBar,
    this.bossWarning,

    ]);
    const minimapH = 250;
    const minimapW = 250;
    this.uiCamera = scene.cameras.add(0, 0, scene.scale.width, scene.scale.height);
    this.minimap = scene.cameras.add(
    scene.scale.width - minimapW - 15,
    scene.scale.height - minimapH - 85,
    minimapW,
    minimapH,
    );

    this.minimap.setZoom(0.1);
    this.minimap.startFollow(player, true);
    this.minimap.setBounds(0, 0, level.width, level.height);
    this.minimap.ignore(this.hudGroup);
    this.minimap.ignore(this.hotbarGroup);

    const minimapBorder = scene.add.rectangle(
    this.minimap.centerX,
    this.minimap.centerY,
    this.minimap.width + 5,
    this.minimap.height + 5,
    ).setStrokeStyle(5, 0x97714a, 0.85);
    
    this.minimap.setVisible(false);
    minimapBorder.setVisible(false);
    minimapBorder.setScrollFactor(0);
    minimapBorder.setDepth(100);
    this.minimap.ignore(minimapBorder); 
    
    scene.input.keyboard!.on('keydown-M', (_event: KeyboardEvent) =>{
      this.minimap.setVisible(!this.minimap.visible);
      minimapBorder.setVisible(!minimapBorder.visible);
      
    })

    this.playerDot = scene.add.circle(player.x, player.y, 70, 0x0);
    this.playerDot.setDepth(100);
    const uiObjects: Phaser.GameObjects.GameObject[] = [...this.hudGroup.getChildren(), minimapBorder, ...this.hotbarGroup.getChildren()]
    const isUi = (obj: Phaser.GameObjects.GameObject) => uiObjects.includes(obj);
    //so doesnt show on main non minimap screen
    //main camera doesnt draw the HUD
    scene.cameras.main.ignore(uiObjects);
    scene.cameras.main.ignore(this.playerDot);

    scene.children.list.forEach(obj => {
      if (!isUi(obj)) this.uiCamera.ignore(obj);
    });
    const ignoreNew = (obj: Phaser.GameObjects.GameObject) => {
      if (!isUi(obj)){
        this.uiCamera.ignore(obj);
      }
    };
    //ignore everything else
    scene.events.on(Phaser.Scenes.Events.ADDED_TO_SCENE, ignoreNew);

    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      scene.events.off(Phaser.Scenes.Events.ADDED_TO_SCENE, ignoreNew);
    });
  }

  setHealth(health: number){
    this.healthBar.setTexture(`health${health}`)
  }

  setCash(amount: number) {
    this.cashText.setText(`Cash: $${amount}`);
  }

  showBossWarning() {
    this.bossWarning.setAlpha(1).setVisible(true);
    this.bossWarning.scene.tweens.add({
      targets: this.bossWarning,
      alpha: 0,
      delay: 3000,
      duration: 700,
      onComplete: () => this.bossWarning.setVisible(false),
    });
  }

  setKills(kills: number) {
    if (kills < BALANCE.unlocks.rifleUnlockKills) {
    this.rifleText.setText('2: rifle - kills: ' + (BALANCE.unlocks.rifleUnlockKills - kills));
    } else {
    this.rifleText.setText('2: rifle');
    }
    if (kills < BALANCE.unlocks.shotgunUnlockKills) {
    this.shotgunText.setText('3: shotgun - kills: ' + (BALANCE.unlocks.shotgunUnlockKills - kills));
    } else {
    this.shotgunText.setText('3: shotgun');
    }
    if (kills < BALANCE.unlocks.dynamiteUnlockKills) {
    this.dynamiteText.setText('4: dynamite - kills: ' + (BALANCE.unlocks.dynamiteUnlockKills - kills));
    } else {
    this.dynamiteText.setText('4: dynamite');
    }
    this.killText.setText(`Kills: ${kills}`);
    this.bountyText.setText("Bounty: $" + kills * BALANCE.cash.value);
  }

  setEquipedGun(gun: string, kills: number) {
    if (gun === 'revolver') {
    this.revolverText.setColor('#e00606');
    } else {
    this.revolverText.setColor('#2a0f0f');
    }

    if (kills < BALANCE.unlocks.rifleUnlockKills) {
    this.rifleText.setColor('#747272');
    } else if (gun === 'rifle') {
      this.rifleText.setColor('#e00606');
    } else {
    this.rifleText.setColor('#2a0f0f');
    }

    if (kills < BALANCE.unlocks.shotgunUnlockKills) {
    this.shotgunText.setColor('#747272');
    } else if (gun === 'shotgun') {
    this.shotgunText.setColor('#e00606');
    } else {
    this.shotgunText.setColor('#2a0f0f');
    }

    if (kills < BALANCE.unlocks.dynamiteUnlockKills) {
    this.dynamiteText.setColor('#747272');
    } else if (gun === 'dynamite') {
    this.dynamiteText.setColor('#e00606');
    } else {
    this.dynamiteText.setColor('#2a0f0f');
    }
  }

  setAmmo(ammo: number, maxAmmo: number, reloading: boolean) {
    const prefix = reloading ? 'Reloading: ' : 'Ammo: ';
    this.ammoText.setText(`${prefix}${ammo}/${maxAmmo}`);
  }

  showHotbar() {
    this.hotbarGroup.setVisible(true);
    this.hotbarHideTimer?.remove();
    this.hotbarHideTimer = this.hotbarGroup.scene.time.delayedCall(
      Hud.HOTBAR_DURATION,
      () => this.hotbarGroup.setVisible(false),
    );
  }

  private pin(text: Phaser.GameObjects.Text) {
    return text.setScrollFactor(0).setDepth(100);
  }
}
