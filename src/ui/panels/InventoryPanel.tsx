import React from 'react';
import { Lock, PackagePlus, X } from 'lucide-react';
import { audioEngine } from '../../audio/AudioEngine';
import { QUALITY_TIER_META } from '../../sim/catalogs';
import { DIFFICULTY_CONFIGS } from '../../sim/expansionCatalogs';
import { calcTraitModifiers, calcUnitIngredientCost } from '../../sim/formulas';
import type { AutoRestockMode } from '../../sim/types';
import { simInstance, useGameStore } from '../../store/gameStore';

export const InventoryPanel: React.FC = () => {
  const s = useGameStore((st) => st.snapshot);
  const openPanel = useGameStore((st) => st.openPanel);
  const syncSnapshot = useGameStore((st) => st.syncSnapshot);
  const dishDataUrls = useGameStore((st) => st.dishDataUrls);
  const showToast = useGameStore((st) => st.showToast);

  const enabledDishes = s.dishes.filter((d) => d.enabled);
  const traitMods = calcTraitModifiers(s.activeTraitIds);
  const diffCfg = DIFFICULTY_CONFIGS[s.difficulty] ?? DIFFICULTY_CONFIGS.normal;
  const smartLocked = s.gameMode !== 'sandbox' && s.starRating < 2;

  const getAdjustedCost = (d: (typeof enabledDishes)[number]) =>
    Math.round(calcUnitIngredientCost(d, s.activeMarketPriceIndex, traitMods.costReduction) * diffCfg.ingredientCostMult);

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
    return sum + need * getAdjustedCost(d);
  }, 0);

  return (
    <div className="folio-backdrop" onClick={() => openPanel(null)}>
      <div className="bistro-parchment folio-modal" onClick={(e) => e.stopPropagation()}>
        <div className="folio-header">
          <div className="folio-title-group">
            <h2 className="folio-title">食材進貨</h2>
            <span className="folio-subtitle">
              物價{' '}
              <strong style={{ color: s.activeMarketPriceIndex > 1 ? '#f06e63' : '#68d08f' }}>
                {Math.round(s.activeMarketPriceIndex * 100)}%
              </strong>{' '}
              · 難度×{diffCfg.ingredientCostMult.toFixed(1)} · 資金 <strong className="tabular">${s.cash.toLocaleString()}</strong>
            </span>
          </div>
          <button className="hud-icon-btn" onClick={() => openPanel(null)}>
            <X size={16} />
          </button>
        </div>

        <div className="folio-tabs">
          {([
            ['MANUAL', '手動備料'],
            ['REPEAT_YESTERDAY', '沿用昨日'],
            ['SMART_FORECAST', smartLocked ? '智慧補貨 (2★)' : '🤖 智慧補貨'],
          ] as Array<[AutoRestockMode, string]>).map(([mode, label]) => {
            const isLocked = mode === 'SMART_FORECAST' && smartLocked;
            return (
              <button
                key={mode}
                className={`btn-parchment ${s.operations.autoRestockMode === mode ? 'active' : ''}`}
                disabled={isLocked}
                title={isLocked ? '達 2★ 名店後解鎖自動智慧補貨' : undefined}
                onClick={() => {
                  const restocked = simInstance.setAutoRestockMode(mode);
                  if (restocked < 0) {
                    audioEngine.playSfx('build_invalid');
                    showToast('「智慧補貨」將於 2★ 名店解鎖！');
                    return;
                  }
                  audioEngine.playSfx('ui_click');
                  syncSnapshot();
                  if (mode === 'SMART_FORECAST') {
                    showToast(
                      restocked > 0
                        ? `🤖 智慧補貨已啟用，並立即補齊 ${restocked} 道缺貨菜色（含 +10% 急送費）！`
                        : '🤖 智慧補貨已啟用：營業中低於 3 份將自動補貨（+10% 急送費）'
                    );
                  }
                }}
              >
                {isLocked && <Lock size={11} />} {label}
              </button>
            );
          })}
        </div>

        <div className="folio-body folio-scroll">
          <table className="ledger-table ledger-compact">
            <thead>
              <tr>
                <th>菜色</th>
                <th>成本</th>
                <th>庫存</th>
                <th style={{ textAlign: 'right' }}>補貨</th>
              </tr>
            </thead>
            <tbody>
              {enabledDishes.map((d) => {
                const cost = getAdjustedCost(d);
                const maxBar = Math.max(24, d.prepStock, d.starterStock);
                const ratio = Math.min(100, (d.remainingStock / maxBar) * 100);
                const low = d.remainingStock > 0 && d.remainingStock <= Math.max(3, Math.ceil(d.prepStock * 0.25));
                return (
                  <tr key={d.id}>
                    <td>
                      <div className="ledger-dish-cell">
                        {dishDataUrls[d.id] && <img src={dishDataUrls[d.id]} alt={d.name} className="ledger-dish-icon" />}
                        <div>
                          <div style={{ fontWeight: 700, fontSize: 12 }}>{d.name}</div>
                          <div style={{ fontSize: 10, color: '#634f42' }}>
                            {QUALITY_TIER_META[d.qualityTier].label} · {d.perishable ? '鮮食' : '常溫'}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="tabular" style={{ whiteSpace: 'nowrap' }}>${cost}</td>
                    <td style={{ minWidth: 66 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                        <div className="stat-bar-track" style={{ minWidth: 28 }}>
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
                            minWidth: 20,
                            textAlign: 'right',
                            color: d.remainingStock === 0 ? '#b83b32' : low ? '#b86812' : '#261a14',
                          }}
                        >
                          {d.remainingStock}
                        </span>
                      </div>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 3, justifyContent: 'flex-end' }}>
                        <button className="btn-parchment" style={{ padding: '3px 6px', fontSize: 10.5 }} onClick={() => buy(d.id, 10)}>+10</button>
                        <button className="btn-parchment" style={{ padding: '3px 6px', fontSize: 10.5 }} onClick={() => buy(d.id, 25)}>+25</button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="folio-footer">
          <span style={{ fontSize: 11, color: '#634f42' }}>鮮食打烊報廢 · 智慧補貨 +10% · 緊急補貨 +20%</span>
          <button
            className="btn-brass"
            disabled={totalRestockCost <= 0 || s.cash < totalRestockCost}
            onClick={() => {
              audioEngine.playSfx('cash_register');
              const spent = simInstance.restockAllLow();
              syncSnapshot();
              showToast(`已補滿（$${spent.toLocaleString()}）`);
            }}
          >
            <PackagePlus size={14} /> 一鍵補滿 (${totalRestockCost.toLocaleString()})
          </button>
        </div>
      </div>
    </div>
  );
};
