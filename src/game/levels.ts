import { LevelConfig, SkyStageId, SkyTheme } from './types';

export interface SkyStageOption {
  id: Exclude<SkyStageId, 'auto'>;
  label: string;
  theme: SkyTheme;
}

export const SKY_STAGE_OPTIONS: SkyStageOption[] = [
  {
    id: 'meadow',
    label: 'Sunny Meadow',
    theme: {
      top: '#0284C7',
      mid: '#38BDF8',
      bottom: '#BAE6FD',
      sunCore: '#FFFBEB',
      sunGlow: 'rgba(254, 240, 138, 0.72)',
      hillBack: '#4ADE80',
      hillFront: '#22C55E',
      cloudTint: '#FFFFFF',
    },
  },
  {
    id: 'lagoon',
    label: 'Crisp Lagoon',
    theme: {
      top: '#0369A1',
      mid: '#22D3EE',
      bottom: '#CFFAFE',
      sunCore: '#FEFCE8',
      sunGlow: 'rgba(253, 224, 71, 0.68)',
      hillBack: '#34D399',
      hillFront: '#10B981',
      cloudTint: '#F8FAFC',
    },
  },
  {
    id: 'breeze',
    label: 'Warm Breeze',
    theme: {
      top: '#1D4ED8',
      mid: '#60A5FA',
      bottom: '#FEF3C7',
      sunCore: '#FFFBEB',
      sunGlow: 'rgba(253, 230, 138, 0.78)',
      hillBack: '#65A30D',
      hillFront: '#4D7C0F',
      cloudTint: '#FFFDF5',
    },
  },
  {
    id: 'golden',
    label: 'Golden Hour',
    theme: {
      top: '#0EA5E9',
      mid: '#7DD3FC',
      bottom: '#FDE68A',
      sunCore: '#FFFFFF',
      sunGlow: 'rgba(251, 191, 36, 0.75)',
      hillBack: '#84CC16',
      hillFront: '#16A34A',
      cloudTint: '#FFFBEB',
    },
  },
  {
    id: 'coral',
    label: 'Tropical Coral',
    theme: {
      top: '#0284C7',
      mid: '#38BDF8',
      bottom: '#FED7AA',
      sunCore: '#FFF7ED',
      sunGlow: 'rgba(253, 186, 116, 0.75)',
      hillBack: '#2DD4BF',
      hillFront: '#0D9488',
      cloudTint: '#FFF7ED',
    },
  },
  {
    id: 'sunset',
    label: 'Sunset Carnival',
    theme: {
      top: '#7C3AED',
      mid: '#EC4899',
      bottom: '#FDE68A',
      sunCore: '#FFFBEB',
      sunGlow: 'rgba(251, 146, 60, 0.8)',
      hillBack: '#15803D',
      hillFront: '#14532D',
      cloudTint: '#FFE4E6',
    },
  },
];

const SKY_THEMES: SkyTheme[] = SKY_STAGE_OPTIONS.map((o) => o.theme);

export function getSkyThemeForStage(stage: SkyStageId, levelNumber: number): SkyTheme {
  if (stage !== 'auto') {
    const found = SKY_STAGE_OPTIONS.find((o) => o.id === stage);
    if (found) return found.theme;
  }
  return getLevelConfig(levelNumber).sky;
}

const LEVEL_NAMES = [
  'Sunny Meadow',
  'Cloud Hopper',
  'Breeze Valley',
  'Skyward Drift',
  'Golden Burst',
  'Rainbow Ridge',
  'Windmill Heights',
  'Pop Parade',
  'Zephyr Rise',
  'Halfway Summit',
  'Coral Horizon',
  'Sparkle Storm',
  'High Altitude',
  'Jetstream Dash',
  'Bomb Dodge',
  'Sunset Carnival',
  'Rapid Ascent',
  'Starlight Rush',
  'Sky Master',
  'Grand Finale',
];

export const LEVELS: LevelConfig[] = Array.from({ length: 20 }, (_, i) => {
  const level = i + 1;
  const t = i / 19; // 0.0 -> 1.0

  // Smooth progressive challenge curve tuned to be genuinely fun & winnable in 60s
  const targetScore = Math.round(140 + i * 55 + Math.pow(i, 1.35) * 14);
  const spawnIntervalMin = Math.max(0.28, 0.88 - t * 0.56);
  const spawnIntervalMax = Math.max(0.52, 1.38 - t * 0.8);
  const speedMin = 68 + t * 115;
  const speedMax = 115 + t * 195;
  const maxOnScreen = Math.min(20, 8 + Math.floor(i * 0.65));
  const bombChance = i === 0 ? 0.06 : Math.min(0.26, 0.08 + t * 0.18);
  const goldenChance = Math.max(0.08, 0.14 - t * 0.04);
  const smallChance = Math.min(0.45, 0.18 + t * 0.27);
  const largeChance = Math.max(0.15, 0.34 - t * 0.19);
  const swayStrength = 14 + t * 32;

  return {
    level,
    name: LEVEL_NAMES[i],
    targetScore,
    duration: 60,
    spawnIntervalMin,
    spawnIntervalMax,
    speedMin,
    speedMax,
    maxOnScreen,
    goldenChance,
    bombChance,
    smallChance,
    largeChance,
    swayStrength,
    lives: 3,
    sky: SKY_THEMES[Math.floor((i / 20) * SKY_THEMES.length) % SKY_THEMES.length],
  };
});

export function getLevelConfig(levelNumber: number): LevelConfig {
  const idx = Math.min(LEVELS.length - 1, Math.max(0, Math.floor(levelNumber) - 1));
  return LEVELS[idx];
}
