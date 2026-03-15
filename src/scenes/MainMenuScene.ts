import Phaser from 'phaser';

export class MainMenuScene extends Phaser.Scene {
    constructor() {
        super({ key: 'MainMenuScene' });
    }

    create() {
        const { width, height } = this.scale;

        // Background - animated gradient sky
        const bg = this.add.graphics();
        bg.fillGradientStyle(0x0f172a, 0x0f172a, 0x1e3a5f, 0x1e3a5f, 1);
        bg.fillRect(0, 0, width, height);

        // Stars
        for (let i = 0; i < 80; i++) {
            const star = this.add.circle(
                Phaser.Math.Between(0, width),
                Phaser.Math.Between(0, height * 0.6),
                Phaser.Math.FloatBetween(1, 3),
                0xf1f5f9,
                Phaser.Math.FloatBetween(0.3, 0.9)
            );
            this.tweens.add({
                targets: star,
                alpha: 0.1,
                duration: Phaser.Math.Between(1000, 3000),
                yoyo: true,
                repeat: -1,
                ease: 'Sine.easeInOut',
                delay: Phaser.Math.Between(0, 2000)
            });
        }

        // Ground strip
        const ground = this.add.graphics();
        ground.fillGradientStyle(0x14532d, 0x14532d, 0x166534, 0x166534, 1);
        ground.fillRect(0, height * 0.65, width, height * 0.35);

        // Pitch strip
        const pitch = this.add.graphics();
        pitch.fillStyle(0xca8a04, 0.8);
        pitch.fillRect(width * 0.35, height * 0.65, width * 0.3, height * 0.35);

        // Crease lines
        const lines = this.add.graphics();
        lines.lineStyle(4, 0xffffff, 0.8);
        lines.strokeRect(width * 0.37, height * 0.68, width * 0.26, 40);

        // --- Title ---
        const titleShadow = this.add.text(width / 2 + 4, height * 0.12 + 4, 'WICKET', {
            fontFamily: '"Trebuchet MS", Impact, sans-serif',
            fontSize: '160px',
            color: '#000000',
        }).setOrigin(0.5).setAlpha(0.5);

        const titleTop = this.add.text(width / 2, height * 0.12, 'WICKET', {
            fontFamily: '"Trebuchet MS", Impact, sans-serif',
            fontSize: '160px',
            color: '#f59e0b',
            stroke: '#78350f',
            strokeThickness: 8,
        }).setOrigin(0.5);

        const titleBot = this.add.text(width / 2, height * 0.12 + 165, 'WARRIORS', {
            fontFamily: '"Trebuchet MS", Impact, sans-serif',
            fontSize: '140px',
            color: '#ffffff',
            stroke: '#0f172a',
            strokeThickness: 8,
        }).setOrigin(0.5);

        // Subtle float animation on title
        this.tweens.add({
            targets: [titleShadow, titleTop, titleBot],
            y: '-=18',
            duration: 2000,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut'
        });

        // Tagline
        this.add.text(width / 2, height * 0.35, 'Smash. Survive. Dominate.', {
            fontFamily: '"Trebuchet MS", sans-serif',
            fontSize: '52px',
            color: '#94a3b8',
            fontStyle: 'italic',
        }).setOrigin(0.5);

        // --- Play Button ---
        const playBtnContainer = this.add.container(width / 2, height * 0.55);

        const btnBg = this.add.graphics();
        btnBg.fillStyle(0xf59e0b, 1);
        btnBg.fillRoundedRect(-180, -60, 360, 120, 30);
        btnBg.fillStyle(0xfbbf24, 1);
        btnBg.fillRoundedRect(-180, -60, 360, 54, 30);

        const btnText = this.add.text(0, 0, '▶  PLAY', {
            fontFamily: '"Trebuchet MS", sans-serif',
            fontSize: '68px',
            color: '#1c1917',
            fontStyle: 'bold',
        }).setOrigin(0.5);

        playBtnContainer.add([btnBg, btnText]);
        playBtnContainer.setSize(360, 120);
        playBtnContainer.setInteractive({ useHandCursor: true });

        playBtnContainer.on('pointerover', () => {
            this.tweens.add({ targets: playBtnContainer, scaleX: 1.06, scaleY: 1.06, duration: 120, ease: 'Back.easeOut' });
        });
        playBtnContainer.on('pointerout', () => {
            this.tweens.add({ targets: playBtnContainer, scaleX: 1, scaleY: 1, duration: 120, ease: 'Back.easeOut' });
        });
        playBtnContainer.on('pointerdown', () => {
            this.cameras.main.flash(300, 245, 158, 11);
            this.time.delayedCall(200, () => {
                this.scene.start('GameScene');
            });
        });

        // Pulse animation on button
        this.tweens.add({
            targets: playBtnContainer,
            scaleX: 1.03,
            scaleY: 1.03,
            duration: 800,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut'
        });

        // --- Hero info panel ---
        const panel = this.add.graphics();
        panel.fillStyle(0x1e293b, 0.7);
        panel.fillRoundedRect(width / 2 - 380, height * 0.65, 760, 210, 20);
        panel.lineStyle(2, 0x475569, 1);
        panel.strokeRoundedRect(width / 2 - 380, height * 0.65, 760, 210, 20);

        this.add.text(width / 2, height * 0.65 + 40, '🏏  League 1: Gully Cricket', {
            fontFamily: '"Trebuchet MS", sans-serif',
            fontSize: '48px',
            color: '#f59e0b',
            fontStyle: 'bold',
        }).setOrigin(0.5);

        this.add.text(width / 2, height * 0.65 + 110, 'Drag to move  •  Tap to swing  •  Survive 6 overs!', {
            fontFamily: '"Trebuchet MS", sans-serif',
            fontSize: '38px',
            color: '#94a3b8',
        }).setOrigin(0.5);

        this.add.text(width / 2, height * 0.65 + 170, '⚡  WALL BOUNCE BOUNDARY  ⚡', {
            fontFamily: '"Trebuchet MS", sans-serif',
            fontSize: '38px',
            color: '#f97316',
        }).setOrigin(0.5);

        // Version
        this.add.text(width - 20, height - 20, 'v0.1', {
            fontFamily: 'monospace',
            fontSize: '32px',
            color: '#475569',
        }).setOrigin(1, 1);
    }
}
