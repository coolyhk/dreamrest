import React, { useState } from 'react';
import {
  ArrowLeft,
  ChevronRight,
  Compass,
  Play,
  RotateCcw,
  Settings,
  Sparkles,
  Star,
  Store,
  TrendingUp,
  Trophy,
  Wallet,
} from 'lucide-react';
import { SHOWCASE_ART } from '../../art/showcaseAssets';
import { audioEngine } from '../../audio/AudioEngine';
import { SCENARIO_LIST, SCENARIOS } from '../../sim/catalogs';
import { DIFFICULTY_CONFIGS } from '../../sim/expansionCatalogs';
import { loadGameFromSlot, loadMetaUnlocks } from '../../sim/saveStorage';
import type { DifficultyLevel, GameMode, ScenarioId } from '../../sim/types';
import { simInstance, useGameStore } from '../../store/gameStore';
import { FlagBadge } from '../primitives/FlagBadge';

const DIFFICULTY_ORDER: DifficultyLevel[] = ['casual', 'normal', 'hard', 'master'];

const STAGE_BADGES: Record<ScenarioId, { label: string; tip: string; accent: string }> = {
  tokyo: {
    label: '新手推薦',
    tip: '租金溫和且客源穩定，適合先擴充廚房焗爐與名畫提升星級。',
    accent: '#68d08f',
  },
  newyork: {
    label: '經典致敬',
    tip: '百老匯人潮洶湧！建議早點添置候位長椅與第二部收銀台分流。',
    accent: '#f5d378',
  },
  paris: {
    label: '品味挑戰',
    tip: '貴賓與美食家偏愛高級感！收集《蒙娜麗莎》等名畫與紅酒咖啡吧收益驚人。',
    accent: '#d99be8',
  },
  hongkong: {
    label: '高壓快節奏',
    tip: '中環午市節奏極快！強烈建議配備備料冷台、洗碗機及員工咖啡機。',
    accent: '#f08a6c',
  },
  kyoto_jp: {
    label: '🍣 全新和食關卡',
    tip: '主打壽司、刺身、天婦羅、和牛鐵板燒！開局即配備榻榻米、鐵板燒餐桌與夜櫻盆景，容易吸引《食べログ百名店》神秘食客！',
    accent: '#ff8da1',
  },
};

const FLOOR_LABELS: Record<string, string> = {
  terrazzo: '復古磨石子',
  checker: '黑白棋盤石',
  parquet: '法式人字木',
  tatami_hinoki: '京都檜木榻榻米',
};
const WALL_LABELS: Record<string, string> = {
  brick_walnut: '紅磚胡桃木',
  paris_cream: '巴黎奶油線板',
  timber_warm: '暖木洋食牆',
  kyoto_shoji: '京都障子木格',
};
const CLOTH_LABELS: Record<string, string> = {
  peach: '經典蜜桃布',
  ivory: '象牙白亞麻',
  burgundy: '酒紅金邊布',
};

function renderRatingPips(count: number, tone: 'gold' | 'emerald' | 'coral') {
  return (
    <div className="stage-pips">
      {[1, 2, 3, 4, 5].map((i) => (
        <span key={i} className={`stage-pip ${i <= count ? `on ${tone}` : ''}`} />
      ))}
    </div>
  );
}

