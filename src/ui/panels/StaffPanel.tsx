import React, { useState } from 'react';
import { Award, RefreshCw, Shield, Sparkles, UserMinus, UserPlus, X } from 'lucide-react';
import { getNationPortrait } from '../../art/customerPortraits';
import { SHOWCASE_ART } from '../../art/showcaseAssets';
import { audioEngine } from '../../audio/AudioEngine';
import {
  CONSUMABLE_BY_ID,
  EQUIPMENT_BY_ID,
  NATIONALITY_META,
} from '../../sim/expansionCatalogs';
import { calcFairDailyWage, getEffectiveStaffStats } from '../../sim/formulas';
import type { EquipmentSlot, StaffMember } from '../../sim/types';
import { simInstance, useGameStore } from '../../store/gameStore';

const RARITY_LABELS: Record<string, { text: string; bg: string; fg: string }> = {
  legendary: { text: 'SSR 傳奇', bg: 'rgba(218,165,32,0.22)', fg: '#8f5a00' },
  rare: { text: 'SR 精銳', bg: 'rgba(130,88,210,0.16)', fg: '#5a32a3' },
  common: { text: 'R 潛力', bg: 'rgba(120,100,80,0.14)', fg: '#5e4a3a' },
};

export const StaffPanel: React.FC = () => {
  const s = useGameStore((st) => st.snapshot);
  const openPanel = useGameStore((st) => st.openPanel);
  const syncSnapshot = useGameStore((st) => st.syncSnapshot);
  const showToast = useGameStore((st) => st.showToast);

  const [tab, setTab] = useState<'chef' | 'waiter' | 'recruit'>('chef');
  const [equipPicker, setEquipPicker] = useState<{ staffId: string; slot: EquipmentSlot } | null>(null);

  const hiredChefs = s.staff.filter((m) => m.hired && m.role === 'chef');
  const hiredWaiters = s.staff.filter((m) => m.hired && m.role === 'waiter');
  const candidates = s.staff.filter((m) => !m.hired);

  const consumableEntries = Object.entries(s.ownedConsumables).filter(([, qty]) => qty > 0);
  const moraleIcon = (m: number) => (m >= 65 ? '😊' : m >= 35 ? '😐' : '😣');

  const getStaffPortrait = (m: StaffMember) =>
    m.portraitId ? getNationPortrait(m.portraitId) : SHOWCASE_ART[m.avatarId];

  const renderEquipSlots = (m: StaffMember) => {
    const toolOwned = m.equippedToolUid ? s.ownedEquipment.find((e) => e.uid === m.equippedToolUid) : null;
    const attireOwned = m.equippedAttireUid ? s.ownedEquipment.find((e) => e.uid === m.equippedAttireUid) : null;
    const toolDef = toolOwned ? EQUIPMENT_BY_ID[toolOwned.defId] : null;
    const attireDef = attireOwned ? EQUIPMENT_BY_ID[attireOwned.defId] : null;

    const isPickingHere = equipPicker?.staffId === m.id;
    const availableForSlot = isPickingHere
      ? s.ownedEquipment.filter((e) => {
          const def = EQUIPMENT_BY_ID[e.defId];
          return def && def.slot === equipPicker.slot;
        })
      : [];

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 4 }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
          <button
            className="btn-parchment"
            style={{ justifyContent: 'space-between', padding: '4px 8px', fontSize: 11, textAlign: 'left' }}
            onClick={() =>
              setEquipPicker(
                isPickingHere && equipPicker?.slot === 'tool' ? null : { staffId: m.id, slot: 'tool' }
              )
            }
          >
            <span>
              <Shield size={11} style={{ marginRight: 4, verticalAlign: 'middle' }} />
              {toolDef ? `${toolDef.icon} ${toolDef.name}` : '主手工具：空'}
            </span>
            <span style={{ fontSize: 10, color: '#7d5d2e' }}>{toolDef ? '更換' : '裝備'}</span>
          </button>

          <button
            className="btn-parchment"
            style={{ justifyContent: 'space-between', padding: '4px 8px', fontSize: 11, textAlign: 'left' }}
            onClick={() =>
              setEquipPicker(
                isPickingHere && equipPicker?.slot === 'attire' ? null : { staffId: m.id, slot: 'attire' }
              )
            }
          >
            <span>
              <Sparkles size={11} style={{ marginRight: 4, verticalAlign: 'middle' }} />
              {attireDef ? `${attireDef.icon} ${attireDef.name}` : '服飾配備：空'}
            </span>
            <span style={{ fontSize: 10, color: '#7d5d2e' }}>{attireDef ? '更換' : '裝備'}</span>
          </button>
        </div>

        {isPickingHere && (
          <div
            style={{
              background: '#fdf4e2',
              border: '1px solid #c89b54',
              borderRadius: 8,
              padding: 8,
              display: 'flex',
              flexDirection: 'column',
              gap: 5,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 11, fontWeight: 700 }}>
              <span>選擇{equipPicker.slot === 'tool' ? '主手工具' : '服飾配備'}</span>
              <div style={{ display: 'flex', gap: 5 }}>
                {((equipPicker.slot === 'tool' && toolOwned) || (equipPicker.slot === 'attire' && attireOwned)) && (
                  <button
                    className="btn-parchment"
                    style={{ fontSize: 10, padding: '2px 6px' }}
                    onClick={() => {
                      simInstance.unequipItem(m.id, equipPicker.slot);
                      audioEngine.playSfx('ui_click');
                      syncSnapshot();
                      setEquipPicker(null);
                    }}
                  >
                    卸下
                  </button>
                )}
                <button
                  className="btn-parchment"
                  style={{ fontSize: 10, padding: '2px 6px' }}
                  onClick={() => setEquipPicker(null)}
                >
                  關閉
                </button>
              </div>
            </div>
            {availableForSlot.length === 0 ? (
              <div style={{ fontSize: 11, color: '#634f42' }}>
                暫無此部位裝備，請前往「🎁 工坊」抽盲盒取得強力裝備！
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                {availableForSlot.map((owned) => {
                  const def = EQUIPMENT_BY_ID[owned.defId];
                  if (!def) return null;
                  const holder = owned.equippedByStaffId
                    ? s.staff.find((st) => st.id === owned.equippedByStaffId)
                    : null;
                  const isMine = owned.equippedByStaffId === m.id;
                  return (
                    <button
                      key={owned.uid}
                      className="btn-parchment"
                      style={{
                        justifyContent: 'space-between',
                        fontSize: 11,
                        padding: '4px 7px',
                        background: isMine ? '#f2dfb8' : undefined,
                      }}
                      onClick={() => {
                        const res = simInstance.equipItem(m.id, owned.uid);
                        if (res.ok) {
                          audioEngine.playSfx('customer_happy');
                          syncSnapshot();
                          setEquipPicker(null);
                          showToast(`已為 ${m.name} 裝備「${def.name}」！`);
                        }
                      }}
                    >
                      <span>
                        [{def.rarity}] {def.icon} <strong>{def.name}</strong> · {def.description}
                      </span>
                      <span style={{ fontSize: 10, color: isMine ? '#246b42' : '#7d5d2e', whiteSpace: 'nowrap' }}>
                        {isMine ? '已裝備' : holder ? `(${holder.name}配戴中)` : '點此裝備'}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  const renderConsumableBar = (m: StaffMember) => {
    const staffBooks = consumableEntries.filter(([cid]) => CONSUMABLE_BY_ID[cid]?.target === 'staff');
    if (staffBooks.length === 0) return null;
    return (
      <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', alignItems: 'center', marginTop: 2 }}>
        <span style={{ fontSize: 10, color: '#634f42', fontWeight: 700 }}>使用秘笈：</span>
        {staffBooks.map(([cid, qty]) => {
          const def = CONSUMABLE_BY_ID[cid];
          if (!def) return null;
          return (
            <button
              key={cid}
              className="btn-parchment"
              style={{ fontSize: 10, padding: '2px 7px' }}
              title={def.description}
              onClick={() => {
                const res = simInstance.useConsumable(cid, m.id);
                if (res.ok) {
                  audioEngine.playSfx('star_upgrade');
                  syncSnapshot();
                  showToast(`${m.name} 使用了「${def.name}」，屬性永久上升！`);
                }
              }}
            >
              {def.icon} {def.name} ×{qty}
            </button>
          );
        })}
      </div>
    );
  };

  const teamElixirQty = s.ownedConsumables.elixir_team_energy ?? 0;

  return (
    <div className="folio-backdrop" onClick={() => openPanel(null)}>
      <div className="bistro-parchment folio-modal" onClick={(e) => e.stopPropagation()}>
        <div className="folio-header">
          <div className="folio-title-group">
            <h2 className="folio-title">人事管理、員工裝備與國際招募</h2>
            <span className="folio-subtitle">
              主廚 {hiredChefs.length} 名 · 侍應 {hiredWaiters.length} 名 · 裝備庫 {s.ownedEquipment.length} 件 ｜ 配戴裝備與研讀秘笈全面強化團隊
            </span>
          </div>
          <button className="hud-icon-btn" onClick={() => openPanel(null)}>
            <X size={16} />
          </button>
        </div>

        <div className="folio-tabs" style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            <button className={`btn-parchment ${tab === 'chef' ? 'active' : ''}`} onClick={() => setTab('chef')}>
              內場主廚 ({hiredChefs.length})
            </button>
            <button className={`btn-parchment ${tab === 'waiter' ? 'active' : ''}`} onClick={() => setTab('waiter')}>
              外場服務生 ({hiredWaiters.length})
            </button>
            <button className={`btn-parchment ${tab === 'recruit' ? 'active' : ''}`} onClick={() => setTab('recruit')}>
              國際隨機招募 ({candidates.length})
            </button>
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            {teamElixirQty > 0 && (
              <button
                className="btn-brass"
                style={{ padding: '4px 10px', fontSize: 12 }}
                onClick={() => {
                  const res = simInstance.useConsumable('elixir_team_energy');
                  if (res.ok) {
                    audioEngine.playSfx('star_upgrade');
                    syncSnapshot();
                    showToast('全體員工瞬間恢復 100% 體力並士氣大振！');
                  }
                }}
              >
                ⚡ 全體提神特飲 (×{teamElixirQty})
              </button>
            )}
            <button
              className="btn-parchment"
              style={{ fontSize: 12 }}
              onClick={() => openPanel('workshop')}
            >
              🎁 前往盲盒抽裝備
            </button>
          </div>
        </div>

        <div className="folio-body folio-scroll">
          {tab === 'chef' && (
            <div className="card-grid-2">
              {hiredChefs.map((m) => {
                const eff = getEffectiveStaffStats(m, s.ownedEquipment);
                const nat = m.nationality ? NATIONALITY_META[m.nationality] : null;
                return (
                  <div key={m.id} className="parchment-card">
                    <div style={{ display: 'flex', gap: 12 }}>
                      <img src={getStaffPortrait(m)} alt={m.name} className="staff-portrait" />
                      <div style={{ flex: 1 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <strong style={{ fontSize: 15 }}>
                            {nat ? `${nat.flag} ` : ''}
                            {m.name} <span style={{ fontSize: 11, color: '#634f42' }}>Lv.{m.level}</span>
                          </strong>
                          <span title={`士氣 ${Math.round(m.morale)}`}>{moraleIcon(m.morale)} {Math.round(m.morale)}</span>
                        </div>
                        <div style={{ fontSize: 11, color: '#634f42', marginTop: 2 }}>{m.bio}</div>
                        <div style={{ display: 'flex', gap: 4, marginTop: 5, flexWrap: 'wrap' }}>
                          {m.traits.map((t) => <span key={t} className="tag-pill tag-fair">{t}</span>)}
                        </div>
                      </div>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                      <StatBar label="廚藝" value={eff.technique} bonus={eff.technique - m.stats.technique} />
                      <StatBar label="機動" value={eff.mobility} bonus={eff.mobility - m.stats.mobility} />
                      <StatBar label="穩定" value={eff.stability} bonus={eff.stability - m.stats.stability} />
                      <StatBar label="體力" value={Math.round(m.stamina)} color="#3b82b8" />
                    </div>
                    {renderEquipSlots(m)}
                    {renderConsumableBar(m)}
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
                );
              })}
            </div>
          )}

          {tab === 'waiter' && (
            <div className="card-grid-2">
              {hiredWaiters.map((m) => {
                const eff = getEffectiveStaffStats(m, s.ownedEquipment);
                const nat = m.nationality ? NATIONALITY_META[m.nationality] : null;
                return (
                  <div key={m.id} className="parchment-card">
                    <div style={{ display: 'flex', gap: 12 }}>
                      <img src={getStaffPortrait(m)} alt={m.name} className="staff-portrait" />
                      <div style={{ flex: 1 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <strong style={{ fontSize: 15 }}>
                            <span style={{ display: 'inline-block', width: 9, height: 9, borderRadius: '50%', background: m.badgeColor, marginRight: 6 }} />
                            {nat ? `${nat.flag} ` : ''}
                            {m.name} <span style={{ fontSize: 11, color: '#634f42' }}>Lv.{m.level}</span>
                          </strong>
                          <span>{moraleIcon(m.morale)} {Math.round(m.morale)}</span>
                        </div>
                        <div style={{ fontSize: 11, color: '#634f42', marginTop: 2 }}>{m.bio}</div>
                      </div>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                      <StatBar label="機動" value={eff.mobility} bonus={eff.mobility - m.stats.mobility} />
                      <StatBar label="觀察" value={eff.observation} bonus={eff.observation - m.stats.observation} />
                      <StatBar label="魅力" value={eff.charm} bonus={eff.charm - m.stats.charm} />
                      <StatBar label="體力" value={Math.round(m.stamina)} color="#3b82b8" />
                    </div>
                    {renderEquipSlots(m)}
                    {renderConsumableBar(m)}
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
                );
              })}
            </div>
          )}

          {tab === 'recruit' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  background: '#fdf4e2',
                  border: '1px solid rgba(180,136,70,0.45)',
                  borderRadius: 8,
                  padding: '8px 12px',
                  gap: 8,
                  flexWrap: 'wrap',
                }}
              >
                <span style={{ fontSize: 12, color: '#4a382b' }}>
                  🌍 每次開局隨機生成來自 <strong>🇺🇸美 🇬🇧英 🇯🇵日 🇨🇳中 🇭🇰港</strong> 五國的人材，隨時可重新刊登招募刷新候選人！
                </span>
                <button
                  className="btn-brass"
                  style={{ padding: '5px 11px', fontSize: 12 }}
                  onClick={() => {
                    const res = simInstance.refreshCandidates(true);
                    if (res.ok) {
                      audioEngine.playSfx('ui_panel', { variant: 'open' });
                      syncSnapshot();
                      showToast('已刷新新一輪國際應徵名單！');
                    } else {
                      audioEngine.playSfx('build_invalid');
                      showToast(res.reason ?? '刷新失敗');
                    }
                  }}
                >
                  <RefreshCw size={13} /> 刷新應徵名單 ({s.gameMode === 'sandbox' ? '免費' : '$1,200'})
                </button>
              </div>

              <div className="card-grid-2">
                {candidates.map((m) => {
                  const locked = s.starRating < m.unlockStar;
                  const nat = m.nationality ? NATIONALITY_META[m.nationality] : null;
                  const rar = RARITY_LABELS[m.rarity ?? 'common'] ?? RARITY_LABELS.common;
                  return (
                    <div key={m.id} className="parchment-card" style={{ opacity: locked ? 0.62 : 1 }}>
                      <div style={{ display: 'flex', gap: 12 }}>
                        <img src={getStaffPortrait(m)} alt={m.name} className="staff-portrait" />
                        <div style={{ flex: 1 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 4 }}>
                            <strong>
                              {nat ? `${nat.flag} ` : ''}
                              {m.name}
                            </strong>
                            <div style={{ display: 'flex', gap: 4 }}>
                              <span
                                className="tag-pill"
                                style={{ background: rar.bg, color: rar.fg, fontWeight: 700 }}
                              >
                                {rar.text}
                              </span>
                              <span className={`tag-pill ${m.role === 'chef' ? 'tag-high' : 'tag-bargain'}`}>
                                {m.role === 'chef' ? '主廚' : '服務生'}
                              </span>
                            </div>
                          </div>
                          <div style={{ fontSize: 12, color: '#4a382b', margin: '4px 0' }}>「{m.bio}」</div>
                          <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                            {m.traits.map((t) => <span key={t} className="tag-pill tag-fair">{t}</span>)}
                          </div>
                        </div>
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                        {m.role === 'chef' ? (
                          <>
                            <StatBar label="廚藝" value={m.stats.technique} />
                            <StatBar label="機動" value={m.stats.mobility} />
                          </>
                        ) : (
                          <>
                            <StatBar label="機動" value={m.stats.mobility} />
                            <StatBar label="魅力" value={m.stats.charm} />
                          </>
                        )}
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
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const StatBar: React.FC<{ label: string; value: number; bonus?: number; color?: string }> = ({
  label,
  value,
  bonus = 0,
  color,
}) => (
  <div className="stat-row">
    <span style={{ minWidth: 28 }}>{label}</span>
    <div className="stat-bar-track">
      <div className="stat-bar-fill" style={{ width: `${Math.min(100, value)}%`, background: color }} />
    </div>
    <span className="tabular" style={{ minWidth: bonus > 0 ? 44 : 24, textAlign: 'right' }}>
      {value}
      {bonus > 0 && <span style={{ color: '#1f7a44', fontSize: 10, fontWeight: 700 }}>+{bonus}</span>}
    </span>
  </div>
);
