export const BALANCE = {
  
  player: {
    maxHealth: 4,
    speed: 95,

    reloadSpeed: 80,

    dodgeCooldown: 1500,
    dodgeDuration: 400,
    dodgeMultiplier: 2.5,
    dodgeZoomOut: 0.98,
    dodgeZoomTime: 100,

    hitZoomOut: 0.87,
    hitZoomTime: 500,
    hitScreenTransparency: 0.3,
    hitScreenTime: 100,
  },

  enemy: {
    maxHealth: 2,
    speed: 70,

    bulletDamage: 1,
    bulletSpeed: 500,
    fireInterval: 2000,
    fireIntervalPerKill: 40,
    reloadTime: 6000,
    clipSize: 6,
    spread: 0.7,

    speedPerKill: 1.2,
    killScalingCap: 20,

    loseRange:500,
    detectRange: 500,      
    reactionTime: 1000,     
    searchDuration: 6000,   
    searchSpeedFactor: 0.75,
  },

  boss: {
    spawnThreshold: 100,
    spawnDistance: 220,
    maxHealth: 16,
    speedMultiplier: 1.20,
    fireInterval: 900,
    reloadTime: 3000,
    bulletSpeed: 650,
    size: 24,
    color: 0x7a1515,
    cashDrop: 500,
  },

  horse: {
    price:10,
    mountRange:40,
    //px per second
    acceleration:200, 
    deceleration: 400,
    speeds:{stand: 0, walk:100,trot:200,canter:220,gallop:320},
    //radians per second
    turnRates:{stand:3,walk:3,trot:2.5,canter:2,gallop:1.4},
    //cam zoom out on horse
    horseZoomOut: 0.9,
    horseZoomTime: 150,
  },

  blood: {
    bloodPoolMinSize: 15,
    bloodPoolMaxSize: 25,
    bloodPoolMinTime: 1500,
    bloodPoolMaxTime:2000,
    splatterCount: 25,
    },


//guns
  unlocks: {
  rifleUnlockKills: 1,
  shotgunUnlockKills: 2,
  dynamiteUnlockKills: 3,
  },

  revolver: {
    damage: 2,
    maxAmmo: 6,
    reloadPerBullet: 400,
    bulletSpeed: 1500,
    fireDelay: 0,
    pellets: 1,
    minSpread: 16,
    spreadPerShot: 16,
    maxSpread: 120,
    cursorCooldown: 500,
    minCircleScale: 0.5,
    maxCircleScale: 2.5,
    range: 100,
    movementPenalty: 1,
    shootZoomOut: 0.95,
    shootZoomTime: 200,
  },

  rifle: {
    damage: 4,
    maxAmmo: 8,
    reloadPerBullet: 700,
    bulletSpeed: 2000,
    fireDelay: 800,
    pellets:1,
    minSpread: 16,
    spreadPerShot: 6,
    maxSpread: 60,
    cursorCooldown: 1800,
    minCircleScale: 0.4,
    maxCircleScale: 2.5,
    range:300,
    movementPenalty: 3,
    shootZoomOut: 0.85,
    shootZoomTime: 400,
  },

  shotgun: {
    damage: 1,
    maxAmmo: 2,
    reloadPerBullet: 600,
    bulletSpeed: 1500,
    fireDelay:1000,
    pellets:6,
    minSpread: 26,
    spreadPerShot: 28,
    maxSpread: 150,
    cursorCooldown: 1500,
    minCircleScale: 1,
    maxCircleScale: 2.8,
    range: 100,
    movementPenalty: 1.3,
    shootZoomOut: 0.8,
    shootZoomTime: 500,
  },

  dynamite: {
    activationRadius: 120,
    blastRadius: 160,
    shootZoomOut: 0.7,
    shootZoomTime: 500,
  },
  

//pickups
  cowboyHat: {
    placedOnMap: 7,
    emoji: "🤠",
    bgColor: "#b1afaf37",
    sound: "moneypickup",
    size: 25,
    padding: { left: 2, right: 2, top: 2, bottom: 2 },
    speedMult: 1.5,
    duration: 20000,
  },

  beerHeal: {
    placedOnMap: 15,
    healAmount: 2,
    emoji: "🍺",
    bgColor: "#b1afaf37",
    sound: "heal",
    size: 25,
    padding: { left: 2, right: 2, top: 2, bottom: 2 },
  },

  cash: {
    placedOnMap: 15,
    value: 10,
    emoji: "💵",
    bgColor: "#b1afaf37",
    sound: "moneypickup",
    size: 30,
    padding: { left: 2, right: 2, top: 2, bottom: 2 },
  },

  goldBag: {
    placedOnMap: 5,
    value: 50,
    emoji: "💰",
    bgColor: "#b1afaf37",
    sound: "moneypickup",
    size: 25,
    padding: { left: 2, right: 2, top: 2, bottom: 2 },
  },

} as const;
