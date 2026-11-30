import * as Phaser from 'phaser';
import { BALANCE } from '../config/balance.ts';
import { Enemy } from '../entities/Enemy.ts';
import { Level } from '../world/Level.ts';
import { Projectiles } from './Projectiles.ts';
import { Pathfinder } from './Pathfinder.ts';
export interface SpawnPoint {
  x: number;
  y: number;
  size?: number;
}

type Target = { x: number; y: number };

export class EnemyManager extends Phaser.Events.EventEmitter {
  static readonly Events = {
    Killed: 'enemy-killed',
    WaveCleared: 'wave-cleared',
  } as const;

  readonly group: Phaser.Physics.Arcade.Group;

  constructor(
    private scene: Phaser.Scene,
    private level: Level,
    private target: Target,
    private projectiles: Projectiles,
    private pathfinder: Pathfinder,
  ){
    super();

    this.group = scene.physics.add.group({ collideWorldBounds: true });
    scene.physics.add.collider(this.group, level.walls);
    scene.physics.add.collider(this.group, this.group);

    scene.physics.add.overlap(this.group, projectiles.playerBullets, (enemy, bullet) => {
      this.onShot(enemy as Enemy, bullet as Phaser.GameObjects.Rectangle);
    });

    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.removeAllListeners());
  }

  spawnWave(points: SpawnPoint[]) {
    for (const { x, y, size } of points) {
      this.group.add(new Enemy(this.scene, x, y, this.pathfinder, size));
    }
  }

  spawnBoss() {
    const spawn = this.findBossSpawn();
    const boss = BALANCE.boss;
    this.group.add(new Enemy(this.scene, spawn.x, spawn.y, this.pathfinder, boss.size, {
      maxHealth: boss.maxHealth,
      speedMultiplier: boss.speedMultiplier,
      fireInterval: boss.fireInterval,
      reloadTime: boss.reloadTime,
      bulletSpeed: boss.bulletSpeed,
      cashDrop: boss.cashDrop,
      isBoss: true,
      color: boss.color,
    }));
  }

  update(kills: number) {
    const now = this.scene.time.now;
    for (const enemy of this.group.getChildren() as Enemy[]) {
      const distance = Phaser.Math.Distance.Between(enemy.x,enemy.y,this.target.x,this.target.y);
      enemy.aimAt(this.target);
      const canSeeTarget = distance <= BALANCE.enemy.loseRange && this.level.hasLineOfSight(enemy,this.target);
      enemy.think({now,target:this.target,kills,distance,canSeeTarget});

      if(enemy.aiState === "advancing"){
        this.tryShoot(enemy,now,kills);
      }

      enemy.enemyDot.setPosition(enemy.x, enemy.y);
      enemy.bossIndicator?.setPosition(enemy.x, enemy.y);
      enemy.updateReloadBar(now);
    }
  }

  tracePlayerBullets(delta: number) {
    this.projectiles.tracePlayerBullets(this.group, (enemy, bullet) => {
      this.onShot(enemy as Enemy, bullet);
    }, delta);
  }

  explodeAt(x: number, y: number, radius: number) {
    for (const enemy of this.group.getChildren() as Enemy[]) {
      if (enemy.active && Phaser.Math.Distance.Between(x, y, enemy.x, enemy.y) <= radius) {
        this.onShot(enemy);
      }
    }
  }

  private tryShoot(enemy: Enemy, now: number, kills: number) {
    if (!enemy.isReadyToFire(now)) {
      return;
    }
    this.scene.sound.play('sixshootershot', { volume: 0.2, detune: Phaser.Math.Between(-100, 100) });
    enemy.registerShot(now, kills);

    const direction = new Phaser.Math.Vector2(this.target.x - enemy.x, this.target.y - enemy.y)
      .rotate(Phaser.Math.FloatBetween(-BALANCE.enemy.spread, BALANCE.enemy.spread))
      .normalize();
    const muzzle = enemy.getMuzzlePosition();
    this.projectiles.createShotSmoke(muzzle.x, muzzle.y);
    this.projectiles.fireEnemyBullet(muzzle.x, muzzle.y, direction, enemy.bulletSpeed);
  }

  private findBossSpawn(): SpawnPoint {
    const radii = [BALANCE.boss.spawnDistance - 60, BALANCE.boss.spawnDistance, BALANCE.boss.spawnDistance + 60];
    const startAngle = Phaser.Math.FloatBetween(0, Math.PI * 2);
    for (const radius of radii) {
      for (let step = 0; step < 24; step++) {
        const angle = startAngle + (step / 24) * Math.PI * 2;
        const x = this.target.x + Math.cos(angle) * radius;
        const y = this.target.y + Math.sin(angle) * radius;
        if (
          x >= 32 && x <= this.level.width - 32 &&
          y >= 32 && y <= this.level.height - 32 &&
          !this.level.isWall(x, y)
        ) {
          return { x, y };
        }
      }
    }

    let nearest = this.level.findFreeSpot();
    let nearestDistance = Phaser.Math.Distance.Between(
      nearest.x,
      nearest.y,
      this.target.x,
      this.target.y,
    );
    for (let attempt = 0; attempt < 20; attempt++) {
      const candidate = this.level.findFreeSpot();
      const distance = Phaser.Math.Distance.Between(
        candidate.x,
        candidate.y,
        this.target.x,
        this.target.y,
      );
      if (distance < nearestDistance) {
        nearest = candidate;
        nearestDistance = distance;
      }
    }
    return nearest;
  }

  private onShot(enemy: Enemy, bullet?: Phaser.GameObjects.Rectangle) {
    if (!enemy.active || (bullet && !bullet.active)) {
      return;
    }
    const damage = bullet?.getData('damage') ?? enemy.maxHealth;
    bullet?.destroy();
    if (!enemy.takeDamage(damage)) {
      return;
    }
    enemy.destroy();

    this.scene.sound.play('hitmark', {
      volume: Phaser.Math.FloatBetween(0.5, 0.7),
      detune: Phaser.Math.Between(-500, 500),
    });
    this.scene.sound.play(`death${Phaser.Math.Between(0, 8)}`, {
      volume: Phaser.Math.FloatBetween(0.3, 0.35),
      detune: Phaser.Math.Between(0, 800),
    });

    const pool = this.scene.add.circle(enemy.x, enemy.y, 2, 0X780606).setDepth(-1);
    this.scene.tweens.add({
    targets: pool,
    radius: Phaser.Math.Between(BALANCE.blood.bloodPoolMinSize, BALANCE.blood.bloodPoolMaxSize),
    duration: Phaser.Math.Between(BALANCE.blood.bloodPoolMinTime, BALANCE.blood.bloodPoolMaxTime),
    });

    for (let i = 0; i < BALANCE.blood.splatterCount; i++) {
      const bloodDrop = this.scene.add.circle(enemy.x, enemy.y, 2, 0x780606);
       this.scene.tweens.add({
          targets: bloodDrop,
          x:enemy.x + Phaser.Math.Between(-40, 40),
          y:enemy.y  + Phaser.Math.Between(-40, 40),
          alpha: 0,
          duration: 250,
          onComplete: () => bloodDrop.destroy(),
      });
    }

    this.emit(EnemyManager.Events.Killed, enemy);
    if (this.group.countActive() === 0) {
      this.emit(EnemyManager.Events.WaveCleared);
    }
  }
}