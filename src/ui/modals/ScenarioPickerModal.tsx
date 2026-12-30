import React, { useState } from 'react';
import { Play, RotateCcw, Star } from 'lucide-react';
import { SHOWCASE_ART } from '../../art/showcaseAssets';
import { audioEngine } from '../../audio/AudioEngine';
import { SCENARIO_LIST, SCENARIOS } from '../../sim/catalogs';
import { loadGameFromSlot } from '../../sim/saveStorage';
import type { GameMode, ScenarioId } from '../../sim/types';
import { simInstance, useGameStore } from '../../store/gameStore';
import { FlagBadge } from '../primitives/FlagBadge';

export const ScenarioPickerModal: React.FC = () => {
  const show = useGameStore((st) => st.showTitleScreen);
  const setShow = useGameStore((st) => st.setShowTitleScreen);
  const syncSnapshot = useGameStore((st) => st.syncSnapshot);
  const saveMetas = useGameStore((st) => st.saveMetas);
  const showToast = useGameStore((st) => st.showToast);

  const [picked, setPicked] = useState<ScenarioId>('newyork');
  const [name, setName] = useState<string>(SCENARIOS.newyork.defaultName);
  const [mode, setMode] = useState<GameMode>('standard');

  if (!show) return null;

  const hasAuto = Boolean(saveMetas.auto);

  const handleSelectScenario = (id: ScenarioId) => {
    audioEngine.playSfx('ui_click');
    setPicked(id);
    setName(SCENARIOS[id].defaultName);
  };

  const handleStart = () => {
    void audioEngine.unlock();
    simInstance.startNewGame(picked, name, mode, false);
    simInstance.setSpeed(1);
    audioEngine.setBgmMood('daytime');
    audioEngine.playSfx('day_open');
    setShow(false);
    syncSnapshot(true);
    showToast(`「${name.trim() || SCENARIOS[picked].defaultName}」盛大開幕！`);
  };

  const handleContinue = () => {
    void audioEngine.unlock();
    const data = loadGameFromSlot('auto');
    if (!data) return;
    simInstance.deserialize(data);
    simInstance.setSpeed(1);
    audioEngine.setBgmMood('daytime');
    audioEngine.playSfx('day_open');
    setShow(false);
    syncSnapshot(true);
    showToast(`歡迎回來！「${data.restaurantName}」`);
  };

  return (
    <div className="title-overlay">
      <div className="title-card">
        <div className="title-hero">
          <img src={SHOWCASE_ART['bistro-crest']} alt="夢幻西餐廳徽章" className="title-crest" />
          <div>
            <h1 className="title-heading">夢幻西餐廳 HD-2D</h1>
            <p style={{ margin: '4px 0 0', fontSize: 13, color: '#bba896', letterSpacing: '0.03em' }}>
              DREAM BISTRO · 經典洋食屋模擬經營 × 現代 HD-2D 移軸光影重製版
            </p>
          </div>
        </div>

        <div>
          <div style={{ fontSize: 12, color: '#f5dda4', fontWeight: 700, marginBottom: 8 }}>
            選擇開店舞台（樣本餐廳）
          </div>
          <div className="scenario-grid">
            {SCENARIO_LIST.map((sc) => (
              <button
                key={sc.id}
                className={`scenario-card ${picked === sc.id ? 'selected' : ''}`}
                onClick={() => handleSelectScenario(sc.id)}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                    <FlagBadge code={sc.flagCode} width={24} height={16} />
                    <strong style={{ fontSize: 14, color: '#f5dda4' }}>{sc.district}</strong>
                  </div>
                  <span style={{ display: 'inline-flex', gap: 1 }}>
                    {Array.from({ length: sc.difficulty }).map((_, i) => (
                      <Star key={i} size={11} fill="#f5d378" color="#f5d378" />
                    ))}
                  </span>
                </div>
                <div style={{ fontSize: 12, color: '#d9cbb8', lineHeight: 1.4 }}>{sc.tagline}</div>
                <div style={{ fontSize: 11, color: '#bba896', marginTop: 'auto', display: 'flex', justifyContent: 'space-between' }}>
                  <span>資金 ${sc.startingCash.toLocaleString()}</span>
                  <span>月租 ${sc.monthlyRent.toLocaleString()}</span>
                </div>
              </button>
            ))}
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, paddingTop: 6, borderTop: '1px solid rgba(200,155,84,0.28)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', minWidth: 0, flex: '1 1 240px' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, minWidth: 0, flex: '1 1 180px', maxWidth: '100%' }}>
              <span style={{ color: '#bba896', flexShrink: 0 }}>店名</span>
              <input
                type="text"
                className="input-brass"
                maxLength={18}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="輸入餐廳名稱"
              />
            </label>
            <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
              <button className={`btn-walnut ${mode === 'standard' ? 'active' : ''}`} onClick={() => setMode('standard')}>
                標準經營
              </button>
              <button className={`btn-walnut ${mode === 'sandbox' ? 'active' : ''}`} onClick={() => setMode('sandbox')}>
                自由沙盒（無限資金）
              </button>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 10 }}>
            {hasAuto && (
              <button className="btn-walnut" onClick={handleContinue}>
                <RotateCcw size={14} /> 繼續上次營業
              </button>
            )}
            <button className="btn-brass" style={{ padding: '10px 22px', fontSize: 15 }} onClick={handleStart}>
              <Play size={16} fill="#1c120b" /> 開始開店營業
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
