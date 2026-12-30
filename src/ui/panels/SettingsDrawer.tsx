import React from 'react';
import { Monitor, Save, Sparkles, Volume2, X } from 'lucide-react';
import { audioEngine } from '../../audio/AudioEngine';
import { SAVE_SLOTS, loadGameFromSlot, saveGameToSlot } from '../../sim/saveStorage';
import type { GraphicsSettings } from '../../sim/types';
import { simInstance, useGameStore } from '../../store/gameStore';

interface SettingsDrawerProps {
  onRotateCamera: (delta: 1 | -1) => void;
  onResetCamera: () => void;
}

export const SettingsDrawer: React.FC<SettingsDrawerProps> = ({ onRotateCamera, onResetCamera }) => {
  const openPanel = useGameStore((st) => st.openPanel);
  const graphics = useGameStore((st) => st.graphics);
  const updateGraphics = useGameStore((st) => st.updateGraphics);
  const audio = useGameStore((st) => st.audio);
  const updateAudio = useGameStore((st) => st.updateAudio);
  const saveMetas = useGameStore((st) => st.saveMetas);
  const refreshSaves = useGameStore((st) => st.refreshSaves);
  const syncSnapshot = useGameStore((st) => st.syncSnapshot);
  const showToast = useGameStore((st) => st.showToast);
  const setShowTitleScreen = useGameStore((st) => st.setShowTitleScreen);

  return (
    <aside className="bistro-hud-panel settings-drawer">
      <div className="folio-header" style={{ padding: '10px 14px' }}>
        <div className="folio-title-group">
          <Sparkles size={16} />
          <h3 className="folio-title" style={{ fontSize: 16 }}>視覺與設定</h3>
        </div>
        <button className="hud-icon-btn" style={{ width: 26, height: 26 }} onClick={() => openPanel(null)}>
          <X size={14} />
        </button>
      </div>

      <div className="folio-scroll" style={{ flex: 1, overflowY: 'auto' }}>
        {/* HD-2D Live Graphics Controls */}
        <div className="settings-section">
          <div className="settings-section-title"><Monitor size={13} /> HD-2D 畫面特效（即時預覽）</div>
          <label className="slider-row">
            <span>移軸景深（Tilt-Shift）</span>
            <input
              type="checkbox"
              checked={graphics.tiltShiftEnabled}
              onChange={(e) => updateGraphics({ tiltShiftEnabled: e.target.checked })}
            />
          </label>
          <label className="slider-row">
            <span>景深模糊強度</span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={graphics.tiltShiftStrength}
              onChange={(e) => updateGraphics({ tiltShiftStrength: Number(e.target.value) })}
            />
          </label>
          <label className="slider-row">
            <span>暖光泛光（Bloom）</span>
            <input
              type="checkbox"
              checked={graphics.bloomEnabled}
              onChange={(e) => updateGraphics({ bloomEnabled: e.target.checked })}
            />
          </label>
          <label className="slider-row">
            <span>泛光強度</span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={graphics.bloomIntensity}
              onChange={(e) => updateGraphics({ bloomIntensity: Number(e.target.value) })}
            />
          </label>
          <div className="slider-row">
            <span>陰影品質</span>
            <div style={{ display: 'flex', gap: 4 }}>
              {([['low', '關閉'], ['medium', '中'], ['high', '高']] as const).map(([q, lbl]) => (
                <button
                  key={q}
                  className={`btn-walnut ${graphics.shadowQuality === q ? 'active' : ''}`}
                  style={{ padding: '3px 8px', fontSize: 11 }}
                  onClick={() => updateGraphics({ shadowQuality: q })}
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>
          <div className="slider-row" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 5 }}>
            <span>色彩分級濾鏡</span>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 4 }}>
              {([
                ['classic_warm', '經典暖洋食'],
                ['paris_dusk', '巴黎黃昏'],
                ['tokyo_neon', '東京霓虹'],
                ['daylight', '自然日光'],
              ] as Array<[GraphicsSettings['colorGrade'], string]>).map(([g, lbl]) => (
                <button
                  key={g}
                  className={`btn-walnut ${graphics.colorGrade === g ? 'active' : ''}`}
                  style={{ padding: '4px 6px', fontSize: 11 }}
                  onClick={() => updateGraphics({ colorGrade: g })}
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>
          <div className="slider-row">
            <span>鏡頭視角</span>
            <div style={{ display: 'flex', gap: 4 }}>
              <button className="btn-walnut" style={{ padding: '3px 8px' }} onClick={() => onRotateCamera(-1)}>左轉 Q</button>
              <button className="btn-walnut" style={{ padding: '3px 8px' }} onClick={onResetCamera}>重置</button>
              <button className="btn-walnut" style={{ padding: '3px 8px' }} onClick={() => onRotateCamera(1)}>右轉 E</button>
            </div>
          </div>
        </div>

        {/* Audio Controls */}
        <div className="settings-section">
          <div className="settings-section-title"><Volume2 size={13} /> 音效與咖啡館爵士配樂</div>
          <label className="slider-row">
            <span>主音量</span>
            <input type="range" min={0} max={1} step={0.05} value={audio.masterVolume} onChange={(e) => updateAudio({ masterVolume: Number(e.target.value) })} />
          </label>
          <label className="slider-row">
            <span>背景音樂 BGM</span>
            <input type="range" min={0} max={1} step={0.05} value={audio.bgmVolume} onChange={(e) => updateAudio({ bgmVolume: Number(e.target.value) })} />
          </label>
          <label className="slider-row">
            <span>操作音效 SFX</span>
            <input type="range" min={0} max={1} step={0.05} value={audio.sfxVolume} onChange={(e) => updateAudio({ sfxVolume: Number(e.target.value) })} />
          </label>
          <label className="slider-row">
            <span>餐廳環境音</span>
            <input type="range" min={0} max={1} step={0.05} value={audio.ambienceVolume} onChange={(e) => updateAudio({ ambienceVolume: Number(e.target.value) })} />
          </label>
        </div>

        {/* .BIW Save Slots */}
        <div className="settings-section">
          <div className="settings-section-title"><Save size={13} /> 存檔管理（.BIW 經典格式）</div>
          {SAVE_SLOTS.map((slot) => {
            const meta = saveMetas[slot.slotId];
            return (
              <div
                key={slot.slotId}
                style={{
                  padding: '6px 8px',
                  borderRadius: 6,
                  background: 'rgba(255,255,255,0.04)',
                  border: '1px solid rgba(200,155,84,0.22)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 6,
                  fontSize: 11,
                }}
              >
                <div>
                  <div style={{ fontWeight: 700, color: '#f5dda4' }}>{slot.fileName}</div>
                  <div style={{ color: '#bba896' }}>
                    {meta ? `${meta.restaurantName} · ${meta.month}/${meta.dayOfMonth} · $${meta.cash.toLocaleString()}` : '（空白存檔）'}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 4 }}>
                  <button
                    className="btn-walnut"
                    style={{ padding: '3px 7px', fontSize: 11 }}
                    onClick={() => {
                      saveGameToSlot(slot.slotId, simInstance.serialize());
                      audioEngine.playSfx('cash_register');
                      refreshSaves();
                      showToast(`已儲存至 ${slot.fileName}`);
                    }}
                  >
                    存檔
                  </button>
                  {meta && (
                    <button
                      className="btn-walnut"
                      style={{ padding: '3px 7px', fontSize: 11 }}
                      onClick={() => {
                        const loaded = loadGameFromSlot(slot.slotId);
                        if (loaded) {
                          simInstance.deserialize(loaded);
                          audioEngine.playSfx('day_open');
                          syncSnapshot();
                          showToast(`已讀取 ${slot.fileName}`);
                        }
                      }}
                    >
                      讀檔
                    </button>
                  )}
                </div>
              </div>
            );
          })}
          <button
            className="btn-brass"
            style={{ marginTop: 4 }}
            onClick={() => {
              openPanel(null);
              setShowTitleScreen(true);
            }}
          >
            切換舞台 / 開啟新餐廳
          </button>
        </div>
      </div>
    </aside>
  );
};
