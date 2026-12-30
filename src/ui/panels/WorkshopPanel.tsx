import React, { useState } from 'react';
import { Check, Gift, Lock, Sparkles, Star, X } from 'lucide-react';
import { audioEngine } from '../../audio/AudioEngine';
import { FURNITURE_CATALOG } from '../../sim/catalogs';
import {
  APPEAL_THEMES_CATALOG,
  CONSUMABLE_BY_ID,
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
            <h2 className="folio-title">🎁 盲盒抽獎與開羅工坊</h2>
            <span className="folio-subtitle">
              定期累積三色工坊點數與盲盒券：抽取員工神裝、永久特性、解鎖限定外觀與絕版傢俬！
            </span>
          </div>
          <button className="hud-icon-btn" onClick={() => openPanel(null)}>
            <X size={16} />
          </button>
        </div>

        {/* Live Kairosoft 3-Point + Ticket Ribbon */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))',
            gap: 8,
            padding: '8px 16px',
            background: '#f5ead4',
            borderBottom: '1px solid rgba(125,93,46,0.28)',
          }}
        >
          <div className="kpi-pill-light">
            <span>🎟 盲盒抽獎券</span>
            <strong className="tabular" style={{ color: '#a84718' }}>{s.blindBoxTickets} 張</strong>
          </div>
          <div className="kpi-pill-light">
            <span>🍳 廚研點 (CP)</span>
            <strong className="tabular" style={{ color: '#8a5514' }}>{s.kairoPoints.culinary}</strong>
          </div>
          <div className="kpi-pill-light">
            <span>✨ 外觀點 (AP)</span>
            <strong className="tabular" style={{ color: '#6b3fa0' }}>{s.kairoPoints.appeal}</strong>
          </div>
          <div className="kpi-pill-light">
            <span>🏛 傢俬點 (FP)</span>
            <strong className="tabular" style={{ color: '#1d6b52' }}>{s.kairoPoints.craft}</strong>
          </div>
        </div>

        <div className="folio-tabs">
          <button className={`btn-parchment ${tab === 'gacha' ? 'active' : ''}`} onClick={() => setTab('gacha')}>
            🎁 開啟盲盒 ({s.blindBoxTickets})
          </button>
          <button className={`btn-parchment ${tab === 'appeal' ? 'active' : ''}`} onClick={() => setTab('appeal')}>
            ✨ 限定外觀 ({s.unlockedAppealThemes.length}/{APPEAL_THEMES_CATALOG.length})
          </button>
          <button className={`btn-parchment ${tab === 'blueprints' ? 'active' : ''}`} onClick={() => setTab('blueprints')}>
            🏛 限定傢俬 ({s.unlockedBlueprints.length}/{limitedFurniture.length})
          </button>
          <button className={`btn-parchment ${tab === 'vault' ? 'active' : ''}`} onClick={() => setTab('vault')}>
            🏅 特性與裝備庫 ({s.activeTraitIds.length}特性 · {s.ownedEquipment.length}裝備)
          </button>
        </div>

        <div className="folio-body folio-scroll">
          {tab === 'gacha' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="parchment-card" style={{ background: 'linear-gradient(155deg, #fff8e7, #f5e2ba)', borderColor: '#c89b54', textAlign: 'center', padding: 18 }}>
                <div style={{ fontSize: 44, lineHeight: 1.1, transform: shaking ? 'scale(1.18) rotate(-8deg)' : 'none', transition: 'transform 160ms ease' }}>
                  🎁
                </div>
                <h3 style={{ margin: '6px 0 4px', fontSize: 18, color: '#3b2412' }}>夢幻餐廳神秘盲盒</h3>
                <p style={{ margin: '0 0 12px', fontSize: 12, color: '#5c4330' }}>
                  可抽中 <strong>SSR/SR 員工裝備</strong>（廚刀、銀托盤、高帽）、<strong>永久餐廳特性</strong>（客流/小費/降成本/美味強化）與<strong>員工屬性秘笈</strong>！
                </p>

                <div style={{ display: 'flex', justifyContent: 'center', gap: 10, flexWrap: 'wrap' }}>
                  <button
                    className="btn-brass"
                    style={{ padding: '9px 22px', fontSize: 14 }}
                    disabled={s.blindBoxTickets <= 0 || shaking}
                    onClick={handleOpenBlindBox}
                  >
                    <Gift size={16} />
                    {shaking ? '開箱中…' : `開啟盲盒（剩餘 ${s.blindBoxTickets} 張券）`}
                  </button>
                  <button
                    className="btn-parchment"
                    style={{ fontSize: 12 }}
                    onClick={() => openPanel('menu')}
                  >
                    🍳 用廚研點升級/研發菜式
                  </button>
                </div>

                {latestReward && (
                  <div
                    className="blindbox-reveal-card"
                    style={{
                      marginTop: 14,
                      padding: '12px 14px',
                      borderRadius: 10,
                      border: `2px solid ${RARITY_STYLES[latestReward.rarity].border}`,
                      background: RARITY_STYLES[latestReward.rarity].bg,
                      textAlign: 'left',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 12,
                    }}
                  >
                    <div style={{ fontSize: 34 }}>{latestReward.icon}</div>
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
                        <strong style={{ fontSize: 14, color: '#261a14' }}>{latestReward.title}</strong>
                      </div>
                      <div style={{ fontSize: 12, color: '#4a382b' }}>{latestReward.subtitle}</div>
                    </div>
                  </div>
                )}
              </div>

              {/* Mystery Critic Challenge Section */}
              <div className="parchment-card" style={{ background: '#fcf4e3' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <div>
                    <strong style={{ fontSize: 14 }}>
                      <Star size={14} style={{ verticalAlign: 'middle', color: '#c88a1e', marginRight: 4 }} />
                      神秘食客評鑑機構（已通過 {s.mysteryCriticsPassed} 次暗訪）
                    </strong>
                    <div style={{ fontSize: 11, color: '#634f42', marginTop: 2 }}>
                      營業期間五大食評機構會不定時暗訪；款待達標即贈高額獎金、三色點數與盲盒券！
                    </div>
                  </div>
                  <button
                    className="btn-brass"
                    style={{ padding: '5px 12px', fontSize: 12 }}
                    disabled={Boolean(s.activeMysteryCritic) || s.dayPhase !== 'OPEN'}
                    onClick={() => {
                      const res = simInstance.summonMysteryCritic();
                      if (res.ok) {
                        audioEngine.playSfx('vip_arrival');
                        syncSnapshot();
                        openPanel(null);
                        showToast(`⚠️ ${res.orgName} 神秘食客已現身門前！`);
                      } else {
                        audioEngine.playSfx('build_invalid');
                        showToast(res.reason ?? '目前無法邀請');
                      }
                    }}
                  >
                    <Sparkles size={13} /> {s.activeMysteryCritic ? '評審暗訪中' : '主動邀請神秘食客試菜'}
                  </button>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 6, marginTop: 4 }}>
                  {MYSTERY_ORG_LIST.map((org) => (
                    <div
                      key={org.id}
                      style={{
                        fontSize: 11,
                        background: '#fffaf0',
                        border: '1px solid rgba(160,120,60,0.3)',
                        borderRadius: 6,
                        padding: '6px 8px',
                      }}
                    >
                      <div style={{ fontWeight: 700, color: '#3b2412' }}>{org.badge}</div>
                      <div style={{ color: '#634f42', marginTop: 2 }}>
                        門檻 {org.minEvalForPass}分 · 賞 ${org.cashReward.toLocaleString()} + 🎟{org.ticketReward}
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
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <strong style={{ fontSize: 14 }}>
                        {theme.icon} {theme.name}
                      </strong>
                      <span className={`tag-pill ${unlocked ? 'tag-bargain' : 'tag-high'}`}>
                        {unlocked ? '已解鎖生效' : `✨ ${theme.costAp} 外觀點`}
                      </span>
                    </div>
                    <div style={{ fontSize: 12, color: '#4a382b' }}>{theme.description}</div>
                    <div style={{ display: 'flex', gap: 8, fontSize: 11, color: '#246b42', fontWeight: 700 }}>
                      <span>人氣 +{theme.popularityBonus}</span>
                      <span>高級 +{theme.luxuryBonus}</span>
                      <span>氣氛 +{theme.atmosphereBonus}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'flex-end', paddingTop: 4 }}>
                      <button
                        className={unlocked ? 'btn-parchment' : 'btn-brass'}
                        style={{ padding: '5px 12px', fontSize: 12 }}
                        disabled={!unlocked && !canAfford}
                        onClick={() => {
                          const res = simInstance.unlockAppealTheme(theme.id);
                          if (res.ok) {
                            audioEngine.playSfx('star_upgrade');
                            syncSnapshot();
                            showToast(unlocked ? `已重新套用「${theme.name}」外觀！` : `✨ 成功解鎖「${theme.name}」！`);
                          } else {
                            audioEngine.playSfx('build_invalid');
                            showToast(res.reason ?? '外觀點不足');
                          }
                        }}
                      >
                        {unlocked ? (
                          <>
                            <Check size={12} /> {theme.applyFloor || theme.applyWall ? '重新套用裝潢' : '永久生效中'}
                          </>
                        ) : (
                          <>
                            {canAfford ? <Sparkles size={12} /> : <Lock size={12} />} 解鎖限定外觀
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
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <strong style={{ fontSize: 14 }}>{item.name}</strong>
                      <span className={`tag-pill ${unlocked ? 'tag-bargain' : 'tag-high'}`}>
                        {unlocked ? '藍圖已解鎖' : `🏛 ${costFp} 傢俬點`}
                      </span>
                    </div>
                    <div style={{ fontSize: 12, color: '#4a382b' }}>{item.description}</div>
                    <div style={{ display: 'flex', gap: 8, fontSize: 11, color: '#634f42' }}>
                      <span>尺寸 {item.width}×{item.depth}</span>
                      <span>高級 +{item.luxury}</span>
                      <span>氣氛 +{item.atmosphere}</span>
                      <span className="tabular">造價 ${item.cost.toLocaleString()}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 6, paddingTop: 4 }}>
                      {unlocked ? (
                        <button
                          className="btn-brass"
                          style={{ padding: '5px 12px', fontSize: 12 }}
                          onClick={() => {
                            openPanel(null);
                            setBuildCategory(item.category);
                            setSelectedBuildType(item.type);
                            toggleBuildMode(true);
                          }}
                        >
                          立即前往裝修擺放
                        </button>
                      ) : (
                        <button
                          className="btn-brass"
                          style={{ padding: '5px 12px', fontSize: 12 }}
                          disabled={!canAfford}
                          onClick={() => {
                            const res = simInstance.unlockFurnitureBlueprint(item.type);
                            if (res.ok) {
                              audioEngine.playSfx('star_upgrade');
                              syncSnapshot();
                              showToast(`🏛 成功解鎖「${item.name}」藍圖！`);
                            } else {
                              audioEngine.playSfx('build_invalid');
                              showToast(res.reason ?? '傢俬點不足');
                            }
                          }}
                        >
                          {canAfford ? <Sparkles size={12} /> : <Lock size={12} />} 解鎖限定藍圖
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'vault' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div>
                <h4 style={{ margin: '0 0 6px', fontSize: 13, color: '#4a382b' }}>
                  🏅 餐廳永久特性（{s.activeTraitIds.length}/{TRAIT_CATALOG.length} 已激活）
                </h4>
                <div className="card-grid-2">
                  {TRAIT_CATALOG.map((tr) => {
                    const active = s.activeTraitIds.includes(tr.id);
                    return (
                      <div
                        key={tr.id}
                        className="parchment-card"
                        style={{ opacity: active ? 1 : 0.55, background: active ? '#f3faef' : undefined }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <strong>{tr.icon} {tr.name}</strong>
                          <span className={`tag-pill ${active ? 'tag-bargain' : 'tag-fair'}`}>
                            {active ? '已生效' : '盲盒獲得'}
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
                  <h4 style={{ margin: 0, fontSize: 13, color: '#4a382b' }}>
                    🛡️ 已持有員工裝備（{s.ownedEquipment.length} 件）與能力秘笈（{consumableList.reduce((a, [, q]) => a + q, 0)} 件）
                  </h4>
                  <button className="btn-brass" style={{ padding: '4px 10px', fontSize: 11 }} onClick={() => openPanel('staff')}>
                    前往人事面板裝備／使用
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
                      </div>
                    );
                  })}
                  {consumableList.map(([cid, qty]) => {
                    const def = CONSUMABLE_BY_ID[cid];
                    if (!def) return null;
                    return (
                      <div key={cid} className="parchment-card">
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <strong>[{def.rarity}] {def.icon} {def.name}</strong>
                          <span className="tag-pill tag-high">×{qty}</span>
                        </div>
                        <div style={{ fontSize: 11, color: '#4a382b' }}>{def.description}</div>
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
