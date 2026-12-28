import { getLevelConfig, getSkyThemeForStage } from './levels';
import { soundEngine } from './sound';
import {
  BALLOON_COLOR_LIST,
  BALLOON_THEMES,
  BalloonColor,
  BalloonKind,
  BalloonSize,
  DIFFICULTY_PRESETS,
  GameSettings,
  HudSnapshot,
  LevelConfig,
  RoundSummary,
  SkyTheme,
  getActiveBalloonPalette,
} from './types';

interface BalloonEntity {
  id: number;
  kind: BalloonKind;
  color: BalloonColor;
  size: BalloonSize;
  x: number;
  baseX: number;
  y: number;
  radiusX: number;
  radiusY: number;
  speedY: number;
  swayAmp: number;
  swayFreq: number;
  swayPhase: number;
  wobblePhase: number;
  rot: number;
  points: number;
  spawnAge: number;
  popping: boolean;
  fuseSparkTimer: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  gravity: number;
  rot: number;
  vRot: number;
  shape: 'shard' | 'circle' | 'star' | 'smoke' | 'spark' | 'confetti';
}

interface ShockRing {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  alpha: number;
  lineWidth: number;
}

interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  subText?: string;
  color: string;
  stroke: string;
  scale: number;
  life: number;
  maxLife: number;
}

interface Cloud {
  x: number;
  y: number;
  scale: number;
  speed: number;
  layer: 0 | 1 | 2;
  puffs: Array<{ dx: number; dy: number; r: number }>;
}

interface Bird {
  x: number;
  y: number;
  speed: number;
  flapPhase: number;
  size: number;
}

interface EngineCallbacks {
  onHudUpdate: (hud: HudSnapshot) => void;
  onRoundEnd: (summary: RoundSummary) => void;
  onMenuBalloonPop?: () => void;
}

const SIZE_SPECS: Record<BalloonSize, { rx: number; ry: number; points: number; speedMult: number; scale: number }> = {
  small: { rx: 24, ry: 30, points: 25, speedMult: 1.24, scale: 0.78 },
  medium: { rx: 33, ry: 41, points: 15, speedMult: 1.0, scale: 1.0 },
  large: { rx: 43, ry: 53, points: 10, speedMult: 0.82, scale: 1.28 },
};

const ESCAPE_LIMIT = 5;

