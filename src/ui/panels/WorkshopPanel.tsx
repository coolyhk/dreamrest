import React, { useState } from 'react';
import { Check, Gift, Lock, Sparkles, Star, X } from 'lucide-react';
import { audioEngine } from '../../audio/AudioEngine';
import { FURNITURE_CATALOG } from '../../sim/catalogs';
import {
  APPEAL_THEMES_CATALOG,
  CONSUMABLE_BY_ID,
  CONSUMABLE_CATALOG,
  EQUIPMENT_BY_ID,
  MYSTERY_ORG_LIST,
  TRAIT_CATALOG,
} from '../../sim/expansionCatalogs';
import { simInstance, useGameStore } from '../../store/gameStore';

const RARITY_STYLES: Record<'R' | 'SR' | 'SSR', { border: string; bg: string; badge: string; label: string }> = {
  R: { border: '#7a9ec2', bg: 'linear-gradient(145deg, #f3f7fc, #e1ecf8)', badge: '#3b6ea5', label: 'R 稀有' },
  SR: { border: '#9c68d6', bg: 'linear-gradient(145deg, #f8f2ff, #eadcfb)', badge: '#723eb5', label: 'SR 超稀有' },
  SSR: { border: '#d49a24', bg: 'linear-gradient(145deg, #fff9e5, #f9e3a2)', badge: '#b87209', label: 'SSR 傳說' },
};

