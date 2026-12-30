import React, { useState } from 'react';
import { ArrowUpCircle, ChefHat, Lock, Sparkles, X } from 'lucide-react';
import { audioEngine } from '../../audio/AudioEngine';
import { DISH_CATEGORY_LABELS, PORTION_LEVEL_META, QUALITY_TIER_META, SCENARIOS } from '../../sim/catalogs';
import { calcFairPrice, calcTraitModifiers, calcUnitIngredientCost, getPricePerception } from '../../sim/formulas';
import type { DishCategory } from '../../sim/types';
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
  const researchedDishes = s.dishes.filter((d) => d.researched);
  const researchDishes = s.dishes.filter((d) => d.isResearchDish);
  const unresearchedCount = researchDishes.filter((d) => !d.researched).length;

  const filtered =
    cat === 'ALL'
      ? researchedDishes
      : cat === 'RESEARCH'
        ? researchDishes
        : researchedDishes.filter((d) => d.category === cat);
  const editing = s.dishes.find((d) => d.id === editingId) ?? null;

  const activeChef = hiredChefs.find((c) => c.id === selectedChefId) ?? hiredChefs[0];

  const update = (id: string, patch: Parameters<typeof simInstance.updateDish>[1]) => {
    audioEngine.playSfx('ui_click');
    simInstance.updateDish(id, patch);
    syncSnapshot();
  };

  return (
    <div className="folio-backdrop" onClick={() => openPanel(null)}>
      <div className="bistro-parchment folio-modal" onClick={(e) => e.stopPropagation()}>
        <div className="folio-header">
          <div className="folio-title-group">
            <h2 className="folio-title">菜單設定、菜式升級與主廚研發</h2>
            <span className="folio-subtitle">
              🍳 廚研點：<strong className="tabular">{s.kairoPoints.culinary} CP</strong> ｜ 升級菜式 Lv.1→Lv.5 拉高美味與定價，或派主廚研發限定新菜單！
            </span>
          </div>
          <button className="hud-icon-btn" onClick={() => openPanel(null)}>
            <X size={16} />
          </button>
        </div>

        <div className="folio-tabs">
          <button className={`btn-parchment ${cat === 'ALL' ? 'active' : ''}`} onClick={() => setCat('ALL')}>
            全部菜色 ({researchedDishes.length})
          </button>
          <button
            className={`btn-parchment ${cat === 'RESEARCH' ? 'active' : ''}`}
            style={{ borderColor: '#c89b54', fontWeight: 700 }}
            onClick={() => setCat('RESEARCH')}
          >
            👨‍🍳 主廚研發 ({researchDishes.length - unresearchedCount}/{researchDishes.length})
          </button>
          {(Object.keys(DISH_CATEGORY_LABELS) as DishCategory[]).map((c) => (
            <button key={c} className={`btn-parchment ${cat === c ? 'active' : ''}`} onClick={() => setCat(c)}>
              {DISH_CATEGORY_LABELS[c]}
            </button>
          ))}
        </div>

        <div className="folio-body folio-scroll">
          {cat === 'RESEARCH' ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  background: '#fdf4e2',
                  border: '1px solid #c89b54',
                  borderRadius: 8,
                  padding: '8px 12px',
                  flexWrap: 'wrap',
                  gap: 8,
                }}
              >
                <div style={{ fontSize: 12, color: '#3b2b1e' }}>
                  <ChefHat size={14} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                  <strong>指派研發主廚：</strong>
                  <select
                    value={activeChef?.id ?? ''}
                    onChange={(e) => setSelectedChefId(e.target.value)}
                    style={{
                      marginLeft: 6,
                      padding: '3px 8px',
                      borderRadius: 6,
                      border: '1px solid #b89152',
                      background: '#fffaf0',
                      fontSize: 12,
                    }}
                  >
                    {hiredChefs.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}（廚藝 {c.stats.technique} · 專長 {c.specialtyCategory ? DISH_CATEGORY_LABELS[c.specialtyCategory] : '全能'}）
                      </option>
                    ))}
                  </select>
                  <span style={{ marginLeft: 8, fontSize: 11, color: '#246b42' }}>
                    專長相符享 8 折廚研點優惠！
                  </span>
                </div>
                <div className="tabular" style={{ fontSize: 13, fontWeight: 700, color: '#8a5514' }}>
                  目前持有：🍳 {s.kairoPoints.culinary} 廚研點
                </div>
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
                      <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                        {dishDataUrls[d.id] && (
                          <img src={dishDataUrls[d.id]} alt={d.name} className="ledger-dish-icon" style={{ width: 42, height: 42 }} />
                        )}
                        <div style={{ flex: 1 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <strong style={{ fontSize: 14 }}>{d.name}</strong>
                            <span className={`tag-pill ${d.researched ? 'tag-bargain' : 'tag-high'}`}>
                              {d.researched ? `已研發 · Lv.${d.dishLevel}` : '限定秘製'}
                            </span>
                          </div>
                          <div style={{ fontSize: 11, color: '#634f42', marginTop: 2 }}>
                            {DISH_CATEGORY_LABELS[d.category]} · 建議售價 ${calcFairPrice(d, s.starRating, scenario)} · 人氣 {d.baseAppeal}
                          </div>
                        </div>
                      </div>
                      <div style={{ fontSize: 11, color: '#4a382b' }}>
                        💡 {d.researchHint ?? '主廚靈感創作的限定名菜。'}
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 6, borderTop: '1px dashed rgba(125,93,46,0.3)' }}>
                        <span className="tabular" style={{ fontSize: 12, color: matchSpec ? '#246b42' : '#5e4a3a' }}>
                          {d.researched
                            ? '已加入菜單，可繼續升級至 Lv.5！'
                            : `需 🍳 ${finalCost} 廚研點${matchSpec ? '（專長8折！）' : ''}`}
                        </span>
                        {d.researched ? (
                          <button
                            className="btn-parchment"
                            style={{ fontSize: 11 }}
                            onClick={() => setCat('ALL')}
                          >
                            前往菜單管理
                          </button>
                        ) : (
                          <button
                            className="btn-brass"
                            style={{ padding: '4px 11px', fontSize: 12 }}
                            disabled={!canAfford || !activeChef}
                            onClick={() => {
                              const res = simInstance.researchChefDish(d.id, activeChef?.id);
                              if (res.ok) {
                                audioEngine.playSfx('star_upgrade');
                                syncSnapshot();
                                showToast(`🎉 主廚成功創作新菜單「${d.name}」！`);
                              } else {
                                audioEngine.playSfx('build_invalid');
                                showToast(res.reason ?? '廚研點不足');
                              }
                            }}
                          >
                            {canAfford ? <Sparkles size={12} /> : <Lock size={12} />} 立即研發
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
                <div className="parchment-card" style={{ marginBottom: 12, background: '#fdf4e2', borderColor: '#c89b54' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      {dishDataUrls[editing.id] && <img src={dishDataUrls[editing.id]} alt={editing.name} className="ledger-dish-icon" />}
                      <strong>{editing.name} (Lv.{editing.dishLevel ?? 1}) · 經典料理微調</strong>
                      <span style={{ fontSize: 11, color: '#634f42' }}>最佳調理時間：{editing.idealCookTime} 分鐘</span>
                    </div>
                    <button className="btn-parchment" onClick={() => setEditingId(null)}>收起</button>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 10 }}>
                    <label className="slider-row" style={{ color: '#261a14' }}>
                      <span>食材等級：{QUALITY_TIER_META[editing.qualityTier].label}</span>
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
                      <span>濃淡度：{editing.richness}/5</span>
                      <input
                        type="range"
                        min={1}
                        max={5}
                        value={editing.richness}
                        onChange={(e) => update(editing.id, { richness: Number(e.target.value) as 1 | 2 | 3 | 4 | 5 })}
                      />
                    </label>
                    <label className="slider-row" style={{ color: '#261a14' }}>
                      <span>油膩度：{editing.oiliness}/5</span>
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
                      <span>調理時間：{editing.configuredCookTime}分</span>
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

              <table className="ledger-table">
                <thead>
                  <tr>
                    <th>上架</th>
                    <th>菜色與等級</th>
                    <th>成本</th>
                    <th>售價（$圓）</th>
                    <th>評價 / 毛利</th>
                    <th>庫存</th>
                    <th>菜式升級</th>
                    <th>調味</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((d) => {
                    const locked = s.starRating < d.unlockStar;
                    const cost = calcUnitIngredientCost(d, s.activeMarketPriceIndex, traitMods.costReduction);
                    const fair = calcFairPrice(d, s.starRating, scenario);
                    const perc = getPricePerception(d.price, fair);
                    const margin = d.price > 0 ? Math.round(((d.price - cost) / d.price) * 100) : 0;
                    const lv = d.dishLevel ?? 1;
                    const upCost = 10 + lv * 8;
                    const canUpgrade = !locked && lv < 5 && s.kairoPoints.culinary >= upCost;
                    return (
                      <tr key={d.id} style={{ opacity: locked ? 0.55 : 1 }}>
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
                              <div style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: 5 }}>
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
                              <div style={{ fontSize: 11, color: '#634f42' }}>
                                {locked
                                  ? `需 ${d.unlockStar}★ 解鎖`
                                  : `${DISH_CATEGORY_LABELS[d.category]} · 今日售 ${d.soldToday} 份`}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="tabular">${cost}</td>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                            <button
                              className="btn-parchment"
                              style={{ padding: '2px 7px' }}
                              disabled={locked}
                              onClick={() => update(d.id, { price: Math.max(30, d.price - 15) })}
                            >
                              −
                            </button>
                            <span className="tabular" style={{ minWidth: 46, textAlign: 'center', fontWeight: 700 }}>
                              ${d.price}
                            </span>
                            <button
                              className="btn-parchment"
                              style={{ padding: '2px 7px' }}
                              disabled={locked}
                              onClick={() => update(d.id, { price: d.price + 15 })}
                            >
                              ＋
                            </button>
                          </div>
                        </td>
                        <td>
                          <span className={`tag-pill tag-${perc.tone}`}>{perc.label}</span>
                          <span className="tabular" style={{ marginLeft: 6, fontSize: 12, color: margin >= 45 ? '#246b42' : '#634f42' }}>
                            {margin}%
                          </span>
                        </td>
                        <td className="tabular" style={{ fontWeight: 700, color: d.remainingStock === 0 && d.enabled ? '#b83b32' : '#261a14' }}>
                          {d.remainingStock}
                        </td>
                        <td>
                          {lv >= 5 ? (
                            <span className="tag-pill tag-bargain">MAX</span>
                          ) : (
                            <button
                              className="btn-brass"
                              style={{ padding: '3px 8px', fontSize: 11 }}
                              disabled={!canUpgrade}
                              title={`消耗 ${upCost} 廚研點：美味 +5、建議定價 +12%`}
                              onClick={() => {
                                const res = simInstance.upgradeDishLevel(d.id);
                                if (res.ok) {
                                  audioEngine.playSfx('star_upgrade');
                                  syncSnapshot();
                                  showToast(`「${d.name}」升級至 Lv.${lv + 1}！`);
                                } else {
                                  audioEngine.playSfx('build_invalid');
                                  showToast(res.reason ?? '廚研點不足');
                                }
                              }}
                            >
                              <ArrowUpCircle size={11} /> 升級 {upCost}CP
                            </button>
                          )}
                        </td>
                        <td>
                          <button
                            className="btn-parchment"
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
            </>
          )}
        </div>

        <div className="folio-footer">
          <span style={{ fontSize: 12, color: '#634f42' }}>
            上架菜色：{s.dishes.filter((d) => d.enabled).length} 道 ｜ 🍳 廚研點：{s.kairoPoints.culinary} CP
          </span>
          <button
            className="btn-brass"
            onClick={() => {
              audioEngine.playSfx('cash_register');
              simInstance.applySuggestedPrices();
              syncSnapshot();
              showToast('已套用建議售價！');
            }}
          >
            <Sparkles size={14} /> 一鍵建議定價
          </button>
        </div>
      </div>
    </div>
  );
};
