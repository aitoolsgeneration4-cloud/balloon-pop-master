export type GameScreen =
  | 'LOADING'
  | 'MENU'
  | 'PLAYING'
  | 'PAUSED'
  | 'LEVEL_COMPLETE'
  | 'GAME_OVER';

export type BalloonColor =
  | 'red'
  | 'blue'
  | 'yellow'
  | 'green'
  | 'purple'
  | 'orange'
  | 'pink'
  | 'teal';

export type BalloonThemeId = 'classic' | 'pastel' | 'neon' | 'tropical' | 'custom';

export type DifficultyId = 'easy' | 'normal' | 'hard';

export type SkyStageId = 'auto' | 'meadow' | 'lagoon' | 'breeze' | 'golden' | 'coral' | 'sunset';

export type BalloonKind = 'normal' | 'golden' | 'bomb';

export type BalloonSize = 'small' | 'medium' | 'large';

export interface BalloonPalette {
  id: BalloonColor;
  name: string;
  highlight: string;
  main: string;
  deep: string;
  rim: string;
  knot: string;
  shard: string;
}

export const BALLOON_PALETTES: Record<BalloonColor, BalloonPalette> = {
  red: {
    id: 'red',
    name: 'Red',
    highlight: '#FF9A92',
    main: '#F43F5E',
    deep: '#9F1239',
    rim: '#FECDD3',
    knot: '#BE123C',
    shard: '#FB7185',
  },
  blue: {
    id: 'blue',
    name: 'Blue',
    highlight: '#93C5FD',
    main: '#2563EB',
    deep: '#1E3A8A',
    rim: '#BFDBFE',
    knot: '#1D4ED8',
    shard: '#60A5FA',
  },
  yellow: {
    id: 'yellow',
    name: 'Yellow',
    highlight: '#FEF9C3',
    main: '#FACC15',
    deep: '#A16207',
    rim: '#FEF08A',
    knot: '#CA8A04',
    shard: '#FDE047',
  },
  green: {
    id: 'green',
    name: 'Green',
    highlight: '#86EFAC',
    main: '#16A34A',
    deep: '#14532D',
    rim: '#BBF7D0',
    knot: '#15803D',
    shard: '#4ADE80',
  },
  purple: {
    id: 'purple',
    name: 'Purple',
    highlight: '#D8B4FE',
    main: '#9333EA',
    deep: '#4C1D95',
    rim: '#E9D5FF',
    knot: '#7E22CE',
    shard: '#C084FC',
  },
  orange: {
    id: 'orange',
    name: 'Orange',
    highlight: '#FED7AA',
    main: '#F97316',
    deep: '#9A3412',
    rim: '#FFEDD5',
    knot: '#C2410C',
    shard: '#FB923C',
  },
  pink: {
    id: 'pink',
    name: 'Pink',
    highlight: '#FBCFE8',
    main: '#EC4899',
    deep: '#9D174D',
    rim: '#FCE7F3',
    knot: '#BE185D',
    shard: '#F472B6',
  },
  teal: {
    id: 'teal',
    name: 'Teal',
    highlight: '#99F6E4',
    main: '#14B8A6',
    deep: '#115E59',
    rim: '#CCFBF1',
    knot: '#0F766E',
    shard: '#2DD4BF',
  },
};

export const BALLOON_COLOR_LIST: BalloonColor[] = [
  'red',
  'blue',
  'yellow',
  'green',
  'purple',
  'orange',
];

export const ALL_BALLOON_COLORS: BalloonColor[] = [
  'red',
  'blue',
  'yellow',
  'green',
  'purple',
  'orange',
  'pink',
  'teal',
];

export const BALLOON_THEMES: Record<
  Exclude<BalloonThemeId, 'custom'>,
  { label: string; description: string; palettes: Partial<Record<BalloonColor, BalloonPalette>>; colors: BalloonColor[] }