export const WorkshopPanel: React.FC = () => {
  const s = useGameStore((st) => st.snapshot);
  const openPanel = useGameStore((st) => st.openPanel);
  const toggleBuildMode = useGameStore((st) => st.toggleBuildMode);
  const setBuildCategory = useGameStore((st) => st.setBuildCategory);
  const setSelectedBuildType = useGameStore((st) => st.setSelectedBuildType);
  const syncSnapshot = useGameStore((st) => st.syncSnapshot);
  const showToast = useGameStore((st) => st.showToast);
  const latestReward = useGameStore((st) => st.latestBlindBoxReward);
  const setLatestReward = useGameStore((st) => st.setLatestBlindBoxReward);

  const [tab, setTab] = useState<'gacha' | 'appeal' | 'blueprints' | 'vault'>('gacha');
  const [shaking, setShaking] = useState(false);

  const limitedFurniture = FURNITURE_CATALOG.filter((f) => Boolean(f.craftPointCost));
  const consumableList = Object.entries(s.ownedConsumables).filter(([, qty]) => qty > 0);

  const handleOpenBlindBox = () => {
    if (s.blindBoxTickets <= 0) {
      audioEngine.playSfx('build_invalid');
      showToast('目前沒有盲盒券（營業每 2 天、升星或滿足神秘食客即可獲得！）');
      return;
    }
    setShaking(true);
    audioEngine.playSfx('ui_click');
    window.setTimeout(() => {
      const res = simInstance.openBlindBox();
      setShaking(false);
      if (res.ok && res.reward) {
        audioEngine.playSfx('star_upgrade');
        setLatestReward(res.reward);
        syncSnapshot();
      } else {
        audioEngine.playSfx('build_invalid');
        showToast(res.reason ?? '無法開啟盲盒');
      }
    }, 320);
  };

  return (
    <div className="folio-backdrop" onClick={() => openPanel(null)}>
      <div className="bistro-parchment folio-modal" onClick={(e) => e.stopPropagation()}>
        <div className="folio-header">
          <div className="folio-title-group">
            <h2 className="folio-title">🎁 盲盒工坊</h2>
          </div>
          <button className="hud-icon-btn" onClick={() => openPanel(null)}>
            <X size={16} />
          </button>
        </div>

        {/* Compact 4-Column Point + Ticket Ribbon */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
            gap: 5,
            padding: '6px 10px',
            background: '#f5ead4',
            borderBottom: '1px solid rgba(125,93,46,0.28)',
            flexShrink: 0,
          }}
        >
          <div className="kpi-pill-light" style={{ flexDirection: 'column', alignItems: 'center', gap: 1, padding: '4px 4px', fontSize: 10.5 }}>
            <span style={{ whiteSpace: 'nowrap' }}>🎟 盲盒券</span>
            <strong className="tabular" style={{ color: '#a84718', fontSize: 13 }}>{s.blindBoxTickets}</strong>
          </div>
          <div className="kpi-pill-light" style={{ flexDirection: 'column', alignItems: 'center', gap: 1, padding: '4px 4px', fontSize: 10.5 }}>
            <span style={{ whiteSpace: 'nowrap' }}>🍳 廚研</span>
            <strong className="tabular" style={{ color: '#8a5514', fontSize: 13 }}>{s.kairoPoints.culinary}</strong>
          </div>
          <div className="kpi-pill-light" style={{ flexDirection: 'column', alignItems: 'center', gap: 1, padding: '4px 4px', fontSize: 10.5 }}>
            <span style={{ whiteSpace: 'nowrap' }}>✨ 外觀</span>
            <strong className="tabular" style={{ color: '#6b3fa0', fontSize: 13 }}>{s.kairoPoints.appeal}</strong>
          </div>
          <div className="kpi-pill-light" style={{ flexDirection: 'column', alignItems: 'center', gap: 1, padding: '4px 4px', fontSize: 10.5 }}>
            <span style={{ whiteSpace: 'nowrap' }}>🏛 傢俬</span>
            <strong className="tabular" style={{ color: '#1d6b52', fontSize: 13 }}>{s.kairoPoints.craft}</strong>
          </div>
        </div>

        <div className="folio-tabs">
          <button className={`btn-parchment ${tab === 'gacha' ? 'active' : ''}`} onClick={() => setTab('gacha')}>
            🎁 盲盒 ({s.blindBoxTickets})
          </button>
          <button className={`btn-parchment ${tab === 'appeal' ? 'active' : ''}`} onClick={() => setTab('appeal')}>
            ✨ 外觀 ({s.unlockedAppealThemes.length}/{APPEAL_THEMES_CATALOG.length})
          </button>
          <button className={`btn-parchment ${tab === 'blueprints' ? 'active' : ''}`} onClick={() => setTab('blueprints')}>
            🏛 傢俬 ({s.unlockedBlueprints.length}/{limitedFurniture.length})
          </button>
          <button className={`btn-parchment ${tab === 'vault' ? 'active' : ''}`} onClick={() => setTab('vault')}>
            🏅 特性 ({s.activeTraitIds.length})
          </button>
        </div>

        <div className="folio-body folio-scroll">
          {tab === 'gacha' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div className="parchment-card" style={{ background: 'linear-gradient(155deg, #fff8e7, #f5e2ba)', borderColor: '#c89b54', textAlign: 'center', padding: 14 }}>
                <div style={{ fontSize: 38, lineHeight: 1.05, transform: shaking ? 'scale(1.18) rotate(-8deg)' : 'none', transition: 'transform 160ms ease' }}>
                  🎁
                </div>
                <div style={{ display: 'flex', justifyContent: 'center', gap: 5, flexWrap: 'wrap', margin: '4px 0 8px' }}>
                  <span className="tag-pill tag-vip">SSR 裝備</span>
                  <span className="tag-pill tag-bargain">永久特性</span>
                  <span className="tag-pill tag-fair">能力秘笈</span>
                </div>

                <div style={{ display: 'flex', justifyContent: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <button
                    className="btn-brass"
                    style={{ padding: '8px 18px', fontSize: 13.5 }}
                    disabled={s.blindBoxTickets <= 0 || shaking}
                    onClick={handleOpenBlindBox}
                  >
                    <Gift size={15} />
                    {shaking ? '開箱中…' : `抽盲盒（🎟 ${s.blindBoxTickets}）`}
                  </button>
                  <button
                    className="btn-parchment"
                    style={{ fontSize: 12 }}
                    onClick={() => openPanel('menu')}
                  >
                    🍳 菜式研發
                  </button>
                </div>

                {latestReward && (
                  <div
                    className="blindbox-reveal-card"
                    style={{
                      marginTop: 10,
                      padding: '10px 12px',
                      borderRadius: 10,
                      border: `2px solid ${RARITY_STYLES[latestReward.rarity].border}`,
                      background: RARITY_STYLES[latestReward.rarity].bg,
                      textAlign: 'left',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                    }}
                  >
                    <div style={{ fontSize: 30 }}>{latestReward.icon}</div>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 2 }}>
                        <span
                          style={{
                            fontSize: 10,
                            fontWeight: 800,
                            padding: '2px 7px',
                            borderRadius: 99,
                            background: RARITY_STYLES[latestReward.rarity].badge,
                            color: '#fff',
                          }}
                        >
                          {RARITY_STYLES[latestReward.rarity].label}
                        </span>
                        <strong style={{ fontSize: 13.5, color: '#261a14' }}>{latestReward.title}</strong>
                      </div>
                      <div style={{ fontSize: 11.5, color: '#4a382b' }}>{latestReward.subtitle}</div>
                    </div>
                  </div>
                )}
              </div>

              {/* Mystery Critic Challenge Section */}
              <div className="parchment-card" style={{ background: '#fcf4e3' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <strong style={{ fontSize: 13.5 }}>
                    <Star size={13} style={{ verticalAlign: 'middle', color: '#c88a1e', marginRight: 4 }} />
                    神秘食客（過關 {s.mysteryCriticsPassed} 次）
                  </strong>
                  <button
                    className="btn-brass"
                    style={{ padding: '4px 11px', fontSize: 11.5 }}
                    disabled={Boolean(s.activeMysteryCritic) || s.dayPhase !== 'OPEN'}
                    onClick={() => {
                      const res = simInstance.summonMysteryCritic();
                      if (res.ok) {
                        audioEngine.playSfx('vip_arrival');
                        syncSnapshot();
                        openPanel(null);
                        showToast(`⚠️ ${res.orgName} 神秘食客現身！`);
                      } else {
                        audioEngine.playSfx('build_invalid');
                        showToast(res.reason ?? '目前無法邀請');
                      }
                    }}
                  >
                    <Sparkles size={12} /> {s.activeMysteryCritic ? '評審在店內' : '邀請評審試菜'}
                  </button>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 6, marginTop: 2 }}>
                  {MYSTERY_ORG_LIST.map((org) => (
                    <div
                      key={org.id}
                      style={{
                        fontSize: 11,
                        background: '#fffaf0',
                        border: '1px solid rgba(160,120,60,0.3)',
                        borderRadius: 6,
                        padding: '5px 8px',
                      }}
                    >
                      <div style={{ fontWeight: 700, color: '#3b2412' }}>{org.badge}</div>
                      <div className="tabular" style={{ color: '#634f42', marginTop: 2 }}>
                        ≥{org.minEvalForPass}分 · ${(org.cashReward / 1000).toFixed(0)}k + 🎟{org.ticketReward}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'appeal' && (
            <div className="card-grid-2">
              {APPEAL_THEMES_CATALOG.map((theme) => {
                const unlocked = s.unlockedAppealThemes.includes(theme.id);
                const canAfford = s.kairoPoints.appeal >= theme.costAp;
                return (
                  <div key={theme.id} className="parchment-card" style={{ background: unlocked ? '#f3faef' : undefined }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                      <strong style={{ fontSize: 13.5 }}>
                        {theme.icon} {theme.name}
                      </strong>
                      <span className={`tag-pill ${unlocked ? 'tag-bargain' : 'tag-high'}`}>
                        {unlocked ? '已解鎖' : `✨ ${theme.costAp} AP`}
                      </span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                      <div style={{ display: 'flex', gap: 6, fontSize: 11, color: '#246b42', fontWeight: 700 }}>
                        <span>人氣+{theme.popularityBonus}</span>
                        <span>高級+{theme.luxuryBonus}</span>
                        <span>氣氛+{theme.atmosphereBonus}</span>
                      </div>
                      <button
                        className={unlocked ? 'btn-parchment' : 'btn-brass'}
                        style={{ padding: '4px 10px', fontSize: 11.5 }}
                        disabled={!unlocked && !canAfford}
                        onClick={() => {
                          const res = simInstance.unlockAppealTheme(theme.id);
                          if (res.ok) {
                            audioEngine.playSfx('star_upgrade');
                            syncSnapshot();
                            showToast(unlocked ? `已套用「${theme.name}」` : `✨ 解鎖「${theme.name}」！`);
                          } else {
                            audioEngine.playSfx('build_invalid');
                            showToast(res.reason ?? '外觀點不足');
                          }
                        }}
                      >
                        {unlocked ? (
                          <>
                            <Check size={12} /> {theme.applyFloor || theme.applyWall ? '套用' : '生效中'}
                          </>
                        ) : (
                          <>
                            {canAfford ? <Sparkles size={12} /> : <Lock size={12} />} 解鎖
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'blueprints' && (
            <div className="card-grid-2">
              {limitedFurniture.map((item) => {
                const unlocked = s.gameMode === 'sandbox' || s.unlockedBlueprints.includes(item.type);
                const costFp = item.craftPointCost ?? 20;
                const canAfford = s.kairoPoints.craft >= costFp;
                return (
                  <div key={item.type} className="parchment-card" style={{ background: unlocked ? '#f3faef' : undefined }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                      <strong style={{ fontSize: 13.5 }}>{item.name}</strong>
                      <span className={`tag-pill ${unlocked ? 'tag-bargain' : 'tag-high'}`}>
                        {unlocked ? '已解鎖' : `🏛 ${costFp} FP`}
                      </span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                      <div style={{ display: 'flex', gap: 7, fontSize: 11, color: '#634f42', flexWrap: 'wrap' }}>
                        <span>{item.width}×{item.depth}</span>
                        <span>高級+{item.luxury}</span>
                        <span>氣氛+{item.atmosphere}</span>
                        <span className="tabular">${item.cost.toLocaleString()}</span>
                      </div>
                      {unlocked ? (
                        <button
                          className="btn-brass"
                          style={{ padding: '4px 10px', fontSize: 11.5 }}
                          onClick={() => {
                            openPanel(null);
                            setBuildCategory(item.category);
                            setSelectedBuildType(item.type);
                            toggleBuildMode(true);
                          }}
                        >
                          擺放
                        </button>
                      ) : (
                        <button
                          className="btn-brass"
                          style={{ padding: '4px 10px', fontSize: 11.5 }}
                          disabled={!canAfford}
                          onClick={() => {
                            const res = simInstance.unlockFurnitureBlueprint(item.type);
                            if (res.ok) {
                              audioEngine.playSfx('star_upgrade');
                              syncSnapshot();
                              showToast(`🏛 解鎖「${item.name}」！`);
                            } else {
                              audioEngine.playSfx('build_invalid');
                              showToast(res.reason ?? '傢俬點不足');
                            }
                          }}
                        >
                          {canAfford ? <Sparkles size={12} /> : <Lock size={12} />} 解鎖
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'vault' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {(s.cryoPreserveDays > 0 || s.viralReelDays > 0 || s.guaranteedCriticNextDay) && (
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {s.cryoPreserveDays > 0 && (
                    <span className="tag-pill tag-bargain">❄️ 極速鎖鮮剩 {s.cryoPreserveDays} 天（0% 報廢）</span>
                  )}
                  {s.viralReelDays > 0 && (
                    <span className="tag-pill tag-vip">📲 短片爆紅剩 {s.viralReelDays} 天（客流+35%）</span>
                  )}
                  {s.guaranteedCriticNextDay && (
                    <span className="tag-pill tag-high">💌 已預約神祕食客暗訪</span>
                  )}
                </div>
              )}

              <div>
                <h4 style={{ margin: '0 0 6px', fontSize: 12.5, color: '#4a382b' }}>
                  🧪 工坊戰術道具製作（使用現金與開羅點數）
                </h4>
                <div className="card-grid-2">
                  {CONSUMABLE_CATALOG.filter((c) => Boolean(c.craftCost)).map((def) => {
                    const cost = def.craftCost!;
                    const ownedQty = s.ownedConsumables[def.id] ?? 0;
                    const affordable =
                      s.gameMode === 'sandbox' ||
                      ((!cost.cash || s.cash >= cost.cash) &&
                        (!cost.cp || s.kairoPoints.culinary >= cost.cp) &&
                        (!cost.ap || s.kairoPoints.appeal >= cost.ap) &&
                        (!cost.fp || s.kairoPoints.craft >= cost.fp));
                    const costParts: string[] = [];
                    if (cost.cash) costParts.push(`$${cost.cash.toLocaleString()}`);
                    if (cost.cp) costParts.push(`${cost.cp} CP`);
                    if (cost.ap) costParts.push(`${cost.ap} AP`);
                    if (cost.fp) costParts.push(`${cost.fp} FP`);
                    return (
                      <div key={def.id} className="parchment-card" style={{ padding: '8px 10px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                          <strong style={{ fontSize: 12.5 }}>
                            [{def.rarity}] {def.icon} {def.name}
                          </strong>
                          {ownedQty > 0 && <span className="tag-pill tag-bargain">持有 ×{ownedQty}</span>}
                        </div>
                        <div style={{ fontSize: 11, color: '#4a382b' }}>{def.description}</div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, marginTop: 4 }}>
                          <span className="tabular" style={{ fontSize: 10.5, color: '#6b5440', fontWeight: 700 }}>
                            {s.gameMode === 'sandbox' ? '沙盒免費' : costParts.join(' + ')}
                          </span>
                          <div style={{ display: 'flex', gap: 5 }}>
                            {ownedQty > 0 && def.target !== 'staff' && (
                              <button
                                className="btn-brass"
                                style={{ padding: '3px 8px', fontSize: 11 }}
                                onClick={() => {
                                  const res = simInstance.useConsumable(def.id);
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
                                立即使用
                              </button>
                            )}
                            <button
                              className="btn-parchment"
                              style={{ padding: '3px 8px', fontSize: 11 }}
                              disabled={!affordable}
                              onClick={() => {
                                const res = simInstance.craftConsumable(def.id);
                                if (res.ok) {
                                  audioEngine.playSfx('build_place');
                                  syncSnapshot();
                                  showToast(`已製作 ${def.icon}「${def.name}」×1！`);
                                } else {
                                  audioEngine.playSfx('build_invalid');
                                  showToast(res.reason ?? '點數或資金不足');
                                }
                              }}
                            >
                              製作
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div>
                <h4 style={{ margin: '0 0 6px', fontSize: 12.5, color: '#4a382b' }}>
                  🏅 餐廳特性 ({s.activeTraitIds.length}/{TRAIT_CATALOG.length})
                </h4>
                <div className="card-grid-2">
                  {TRAIT_CATALOG.map((tr) => {
                    const active = s.activeTraitIds.includes(tr.id);
                    return (
                      <div
                        key={tr.id}
                        className="parchment-card"
                        style={{ opacity: active ? 1 : 0.55, background: active ? '#f3faef' : undefined, padding: '8px 10px' }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <strong style={{ fontSize: 13 }}>{tr.icon} {tr.name}</strong>
                          <span className={`tag-pill ${active ? 'tag-bargain' : 'tag-fair'}`}>
                            {active ? '生效中' : '盲盒'}
                          </span>
                        </div>
                        <div style={{ fontSize: 11, color: '#4a382b' }}>{tr.description}</div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                  <h4 style={{ margin: 0, fontSize: 12.5, color: '#4a382b' }}>
                    🛡️ 裝備 ({s.ownedEquipment.length}) · 持有道具 ({consumableList.reduce((a, [, q]) => a + q, 0)})
                  </h4>
                  <button className="btn-brass" style={{ padding: '3px 9px', fontSize: 11 }} onClick={() => openPanel('staff')}>
                    前往裝備
                  </button>
                </div>
                <div className="card-grid-2">
                  {s.ownedEquipment.map((eq) => {
                    const def = EQUIPMENT_BY_ID[eq.defId];
                    if (!def) return null;
                    const holder = eq.equippedByStaffId ? s.staff.find((m) => m.id === eq.equippedByStaffId) : null;
                    return (
                      <div key={eq.uid} className="parchment-card">
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <strong>[{def.rarity}] {def.icon} {def.name}</strong>
                          <span className={`tag-pill ${holder ? 'tag-bargain' : 'tag-fair'}`}>
                            {holder ? `${holder.name}配戴` : '閒置中'}
                          </span>
                        </div>
                        <div style={{ fontSize: 11, color: '#4a382b' }}>{def.description}</div>
                        {def.perkLabel && <div className="equip-perk-chip">⚡ {def.perkLabel}</div>}
                      </div>
                    );
                  })}
                  {consumableList.map(([cid, qty]) => {
                    const def = CONSUMABLE_BY_ID[cid];
                    if (!def) return null;
                    return (
                      <div key={cid} className="parchment-card">
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                          <strong>[{def.rarity}] {def.icon} {def.name}</strong>
                          <span className="tag-pill tag-high">×{qty}</span>
                        </div>
                        <div style={{ fontSize: 11, color: '#4a382b' }}>{def.description}</div>
                        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 4 }}>
                          {def.target === 'staff' ? (
                            <button
                              className="btn-parchment"
                              style={{ padding: '3px 8px', fontSize: 11 }}
                              onClick={() => openPanel('staff')}
                            >
                              前往員工使用 →
                            </button>
                          ) : (
                            <button
                              className="btn-brass"
                              style={{ padding: '3px 9px', fontSize: 11 }}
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
                              立即使用
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
