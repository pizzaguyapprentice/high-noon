import { Scene } from 'phaser';

const MAP_KEY = 'testlevel';
const MAP_PATH = 'map/testlevel2.json'; 

interface TiledTilesetJSON {
  name: string;
  image?: string;
  source?: string;
}



export class Preloader extends Scene{
    constructor ()
    {
        super('Preloader');
    }

    init ()
    {
        //  We loaded this image in our Boot Scene, so we can display it here
        this.add.image(512, 384, 'background');

        //  A simple progress bar. This is the outline of the bar.
        this.add.rectangle(512, 384, 468, 32).setStrokeStyle(1, 0xffffff);

        //  This is the progress bar itself. It will increase in size from the left based on the % of progress.
        const bar = this.add.rectangle(512-230, 384, 4, 28, 0xffffff);

        //  Use the 'progress' event emitted by the LoaderPlugin to update the loading bar
        this.load.on('progress', (progress: number) => {

            //  Update the progress bar (our bar is 464px wide, so 100% = 464px)
            bar.width = 4 + (460 * progress);

        });
    }

    preload ()
    {
        //  Load the assets for the game - Replace with your own assets
        this.load.setPath('assets');
        for (let i = 1; i <= 22; i++) {
            this.load.audio(`ricochet-${i}`, `sounds/sfx/gunshots/ricochets/ricochet-${i}.mp3`);
        }
        for (let i = 0; i <= 8; i++) {
            this.load.audio(`death${i}`, `sounds/sfx/gunshots/death/death${i}.ogg`);
        }
        for (let i = 0; i <= 3; i++) {
            this.load.audio(`playerhit${i}`, `sounds/sfx/gunshots/playerhit/playerhit${i}.wav`);
        }
        this.load.audio('horseneigh', 'sounds/sfx/horse/horseneigh.mp3');
        this.load.audio('horsego', 'sounds/sfx/horse/horsego.mp3');
        this.load.image('logo', 'logo.png');
        this.load.audio('sixshootershot','sounds/sfx/gunshots/revolver/sixshootershot.mp3');
        this.load.audio('introjingle','sounds/sfx/introjingle.mp3');
        this.load.audio('moneypickup','sounds/sfx/money/moneypickup.mp3');
        this.load.audio('bgmusichill', 'sounds/music/bgmusichill.mp3');
        this.load.audio('sixshootercylinder', 'sounds/sfx/gunshots/revolver/cylinder.mp3');
        this.load.audio('sixshooterinsert', 'sounds/sfx/gunshots/revolver/bullet.mp3');
        this.load.audio('hitmark', 'sounds/sfx/gunshots/death/hitmark.mp3');
        //this.load.audio('scream', 'sounds/sfx/gunshots/death/scream.mp3');
        this.load.audio('gameover', 'sounds/sfx/gameover.mp3');
        this.load.audio('heal', 'sounds/sfx/pickups/heal/heal.wav');
        
        this.load.image('health4', 'health/health4.png');
        this.load.image('health3', 'health/health3.png');
        this.load.image('health2', 'health/health2.png');
        this.load.image('health1', 'health/health1.png');
        this.load.image('hud-weapons', 'ui/panel.png');
        this.load.image('hud-banner', 'ui/banner.png');
        this.load.image('hud-ammo', 'ui/ammo.png');
        this.load.image('hud-bounty', 'ui/bounty.png');

    
        //this.load.tilemapTiledJSON('testlevel', 'map/testlevel2.json');
        this.load.once(
        `filecomplete-tilemapJSON-${MAP_KEY}`,
        (_key: string, _type: string, map: { tilesets: TiledTilesetJSON[] }) => {
            const mapFolder = MAP_PATH.substring(0, MAP_PATH.lastIndexOf('/') + 1);

            for (const tileset of map.tilesets) {
            if (!tileset.image) {
                console.error(`Tileset "${tileset.name}" is external (${tileset.source}). Embed it in Tiled.`);
                continue;
            }
            this.load.image(tileset.name, mapFolder + tileset.image);
            }
        },
        );
        this.load.tilemapTiledJSON(MAP_KEY, MAP_PATH);
    
    }

    create ()
    {
        //  When all the assets have loaded, it's often worth creating global objects here that the rest of the game can use.
        //  For example, you can define global animations here, so we can use them in other scenes.

        //  Move to the MainMenu. You could also swap this for a Scene Transition, such as a camera fade.
        this.scene.start('MainMenu');
    }
}
