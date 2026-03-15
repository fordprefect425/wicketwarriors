import Phaser from 'phaser';
import { GameState, INITIAL_GAME_STATE, SKILLS, SkillDef } from './GameData';

const GAME_W = 1080;
const GAME_H = 1920;
const BATTING_ZONE_Y = 1400; // player crease Y
const ENEMY_ZONE_MAX_Y = 350;

export class GameScene extends Phaser.Scene {
    // --- Core state ---
    private gs!: GameState;
    private isSwinging = false;
    private hasRevive = false;
    private fireball = false;
    private chainDrive = false;
    private overBonusStacks = 0;
    private hitsSinceLastSixStorm = 0;
    private hasSixStorm = false;
    private tookDamageThisOver = false;
    private pendingMaidenBonus = false;

    // --- Physics Groups ---
    private player!: Phaser.Physics.Arcade.Sprite;
    private enemies!: Phaser.Physics.Arcade.Group;
    private enemyBalls!: Phaser.Physics.Arcade.Group;
    private friendlyBalls!: Phaser.Physics.Arcade.Group;

    // --- HUD ---
    private hpHearts: Phaser.GameObjects.GameObject[] = [];
    private scoreText!: Phaser.GameObjects.Text;
    private overText!: Phaser.GameObjects.Text;
    private comboText!: Phaser.GameObjects.Text;
    private hudBg!: Phaser.GameObjects.Graphics;

    // --- Timers / Tweens ---
    private spawnTimer!: Phaser.Time.TimerEvent;
    private overTimer!: Phaser.Time.TimerEvent;
    private overTimerBar!: Phaser.GameObjects.Graphics;
    private overTimerFill!: Phaser.GameObjects.Graphics;
    private overDuration = 18000; // 18 seconds per over
    private overTimeLeft = 0;

    // --- Gully biome decor ---
    private wallBricks: Phaser.GameObjects.Image[] = [];

    // --- Input ---
    private dragTarget = new Phaser.Math.Vector2();
    private isDragging = false;

    constructor() {
        super({ key: 'GameScene' });
    }

    create() {
        this.gs = { ...INITIAL_GAME_STATE };
        this.hasRevive = false;
        this.fireball = false;
        this.chainDrive = false;
        this.overBonusStacks = 0;
        this.hitsSinceLastSixStorm = 0;
        this.hasSixStorm = false;
        this.tookDamageThisOver = false;
        this.pendingMaidenBonus = false;
        this.isSwinging = false;

        this.physics.world.setBounds(0, 0, GAME_W, GAME_H);

        this.buildEnvironment();
        this.buildHUD();
        this.setupPlayer();
        this.setupGroups();
        this.setupInput();
        this.setupCollisions();
        this.startOver();
    }

    // ─── ENVIRONMENT ───────────────────────────────────────────────

    private buildEnvironment() {
        // Pitch background (full screen)
        this.add.image(GAME_W / 2, GAME_H / 2, 'pitch_bg').setDepth(-10);

        // Gully walls — left & right brick walls, very close (narrow gully)
        const leftWall = this.add.image(0, GAME_H / 2, 'wall_brick')
            .setOrigin(1, 0.5)
            .setAngle(90);
        const rightWall = this.add.image(GAME_W, GAME_H / 2, 'wall_brick')
            .setOrigin(0, 0.5)
            .setAngle(-90);
        this.wallBricks.push(leftWall, rightWall);

        // Laundry line decoration
        const laundryGraphic = this.add.graphics();
        laundryGraphic.lineStyle(4, 0x8b5cf6, 0.8);
        laundryGraphic.strokeLineShape(new Phaser.Geom.Line(0, 300, GAME_W, 260));
        // Hanging 'clothes'
        const clothColors = [0xff5555, 0x5555ff, 0xffff55, 0x55ff55, 0xff55ff];
        for (let i = 0; i < 5; i++) {
            const x = 120 + i * 180;
            const clothG = this.add.graphics();
            clothG.fillStyle(clothColors[i], 0.9);
            clothG.fillRect(x - 20, 270, 40, 60);
            clothG.lineStyle(2, 0x000000, 0.4);
            clothG.strokeRect(x - 20, 270, 40, 60);
            this.tweens.add({
                targets: clothG,
                angle: Phaser.Math.Between(-5, 5),
                duration: Phaser.Math.Between(1500, 2500),
                yoyo: true,
                repeat: -1,
                ease: 'Sine.easeInOut'
            });
        }

        // Bollywood poster
        const posterG = this.add.graphics();
        posterG.fillStyle(0xf43f5e, 0.9);
        posterG.fillRect(10, 450, 80, 110);
        posterG.fillStyle(0xfef3c7, 0.95);
        posterG.fillRect(12, 452, 76, 66);
        posterG.fillStyle(0xf43f5e, 1);
        posterG.fillRect(12, 520, 76, 38);

        // Rickshaw silhouette (very simple)
        const rickshawG = this.add.graphics();
        rickshawG.fillStyle(0xe11d48, 0.85);
        rickshawG.fillRoundedRect(GAME_W - 180, GAME_H * 0.6, 160, 80, 8);
        rickshawG.fillStyle(0x27272a, 1);
        rickshawG.fillCircle(GAME_W - 160, GAME_H * 0.6 + 80, 28);
        rickshawG.fillCircle(GAME_W - 50, GAME_H * 0.6 + 80, 28);

        // Crease line at player zone
        const crease = this.add.graphics();
        crease.lineStyle(6, 0xffffff, 0.8);
        crease.strokeRect(80, GAME_H - 460, GAME_W - 160, 4);

        // Boundary rope
        const rope = this.add.graphics();
        rope.lineStyle(6, 0xef4444, 0.85);
        rope.strokeRect(4, 4, GAME_W - 8, GAME_H - 8);
    }