> = {
  classic: {
    label: 'Classic',
    description: 'Bright arcade rainbow',
    colors: ['red', 'blue', 'yellow', 'green', 'purple', 'orange'],
    palettes: {},
  },
  pastel: {
    label: 'Pastel',
    description: 'Soft candy tones',
    colors: ['red', 'blue', 'yellow', 'green', 'purple', 'orange'],
    palettes: {
      red: { id: 'red', name: 'Rose', highlight: '#FFF1F2', main: '#FDA4AF', deep: '#E11D48', rim: '#FFE4E6', knot: '#F43F5E', shard: '#FECDD3' },
      blue: { id: 'blue', name: 'Baby Blue', highlight: '#F0F9FF', main: '#7DD3FC', deep: '#0284C7', rim: '#E0F2FE', knot: '#0EA5E9', shard: '#BAE6FD' },
      yellow: { id: 'yellow', name: 'Butter', highlight: '#FEFCE8', main: '#FDE68A', deep: '#CA8A04', rim: '#FEF9C3', knot: '#EAB308', shard: '#FEF08A' },
      green: { id: 'green', name: 'Mint', highlight: '#ECFDF5', main: '#6EE7B7', deep: '#059669', rim: '#D1FAE5', knot: '#10B981', shard: '#A7F3D0' },
      purple: { id: 'purple', name: 'Lavender', highlight: '#F5F3FF', main: '#C4B5FD', deep: '#7C3AED', rim: '#EDE9FE', knot: '#8B5CF6', shard: '#DDD6FE' },
      orange: { id: 'orange', name: 'Peach', highlight: '#FFF7ED', main: '#FDBA74', deep: '#EA580C', rim: '#FFEDD5', knot: '#F97316', shard: '#FED7AA' },
      pink: { id: 'pink', name: 'Blush', highlight: '#FDF2F8', main: '#F9A8D4', deep: '#DB2777', rim: '#FCE7F3', knot: '#EC4899', shard: '#FBCFE8' },
      teal: { id: 'teal', name: 'Aqua', highlight: '#F0FDFA', main: '#5EEAD4', deep: '#0D9488', rim: '#CCFBF1', knot: '#14B8A6', shard: '#99F6E4' },
    },
  },
  neon: {
    label: 'Bright Pop',
    description: 'Vivid high-contrast glow',
    colors: ['pink', 'teal', 'yellow', 'green', 'purple', 'orange'],
    palettes: {
      red: { id: 'red', name: 'Crimson', highlight: '#FFCCD5', main: '#FF1744', deep: '#9D0208', rim: '#FF8FA3', knot: '#D90429', shard: '#FF4D6D' },
      blue: { id: 'blue', name: 'Electric Blue', highlight: '#BAE6FD', main: '#00B4D8', deep: '#023E8A', rim: '#90E0EF', knot: '#0077B6', shard: '#48CAE4' },
      yellow: { id: 'yellow', name: 'Laser Yellow', highlight: '#FFFFFF', main: '#FFEE00', deep: '#B45309', rim: '#FEF08A', knot: '#CA8A04', shard: '#FFF366' },
      green: { id: 'green', name: 'Neon Lime', highlight: '#ECFCCB', main: '#65E800', deep: '#166534', rim: '#D9F99D', knot: '#4D7C0F', shard: '#A3E635' },
      purple: { id: 'purple', name: 'Vivid Violet', highlight: '#F5D0FE', main: '#C026D3', deep: '#581C87', rim: '#F0ABFC', knot: '#A21CAF', shard: '#E879F9' },
      orange: { id: 'orange', name: 'Tangerine', highlight: '#FFEDD5', main: '#FF6D00', deep: '#9A3412', rim: '#FED7AA', knot: '#C2410C', shard: '#FB923C' },
      pink: { id: 'pink', name: 'Hot Pink', highlight: '#FCE7F3', main: '#FF2A85', deep: '#831843', rim: '#FBCFE8', knot: '#BE185D', shard: '#F472B6' },
      teal: { id: 'teal', name: 'Cyan Glow', highlight: '#ECFEFF', main: '#00E5FF', deep: '#155E75', rim: '#A5F3FC', knot: '#0891B2', shard: '#22D3EE' },
    },
  },
  tropical: {
    label: 'Tropical',
    description: 'Coral, mango & sea',
    colors: ['red', 'teal', 'orange', 'green', 'yellow', 'pink'],
    palettes: {
      red: { id: 'red', name: 'Coral', highlight: '#FFE4E6', main: '#FF5E5B', deep: '#9F1239', rim: '#FECDD3', knot: '#E11D48', shard: '#FB7185' },
      teal: { id: 'teal', name: 'Lagoon', highlight: '#CCFBF1', main: '#00BFA5', deep: '#0F766E', rim: '#99F6E4', knot: '#0D9488', shard: '#2DD4BF' },
      orange: { id: 'orange', name: 'Mango', highlight: '#FEF3C7', main: '#FF9100', deep: '#9A3412', rim: '#FDE68A', knot: '#EA580C', shard: '#FDBA74' },
      green: { id: 'green', name: 'Palm', highlight: '#DCFCE7', main: '#22C55E', deep: '#14532D', rim: '#BBF7D0', knot: '#15803D', shard: '#4ADE80' },
      yellow: { id: 'yellow', name: 'Pineapple', highlight: '#FEF9C3', main: '#FACC15', deep: '#854D0E', rim: '#FEF08A', knot: '#CA8A04', shard: '#FDE047' },
      pink: { id: 'pink', name: 'Hibiscus', highlight: '#FCE7F3', main: '#F43F8E', deep: '#831843', rim: '#FBCFE8', knot: '#BE185D', shard: '#F472B6' },
      blue: { id: 'blue', name: 'Ocean', highlight: '#E0F2FE', main: '#0284C7', deep: '#0C4A6E', rim: '#BAE6FD', knot: '#0369A1', shard: '#38BDF8' },
      purple: { id: 'purple', name: 'Berry', highlight: '#F3E8FF', main: '#A855F7', deep: '#581C87', rim: '#E9D5FF', knot: '#7E22CE', shard: '#C084FC' },
    },
  },
};

