import React, { useState } from 'react';
import {
  ArrowRight,
  Award,
  Check,
  CloudSun,
  Home,
  Lock,
  Music,
  Palette,
  Play,
  RotateCcw,
  Sliders,
  Star,
  Trash2,
  Trophy,
  Unlock,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { LEVELS, SKY_STAGE_OPTIONS } from '../game/levels';
import {
  ALL_BALLOON_COLORS,
  BALLOON_PALETTES,
  BALLOON_THEMES,
  BalloonColor,
  BalloonThemeId,
  DIFFICULTY_PRESETS,
  DifficultyId,
  GameSettings,
  RoundSummary,
  SavedProgress,
  SkyStageId,
  getActiveBalloonPalette,
} from '../game/types';
import { BalloonIcon } from './BalloonIcon';
import { PWAInstallButton } from './PWAInstallButton';

export type SettingsTab = 'general' | 'balloons' | 'stages';

interface ModalBackdropProps {
  children: React.ReactNode;
  onBackdropClick?: () => void;
}

const ModalBackdrop: React.FC<ModalBackdropProps> = ({ children, onBackdropClick }) => (
  <div
    className="fixed inset-0 z-40 flex items-center justify-center bg-sky-950/45 p-4 backdrop-blur-xs"
    onClick={(e) => {
      if (e.target === e.currentTarget && onBackdropClick) onBackdropClick();
    }}
  >
    <div className="animate-pop-in relative max-h-[90vh] w-full max-w-md overflow-y-auto rounded-[28px] bg-white p-6 text-slate-900 shadow-[0_14px_40px_rgba(12,74,110,0.32)] ring-4 ring-white/80">
      {children}
    </div>
  </div>
);

/* ---------------- Pause Modal ---------------- */
interface PauseModalProps {
  level: number;
  levelName: string;
  score: number;
  targetScore: number;
  musicMuted: boolean;
  sfxMuted: boolean;
  onResume: () => void;
  onRestart: () => void;
  onOpenSettings: (tab?: SettingsTab) => void;
  onOpenStages: () => void;
  onMainMenu: () => void;
  onToggleMusic: () => void;
  onToggleSfx: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  level,
  levelName,
  score,
  targetScore,
  musicMuted,
  sfxMuted,
  onResume,
  onRestart,
  onOpenSettings,
  onOpenStages,
  onMainMenu,
  onToggleMusic,
  onToggleSfx,
}) => (
  <ModalBackdrop onBackdropClick={onResume}>
    <div className="text-center">
      <p className="text-xs font-extrabold tracking-wide text-sky-600 uppercase">
        Stage {level} · {levelName}
      </p>
      <h2 className="mt-1 font-display text-3xl font-bold text-slate-900">Game Paused</h2>
      <p className="mt-2 text-sm font-bold text-slate-600 tabular-nums">
        Score {score.toLocaleString()} / {targetScore.toLocaleString()}
      </p>

      <div className="mt-5 flex justify-center gap-3">
        <button
          type="button"
          onClick={onToggleMusic}
          className={`flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-2xl border-2 px-3 py-2 text-xs font-extrabold transition cursor-pointer ${
            musicMuted
              ? 'border-slate-200 bg-slate-100 text-slate-500'
              : 'border-sky-200 bg-sky-50 text-sky-700'
          }`}
        >
          <Music className="h-4 w-4" />
          Music {musicMuted ? 'Off' : 'On'}
        </button>
        <button
          type="button"
          onClick={onToggleSfx}
          className={`flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-2xl border-2 px-3 py-2 text-xs font-extrabold transition cursor-pointer ${
            sfxMuted
              ? 'border-slate-200 bg-slate-100 text-slate-500'
              : 'border-emerald-200 bg-emerald-50 text-emerald-700'
          }`}
        >
          {sfxMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          SFX {sfxMuted ? 'Off' : 'On'}
        </button>
      </div>

      <div className="mt-5 space-y-2.5">
        <button
          type="button"
          onClick={onResume}
          className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-5 py-3 text-base font-extrabold text-white shadow-[0_4px_0_#15803D] hover:bg-emerald-400 active:translate-y-0.5 active:shadow-[0_2px_0_#15803D] transition cursor-pointer"
        >
          <Play className="h-5 w-5 fill-current" />
          Resume Game
        </button>
        <button
          type="button"
          onClick={onRestart}
          className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-2xl bg-sky-500 px-5 py-2.5 text-sm font-extrabold text-white shadow-[0_4px_0_#0369A1] hover:bg-sky-400 active:translate-y-0.5 active:shadow-[0_2px_0_#0369A1] transition cursor-pointer"
        >
          <RotateCcw className="h-4 w-4" />
          Restart Stage
        </button>
        <div className="grid grid-cols-3 gap-2 pt-1">
          <button
            type="button"
            onClick={() => onOpenSettings('balloons')}
            className="flex min-h-[44px] items-center justify-center gap-1 rounded-2xl bg-pink-50 px-2 py-2.5 text-xs font-extrabold text-pink-700 hover:bg-pink-100 transition cursor-pointer"
          >
            <Palette className="h-3.5 w-3.5" />
            Colors
          </button>
          <button
            type="button"
            onClick={onOpenStages}
            className="flex min-h-[44px] items-center justify-center gap-1 rounded-2xl bg-sky-50 px-2 py-2.5 text-xs font-extrabold text-sky-700 hover:bg-sky-100 transition cursor-pointer"
          >
            <CloudSun className="h-3.5 w-3.5" />
            Stages
          </button>
          <button
            type="button"
            onClick={() => onOpenSettings('general')}
            className="flex min-h-[44px] items-center justify-center gap-1 rounded-2xl bg-slate-100 px-2 py-2.5 text-xs font-extrabold text-slate-700 hover:bg-slate-200 transition cursor-pointer"
          >
            <Sliders className="h-3.5 w-3.5" />
            Settings
          </button>
        </div>
        <button
          type="button"
          onClick={onMainMenu}
          className="flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-2xl bg-slate-100 px-4 py-2 text-xs font-extrabold text-slate-700 hover:bg-slate-200 transition cursor-pointer"
        >
          <Home className="h-4 w-4" />
          Back to Menu
        </button>
      </div>
    </div>
  </ModalBackdrop>
);

/* ---------------- Level Complete Modal ---------------- */
interface LevelCompleteModalProps {
  summary: RoundSummary;
  onNextLevel: () => void;
  onReplay: () => void;
  onMainMenu: () => void;
}

export const LevelCompleteModal: React.FC<LevelCompleteModalProps> = ({
  summary,
  onNextLevel,
  onReplay,
  onMainMenu,
}) => (
  <ModalBackdrop>
    <div className="text-center">
      <div className="mx-auto flex items-center justify-center gap-2">
        {[1, 2, 3].map((idx) => (
          <Star
            key={idx}
            className={`${idx === 2 ? 'h-12 w-12 -mt-2' : 'h-9 w-9'} transition-transform ${
              idx <= summary.stars
                ? 'fill-amber-400 text-amber-500 drop-shadow-[0_3px_0_#B45309]'
                : 'fill-slate-200 text-slate-300'
            }`}
          />
        ))}
      </div>

      <p className="mt-3 text-xs font-extrabold tracking-wide text-emerald-600 uppercase">
        Stage {summary.level} Complete
      </p>
      <h2 className="mt-1 font-display text-3xl font-bold text-slate-900">
        {summary.hasNextLevel ? summary.levelName : 'Grand Champion!'}
      </h2>

      {(summary.isNewHighScore || summary.isNewDailyHigh) && (
        <div className="mt-2 inline-flex items-center gap-1.5 text-xs font-extrabold text-amber-600">
          <Trophy className="h-4 w-4" />
          {summary.isNewHighScore ? 'New All-Time High Score!' : 'New Daily High Score!'}
        </div>
      )}

      <div className="mt-5 grid grid-cols-2 gap-3 text-left">
        <div className="rounded-2xl bg-sky-50 px-4 py-3">
          <div className="text-xs font-bold text-sky-700">Final Score</div>
          <div className="mt-0.5 font-display text-2xl font-bold text-sky-950 tabular-nums">
            {summary.finalScore.toLocaleString()}
          </div>
        </div>
        <div className="rounded-2xl bg-amber-50 px-4 py-3">
          <div className="text-xs font-bold text-amber-700">Time Bonus</div>
          <div className="mt-0.5 font-display text-2xl font-bold text-amber-950 tabular-nums">
            +{summary.timeBonus.toLocaleString()}
          </div>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-center gap-3 text-xs font-bold text-slate-600 tabular-nums">
        <span>Popped {summary.popped}</span>
        <span aria-hidden="true">·</span>
        <span>Best Combo {summary.maxCombo}x</span>
        <span aria-hidden="true">·</span>
        <span>Accuracy {summary.accuracy}%</span>
      </div>

      <div className="mt-6 space-y-2.5">
        <button
          type="button"
          onClick={summary.hasNextLevel ? onNextLevel : onReplay}
          className="flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-5 py-3 text-base font-extrabold text-white shadow-[0_4px_0_#15803D] hover:bg-emerald-400 active:translate-y-0.5 active:shadow-[0_2px_0_#15803D] transition cursor-pointer"
        >
          {summary.hasNextLevel ? (
            <>
              Next Stage
              <ArrowRight className="h-5 w-5" />
            </>
          ) : (
            <>
              Play Stage 20 Again
              <RotateCcw className="h-4 w-4" />
            </>
          )}
        </button>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={onReplay}
            className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-2xl bg-slate-100 px-4 py-2.5 text-sm font-extrabold text-slate-700 hover:bg-slate-200 transition cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" />
            Replay
          </button>
          <button
            type="button"
            onClick={onMainMenu}
            className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-2xl bg-slate-100 px-4 py-2.5 text-sm font-extrabold text-slate-700 hover:bg-slate-200 transition cursor-pointer"
          >
            <Home className="h-4 w-4" />
            Menu
          </button>
        </div>
      </div>
    </div>
  </ModalBackdrop>
);

/* ---------------- Game Over Modal ---------------- */
interface GameOverModalProps {
  summary: RoundSummary;
  highScore: number;
  dailyHighScore: number;
  onRestart: () => void;
  onMainMenu: () => void;
}

export const GameOverModal: React.FC<GameOverModalProps> = ({
  summary,
  highScore,
  dailyHighScore,
  onRestart,
  onMainMenu,
}) => (
  <ModalBackdrop>
    <div className="text-center">
      <p className="text-xs font-extrabold tracking-wide text-rose-600 uppercase">
        {summary.reason === 'lives' ? 'Out of Lives' : "Time's Up"}
      </p>
      <h2 className="mt-1 font-display text-3xl font-bold text-slate-900">Game Over</h2>
      <p className="mt-1 text-sm font-bold text-slate-600 tabular-nums">
        Stage {summary.level} · {summary.levelName} · Goal {summary.targetScore.toLocaleString()}
      </p>

      {(summary.isNewHighScore || summary.isNewDailyHigh) && (
        <div className="mt-3 inline-flex items-center gap-1.5 text-xs font-extrabold text-amber-600">
          <Award className="h-4 w-4" />
          {summary.isNewHighScore ? 'New All-Time Best!' : 'New Daily Best!'}
        </div>
      )}

      <div className="mt-5 grid grid-cols-3 gap-2.5">
        <div className="rounded-2xl bg-slate-50 px-3 py-3">
          <div className="text-[11px] font-bold text-slate-500">Score</div>
          <div className="mt-0.5 font-display text-xl font-bold text-slate-900 tabular-nums">
            {summary.finalScore.toLocaleString()}
          </div>
        </div>
        <div className="rounded-2xl bg-amber-50 px-3 py-3">
          <div className="text-[11px] font-bold text-amber-700">Best</div>
          <div className="mt-0.5 font-display text-xl font-bold text-amber-950 tabular-nums">
            {highScore.toLocaleString()}
          </div>
        </div>
        <div className="rounded-2xl bg-sky-50 px-3 py-3">
          <div className="text-[11px] font-bold text-sky-700">Today</div>
          <div className="mt-0.5 font-display text-xl font-bold text-sky-950 tabular-nums">
            {dailyHighScore.toLocaleString()}
          </div>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-center gap-3 text-xs font-bold text-slate-600 tabular-nums">
        <span>Popped {summary.popped}</span>
        <span aria-hidden="true">·</span>
        <span>Golden {summary.goldenPopped}</span>
        <span aria-hidden="true">·</span>
        <span>Accuracy {summary.accuracy}%</span>
      </div>

      <div className="mt-6 space-y-2.5">
        <button
          type="button"
          onClick={onRestart}
          className="flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl bg-rose-500 px-5 py-3 text-base font-extrabold text-white shadow-[0_4px_0_#BE123C] hover:bg-rose-400 active:translate-y-0.5 active:shadow-[0_2px_0_#BE123C] transition cursor-pointer"
        >
          <RotateCcw className="h-5 w-5" />
          Restart Game
        </button>
        <button
          type="button"
          onClick={onMainMenu}
          className="flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-2xl bg-slate-100 px-4 py-2.5 text-sm font-extrabold text-slate-700 hover:bg-slate-200 transition cursor-pointer"
        >
          <Home className="h-4 w-4" />
          Back to Menu
        </button>
      </div>
    </div>
  </ModalBackdrop>
);

/* ---------------- How to Play Modal ---------------- */
interface HowToPlayModalProps {
  theme: BalloonThemeId;
  onClose: () => void;
}

export const HowToPlayModal: React.FC<HowToPlayModalProps> = ({ theme, onClose }) => (
  <ModalBackdrop onBackdropClick={onClose}>
    <div className="flex items-start justify-between gap-3">
      <h2 className="font-display text-2xl font-bold text-slate-900">How to Play</h2>
      <button
        type="button"
        onClick={onClose}
        aria-label="Close instructions"
        className="rounded-xl p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
      >
        <X className="h-5 w-5" />
      </button>
    </div>

    <div className="mt-4 space-y-3">
      <div className="flex items-center gap-3.5 rounded-2xl bg-sky-50/80 p-3">
        <div className="flex -space-x-4 shrink-0">
          <BalloonIcon variant="red" theme={theme} className="h-12 w-10" />
          <BalloonIcon variant="blue" theme={theme} className="h-12 w-10" />
        </div>
        <div>
          <div className="text-sm font-extrabold text-slate-900">Colorful Balloons</div>
          <p className="text-xs font-semibold text-slate-600">
            Large: 10 pts · Medium: 15 pts · Small &amp; fast: 25 pts. Chain pops for combo bonuses!
          </p>
        </div>
      </div>

      <div className="flex items-center gap-3.5 rounded-2xl bg-amber-50 p-3">
        <BalloonIcon variant="golden" className="h-12 w-10 shrink-0" />
        <div>
          <div className="text-sm font-extrabold text-amber-900">Golden Balloon</div>
          <p className="text-xs font-semibold text-amber-800">
            Worth 50+ points multiplied by your combo, plus +3 extra seconds!
          </p>
        </div>
      </div>

      <div className="flex items-center gap-3.5 rounded-2xl bg-rose-50 p-3">
        <BalloonIcon variant="bomb" className="h-11 w-11 shrink-0" />
        <div>
          <div className="text-sm font-extrabold text-rose-900">Avoid Bombs</div>
          <p className="text-xs font-semibold text-rose-800">
            Shooting a bomb explodes and costs 1 life. Letting 5 normal balloons escape also costs 1 life.
          </p>
        </div>
      </div>
    </div>

    <div className="mt-4 space-y-1.5 border-t border-slate-100 pt-4 text-xs font-bold text-slate-600">
      <p><span className="text-slate-900">Mobile:</span> Tap balloons directly to shoot.</p>
      <p><span className="text-slate-900">Mouse:</span> Aim crosshair and left-click to pop.</p>
      <p><span className="text-slate-900">Keyboard:</span> Arrow keys or WASD to aim, Space/Enter to fire, P to pause, M to mute music.</p>
      <p><span className="text-slate-900">Customize:</span> Open Settings or Colors to switch balloon colors, sky stages, and difficulty anytime.</p>
    </div>

    <button
      type="button"
      onClick={onClose}
      className="mt-5 min-h-[46px] w-full rounded-2xl bg-sky-600 py-2.5 text-sm font-extrabold text-white shadow-[0_4px_0_#0369A1] hover:bg-sky-500 active:translate-y-0.5 transition cursor-pointer"
    >
      Got It
    </button>
  </ModalBackdrop>
);

/* ---------------- Tabbed Settings Modal (General / Balloons / Stages) ---------------- */
interface SettingsModalProps {
  settings: GameSettings;
  initialTab?: SettingsTab;
  onChange: (next: GameSettings) => void;
  onOpenStageSelect: () => void;
  onResetProgress: () => void;
  onClose: () => void;
}

const THEME_ORDER: Array<Exclude<BalloonThemeId, 'custom'>> = [
  'classic',
  'pastel',
  'neon',
  'tropical',
];

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  initialTab = 'general',
  onChange,
  onOpenStageSelect,
  onResetProgress,
  onClose,
}) => {
  const [tab, setTab] = useState<SettingsTab>(initialTab);
  const [confirmReset, setConfirmReset] = useState(false);

  const toggleCustomColor = (color: BalloonColor) => {
    const current = settings.balloonTheme === 'custom'
      ? settings.customBalloonColors
      : BALLOON_THEMES[settings.balloonTheme].colors;

    const exists = current.includes(color);
    let nextColors: BalloonColor[];
    if (exists) {
      if (current.length <= 1) return; // Keep at least 1 active balloon color
      nextColors = current.filter((c) => c !== color);
    } else {
      nextColors = [...current, color];
    }

    onChange({
      ...settings,
      balloonTheme: 'custom',
      customBalloonColors: nextColors,
    });
  };

  const activePreviewColors: BalloonColor[] =
    settings.balloonTheme === 'custom'
      ? settings.customBalloonColors
      : BALLOON_THEMES[settings.balloonTheme].colors;

  return (
    <ModalBackdrop onBackdropClick={onClose}>
      <div className="flex items-start justify-between gap-3">
        <h2 className="font-display text-2xl font-bold text-slate-900">Settings</h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close settings"
          className="rounded-xl p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Segmented Tabs */}
      <div className="mt-4 grid grid-cols-3 gap-1 rounded-2xl bg-slate-100 p-1">
        <button
          type="button"
          onClick={() => setTab('general')}
          className={`flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl px-2 py-1.5 text-xs font-extrabold transition cursor-pointer ${
            tab === 'general' ? 'bg-white text-sky-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Sliders className="h-3.5 w-3.5" />
          General
        </button>
        <button
          type="button"
          onClick={() => setTab('balloons')}
          className={`flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl px-2 py-1.5 text-xs font-extrabold transition cursor-pointer ${
            tab === 'balloons' ? 'bg-white text-pink-600 shadow-sm' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Palette className="h-3.5 w-3.5" />
          Balloons
        </button>
        <button
          type="button"
          onClick={() => setTab('stages')}
          className={`flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl px-2 py-1.5 text-xs font-extrabold transition cursor-pointer ${
            tab === 'stages' ? 'bg-white text-amber-600 shadow-sm' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <CloudSun className="h-3.5 w-3.5" />
          Stages
        </button>
      </div>

      {/* Tab 1: General & Audio & Difficulty */}
      {tab === 'general' && (
        <div className="mt-5 space-y-4">
          {/* Difficulty */}
          <div className="space-y-2">
            <div className="text-sm font-extrabold text-slate-800">Difficulty</div>
            <div className="grid grid-cols-3 gap-2">
              {(['easy', 'normal', 'hard'] as DifficultyId[]).map((id) => {
                const active = settings.difficulty === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => onChange({ ...settings, difficulty: id })}
                    className={`min-h-[42px] rounded-2xl px-2 py-2 text-xs font-extrabold transition cursor-pointer ${
                      active
                        ? id === 'hard'
                          ? 'bg-rose-500 text-white shadow-[0_3px_0_#BE123C]'
                          : id === 'easy'
                          ? 'bg-emerald-500 text-white shadow-[0_3px_0_#15803D]'
                          : 'bg-sky-500 text-white shadow-[0_3px_0_#0369A1]'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {DIFFICULTY_PRESETS[id].label}
                  </button>
                );
              })}
            </div>
            <p className="text-xs font-semibold text-slate-500">
              {DIFFICULTY_PRESETS[settings.difficulty].desc}
            </p>
          </div>

          {/* Music */}
          <div className="space-y-1.5 border-t border-slate-100 pt-3">
            <div className="flex items-center justify-between">
              <label htmlFor="music-vol" className="text-sm font-extrabold text-slate-800">
                Background Music
              </label>
              <button
                type="button"
                onClick={() => onChange({ ...settings, musicMuted: !settings.musicMuted })}
                className={`rounded-xl px-3 py-1 text-xs font-extrabold transition cursor-pointer ${
                  settings.musicMuted ? 'bg-slate-200 text-slate-600' : 'bg-sky-100 text-sky-700'
                }`}
              >
                {settings.musicMuted ? 'Muted' : 'On'}
              </button>
            </div>
            <input
              id="music-vol"
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={settings.musicMuted ? 0 : settings.musicVolume}
              onChange={(e) => {
                const val = parseFloat(e.target.value);
                onChange({ ...settings, musicVolume: val, musicMuted: val === 0 });
              }}
              className="w-full accent-sky-600 cursor-pointer"
            />
          </div>

          {/* SFX */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="sfx-vol" className="text-sm font-extrabold text-slate-800">
                Sound Effects
              </label>
              <button
                type="button"
                onClick={() => onChange({ ...settings, sfxMuted: !settings.sfxMuted })}
                className={`rounded-xl px-3 py-1 text-xs font-extrabold transition cursor-pointer ${
                  settings.sfxMuted ? 'bg-slate-200 text-slate-600' : 'bg-emerald-100 text-emerald-700'
                }`}
              >
                {settings.sfxMuted ? 'Muted' : 'On'}
              </button>
            </div>
            <input
              id="sfx-vol"
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={settings.sfxMuted ? 0 : settings.sfxVolume}
              onChange={(e) => {
                const val = parseFloat(e.target.value);
                onChange({ ...settings, sfxVolume: val, sfxMuted: val === 0 });
              }}
              className="w-full accent-emerald-500 cursor-pointer"
            />
          </div>

          {/* Toggles */}
          <div className="space-y-2 border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={() => onChange({ ...settings, showCrosshair: !settings.showCrosshair })}
              className="flex min-h-[44px] w-full items-center justify-between rounded-2xl bg-slate-50 px-4 py-2.5 text-left transition hover:bg-slate-100 cursor-pointer"
            >
              <span className="text-sm font-bold text-slate-800">Show Desktop Crosshair</span>
              <span
                className={`flex h-6 w-6 items-center justify-center rounded-lg ${
                  settings.showCrosshair ? 'bg-sky-600 text-white' : 'bg-slate-200 text-transparent'
                }`}
              >
                <Check className="h-4 w-4" />
              </span>
            </button>

            <button
              type="button"
              onClick={() => onChange({ ...settings, reducedMotion: !settings.reducedMotion })}
              className="flex min-h-[44px] w-full items-center justify-between rounded-2xl bg-slate-50 px-4 py-2.5 text-left transition hover:bg-slate-100 cursor-pointer"
            >
              <span className="text-sm font-bold text-slate-800">Reduced Motion &amp; Low FX</span>
              <span
                className={`flex h-6 w-6 items-center justify-center rounded-lg ${
                  settings.reducedMotion ? 'bg-sky-600 text-white' : 'bg-slate-200 text-transparent'
                }`}
              >
                <Check className="h-4 w-4" />
              </span>
            </button>
          </div>

          <div className="flex justify-center">
            <PWAInstallButton compact />
          </div>

          {/* Reset Progress */}
          <div className="border-t border-slate-100 pt-3">
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-2xl text-xs font-extrabold text-rose-600 hover:bg-rose-50 transition cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Reset Saved Progress &amp; Scores
              </button>
            ) : (
              <div className="rounded-2xl bg-rose-50 p-3 text-center">
                <p className="text-xs font-bold text-rose-900">
                  Clear all high scores and stage progress?
                </p>
                <div className="mt-2.5 flex gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="flex-1 rounded-xl bg-white py-2 text-xs font-extrabold text-slate-700 hover:bg-slate-100 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onResetProgress();
                      setConfirmReset(false);
                    }}
                    className="flex-1 rounded-xl bg-rose-600 py-2 text-xs font-extrabold text-white hover:bg-rose-700 cursor-pointer"
                  >
                    Reset Now
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab 2: Balloon Color Themes & Custom Picker */}
      {tab === 'balloons' && (
        <div className="mt-5 space-y-4">
          {/* Live Preview Strip */}
          <div className="rounded-2xl bg-sky-50/80 px-3 py-3 text-center">
            <p className="text-[11px] font-extrabold uppercase tracking-wide text-sky-700">
              Active Balloon Colors ({activePreviewColors.length})
            </p>
            <div className="mt-2 flex flex-wrap items-center justify-center gap-1">
              {activePreviewColors.map((c) => (
                <BalloonIcon
                  key={c}
                  variant={c}
                  theme={settings.balloonTheme}
                  className="h-12 w-9 drop-shadow-sm"
                />
              ))}
            </div>
          </div>

          {/* Preset Themes */}
          <div>
            <div className="mb-2 text-sm font-extrabold text-slate-800">Color Theme</div>
            <div className="grid grid-cols-2 gap-2.5">
              {THEME_ORDER.map((themeId) => {
                const info = BALLOON_THEMES[themeId];
                const isActive = settings.balloonTheme === themeId;
                return (
                  <button
                    key={themeId}
                    type="button"
                    onClick={() => onChange({ ...settings, balloonTheme: themeId })}
                    className={`rounded-2xl border-2 p-2.5 text-left transition cursor-pointer ${
                      isActive
                        ? 'border-sky-500 bg-sky-50 shadow-sm'
                        : 'border-slate-100 bg-slate-50 hover:border-slate-200'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-extrabold text-slate-900">{info.label}</span>
                      {isActive && <Check className="h-4 w-4 text-sky-600" />}
                    </div>
                    <div className="mt-1.5 flex items-center gap-1">
                      {info.colors.slice(0, 6).map((c) => {
                        const pal = getActiveBalloonPalette(themeId, c);
                        return (
                          <span
                            key={c}
                            className="h-4 w-4 rounded-full ring-1 ring-black/10"
                            style={{ background: pal.main }}
                          />
                        );
                      })}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Custom Color Mix */}
          <div className="border-t border-slate-100 pt-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-extrabold text-slate-800">Custom Color Mix</span>
              <span className="text-xs font-bold text-slate-500">Tap to toggle</span>
            </div>
            <div className="mt-2.5 grid grid-cols-4 gap-2">
              {ALL_BALLOON_COLORS.map((color) => {
                const selected = activePreviewColors.includes(color);
                const pal = BALLOON_PALETTES[color];
                return (
                  <button
                    key={color}
                    type="button"
                    onClick={() => toggleCustomColor(color)}
                    className={`flex min-h-[58px] flex-col items-center justify-center rounded-2xl border-2 p-1.5 transition cursor-pointer ${
                      selected
                        ? 'border-sky-500 bg-sky-50'
                        : 'border-slate-100 bg-slate-50 opacity-55 hover:opacity-85'
                    }`}
                  >
                    <span
                      className="relative flex h-6 w-6 items-center justify-center rounded-full shadow-inner ring-1 ring-black/10"
                      style={{
                        background: `radial-gradient(circle at 35% 30%, ${pal.highlight}, ${pal.main} 60%, ${pal.deep})`,
                      }}
                    >
                      {selected && <Check className="h-3.5 w-3.5 text-white drop-shadow" />}
                    </span>
                    <span className="mt-1 text-[11px] font-extrabold text-slate-700">
                      {pal.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Sky Stage Theme & Unlock All Stages */}
      {tab === 'stages' && (
        <div className="mt-5 space-y-4">
          <div>
            <div className="mb-2 text-sm font-extrabold text-slate-800">Sky Stage Background</div>
            <div className="grid grid-cols-2 gap-2.5">
              {/* Auto option */}
              <button
                type="button"
                onClick={() => onChange({ ...settings, skyStage: 'auto' as SkyStageId })}
                className={`col-span-2 flex items-center justify-between rounded-2xl border-2 px-3.5 py-2.5 text-left transition cursor-pointer ${
                  settings.skyStage === 'auto'
                    ? 'border-sky-500 bg-sky-50'
                    : 'border-slate-100 bg-slate-50 hover:border-slate-200'
                }`}
              >
                <div>
                  <div className="text-sm font-extrabold text-slate-900">Auto (By Stage)</div>
                  <div className="text-xs font-semibold text-slate-500">
                    Sky shifts automatically as you advance through stages 1–20
                  </div>
                </div>
                {settings.skyStage === 'auto' && <Check className="h-4 w-4 shrink-0 text-sky-600" />}
              </button>

              {SKY_STAGE_OPTIONS.map((opt) => {
                const isActive = settings.skyStage === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChange({ ...settings, skyStage: opt.id })}
                    className={`overflow-hidden rounded-2xl border-2 text-left transition cursor-pointer ${
                      isActive
                        ? 'border-sky-500 shadow-sm'
                        : 'border-slate-100 hover:border-slate-200'
                    }`}
                  >
                    <div
                      className="h-10 w-full"
                      style={{
                        background: `linear-gradient(180deg, ${opt.theme.top} 0%, ${opt.theme.mid} 60%, ${opt.theme.bottom} 100%)`,
                      }}
                    />
                    <div className="flex items-center justify-between bg-white px-2.5 py-2">
                      <span className="text-xs font-extrabold text-slate-800 truncate">
                        {opt.label}
                      </span>
                      {isActive && <Check className="h-3.5 w-3.5 shrink-0 text-sky-600" />}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Unlock All Stages toggle */}
          <div className="space-y-2.5 border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={() => onChange({ ...settings, unlockAllStages: !settings.unlockAllStages })}
              className="flex min-h-[48px] w-full items-center justify-between rounded-2xl bg-amber-50 px-4 py-2.5 text-left transition hover:bg-amber-100 cursor-pointer"
            >
              <div>
                <div className="text-sm font-extrabold text-amber-950">Unlock All 20 Stages</div>
                <div className="text-xs font-semibold text-amber-800">
                  Play or practice any stage right away
                </div>
              </div>
              <span
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg ${
                  settings.unlockAllStages ? 'bg-amber-500 text-white' : 'bg-white text-transparent ring-1 ring-amber-200'
                }`}
              >
                <Check className="h-4 w-4" />
              </span>
            </button>

            <button
              type="button"
              onClick={onOpenStageSelect}
              className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-2xl bg-sky-50 py-2.5 text-sm font-extrabold text-sky-700 hover:bg-sky-100 transition cursor-pointer"
            >
              <CloudSun className="h-4 w-4" />
              Open Stage Selector (1–20)
            </button>
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={onClose}
        className="mt-5 min-h-[46px] w-full rounded-2xl bg-sky-600 py-2.5 text-sm font-extrabold text-white shadow-[0_4px_0_#0369A1] hover:bg-sky-500 active:translate-y-0.5 transition cursor-pointer"
      >
        Done
      </button>
    </ModalBackdrop>
  );
};

/* ---------------- Stage Select Modal (20 Stages) ---------------- */
interface LevelSelectModalProps {
  progress: SavedProgress;
  unlockAllStages: boolean;
  onToggleUnlockAll: () => void;
  onSelectLevel: (level: number) => void;
  onOpenSkySettings: () => void;
  onClose: () => void;
}

export const LevelSelectModal: React.FC<LevelSelectModalProps> = ({
  progress,
  unlockAllStages,
  onToggleUnlockAll,
  onSelectLevel,
  onOpenSkySettings,
  onClose,
}) => (
  <ModalBackdrop onBackdropClick={onClose}>
    <div className="flex items-start justify-between gap-3">
      <div>
        <h2 className="font-display text-2xl font-bold text-slate-900">Select Stage</h2>
        <p className="text-xs font-bold text-slate-500 tabular-nums">
          {unlockAllStages
            ? 'All 20 stages unlocked · Tap any stage to play'
            : `Unlocked ${progress.unlockedLevel} of 20 · Total Popped ${progress.totalPopped.toLocaleString()}`}
        </p>
      </div>
      <button
        type="button"
        onClick={onClose}
        aria-label="Close stage selector"
        className="rounded-xl p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
      >
        <X className="h-5 w-5" />
      </button>
    </div>

    <div className="mt-3 flex items-center gap-2">
      <button
        type="button"
        onClick={onToggleUnlockAll}
        className={`flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-extrabold transition cursor-pointer ${
          unlockAllStages
            ? 'bg-amber-100 text-amber-800 hover:bg-amber-200'
            : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
        }`}
      >
        {unlockAllStages ? <Unlock className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
        {unlockAllStages ? 'All Stages Unlocked' : 'Unlock All Stages'}
      </button>
      <button
        type="button"
        onClick={onOpenSkySettings}
        className="flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl bg-sky-50 px-3 py-1.5 text-xs font-extrabold text-sky-700 hover:bg-sky-100 transition cursor-pointer"
      >
        <CloudSun className="h-3.5 w-3.5" />
        Change Sky
      </button>
    </div>

    <div className="mt-4 grid grid-cols-4 gap-2.5 sm:grid-cols-5">
      {LEVELS.map((lvl) => {
        const unlocked = unlockAllStages || lvl.level <= progress.unlockedLevel;
        const stars = progress.levelStars[lvl.level] || 0;
        const isCurrent = lvl.level === progress.currentLevel;

        return (
          <button
            key={lvl.level}
            type="button"
            disabled={!unlocked}
            onClick={() => onSelectLevel(lvl.level)}
            title={unlocked ? `Stage ${lvl.level}: ${lvl.name}` : `Complete Stage ${lvl.level - 1} to unlock`}
            className={`relative flex min-h-[68px] flex-col items-center justify-center overflow-hidden rounded-2xl p-2 transition ${
              unlocked
                ? isCurrent
                  ? 'bg-sky-500 text-white shadow-[0_4px_0_#0369A1] hover:bg-sky-400 active:translate-y-0.5 cursor-pointer'
                  : 'bg-sky-50 text-sky-900 shadow-[0_3px_0_#BAE6FD] hover:bg-sky-100 active:translate-y-0.5 cursor-pointer'
                : 'bg-slate-100 text-slate-400 cursor-not-allowed'
            }`}
          >
            {unlocked && (
              <span
                className="absolute inset-x-0 top-0 h-1.5"
                style={{
                  background: `linear-gradient(90deg, ${lvl.sky.top}, ${lvl.sky.mid}, ${lvl.sky.bottom})`,
                }}
              />
            )}
            {unlocked ? (
              <>
                <span className="mt-0.5 font-display text-lg font-bold leading-none tabular-nums">
                  {lvl.level}
                </span>
                <div className="mt-1.5 flex items-center gap-0.5">
                  {[1, 2, 3].map((s) => (
                    <Star
                      key={s}
                      className={`h-3 w-3 ${
                        s <= stars
                          ? 'fill-amber-400 text-amber-500'
                          : isCurrent
                          ? 'fill-sky-300/60 text-sky-300/60'
                          : 'fill-slate-200 text-slate-300'
                      }`}
                    />
                  ))}
                </div>
              </>
            ) : (
              <Lock className="h-4 w-4 text-slate-400" />
            )}
          </button>
        );
      })}
    </div>
  </ModalBackdrop>
);
