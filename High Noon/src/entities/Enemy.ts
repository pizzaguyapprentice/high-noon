import * as Phaser from 'phaser';
import { BALANCE } from '../config/balance.ts';
import { ReloadBar } from '../ui/ReloadBar.ts';
import {ENEMY_STATES,type EnemyPerception, type EnemyStateKey} from '../ai/EnemyStates.ts';
import { StateMachine } from '../ai/StateMachine.ts';
import type {Pathfinder} from '../systems/Pathfinder.ts';
const ARRIVE_DISTANCE = 6;
const REPATH_INTERVAL = 400;

export interface EnemyOptions {
  maxHealth: number;
  speedMultiplier: number;
  fireInterval: number;
  reloadTime: number;
  bulletSpeed: number;
  cashDrop?: number;
  isBoss?: boolean;
  size?: number;
  color?: number;
}

export class Enemy extends Phaser.GameObjects.Rectangle {
  
  declare body: Phaser.Physics.Arcade.Body;
  readonly maxHealth: number;
  readonly bulletSpeed: number;
  readonly cashDrop: number;
  readonly isBoss: boolean;
  private health: number;
  private healthBar: Phaser.GameObjects.Graphics;
  private readonly speedMultiplier: number;
  private readonly fireInterval: number;
  private readonly reloadTime: number;
  
  lastKnownTarget = new Phaser.Math.Vector2();
  searchUntil = 0;
  private ai : StateMachine<Enemy, EnemyPerception, EnemyStateKey>;