export class BalloonGameEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private callbacks: EngineCallbacks;

  private width = 1280;
  private height = 720;
  private dpr = 1;
  private rafId: number | null = null;
  private lastTime = 0;
  private elapsed = 0;

  private mode: 'AMBIENT' | 'PLAYING' | 'PAUSED' | 'FROZEN' = 'AMBIENT';
  private levelConfig: LevelConfig = getLevelConfig(1);
  private settings: GameSettings;

  // Game state
  private score = 0;
  private timeLeft = 60;
  private lives = 3;
  private maxLives = 3;
  private combo = 0;
  private maxCombo = 0;
  private comboTimer = 0;
  private escaped = 0;
  private popped = 0;
  private goldenPopped = 0;
  private bombsHit = 0;
  private shotsFired = 0;
  private shotsHit = 0;
  private highScore = 0;
  private dailyHighScore = 0;
  private roundStartHighScore = 0;
  private roundStartDailyHigh = 0;

  private nextId = 1;
  private spawnTimer = 0.25;
  private hudEmitTimer = 0;

  private balloons: BalloonEntity[] = [];
  private particles: Particle[] = [];
  private rings: ShockRing[] = [];
  private texts: FloatingText[] = [];
  private clouds: Cloud[] = [];
  private birds: Bird[] = [];

  // Visual juice
  private shakeTime = 0;
  private shakeMag = 0;
  private flashColor: string | null = null;
  private flashAlpha = 0;

  // Controls / Crosshair
  private pointerX = 640;
  private pointerY = 360;
  private crosshairActive = false;
  private crosshairRecoil = 0;
  private lastInputWasTouch = false;
  private keys = new Set<string>();
  private keyShootCooldown = 0;

  constructor(
    canvas: HTMLCanvasElement,
    settings: GameSettings,
    callbacks: EngineCallbacks,
    initialHighScore = 0,
    initialDailyHigh = 0
  ) {
    this.canvas = canvas;
    const context = canvas.getContext('2d', { alpha: false });
    if (!context) {
      throw new Error('Could not initialize 2D canvas context.');
    }
    this.ctx = context;
    this.settings = { ...settings };
    this.callbacks = callbacks;
    this.highScore = initialHighScore;
    this.dailyHighScore = initialDailyHigh;

    this.resize();
    this.initScenery();
    this.seedAmbientBalloons();
    this.bindEvents();
    this.startLoop();
  }

  private getActiveColorPool(): BalloonColor[] {
    if (this.settings.balloonTheme === 'custom') {
      return this.settings.customBalloonColors.length > 0
        ? this.settings.customBalloonColors
        : BALLOON_COLOR_LIST;
    }
    return BALLOON_THEMES[this.settings.balloonTheme].colors;
  }

  public updateSettings(next: GameSettings): void {
    const prevPoolKey = `${this.settings.balloonTheme}:${this.settings.customBalloonColors.join(',')}`;
    const nextPoolKey = `${next.balloonTheme}:${next.customBalloonColors.join(',')}`;
    this.settings = { ...next };

    // Immediately recolor floating normal balloons when user switches balloon color theme or custom mix
    if (prevPoolKey !== nextPoolKey) {
      const pool = this.getActiveColorPool();
      for (let i = 0; i < this.balloons.length; i++) {
        const b = this.balloons[i];
        if (b.kind === 'normal' && !pool.includes(b.color)) {
          b.color = pool[i % pool.length];
        }
      }
      // If theme changed and all current balloons still exist in pool, keep them — palette lookup updates instantly on next render frame
    }
  }

  public updateHighScores(highScore: number, dailyHighScore: number): void {
    this.highScore = highScore;
    this.dailyHighScore = dailyHighScore;
    this.emitHud();
  }

  public setAmbientMode(levelNumber = 1): void {
    this.mode = 'AMBIENT';
    this.levelConfig = getLevelConfig(levelNumber);
    this.particles = [];
    this.rings = [];
    this.texts = [];
    this.flashAlpha = 0;
    this.shakeTime = 0;
    if (this.balloons.length < 7) {
      this.seedAmbientBalloons();
    }
  }

  public startLevel(levelNumber: number): void {
    this.levelConfig = getLevelConfig(levelNumber);
    const diff = DIFFICULTY_PRESETS[this.settings.difficulty] ?? DIFFICULTY_PRESETS.normal;
    this.mode = 'PLAYING';
    this.score = 0;
    this.timeLeft = this.levelConfig.duration;
    this.lives = this.levelConfig.lives + diff.livesBonus;
    this.maxLives = this.levelConfig.lives + diff.livesBonus;
    this.combo = 0;
    this.maxCombo = 0;
    this.comboTimer = 0;
    this.escaped = 0;
    this.popped = 0;
    this.goldenPopped = 0;
    this.bombsHit = 0;
    this.shotsFired = 0;
    this.shotsHit = 0;
    this.roundStartHighScore = this.highScore;
    this.roundStartDailyHigh = this.dailyHighScore;
    this.spawnTimer = 0.2;
    this.shakeTime = 0;
    this.flashAlpha = 0;
    this.balloons = [];
    this.particles = [];
    this.rings = [];
    this.texts = [];

    // Seed 3 welcoming starting balloons so gameplay starts lively immediately
    for (let i = 0; i < 3; i++) {
      this.spawnBalloon(true, this.height * (0.62 + i * 0.14));
    }

    soundEngine.unlock();
    soundEngine.setMusicActive(true);
    this.emitHud();
  }

  public pause(): void {
    if (this.mode === 'PLAYING') {
      this.mode = 'PAUSED';
      soundEngine.setMusicActive(false);
    }
  }

  public resume(): void {
    if (this.mode === 'PAUSED') {
      this.mode = 'PLAYING';
      this.lastTime = performance.now();
      soundEngine.unlock();
      soundEngine.setMusicActive(true);
    }
  }

  public freeze(): void {
    this.mode = 'FROZEN';
    soundEngine.setMusicActive(false);
  }

  public destroy(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.unbindEvents();
  }

  public resize = (): void => {
    const rect = this.canvas.getBoundingClientRect();
    const w = Math.max(320, Math.round(rect.width || window.innerWidth));
    const h = Math.max(320, Math.round(rect.height || window.innerHeight));
    // Cap DPR at 2 for crisp visuals and smooth performance on low-end mobile
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.width = w;
    this.height = h;
    this.canvas.width = Math.round(w * this.dpr);
    this.canvas.height = Math.round(h * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    // Keep pointer inside viewport on resize
    this.pointerX = Math.min(w, Math.max(0, this.pointerX || w * 0.5));
    this.pointerY = Math.min(h, Math.max(0, this.pointerY || h * 0.5));
  };

  private initScenery(): void {
    this.clouds = [];
    const totalClouds = 10;
    for (let i = 0; i < totalClouds; i++) {
      const layer = (i % 3) as 0 | 1 | 2;
      const scale = layer === 0 ? 0.55 + Math.random() * 0.35 : layer === 1 ? 0.8 + Math.random() * 0.45 : 1.05 + Math.random() * 0.5;
      const yMin = layer === 0 ? 0.08 : layer === 1 ? 0.14 : 0.68;
      const yMax = layer === 0 ? 0.36 : layer === 1 ? 0.52 : 0.86;
      const puffCount = 3 + Math.floor(Math.random() * 3);
      const puffs: Array<{ dx: number; dy: number; r: number }> = [];
      for (let p = 0; p < puffCount; p++) {
        const t = puffCount === 1 ? 0 : p / (puffCount - 1) - 0.5;
        puffs.push({
          dx: t * 86,
          dy: -Math.abs(t) * 12 + (p % 2 === 0 ? -8 : 2),
          r: 26 + (1 - Math.abs(t) * 1.4) * 18 + Math.random() * 6,
        });
      }
      this.clouds.push({
        x: Math.random() * (this.width + 320) - 160,
        y: this.height * (yMin + Math.random() * (yMax - yMin)),
        scale,
        speed: (layer === 0 ? 8 : layer === 1 ? 14 : 20) + Math.random() * 6,
        layer,
        puffs,
      });
    }

    this.birds = [];
    for (let i = 0; i < 4; i++) {
      this.birds.push({
        x: Math.random() * this.width,
        y: this.height * (0.1 + Math.random() * 0.3),
        speed: 22 + Math.random() * 16,
        flapPhase: Math.random() * Math.PI * 2,
        size: 7 + Math.random() * 5,
      });
    }
  }

  private seedAmbientBalloons(): void {
    this.balloons = [];
    for (let i = 0; i < 10; i++) {
      this.spawnBalloon(true, Math.random() * this.height * 0.9 + this.height * 0.08, true);
    }
  }

  private bindEvents(): void {
    window.addEventListener('resize', this.resize);
    this.canvas.addEventListener('pointerdown', this.handlePointerDown);
    this.canvas.addEventListener('pointermove', this.handlePointerMove);
    this.canvas.addEventListener('pointerleave', this.handlePointerLeave);
    window.addEventListener('keydown', this.handleKeyDown, { passive: false });
    window.addEventListener('keyup', this.handleKeyUp);
  }

  private unbindEvents(): void {
    window.removeEventListener('resize', this.resize);
    this.canvas.removeEventListener('pointerdown', this.handlePointerDown);
    this.canvas.removeEventListener('pointermove', this.handlePointerMove);
    this.canvas.removeEventListener('pointerleave', this.handlePointerLeave);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
  }

  private handlePointerMove = (e: PointerEvent): void => {
    if (e.pointerType === 'touch') return;
    const rect = this.canvas.getBoundingClientRect();
    this.pointerX = e.clientX - rect.left;
    this.pointerY = e.clientY - rect.top;
    this.lastInputWasTouch = false;
    this.crosshairActive = true;
  };

  private handlePointerLeave = (): void => {
    if (!this.lastInputWasTouch) {
      this.crosshairActive = false;
    }
  };

  private handlePointerDown = (e: PointerEvent): void => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    soundEngine.unlock();
    const rect = this.canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    this.pointerX = x;
    this.pointerY = y;
    this.lastInputWasTouch = e.pointerType === 'touch';
    this.crosshairActive = !this.lastInputWasTouch;

    if (this.mode === 'PLAYING' || this.mode === 'AMBIENT') {
      this.fireShot(x, y, this.lastInputWasTouch);
    }
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    const code = e.code;
    if (
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight' ||
      code === 'Space'
    ) {
      if (this.mode === 'PLAYING') {
        e.preventDefault();
      }
    }

    this.keys.add(code);

    if ((code === 'Space' || code === 'Enter') && this.mode === 'PLAYING') {
      if (this.keyShootCooldown <= 0) {
        soundEngine.unlock();
        this.crosshairActive = true;
        this.lastInputWasTouch = false;
        this.fireShot(this.pointerX, this.pointerY, false);
        this.keyShootCooldown = 0.16;
      }
    }
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  private fireShot(x: number, y: number, isTouch: boolean): void {
    this.crosshairRecoil = 1.0;

    // Visual shot ripple at impact point
    this.rings.push({
      x,
      y,
      radius: 4,
      maxRadius: isTouch ? 34 : 26,
      color: 'rgba(255,255,255,0.85)',
      alpha: 0.9,
      lineWidth: 3,
    });

    if (this.mode === 'PLAYING') {
      this.shotsFired += 1;
      soundEngine.playShoot();
    }

    // Check top-most balloon first (reverse order of rendering)
    const forgivingPad = isTouch ? 18 : 10;
    let hitIndex = -1;

    for (let i = this.balloons.length - 1; i >= 0; i--) {
      const b = this.balloons[i];
      if (b.popping) continue;
      // Forgiving elliptical hit test
      const dx = x - b.x;
      const dy = y - b.y;
      const rx = b.radiusX + forgivingPad;
      const ry = b.radiusY + forgivingPad;
      if ((dx * dx) / (rx * rx) + (dy * dy) / (ry * ry) <= 1.0) {
        hitIndex = i;
        break;
      }
    }

    if (hitIndex === -1) {
      // Tiny puff of missed dart
      this.spawnSparkles(x, y, '#FFFFFF', 4, 90);
      if (this.mode === 'PLAYING' && this.combo >= 2) {
        // Missed shot gently breaks combo? Keep combo forgiving on misclicks? Wait — let's break on miss > 0 only if no balloon hit for snappy skill play
        this.combo = 0;
        this.comboTimer = 0;
      }
      this.emitHud();
      return;
    }

    const target = this.balloons[hitIndex];
    this.balloons.splice(hitIndex, 1);

    if (this.mode === 'AMBIENT') {
      soundEngine.playPop(SIZE_SPECS[target.size].scale, 1);
      this.spawnBalloonPopEffect(target, false);
      this.callbacks.onMenuBalloonPop?.();
      return;
    }

    // Active game scoring
    this.shotsHit += 1;

    if (target.kind === 'bomb') {
      this.handleBombHit(target);
      return;
    }

    if (target.kind === 'golden') {
      this.combo += 1;
      this.maxCombo = Math.max(this.maxCombo, this.combo);
      this.comboTimer = 2.6;
      this.popped += 1;
      this.goldenPopped += 1;

      const diff = DIFFICULTY_PRESETS[this.settings.difficulty] ?? DIFFICULTY_PRESETS.normal;
      const comboMult = Math.min(4, 1 + Math.floor((this.combo - 1) / 3));
      const pts = Math.round(50 * comboMult * diff.scoreMult);
      this.score += pts;
      this.timeLeft = Math.min(90, this.timeLeft + 3);

      soundEngine.playGoldenPop();
      this.spawnBalloonPopEffect(target, true);
      this.triggerShake(0.16, 4.5);
      this.addFloatingText(
        target.x,
        target.y - 10,
        `+${pts}`,
        comboMult > 1 ? `GOLDEN x${comboMult} · +3s` : 'GOLDEN · +3s',
        '#FEF08A',
        '#92400E',
        1.32
      );
    } else {
      this.combo += 1;
      this.maxCombo = Math.max(this.maxCombo, this.combo);
      this.comboTimer = 2.2;
      this.popped += 1;

      const diff = DIFFICULTY_PRESETS[this.settings.difficulty] ?? DIFFICULTY_PRESETS.normal;
      const comboBonus = this.combo >= 3 ? Math.min(25, (this.combo - 2) * 5) : 0;
      const pts = Math.round((target.points + comboBonus) * diff.scoreMult);
      this.score += pts;

      soundEngine.playPop(SIZE_SPECS[target.size].scale, this.combo);
      this.spawnBalloonPopEffect(target, false);

      const palette = getActiveBalloonPalette(this.settings.balloonTheme, target.color);
      this.addFloatingText(
        target.x,
        target.y - 6,
        `+${pts}`,
        this.combo >= 3 ? `${this.combo}x COMBO!` : undefined,
        '#FFFFFF',
        palette.deep,
        this.combo >= 5 ? 1.2 : 1.0
      );
    }

    // Track live high scores
    if (this.score > this.highScore) this.highScore = this.score;
    if (this.score > this.dailyHighScore) this.dailyHighScore = this.score;

    this.emitHud();

    // Check Level Complete
    if (this.score >= this.levelConfig.targetScore) {
      this.finishRound(true);
    }
  }

  private handleBombHit(bomb: BalloonEntity): void {
    this.bombsHit += 1;
    this.lives = Math.max(0, this.lives - 1);
    this.combo = 0;
    this.comboTimer = 0;

    soundEngine.playBomb();
    this.triggerShake(0.38, 12);
    this.flashColor = '#EF4444';
    this.flashAlpha = 0.34;

    // Explosion blast
    this.rings.push({
      x: bomb.x,
      y: bomb.y,
      radius: 12,
      maxRadius: 125,
      color: '#F97316',
      alpha: 0.95,
      lineWidth: 9,
    });
    this.rings.push({
      x: bomb.x,
      y: bomb.y,
      radius: 8,
      maxRadius: 85,
      color: '#FEF08A',
      alpha: 0.9,
      lineWidth: 5,
    });

    const smokeCount = this.settings.reducedMotion ? 8 : 20;
    for (let i = 0; i < smokeCount; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 60 + Math.random() * 240;
      this.particles.push({
        x: bomb.x,
        y: bomb.y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        size: 10 + Math.random() * 18,
        color: i % 3 === 0 ? '#F97316' : i % 3 === 1 ? '#374151' : '#1F2937',
        alpha: 0.95,
        life: 0,
        maxLife: 0.55 + Math.random() * 0.45,
        gravity: -40,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 6,
        shape: 'smoke',
      });
    }

    this.addFloatingText(bomb.x, bomb.y - 10, 'BOOM!', '-1 LIFE', '#FCA5A5', '#7F1D1D', 1.35);
    this.emitHud();

    if (this.lives <= 0) {
      this.finishRound(false, 'lives');
    }
  }

  private finishRound(won: boolean, reason?: 'time' | 'lives'): void {
    if (this.mode !== 'PLAYING') return;
    this.mode = 'FROZEN';
    soundEngine.setMusicActive(false);

    const timeBonus = won ? Math.round(this.timeLeft) * 5 : 0;
    const finalScore = this.score + timeBonus;
    const accuracy =
      this.shotsFired > 0 ? Math.min(100, Math.round((this.shotsHit / this.shotsFired) * 100)) : 0;

    let stars = 0;
    if (won) {
      stars = 1;
      if (this.lives >= this.maxLives && this.timeLeft >= 10) stars = 3;
      else if (this.lives >= 2 || accuracy >= 70 || this.timeLeft >= 18) stars = 2;
      soundEngine.playLevelComplete();
      this.spawnVictoryConfetti();
    } else {
      soundEngine.playGameOver();
    }

    const isNewHighScore = finalScore > this.roundStartHighScore && finalScore > 0;
    const isNewDailyHigh = finalScore > this.roundStartDailyHigh && finalScore > 0;

    if (finalScore > this.highScore) this.highScore = finalScore;
    if (finalScore > this.dailyHighScore) this.dailyHighScore = finalScore;

    this.callbacks.onRoundEnd({
      won,
      reason,
      level: this.levelConfig.level,
      levelName: this.levelConfig.name,
      score: this.score,
      timeBonus,
      finalScore,
      targetScore: this.levelConfig.targetScore,
      stars,
      isNewHighScore,
      isNewDailyHigh,
      popped: this.popped,
      goldenPopped: this.goldenPopped,
      bombsHit: this.bombsHit,
      maxCombo: this.maxCombo,
      accuracy,
      timeLeft: Math.ceil(this.timeLeft),
      hasNextLevel: this.levelConfig.level < 20,
    });
  }

  private spawnVictoryConfetti(): void {
    const colors = ['#F43F5E', '#3B82F6', '#FACC15', '#22C55E', '#A855F7', '#F97316'];
    const count = this.settings.reducedMotion ? 24 : 58;
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: Math.random() * this.width,
        y: -20 - Math.random() * 140,
        vx: (Math.random() - 0.5) * 180,
        vy: 110 + Math.random() * 200,
        size: 6 + Math.random() * 7,
        color: colors[i % colors.length],
        alpha: 1,
        life: 0,
        maxLife: 2.2 + Math.random() * 1.6,
        gravity: 90,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 12,
        shape: 'confetti',
      });
    }
  }

  private spawnBalloonPopEffect(balloon: BalloonEntity, isGolden: boolean): void {
    const palette = getActiveBalloonPalette(this.settings.balloonTheme, balloon.color);
    const mainColor = isGolden ? '#FACC15' : palette.main;
    const shardColor = isGolden ? '#FEF08A' : palette.shard;

    this.rings.push({
      x: balloon.x,
      y: balloon.y,
      radius: balloon.radiusX * 0.65,
      maxRadius: balloon.radiusX * 2.1,
      color: isGolden ? '#FEF08A' : palette.highlight,
      alpha: 0.9,
      lineWidth: isGolden ? 7 : 5,
    });

    const shardCount = this.settings.reducedMotion ? 7 : isGolden ? 20 : 14;
    for (let i = 0; i < shardCount; i++) {
      const angle = (Math.PI * 2 * i) / shardCount + (Math.random() - 0.5) * 0.35;
      const speed = 130 + Math.random() * (isGolden ? 260 : 210);
      this.particles.push({
        x: balloon.x + Math.cos(angle) * balloon.radiusX * 0.28,
        y: balloon.y + Math.sin(angle) * balloon.radiusY * 0.28,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 40,
        size: 6 + Math.random() * 9,
        color: i % 3 === 0 ? '#FFFFFF' : i % 2 === 0 ? mainColor : shardColor,
        alpha: 1,
        life: 0,
        maxLife: 0.42 + Math.random() * 0.36,
        gravity: 480,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 16,
        shape: isGolden && i % 2 === 0 ? 'star' : i % 4 === 0 ? 'confetti' : 'shard',
      });
    }

    // Crisp droplet mist
    this.spawnSparkles(balloon.x, balloon.y, isGolden ? '#FFFBEB' : palette.rim, isGolden ? 12 : 6, 175);
  }

  private spawnSparkles(x: number, y: number, color: string, count: number, maxSpeed: number): void {
    const n = this.settings.reducedMotion ? Math.ceil(count / 2) : count;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 40 + Math.random() * maxSpeed;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        size: 2.5 + Math.random() * 3.5,
        color,
        alpha: 0.95,
        life: 0,
        maxLife: 0.28 + Math.random() * 0.26,
        gravity: 120,
        rot: 0,
        vRot: 0,
        shape: 'circle',
      });
    }
  }

  private addFloatingText(
    x: number,
    y: number,
    text: string,
    subText: string | undefined,
    color: string,
    stroke: string,
    scale = 1
  ): void {
    this.texts.push({
      x: Math.min(this.width - 70, Math.max(70, x)),
      y: Math.max(92, y),
      vy: -76,
      text,
      subText,
      color,
      stroke,
      scale,
      life: 0,
      maxLife: 0.95,
    });
  }

  private triggerShake(duration: number, magnitude: number): void {
    if (this.settings.reducedMotion) return;
    this.shakeTime = Math.max(this.shakeTime, duration);
    this.shakeMag = Math.max(this.shakeMag, magnitude);
  }

  private spawnBalloon(forceNormal = false, customY?: number, ambient = false): void {
    const cfg = this.levelConfig;
    const diff = DIFFICULTY_PRESETS[this.settings.difficulty] ?? DIFFICULTY_PRESETS.normal;
    let kind: BalloonKind = 'normal';

    if (!forceNormal && !ambient) {
      const bombChance = Math.min(0.34, cfg.bombChance * diff.bombMult);
      const roll = Math.random();
      if (roll < bombChance) {
        kind = 'bomb';
      } else if (roll < bombChance + cfg.goldenChance) {
        kind = 'golden';
      }
    } else if (ambient && Math.random() < 0.14) {
      kind = 'golden';
    }

    const sizeRoll = Math.random();
    let size: BalloonSize = 'medium';
    if (kind === 'golden') {
      size = 'medium';
    } else if (kind === 'bomb') {
      size = 'medium';
    } else if (sizeRoll < cfg.smallChance) {
      size = 'small';
    } else if (sizeRoll < cfg.smallChance + cfg.largeChance) {
      size = 'large';
    }

    const spec = SIZE_SPECS[size];
    const responsiveScale = this.width < 520 ? 0.88 : this.width > 1600 ? 1.08 : 1.0;
    const rx = kind === 'bomb' ? 32 * responsiveScale : spec.rx * responsiveScale;
    const ry = kind === 'bomb' ? 32 * responsiveScale : spec.ry * responsiveScale;

    const marginX = Math.max(rx + 18, this.width * 0.06);
    const baseX = marginX + Math.random() * Math.max(40, this.width - marginX * 2);

    const speedBase = ambient
      ? 36 + Math.random() * 28
      : (cfg.speedMin + Math.random() * (cfg.speedMax - cfg.speedMin)) * diff.speedMult;
    const speedY = speedBase * (kind === 'golden' ? 1.18 : kind === 'bomb' ? 0.9 : spec.speedMult);

    const pool = this.getActiveColorPool();
    const color: BalloonColor = pool[Math.floor(Math.random() * pool.length)];

    this.balloons.push({
      id: this.nextId++,
      kind,
      color,
      size,
      x: baseX,
      baseX,
      y: customY ?? this.height + ry + 35 + Math.random() * 25,
      radiusX: rx,
      radiusY: ry,
      speedY,
      swayAmp: (ambient ? 12 : cfg.swayStrength) * (0.65 + Math.random() * 0.7),
      swayFreq: 1.0 + Math.random() * 1.15,
      swayPhase: Math.random() * Math.PI * 2,
      wobblePhase: Math.random() * Math.PI * 2,
      rot: 0,
      points: kind === 'golden' ? 50 : spec.points,
      spawnAge: 0,
      popping: false,
      fuseSparkTimer: 0,
    });
  }

  private emitHud(): void {
    this.callbacks.onHudUpdate({
      level: this.levelConfig.level,
      levelName: this.levelConfig.name,
      score: this.score,
      targetScore: this.levelConfig.targetScore,
      timeLeft: Math.max(0, Math.ceil(this.timeLeft)),
      duration: this.levelConfig.duration,
      lives: this.lives,
      maxLives: this.maxLives,
      combo: this.combo,
      maxCombo: this.maxCombo,
      escaped: this.escaped,
      escapeLimit: ESCAPE_LIMIT,
      popped: this.popped,
      goldenPopped: this.goldenPopped,
      bombsHit: this.bombsHit,
      shotsFired: this.shotsFired,
      shotsHit: this.shotsHit,
      highScore: this.highScore,
      dailyHighScore: this.dailyHighScore,
    });
  }

  private startLoop(): void {
    this.lastTime = performance.now();
    const tick = (now: number) => {
      const rawDt = (now - this.lastTime) / 1000;
      this.lastTime = now;
      const dt = Math.min(0.05, Math.max(0.001, rawDt));

      this.update(dt);
      this.render();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  private update(dt: number): void {
    if (this.mode === 'PAUSED') return;

    this.elapsed += dt;

    // Keyboard crosshair steering
    if (this.mode === 'PLAYING') {
      const aimSpeed = Math.max(380, this.width * 0.52);
      let dx = 0;
      let dy = 0;
      if (this.keys.has('ArrowLeft') || this.keys.has('KeyA')) dx -= 1;
      if (this.keys.has('ArrowRight') || this.keys.has('KeyD')) dx += 1;
      if (this.keys.has('ArrowUp') || this.keys.has('KeyW')) dy -= 1;
      if (this.keys.has('ArrowDown') || this.keys.has('KeyS')) dy += 1;
      if (dx !== 0 || dy !== 0) {
        const len = Math.hypot(dx, dy);
        this.pointerX = Math.min(this.width - 18, Math.max(18, this.pointerX + (dx / len) * aimSpeed * dt));
        this.pointerY = Math.min(this.height - 18, Math.max(18, this.pointerY + (dy / len) * aimSpeed * dt));
        this.crosshairActive = true;
        this.lastInputWasTouch = false;
      }
      if (this.keyShootCooldown > 0) this.keyShootCooldown -= dt;
    }

    this.crosshairRecoil = Math.max(0, this.crosshairRecoil - dt * 7);

    // Screen shake & flash decay
    if (this.shakeTime > 0) this.shakeTime = Math.max(0, this.shakeTime - dt);
    if (this.flashAlpha > 0) this.flashAlpha = Math.max(0, this.flashAlpha - dt * 1.4);

    // Update clouds & ambient birds
    const cloudMotion = this.settings.reducedMotion ? 0.35 : 1;
    for (const c of this.clouds) {
      c.x += c.speed * cloudMotion * dt;
      if (c.x - 180 * c.scale > this.width) {
        c.x = -180 * c.scale;
      }
    }
    for (const bird of this.birds) {
      bird.x += bird.speed * cloudMotion * dt;
      bird.flapPhase += dt * 7;
      if (bird.x > this.width + 40) {
        bird.x = -40;
        bird.y = this.height * (0.08 + Math.random() * 0.28);
      }
    }

    // Active timer & combo decay
    if (this.mode === 'PLAYING') {
      this.timeLeft = Math.max(0, this.timeLeft - dt);
      if (this.timeLeft <= 0) {
        this.emitHud();
        this.finishRound(false, 'time');
        return;
      }

      if (this.combo > 0) {
        this.comboTimer -= dt;
        if (this.comboTimer <= 0) {
          this.combo = 0;
        }
      }

      // Spawner
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0 && this.balloons.length < this.levelConfig.maxOnScreen) {
        this.spawnBalloon(false, undefined, false);
        const { spawnIntervalMin, spawnIntervalMax } = this.levelConfig;
        this.spawnTimer = spawnIntervalMin + Math.random() * (spawnIntervalMax - spawnIntervalMin);
      }

      this.hudEmitTimer += dt;
      if (this.hudEmitTimer >= 0.1) {
        this.hudEmitTimer = 0;
        this.emitHud();
      }
    } else if (this.mode === 'AMBIENT') {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0 && this.balloons.length < 11) {
        this.spawnBalloon(false, undefined, true);
        this.spawnTimer = 0.75 + Math.random() * 0.6;
      }
    }

    // Update balloons
    for (let i = this.balloons.length - 1; i >= 0; i--) {
      const b = this.balloons[i];
      b.spawnAge += dt;
      b.y -= b.speedY * dt;
      const sway = Math.sin(this.elapsed * b.swayFreq + b.swayPhase) * b.swayAmp;
      b.x = Math.min(this.width - b.radiusX - 10, Math.max(b.radiusX + 10, b.baseX + sway));
      b.rot = Math.cos(this.elapsed * b.swayFreq + b.swayPhase) * (b.kind === 'bomb' ? 0.08 : 0.12);

      // Live fuse embers on bombs
      if (b.kind === 'bomb' && !this.settings.reducedMotion) {
        b.fuseSparkTimer -= dt;
        if (b.fuseSparkTimer <= 0) {
          b.fuseSparkTimer = 0.05;
          const fx = b.x + Math.sin(b.rot) * 14 + 10;
          const fy = b.y - b.radiusY - 12;
          this.particles.push({
            x: fx,
            y: fy,
            vx: (Math.random() - 0.5) * 65,
            vy: -35 - Math.random() * 55,
            size: 2.5 + Math.random() * 2.5,
            color: Math.random() < 0.5 ? '#FEF08A' : '#F97316',
            alpha: 1,
            life: 0,
            maxLife: 0.25 + Math.random() * 0.15,
            gravity: 160,
            rot: 0,
            vRot: 0,
            shape: 'spark',
          });
        }
      }

      // Escaped top edge
      if (b.y + b.radiusY + 70 < 0) {
        this.balloons.splice(i, 1);
        if (this.mode === 'PLAYING' && b.kind === 'normal') {
          this.escaped += 1;
          this.combo = 0;
          this.comboTimer = 0;
          soundEngine.playMiss();
          this.addFloatingText(
            Math.min(this.width - 65, Math.max(65, b.x)),
            86,
            'ESCAPED',
            `${this.escaped}/${ESCAPE_LIMIT}`,
            '#FEF2F2',
            '#991B1B',
            0.82
          );
          if (this.escaped >= ESCAPE_LIMIT) {
            this.escaped = 0;
            this.lives = Math.max(0, this.lives - 1);
            this.triggerShake(0.24, 7);
            this.flashColor = '#EF4444';
            this.flashAlpha = 0.22;
            this.addFloatingText(this.width * 0.5, 118, '-1 LIFE', 'TOO MANY ESCAPED', '#FCA5A5', '#7F1D1D', 1.15);
            if (this.lives <= 0) {
              this.emitHud();
              this.finishRound(false, 'lives');
              return;
            }
          }
          this.emitHud();
        }
      }
    }

    // Update particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vy += p.gravity * dt;
      p.vx *= 1 - dt * 0.8;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vRot * dt;
      p.alpha = 1 - p.life / p.maxLife;
    }

    // Update shockwave rings
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.radius += (r.maxRadius - r.radius) * Math.min(1, dt * 11);
      r.alpha -= dt * 2.8;
      if (r.alpha <= 0) {
        this.rings.splice(i, 1);
      }
    }

    // Update floating score texts
    for (let i = this.texts.length - 1; i >= 0; i--) {
      const t = this.texts[i];
      t.life += dt;
      if (t.life >= t.maxLife) {
        this.texts.splice(i, 1);
        continue;
      }
      t.y += t.vy * dt;
      t.vy *= 1 - dt * 2.2;
    }
  }

  private render(): void {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    const sky = getSkyThemeForStage(this.settings.skyStage, this.levelConfig.level);

    ctx.save();

    // Camera shake
    if (this.shakeTime > 0) {
      const intensity = this.shakeMag * Math.min(1, this.shakeTime * 3.5);
      const sx = (Math.random() - 0.5) * 2 * intensity;
      const sy = (Math.random() - 0.5) * 2 * intensity;
      ctx.translate(sx, sy);
    }

    // 1. Sky gradient
    const skyGrad = ctx.createLinearGradient(0, 0, 0, h);
    skyGrad.addColorStop(0, sky.top);
    skyGrad.addColorStop(0.55, sky.mid);
    skyGrad.addColorStop(1, sky.bottom);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(-20, -20, w + 40, h + 40);

    // 2. Sunshine orb & rotating sunbeams
    this.renderSun(ctx, w, h, sky);

    // 3. Back clouds
    this.renderClouds(ctx, 0, sky.cloudTint);

    // 4. Tiny distant birds
    this.renderBirds(ctx);

    // 5. Mid clouds
    this.renderClouds(ctx, 1, sky.cloudTint);

    // 6. Soft sunlit horizon hills at bottom
    this.renderHills(ctx, w, h, sky);

    // 7. Front low clouds
    this.renderClouds(ctx, 2, sky.cloudTint);

    // 8. Shock rings behind particles
    for (const r of this.rings) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, r.alpha);
      ctx.strokeStyle = r.color;
      ctx.lineWidth = r.lineWidth;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 9. Balloons & Bombs (3D cartoon rendering)
    for (const b of this.balloons) {
      if (b.kind === 'bomb') {
        this.renderBomb(ctx, b);
      } else if (b.kind === 'golden') {
        this.renderGoldenBalloon(ctx, b);
      } else {
        this.renderNormalBalloon(ctx, b);
      }
    }

    // 10. Particles
    this.renderParticles(ctx);

    // 11. Floating score text
    this.renderFloatingTexts(ctx);

    // 12. Flash overlay on bomb / life loss
    if (this.flashAlpha > 0.01 && this.flashColor) {
      ctx.save();
      ctx.globalAlpha = this.flashAlpha;
      ctx.fillStyle = this.flashColor;
      ctx.fillRect(-20, -20, w + 40, h + 40);
      ctx.restore();
    }

    // 13. Custom Arcade Crosshair (desktop mouse or keyboard aim during gameplay)
    if (this.mode === 'PLAYING' && this.settings.showCrosshair && this.crosshairActive) {
      this.renderCrosshair(ctx, this.pointerX, this.pointerY);
    }

    ctx.restore();
  }

  private renderSun(ctx: CanvasRenderingContext2D, w: number, h: number, sky: SkyTheme): void {
    const sunX = w * 0.82;
    const sunY = h * 0.17;
    const baseR = Math.min(w, h) * 0.095;

    ctx.save();

    // Soft rotating volumetric sunbeams
    ctx.save();
    ctx.translate(sunX, sunY);
    ctx.rotate(this.elapsed * (this.settings.reducedMotion ? 0.01 : 0.045));
    const rayCount = 12;
    const rayLen = Math.max(w, h) * 0.9;
    for (let i = 0; i < rayCount; i++) {
      ctx.rotate((Math.PI * 2) / rayCount);
      ctx.fillStyle = 'rgba(255, 251, 215, 0.075)';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(rayLen, -rayLen * 0.085);
      ctx.lineTo(rayLen, rayLen * 0.085);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Outer glow halo
    const glow = ctx.createRadialGradient(sunX, sunY, baseR * 0.3, sunX, sunY, baseR * 3.8);
    glow.addColorStop(0, sky.sunGlow);
    glow.addColorStop(0.35, 'rgba(254, 240, 138, 0.28)');
    glow.addColorStop(1, 'rgba(254, 240, 138, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(sunX, sunY, baseR * 3.8, 0, Math.PI * 2);
    ctx.fill();

    // Crisp sun core
    const core = ctx.createRadialGradient(sunX - baseR * 0.2, sunY - baseR * 0.2, 2, sunX, sunY, baseR);
    core.addColorStop(0, '#FFFFFF');
    core.addColorStop(0.7, sky.sunCore);
    core.addColorStop(1, '#FDE047');
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(sunX, sunY, baseR, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  private renderClouds(ctx: CanvasRenderingContext2D, layer: 0 | 1 | 2, tint: string): void {
    const alpha = layer === 0 ? 0.52 : layer === 1 ? 0.78 : 0.92;
    ctx.save();
    for (const c of this.clouds) {
      if (c.layer !== layer) continue;
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.scale(c.scale, c.scale);
      ctx.globalAlpha = alpha;

      // Soft bottom shadow puff
      ctx.fillStyle = 'rgba(186, 230, 253, 0.55)';
      ctx.beginPath();
      for (const p of c.puffs) {
        ctx.moveTo(p.dx + p.r, p.dy + 9);
        ctx.arc(p.dx, p.dy + 9, p.r, 0, Math.PI * 2);
      }
      ctx.fill();

      // Main fluffy cloud
      ctx.fillStyle = tint;
      ctx.beginPath();
      for (const p of c.puffs) {
        ctx.moveTo(p.dx + p.r, p.dy);
        ctx.arc(p.dx, p.dy, p.r, 0, Math.PI * 2);
      }
      ctx.fill();

      ctx.restore();
    }
    ctx.restore();
  }

  private renderBirds(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.22)';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    for (const bird of this.birds) {
      const wing = Math.sin(bird.flapPhase) * bird.size * 0.65;
      ctx.beginPath();
      ctx.moveTo(bird.x - bird.size, bird.y + wing);
      ctx.quadraticCurveTo(bird.x - bird.size * 0.4, bird.y - bird.size * 0.5, bird.x, bird.y);
      ctx.quadraticCurveTo(bird.x + bird.size * 0.4, bird.y - bird.size * 0.5, bird.x + bird.size, bird.y + wing);
      ctx.stroke();
    }
    ctx.restore();
  }

  private renderHills(ctx: CanvasRenderingContext2D, w: number, h: number, sky: SkyTheme): void {
    ctx.save();
    // Back rolling hill
    ctx.fillStyle = sky.hillBack;
    ctx.beginPath();
    ctx.moveTo(-20, h + 20);
    ctx.lineTo(-20, h - 54);
    ctx.quadraticCurveTo(w * 0.22, h - 108, w * 0.48, h - 62);
    ctx.quadraticCurveTo(w * 0.78, h - 18, w + 20, h - 78);
    ctx.lineTo(w + 20, h + 20);
    ctx.closePath();
    ctx.fill();

    // Front sunlit hill
    ctx.fillStyle = sky.hillFront;
    ctx.beginPath();
    ctx.moveTo(-20, h + 20);
    ctx.lineTo(-20, h - 28);
    ctx.quadraticCurveTo(w * 0.3, h - 68, w * 0.62, h - 32);
    ctx.quadraticCurveTo(w * 0.86, h - 6, w + 20, h - 42);
    ctx.lineTo(w + 20, h + 20);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  private traceBalloonShape(ctx: CanvasRenderingContext2D, rx: number, ry: number): void {
    ctx.beginPath();
    ctx.moveTo(0, -ry);
    ctx.bezierCurveTo(rx * 0.75, -ry, rx * 1.06, -ry * 0.4, rx * 0.96, ry * 0.2);
    ctx.bezierCurveTo(rx * 0.86, ry * 0.72, rx * 0.32, ry * 0.96, 0, ry);
    ctx.bezierCurveTo(-rx * 0.32, ry * 0.96, -rx * 0.86, ry * 0.72, -rx * 0.96, ry * 0.2);
    ctx.bezierCurveTo(-rx * 1.06, -ry * 0.4, -rx * 0.75, -ry, 0, -ry);
    ctx.closePath();
  }

  private drawBalloonString(ctx: CanvasRenderingContext2D, ry: number, length: number, phase: number, color: string): void {
    const wave1 = Math.sin(this.elapsed * 3.2 + phase) * 9;
    const wave2 = Math.cos(this.elapsed * 2.5 + phase) * 12;
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, ry + 7);
    ctx.bezierCurveTo(wave1, ry + length * 0.36, -wave2, ry + length * 0.7, wave1 * 0.5, ry + length);
    ctx.stroke();
  }

  private renderNormalBalloon(ctx: CanvasRenderingContext2D, b: BalloonEntity): void {
    const p = getActiveBalloonPalette(this.settings.balloonTheme, b.color);
    const rx = b.radiusX;
    const ry = b.radiusY;
    const squash = 1 + Math.sin(this.elapsed * 4.2 + b.wobblePhase) * 0.025;

    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(b.rot);

    // Subtle soft drop shadow for 3D depth over clouds
    ctx.save();
    ctx.translate(5, 8);
    ctx.scale(squash, 1 / squash);
    this.traceBalloonShape(ctx, rx, ry);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.14)';
    ctx.fill();
    ctx.restore();

    // Swaying curved string
    this.drawBalloonString(ctx, ry, ry * 1.25, b.swayPhase, 'rgba(30, 41, 59, 0.45)');

    // Tied knot
    ctx.fillStyle = p.knot;
    ctx.beginPath();
    ctx.moveTo(-6, ry + 7);
    ctx.lineTo(0, ry - 2);
    ctx.lineTo(6, ry + 7);
    ctx.closePath();
    ctx.fill();

    // Main 3D shaded body
    ctx.save();
    ctx.scale(squash, 1 / squash);
    this.traceBalloonShape(ctx, rx, ry);

    const grad = ctx.createRadialGradient(-rx * 0.34, -ry * 0.38, rx * 0.12, 0, 0, ry * 1.28);
    grad.addColorStop(0, p.highlight);
    grad.addColorStop(0.28, p.main);
    grad.addColorStop(0.78, p.deep);
    grad.addColorStop(1, p.rim);
    ctx.fillStyle = grad;
    ctx.fill();

    // Crisp rim outline
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Glossy 3D window specular highlight
    ctx.save();
    ctx.translate(-rx * 0.35, -ry * 0.38);
    ctx.rotate(-0.42);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.56)';
    ctx.beginPath();
    ctx.ellipse(0, 0, rx * 0.19, ry * 0.3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Secondary crisp sparkle dot
    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.beginPath();
    ctx.arc(-rx * 0.15, -ry * 0.66, rx * 0.075, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
    ctx.restore();
  }

  private renderGoldenBalloon(ctx: CanvasRenderingContext2D, b: BalloonEntity): void {
    const rx = b.radiusX;
    const ry = b.radiusY;
    const pulse = 1 + Math.sin(this.elapsed * 6 + b.wobblePhase) * 0.04;

    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(b.rot);

    // Radiant golden aura
    const aura = ctx.createRadialGradient(0, 0, rx * 0.3, 0, 0, rx * 1.9);
    aura.addColorStop(0, 'rgba(254, 240, 138, 0.55)');
    aura.addColorStop(1, 'rgba(254, 240, 138, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, rx * 1.9, 0, Math.PI * 2);
    ctx.fill();

    // String
    this.drawBalloonString(ctx, ry, ry * 1.35, b.swayPhase, '#B45309');

    // Knot
    ctx.fillStyle = '#B45309';
    ctx.beginPath();
    ctx.moveTo(-7, ry + 7);
    ctx.lineTo(0, ry - 2);
    ctx.lineTo(7, ry + 7);
    ctx.closePath();
    ctx.fill();

    // Metallic Gold Body
    ctx.save();
    ctx.scale(pulse, pulse);
    this.traceBalloonShape(ctx, rx, ry);
    const shimmerOffset = Math.sin(this.elapsed * 5) * rx * 0.15;
    const grad = ctx.createRadialGradient(-rx * 0.34 + shimmerOffset, -ry * 0.38, 3, 0, 0, ry * 1.3);
    grad.addColorStop(0, '#FFFFFF');
    grad.addColorStop(0.22, '#FEF08A');
    grad.addColorStop(0.55, '#F59E0B');
    grad.addColorStop(0.88, '#92400E');
    grad.addColorStop(1, '#FDE68A');
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.strokeStyle = '#FEF9C3';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Specular highlight
    ctx.save();
    ctx.translate(-rx * 0.34, -ry * 0.36);
    ctx.rotate(-0.42);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.beginPath();
    ctx.ellipse(0, 0, rx * 0.2, ry * 0.28, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Crisp Star Emblem in center
    this.drawStar(ctx, 0, 2, 5, rx * 0.36, rx * 0.17, '#FFFBEB', '#B45309');

    ctx.restore();

    // Orbiting mini sparkles
    for (let s = 0; s < 3; s++) {
      const ang = this.elapsed * 2.8 + (s * Math.PI * 2) / 3 + b.wobblePhase;
      const sx = Math.cos(ang) * (rx + 11);
      const sy = Math.sin(ang) * (ry + 5) * 0.65;
      this.drawStar(ctx, sx, sy, 4, 6.5, 2.5, '#FEF9C3');
    }

    ctx.restore();
  }

  private renderBomb(ctx: CanvasRenderingContext2D, b: BalloonEntity): void {
    const r = b.radiusX;
    const dangerPulse = 0.5 + 0.5 * Math.sin(this.elapsed * 9 + b.wobblePhase);

    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(b.rot);

    // Subtle red hazard aura so players unmistakably recognize bombs
    const aura = ctx.createRadialGradient(0, 0, r * 0.5, 0, 0, r * 1.65);
    aura.addColorStop(0, `rgba(239, 68, 68, ${0.28 + dangerPulse * 0.22})`);
    aura.addColorStop(1, 'rgba(239, 68, 68, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.65, 0, Math.PI * 2);
    ctx.fill();

    // Curved burning fuse
    ctx.strokeStyle = '#78350F';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -r + 2);
    ctx.quadraticCurveTo(6, -r - 12, 16, -r - 10);
    ctx.stroke();

    // Live spark flame at fuse tip
    this.drawStar(ctx, 16, -r - 10, 6, 8 + dangerPulse * 4, 3.5, '#FEF08A', '#EF4444');

    // Metallic fuse cap
    ctx.fillStyle = '#475569';
    ctx.fillRect(-9, -r - 5, 18, 9);

    // 3D matte iron sphere body
    const grad = ctx.createRadialGradient(-r * 0.34, -r * 0.36, r * 0.1, 0, 0, r * 1.15);
    grad.addColorStop(0, '#64748B');
    grad.addColorStop(0.32, '#1E293B');
    grad.addColorStop(0.84, '#020617');
    grad.addColorStop(1, '#334155');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();

    // Red hazard ring outline
    ctx.strokeStyle = `rgba(248, 113, 113, ${0.55 + dangerPulse * 0.45})`;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Glossy metal highlight
    ctx.save();
    ctx.translate(-r * 0.36, -r * 0.36);
    ctx.rotate(-0.45);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 0.22, r * 0.14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Crisp cartoon warning 'X' skull-style emblem
    ctx.strokeStyle = '#EF4444';
    ctx.lineWidth = 4.5;
    ctx.lineCap = 'round';
    const d = r * 0.3;
    ctx.beginPath();
    ctx.moveTo(-d, -d + 2);
    ctx.lineTo(d, d + 2);
    ctx.moveTo(d, -d + 2);
    ctx.lineTo(-d, d + 2);
    ctx.stroke();

    ctx.restore();
  }

  private drawStar(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    spikes: number,
    outerR: number,
    innerR: number,
    fill: string,
    stroke?: string
  ): void {
    let rot = (Math.PI / 2) * 3;
    const step = Math.PI / spikes;
    ctx.beginPath();
    ctx.moveTo(cx, cy - outerR);
    for (let i = 0; i < spikes; i++) {
      ctx.lineTo(cx + Math.cos(rot) * outerR, cy + Math.sin(rot) * outerR);
      rot += step;
      ctx.lineTo(cx + Math.cos(rot) * innerR, cy + Math.sin(rot) * innerR);
      rot += step;
    }
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
  }

  private renderParticles(ctx: CanvasRenderingContext2D): void {
    for (const p of this.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.alpha);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;

      if (p.shape === 'circle' || p.shape === 'spark' || p.shape === 'smoke') {
        ctx.beginPath();
        ctx.arc(0, 0, p.size * (p.shape === 'smoke' ? 0.8 + p.life : 1), 0, Math.PI * 2);
        ctx.fill();
      } else if (p.shape === 'shard') {
        ctx.beginPath();
        ctx.moveTo(-p.size, -p.size * 0.4);
        ctx.quadraticCurveTo(0, -p.size, p.size, 0);
        ctx.lineTo(0, p.size * 0.65);
        ctx.closePath();
        ctx.fill();
      } else if (p.shape === 'confetti') {
        ctx.fillRect(-p.size * 0.6, -p.size * 0.3, p.size * 1.2, p.size * 0.6);
      } else if (p.shape === 'star') {
        this.drawStar(ctx, 0, 0, 5, p.size, p.size * 0.45, p.color);
      }
      ctx.restore();
    }
  }

  private renderFloatingTexts(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const t of this.texts) {
      const progress = t.life / t.maxLife;
      const alpha = progress < 0.7 ? 1 : 1 - (progress - 0.7) / 0.3;
      const popScale = progress < 0.14 ? 0.75 + (progress / 0.14) * 0.35 : 1.02;
      ctx.save();
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.translate(t.x, t.y);
      ctx.scale(t.scale * popScale, t.scale * popScale);

      ctx.font = '700 26px "Fredoka", "Nunito", system-ui, sans-serif';
      ctx.lineWidth = 5;
      ctx.lineJoin = 'round';
      ctx.strokeStyle = t.stroke;
      ctx.strokeText(t.text, 0, 0);
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, 0, 0);

      if (t.subText) {
        ctx.font = '800 13px "Nunito", system-ui, sans-serif';
        ctx.lineWidth = 3.5;
        ctx.strokeText(t.subText, 0, 22);
        ctx.fillStyle = '#FEF08A';
        ctx.fillText(t.subText, 0, 22);
      }

      ctx.restore();
    }
    ctx.restore();
  }

  private renderCrosshair(ctx: CanvasRenderingContext2D, x: number, y: number): void {
    const r = 18 + this.crosshairRecoil * 9;
    ctx.save();
    ctx.translate(x, y);

    // Dark shadow ring for contrast on clouds and bright sky
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.5)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();

    // Crisp white arcade ring
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();

    // Tick lines
    const inner = r - 7;
    const outer = r + 8;
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.45)';
    ctx.lineWidth = 4.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-outer, 0); ctx.lineTo(-inner, 0);
    ctx.moveTo(inner, 0); ctx.lineTo(outer, 0);
    ctx.moveTo(0, -outer); ctx.lineTo(0, -inner);
    ctx.moveTo(0, inner); ctx.lineTo(0, outer);
    ctx.stroke();

    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-outer, 0); ctx.lineTo(-inner, 0);
    ctx.moveTo(inner, 0); ctx.lineTo(outer, 0);
    ctx.moveTo(0, -outer); ctx.lineTo(0, -inner);
    ctx.moveTo(0, inner); ctx.lineTo(0, outer);
    ctx.stroke();

    // Center dot
    ctx.fillStyle = '#F43F5E';
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }
}
