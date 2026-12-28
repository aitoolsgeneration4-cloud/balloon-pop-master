import { ALL_BALLOON_COLORS, BALLOON_COLOR_LIST, BalloonColor, BalloonThemeId, DifficultyId, GameSettings, SavedProgress, SkyStageId } from './types';

const PROGRESS_KEY = 'balloon_pop_master_progress_v1';
const SETTINGS_KEY = 'balloon_pop_master_settings_v1';

export function getTodayKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getDefaultProgress(): SavedProgress {
  return {
    highScore: 0,
    dailyHighScore: 0,
    dailyDate: getTodayKey(),
    unlockedLevel: 1,
    currentLevel: 1,
    levelStars: {},
    levelBestScores: {},
    totalPopped: 0,
  };
}

export function getDefaultSettings(): GameSettings {
  const prefersReduced =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  return {
    musicMuted: false,
    sfxMuted: false,
    musicVolume: 0.45,
    sfxVolume: 0.75,
    reducedMotion: !!prefersReduced,
    showCrosshair: true,
    difficulty: 'normal',
    balloonTheme: 'classic',
    customBalloonColors: [...BALLOON_COLOR_LIST],
    skyStage: 'auto',
    unlockAllStages: false,
  };
}

export function loadProgress(): SavedProgress {
  const fallback = getDefaultProgress();
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<SavedProgress>;
    const today = getTodayKey();
    const isSameDay = parsed.dailyDate === today;

    return {
      highScore: typeof parsed.highScore === 'number' ? Math.max(0, parsed.highScore) : 0,
      dailyHighScore:
        isSameDay && typeof parsed.dailyHighScore === 'number'
          ? Math.max(0, parsed.dailyHighScore)
          : 0,
      dailyDate: today,
      unlockedLevel:
        typeof parsed.unlockedLevel === 'number'
          ? Math.min(20, Math.max(1, Math.floor(parsed.unlockedLevel)))
          : 1,
      currentLevel:
        typeof parsed.currentLevel === 'number'
          ? Math.min(20, Math.max(1, Math.floor(parsed.currentLevel)))
          : 1,
      levelStars: parsed.levelStars && typeof parsed.levelStars === 'object' ? parsed.levelStars : {},
      levelBestScores:
        parsed.levelBestScores && typeof parsed.levelBestScores === 'object'
          ? parsed.levelBestScores
          : {},
      totalPopped: typeof parsed.totalPopped === 'number' ? Math.max(0, parsed.totalPopped) : 0,
    };
  } catch {
    return fallback;
  }
}

export function saveProgress(progress: SavedProgress): void {
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota or private browsing errors gracefully
  }
}

export function loadSettings(): GameSettings {
  const fallback = getDefaultSettings();
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
    const validThemes: BalloonThemeId[] = ['classic', 'pastel', 'neon', 'tropical', 'custom'];
    const validDiffs: DifficultyId[] = ['easy', 'normal', 'hard'];
    const validStages: SkyStageId[] = ['auto', 'meadow', 'lagoon', 'breeze', 'golden', 'coral', 'sunset'];
    const customColors = Array.isArray(parsed.customBalloonColors)
      ? parsed.customBalloonColors.filter((c): c is BalloonColor => ALL_BALLOON_COLORS.includes(c))
      : [];

    return {
      musicMuted: typeof parsed.musicMuted === 'boolean' ? parsed.musicMuted : fallback.musicMuted,
      sfxMuted: typeof parsed.sfxMuted === 'boolean' ? parsed.sfxMuted : fallback.sfxMuted,
      musicVolume:
        typeof parsed.musicVolume === 'number'
          ? Math.min(1, Math.max(0, parsed.musicVolume))
          : fallback.musicVolume,
      sfxVolume:
        typeof parsed.sfxVolume === 'number'
          ? Math.min(1, Math.max(0, parsed.sfxVolume))
          : fallback.sfxVolume,
      reducedMotion:
        typeof parsed.reducedMotion === 'boolean' ? parsed.reducedMotion : fallback.reducedMotion,
      showCrosshair:
        typeof parsed.showCrosshair === 'boolean' ? parsed.showCrosshair : fallback.showCrosshair,
      difficulty:
        parsed.difficulty && validDiffs.includes(parsed.difficulty)
          ? parsed.difficulty
          : fallback.difficulty,
      balloonTheme:
        parsed.balloonTheme && validThemes.includes(parsed.balloonTheme)
          ? parsed.balloonTheme
          : fallback.balloonTheme,
      customBalloonColors: customColors.length > 0 ? customColors : fallback.customBalloonColors,
      skyStage:
        parsed.skyStage && validStages.includes(parsed.skyStage)
          ? parsed.skyStage
          : fallback.skyStage,
      unlockAllStages:
        typeof parsed.unlockAllStages === 'boolean'
          ? parsed.unlockAllStages
          : fallback.unlockAllStages,
    };
  } catch {
    return fallback;
  }
}

export function saveSettings(settings: GameSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage errors gracefully
  }
}

export function resetAllProgress(): SavedProgress {
  const fresh = getDefaultProgress();
  saveProgress(fresh);
  return fresh;
}