    // ─── HUD ───────────────────────────────────────────────────────

    private buildHUD() {
        // Bottom HUD bar
        this.hudBg = this.add.graphics().setDepth(20);
        this.hudBg.fillStyle(0x0f172a, 0.9);
        this.hudBg.fillRoundedRect(20, GAME_H - 220, GAME_W - 40, 205, 20);
        this.hudBg.lineStyle(2, 0x334155, 1);
        this.hudBg.strokeRoundedRect(20, GAME_H - 220, GAME_W - 40, 205, 20);

        // Over timer bar
        this.overTimerBar = this.add.graphics().setDepth(21);
        this.overTimerFill = this.add.graphics().setDepth(22);

        // Score
        this.scoreText = this.add.text(70, GAME_H - 195, 'RUNS: 0', {
            fontFamily: '"Trebuchet MS", sans-serif',
            fontSize: '56px',
            color: '#f59e0b',
            fontStyle: 'bold',
        }).setDepth(23);

        // Over
        this.overText = this.add.text(GAME_W - 70, GAME_H - 195, 'OVER 1 / 6', {
            fontFamily: '"Trebuchet MS", sans-serif',
            fontSize: '50px',
            color: '#94a3b8',
        }).setOrigin(1, 0).setDepth(23);

        // HP
        this.renderHearts();

        // Combo text (shows above player)
        this.comboText = this.add.text(GAME_W / 2, 900, '', {
            fontFamily: '"Trebuchet MS", Impact, sans-serif',
            fontSize: '100px',
            color: '#fbbf24',
            stroke: '#000000',
            strokeThickness: 8,
        }).setOrigin(0.5).setDepth(30).setAlpha(0);
    }

    private renderHearts() {
        this.hpHearts.forEach(h => (h as Phaser.GameObjects.GameObject).destroy());
        this.hpHearts = [];

        for (let i = 0; i < this.gs.maxHP; i++) {
            const x = 70 + i * 60;
            const y = GAME_H - 110;
            const heart = this.add.image(x, y, 'heart').setScale(0.85).setDepth(23);
            if (i >= this.gs.playerHP) heart.setTint(0x334155);
            this.hpHearts.push(heart);
        }
    }

    private updateOverTimerBar() {
        const maxW = GAME_W - 80;
        const pct = this.overTimeLeft / this.overDuration;

        this.overTimerBar.clear();
        this.overTimerBar.fillStyle(0x1e293b, 1);
        this.overTimerBar.fillRoundedRect(40, GAME_H - 240, maxW, 18, 9);

        this.overTimerFill.clear();
        const color = pct > 0.5 ? 0x22c55e : pct > 0.25 ? 0xf59e0b : 0xef4444;
        this.overTimerFill.fillStyle(color, 1);
        this.overTimerFill.fillRoundedRect(40, GAME_H - 240, maxW * pct, 18, 9);
    }

    // ─── PLAYER ────────────────────────────────────────────────────