export const ScenarioPickerModal: React.FC = () => {
  const show = useGameStore((st) => st.showTitleScreen);
  const setShow = useGameStore((st) => st.setShowTitleScreen);
  const openPanel = useGameStore((st) => st.openPanel);
  const syncSnapshot = useGameStore((st) => st.syncSnapshot);
  const saveMetas = useGameStore((st) => st.saveMetas);
  const showToast = useGameStore((st) => st.showToast);

  const [view, setView] = useState<'home' | 'stages'>('home');
  const [picked, setPicked] = useState<ScenarioId>('newyork');
  const [name, setName] = useState<string>(SCENARIOS.newyork.defaultName);
  const [mode, setMode] = useState<GameMode>('standard');
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('normal');

  if (!show) return null;

  const metaUnlocks = loadMetaUnlocks();
  const autoMeta = saveMetas.auto;
  const activeStage = SCENARIOS[picked];
  const activeMeta = STAGE_BADGES[picked];
  const activeDiff = DIFFICULTY_CONFIGS[difficulty];
  const activeRewardUnlocked = metaUnlocks.unlockedRewardIds.includes(activeStage.metaReward.id);
  const effectiveStartCash =
    mode === 'sandbox'
      ? 9999999
      : Math.round((activeStage.startingCash * activeDiff.startingCashMult) / 500) * 500;

  const handleSelectScenario = (id: ScenarioId) => {
    audioEngine.playSfx('ui_click');
    setPicked(id);
    setName(SCENARIOS[id].defaultName);
  };

  const handleOpenStages = (targetMode: GameMode) => {
    audioEngine.playSfx('ui_click');
    setMode(targetMode);
    setView('stages');
  };

  const handleOpenSettings = () => {
    audioEngine.playSfx('ui_click');
    openPanel('settings');
  };

  const handleStart = () => {
    void audioEngine.unlock();
    simInstance.startNewGame(picked, name, mode, false, difficulty);
    simInstance.setSpeed(1);
    audioEngine.setBgmMood('daytime');
    audioEngine.playSfx('day_open');
    openPanel(null);
    setShow(false);
    setView('home');
    syncSnapshot(true);
    showToast(`「${name.trim() || activeStage.defaultName}」（${activeDiff.label}）盛大開幕！`);
  };

  const handleContinue = () => {
    void audioEngine.unlock();
    const data = loadGameFromSlot('auto');
    if (!data) return;
    simInstance.deserialize(data);
    simInstance.setSpeed(1);
    audioEngine.setBgmMood('daytime');
    audioEngine.playSfx('day_open');
    openPanel(null);
    setShow(false);
    setView('home');
    syncSnapshot(true);
    showToast(`歡迎回來！「${data.restaurantName}」`);
  };

  if (view === 'home') {
    return (
      <div className="title-overlay title-overlay-home">
        <div className="home-menu-shell">
          <div className="home-brand-card">
            <div className="home-eyebrow">
              <Sparkles size={12} /> HD-2D REMASTERED EDITION
            </div>

            <div className="home-crest-row">
              <img src={SHOWCASE_ART['bistro-crest']} alt="夢幻西餐廳徽章" className="home-crest-img" />
              <div className="home-title-col">
                <h1 className="home-title">夢幻西餐廳</h1>
                <div className="home-subtitle">DREAM BISTRO · HD-2D</div>
              </div>
            </div>

            <p className="home-lead">
              經典洋食館經營靈魂 × 現代 HD-2D 移軸光影、Two Point 式版圖擴建與世界名畫藝廊。
            </p>

            <div className="home-actions">
              {autoMeta && (
                <button className="home-btn home-btn-continue" onClick={handleContinue}>
                  <div className="home-btn-left">
                    <RotateCcw size={18} />
                    <div>
                      <div className="home-btn-title">繼續上次營業</div>
                      <div className="home-btn-sub">
                        {autoMeta.restaurantName} · {autoMeta.starRating.toFixed(1)}★ · {autoMeta.month}/{autoMeta.dayOfMonth} · $
                        {autoMeta.cash.toLocaleString()}
                      </div>
                    </div>
                  </div>
                  <ChevronRight size={17} />
                </button>
              )}

              <button className="home-btn home-btn-primary" onClick={() => handleOpenStages('standard')}>
                <div className="home-btn-left">
                  <Play size={18} fill="#1c120b" />
                  <div>
                    <div className="home-btn-title">選擇舞台・開始開店</div>
                    <div className="home-btn-sub">東京・紐約・巴黎・香港・銀座和風料亭 五大商圈</div>
                  </div>
                </div>
                <ChevronRight size={18} />
              </button>

              <div className="home-secondary-row">
                <button className="home-btn-mini" onClick={() => handleOpenStages('sandbox')}>
                  <Compass size={15} />
                  <span>自由沙盒模式</span>
                </button>
                <button className="home-btn-mini" onClick={handleOpenSettings}>
                  <Settings size={15} />
                  <span>畫質與操控設定</span>
                </button>
              </div>
            </div>

            <div className="home-feature-strip">
              <span>🍣 銀座和風料亭</span>
              <span>🎁 盲盒與員工裝備</span>
              <span>🌟 米芝蓮神秘食客</span>
              <span>🍳 菜式研發工坊</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="title-overlay">
      <div className="stage-picker-card">
        {/* Top Navigation Header */}
        <div className="stage-picker-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <button
              className="btn-walnut"
              style={{ padding: '6px 10px' }}
              onClick={() => {
                audioEngine.playSfx('ui_click');
                setView('home');
              }}
            >
              <ArrowLeft size={14} /> 首頁
            </button>
            <div>
              <h2 className="stage-picker-title">選擇開店舞台</h2>
              <div className="stage-picker-sub">挑選理想商圈，打造你的五星級夢幻洋食名店</div>
            </div>
          </div>

          <div className="stage-mode-switch">
            <button
              className={`stage-mode-pill ${mode === 'standard' ? 'active' : ''}`}
              onClick={() => {
                audioEngine.playSfx('ui_click');
                setMode('standard');
              }}
            >
              標準經營
            </button>
            <button
              className={`stage-mode-pill ${mode === 'sandbox' ? 'active' : ''}`}
              onClick={() => {
                audioEngine.playSfx('ui_click');
                setMode('sandbox');
              }}
            >
              自由沙盒（無限資金）
            </button>
          </div>
        </div>

        {/* Two-Column Stage Browser + Stage Detail Panel */}
        <div className="stage-picker-body">
          {/* Left: 5 City Stage Cards */}
          <div className="stage-list-col">
            {SCENARIO_LIST.map((sc) => {
              const badge = STAGE_BADGES[sc.id];
              const isSelected = picked === sc.id;
              const isCleared = metaUnlocks.clearedStageIds.includes(sc.id);
              return (
                <button
                  key={sc.id}
                  className={`stage-item-card ${isSelected ? 'selected' : ''}`}
                  onClick={() => handleSelectScenario(sc.id)}
                >
                  <div className="stage-item-top">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <FlagBadge code={sc.flagCode} width={26} height={18} />
                      <div style={{ textAlign: 'left' }}>
                        <div className="stage-item-name">{sc.district}</div>
                        <div className="stage-item-country">{sc.countryName} · {sc.defaultName}</div>
                      </div>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 3 }}>
                      {isCleared && (
                        <span className="stage-cleared-pill">
                          <Trophy size={10} /> 3★ 通關
                        </span>
                      )}
                      <span className="stage-badge-chip" style={{ color: badge.accent, borderColor: `${badge.accent}55` }}>
                        {badge.label}
                      </span>
                    </div>
                  </div>

                  <div className="stage-item-bottom">
                    <span className="stage-gimmick-chip">⚡ {sc.gimmick.title}</span>
                    <span className="stage-stars" title={`難度 ${sc.difficulty} 星`}>
                      {Array.from({ length: 3 }).map((_, i) => (
                        <Star
                          key={i}
                          size={11}
                          fill={i < sc.difficulty ? '#f5d378' : 'transparent'}
                          color={i < sc.difficulty ? '#f5d378' : 'rgba(245,211,120,0.28)'}
                        />
                      ))}
                    </span>
                    <span className="tabular" style={{ fontSize: 11, color: '#e6d7c3' }}>
                      資金 ${sc.startingCash.toLocaleString()}
                    </span>
                    <span className="tabular" style={{ fontSize: 11, color: '#bba896' }}>
                      月租 ${sc.monthlyRent.toLocaleString()}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right: Selected Stage Full Briefing & Launch Controls */}
          <div className="stage-detail-col">
            <div className="stage-detail-hero">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <FlagBadge code={activeStage.flagCode} width={34} height={24} />
                  <div>
                    <div className="stage-detail-title">{activeStage.district}</div>
                    <div className="stage-detail-sub">
                      難度 {'★'.repeat(activeStage.difficulty)}
                      {'☆'.repeat(3 - activeStage.difficulty)} · {activeMeta.label}
                    </div>
                  </div>
                </div>
                <button className="hud-icon-btn" title="畫質與操控設定" onClick={handleOpenSettings}>
                  <Settings size={15} />
                </button>
              </div>

              <p className="stage-detail-tagline">{activeStage.tagline}</p>

              <div className="stage-tip-box">
                <Sparkles size={13} style={{ flexShrink: 0, marginTop: 2, color: '#f5d378' }} />
                <span>{activeMeta.tip}</span>
              </div>

              <div className="stage-gimmick-box">
                <div className="stage-box-head">
                  <span>⚡ 舞台特色機制：{activeStage.gimmick.title}</span>
                </div>
                <span>{activeStage.gimmick.shortDesc}</span>
              </div>

              <div className={`stage-meta-box${activeRewardUnlocked ? ' unlocked' : ''}`}>
                <div className="stage-box-head">
                  <span>
                    <Trophy size={12} style={{ verticalAlign: -1, marginRight: 4 }} />
                    3★ 跨關卡特典：{activeStage.metaReward.icon} {activeStage.metaReward.label}
                  </span>
                  <span style={{ fontSize: 10.5, color: activeRewardUnlocked ? '#f9dc87' : '#8ae0ab' }}>
                    {activeRewardUnlocked ? '✓ 已永久解鎖' : '達成 3★ 解鎖'}
                  </span>
                </div>
                <span>{activeStage.metaReward.description}</span>
              </div>
            </div>

            {/* 3 Visual District Stat Meters */}
            <div className="stage-metrics-card">
              <div className="stage-metric-row">
                <span><TrendingUp size={12} /> 商圈客流量</span>
                {renderRatingPips(activeStage.trafficBar, 'emerald')}
              </div>
              <div className="stage-metric-row">
                <span><Wallet size={12} /> 顧客消費力</span>
                {renderRatingPips(activeStage.spendBar, 'gold')}
              </div>
              <div className="stage-metric-row">
                <span><Store size={12} /> 店面租金壓力</span>
                {renderRatingPips(activeStage.rentBar, 'coral')}
              </div>
            </div>

            {/* 4-Tier Game Difficulty Selector */}
            <div className="stage-metrics-card" style={{ gap: 6 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 11.5 }}>
                <span style={{ fontWeight: 700, color: '#f5d378' }}>經營難度</span>
                <span style={{ color: '#cbb79e', fontSize: 11 }}>{activeDiff.label}</span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 5 }}>
                {DIFFICULTY_ORDER.map((dKey) => {
                  const cfg = DIFFICULTY_CONFIGS[dKey];
                  const active = difficulty === dKey;
                  return (
                    <button
                      key={dKey}
                      className={`btn-walnut ${active ? 'active' : ''}`}
                      style={{ padding: '5px 4px', fontSize: 11.5 }}
                      onClick={() => {
                        audioEngine.playSfx('ui_click');
                        setDifficulty(dKey);
                      }}
                    >
                      {cfg.shortLabel}
                    </button>
                  );
                })}
              </div>
              <div style={{ fontSize: 11, color: '#c7b39b', lineHeight: 1.35 }}>{activeDiff.description}</div>
            </div>

            {/* Economy & Interior Style Summary */}
            <div className="stage-kpi-row">
              <div className="stage-kpi-pill">
                <span>開業資金</span>
                <strong className="tabular" style={{ color: '#f5d378' }}>
                  {mode === 'sandbox' ? '無限資金' : `$${effectiveStartCash.toLocaleString()}`}
                </strong>
              </div>
              <div className="stage-kpi-pill">
                <span>每月店租</span>
                <strong className="tabular" style={{ color: '#f09c82' }}>
                  ${Math.round(activeStage.monthlyRent * activeDiff.rentMult).toLocaleString()}
                </strong>
              </div>
            </div>

            <div className="stage-style-chips">
              <span>地板：{FLOOR_LABELS[activeStage.floorStyle]}</span>
              <span>牆面：{WALL_LABELS[activeStage.wallStyle]}</span>
              <span>桌布：{CLOTH_LABELS[activeStage.tableclothStyle]}</span>
            </div>

            {/* Restaurant Naming + Launch CTA */}
            <div className="stage-launch-bar">
              <label className="stage-name-field">
                <span>餐廳招牌名稱</span>
                <input
                  type="text"
                  className="input-brass"
                  style={{ maxWidth: 'none' }}
                  maxLength={18}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="輸入餐廳名稱"
                />
              </label>

              <button className="btn-brass stage-launch-btn" onClick={handleStart}>
                <Play size={16} fill="#1c120b" /> 開始開店營業
              </button>
            </div>
          </div>
        </div>

        {/* Cross-Stage 3★ Meta-Unlock Progress Strip */}
        <div className="meta-progress-strip">
          <div className="meta-progress-head">
            <span>
              <Trophy size={12} style={{ verticalAlign: -1, marginRight: 4 }} />
              跨關卡 3★ 通關特典進度
            </span>
            <span className="tabular">{metaUnlocks.clearedStageIds.length} / {SCENARIO_LIST.length}</span>
          </div>
          <div className="meta-progress-chips">
            {SCENARIO_LIST.map((sc) => {
              const unlocked = metaUnlocks.unlockedRewardIds.includes(sc.metaReward.id);
              return (
                <span key={sc.id} className={`meta-reward-chip${unlocked ? ' unlocked' : ''}`}>
                  <span>{unlocked ? '✓' : '🔒'}</span>
                  <span>{sc.metaReward.icon} {sc.metaReward.label}</span>
                </span>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
