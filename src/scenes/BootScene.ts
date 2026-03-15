import Phaser from 'phaser';

export class BootScene extends Phaser.Scene {
    constructor() {
        super({ key: 'BootScene' });
    }

    preload() {
        // Create loading bar
        const { width, height } = this.scale;

        const progressBox = this.add.graphics();
        const progressBar = this.add.graphics();
        progressBox.fillStyle(0x222222, 0.85);
        progressBox.fillRoundedRect(width / 2 - 300, height / 2 - 30, 600, 60, 16);

        this.load.on('progress', (value: number) => {
            progressBar.clear();
            progressBar.fillStyle(0xf59e0b, 1);
            progressBar.fillRoundedRect(width / 2 - 292, height / 2 - 22, 584 * value, 44, 12);
        });

        this.load.on('complete', () => {
            progressBar.destroy();
            progressBox.destroy();
        });

        // All textures are generated in BootScene to avoid repeated heavy generation
        this.generateTextures();

        // Title text
        this.add.text(width / 2, height / 2 - 200, 'WICKET WARRIORS', {
            fontFamily: '"Trebuchet MS", sans-serif',
            fontSize: '96px',
            color: '#f59e0b',
            fontStyle: 'bold',
            stroke: '#000000',
            strokeThickness: 8,
        }).setOrigin(0.5);

        this.add.text(width / 2, height / 2 - 100, 'Smash. Survive. Dominate.', {
            fontFamily: '"Trebuchet MS", sans-serif',
            fontSize: '48px',
            color: '#94a3b8',
        }).setOrigin(0.5);

        this.add.text(width / 2, height / 2 + 60, 'Loading...', {
            fontFamily: '"Trebuchet MS", sans-serif',
            fontSize: '40px',
            color: '#64748b',
        }).setOrigin(0.5);
    }

