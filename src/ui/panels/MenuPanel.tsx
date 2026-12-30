import React, { useState } from 'react';
import { Sparkles, X } from 'lucide-react';
import { audioEngine } from '../../audio/AudioEngine';
import { DISH_CATEGORY_LABELS, PORTION_LEVEL_META, QUALITY_TIER_META, SCENARIOS } from '../../sim/catalogs';
import { calcFairPrice, calcUnitIngredientCost, getPricePerception } from '../../sim/formulas';
import type { DishCategory } from '../../sim/types';
import { simInstance, useGameStore } from '../../store/gameStore';

export const MenuPanel: React.FC = () => {
  const s = useGameStore((st) => st.snapshot);
  const openPanel = useGameStore((st) => st.openPanel);
  const syncSnapshot = useGameStore((st) => st.syncSnapshot);
  const dishDataUrls = useGameStore((st) => st.dishDataUrls);
  const showToast = useGameStore((st) => st.showToast);

  const [cat, setCat] = useState<'ALL' | DishCategory>('ALL');
  const [editingId, setEditingId] = useState<string | null>(null);

  const scenario = SCENARIOS[s.scenarioId];
  const filtered = cat === 'ALL' ? s.dishes : s.dishes.filter((d) => d.category === cat);
  const editing = s.dishes.find((d) => d.id === editingId) ?? null;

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
            <h2 className="folio-title">菜單設定</h2>
            <span className="folio-subtitle">調整售價、食材等級、份量、濃淡度與調理時間（過短將影響風味）</span>
          </div>
          <button className="hud-icon-btn" onClick={() => openPanel(null)}>
            <X size={16} />
          </button>
        </div>

        <div className="folio-tabs">
          <button className={`btn-parchment ${cat === 'ALL' ? 'active' : ''}`} onClick={() => setCat('ALL')}>
            全部菜色 ({s.dishes.length})
          </button>
          {(Object.keys(DISH_CATEGORY_LABELS) as DishCategory[]).map((c) => (
            <button key={c} className={`btn-parchment ${cat === c ? 'active' : ''}`} onClick={() => setCat(c)}>
              {DISH_CATEGORY_LABELS[c]}
            </button>
          ))}
        </div>

        <div className="folio-body folio-scroll">
          {editing && (
            <div className="parchment-card" style={{ marginBottom: 12, background: '#fdf4e2', borderColor: '#c89b54' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  {dishDataUrls[editing.id] && <img src={dishDataUrls[editing.id]} alt={editing.name} className="ledger-dish-icon" />}
                  <strong>{editing.name} · 經典料理微調</strong>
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
                <th>菜色名稱</th>
                <th>成本</th>
                <th>售價（$圓）</th>
                <th>評價 / 毛利</th>
                <th>庫存</th>
                <th>今日銷量</th>
                <th>調味</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((d) => {
                const locked = s.starRating < d.unlockStar;
                const cost = calcUnitIngredientCost(d, s.activeMarketPriceIndex);
                const fair = calcFairPrice(d, s.starRating, scenario);
                const perc = getPricePerception(d.price, fair);
                const margin = d.price > 0 ? Math.round(((d.price - cost) / d.price) * 100) : 0;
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
                          <div style={{ fontWeight: 700 }}>{d.name}</div>
                          <div style={{ fontSize: 11, color: '#634f42' }}>
                            {locked ? `需 ${d.unlockStar}★ 解鎖` : `${DISH_CATEGORY_LABELS[d.category]} · 熟練 ${Math.min(100, d.masteryXp * 2)}%`}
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
                    <td className="tabular">{d.soldToday} 份</td>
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
        </div>

        <div className="folio-footer">
          <span style={{ fontSize: 12, color: '#634f42' }}>
            上架菜色：{s.dishes.filter((d) => d.enabled).length} 道 ｜ 提醒：建議售價靠近合理區間以維持五星評價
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
