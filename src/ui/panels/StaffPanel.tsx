import React, { useState } from 'react';
import { Award, Lock, RefreshCw, Shield, Sparkles, UserMinus, UserPlus, X } from 'lucide-react';
import { SHOWCASE_ART, type ShowcaseArtKey } from '../../art/showcaseAssets';
import { audioEngine } from '../../audio/AudioEngine';
import {
  CHEF_AVATARS,
  CONSUMABLE_BY_ID,
  EQUIPMENT_BY_ID,
  NATIONALITY_META,
  STAFF_ARCHETYPE_META,
  STAFF_TRAIT_BY_ID,
  WAITER_AVATARS,
  inferStaffArchetype,
  normalizeStaffTraits,
} from '../../sim/expansionCatalogs';
import {
  calcFairDailyWage,
  calcStaffTrainingCost,
  getEffectiveStaffStats,
  isStaffOverTalentCap,
} from '../../sim/formulas';
import type { EquipmentSlot, StaffMember } from '../../sim/types';
import { simInstance, useGameStore } from '../../store/gameStore';

const CHEF_AVATAR_SET = new Set<string>(CHEF_AVATARS);
const WAITER_AVATAR_SET = new Set<string>(WAITER_AVATARS);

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
  const [activeTraitTip, setActiveTraitTip] = useState<{ staffId: string; traitId: string } | null>(null);

  const hiredChefs = s.staff.filter((m) => m.hired && m.role === 'chef');
  const hiredWaiters = s.staff.filter((m) => m.hired && m.role === 'waiter');
  const candidates = s.staff.filter((m) => !m.hired);

  const consumableEntries = Object.entries(s.ownedConsumables).filter(([, qty]) => qty > 0);
  const moraleIcon = (m: number) => (m >= 65 ? '😊' : m >= 35 ? '😐' : '😣');

  // Strictly separate Chef uniform portraits vs Waiter uniform portraits (never mix roles or civilian customer faces!)
  const getStaffPortrait = (m: StaffMember): string => {
    const validSet = m.role === 'chef' ? CHEF_AVATAR_SET : WAITER_AVATAR_SET;
    if (m.avatarId && validSet.has(m.avatarId)) {
      return SHOWCASE_ART[m.avatarId];
    }
    const pool = m.role === 'chef' ? CHEF_AVATARS : WAITER_AVATARS;
    let hash = 0;
    for (let i = 0; i < m.id.length; i++) hash = (hash * 31 + m.id.charCodeAt(i)) >>> 0;
    const fallbackKey: ShowcaseArtKey = pool[hash % pool.length];
    return SHOWCASE_ART[fallbackKey];
  };

  const renderArchetypeAndTalent = (m: StaffMember, showOverCapHint = false) => {
    const archKey = inferStaffArchetype(m);
    const archMeta = STAFF_ARCHETYPE_META[archKey];
    const overCap = showOverCapHint && isStaffOverTalentCap(m);
    return (
      <div style={{ display: 'flex', gap: 4, marginTop: 4, flexWrap: 'wrap', alignItems: 'center' }}>
        <span
          className="archetype-badge"
          style={{ color: archMeta.color, background: archMeta.bg }}
          title={archMeta.summary}
        >
          {archMeta.label}
        </span>
        <span
          className={`talent-pill ${overCap ? 'over-cap' : ''}`}
          title={
            overCap
              ? `主要屬性已達或超越天賦上限 ${m.stats.talent}：特訓僅 +1 且現金 1.8×`
              : `天賦上限 ${m.stats.talent}：低於上限特訓享全額成長`
          }
        >
          天賦上限 {m.stats.talent}
          {overCap ? ' (1.8×)' : ''}
        </span>
      </div>
    );
  };

  const renderTraitPills = (m: StaffMember) => {
    const ids = normalizeStaffTraits(m.traits, m.role);
    const selectedTrait =
      activeTraitTip?.staffId === m.id ? STAFF_TRAIT_BY_ID[activeTraitTip.traitId] ?? null : null;

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginTop: 4 }}>
        <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
          {ids.map((tid) => {
            const def = STAFF_TRAIT_BY_ID[tid];
            if (!def) return null;
            const isSelected = activeTraitTip?.staffId === m.id && activeTraitTip.traitId === tid;
            const cls = def.polarity === 'positive' ? 'trait-pill-positive' : 'trait-pill-negative';
            return (
              <button
                key={tid}
                type="button"
                className={`trait-pill-btn ${cls} ${isSelected ? 'active' : ''}`}
                title={def.summary}
                onClick={() =>
                  setActiveTraitTip(isSelected ? null : { staffId: m.id, traitId: tid })
                }
              >
                {def.polarity === 'negative' ? '⚠ ' : ''}
                {def.name}
              </button>
            );
          })}
        </div>
        {selectedTrait && (
          <div
            className={`trait-tooltip-box ${selectedTrait.polarity === 'negative' ? 'negative' : ''}`}
          >
            <strong>{selectedTrait.name}：</strong>
            {selectedTrait.summary}
          </div>
        )}
      </div>
    );
  };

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
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 5 }}>
          <button
            className="btn-parchment"
            style={{ justifyContent: 'space-between', padding: '4px 7px', fontSize: 11, textAlign: 'left' }}
            title={toolDef?.perkLabel ?? toolDef?.description}
            onClick={() =>
              setEquipPicker(
                isPickingHere && equipPicker?.slot === 'tool' ? null : { staffId: m.id, slot: 'tool' }
              )
            }
          >
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              <Shield size={11} style={{ marginRight: 3, verticalAlign: 'middle' }} />
              {toolDef ? `${toolDef.icon} ${toolDef.name}` : '工具：空'}
            </span>
            <span style={{ fontSize: 10, color: '#7d5d2e', flexShrink: 0 }}>{toolDef ? '換' : '+'}</span>
          </button>

          <button
            className="btn-parchment"
            style={{ justifyContent: 'space-between', padding: '4px 7px', fontSize: 11, textAlign: 'left' }}
            title={attireDef?.perkLabel ?? attireDef?.description}
            onClick={() =>
              setEquipPicker(
                isPickingHere && equipPicker?.slot === 'attire' ? null : { staffId: m.id, slot: 'attire' }
              )
            }
          >
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              <Sparkles size={11} style={{ marginRight: 3, verticalAlign: 'middle' }} />
              {attireDef ? `${attireDef.icon} ${attireDef.name}` : '服飾：空'}
            </span>
            <span style={{ fontSize: 10, color: '#7d5d2e', flexShrink: 0 }}>{attireDef ? '換' : '+'}</span>
          </button>
        </div>

        {(toolDef?.perkLabel || attireDef?.perkLabel) && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
            {toolDef?.perkLabel && (
              <div className="equip-perk-chip">
                {toolDef.icon} ⚡ {toolDef.perkLabel}
              </div>
            )}
            {attireDef?.perkLabel && (
              <div className="equip-perk-chip">
                {attireDef.icon} ⚡ {attireDef.perkLabel}
              </div>
            )}
          </div>
        )}

        {isPickingHere && (
          <div
            style={{
              background: '#fdf4e2',
              border: '1px solid #c89b54',
              borderRadius: 8,
              padding: 7,
              display: 'flex',
              flexDirection: 'column',
              gap: 5,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 11, fontWeight: 700 }}>
              <span>{equipPicker.slot === 'tool' ? '主手工具' : '服飾配備'}</span>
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
              <div style={{ fontSize: 11, color: '#634f42' }}>尚無裝備，請到「🎁 盲盒」抽取</div>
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
                        flexDirection: 'column',
                        alignItems: 'stretch',
                        gap: 2,
                        fontSize: 11,
                        padding: '5px 7px',
                        textAlign: 'left',
                        background: isMine ? '#f2dfb8' : undefined,
                      }}
                      onClick={() => {
                        const res = simInstance.equipItem(m.id, owned.uid);
                        if (res.ok) {
                          audioEngine.playSfx('customer_happy');
                          syncSnapshot();
                          setEquipPicker(null);
                          showToast(`${m.name} 裝備「${def.name}」`);
                        }
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                        <span>
                          [{def.rarity}] {def.icon} <strong>{def.name}</strong>
                        </span>
                        <span style={{ fontSize: 10, color: isMine ? '#246b42' : '#7d5d2e', whiteSpace: 'nowrap' }}>
                          {isMine ? '已裝備' : holder ? `${holder.name}配戴` : '裝備'}
                        </span>
                      </div>
                      <span style={{ fontSize: 10, color: '#5e4a3a' }}>{def.description}</span>
                      {def.perkLabel && (
                        <span style={{ fontSize: 10, color: '#8a5514', fontWeight: 700 }}>
                          ⚡ {def.perkLabel}
                        </span>
                      )}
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
        <span style={{ fontSize: 10, color: '#634f42', fontWeight: 700 }}>秘笈：</span>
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
                  showToast(res.message ?? `${m.name} 使用「${def.name}」成功！`);
                } else {
                  audioEngine.playSfx('build_invalid');
                  showToast(res.reason ?? '無法使用此道具');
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

  const teamConsumables = consumableEntries.filter(([cid]) => CONSUMABLE_BY_ID[cid]?.target === 'all_staff');

  return (
    <div className="folio-backdrop" onClick={() => openPanel(null)}>
      <div className="bistro-parchment folio-modal" onClick={(e) => e.stopPropagation()}>
        <div className="folio-header">
          <div className="folio-title-group">
            <h2 className="folio-title">人事與裝備</h2>
            <span className="folio-subtitle">
              主廚 {hiredChefs.length} · 侍應 {hiredWaiters.length} · 裝備 {s.ownedEquipment.length}
            </span>
          </div>
          <button className="hud-icon-btn" onClick={() => openPanel(null)}>
            <X size={16} />
          </button>
        </div>

        <div className="folio-tabs">
          <button className={`btn-parchment ${tab === 'chef' ? 'active' : ''}`} onClick={() => setTab('chef')}>
            主廚 ({hiredChefs.length})
          </button>
          <button className={`btn-parchment ${tab === 'waiter' ? 'active' : ''}`} onClick={() => setTab('waiter')}>
            侍應 ({hiredWaiters.length})
          </button>
          <button className={`btn-parchment ${tab === 'recruit' ? 'active' : ''}`} onClick={() => setTab('recruit')}>
            國際招募 ({candidates.length})
          </button>
        </div>

        <div className="folio-body folio-scroll">
          {tab !== 'recruit' && (
            <div className="folio-utility-strip">
              <span style={{ fontSize: 11, color: '#634f42' }}>
                裝備庫 <strong>{s.ownedEquipment.length}</strong> 件 · 盲盒券 <strong>{s.blindBoxTickets}</strong>
              </span>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {teamConsumables.map(([cid, qty]) => {
                  const def = CONSUMABLE_BY_ID[cid];
                  if (!def) return null;
                  return (
                    <button
                      key={cid}
                      className="btn-brass"
                      style={{ padding: '3px 9px', fontSize: 11 }}
                      title={def.description}
                      onClick={() => {
                        const res = simInstance.useConsumable(cid);
                        if (res.ok) {
                          audioEngine.playSfx('star_upgrade');
                          syncSnapshot();
                          showToast(res.message ?? `已使用「${def.name}」！`);
                        } else {
                          audioEngine.playSfx('build_invalid');
                          showToast(res.reason ?? '無法使用');
                        }
                      }}
                    >
                      {def.icon} {def.name} ×{qty}
                    </button>
                  );
                })}
                <button
                  className="btn-parchment"
                  style={{ padding: '3px 9px', fontSize: 11 }}
                  onClick={() => openPanel('workshop')}
                >
                  🎁 盲盒 / 製作道具
                </button>
              </div>
            </div>
          )}

          {tab === 'chef' && (
            <div className="card-grid-2">
              {hiredChefs.map((m) => {
                const eff = getEffectiveStaffStats(m, s.ownedEquipment);
                const nat = m.nationality ? NATIONALITY_META[m.nationality] : null;
                const overCap = isStaffOverTalentCap(m);
                const { cashCost, cpCost } = calcStaffTrainingCost(m.trainCount ?? 0, overCap);
                return (
                  <div key={m.id} className="parchment-card">
                    <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                      <img src={getStaffPortrait(m)} alt={m.name} className="staff-portrait" />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 4 }}>
                          <strong style={{ fontSize: 14, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {nat ? `${nat.flag} ` : ''}
                            {m.name} <span style={{ fontSize: 11, color: '#634f42' }}>Lv.{m.level}</span>
                          </strong>
                          <span style={{ fontSize: 12, flexShrink: 0 }} title={`士氣 ${Math.round(m.morale)}`}>
                            {moraleIcon(m.morale)} {Math.round(m.morale)}
                          </span>
                        </div>
                        {renderArchetypeAndTalent(m, true)}
                        {renderTraitPills(m)}
                      </div>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 5 }}>
                      <StatBar label="廚藝" value={eff.technique} bonus={eff.technique - m.stats.technique} />
                      <StatBar label="機動" value={eff.mobility} bonus={eff.mobility - m.stats.mobility} />
                      <StatBar label="穩定" value={eff.stability} bonus={eff.stability - m.stats.stability} />
                      <StatBar label="體力" value={Math.round(m.stamina)} color="#3b82b8" />
                    </div>
                    {renderEquipSlots(m)}
                    {renderConsumableBar(m)}
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, paddingTop: 6, borderTop: '1px dashed rgba(125,93,46,0.3)' }}>
                      <span className="tabular" style={{ fontSize: 11.5 }}>
                        <strong>${m.dailyWage}</strong>/日 <span style={{ color: '#7a6552' }}>(行${calcFairDailyWage(m)})</span>
                      </span>
                      <div style={{ display: 'flex', gap: 4 }}>
                        <button
                          className="btn-parchment"
                          style={{ padding: '3px 7px', fontSize: 11 }}
                          onClick={() => {
                            simInstance.updateStaffWage(m.id, m.dailyWage + 50);
                            audioEngine.playSfx('ui_click');
                            syncSnapshot();
                          }}
                        >
                          +$50
                        </button>
                        <button
                          className="btn-brass"
                          style={{ padding: '3px 8px', fontSize: 11 }}
                          onClick={() => {
                            if (simInstance.trainStaff(m.id)) {
                              audioEngine.playSfx('customer_happy');
                              syncSnapshot();
                              showToast(`${m.name} 完成第 ${(m.trainCount ?? 0) + 1} 次特訓${overCap ? '（超天賦上限 +1）' : ''}！`);
                            } else {
                              audioEngine.playSfx('build_invalid');
                              const maxed =
                                m.stats.mobility >= 99 &&
                                m.stats.technique >= 99 &&
                                m.stats.stability >= 99;
                              showToast(
                                maxed
                                  ? `${m.name} 各項能力已達上限 99！`
                                  : s.cash < cashCost
                                    ? `資金不足（需 $${cashCost.toLocaleString()}）`
                                    : `廚研點不足（需 ${cpCost} CP）`
                              );
                            }
                          }}
                        >
                          <Award size={11} /> 特訓 ${cashCost.toLocaleString()}
                          {cpCost > 0 ? `·${cpCost}CP` : ''}
                        </button>
                        <button
                          className="btn-parchment"
                          style={{ padding: '3px 6px' }}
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
                          <UserMinus size={12} />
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
                const overCap = isStaffOverTalentCap(m);
                const { cashCost, cpCost } = calcStaffTrainingCost(m.trainCount ?? 0, overCap);
                const isShy = normalizeStaffTraits(m.traits, m.role).includes('shy_greeter');
                const hasShyConflict = isShy && (m.duties.host || m.duties.cashier);
                return (
                  <div key={m.id} className="parchment-card">
                    <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                      <img src={getStaffPortrait(m)} alt={m.name} className="staff-portrait" />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 4 }}>
                          <strong style={{ fontSize: 14, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            <span style={{ display: 'inline-block', width: 8, height: 8, borderRadius: '50%', background: m.badgeColor, marginRight: 5 }} />
                            {nat ? `${nat.flag} ` : ''}
                            {m.name} <span style={{ fontSize: 11, color: '#634f42' }}>Lv.{m.level}</span>
                          </strong>
                          <span style={{ fontSize: 12, flexShrink: 0 }}>{moraleIcon(m.morale)} {Math.round(m.morale)}</span>
                        </div>
                        {renderArchetypeAndTalent(m, true)}
                        {renderTraitPills(m)}
                      </div>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 5 }}>
                      <StatBar label="機動" value={eff.mobility} bonus={eff.mobility - m.stats.mobility} />
                      <StatBar label="觀察" value={eff.observation} bonus={eff.observation - m.stats.observation} />
                      <StatBar label="魅力" value={eff.charm} bonus={eff.charm - m.stats.charm} />
                      <StatBar label="體力" value={Math.round(m.stamina)} color="#3b82b8" />
                    </div>
                    {renderEquipSlots(m)}
                    {renderConsumableBar(m)}
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 11.5, background: '#f5ebd8', padding: '5px 8px', borderRadius: 6, flexWrap: 'wrap' }}>
                      {([
                        ['host', '帶位'],
                        ['cashier', '收銀'],
                        ['serve', '上菜'],
                        ['clean', '清潔'],
                      ] as const).map(([key, label]) => {
                        const warn = isShy && (key === 'host' || key === 'cashier') && m.duties[key];
                        return (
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
                            {warn && (
                              <span
                                className="duty-warn-dot"
                                title="社恐內向：指派帶位/收銀將使魅力與服務效果 -25%"
                              />
                            )}
                          </label>
                        );
                      })}
                    </div>
                    {hasShyConflict && (
                      <div className="duty-warn-hint">
                        ⚠️ 社恐內向：指派帶位/收銀將使魅力與服務 -25%，建議改派上菜/清潔
                      </div>
                    )}
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, paddingTop: 6, borderTop: '1px dashed rgba(125,93,46,0.3)' }}>
                      <span className="tabular" style={{ fontSize: 11.5 }}>
                        <strong>${m.dailyWage}</strong>/日 <span style={{ color: '#7a6552' }}>(行${calcFairDailyWage(m)})</span>
                      </span>
                      <div style={{ display: 'flex', gap: 4 }}>
                        <button
                          className="btn-parchment"
                          style={{ padding: '3px 7px', fontSize: 11 }}
                          onClick={() => {
                            simInstance.updateStaffWage(m.id, m.dailyWage + 50);
                            audioEngine.playSfx('ui_click');
                            syncSnapshot();
                            showToast(`已為「${m.name}」加薪至 $${m.dailyWage + 50}/日`);
                          }}
                        >
                          +$50
                        </button>
                        <button
                          className="btn-brass"
                          style={{ padding: '3px 8px', fontSize: 11 }}
                          onClick={() => {
                            if (simInstance.trainStaff(m.id)) {
                              audioEngine.playSfx('customer_happy');
                              syncSnapshot();
                              showToast(`${m.name} 完成第 ${(m.trainCount ?? 0) + 1} 次特訓${overCap ? '（超天賦上限 +1）' : ''}！`);
                            } else {
                              audioEngine.playSfx('build_invalid');
                              const maxed =
                                m.stats.mobility >= 99 &&
                                m.stats.charm >= 99 &&
                                m.stats.observation >= 99;
                              showToast(
                                maxed
                                  ? `${m.name} 各項能力已達上限 99！`
                                  : s.cash < cashCost
                                    ? `資金不足（需 $${cashCost.toLocaleString()}）`
                                    : `廚研點不足（需 ${cpCost} CP）`
                              );
                            }
                          }}
                        >
                          <Award size={11} /> 特訓 ${cashCost.toLocaleString()}
                          {cpCost > 0 ? `·${cpCost}CP` : ''}
                        </button>
                        <button
                          className="btn-parchment"
                          style={{ padding: '3px 6px' }}
                          onClick={() => {
                            if (simInstance.fireStaff(m.id)) syncSnapshot();
                            else showToast('至少須保留 1 位侍應！');
                          }}
                          title="解雇"
                        >
                          <UserMinus size={12} />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'recruit' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
              <div className="folio-utility-strip" style={{ marginBottom: 0 }}>
                <span style={{ fontSize: 11.5 }}>
                  ⭐ 目前 <strong>{s.starRating}★</strong> 餐廳 · 含潛力白紙 / 極端偏科 / 怪咖專才 / 高薪即戰
                </span>
                <button
                  className="btn-brass"
                  style={{ padding: '4px 10px', fontSize: 11.5 }}
                  onClick={() => {
                    const res = simInstance.refreshCandidates(true);
                    if (res.ok) {
                      audioEngine.playSfx('ui_panel', { variant: 'open' });
                      syncSnapshot();
                      showToast(`已依 ${s.starRating}★ 等級刷新名單！`);
                    } else {
                      audioEngine.playSfx('build_invalid');
                      showToast(res.reason ?? '刷新失敗');
                    }
                  }}
                >
                  <RefreshCw size={12} /> 刷新 ({s.gameMode === 'sandbox' ? '免費' : '$1,200'})
                </button>
              </div>

              <div className="card-grid-2">
                {candidates.map((m) => {
                  const locked = s.gameMode !== 'sandbox' && s.starRating < m.unlockStar;
                  const nat = m.nationality ? NATIONALITY_META[m.nationality] : null;
                  const rar = RARITY_LABELS[m.rarity ?? 'common'] ?? RARITY_LABELS.common;
                  return (
                    <div key={m.id} className="parchment-card" style={{ opacity: locked ? 0.68 : 1 }}>
                      <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                        <img src={getStaffPortrait(m)} alt={m.name} className="staff-portrait" />
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 4 }}>
                            <strong style={{ fontSize: 14, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                              {nat ? `${nat.flag} ` : ''}
                              {m.name}
                            </strong>
                            <div style={{ display: 'flex', gap: 3, flexShrink: 0 }}>
                              <span
                                className="tag-pill"
                                style={{ background: rar.bg, color: rar.fg, fontWeight: 700, fontSize: 10 }}
                              >
                                {rar.text}
                              </span>
                              <span className={`tag-pill ${m.role === 'chef' ? 'tag-high' : 'tag-bargain'}`} style={{ fontSize: 10 }}>
                                {m.role === 'chef' ? '主廚' : '侍應'}
                              </span>
                            </div>
                          </div>
                          {renderArchetypeAndTalent(m, false)}
                          {renderTraitPills(m)}
                        </div>
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 5 }}>
                        {m.role === 'chef' ? (
                          <>
                            <StatBar label="廚藝" value={m.stats.technique} />
                            <StatBar label="機動" value={m.stats.mobility} />
                            <StatBar label="穩定" value={m.stats.stability} />
                            <StatBar label="學習" value={m.stats.learning} color="#3b82b8" />
                          </>
                        ) : (
                          <>
                            <StatBar label="機動" value={m.stats.mobility} />
                            <StatBar label="魅力" value={m.stats.charm} />
                            <StatBar label="耐力" value={m.stats.endurance} />
                            <StatBar label="學習" value={m.stats.learning} color="#3b82b8" />
                          </>
                        )}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: 6, borderTop: '1px dashed rgba(125,93,46,0.3)' }}>
                        <span className="tabular" style={{ fontSize: 11.5 }}>
                          簽約 <strong>${m.signingFee.toLocaleString()}</strong> · ${m.dailyWage}/日
                        </span>
                        <button
                          className="btn-brass"
                          style={{ padding: '4px 10px', fontSize: 11.5 }}
                          disabled={locked || s.cash < m.signingFee}
                          onClick={() => {
                            if (simInstance.hireStaff(m.id)) {
                              audioEngine.playSfx('day_open');
                              syncSnapshot();
                              showToast(`已錄用「${m.name}」！`);
                            }
                          }}
                        >
                          {locked ? (
                            <>
                              <Lock size={11} /> 需 {m.unlockStar}★
                            </>
                          ) : (
                            <>
                              <UserPlus size={12} /> 錄用
                            </>
                          )}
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