    generateTextures() {
        const g = this.make.graphics({ x: 0, y: 0 });

        // ---- PLAYER (Batsman) ----
        g.clear();
        // Body
        g.fillStyle(0x1e40af, 1);
        g.fillRoundedRect(0, 30, 80, 100, 12);
        // Head
        g.fillStyle(0xfde68a, 1);
        g.fillCircle(40, 22, 24);
        // Helmet (simple semi-circle via rect + circle)
        g.fillStyle(0x1e3a8a, 1);
        g.fillRect(16, 0, 48, 24); // helmet top
        g.fillRect(14, 24, 52, 4); // brim
        // Bat
        g.fillStyle(0xca8a04, 1);
        g.fillRect(68, 40, 14, 70);
        g.fillStyle(0x92400e, 1);
        g.fillRect(72, 110, 6, 25);
        g.generateTexture('player', 90, 140);

        // ---- SWING INDICATOR ----
        g.clear();
        g.fillStyle(0xf59e0b, 0.8);
        g.fillRoundedRect(0, 0, 200, 50, 10);
        g.fillStyle(0xfef3c7, 0.9);
        g.fillRoundedRect(4, 4, 192, 42, 8);
        g.generateTexture('bat_swing', 200, 50);

        // ---- INCOMING BALL ----
        g.clear();
        g.fillStyle(0xef4444, 1);
        g.fillCircle(18, 18, 18);
        g.fillStyle(0xfca5a5, 1);
        g.fillCircle(14, 11, 5);
        // Seam line
        g.lineStyle(2, 0x991b1b, 1);
        g.strokeEllipse(18, 18, 30, 14);
        g.generateTexture('ball_enemy', 36, 36);

        // ---- FRIENDLY BALL ----
        g.clear();
        g.fillStyle(0x22c55e, 1);
        g.fillCircle(18, 18, 18);
        g.fillStyle(0x86efac, 1);
        g.fillCircle(14, 11, 5);
        g.lineStyle(2, 0x15803d, 1);
        g.strokeEllipse(18, 18, 30, 14);
        g.generateTexture('ball_friendly', 36, 36);

        // ---- ENEMY: Regular Bowler ----
        g.clear();
        g.fillStyle(0x7c3aed, 1);
        g.fillRoundedRect(5, 30, 70, 90, 10);
        g.fillStyle(0xfde68a, 1);
        g.fillCircle(40, 22, 22);
        // Evil eyes
        g.fillStyle(0x000000, 1);
        g.fillCircle(32, 20, 5);
        g.fillCircle(48, 20, 5);
        g.fillStyle(0xef4444, 1);
        g.fillCircle(34, 18, 2);
        g.fillCircle(50, 18, 2);
        // Throwing arm
        g.fillStyle(0x6d28d9, 1);
        g.fillRect(68, 35, 30, 12);
        g.fillCircle(100, 41, 10);
        g.generateTexture('enemy_bowler', 120, 130);

        // ---- ENEMY: Juggler Spinner ----
        g.clear();
        g.fillStyle(0x059669, 1);
        g.fillRoundedRect(5, 30, 70, 90, 10);
        g.fillStyle(0xfde68a, 1);
        g.fillCircle(40, 22, 22);
        g.fillStyle(0x000000, 1);
        g.fillCircle(32, 20, 5);
        g.fillCircle(48, 20, 5);
        g.fillStyle(0xfbbf24, 1);
        // Spin spiral on body
        g.lineStyle(3, 0x34d399, 1);
        g.strokeCircle(40, 75, 20);
        g.generateTexture('enemy_spinner', 120, 130);

        // ---- ENEMY: Boss (The Express) ----
        g.clear();
        g.fillStyle(0xb91c1c, 1);
        g.fillRoundedRect(0, 30, 120, 140, 12);
        g.fillStyle(0xfde68a, 1);
        g.fillCircle(60, 20, 35);
        // Skull-like eyes
        g.fillStyle(0xff0000, 1);
        g.fillCircle(46, 16, 9);
        g.fillCircle(74, 16, 9);
        g.fillStyle(0x000000, 1);
        g.fillCircle(46, 16, 5);
        g.fillCircle(74, 16, 5);
        // Crown
        g.fillStyle(0xf59e0b, 1);
        g.fillTriangle(30, 0, 50, -30, 60, 0);
        g.fillTriangle(50, -5, 60, -40, 70, -5);
        g.fillTriangle(70, 0, 80, -30, 90, 0);
        g.fillRect(30, 0, 60, 10);
        g.generateTexture('enemy_boss', 120, 180);

        // ---- HP HEART ----
        g.clear();
        g.fillStyle(0xef4444, 1);
        // Simple heart shape using two circles + triangle
        g.fillCircle(14, 12, 12);
        g.fillCircle(30, 12, 12);
        g.fillTriangle(2, 18, 42, 18, 22, 42);
        g.generateTexture('heart', 44, 44);

        // ---- PITCH BACKGROUND ----
        g.clear();
        g.fillStyle(0x365314, 1);
        g.fillRect(0, 0, 1080, 1920);
        // Pitch strip
        g.fillStyle(0xca8a04, 1);
        g.fillRect(390, 0, 300, 1920);
        g.fillStyle(0x92400e, 1);
        g.fillRect(390, 0, 8, 1920);
        g.fillRect(682, 0, 8, 1920);
        // Lane markings
        g.lineStyle(4, 0xd4a017, 0.3);
        for (let y = 0; y < 1920; y += 80) {
            g.strokeLineShape(new Phaser.Geom.Line(0, y, 389, y));
            g.strokeLineShape(new Phaser.Geom.Line(690, y, 1080, y));
        }
        g.generateTexture('pitch_bg', 1080, 1920);

        // ---- WALL BRICK ----
        g.clear();
        g.fillStyle(0xb45309, 1);
        g.fillRect(0, 0, 1080, 60);
        g.fillStyle(0x92400e, 1);
        for (let x = 0; x < 1080; x += 120) {
            g.fillRect(x, 0, 2, 60);
        }
        for (let y = 0; y < 60; y += 20) {
            g.fillRect(0, y, 1080, 2);
        }
        g.generateTexture('wall_brick', 1080, 60);

        // ---- SKILL CARD ----
        g.clear();
        g.fillStyle(0x1e293b, 0.95);
        g.fillRoundedRect(0, 0, 290, 400, 24);
        g.lineStyle(3, 0xf59e0b, 1);
        g.strokeRoundedRect(0, 0, 290, 400, 24);
        g.generateTexture('skill_card', 290, 400);

        // ---- SKILL CARD RARE ----
        g.clear();
        g.fillStyle(0x1e293b, 0.95);
        g.fillRoundedRect(0, 0, 290, 400, 24);
        g.lineStyle(3, 0x818cf8, 1);
        g.strokeRoundedRect(0, 0, 290, 400, 24);
        g.generateTexture('skill_card_rare', 290, 400);

        // ---- white pixel for particles ----
        g.clear();
        g.fillStyle(0xffffff, 1);
        g.fillRect(0, 0, 4, 4);
        g.generateTexture('particle', 4, 4);

        g.destroy();
    }

    create() {
        this.time.delayedCall(100, () => {
            this.scene.start('MainMenuScene');
        });
    }
}