    private setupPlayer() {
        this.player = this.physics.add.sprite(GAME_W / 2, BATTING_ZONE_Y, 'player')
            .setDepth(10)
            .setCollideWorldBounds(true);
        (this.player.body as Phaser.Physics.Arcade.Body).setMaxVelocity(1400, 1400);
    }

    // ─── GROUPS ────────────────────────────────────────────────────

    private setupGroups() {
        this.enemies = this.physics.add.group();
        this.enemyBalls = this.physics.add.group();
        this.friendlyBalls = this.physics.add.group();
    }

    // ─── INPUT ─────────────────────────────────────────────────────

    private setupInput() {
        this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
            if (p.y > GAME_H * 0.6) {
                // Bottom half = move & swing
                this.isDragging = true;
                this.dragTarget.set(p.x, p.y - 120);
                this.swingBat();
            }
        });

        this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
            if (p.isDown && this.isDragging) {
                this.dragTarget.set(
                    Phaser.Math.Clamp(p.x, 60, GAME_W - 60),
                    Phaser.Math.Clamp(p.y - 120, 1300, 1700)
                );
            }
        });

        this.input.on('pointerup', () => { this.isDragging = false; });
    }

    // ─── PHYSICS COLLISIONS ────────────────────────────────────────

    private setupCollisions() {
        // Enemy ball hits player
        this.physics.add.overlap(
            this.player, this.enemyBalls,
            this.onPlayerHitByBall as Phaser.Types.Physics.Arcade.ArcadePhysicsCallback,
            undefined, this
        );

        // Friendly ball hits enemy
        this.physics.add.overlap(
            this.enemies, this.friendlyBalls,
            this.onFriendlyBallHitsEnemy as Phaser.Types.Physics.Arcade.ArcadePhysicsCallback,
            undefined, this
        );
    }

    // ─── OVER SYSTEM ───────────────────────────────────────────────

    private startOver() {
        this.clearBalls();
        this.clearEnemies();
        this.tookDamageThisOver = false;

        if (this.pendingMaidenBonus) {
            this.gs.damageMultiplier *= 2;
            this.pendingMaidenBonus = false;
            this.showComboText('MAIDEN OVER!\n2× DAMAGE!', '#a78bfa');
        }

        const isBossOver = this.gs.over === this.gs.maxOvers;

        // Spawn enemies for this over
        if (isBossOver) {
            this.spawnBoss();
        } else {
            const count = Math.min(1 + Math.floor(this.gs.over / 2), 3);
            for (let i = 0; i < count; i++) {
                this.time.delayedCall(i * 400, () => this.spawnEnemy());
            }
        }

        // Ball spawn rate increases with over
        const ballDelay = Math.max(600, 1800 - this.gs.over * 160);
        this.spawnTimer = this.time.addEvent({
            delay: ballDelay,
            callback: this.fireEnemyBall,
            callbackScope: this,
            loop: true
        });

        // Over countdown timer
        this.overTimeLeft = this.overDuration;
        this.overTimer = this.time.addEvent({
            delay: 100,
            callback: () => {
                this.overTimeLeft = Math.max(0, this.overTimeLeft - 100);
                this.updateOverTimerBar();
                if (this.overTimeLeft <= 0) {
                    this.endOver();
                }
            },
            loop: true
        });

        this.overText.setText(`OVER ${this.gs.over} / ${this.gs.maxOvers}`);
    }

    private endOver() {
        this.spawnTimer.remove();
        this.overTimer.remove();

        if (this.gs.over >= this.gs.maxOvers) {
            this.matchEnd(true);
            return;
        }

        // Maiden over check
        if (this.gs.activeSkills.includes('maiden_over') && !this.tookDamageThisOver) {
            this.pendingMaidenBonus = true;
        }

        // Pick a skill between overs
        this.showSkillPick(() => {
            this.gs.over++;
            if (this.gs.activeSkills.includes('over_bonus')) {
                this.overBonusStacks++;
                this.gs.damageMultiplier = 1 + this.overBonusStacks * 0.08;
            }
            this.startOver();
        });
    }

    // ─── ENEMY SPAWNING ────────────────────────────────────────────

    private spawnEnemy() {
        const x = Phaser.Math.Between(160, GAME_W - 160);
        const y = Phaser.Math.Between(180, ENEMY_ZONE_MAX_Y);
        const textureKey = this.gs.over >= 3 ? 'enemy_spinner' : 'enemy_bowler';
        const enemy = this.enemies.create(x, y, textureKey) as Phaser.Physics.Arcade.Sprite;
        enemy.setImmovable(true).setDepth(5);
        const maxHp = 3 + this.gs.over * 2;
        enemy.setData('hp', maxHp);
        enemy.setData('maxHp', maxHp);

        // HP bar above enemy
        const hpBar = this.add.graphics().setDepth(6);
        enemy.setData('hpBar', hpBar);
        this.updateEnemyHpBar(enemy);

        // Float animation
        this.tweens.add({
            targets: enemy,
            y: enemy.y + 22,
            duration: Phaser.Math.Between(900, 1400),
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut'
        });
    }

    private spawnBoss() {
        const boss = this.enemies.create(GAME_W / 2, 200, 'enemy_boss') as Phaser.Physics.Arcade.Sprite;
        boss.setImmovable(true).setDepth(5).setScale(1.3);
        const bossHp = 30 + this.gs.over * 5;
        boss.setData('hp', bossHp);
        boss.setData('maxHp', bossHp);
        boss.setData('isBoss', true);

        const hpBar = this.add.graphics().setDepth(6);
        boss.setData('hpBar', hpBar);
        this.updateEnemyHpBar(boss);

        // Boss patrol tween
        this.tweens.add({
            targets: boss,
            x: GAME_W - 200,
            duration: 2000,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut'
        });

        this.showComboText('⚡ BOSS OVER! ⚡', '#ef4444');
    }

    private updateEnemyHpBar(enemy: Phaser.Physics.Arcade.Sprite) {
        const bar = enemy.getData('hpBar') as Phaser.GameObjects.Graphics;
        if (!bar || !bar.active) return;
        const hp = enemy.getData('hp') as number;
        const maxHp = enemy.getData('maxHp') as number;
        const pct = hp / maxHp;
        const w = 90;
        bar.clear();
        bar.fillStyle(0x1e293b, 0.9);
        bar.fillRoundedRect(enemy.x - w / 2, enemy.y - 80, w, 14, 7);
        bar.fillStyle(pct > 0.5 ? 0x22c55e : pct > 0.25 ? 0xf59e0b : 0xef4444, 1);
        bar.fillRoundedRect(enemy.x - w / 2, enemy.y - 80, w * pct, 14, 7);
    }

    // ─── BALL FIRING ───────────────────────────────────────────────

    private fireEnemyBall() {
        if (this.enemies.getLength() === 0) return;

        const enemy = Phaser.Utils.Array.GetRandom(
            this.enemies.getChildren()
        ) as Phaser.Physics.Arcade.Sprite;

        // Multi-baller: boss fires 3 balls
        const count = (enemy.getData('isBoss') && this.gs.over === this.gs.maxOvers) ? 3 : 1;
        for (let i = 0; i < count; i++) {
            this.time.delayedCall(i * 200, () => {
                if (!enemy.active) return;
                const spread = count > 1 ? Phaser.Math.Between(-80, 80) : 0;
                const ball = this.enemyBalls.create(
                    enemy.x + spread, enemy.y + 70, 'ball_enemy'
                ) as Phaser.Physics.Arcade.Sprite;
                ball.setCircle(18).setDepth(8);
                ball.setBounce(0.85, 0.85);
                ball.setCollideWorldBounds(true);

                const angle = Phaser.Math.Angle.Between(
                    ball.x, ball.y,
                    this.player.x + Phaser.Math.Between(-50, 50),
                    this.player.y
                );
                const speed = 750 + this.gs.over * 80;
                this.physics.velocityFromRotation(angle, speed, ball.body!.velocity);

                // Visual spin
                this.tweens.add({ targets: ball, angle: 360, duration: 400, repeat: -1 });

                // Kill ball if it goes too far down
                this.time.delayedCall(5000, () => { if (ball.active) ball.destroy(); });
            });
        }
    }

    // ─── SWINGING ──────────────────────────────────────────────────

    private swingBat() {
        if (this.isSwinging) return;
        this.isSwinging = true;

        const hitW = 200 * this.gs.hitAreaMultiplier;
        const hitH = 60;
        const swingY = this.player.y - 80;

        // Visual bat swing arc
        const batGfx = this.add.graphics().setDepth(15);
        batGfx.fillStyle(0xf59e0b, 0.85);
        batGfx.fillRoundedRect(this.player.x - hitW / 2, swingY - hitH / 2, hitW, hitH, 12);

        this.tweens.add({
            targets: batGfx,
            angle: 160,
            scaleX: 0.3,
            scaleY: 0.3,
            alpha: 0,
            duration: 250,
            onComplete: () => batGfx.destroy()
        });

        // Check all enemy balls in range
        let hitAny = false;
        this.enemyBalls.getChildren().forEach((c) => {
            const ball = c as Phaser.Physics.Arcade.Sprite;
            if (!ball.active) return;
            const dist = Phaser.Math.Distance.Between(ball.x, ball.y, this.player.x, swingY);
            if (dist < (hitW / 2 + 30)) {
                this.deflectBall(ball);
                hitAny = true;
            }
        });

        if (!hitAny) {
            // Miss feedback — dim flash
            this.cameras.main.flash(80, 100, 100, 100, true);
        }

        this.time.delayedCall(220, () => { this.isSwinging = false; });
    }

    private deflectBall(ball: Phaser.Physics.Arcade.Sprite) {
        this.cameras.main.shake(90, 0.006);

        // Remove from enemy group, put in friendly
        this.enemyBalls.remove(ball, false, false);
        ball.setTexture('ball_friendly');

        // Aim roughly back up with spread
        const angle = Phaser.Math.DegToRad(Phaser.Math.Between(-100, -80));
        const speed = (1800 + this.gs.over * 120) * this.gs.damageMultiplier;
        this.physics.velocityFromRotation(angle, speed, ball.body!.velocity);
        ball.setBounce(0.85, 0.85);
        ball.setCollideWorldBounds(true);

        this.friendlyBalls.add(ball);
        this.gs.hitCount++;
        this.hitsSinceLastSixStorm++;

        // Six Storm check
        if (this.hasSixStorm && this.hitsSinceLastSixStorm >= 10) {
            this.hitsSinceLastSixStorm = 0;
            this.triggerSixStorm();
        }

        // Double Shot
        if (this.gs.activeSkills.includes('double_shot')) {
            this.time.delayedCall(80, () => {
                const b2 = this.friendlyBalls.create(
                    this.player.x, this.player.y - 80, 'ball_friendly'
                ) as Phaser.Physics.Arcade.Sprite;
                b2.setCircle(18).setDepth(8).setBounce(0.85, 0.85).setCollideWorldBounds(true);
                const a2 = Phaser.Math.DegToRad(Phaser.Math.Between(-105, -75));
                this.physics.velocityFromRotation(a2, speed * 0.85, b2.body!.velocity);
                this.time.delayedCall(5000, () => { if (b2.active) b2.destroy(); });
            });
        }

        // Commentary pop
        const pops = ['SIX!', 'FOUR!', 'SMASH!', 'WHAT A SHOT!', 'GO! GO!'];
        if (this.gs.hitCount % 5 === 0) {
            this.showComboText(Phaser.Utils.Array.GetRandom(pops), '#f59e0b');
        }

        this.time.delayedCall(4500, () => { if (ball.active) ball.destroy(); });
    }

    // ─── SIX STORM ─────────────────────────────────────────────────

    private triggerSixStorm() {
        this.showComboText('💫 SIX STORM!', '#a855f7');
        for (let i = 0; i < 6; i++) {
            this.time.delayedCall(i * 120, () => {
                const b = this.friendlyBalls.create(
                    Phaser.Math.Between(100, GAME_W - 100),
                    600,
                    'ball_friendly'
                ) as Phaser.Physics.Arcade.Sprite;
                b.setCircle(18).setDepth(8).setBounce(0.5, 0.5).setCollideWorldBounds(true);
                const angle = Phaser.Math.DegToRad(Phaser.Math.Between(-135, -45));
                this.physics.velocityFromRotation(angle, 2200, b.body!.velocity);
                this.time.delayedCall(3000, () => { if (b.active) b.destroy(); });
            });
        }
    }

    // ─── COLLISION CALLBACKS ───────────────────────────────────────

    private onPlayerHitByBall(
        _player: Phaser.GameObjects.GameObject,
        ballObj: Phaser.GameObjects.GameObject
    ) {
        const ball = ballObj as Phaser.Physics.Arcade.Sprite;
        ball.destroy();

        // Duckworth-Lewis
        if (this.gs.activeSkills.includes('duckworth_lewis') && this.gs.playerHP <= Math.ceil(this.gs.maxHP * 0.2)) {
            // Slow time briefly
            this.physics.world.timeScale = 0.25;
            this.gs.damageMultiplier *= 2;
            this.time.delayedCall(5000, () => {
                this.physics.world.timeScale = 1;
                this.gs.damageMultiplier /= 2;
            });
            return; // No damage this hit
        }

        this.gs.playerHP--;
        this.tookDamageThisOver = true;
        this.renderHearts();

        this.cameras.main.shake(250, 0.02);
        this.cameras.main.flash(220, 220, 30, 30, true);

        if (this.gs.playerHP <= 0) {
            if (this.hasRevive) {
                this.hasRevive = false;
                this.gs.playerHP = Math.ceil(this.gs.maxHP * 0.5);
                this.renderHearts();
                this.showComboText('REVIVED!', '#a855f7');
                this.cameras.main.flash(400, 168, 85, 247, true);
            } else {
                this.matchEnd(false);
            }
        }
    }

    private onFriendlyBallHitsEnemy(
        enemyObj: Phaser.GameObjects.GameObject,
        ballObj: Phaser.GameObjects.GameObject
    ) {
        const ball = ballObj as Phaser.Physics.Arcade.Sprite;
        const enemy = enemyObj as Phaser.Physics.Arcade.Sprite;
        if (!ball.active || !enemy.active) return;

        const damage = Math.round(1 * this.gs.damageMultiplier);

        // Chain Drive
        if (this.chainDrive) {
            // Bounce to nearest 2 other enemies
            const others = (this.enemies.getChildren() as Phaser.Physics.Arcade.Sprite[])
                .filter(e => e.active && e !== enemy)
                .slice(0, 2);
            others.forEach((other, idx) => {
                this.time.delayedCall(idx * 100, () => {
                    this.damageEnemy(other, damage);
                    this.spawnDamageText(other.x, other.y - 80, `${damage}`);
                });
            });
        }

        // Fireball DOT
        if (this.fireball && !enemy.getData('onFire')) {
            enemy.setData('onFire', true);
            enemy.setTint(0xff6622);
            let dotTicks = 6;
            const dotTimer = this.time.addEvent({
                delay: 500,
                repeat: dotTicks - 1,
                callback: () => {
                    if (!enemy.active) { dotTimer.remove(); return; }
                    this.damageEnemy(enemy, 1);
                    dotTicks--;
                    if (dotTicks <= 0) {
                        enemy.clearTint();
                        enemy.setData('onFire', false);
                    }
                }
            });
        }

        ball.destroy();
        this.damageEnemy(enemy, damage);
        this.spawnDamageText(enemy.x, enemy.y - 80, `${damage}`);
        this.cameras.main.shake(100, 0.008);

        const runs = Phaser.Math.Between(4, 6);
        this.gs.score += runs;
        this.scoreText.setText(`RUNS: ${this.gs.score}`);
    }

    private damageEnemy(enemy: Phaser.Physics.Arcade.Sprite, damage: number) {
        if (!enemy.active) return;
        const hp = (enemy.getData('hp') as number) - damage;
        enemy.setData('hp', hp);
        this.updateEnemyHpBar(enemy);

        if (hp <= 0) {
            // Death burst
            this.spawnBurstParticles(enemy.x, enemy.y, 0x7c3aed, 20);
            const hpBar = enemy.getData('hpBar') as Phaser.GameObjects.Graphics;
            if (hpBar) hpBar.destroy();

            if (enemy.getData('isBoss')) {
                // Boss killed = match won
                enemy.destroy();
                this.matchEnd(true);
            } else {
                enemy.destroy();
                this.time.delayedCall(1500, () => {
                    if (this.enemies.getLength() === 0) {
                        this.spawnEnemy();
                        if (this.gs.over >= 3) this.spawnEnemy();
                    }
                });
            }
        }
    }

    // ─── FEEDBACK ──────────────────────────────────────────────────

    private spawnDamageText(x: number, y: number, msg: string) {
        const t = this.add.text(x, y, msg, {
            fontFamily: '"Trebuchet MS", Impact, sans-serif',
            fontSize: '64px',
            color: '#fbbf24',
            stroke: '#000000',
            strokeThickness: 6,
        }).setOrigin(0.5).setDepth(25);
        this.tweens.add({
            targets: t,
            y: y - 150,
            alpha: 0,
            duration: 900,
            ease: 'Quad.easeOut',
            onComplete: () => t.destroy()
        });
    }

    private showComboText(msg: string, color = '#fbbf24') {
        this.comboText.setText(msg).setColor(color).setAlpha(1).setScale(0.5);
        this.tweens.add({
            targets: this.comboText,
            scaleX: 1,
            scaleY: 1,
            duration: 250,
            ease: 'Back.easeOut',
        });
        this.time.delayedCall(1400, () => {
            this.tweens.add({
                targets: this.comboText,
                alpha: 0,
                duration: 400,
                ease: 'Quad.easeIn'
            });
        });
    }

    private spawnBurstParticles(x: number, y: number, color: number, count: number) {
        for (let i = 0; i < count; i++) {
            const p = this.add.rectangle(x, y, 8, 8, color).setDepth(20);
            const angle = Phaser.Math.DegToRad(Phaser.Math.Between(0, 360));
            const dist = Phaser.Math.Between(60, 200);
            this.tweens.add({
                targets: p,
                x: x + Math.cos(angle) * dist,
                y: y + Math.sin(angle) * dist,
                alpha: 0,
                scaleX: 0.1,
                scaleY: 0.1,
                duration: Phaser.Math.Between(400, 800),
                ease: 'Quad.easeOut',
                onComplete: () => p.destroy()
            });
        }
    }

    // ─── SKILL PICK ────────────────────────────────────────────────

    private showSkillPick(onDone: () => void) {
        // Pause physics
        this.physics.pause();
        this.spawnTimer.paused = true;

        const overlay = this.add.graphics().setDepth(50);
        overlay.fillStyle(0x000000, 0.7);
        overlay.fillRect(0, 0, GAME_W, GAME_H);

        const title = this.add.text(GAME_W / 2, 280, '⚡  CHOOSE A SKILL', {
            fontFamily: '"Trebuchet MS", Impact, sans-serif',
            fontSize: '80px',
            color: '#f59e0b',
            stroke: '#000000',
            strokeThickness: 8,
        }).setOrigin(0.5).setDepth(51);

        const subtitle = this.add.text(GAME_W / 2, 390, `Between Overs ${this.gs.over} & ${this.gs.over + 1}`, {
            fontFamily: '"Trebuchet MS", sans-serif',
            fontSize: '48px',
            color: '#94a3b8',
        }).setOrigin(0.5).setDepth(51);

        // Pick 3 random skills not already active
        const pool = SKILLS.filter(s => !this.gs.activeSkills.includes(s.key));
        const picks: SkillDef[] = [];
        const poolCopy = [...pool];
        for (let i = 0; i < 3 && poolCopy.length > 0; i++) {
            const idx = Phaser.Math.Between(0, poolCopy.length - 1);
            picks.push(poolCopy.splice(idx, 1)[0]);
        }

        const cardW = 290;
        const cardY = GAME_H / 2 - 100;
        const startX = GAME_W / 2 - (picks.length - 1) * (cardW + 30) / 2;

        const uiObjects: Phaser.GameObjects.GameObject[] = [overlay, title, subtitle];

        picks.forEach((skill, i) => {
            const cx = startX + i * (cardW + 30);
            const isRare = skill.tier === 'Rare' || skill.tier === 'Epic' || skill.tier === 'Legendary';
            const cardKey = isRare ? 'skill_card_rare' : 'skill_card';
            const card = this.add.image(cx, cardY, cardKey).setDepth(52).setOrigin(0.5, 0.5);

            const tierColors: Record<string, string> = {
                Common: '#94a3b8',
                Uncommon: '#22c55e',
                Rare: '#818cf8',
                Epic: '#f59e0b',
                Legendary: '#a855f7',
            };

            const icon = this.add.text(cx, cardY - 130, skill.icon, { fontSize: '90px' }).setOrigin(0.5).setDepth(53);
            const name = this.add.text(cx, cardY - 20, skill.name, {
                fontFamily: '"Trebuchet MS", sans-serif',
                fontSize: '46px',
                color: '#f1f5f9',
                fontStyle: 'bold',
                align: 'center',
                wordWrap: { width: cardW - 30 },
            }).setOrigin(0.5).setDepth(53);
            const tier = this.add.text(cx, cardY + 90, skill.tier.toUpperCase(), {
                fontFamily: '"Trebuchet MS", sans-serif',
                fontSize: '36px',
                color: tierColors[skill.tier] || '#94a3b8',
                fontStyle: 'bold',
            }).setOrigin(0.5).setDepth(53);
            const desc = this.add.text(cx, cardY + 150, skill.description, {
                fontFamily: '"Trebuchet MS", sans-serif',
                fontSize: '40px',
                color: '#cbd5e1',
                align: 'center',
                wordWrap: { width: cardW - 30 },
            }).setOrigin(0.5).setDepth(53);

            uiObjects.push(card, icon, name, tier, desc);

            // Slide in
            card.setAlpha(0);
            this.tweens.add({ targets: [card, icon, name, tier, desc], alpha: 1, y: `+=${20}`, duration: 300, delay: i * 120, ease: 'Quad.easeOut' });

            // Make card interactive
            card.setInteractive({ useHandCursor: true });
            card.on('pointerover', () => this.tweens.add({ targets: card, scaleX: 1.06, scaleY: 1.06, duration: 120 }));
            card.on('pointerout', () => this.tweens.add({ targets: card, scaleX: 1, scaleY: 1, duration: 120 }));
            card.on('pointerdown', () => {
                this.applySkill(skill);
                uiObjects.forEach(o => (o as Phaser.GameObjects.GameObject).destroy());
                this.physics.resume();
                this.spawnTimer.paused = false;
                onDone();
            });
        });
    }

    private applySkill(skill: SkillDef) {
        this.gs.activeSkills.push(skill.key);
        switch (skill.key) {
            case 'extra_stump':
                this.gs.maxHP++;
                this.gs.playerHP++;
                this.renderHearts();
                break;
            case 'wide_bat':
                this.gs.hitAreaMultiplier += 0.25;
                break;
            case 'quick_singles':
                this.gs.speedMultiplier += 0.2;
                break;
            case 'power_surge':
                this.gs.damageMultiplier += 0.15;
                break;
            case 'double_shot':
                break; // checked inline
            case 'hot_hands':
                this.gs.damageMultiplier += 0.5;
                break;
            case 'fireball_edge':
                this.fireball = true;
                break;
            case 'chain_drive':
                this.chainDrive = true;
                break;
            case 'maiden_over':
                // effect is checked in endOver via activeSkills
                break;
            case 'six_storm':
                this.hasSixStorm = true;
                break;
            case 'duckworth_lewis':
                break; // handled in hit callback
            case 'spirit_of_cricket':
                this.hasRevive = true;
                break;
            case 'over_bonus':
                this.overBonusStacks++;
                this.gs.damageMultiplier += 0.08;
                break;
        }
        this.showComboText(`${skill.name}!`, '#22c55e');
    }

    // ─── HELPERS ───────────────────────────────────────────────────

    private clearBalls() {
        this.enemyBalls.clear(true, true);
        this.friendlyBalls.clear(true, true);
    }

    private clearEnemies() {
        this.enemies.getChildren().forEach(e => {
            const enemy = e as Phaser.Physics.Arcade.Sprite;
            const hpBar = enemy.getData('hpBar') as Phaser.GameObjects.Graphics;
            if (hpBar) hpBar.destroy();
        });
        this.enemies.clear(true, true);
    }

    // ─── MATCH END ─────────────────────────────────────────────────

    private matchEnd(won: boolean) {
        this.spawnTimer?.remove();
        this.overTimer?.remove();
        this.clearBalls();
        this.physics.pause();

        this.time.delayedCall(300, () => {
            this.scene.start('ResultScene', { won, score: this.gs.score, over: this.gs.over });
        });
    }

    // ─── UPDATE LOOP ───────────────────────────────────────────────

    update() {
        // Smooth player movement toward drag target
        if (this.isDragging) {
            const speed = 12 * this.gs.speedMultiplier;
            this.player.x = Phaser.Math.Linear(this.player.x, this.dragTarget.x, speed / 100);
            this.player.y = Phaser.Math.Linear(this.player.y, this.dragTarget.y, speed / 100);
        } else {
            this.player.setVelocity(0, 0);
        }

        // Update enemy hp bars to follow enemies
        this.enemies.getChildren().forEach(e => {
            const enemy = e as Phaser.Physics.Arcade.Sprite;
            this.updateEnemyHpBar(enemy);
        });
    }
}