  private nextShotAt: number;
  private shotsFired = 0;
  private reloadUntil = 0;
  private reloadBar: ReloadBar;
  private readonly weaponModel: Phaser.GameObjects.Rectangle;
  enemyDot;
  bossIndicator?: Phaser.GameObjects.Text;
  private path: Phaser.Math.Vector2[] = [];
  private nextRepathAt = 0;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    private pathfinder: Pathfinder,
    size = 16,
    options?: EnemyOptions,
  ) {
    super(scene, x, y, size, size, options?.color ?? 0x333333);
    this.maxHealth = options?.maxHealth ?? BALANCE.enemy.maxHealth;
    this.health = this.maxHealth;
    this.speedMultiplier = options?.speedMultiplier ?? 1;
    this.fireInterval = options?.fireInterval ?? BALANCE.enemy.fireInterval;
    this.reloadTime = options?.reloadTime ?? BALANCE.enemy.reloadTime;
    this.bulletSpeed = options?.bulletSpeed ?? BALANCE.enemy.bulletSpeed;
    this.cashDrop = options?.cashDrop ?? 0;
    this.isBoss = options?.isBoss ?? false;
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.body.setCollideWorldBounds(true);
    this.weaponModel = scene.add.rectangle(x, y, 12, 6, 0x808080).setOrigin(0, 0.5);
    this.healthBar = scene.add.graphics().setDepth(20);
    this.updateHealthBar();
    this.enemyDot = scene.add.circle(x, y, 50, 0x0);
    if (this.isBoss) {
      this.bossIndicator = scene.add.text(x, y, '💀', {
        fontSize: '72px',
        stroke: '#000000',
        strokeThickness: 8,
      }).setOrigin(0.5);
      scene.cameras.main.ignore(this.bossIndicator);
    }
    this.enemyDot.setDepth(100);
    scene.cameras.main.ignore(this.enemyDot);

    this.reloadBar = new ReloadBar(scene, 0xe74c3c);
    //Stagger the first shot so enemies don't all fire on the same frame
    this.nextShotAt = scene.time.now + Phaser.Math.Between(0, this.fireInterval);
    this.ai = new StateMachine<Enemy,EnemyPerception,EnemyStateKey>(this,ENEMY_STATES,"idle");
  }

  get aiState(): EnemyStateKey{
    return this.ai.current;
  }

  takeDamage(amount: number): boolean {
    if (!this.active) {
      return false;
    }
    this.health = Math.max(0, this.health - amount);
    this.updateHealthBar();
    this.setFillStyle(0x780606);
    this.scene.time.delayedCall(1000, () => this.setFillStyle(0x333333)); 
    return this.health <= 0;
  }

  think(perception: EnemyPerception){
    this.ai.update(perception);
  }

  aimAt(target: { x: number; y: number }) {
    const angle = Phaser.Math.Angle.Between(this.x, this.y, target.x, target.y);
    const barrelOffset = this.width / 2;
    this.weaponModel
      .setPosition(
        this.x + Math.cos(angle) * barrelOffset,
        this.y + Math.sin(angle) * barrelOffset,
      )
      .setRotation(angle)
      .setDepth(this.depth + 1);
  }

  getMuzzlePosition(): Phaser.Math.Vector2 {
    const angle = this.weaponModel.rotation;
    const distance = this.width / 2 + this.weaponModel.width;
    return new Phaser.Math.Vector2(
      this.x + Math.cos(angle) * distance,
      this.y + Math.sin(angle) * distance,
    );
  }

  chase(target: { x: number; y: number }, kills: number) {
    const bonus = Math.min(kills, BALANCE.enemy.killScalingCap) * BALANCE.enemy.speedPerKill;
    this.navigateTo(target, (BALANCE.enemy.speed + bonus) * this.speedMultiplier);
    //this.scene.physics.moveTo(this, target.x, target.y, BALANCE.enemy.speed + bonus);
  }

  moveToward(point:{x:number,y:number}, speed:number):boolean{
      if(Phaser.Math.Distance.Between(this.x,this.y,point.x,point.y) <= ARRIVE_DISTANCE){
        this.stop();
        return true;
      }
      this.navigateTo(point,speed * this.speedMultiplier);
      //this.scene.physics.moveTo(this, point.x,point.y,speed);
      return false;
  }

  stop(){
    this.body.setVelocity(0,0);
    this.clearPath();
  }
  clearPath() {
    this.path = [];
    this.nextRepathAt = 0;
  }

  private navigateTo(goal:{x:number;y:number},speed:number){
    const now = this.scene.time.now;

    if(now >= this.nextRepathAt){
      this.nextRepathAt = now + REPATH_INTERVAL+Phaser.Math.Between(0,200);
      this.pathfinder.findPath(this.x, this.y, goal.x, goal.y, (path) => {
        // the path arrives a few frames later; the enemy may be dead by then
        if (this.active && path) {
          this.path = path.slice(1); // first point is the tile we're already on
        }
      });
    }

    const next = this.path[0];
    if (next && Phaser.Math.Distance.Between(this.x, this.y, next.x, next.y) <= ARRIVE_DISTANCE) {
      this.path.shift();
    }

    const waypoint = this.path[0] ?? goal;
    this.scene.physics.moveTo(this, waypoint.x, waypoint.y, speed);
  }

  

  isReadyToFire(now: number): boolean {
    return this.active && now >= this.nextShotAt;
  }

  delayFiring(now:number, ms:number){
    this.nextShotAt = Math.max(this.nextShotAt, now + ms);
  }

  registerShot(now: number, kills: number) {
    this.shotsFired += 1;

    if (this.shotsFired >= BALANCE.enemy.clipSize) {
      this.shotsFired = 0;
      this.reloadUntil = now + this.reloadTime;
      this.nextShotAt = this.reloadUntil;
      return;
    }

    const fasterBy = Math.min(kills, BALANCE.enemy.killScalingCap) * BALANCE.enemy.fireIntervalPerKill;
    this.nextShotAt = now + this.fireInterval - fasterBy;
  }

    showAlert(symbol: string) {
    const text = this.scene.add.text(this.x, this.y - 20, symbol, {
      fontSize: '18px',
      fontStyle: 'bold',
      color: '#ffd000',
      stroke: '#000000',
      strokeThickness: 4,
    }).setOrigin(0.5).setDepth(22);
 
    this.scene.tweens.add({
      targets: text,
      y: text.y - 14,
      alpha: 0,
      delay: 350,
      duration: 450,
      onComplete: () => text.destroy(),
    });
  }

  updateReloadBar(now: number) {
    this.updateHealthBar();
    const remaining = this.reloadUntil - now;
    if (remaining > 0) {
      this.reloadBar.show(this.x, this.y, 1 - remaining / this.reloadTime, remaining);
    } else {
      this.reloadBar.hide();
    }
  }

  private updateHealthBar() {
    const width = 24;
    const height = 4;
    this.healthBar.clear();
    this.healthBar.fillStyle(0x301010);
    this.healthBar.fillRect(this.x - width / 2, this.y - 16, width, height);
    this.healthBar.fillStyle(0xe74c3c);
    this.healthBar.fillRect(
      this.x - width / 2,
      this.y - 16,
      width * (this.health / this.maxHealth),
      height,
    );
  }

  destroy(fromScene?: boolean) {
    this.weaponModel?.destroy();
    this.enemyDot?.destroy();
    this.bossIndicator?.destroy();
    this.healthBar?.destroy();
    this.reloadBar?.destroy();
    super.destroy(fromScene);
  }
}