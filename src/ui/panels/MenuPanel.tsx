import React, { useState } from 'react';
import { ArrowUpCircle, ChefHat, Lock, Sparkles, Unlock, X } from 'lucide-react';
import { audioEngine } from '../../audio/AudioEngine';
import { DISH_CATEGORY_LABELS, PORTION_LEVEL_META, QUALITY_TIER_META, SCENARIOS } from '../../sim/catalogs';
import { DIFFICULTY_CONFIGS } from '../../sim/expansionCatalogs';
import { calcFairPrice, calcTraitModifiers, calcUnitIngredientCost, getPricePerception } from '../../sim/formulas';
import type { DishCategory, DishState } from '../../sim/types';
import { simInstance, useGameStore } from '../../store/gameStore';

export const MenuPanel: React.FC = () => {
  const s = useGameStore((st) => st.snapshot);
  const openPanel = useGameStore((st) => st.openPanel);
  const syncSnapshot = useGameStore((st) => st.syncSnapshot);
  const dishDataUrls = useGameStore((st) => st.dishDataUrls);
  const showToast = useGameStore((st) => st.showToast);

  const [cat, setCat] = useState<'ALL' | 'RESEARCH' | DishCategory>('ALL');
  const [editingId, setEditingId] = useState<string | null>(null);
  const hiredChefs = s.staff.filter((m) => m.hired && m.role === 'chef');
  const [selectedChefId, setSelectedChefId] = useState<string>(hiredChefs[0]?.id ?? '');

  const scenario = SCENARIOS[s.scenarioId];
  const traitMods = calcTraitModifiers(s.activeTraitIds);
  const diffCfg = DIFFICULTY_CONFIGS[s.difficulty] ?? DIFFICULTY_CONFIGS.normal;
  const researchedDishes = s.dishes.filter((d) => d.researched);
  const researchDishes = s.dishes.filter((d) => d.isResearchDish);
  const unresearchedCount = researchDishes.filter((d) => !d.researched).length;
  const unlockedDishSet = new Set(s.unlockedDishIds);

  const filtered =
    cat === 'ALL'
      ? researchedDishes
      : cat === 'RESEARCH'
        ? researchDishes
        : researchedDishes.filter((d) => d.category === cat);
  const editing = s.dishes.find((d) => d.id === editingId) ?? null;
  const activeChef = hiredChefs.find((c) => c.id === selectedChefId) ?? hiredChefs[0];

  const autoPriceUnlocked = s.gameMode === 'sandbox' || s.starRating >= 2 || s.smartPosUnlocked;
  const canBuySmartPos = !autoPriceUnlocked && (s.dayIndex >= 3 || s.starScore >= 1.4);

  const update = (id: string, patch: Parameters<typeof simInstance.updateDish>[1]) => {
    audioEngine.playSfx('ui_click');
    simInstance.updateDish(id, patch);
    syncSnapshot();
  };

  const getDishLockState = (d: DishState) => {
    const metaLocked =
      Boolean(d.metaUnlockId) &&
      s.gameMode !== 'sandbox' &&
      !s.metaUnlockedRewardIds.includes(d.metaUnlockId!);
    const starLocked = !metaLocked && s.gameMode !== 'sandbox' && s.starRating < d.unlockStar;
    const cpUnlockCost = s.gameMode === 'sandbox' ? 0 : (d.unlockCostCp ?? 0);
    const needsCpUnlock = !metaLocked && !starLocked && cpUnlockCost > 0 && !unlockedDishSet.has(d.id);
    const locked = metaLocked || starLocked || needsCpUnlock;
    return { metaLocked, starLocked, cpUnlockCost, needsCpUnlock, locked };
  };

  const handleUnlockDish = (d: DishState) => {
    const res = simInstance.unlockDish(d.id);
    if (res.ok) {
      audioEngine.playSfx('star_upgrade');
      syncSnapshot();
      showToast(`🔓 已解鎖「${d.name}」！`);
    } else {
      audioEngine.playSfx('build_invalid');
      showToast(res.reason ?? '尚未達成解鎖條件');
    }
  };

  const handleUpgradeDish = (d: DishState) => {
    const lv = d.dishLevel ?? 1;
    const res = simInstance.upgradeDishLevel(d.id);
    if (res.ok) {
      audioEngine.playSfx('star_upgrade');
      syncSnapshot();
      showToast(`「${d.name}」Lv.${lv + 1}！`);
    } else {
      audioEngine.playSfx('build_invalid');
      showToast(res.reason ?? '廚研點不足');
    }
  };

  return (
    <div className="folio-backdrop" onClick={() => openPanel(null)}>
      <div className="bistro-parchment folio-modal" onClick={(e) => e.stopPropagation()}>
        <div className="folio-header">
          <div className="folio-title-group">
            <h2 className="folio-title">菜單與研發</h2>
            <span className="folio-subtitle">
              🍳 廚研點 <strong className="tabular">{s.kairoPoints.culinary} CP</strong> · 上架 {researchedDishes.filter((d) => d.enabled).length} 品
            </span>
          </div>
          <button className="hud-icon-btn" onClick={() => openPanel(null)}>
            <X size={16} />
          </button>
        </div>

        <div className="folio-tabs">
          <button className={`btn-parchment ${cat === 'ALL' ? 'active' : ''}`} onClick={() => setCat('ALL')}>
            全部 ({researchedDishes.length})
          </button>
          <button
            className={`btn-parchment ${cat === 'RESEARCH' ? 'active' : ''}`}
            style={{ borderColor: '#c89b54', fontWeight: 700 }}
            onClick={() => setCat('RESEARCH')}
          >
            👨‍🍳 研發 ({researchDishes.length - unresearchedCount}/{researchDishes.length})
          </button>
          {(Object.keys(DISH_CATEGORY_LABELS) as DishCategory[]).map((c) => (
            <button key={c} className={`btn-parchment ${cat === c ? 'active' : ''}`} onClick={() => setCat(c)}>
              {DISH_CATEGORY_LABELS[c]}
            </button>
          ))}
        </div>

        <div className="folio-body folio-scroll">
          {cat === 'RESEARCH' ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div className="folio-utility-strip" style={{ marginBottom: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                  <ChefHat size={14} />
                  <select
                    value={activeChef?.id ?? ''}
                    onChange={(e) => setSelectedChefId(e.target.value)}
                    style={{
                      padding: '3px 7px',
                      borderRadius: 6,
                      border: '1px solid #b89152',
                      background: '#fffaf0',
                      fontSize: 12,
                    }}
                  >
                    {hiredChefs.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} · 廚{c.stats.technique} ({c.specialtyCategory ? DISH_CATEGORY_LABELS[c.specialtyCategory] : '全能'})
                      </option>
                    ))}
                  </select>
                  <span className="tag-pill tag-bargain">專長8折</span>
                </div>
                <strong className="tabular" style={{ fontSize: 12.5, color: '#8a5514' }}>
                  🍳 {s.kairoPoints.culinary} CP
                </strong>
              </div>

              <div className="card-grid-2">
                {researchDishes.map((d) => {
                  const baseCost = d.researchCostCp ?? 20;
                  const matchSpec =
                    activeChef?.specialtyCategory && activeChef.specialtyCategory === d.requiredChefSpecialty;
                  const finalCost = Math.max(8, Math.round(baseCost * (matchSpec ? 0.8 : 1.0)));
                  const canAfford = s.kairoPoints.culinary >= finalCost;
                  return (
                    <div key={d.id} className="parchment-card" style={{ background: d.researched ? '#f4f9ef' : undefined }}>
                      <div style={{ display: 'flex', gap: 9, alignItems: 'center' }}>
                        {dishDataUrls[d.id] && (
                          <img src={dishDataUrls[d.id]} alt={d.name} className="ledger-dish-icon" style={{ width: 38, height: 38 }} />
                        )}
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 4 }}>
                            <strong style={{ fontSize: 13.5 }}>{d.name}</strong>
                            <span className={`tag-pill ${d.researched ? 'tag-bargain' : 'tag-high'}`}>
                              {d.researched ? `Lv.${d.dishLevel}` : `🍳 ${finalCost} CP`}
                            </span>
                          </div>
                          <div style={{ fontSize: 11, color: '#634f42', marginTop: 2 }}>
                            {DISH_CATEGORY_LABELS[d.category]} · 建議 ${calcFairPrice(d, s.starRating, scenario)} · 人氣 {d.baseAppeal}
                          </div>
                        </div>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 5, borderTop: '1px dashed rgba(125,93,46,0.3)' }}>
                        <span style={{ fontSize: 11, color: matchSpec ? '#246b42' : '#5e4a3a' }}>
                          {d.researched ? '✓ 已上架' : matchSpec ? '專長 8 折' : '限定新菜'}
                        </span>
                        {d.researched ? (
                          <button className="btn-parchment" style={{ fontSize: 11, padding: '3px 9px' }} onClick={() => setCat('ALL')}>
                            管理
                          </button>
                        ) : (
                          <button
                            className="btn-brass"
                            style={{ padding: '4px 10px', fontSize: 11.5 }}
                            disabled={!canAfford || !activeChef}
                            onClick={() => {
                              const res = simInstance.researchChefDish(d.id, activeChef?.id);
                              if (res.ok) {
                                audioEngine.playSfx('star_upgrade');
                                syncSnapshot();
                                showToast(`🎉 研發新菜「${d.name}」！`);
                              } else {
                                audioEngine.playSfx('build_invalid');
                                showToast(res.reason ?? '廚研點不足');
                              }
                            }}
                          >
                            {canAfford ? <Sparkles size={11} /> : <Lock size={11} />} 研發
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <>
              {editing && (
                <div className="parchment-card" style={{ marginBottom: 10, background: '#fdf4e2', borderColor: '#c89b54' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                      {dishDataUrls[editing.id] && <img src={dishDataUrls[editing.id]} alt={editing.name} className="ledger-dish-icon" />}
                      <strong>{editing.name} Lv.{editing.dishLevel ?? 1}</strong>
                      <span style={{ fontSize: 11, color: '#634f42' }}>最佳 {editing.idealCookTime}分</span>
                    </div>
                    <button className="btn-parchment" style={{ padding: '2px 8px', fontSize: 11 }} onClick={() => setEditingId(null)}>收起</button>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 8 }}>
                    <label className="slider-row" style={{ color: '#261a14' }}>
                      <span>食材：{QUALITY_TIER_META[editing.qualityTier].label}</span>
                      <input
                        type="range"
                        min={1}
                        max={5}
                        value={editing.qualityTier}
                        onChange={(e) => update(editing.id, { qualityTier: Number(e.target.value) as 1 | 2 | 3 | 4 | 5 })}
                      />
                    </label>
                    <label className="slider-row" style={{ color: '#261a14' }}>
                      <span>份量：{PORTION_LEVEL_META[editing.portionLevel].label}</span>
                      <input
                        type="range"
                        min={1}
                        max={5}
                        value={editing.portionLevel}
                        onChange={(e) => update(editing.id, { portionLevel: Number(e.target.value) as 1 | 2 | 3 | 4 | 5 })}
                      />
                    </label>
                    <label className="slider-row" style={{ color: '#261a14' }}>
                      <span>濃淡：{editing.richness}/5</span>
                      <input
                        type="range"
                        min={1}
                        max={5}
                        value={editing.richness}
                        onChange={(e) => update(editing.id, { richness: Number(e.target.value) as 1 | 2 | 3 | 4 | 5 })}
                      />
                    </label>
                    <label className="slider-row" style={{ color: '#261a14' }}>
                      <span>油度：{editing.oiliness}/5</span>
                      <input
                        type="range"
                        min={1}
                        max={5}
                        value={editing.oiliness}
                        onChange={(e) => update(editing.id, { oiliness: Number(e.target.value) as 1 | 2 | 3 | 4 | 5 })}
                      />
                    </label>
                    <label className="slider-row" style={{ color: '#261a14' }}>
                      <span>辣度：{editing.spice}/5</span>
                      <input
                        type="range"
                        min={1}
                        max={5}
                        value={editing.spice}
                        onChange={(e) => update(editing.id, { spice: Number(e.target.value) as 1 | 2 | 3 | 4 | 5 })}
                      />
                    </label>
                    <label className="slider-row" style={{ color: '#261a14' }}>
                      <span>火候：{editing.configuredCookTime}分</span>
                      <input
                        type="range"
                        min={1}
                        max={20}
                        value={editing.configuredCookTime}
                        onChange={(e) => update(editing.id, { configuredCookTime: Number(e.target.value) })}
                      />
                    </label>
                  </div>
                </div>
              )}

              {/* Desktop 6-column Ledger Table (> 780px) */}
              <table className="ledger-table menu-desktop-table">
                <thead>
                  <tr>
                    <th>上架</th>
                    <th>菜色</th>
                    <th>售價 / 毛利</th>
                    <th>庫存</th>
                    <th>升級</th>
                    <th>調味</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((d) => {
                    const { metaLocked, starLocked, cpUnlockCost, needsCpUnlock, locked } = getDishLockState(d);
                    const cost = Math.round(
                      calcUnitIngredientCost(d, s.activeMarketPriceIndex, traitMods.costReduction) * diffCfg.ingredientCostMult
                    );
                    const fair = calcFairPrice(d, s.starRating, scenario);
                    const perc = getPricePerception(d.price, fair);
                    const margin = d.price > 0 ? Math.round(((d.price - cost) / d.price) * 100) : 0;
                    const lv = d.dishLevel ?? 1;
                    const upCost = 10 + lv * 8;
                    const canUpgrade = !locked && lv < 5 && s.kairoPoints.culinary >= upCost;
                    return (
                      <tr key={d.id} style={{ opacity: locked ? 0.65 : 1 }}>
                        <td>
                          <input
                            type="checkbox"
                            checked={d.enabled}
                            disabled={locked}
                            onChange={(e) => update(d.id, { enabled: e.target.checked })}
                          />
                        </td>
                        <td>
                          <div className="ledger-dish-cell">
                            {dishDataUrls[d.id] && <img src={dishDataUrls[d.id]} alt={d.name} className="ledger-dish-icon" />}
                            <div>
                              <div style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: 4 }}>
                                {d.name}
                                <span
                                  className="tag-pill"
                                  style={{
                                    background: lv >= 3 ? 'rgba(218,165,32,0.22)' : 'rgba(120,96,64,0.14)',
                                    color: lv >= 3 ? '#8a5514' : '#5e4a3a',
                                    fontSize: 10,
                                  }}
                                >
                                  Lv.{lv}
                                </span>
                              </div>
                              <div style={{ fontSize: 10.5, color: '#634f42' }}>
                                {metaLocked
                                  ? `🏆 需 ${d.metaUnlockStageName ?? '指定關卡'} 3★`
                                  : starLocked
                                    ? `需 ${d.unlockStar}★`
                                    : needsCpUnlock
                                      ? `需 ${cpUnlockCost} CP 解鎖`
                                      : `成本$${cost} · 售${d.soldToday}`}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                            <button
                              className="btn-parchment"
                              style={{ padding: '2px 6px' }}
                              disabled={locked}
                              onClick={() => update(d.id, { price: Math.max(30, d.price - 15) })}
                            >
                              −
                            </button>
                            <span className="tabular" style={{ minWidth: 42, textAlign: 'center', fontWeight: 700 }}>
                              ${d.price}
                            </span>
                            <button
                              className="btn-parchment"
                              style={{ padding: '2px 6px' }}
                              disabled={locked}
                              onClick={() => update(d.id, { price: d.price + 15 })}
                            >
                              ＋
                            </button>
                            <span className={`tag-pill tag-${perc.tone}`} style={{ fontSize: 10 }}>{perc.label} {margin}%</span>
                          </div>
                        </td>
                        <td className="tabular" style={{ fontWeight: 700, color: d.remainingStock === 0 && d.enabled ? '#b83b32' : '#261a14' }}>
                          {d.remainingStock}
                        </td>
                        <td>
                          {metaLocked ? (
                            <span className="tag-pill tag-high">🏆 需 {d.metaUnlockStageName ?? '指定關卡'} 3★</span>
                          ) : starLocked ? (
                            <span className="tag-pill tag-high"><Lock size={10} /> {d.unlockStar}★</span>
                          ) : needsCpUnlock ? (
                            <button
                              className="btn-brass"
                              style={{ padding: '3px 7px', fontSize: 11 }}
                              disabled={s.kairoPoints.culinary < cpUnlockCost}
                              onClick={() => handleUnlockDish(d)}
                            >
                              <Unlock size={11} /> 解鎖 ({cpUnlockCost} CP)
                            </button>
                          ) : lv >= 5 ? (
                            <span className="tag-pill tag-bargain">MAX</span>
                          ) : (
                            <button
                              className="btn-brass"
                              style={{ padding: '3px 7px', fontSize: 11 }}
                              disabled={!canUpgrade}
                              title="美味 +5、建議價 +12%"
                              onClick={() => handleUpgradeDish(d)}
                            >
                              <ArrowUpCircle size={11} /> {upCost}CP
                            </button>
                          )}
                        </td>
                        <td>
                          <button
                            className="btn-parchment"
                            style={{ padding: '3px 7px', fontSize: 11 }}
                            disabled={locked}
                            onClick={() => setEditingId(editingId === d.id ? null : d.id)}
                          >
                            微調
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>

              {/* Mobile Portrait 2-row Card List (<= 780px, zero horizontal scroll!) */}
              <div className="menu-mobile-list">
                {filtered.map((d) => {
                  const { metaLocked, starLocked, cpUnlockCost, needsCpUnlock, locked } = getDishLockState(d);
                  const cost = Math.round(
                    calcUnitIngredientCost(d, s.activeMarketPriceIndex, traitMods.costReduction) * diffCfg.ingredientCostMult
                  );
                  const fair = calcFairPrice(d, s.starRating, scenario);
                  const perc = getPricePerception(d.price, fair);
                  const margin = d.price > 0 ? Math.round(((d.price - cost) / d.price) * 100) : 0;
                  const lv = d.dishLevel ?? 1;
                  const upCost = 10 + lv * 8;
                  const canUpgrade = !locked && lv < 5 && s.kairoPoints.culinary >= upCost;
                  return (
                    <div key={d.id} className="menu-mobile-card" style={{ opacity: locked ? 0.72 : 1 }}>
                      {/* Row 1: Checkbox + Icon + Name/Lv + Cost/Sold + Price Stepper */}
                      <div className="menu-mobile-row1">
                        <label className="menu-mobile-check">
                          <input
                            type="checkbox"
                            checked={d.enabled}
                            disabled={locked}
                            onChange={(e) => update(d.id, { enabled: e.target.checked })}
                          />
                        </label>
                        {dishDataUrls[d.id] && <img src={dishDataUrls[d.id]} alt={d.name} className="ledger-dish-icon" />}
                        <div className="menu-mobile-info">
                          <div className="menu-mobile-title">
                            <span className="menu-mobile-name">{d.name}</span>
                            <span
                              className="tag-pill"
                              style={{
                                background: lv >= 3 ? 'rgba(218,165,32,0.22)' : 'rgba(120,96,64,0.14)',
                                color: lv >= 3 ? '#8a5514' : '#5e4a3a',
                                fontSize: 10,
                                flexShrink: 0,
                              }}
                            >
                              Lv.{lv}
                            </span>
                          </div>
                          <div className="menu-mobile-sub">
                            {metaLocked
                              ? `🏆 需 ${d.metaUnlockStageName ?? '指定關卡'} 3★`
                              : starLocked
                                ? `需 ${d.unlockStar}★`
                                : needsCpUnlock
                                  ? `解鎖 ${cpUnlockCost} CP`
                                  : `成本$${cost} · 售${d.soldToday}`}
                          </div>
                        </div>
                        <div className="menu-mobile-stepper">
                          <button
                            className="btn-parchment menu-tap-btn"
                            disabled={locked}
                            onClick={() => update(d.id, { price: Math.max(30, d.price - 15) })}
                          >
                            −
                          </button>
                          <span className="tabular menu-mobile-price">${d.price}</span>
                          <button
                            className="btn-parchment menu-tap-btn"
                            disabled={locked}
                            onClick={() => update(d.id, { price: d.price + 15 })}
                          >
                            ＋
                          </button>
                        </div>
                      </div>

                      {/* Row 2: Perception/Margin + Stock + Upgrade/Unlock + Tune */}
                      <div className="menu-mobile-row2">
                        <span className={`tag-pill tag-${perc.tone}`} style={{ fontSize: 10.5 }}>
                          {perc.label} {margin}%
                        </span>
                        <span
                          className="tabular menu-mobile-stock"
                          style={{ color: d.remainingStock === 0 && d.enabled ? '#b83b32' : '#4a3a2f' }}
                        >
                          庫存 {d.remainingStock}
                        </span>
                        <div className="menu-mobile-actions">
                          {metaLocked ? (
                            <span className="tag-pill tag-high">🏆 需 {d.metaUnlockStageName ?? '指定關卡'} 3★</span>
                          ) : starLocked ? (
                            <span className="tag-pill tag-high"><Lock size={10} /> 需 {d.unlockStar}★</span>
                          ) : needsCpUnlock ? (
                            <button
                              className="btn-brass menu-tap-btn"
                              disabled={s.kairoPoints.culinary < cpUnlockCost}
                              onClick={() => handleUnlockDish(d)}
                            >
                              <Unlock size={12} /> 解鎖 ({cpUnlockCost} CP)
                            </button>
                          ) : lv >= 5 ? (
                            <span className="tag-pill tag-bargain">MAX</span>
                          ) : (
                            <button
                              className="btn-brass menu-tap-btn"
                              disabled={!canUpgrade}
                              onClick={() => handleUpgradeDish(d)}
                            >
                              <ArrowUpCircle size={12} /> 升級 ({upCost} CP)
                            </button>
                          )}
                          <button
                            className="btn-parchment menu-tap-btn"
                            disabled={locked}
                            onClick={() => setEditingId(editingId === d.id ? null : d.id)}
                          >
                            微調
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>

        <div className="folio-footer">
          <span style={{ fontSize: 12, color: '#634f42' }}>
            上架菜色：{s.dishes.filter((d) => d.enabled).length} 道 ｜ 🍳 廚研點：{s.kairoPoints.culinary} CP
          </span>
          {autoPriceUnlocked ? (
            <button
              className="btn-brass"
              onClick={() => {
                if (simInstance.applySuggestedPrices()) {
                  audioEngine.playSfx('cash_register');
                  syncSnapshot();
                  showToast('已套用建議售價！');
                }
              }}
            >
              <Sparkles size={14} /> 一鍵建議定價
            </button>
          ) : canBuySmartPos ? (
            <button
              className="btn-brass"
              disabled={s.cash < simInstance.smartPosCost}
              title="一次購買即可解鎖一鍵建議定價，或達 2★ 免費解鎖"
              onClick={() => {
                const res = simInstance.unlockSmartPos();
                if (res.ok) {
                  audioEngine.playSfx('star_upgrade');
                  syncSnapshot();
                  showToast('💻 已解鎖智慧 POS！');
                } else {
                  audioEngine.playSfx('build_invalid');
                  showToast(res.reason ?? '資金不足');
                }
              }}
            >
              <Unlock size={14} /> 智慧POS (${simInstance.smartPosCost.toLocaleString()})
            </button>
          ) : (
            <button
              className="btn-parchment"
              disabled
              title="達 2★ 免費解鎖，或第 3 日 / 1.4★ 起可花 $6,500 購置智慧 POS"
            >
              <Lock size={13} /> 建議定價 (2★/D3購POS)
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
