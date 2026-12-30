import React from 'react';
import {
  Cloud,
  CloudRain,
  Compass,
  FastForward,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Star,
  Sun,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { audioEngine } from '../../audio/AudioEngine';
import { WEEKDAY_NAMES } from '../../sim/catalogs';
import type { SimSpeed } from '../../sim/types';
import { simInstance, useGameStore } from '../../store/gameStore';
import { FlagBadge } from '../primitives/FlagBadge';

interface TopStatusBarProps {
  onRotateCamera: (delta: 1 | -1) => void;
  onResetCamera: () => void;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
}

export const TopStatusBar: React.FC<TopStatusBarProps> = ({
  onRotateCamera,
  onResetCamera,
  isFullscreen,
  onToggleFullscreen,
}) => {
  const s = useGameStore((st) => st.snapshot);
  const audio = useGameStore((st) => st.audio);
  const updateAudio = useGameStore((st) => st.updateAudio);
  const syncSnapshot = useGameStore((st) => st.syncSnapshot);

  const hh = String(Math.floor(s.clockMinutes / 60) % 24).padStart(2, '0');
  const mm = String(Math.floor(s.clockMinutes) % 60).padStart(2, '0');
  const isWeekend = s.weekday >= 5;
  const hour = Math.floor(s.clockMinutes / 60);

  const phaseLabel =
    s.dayPhase === 'CLOSING_DRAIN'
      ? '準備打烊'
      : s.dayPhase === 'DAILY_SETTLEMENT'
        ? '今日結算'
        : hour < 12
          ? '早午準備'
          : hour <= 14
            ? '午餐尖峰'
            : hour < 17
              ? '下午茶時光'
              : hour <= 20
                ? '晚餐尖峰'
                : '宵夜小酌';

  const WeatherIcon = s.weather === 'RAIN' ? CloudRain : s.weather === 'CLOUDY' ? Cloud : Sun;

  const setSpeed = (spd: SimSpeed) => {
    audioEngine.playSfx('ui_click');
    simInstance.setSpeed(spd);
    syncSnapshot();
  };

  const cycleMobileSpeed = () => {
    const next: SimSpeed = s.speed === 0 ? 1 : s.speed === 1 ? 2 : s.speed === 2 ? 4 : 1;
    setSpeed(next);
  };

  return (
    <header className="bistro-hud-panel top-status-bar">
      {/* Row 1 / Left+Center: Brand + Clock & Speed */}
      <div className="hud-primary-row">
        <div className="hud-brand">
          <FlagBadge code={s.flagCode} />
          <div className="hud-brand-text">
            <span className="hud-rest-name">{s.restaurantName}</span>
            <span className="hud-district">{s.district}</span>
          </div>
          <span
            className="hud-star-pill"
            title={`星級 ${s.starRating}★ ｜ 評價 ${s.avgEvaluation} ｜ 高級 ${s.decor.luxury} / 流行 ${s.decor.trendiness} / 氣氛 ${s.decor.atmosphere} / 清潔 ${s.decor.cleanliness}`}
          >
            <Star size={12} fill="#f5d378" color="#f5d378" />
            {s.starScore.toFixed(1)}
          </span>
        </div>

        <div className="hud-clock-group">
          <div className="hud-date-col">
            <span className={`hud-date ${isWeekend ? 'weekend' : ''}`}>
              <span className="hud-year-prefix">第{s.year}年 </span>
              {s.month}/{s.dayOfMonth} ({WEEKDAY_NAMES[s.weekday]})
            </span>
            <span className="hud-phase">
              <WeatherIcon size={11} color="#f5dda4" />
              {phaseLabel}
            </span>
          </div>
          <span className={`hud-clock ${s.speed === 0 ? 'paused' : ''}`}>
            {hh}:{mm}
          </span>

          {/* Desktop/Tablet 4-button speed control */}
          <div className="speed-controls speed-controls-desktop" role="group" aria-label="時間速度">
            <button
              className={`speed-btn ${s.speed === 0 ? 'active' : ''}`}
              onClick={() => setSpeed(0)}
              title="暫停 (Space)"
            >
              <Pause size={12} />
            </button>
            <button
              className={`speed-btn ${s.speed === 1 ? 'active' : ''}`}
              onClick={() => setSpeed(1)}
              title="正常 1× (1)"
            >
              <Play size={11} />1×
            </button>
            <button
              className={`speed-btn ${s.speed === 2 ? 'active' : ''}`}
              onClick={() => setSpeed(2)}
              title="加速 2× (2)"
            >
              <FastForward size={11} />2×
            </button>
            <button
              className={`speed-btn ${s.speed === 4 ? 'active' : ''}`}
              onClick={() => setSpeed(4)}
              title="高速 4× (3)"
            >
              4×
            </button>
          </div>

          {/* Mobile compact 2-button pause + cycle speed */}
          <div className="speed-controls speed-controls-mobile" role="group" aria-label="時間速度">
            <button
              className={`speed-btn ${s.speed === 0 ? 'active' : ''}`}
              onClick={() => setSpeed(s.speed === 0 ? 1 : 0)}
              title="暫停/繼續"
            >
              {s.speed === 0 ? <Play size={12} /> : <Pause size={12} />}
            </button>
            <button
              className={`speed-btn ${s.speed > 1 ? 'active' : ''}`}
              onClick={cycleMobileSpeed}
              title="切換倍速"
            >
              {s.speed === 0 ? '1×' : `${s.speed}×`}
            </button>
          </div>
        </div>
      </div>

      {/* Row 2 / Right: KPIs + Camera / Fullscreen / Mute */}
      <div className="hud-kpis">
        <div className="hud-kpi-strip">
          <div className="kpi-cell">
            <span className="kpi-label">資金</span>
            <span className="kpi-value gold">${s.cash.toLocaleString()}</span>
          </div>
          <div className="kpi-cell kpi-guests" title={`目前入座 ${s.seatedCount} / ${s.maxSeats} 席`}>
            <span className="kpi-label">來客</span>
            <span className="kpi-value">
              <Users size={11} className="kpi-inline-icon" />
              {s.todayGuests}
            </span>
          </div>
          <div className="kpi-cell">
            <span className="kpi-label">今日營收</span>
            <span className="kpi-value green">${s.todayRevenue.toLocaleString()}</span>
          </div>
        </div>

        <div className="hud-actions-cluster">
          <button
            className="hud-icon-btn hud-desktop-only"
            onClick={() => {
              audioEngine.playSfx('ui_click');
              onRotateCamera(-1);
            }}
            title="鏡頭左轉 (Q)"
          >
            <RotateCcw size={14} />
          </button>
          <button
            className="hud-icon-btn hud-desktop-only"
            onClick={() => {
              audioEngine.playSfx('ui_click');
              onResetCamera();
            }}
            title="重置視角"
          >
            <Compass size={14} />
          </button>
          <button
            className="hud-icon-btn"
            onClick={() => {
              audioEngine.playSfx('ui_click');
              onRotateCamera(1);
            }}
            title="旋轉視角 (E)"
          >
            <RotateCw size={14} />
          </button>
          <button
            className={`hud-icon-btn ${isFullscreen ? 'active' : ''}`}
            onClick={onToggleFullscreen}
            title={isFullscreen ? '退出全螢幕' : '全螢幕模式'}
            aria-label={isFullscreen ? '退出全螢幕' : '全螢幕模式'}
          >
            {isFullscreen ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
          </button>
          <button
            className="hud-icon-btn"
            onClick={() => updateAudio({ masterMuted: !audio.masterMuted })}
            title="靜音切換 (V)"
            aria-label="靜音切換"
          >
            {audio.masterMuted ? <VolumeX size={14} /> : <Volume2 size={14} />}
          </button>
        </div>
      </div>
    </header>
  );
};
