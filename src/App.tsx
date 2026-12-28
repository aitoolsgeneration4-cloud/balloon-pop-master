import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Clock,
  Grid2x2,
  Heart,
  HelpCircle,
  Palette,
  Pause,
  Play,
  Settings,
  Trophy,
  Volume2,
  VolumeX,
  WifiOff,
} from 'lucide-react';
import { BalloonGameEngine } from './game/engine';
import { getLevelConfig } from './game/levels';
import { soundEngine } from './game/sound';
import {
  loadProgress,
  loadSettings,
  resetAllProgress,
  saveProgress,
  saveSettings,
} from './game/storage';
import {
  GameScreen,
  GameSettings,
  HudSnapshot,
  RoundSummary,
  SavedProgress,
} from './game/types';
import { BalloonIcon } from './components/BalloonIcon';
import {
  GameOverModal,
  HowToPlayModal,
  LevelCompleteModal,
  LevelSelectModal,
  PauseModal,
  SettingsModal,
  SettingsTab,
} from './components/GameModals';
import { PWAInstallButton } from './components/PWAInstallButton';
import { useOnlineStatus } from './hooks/useOnlineStatus';

const INITIAL_HUD: HudSnapshot = {
  level: 1,
  levelName: 'Sunny Meadow',
  score: 0,
  targetScore: 140,
  timeLeft: 60,
  duration: 60,
  lives: 3,
  maxLives: 3,
  combo: 0,
  maxCombo: 0,
  escaped: 0,
  escapeLimit: 5,
  popped: 0,
  goldenPopped: 0,
  bombsHit: 0,
  shotsFired: 0,
  shotsHit: 0,
  highScore: 0,
  dailyHighScore: 0,
};

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<BalloonGameEngine | null>(null);

  const [screen, setScreen] = useState<GameScreen>('LOADING');
  const [loadPct, setLoadPct] = useState(12);
  const [progress, setProgress] = useState<SavedProgress>(() => loadProgress());
  const [settings, setSettings] = useState<GameSettings>(() => loadSettings());
  const [hud, setHud] = useState<HudSnapshot>(() => {
    const p = loadProgress();
    const cfg = getLevelConfig(p.currentLevel);
    return {
      ...INITIAL_HUD,
      level: cfg.level,
      levelName: cfg.name,
      targetScore: cfg.targetScore,
      highScore: p.highScore,
      dailyHighScore: p.dailyHighScore,
    };
  });
  const [summary, setSummary] = useState<RoundSummary | null>(null);

  // Overlay modals
  const [showHowToPlay, setShowHowToPlay] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [settingsTab, setSettingsTab] = useState<SettingsTab>('general');
  const [showLevels, setShowLevels] = useState(false);

  const openSettings = useCallback((tab: SettingsTab = 'general') => {
    soundEngine.unlock();
    soundEngine.playClick();
    setShowLevels(false);
    setShowHowToPlay(false);
    setSettingsTab(tab);
    setShowSettings(true);
  }, []);

  const isOnline = useOnlineStatus();

  const progressRef = useRef(progress);
  progressRef.current = progress;

  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  const screenRef = useRef(screen);
  screenRef.current = screen;

  // Keep sound engine synced with settings
  useEffect(() => {
    soundEngine.updateSettings(settings);
    engineRef.current?.updateSettings(settings);
    saveSettings(settings);
  }, [settings]);

  // Smooth loading progress bar -> reveal live animated Main Menu
  useEffect(() => {
    const start = performance.now();
    const duration = 850;
    let raf = 0;

    const tick = (now: number) => {
      const pct = Math.min(100, Math.round(((now - start) / duration) * 100));
      setLoadPct(pct);
      if (pct < 100) {
        raf = requestAnimationFrame(tick);
      } else {
        window.setTimeout(() => {
          setScreen('MENU');
        }, 140);
      }
    };
    raf = requestAnimationFrame(tick);

    return () => cancelAnimationFrame(raf);
  }, []);

  const handleRoundEnd = useCallback((result: RoundSummary) => {
    setSummary(result);

    setProgress((prev) => {
      const nextHigh = Math.max(prev.highScore, result.finalScore);
      const nextDaily = Math.max(prev.dailyHighScore, result.finalScore);
      const nextUnlocked = result.won
        ? Math.min(20, Math.max(prev.unlockedLevel, result.level + 1))
        : prev.unlockedLevel;
      const nextLevel = result.won && result.hasNextLevel ? result.level + 1 : result.level;
      const prevStars = prev.levelStars[result.level] || 0;
      const prevBest = prev.levelBestScores[result.level] || 0;

      const updated: SavedProgress = {
        ...prev,
        highScore: nextHigh,
        dailyHighScore: nextDaily,
        unlockedLevel: nextUnlocked,
        currentLevel: nextLevel,
        levelStars: result.won
          ? { ...prev.levelStars, [result.level]: Math.max(prevStars, result.stars) }
          : prev.levelStars,
        levelBestScores: {
          ...prev.levelBestScores,
          [result.level]: Math.max(prevBest, result.finalScore),
        },
        totalPopped: prev.totalPopped + result.popped,
      };
      saveProgress(updated);
      engineRef.current?.updateHighScores(updated.highScore, updated.dailyHighScore);
      return updated;
    });

    setScreen(result.won ? 'LEVEL_COMPLETE' : 'GAME_OVER');
  }, []);

  // Initialize Canvas Game Engine once
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const engine = new BalloonGameEngine(
      canvas,
      settingsRef.current,
      {
        onHudUpdate: (snapshot) => setHud(snapshot),
        onRoundEnd: handleRoundEnd,
      },
      progressRef.current.highScore,
      progressRef.current.dailyHighScore
    );
    engineRef.current = engine;

    return () => {
      engine.destroy();
      engineRef.current = null;
      soundEngine.setMusicActive(false);
    };
  }, [handleRoundEnd]);

  // Global keyboard shortcuts (P/Escape to pause/resume, M to mute music)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'KeyM') {
        setSettings((prev) => ({ ...prev, musicMuted: !prev.musicMuted }));
        return;
      }

      if (e.code === 'KeyP' || e.code === 'Escape') {
        if (showSettings) {
          setShowSettings(false);
          return;
        }
        if (showHowToPlay) {
          setShowHowToPlay(false);
          return;
        }
        if (showLevels) {
          setShowLevels(false);
          return;
        }

        if (screenRef.current === 'PLAYING') {
          engineRef.current?.pause();
          setScreen('PAUSED');
        } else if (screenRef.current === 'PAUSED') {
          engineRef.current?.resume();
          setScreen('PLAYING');
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showSettings, showHowToPlay, showLevels]);

  // Auto-pause gracefully when switching browser tabs
  useEffect(() => {
    const onVisibility = () => {
      if (document.hidden && screenRef.current === 'PLAYING') {
        engineRef.current?.pause();
        setScreen('PAUSED');
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  const startLevel = useCallback((lvl: number) => {
    soundEngine.unlock();
    soundEngine.playClick();
    setShowLevels(false);
    setShowHowToPlay(false);
    setShowSettings(false);
    setSummary(null);
    setProgress((prev) => {
      const next = { ...prev, currentLevel: lvl };
      saveProgress(next);
      return next;
    });
    engineRef.current?.startLevel(lvl);
    setScreen('PLAYING');
  }, []);

  const handlePause = useCallback(() => {
    soundEngine.playClick();
    engineRef.current?.pause();
    setScreen('PAUSED');
  }, []);

  const handleResume = useCallback(() => {
    soundEngine.playClick();
    setShowSettings(false);
    engineRef.current?.resume();
    setScreen('PLAYING');
  }, []);

  const handleReturnToMenu = useCallback(() => {
    soundEngine.playClick();
    setShowSettings(false);
    setShowHowToPlay(false);
    setShowLevels(false);
    setSummary(null);
    engineRef.current?.setAmbientMode(progressRef.current.currentLevel);
    soundEngine.setMusicActive(false);
    setScreen('MENU');
  }, []);

  const handleResetProgress = useCallback(() => {
    const fresh = resetAllProgress();
    setProgress(fresh);
    engineRef.current?.updateHighScores(0, 0);
    setHud((prev) => ({
      ...prev,
      highScore: 0,
      dailyHighScore: 0,
    }));
  }, []);

  const targetPct = Math.min(100, Math.round((hud.score / Math.max(1, hud.targetScore)) * 100));
  const timerUrgent = hud.timeLeft <= 10 && screen === 'PLAYING';
  const hideSystemCursor = screen === 'PLAYING' && settings.showCrosshair;

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#0EA5E9]">
      {/* Persistent Full-Viewport 3D-Style Game Canvas */}
      <canvas
        ref={canvasRef}
        className={`game-canvas block h-full w-full ${hideSystemCursor ? 'md:cursor-none' : 'cursor-pointer'}`}
      />

      {/* ---------------- Loading Screen ---------------- */}
      {screen === 'LOADING' && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-gradient-to-b from-sky-600 via-sky-400 to-sky-200 p-6 text-center">
          <div className="animate-float-slow relative mb-5">
            <img
              src="./pwa-192x192.png"
              alt="Balloon Pop Master icon"
              className="h-28 w-28 rounded-[28%] shadow-[0_14px_30px_rgba(12,74,110,0.38)] ring-4 ring-white/80"
            />
          </div>
          <h1 className="font-display text-4xl font-bold tracking-tight text-white title-shadow sm:text-5xl">
            Balloon Pop Master
          </h1>
          <p className="mt-2 text-sm font-bold text-sky-50 hud-text-shadow">
            Preparing sunny skies &amp; balloons...
          </p>
          <div className="mt-7 h-4 w-64 overflow-hidden rounded-full bg-sky-900/30 p-0.5 ring-2 ring-white/60">
            <div
              className="h-full rounded-full bg-gradient-to-r from-amber-300 via-yellow-300 to-amber-400 transition-[width] duration-100"
              style={{ width: `${loadPct}%` }}
            />
          </div>
          <span className="mt-2 text-xs font-extrabold text-white/95 tabular-nums">
            {loadPct}%
          </span>
        </div>
      )}

      {/* ---------------- Main Menu Overlay ---------------- */}
      {screen === 'MENU' && (
        <div className="pointer-events-none fixed inset-0 z-20 flex flex-col items-center justify-between px-4 py-6 sm:py-9">
          {/* Top Quiet Score Bar */}
          <div className="pointer-events-auto flex w-full max-w-2xl items-center justify-between gap-4">
            <div className="flex items-center gap-3 text-xs font-extrabold text-white hud-text-shadow tabular-nums sm:text-sm">
              <span className="inline-flex items-center gap-1.5">
                <Trophy className="h-4 w-4 text-amber-300" />
                Best {progress.highScore.toLocaleString()}
              </span>
              <span aria-hidden="true" className="opacity-65">·</span>
              <span>Today {progress.dailyHighScore.toLocaleString()}</span>
            </div>

            <div className="flex items-center gap-2">
              <PWAInstallButton compact />
              <button
                type="button"
                aria-label={settings.musicMuted ? 'Unmute audio' : 'Mute audio'}
                onClick={() => {
                  soundEngine.unlock();
                  setSettings((prev) => ({
                    ...prev,
                    musicMuted: !prev.musicMuted,
                    sfxMuted: !prev.musicMuted,
                  }));
                }}
                className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/88 text-sky-800 shadow-md hover:bg-white active:scale-95 transition cursor-pointer"
              >
                {settings.musicMuted && settings.sfxMuted ? (
                  <VolumeX className="h-5 w-5" />
                ) : (
                  <Volume2 className="h-5 w-5" />
                )}
              </button>
            </div>
          </div>

          {/* Center Title & Actions */}
          <div className="flex w-full max-w-md flex-col items-center text-center">
            <div className="animate-float-slow mb-3 flex items-center justify-center gap-1">
              <BalloonIcon variant="red" theme={settings.balloonTheme} className="h-14 w-11 -rotate-12 drop-shadow-md" />
              <BalloonIcon variant="golden" className="h-16 w-13 -mt-3 drop-shadow-lg" />
              <BalloonIcon variant="blue" theme={settings.balloonTheme} className="h-14 w-11 rotate-12 drop-shadow-md" />
            </div>

            <h1 className="font-display text-5xl font-bold leading-[0.98] tracking-tight text-white title-shadow sm:text-6xl text-balance">
              Balloon Pop
              <span className="block text-amber-300 title-shadow-gold">Master</span>
            </h1>

            <p className="mt-3 text-sm font-bold text-white/95 hud-text-shadow sm:text-base">
              Stage {progress.currentLevel} · {getLevelConfig(progress.currentLevel).name}
            </p>

            {/* Primary CTA */}
            <div className="pointer-events-auto mt-7 flex w-full max-w-[330px] flex-col gap-3">
              <button
                type="button"
                onClick={() => startLevel(progress.currentLevel)}
                className="flex min-h-[58px] w-full items-center justify-center gap-2.5 rounded-3xl bg-gradient-to-b from-emerald-400 to-emerald-500 px-8 py-3.5 font-display text-2xl font-bold text-white shadow-[0_6px_0_#15803D,0_14px_28px_rgba(21,128,61,0.38)] hover:brightness-105 active:translate-y-1 active:shadow-[0_2px_0_#15803D] transition whitespace-nowrap cursor-pointer"
              >
                <Play className="h-6 w-6 fill-current" />
                Play Now
              </button>

              <div className="grid grid-cols-4 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.unlock();
                    soundEngine.playClick();
                    setShowLevels(true);
                  }}
                  className="flex min-h-[50px] flex-col items-center justify-center gap-0.5 rounded-2xl bg-white/92 px-1.5 py-2 text-[11px] font-extrabold text-sky-900 shadow-[0_4px_0_rgba(12,74,110,0.2)] hover:bg-white active:translate-y-0.5 transition cursor-pointer"
                >
                  <Grid2x2 className="h-4 w-4 text-sky-600" />
                  Stages
                </button>
                <button
                  type="button"
                  onClick={() => openSettings('balloons')}
                  className="flex min-h-[50px] flex-col items-center justify-center gap-0.5 rounded-2xl bg-white/92 px-1.5 py-2 text-[11px] font-extrabold text-sky-900 shadow-[0_4px_0_rgba(12,74,110,0.2)] hover:bg-white active:translate-y-0.5 transition cursor-pointer"
                >
                  <Palette className="h-4 w-4 text-pink-500" />
                  Colors
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.unlock();
                    soundEngine.playClick();
                    setShowHowToPlay(true);
                  }}
                  className="flex min-h-[50px] flex-col items-center justify-center gap-0.5 rounded-2xl bg-white/92 px-1.5 py-2 text-[11px] font-extrabold text-sky-900 shadow-[0_4px_0_rgba(12,74,110,0.2)] hover:bg-white active:translate-y-0.5 transition cursor-pointer"
                >
                  <HelpCircle className="h-4 w-4 text-amber-500" />
                  Rules
                </button>
                <button
                  type="button"
                  onClick={() => openSettings('general')}
                  className="flex min-h-[50px] flex-col items-center justify-center gap-0.5 rounded-2xl bg-white/92 px-1.5 py-2 text-[11px] font-extrabold text-sky-900 shadow-[0_4px_0_rgba(12,74,110,0.2)] hover:bg-white active:translate-y-0.5 transition cursor-pointer"
                >
                  <Settings className="h-4 w-4 text-slate-600" />
                  Settings
                </button>
              </div>
            </div>
          </div>

          {/* Quiet Tip Footer */}
          <p className="text-xs font-bold text-white/90 hud-text-shadow">
            Tap or click balloons to pop · Avoid bombs · 20 levels
          </p>
        </div>
      )}

      {/* ---------------- Active Gameplay HUD ---------------- */}
      {(screen === 'PLAYING' || screen === 'PAUSED') && (
        <header className="pointer-events-none fixed inset-x-0 top-0 z-20 px-3 pt-3 sm:px-5 sm:pt-4">
          <div className="mx-auto flex max-w-5xl items-center justify-between gap-2 sm:gap-4">
            {/* Left: Level + Score + Progress */}
            <div className="flex min-w-0 items-center gap-2.5 rounded-2xl bg-white/88 px-3 py-2 text-slate-900 shadow-lg backdrop-blur-xs sm:px-4">
              <div className="flex flex-col leading-tight">
                <span className="text-[11px] font-extrabold tracking-wide text-sky-700 uppercase whitespace-nowrap">
                  Lvl {hud.level}
                </span>
                <span className="font-display text-lg font-bold text-slate-900 tabular-nums sm:text-xl">
                  {hud.score.toLocaleString()}
                </span>
              </div>
              <div className="hidden w-24 flex-col gap-1 sm:flex md:w-32">
                <div className="flex items-center justify-between text-[11px] font-extrabold text-slate-500 tabular-nums">
                  <span>Goal</span>
                  <span>{hud.targetScore.toLocaleString()}</span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-sky-500 to-emerald-400 transition-[width] duration-150"
                    style={{ width: `${targetPct}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Center: Timer + Optional Combo */}
            <div className="flex flex-col items-center">
              <div
                className={`flex items-center gap-1.5 rounded-2xl px-3.5 py-2 shadow-lg transition-colors sm:px-4 ${
                  timerUrgent
                    ? 'bg-rose-500 text-white'
                    : 'bg-white/90 text-slate-900 backdrop-blur-xs'
                }`}
              >
                <Clock className={`h-4 w-4 sm:h-5 sm:w-5 ${timerUrgent ? 'text-white' : 'text-sky-600'}`} />
                <span className="font-display text-xl font-bold leading-none tabular-nums sm:text-2xl">
                  {hud.timeLeft}s
                </span>
              </div>
              {hud.combo >= 2 && (
                <span className="mt-1 font-display text-xs font-bold tracking-wide text-amber-300 hud-text-shadow">
                  {hud.combo}x Combo
                </span>
              )}
            </div>

            {/* Right: Lives + Mute + Pause */}
            <div className="pointer-events-auto flex items-center gap-2">
              <div className="flex flex-col items-end rounded-2xl bg-white/88 px-2.5 py-2 shadow-lg backdrop-blur-xs sm:px-3">
                <div className="flex items-center gap-0.5 sm:gap-1" aria-label={`${hud.lives} lives remaining`}>
                  {Array.from({ length: hud.maxLives }).map((_, i) => (
                    <Heart
                      key={i}
                      className={`h-4 w-4 sm:h-5 sm:w-5 transition-transform ${
                        i < hud.lives
                          ? 'fill-rose-500 text-rose-600 scale-100'
                          : 'fill-slate-200 text-slate-300 scale-90'
                      }`}
                    />
                  ))}
                </div>
                {hud.escaped > 0 && (
                  <span className="mt-0.5 text-[10px] font-extrabold text-rose-600 leading-none tabular-nums">
                    Esc {hud.escaped}/{hud.escapeLimit}
                  </span>
                )}
              </div>

              <button
                type="button"
                aria-label={settings.musicMuted ? 'Unmute music' : 'Mute music'}
                onClick={() =>
                  setSettings((prev) => ({ ...prev, musicMuted: !prev.musicMuted }))
                }
                className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/90 text-sky-800 shadow-lg hover:bg-white active:scale-95 transition cursor-pointer"
              >
                {settings.musicMuted ? (
                  <VolumeX className="h-5 w-5" />
                ) : (
                  <Volume2 className="h-5 w-5" />
                )}
              </button>

              <button
                type="button"
                aria-label={screen === 'PAUSED' ? 'Resume game' : 'Pause game'}
                onClick={screen === 'PAUSED' ? handleResume : handlePause}
                className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/90 text-sky-900 shadow-lg hover:bg-white active:scale-95 transition cursor-pointer"
              >
                {screen === 'PAUSED' ? (
                  <Play className="h-5 w-5 fill-current" />
                ) : (
                  <Pause className="h-5 w-5 fill-current" />
                )}
              </button>
            </div>
          </div>

          {/* Mobile subtle goal bar right under HUD */}
          <div className="mx-auto mt-1.5 flex max-w-xs items-center gap-2 sm:hidden">
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/40">
              <div
                className="h-full rounded-full bg-amber-300 transition-[width] duration-150"
                style={{ width: `${targetPct}%` }}
              />
            </div>
            <span className="text-[10px] font-extrabold text-white hud-text-shadow tabular-nums">
              {hud.targetScore}
            </span>
          </div>
        </header>
      )}

      {/* ---------------- Modals ---------------- */}
      {screen === 'PAUSED' && !showSettings && !showLevels && (
        <PauseModal
          level={hud.level}
          levelName={hud.levelName}
          score={hud.score}
          targetScore={hud.targetScore}
          musicMuted={settings.musicMuted}
          sfxMuted={settings.sfxMuted}
          onResume={handleResume}
          onRestart={() => startLevel(hud.level)}
          onOpenSettings={(tab = 'general') => openSettings(tab)}
          onOpenStages={() => {
            soundEngine.playClick();
            setShowLevels(true);
          }}
          onMainMenu={handleReturnToMenu}
          onToggleMusic={() =>
            setSettings((prev) => ({ ...prev, musicMuted: !prev.musicMuted }))
          }
          onToggleSfx={() =>
            setSettings((prev) => ({ ...prev, sfxMuted: !prev.sfxMuted }))
          }
        />
      )}

      {screen === 'LEVEL_COMPLETE' && summary && (
        <LevelCompleteModal
          summary={summary}
          onNextLevel={() => startLevel(summary.level + 1)}
          onReplay={() => startLevel(summary.level)}
          onMainMenu={handleReturnToMenu}
        />
      )}

      {screen === 'GAME_OVER' && summary && (
        <GameOverModal
          summary={summary}
          highScore={progress.highScore}
          dailyHighScore={progress.dailyHighScore}
          onRestart={() => startLevel(summary.level)}
          onMainMenu={handleReturnToMenu}
        />
      )}

      {showHowToPlay && (
        <HowToPlayModal
          theme={settings.balloonTheme}
          onClose={() => {
            soundEngine.playClick();
            setShowHowToPlay(false);
          }}
        />
      )}

      {showSettings && (
        <SettingsModal
          settings={settings}
          initialTab={settingsTab}
          onChange={setSettings}
          onOpenStageSelect={() => {
            soundEngine.playClick();
            setShowSettings(false);
            setShowLevels(true);
          }}
          onResetProgress={handleResetProgress}
          onClose={() => {
            soundEngine.playClick();
            setShowSettings(false);
          }}
        />
      )}

      {showLevels && (
        <LevelSelectModal
          progress={progress}
          unlockAllStages={settings.unlockAllStages}
          onToggleUnlockAll={() =>
            setSettings((prev) => ({ ...prev, unlockAllStages: !prev.unlockAllStages }))
          }
          onSelectLevel={(lvl) => startLevel(lvl)}
          onOpenSkySettings={() => openSettings('stages')}
          onClose={() => {
            soundEngine.playClick();
            setShowLevels(false);
          }}
        />
      )}

      {/* ---------------- Offline Mode Toast ---------------- */}
      {!isOnline && (
        <div className="pointer-events-none fixed bottom-3 left-3 z-50 flex items-center gap-2 rounded-xl bg-amber-500 px-3 py-1.5 text-xs font-extrabold text-white shadow-lg">
          <WifiOff className="h-3.5 w-3.5" />
          Offline Mode — Playing from cache
        </div>
      )}
    </div>
  );
}
