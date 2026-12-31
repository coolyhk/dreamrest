import React, { useState } from 'react';
import {
  Activity,
  Gamepad2,
  Monitor,
  RotateCcw,
  Save,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';
import { audioEngine } from '../../audio/AudioEngine';
import { DIFFICULTY_CONFIGS } from '../../sim/expansionCatalogs';
import { SAVE_SLOTS, loadGameFromSlot, saveGameToSlot } from '../../sim/saveStorage';
import type { AntialiasMode, DifficultyLevel, GraphicsPreset, GraphicsSettings } from '../../sim/types';
import { simInstance, useGameStore } from '../../store/gameStore';

const DIFFICULTY_ORDER: DifficultyLevel[] = ['casual', 'normal', 'hard', 'master'];

interface SettingsDrawerProps {
  onRotateCamera: (delta: 1 | -1) => void;
  onResetCamera: () => void;
}

type SettingsTab = 'graphics' | 'controls' | 'audio' | 'saves';

export const SettingsDrawer: React.FC<SettingsDrawerProps> = ({ onRotateCamera, onResetCamera }) => {
  const [tab, setTab] = useState<SettingsTab>('graphics');

  const showTitleScreen = useGameStore((st) => st.showTitleScreen);
  const currentDifficulty = useGameStore((st) => st.snapshot.difficulty);
  const openPanel = useGameStore((st) => st.openPanel);
  const graphics = useGameStore((st) => st.graphics);
  const updateGraphics = useGameStore((st) => st.updateGraphics);
  const applyGraphicsPreset = useGameStore((st) => st.applyGraphicsPreset);
  const controls = useGameStore((st) => st.controls);
  const updateControls = useGameStore((st) => st.updateControls);
  const resetControls = useGameStore((st) => st.resetControls);
  const audio = useGameStore((st) => st.audio);
  const updateAudio = useGameStore((st) => st.updateAudio);
  const saveMetas = useGameStore((st) => st.saveMetas);
  const refreshSaves = useGameStore((st) => st.refreshSaves);
  const syncSnapshot = useGameStore((st) => st.syncSnapshot);
  const showToast = useGameStore((st) => st.showToast);
  const setShowTitleScreen = useGameStore((st) => st.setShowTitleScreen);

  const tabs: Array<{ id: SettingsTab; label: string; icon: React.ReactNode }> = [
    { id: 'graphics', label: '畫質', icon: <Monitor size={13} /> },
    { id: 'controls', label: '操控', icon: <Gamepad2 size={13} /> },
    { id: 'audio', label: '音效', icon: <Volume2 size={13} /> },
    { id: 'saves', label: '存檔', icon: <Save size={13} /> },
  ];

  return (
    <aside className="bistro-hud-panel settings-drawer">
      <div className="folio-header" style={{ padding: '10px 14px' }}>
        <div className="folio-title-group">
          <Sparkles size={16} />
          <h3 className="folio-title" style={{ fontSize: 16 }}>系統設定</h3>
        </div>
        <button className="hud-icon-btn" style={{ width: 28, height: 28 }} onClick={() => openPanel(null)}>
          <X size={14} />
        </button>
      </div>

      {/* Clean 4-Tab Bar */}
      <div className="settings-tabs">
        {tabs.map((t) => (
          <button
            key={t.id}
            className={`settings-tab-btn ${tab === t.id ? 'active' : ''}`}
            onClick={() => {
              audioEngine.playSfx('ui_click');
              setTab(t.id);
            }}
          >
            {t.icon}
            <span>{t.label}</span>
          </button>
        ))}
      </div>

      <div className="folio-scroll" style={{ flex: 1, overflowY: 'auto' }}>
        {/* TAB 1: GRAPHICS QUALITY, RESOLUTION, AA, MATERIALS & FPS */}
        {tab === 'graphics' && (
          <>
            <div className="settings-section">
              <div className="settings-section-title"><Monitor size={13} /> 整體畫質預設（Graphic Quality）</div>
              <div className="settings-btn-grid-4">
                {([
                  ['low', '流暢'],
                  ['medium', '標準'],
                  ['high', '高畫質'],
                  ['ultra', '極致'],
                ] as Array<[GraphicsPreset, string]>).map(([preset, lbl]) => (
                  <button
                    key={preset}
                    className={`btn-walnut ${graphics.qualityPreset === preset ? 'active' : ''}`}
                    style={{ padding: '5px 4px', fontSize: 11 }}
                    onClick={() => {
                      applyGraphicsPreset(preset);
                      showToast(`已套用「${lbl}」畫質預設`);
                    }}
                  >
                    {lbl}
                  </button>
                ))}
              </div>

              <div className="slider-row" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 5, marginTop: 4 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>渲染解像度倍率（Resolution）</span>
                  <strong className="tabular" style={{ color: '#f5d378' }}>{Math.round(graphics.resolutionScale * 100)}%</strong>
                </div>
                <div className="settings-btn-grid-5">
                  {[0.75, 1.0, 1.25, 1.5, 2.0].map((sc) => (
                    <button
                      key={sc}
                      className={`btn-walnut ${Math.abs(graphics.resolutionScale - sc) < 0.01 ? 'active' : ''}`}
                      style={{ padding: '4px 2px', fontSize: 10.5 }}
                      onClick={() => {
                        audioEngine.playSfx('ui_click');
                        updateGraphics({ resolutionScale: sc });
                      }}
                    >
                      {sc === 2.0 ? '200%' : `${Math.round(sc * 100)}%`}
                    </button>
                  ))}
                </div>
              </div>

              <div className="slider-row" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 5, marginTop: 2 }}>
                <span>反鋸齒設定（Antialiasing）</span>
                <div className="settings-btn-grid-4">
                  {([
                    ['off', '關閉'],
                    ['fxaa', 'FXAA'],
                    ['msaa', 'MSAA 4×'],
                    ['msaa_smaa', 'SMAA+'],
                  ] as Array<[AntialiasMode, string]>).map(([mode, lbl]) => (
                    <button
                      key={mode}
                      className={`btn-walnut ${graphics.antialiasMode === mode ? 'active' : ''}`}
                      style={{ padding: '4px 3px', fontSize: 10.5 }}
                      onClick={() => {
                        audioEngine.playSfx('ui_click');
                        updateGraphics({ antialiasMode: mode });
                      }}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>

              <div className="slider-row" style={{ marginTop: 2 }}>
                <span>陰影解析度</span>
                <div style={{ display: 'flex', gap: 4 }}>
                  {([
                    ['low', '關'],
                    ['medium', '1K'],
                    ['high', '2K'],
                    ['ultra', '4K'],
                  ] as Array<[GraphicsSettings['shadowQuality'], string]>).map(([q, lbl]) => (
                    <button
                      key={q}
                      className={`btn-walnut ${graphics.shadowQuality === q ? 'active' : ''}`}
                      style={{ padding: '3px 7px', fontSize: 11 }}
                      onClick={() => {
                        audioEngine.playSfx('ui_click');
                        updateGraphics({ shadowQuality: q });
                      }}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>

              <label className="slider-row">
                <span>寫實 PBR 材質環境反射</span>
                <input
                  type="checkbox"
                  checked={graphics.realisticMaterials}
                  onChange={(e) => updateGraphics({ realisticMaterials: e.target.checked })}
                />
              </label>

              <label className="slider-row">
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  <Activity size={12} color="#68d08f" /> 顯示即時幀數（FPS）
                </span>
                <input
                  type="checkbox"
                  checked={graphics.showFps}
                  onChange={(e) => updateGraphics({ showFps: e.target.checked })}
                />
              </label>
            </div>

            <div className="settings-section">
              <div className="settings-section-title"><Sparkles size={13} /> HD-2D 移軸景深與調色</div>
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
            </div>
          </>
        )}

        {/* TAB 2: GAMEPLAY DIFFICULTY & TOUCH/CAMERA CONTROL SETTINGS */}
        {tab === 'controls' && (
          <div className="settings-section">
            <div className="settings-section-title"><Sparkles size={13} /> 經營難度設定</div>
            <div className="control-option-card">
              <div className="control-option-label">
                目前難度：{DIFFICULTY_CONFIGS[currentDifficulty]?.label ?? '標準經營'}
              </div>
              <div className="control-option-hint">
                {DIFFICULTY_CONFIGS[currentDifficulty]?.description}
              </div>
              <div className="settings-btn-grid-4">
                {DIFFICULTY_ORDER.map((dKey) => {
                  const cfg = DIFFICULTY_CONFIGS[dKey];
                  return (
                    <button
                      key={dKey}
                      className={`btn-walnut ${currentDifficulty === dKey ? 'active' : ''}`}
                      style={{ padding: '5px 4px', fontSize: 11 }}
                      onClick={() => {
                        audioEngine.playSfx('ui_click');
                        simInstance.setDifficulty(dKey);
                        syncSnapshot(true);
                        showToast(`已切換經營難度為「${cfg.label}」`);
                      }}
                    >
                      {cfg.shortLabel}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="settings-section-title" style={{ marginTop: 6 }}><Gamepad2 size={13} /> 觸控與鏡頭方向設定</div>

            <div className="control-option-card">
              <div className="control-option-label">手指左右拖移視角方向</div>
              <div className="control-option-hint">控制單指／滑鼠向左滑動時，畫面平移方向</div>
              <div className="settings-btn-grid-2">
                <button
                  className={`btn-walnut ${!controls.invertPanX ? 'active' : ''}`}
                  style={{ padding: '6px 6px', fontSize: 11 }}
                  onClick={() => {
                    audioEngine.playSfx('ui_click');
                    updateControls({ invertPanX: false });
                  }}
                >
                  自然跟手（左滑向左移）
                </button>
                <button
                  className={`btn-walnut ${controls.invertPanX ? 'active' : ''}`}
                  style={{ padding: '6px 6px', fontSize: 11 }}
                  onClick={() => {
                    audioEngine.playSfx('ui_click');
                    updateControls({ invertPanX: true });
                  }}
                >
                  反向移動（左滑向右看）
                </button>
              </div>
            </div>

            <div className="control-option-card">
              <div className="control-option-label">手指上下拖移視角方向</div>
              <div className="settings-btn-grid-2">
                <button
                  className={`btn-walnut ${!controls.invertPanY ? 'active' : ''}`}
                  style={{ padding: '6px 6px', fontSize: 11 }}
                  onClick={() => {
                    audioEngine.playSfx('ui_click');
                    updateControls({ invertPanY: false });
                  }}
                >
                  自然跟手（標準）
                </button>
                <button
                  className={`btn-walnut ${controls.invertPanY ? 'active' : ''}`}
                  style={{ padding: '6px 6px', fontSize: 11 }}
                  onClick={() => {
                    audioEngine.playSfx('ui_click');
                    updateControls({ invertPanY: true });
                  }}
                >
                  上下反轉
                </button>
              </div>
            </div>

            <div className="control-option-card">
              <div className="control-option-label">鏡頭旋轉方向（雙指旋轉／右鍵拖曳）</div>
              <div className="control-option-hint">自訂手指向左扭轉或滑鼠右鍵向左拖時係轉左定轉右</div>
              <div className="settings-btn-grid-2">
                <button
                  className={`btn-walnut ${!controls.invertRotate ? 'active' : ''}`}
                  style={{ padding: '6px 6px', fontSize: 11 }}
                  onClick={() => {
                    audioEngine.playSfx('ui_click');
                    updateControls({ invertRotate: false });
                  }}
                >
                  手指向左＝向左轉
                </button>
                <button
                  className={`btn-walnut ${controls.invertRotate ? 'active' : ''}`}
                  style={{ padding: '6px 6px', fontSize: 11 }}
                  onClick={() => {
                    audioEngine.playSfx('ui_click');
                    updateControls({ invertRotate: true });
                  }}
                >
                  手指向左＝向右轉
                </button>
              </div>
            </div>

            <label className="slider-row" style={{ marginTop: 4 }}>
              <span>拖曳靈敏度（{controls.panSensitivity.toFixed(1)}×）</span>
              <input
                type="range"
                min={0.5}
                max={2.0}
                step={0.1}
                value={controls.panSensitivity}
                onChange={(e) => updateControls({ panSensitivity: Number(e.target.value) })}
              />
            </label>

            <label className="slider-row">
              <span>縮放靈敏度（{controls.zoomSensitivity.toFixed(1)}×）</span>
              <input
                type="range"
                min={0.5}
                max={2.0}
                step={0.1}
                value={controls.zoomSensitivity}
                onChange={(e) => updateControls({ zoomSensitivity: Number(e.target.value) })}
              />
            </label>

            {!showTitleScreen && (
              <div className="slider-row" style={{ marginTop: 4 }}>
                <span>快速調整視角</span>
                <div style={{ display: 'flex', gap: 4 }}>
                  <button className="btn-walnut" style={{ padding: '3px 8px' }} onClick={() => onRotateCamera(-1)}>左轉 Q</button>
                  <button className="btn-walnut" style={{ padding: '3px 8px' }} onClick={onResetCamera}>重置</button>
                  <button className="btn-walnut" style={{ padding: '3px 8px' }} onClick={() => onRotateCamera(1)}>右轉 E</button>
                </div>
              </div>
            )}

            <button
              className="btn-walnut"
              style={{ marginTop: 6, width: '100%' }}
              onClick={() => {
                resetControls();
                showToast('已恢復預設操控方向與靈敏度');
              }}
            >
              <RotateCcw size={12} /> 重置預設操控設定
            </button>
          </div>
        )}

        {/* TAB 3: AUDIO CONTROLS */}
        {tab === 'audio' && (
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
        )}

        {/* TAB 4: .BIW SAVE SLOTS */}
        {tab === 'saves' && (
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
                    {!showTitleScreen && (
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
                    )}
                    {meta && (
                      <button
                        className="btn-walnut"
                        style={{ padding: '3px 7px', fontSize: 11 }}
                        onClick={() => {
                          const loaded = loadGameFromSlot(slot.slotId);
                          if (loaded) {
                            simInstance.deserialize(loaded);
                            simInstance.setSpeed(1);
                            audioEngine.playSfx('day_open');
                            setShowTitleScreen(false);
                            openPanel(null);
                            syncSnapshot(true);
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
            {!showTitleScreen && (
              <button
                className="btn-brass"
                style={{ marginTop: 4 }}
                onClick={() => {
                  openPanel(null);
                  setShowTitleScreen(true);
                }}
              >
                返回主選單 / 切換舞台
              </button>
            )}
          </div>
        )}
      </div>
    </aside>
  );
};
