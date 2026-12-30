import React, { useState } from 'react';
import { Award, UserMinus, UserPlus, X } from 'lucide-react';
import { SHOWCASE_ART } from '../../art/showcaseAssets';
import { audioEngine } from '../../audio/AudioEngine';
import { calcFairDailyWage } from '../../sim/formulas';
import { simInstance, useGameStore } from '../../store/gameStore';

export const StaffPanel: React.FC = () => {
  const s = useGameStore((st) => st.snapshot);
  const openPanel = useGameStore((st) => st.openPanel);
  const syncSnapshot = useGameStore((st) => st.syncSnapshot);
  const showToast = useGameStore((st) => st.showToast);

  const [tab, setTab] = useState<'chef' | 'waiter' | 'recruit'>('chef');

  const hiredChefs = s.staff.filter((m) => m.hired && m.role === 'chef');
  const hiredWaiters = s.staff.filter((m) => m.hired && m.role === 'waiter');
  const candidates = s.staff.filter((m) => !m.hired);

  const moraleIcon = (m: number) => (m >= 65 ? '😊' : m >= 35 ? '😐' : '😣');

  return (
    <div className="folio-backdrop" onClick={() => openPanel(null)}>
      <div className="bistro-parchment folio-modal" onClick={(e) => e.stopPropagation()}>
        <div className="folio-header">
          <div className="folio-title-group">
            <h2 className="folio-title">人事管理與人才招募</h2>
            <span className="folio-subtitle">
              主廚 {hiredChefs.length} 名 · 服務生 {hiredWaiters.length} 名 ｜ 調配職務分工、特訓與薪資
            </span>
          </div>
          <button className="hud-icon-btn" onClick={() => openPanel(null)}>
            <X size={16} />
          </button>
        </div>

        <div className="folio-tabs">
          <button className={`btn-parchment ${tab === 'chef' ? 'active' : ''}`} onClick={() => setTab('chef')}>
            內場主廚 ({hiredChefs.length})
          </button>
          <button className={`btn-parchment ${tab === 'waiter' ? 'active' : ''}`} onClick={() => setTab('waiter')}>
            外場服務生 ({hiredWaiters.length})
          </button>
          <button className={`btn-parchment ${tab === 'recruit' ? 'active' : ''}`} onClick={() => setTab('recruit')}>
            人才招募面試 ({candidates.length})
          </button>
        </div>

        <div className="folio-body folio-scroll">
          {tab === 'chef' && (
            <div className="card-grid-2">
              {hiredChefs.map((m) => (
                <div key={m.id} className="parchment-card">
                  <div style={{ display: 'flex', gap: 12 }}>
                    <img src={SHOWCASE_ART[m.avatarId]} alt={m.name} className="staff-portrait" />
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <strong style={{ fontSize: 15 }}>{m.name} <span style={{ fontSize: 11, color: '#634f42' }}>Lv.{m.level}</span></strong>
                        <span title={`士氣 ${Math.round(m.morale)}`}>{moraleIcon(m.morale)} {Math.round(m.morale)}</span>
                      </div>
                      <div style={{ fontSize: 11, color: '#634f42', marginTop: 2 }}>{m.bio}</div>
                      <div style={{ display: 'flex', gap: 4, marginTop: 5, flexWrap: 'wrap' }}>
                        {m.traits.map((t) => <span key={t} className="tag-pill tag-fair">{t}</span>)}
                      </div>
                    </div>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                    <StatBar label="廚藝" value={m.stats.technique} />
                    <StatBar label="機動" value={m.stats.mobility} />
                    <StatBar label="穩定" value={m.stats.stability} />
                    <StatBar label="體力" value={Math.round(m.stamina)} color="#3b82b8" />
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, paddingTop: 6, borderTop: '1px dashed rgba(125,93,46,0.3)' }}>
                    <span className="tabular" style={{ fontSize: 12 }}>
                      日薪：<strong>${m.dailyWage}</strong>（行情 ${calcFairDailyWage(m)}）
                    </span>
                    <div style={{ display: 'flex', gap: 5 }}>
                      <button
                        className="btn-parchment"
                        onClick={() => {
                          simInstance.updateStaffWage(m.id, m.dailyWage + 50);
                          audioEngine.playSfx('ui_click');
                          syncSnapshot();
                        }}
                      >
                        加薪+50
                      </button>
                      <button
                        className="btn-brass"
                        style={{ padding: '4px 9px', fontSize: 12 }}
                        onClick={() => {
                          if (simInstance.trainStaff(m.id)) {
                            audioEngine.playSfx('customer_happy');
                            syncSnapshot();
                            showToast(`${m.name} 完成特訓！`);
                          } else {
                            audioEngine.playSfx('build_invalid');
                            showToast('資金不足（特訓需 $2,500）');
                          }
                        }}
                      >
                        <Award size={12} /> 特訓 $2,500
                      </button>
                      <button
                        className="btn-parchment"
                        onClick={() => {
                          if (simInstance.fireStaff(m.id)) {
                            audioEngine.playSfx('ui_click');
                            syncSnapshot();
                          } else {
                            showToast('至少須保留 1 位主廚！');
                          }
                        }}
                        title="解雇"
                      >
                        <UserMinus size={13} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab === 'waiter' && (
            <div className="card-grid-2">
              {hiredWaiters.map((m) => (
                <div key={m.id} className="parchment-card">
                  <div style={{ display: 'flex', gap: 12 }}>
                    <img src={SHOWCASE_ART[m.avatarId]} alt={m.name} className="staff-portrait" />
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <strong style={{ fontSize: 15 }}>
                          <span style={{ display: 'inline-block', width: 9, height: 9, borderRadius: '50%', background: m.badgeColor, marginRight: 6 }} />
                          {m.name} <span style={{ fontSize: 11, color: '#634f42' }}>Lv.{m.level}</span>
                        </strong>
                        <span>{moraleIcon(m.morale)} {Math.round(m.morale)}</span>
                      </div>
                      <div style={{ fontSize: 11, color: '#634f42', marginTop: 2 }}>{m.bio}</div>
                    </div>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                    <StatBar label="機動" value={m.stats.mobility} />
                    <StatBar label="觀察" value={m.stats.observation} />
                    <StatBar label="魅力" value={m.stats.charm} />
                    <StatBar label="體力" value={Math.round(m.stamina)} color="#3b82b8" />
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 12, background: '#f5ebd8', padding: '6px 8px', borderRadius: 6 }}>
                    <strong>職責：</strong>
                    {([
                      ['host', '帶位'],
                      ['cashier', '收銀'],
                      ['serve', '上菜'],
                      ['clean', '清潔'],
                    ] as const).map(([key, label]) => (
                      <label key={key} style={{ display: 'flex', alignItems: 'center', gap: 3, cursor: 'pointer' }}>
                        <input
                          type="checkbox"
                          checked={m.duties[key]}
                          onChange={(e) => {
                            audioEngine.playSfx('ui_click');
                            simInstance.updateWaiterDuties(m.id, { [key]: e.target.checked });
                            syncSnapshot();
                          }}
                        />
                        {label}
                      </label>
                    ))}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                    <span className="tabular" style={{ fontSize: 12 }}>日薪：<strong>${m.dailyWage}</strong></span>
                    <div style={{ display: 'flex', gap: 5 }}>
                      <button
                        className="btn-brass"
                        style={{ padding: '4px 9px', fontSize: 12 }}
                        onClick={() => {
                          if (simInstance.trainStaff(m.id)) {
                            audioEngine.playSfx('customer_happy');
                            syncSnapshot();
                            showToast(`${m.name} 完成特訓！`);
                          } else showToast('資金不足（$2,500）');
                        }}
                      >
                        <Award size={12} /> 特訓 $2,500
                      </button>
                      <button
                        className="btn-parchment"
                        onClick={() => {
                          if (simInstance.fireStaff(m.id)) syncSnapshot();
                          else showToast('至少須保留 1 位服務生！');
                        }}
                      >
                        <UserMinus size={13} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab === 'recruit' && (
            <div className="card-grid-2">
              {candidates.map((m) => {
                const locked = s.starRating < m.unlockStar;
                return (
                  <div key={m.id} className="parchment-card" style={{ opacity: locked ? 0.62 : 1 }}>
                    <div style={{ display: 'flex', gap: 12 }}>
                      <img src={SHOWCASE_ART[m.avatarId]} alt={m.name} className="staff-portrait" />
                      <div style={{ flex: 1 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <strong>{m.name}</strong>
                          <span className={`tag-pill ${m.role === 'chef' ? 'tag-high' : 'tag-bargain'}`}>
                            {m.role === 'chef' ? '主廚應徵' : '服務生應徵'}
                          </span>
                        </div>
                        <div style={{ fontSize: 12, color: '#4a382b', margin: '4px 0' }}>「{m.bio}」</div>
                        <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                          {m.traits.map((t) => <span key={t} className="tag-pill tag-fair">{t}</span>)}
                        </div>
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: 6, borderTop: '1px dashed rgba(125,93,46,0.3)' }}>
                      <span className="tabular" style={{ fontSize: 12 }}>
                        簽約金：<strong>${m.signingFee.toLocaleString()}</strong> · 日薪 ${m.dailyWage}
                      </span>
                      <button
                        className="btn-brass"
                        style={{ padding: '5px 11px', fontSize: 12 }}
                        disabled={locked || s.cash < m.signingFee}
                        onClick={() => {
                          if (simInstance.hireStaff(m.id)) {
                            audioEngine.playSfx('day_open');
                            syncSnapshot();
                            showToast(`已錄用「${m.name}」！`);
                          }
                        }}
                      >
                        <UserPlus size={13} /> {locked ? `需 ${m.unlockStar}★` : '錄用聘請'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const StatBar: React.FC<{ label: string; value: number; color?: string }> = ({ label, value, color }) => (
  <div className="stat-row">
    <span style={{ minWidth: 28 }}>{label}</span>
    <div className="stat-bar-track">
      <div className="stat-bar-fill" style={{ width: `${Math.min(100, value)}%`, background: color }} />
    </div>
    <span className="tabular" style={{ minWidth: 22, textAlign: 'right' }}>{value}</span>
  </div>
);
