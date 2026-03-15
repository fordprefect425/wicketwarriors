import Phaser from 'phaser';

interface ResultData {
    won: boolean;
    score: number;
    over: number;
}

export class ResultScene extends Phaser.Scene {
    constructor() {
        super({ key: 'ResultScene' });
    }

    create(data: ResultData) {
        const { width, height } = this.scale;
        const won = data?.won ?? false;
        const score = data?.score ?? 0;
        const over = data?.over ?? 1;

        // Background
        const bgColor = won ? 0x14532d : 0x450a0a;
        const bg = this.add.graphics();
        bg.fillGradientStyle(0x0f172a, 0x0f172a, bgColor, bgColor, 1);
        bg.fillRect(0, 0, width, height);

        // Stars (win)
        if (won) {
            for (let i = 0; i < 100; i++) {
                const star = this.add.circle(
                    Phaser.Math.Between(0, width),
                    Phaser.Math.Between(0, height * 0.8),
                    Phaser.Math.FloatBetween(1, 3),
                    0xfef3c7,
                    Phaser.Math.FloatBetween(0.3, 1)
                );
                this.tweens.add({
                    targets: star,
                    alpha: 0,
                    duration: Phaser.Math.Between(800, 2500),
                    yoyo: true,
                    repeat: -1,
                    delay: Phaser.Math.Between(0, 2000),
                    ease: 'Sine.easeInOut'
                });
            }
        }

        // Result panel
        const panelH = 900;
        const panel = this.add.graphics();
        panel.fillStyle(0x1e293b, 0.92);
        panel.fillRoundedRect(width / 2 - 440, height / 2 - panelH / 2, 880, panelH, 32);
        panel.lineStyle(3, won ? 0xf59e0b : 0xef4444, 1);
        panel.strokeRoundedRect(width / 2 - 440, height / 2 - panelH / 2, 880, panelH, 32);

        // Title
        const titleText = won ? '🏆  MATCH WON!' : '💀  OUT!';
        const titleColor = won ? '#f59e0b' : '#ef4444';
        const title = this.add.text(width / 2, height / 2 - 360, titleText, {
            fontFamily: '"Trebuchet MS", Impact, sans-serif',
            fontSize: '110px',
            color: titleColor,
            stroke: '#000000',
            strokeThickness: 8,
        }).setOrigin(0.5);

        this.tweens.add({
            targets: title,
            scaleX: 1.08,
            scaleY: 1.08,
            duration: 600,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut'
        });

        // Score
        this.add.text(width / 2, height / 2 - 210, `${score}`, {
            fontFamily: '"Trebuchet MS", Impact, sans-serif',
            fontSize: '200px',
            color: '#ffffff',
            stroke: '#0f172a',
            strokeThickness: 10,
        }).setOrigin(0.5);

        this.add.text(width / 2, height / 2 - 60, 'RUNS', {
            fontFamily: '"Trebuchet MS", sans-serif',
            fontSize: '60px',
            color: '#94a3b8',
            fontStyle: 'bold',
        }).setOrigin(0.5);

        // Stats
        const statsY = height / 2 + 50;
        const statLabels = ['Overs Survived', 'League'];
        const statValues = [`${over} / 6`, 'Gully Cricket'];
        const statColors = ['#f1f5f9', '#f59e0b'];
        statLabels.forEach((label, i) => {
            this.add.text(width / 2 - 240, statsY + i * 80, label, {
                fontFamily: '"Trebuchet MS", sans-serif',
                fontSize: '44px',
                color: '#64748b',
            });
            this.add.text(width / 2 + 240, statsY + i * 80, statValues[i], {
                fontFamily: '"Trebuchet MS", sans-serif',
                fontSize: '44px',
                color: statColors[i],
            }).setOrigin(1, 0);
        });

        // Stars rating (1-3 based on overs)
        const starCount = won ? 3 : (over >= 4 ? 2 : (over >= 2 ? 1 : 0));
        for (let i = 0; i < 3; i++) {
            const isFilled = i < starCount;
            this.add.text(width / 2 - 100 + i * 100, height / 2 + 270, isFilled ? '⭐' : '☆', {
                fontSize: '80px',
                color: isFilled ? '#f59e0b' : '#475569',
            }).setOrigin(0.5);
        }

        // Play Again button
        const btnY = height / 2 + 400;
        const btnBg = this.add.graphics();
        btnBg.fillStyle(0xf59e0b, 1);
        btnBg.fillRoundedRect(width / 2 - 250, btnY - 55, 500, 110, 28);

        const btnText = this.add.text(width / 2, btnY, '▶  PLAY AGAIN', {
            fontFamily: '"Trebuchet MS", sans-serif',
            fontSize: '60px',
            color: '#1c1917',
            fontStyle: 'bold',
        }).setOrigin(0.5);

        const btn = this.add.zone(width / 2, btnY, 500, 110).setInteractive({ useHandCursor: true });
        btn.on('pointerover', () => this.tweens.add({ targets: [btnBg, btnText], scaleX: 1.05, scaleY: 1.05, duration: 100 }));
        btn.on('pointerout', () => this.tweens.add({ targets: [btnBg, btnText], scaleX: 1, scaleY: 1, duration: 100 }));
        btn.on('pointerdown', () => {
            this.cameras.main.flash(250, 245, 158, 11);
            this.time.delayedCall(200, () => this.scene.start('GameScene'));
        });

        // Menu button
        const menuBtnY = btnY + 140;
        const menuBtnBg = this.add.graphics();
        menuBtnBg.fillStyle(0x334155, 1);
        menuBtnBg.fillRoundedRect(width / 2 - 200, menuBtnY - 45, 400, 90, 22);

        const menuBtnText = this.add.text(width / 2, menuBtnY, '🏠  MAIN MENU', {
            fontFamily: '"Trebuchet MS", sans-serif',
            fontSize: '48px',
            color: '#94a3b8',
        }).setOrigin(0.5);

        const menuBtn = this.add.zone(width / 2, menuBtnY, 400, 90).setInteractive({ useHandCursor: true });
        menuBtn.on('pointerover', () => this.tweens.add({ targets: menuBtnText, alpha: 0.7, duration: 100 }));
        menuBtn.on('pointerout', () => this.tweens.add({ targets: menuBtnText, alpha: 1, duration: 100 }));
        menuBtn.on('pointerdown', () => this.scene.start('MainMenuScene'));

        // Entrance animation
        panel.setAlpha(0);
        [title, btnBg, btnText, menuBtnBg, menuBtnText].forEach(o => o.setAlpha(0));
        this.tweens.add({
            targets: [panel, title, btnBg, btnText, menuBtnBg, menuBtnText],
            alpha: 1,
            duration: 500,
            ease: 'Quad.easeOut'
        });
    }
}