export function getActiveBalloonPalette(theme: BalloonThemeId, color: BalloonColor): BalloonPalette {
  if (theme === 'custom' || theme === 'classic') {
    return BALLOON_PALETTES[color];
  }
  return BALLOON_THEMES[theme].palettes[color] ?? BALLOON_PALETTES[color];
}

export const DIFFICULTY_PRESETS: Record<
  DifficultyId,
  { label: string; speedMult: number; bombMult: number; livesBonus: number; scoreMult: number; desc: string }
> = {
  easy: {
    label: 'Easy',
    speedMult: 0.82,
    bombMult: 0.6,
    livesBonus: 1,
    scoreMult: 1.0,
    desc: 'Relaxed speed, 4 lives, fewer bombs',
  },
  normal: {
    label: 'Normal',
    speedMult: 1.0,
    bombMult: 1.0,
    livesBonus: 0,
    scoreMult: 1.0,
    desc: 'Balanced speed, 3 lives',
  },
  hard: {
    label: 'Hard',
    speedMult: 1.24,
    bombMult: 1.35,
    livesBonus: 0,
    scoreMult: 1.25,
    desc: 'Faster balloons, more bombs, +25% pts',
  },
};

export interface SkyTheme {
  top: string;
  mid: string;
  bottom: string;
  sunCore: string;
  sunGlow: string;
  hillBack: string;
  hillFront: string;
  cloudTint: string;
}

export interface LevelConfig {
  level: number;
  name: string;
  targetScore: number;
  duration: number;
  spawnIntervalMin: number;
  spawnIntervalMax: number;
  speedMin: number;
  speedMax: number;
  maxOnScreen: number;
  goldenChance: number;
  bombChance: number;
  smallChance: number;
  largeChance: number;
  swayStrength: number;
  lives: number;
  sky: SkyTheme;
}

export interface GameSettings {
  musicMuted: boolean;
  sfxMuted: boolean;
  musicVolume: number; // 0..1
  sfxVolume: number; // 0..1
  reducedMotion: boolean;
  showCrosshair: boolean;
  difficulty: DifficultyId;
  balloonTheme: BalloonThemeId;
  customBalloonColors: BalloonColor[];
  skyStage: SkyStageId;
  unlockAllStages: boolean;
}

export interface SavedProgress {
  highScore: number;
  dailyHighScore: number;
  dailyDate: string; // YYYY-MM-DD local date
  unlockedLevel: number; // 1..20
  currentLevel: number; // 1..20
  levelStars: Record<number, number>; // 1..3
  levelBestScores: Record<number, number>;
  totalPopped: number;
}

export interface HudSnapshot {
  level: number;
  levelName: string;
  score: number;
  targetScore: number;
  timeLeft: number;
  duration: number;
  lives: number;
  maxLives: number;
  combo: number;
  maxCombo: number;
  escaped: number;
  escapeLimit: number;
  popped: number;
  goldenPopped: number;
  bombsHit: number;
  shotsFired: number;
  shotsHit: number;
  highScore: number;
  dailyHighScore: number;
}

export interface RoundSummary {
  won: boolean;
  reason?: 'time' | 'lives';
  level: number;
  levelName: string;
  score: number;
  timeBonus: number;
  finalScore: number;
  targetScore: number;
  stars: number;
  isNewHighScore: boolean;
  isNewDailyHigh: boolean;
  popped: number;
  goldenPopped: number;
  bombsHit: number;
  maxCombo: number;
  accuracy: number;
  timeLeft: number;
  hasNextLevel: boolean;
}
