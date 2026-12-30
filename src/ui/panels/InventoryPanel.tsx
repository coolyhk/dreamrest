import React from 'react';
import { PackagePlus, X } from 'lucide-react';
import { audioEngine } from '../../audio/AudioEngine';
import { DISH_CATEGORY_LABELS, QUALITY_TIER_META } from '../../sim/catalogs';
import { calcUnitIngredientCost } from '../../sim/formulas';
import type { AutoRestockMode } from '../../sim/types';
import { simInstance, useGameStore } from '../../store/gameStore';

export const InventoryPanel: React.FC = () => {
  const s = useGameStore((st) => st.snapshot);
  const openPanel = useGameStore((st) => st.openPanel);
  const syncSnapshot = useGameStore((st) => st.syncSnapshot);
  const dishDataUrls = useGameStore((st) => st.dishDataUrls);
  const showToast = useGameStore((st) => st.showToast);

  const enabledDishes = s.dishes.filter((d) => d.enabled);

  const buy = (id: string, qty: number) => {
    const ok = simInstance.buyStock(id, qty, true);
    if (ok) {
      audioEngine.playSfx('cash_register');
      syncSnapshot();
    } else {
      audioEngine.playSfx('build_invalid');
      showToast('總資金不足，無法進貨！');
    }
  };

  const totalRestockCost = enabledDishes.reduce((sum, d) => {
    const need = Math.max(0, Math.max(20, d.starterStock) - d.remainingStock);
    return sum + need * calcUnitIngredientCost(d, s.activeMarketPriceIndex);
  }, 0);

  return (
    <div className="folio-backdrop" onClick={() => openPanel(null)}>
      <div className="bistro-parchment folio-modal" onClick={(e) => e.stopPropagation()}>
        <div className="folio-header">
          <div className="folio-title-group">
            <h2 className="folio-title">食材進貨</h2>
            <span className="folio-subtitle">
              管理每日備料庫存｜當前市場物價指數：
              <strong style={{ color: s.activeMarketPriceIndex > 1 ? '#f06e63' : '#68d08f', marginLeft: 4 }}>
                {Math.round(s.activeMarketPriceIndex * 100)}%
              </strong>
            </span>
          </div>
          <button className="hud-icon-btn" onClick={() => openPanel(null)}>
            <X size={16} />
          </button>
        </div>

        <div className="folio-tabs" style={{ justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: '#634f42' }}>每日自動備料模式：</span>
            {([
              ['MANUAL', '手動管理'],
              ['REPEAT_YESTERDAY', '沿用昨日銷量'],
              ['SMART_FORECAST', '智慧預測 (+15%)'],
            ] as Array<[AutoRestockMode, string]>).map(([mode, label]) => (
              <button
                key={mode}
                className={`btn-parchment ${s.operations.autoRestockMode === mode ? 'active' : ''}`}
                onClick={() => {
                  audioEngine.playSfx('ui_click');
                  simInstance.setAutoRestockMode(mode);
                  syncSnapshot();
                }}
              >
                {label}
              </button>
            ))}
          </div>
          <span className="tabular" style={{ fontSize: 12, color: '#261a14', fontWeight: 700 }}>
            可用資金：${s.cash.toLocaleString()} 圓
          </span>
        </div>

        <div className="folio-body folio-scroll">
          <table className="ledger-table">
            <thead>
              <tr>
                <th>上架菜色</th>
                <th>單份成本</th>
                <th>食材品質</th>
                <th>庫存狀態</th>
                <th>保存類型</th>
                <th>快速補貨（營業中緊急 +20%）</th>
              </tr>
            </thead>
            <tbody>
              {enabledDishes.map((d) => {
                const cost = calcUnitIngredientCost(d, s.activeMarketPriceIndex);
                const maxBar = Math.max(24, d.prepStock, d.starterStock);
                const ratio = Math.min(100, (d.remainingStock / maxBar) * 100);
                const low = d.remainingStock > 0 && d.remainingStock <= Math.max(3, Math.ceil(d.prepStock * 0.25));
                return (
                  <tr key={d.id}>
                    <td>
                      <div className="ledger-dish-cell">
                        {dishDataUrls[d.id] && <img src={dishDataUrls[d.id]} alt={d.name} className="ledger-dish-icon" />}
                        <div>
                          <div style={{ fontWeight: 700 }}>{d.name}</div>
                          <div style={{ fontSize: 11, color: '#634f42' }}>{DISH_CATEGORY_LABELS[d.category]}</div>
                        </div>
                      </div>
                    </td>
                    <td className="tabular">${cost}</td>
                    <td>{QUALITY_TIER_META[d.qualityTier].label}</td>
                    <td style={{ minWidth: 165 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <div className="stat-bar-track">
                          <div
                            className="stat-bar-fill"
                            style={{
                              width: `${ratio}%`,
                              background: d.remainingStock === 0 ? '#b83b32' : low ? '#e8a23a' : '#2e7d4f',
                            }}
                          />
                        </div>
                        <span
                          className="tabular"
                          style={{
                            fontWeight: 700,
                            minWidth: 44,
                            color: d.remainingStock === 0 ? '#b83b32' : low ? '#b86812' : '#261a14',
                          }}
                        >
                          {d.remainingStock} 份
                        </span>
                      </div>
                    </td>
                    <td>
                      <span className={`tag-pill ${d.perishable ? 'tag-high' : 'tag-bargain'}`}>
                        {d.perishable ? '當日鮮食' : '常溫保存'}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 5 }}>
                        <button className="btn-parchment" onClick={() => buy(d.id, 10)}>+10 份</button>
                        <button className="btn-parchment" onClick={() => buy(d.id, 25)}>+25 份</button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="folio-footer">
          <span style={{ fontSize: 12, color: '#634f42' }}>
            提示：生鮮食材打烊時未售出會報廢（酒類飲料可跨日保存）。
          </span>
          <button
            className="btn-brass"
            disabled={totalRestockCost <= 0 || s.cash < totalRestockCost}
            onClick={() => {
              audioEngine.playSfx('cash_register');
              const spent = simInstance.restockAllLow();
              syncSnapshot();
              showToast(`已一鍵補齊缺貨（共 $${spent.toLocaleString()} 圓）`);
            }}
          >
            <PackagePlus size={14} /> 一鍵補滿缺貨 (${totalRestockCost.toLocaleString()} 圓)
          </button>
        </div>
      </div>
    </div>
  );
};
