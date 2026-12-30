import React, { useState } from 'react';
import { Award, X } from 'lucide-react';
import { getNextStarRequirements } from '../../sim/formulas';
import { simInstance, useGameStore } from '../../store/gameStore';

export const FinancePanel: React.FC = () => {
  const s = useGameStore((st) => st.snapshot);
  const openPanel = useGameStore((st) => st.openPanel);
  const dishDataUrls = useGameStore((st) => st.dishDataUrls);
  const [tab, setTab] = useState<'overview' | 'dishes' | 'stars'>('overview');

  const staffDailyWages = s.staff.filter((m) => m.hired).reduce((a, b) => a + b.dailyWage, 0);
  const estProfit = s.todayRevenue - s.todayIngredientSpent - staffDailyWages;

  const starInfo = getNextStarRequirements({
    starRating: s.starRating,
    cumulativeGuests: s.cumulativeGuests,
    rolling28Guests: s.rolling28Guests,
    avgEvaluation: s.avgEvaluation,
    lastMonthProfit: s.lastMonthProfit,
    lastMonthRevenue: s.lastMonthRevenue,
    magazineRank: s.magazineRank,
    fame: s.fame,
    avgChefTech: simInstance.getAvgChefTech(),
    avgStaffMorale: simInstance.getAvgStaffMorale(),
    cleanliness: s.decor.cleanliness,
    hasSecurity: s.furniture.some((f) => f.type === 'cctv' || f.type === 'sprinkler'),
    loanBalance: s.loanBalance,
  });

  const rankedDishes = [...s.dishes].filter((d) => d.enabled || d.totalSoldAllTime > 0).sort((a, b) => b.totalSoldAllTime - a.totalSoldAllTime);

  return (
    <div className="folio-backdrop" onClick={() => openPanel(null)}>
      <div className="bistro-parchment folio-modal" onClick={(e) => e.stopPropagation()}>
        <div className="folio-header">
          <div className="folio-title-group">
            <h2 className="folio-title">經營報表</h2>
            <span className="folio-subtitle">第 {s.magazineRank} 名 · 招待 {s.cumulativeGuests} 人</span>
          </div>
          <button className="hud-icon-btn" onClick={() => openPanel(null)}>
            <X size={16} />
          </button>
        </div>

        <div className="folio-tabs">
          <button className={`btn-parchment ${tab === 'overview' ? 'active' : ''}`} onClick={() => setTab('overview')}>
            今日損益
          </button>
          <button className={`btn-parchment ${tab === 'dishes' ? 'active' : ''}`} onClick={() => setTab('dishes')}>
            菜色銷量
          </button>
          <button className={`btn-parchment ${tab === 'stars' ? 'active' : ''}`} onClick={() => setTab('stars')}>
            升星 ({s.starRating}★)
          </button>
        </div>

        <div className="folio-body folio-scroll">
          {tab === 'overview' && (
            <>
              <div className="kpi-grid">
                <div className="kpi-box">
                  <div className="kpi-box-label">今日營業額</div>
                  <div className="kpi-box-val" style={{ color: '#246b42' }}>${s.todayRevenue.toLocaleString()}</div>
                </div>
                <div className="kpi-box">
                  <div className="kpi-box-label">今日進貨支出</div>
                  <div className="kpi-box-val">${s.todayIngredientSpent.toLocaleString()}</div>
                </div>
                <div className="kpi-box">
                  <div className="kpi-box-label">預估淨利</div>
                  <div className="kpi-box-val" style={{ color: estProfit >= 0 ? '#246b42' : '#b83b32' }}>
                    {estProfit >= 0 ? '+' : '-'}${Math.abs(estProfit).toLocaleString()}
                  </div>
                </div>
                <div className="kpi-box">
                  <div className="kpi-box-label">客人平均評價</div>
                  <div className="kpi-box-val">{s.avgEvaluation} <span style={{ fontSize: 11, fontWeight: 400 }}>/500</span></div>
                </div>
              </div>

              <div className="card-grid-2">
                <div className="parchment-card">
                  <strong>今日即時收支明細</strong>
                  <table className="ledger-table ledger-compact">
                    <tbody>
                      <tr><td>餐點銷售額</td><td className="tabular" style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>${s.todayFoodSales.toLocaleString()}</td></tr>
                      <tr><td>飲品酒類銷售</td><td className="tabular" style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>${s.todayDrinkSales.toLocaleString()}</td></tr>
                      <tr><td>滿意小費獎勵</td><td className="tabular" style={{ textAlign: 'right', whiteSpace: 'nowrap', color: '#246b42' }}>+${s.todayTips.toLocaleString()}</td></tr>
                      <tr><td>食材採購支出</td><td className="tabular" style={{ textAlign: 'right', whiteSpace: 'nowrap', color: '#b83b32' }}>-${s.todayIngredientSpent.toLocaleString()}</td></tr>
                      <tr><td>人事日薪（預估）</td><td className="tabular" style={{ textAlign: 'right', whiteSpace: 'nowrap', color: '#b83b32' }}>-${staffDailyWages.toLocaleString()}</td></tr>
                      <tr style={{ fontWeight: 700, borderTop: '2px solid #7d5d2e' }}>
                        <td>環境清潔度</td>
                        <td className="tabular" style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>{s.decor.cleanliness} / 100</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <div className="parchment-card">
                  <strong>歷史每日營收趨勢</strong>
                  {s.ledgerHistory.length === 0 ? (
                    <div style={{ fontSize: 12, color: '#634f42', padding: '24px 0', textAlign: 'center' }}>
                      完成第一天打烊結算後，將顯示每日收支圖表！
                    </div>
                  ) : (
                    <svg viewBox="0 0 320 130" style={{ width: '100%', height: 130 }}>
                      {[...s.ledgerHistory].reverse().slice(-7).map((l, idx, arr) => {
                        const maxVal = Math.max(1000, ...arr.map((x) => Math.max(x.totalRevenue, x.totalExpenses)));
                        const bw = 32;
                        const gap = 12;
                        const x = 16 + idx * (bw + gap);
                        const rH = Math.max(4, (l.totalRevenue / maxVal) * 90);
                        const eH = Math.max(4, (l.totalExpenses / maxVal) * 90);
                        return (
                          <g key={l.dayIndex}>
                            <rect x={x} y={102 - rH} width={14} height={rH} fill="#2e7d4f" rx="2" />
                            <rect x={x + 15} y={102 - eH} width={14} height={eH} fill="#b83b32" opacity="0.75" rx="2" />
                            <text x={x + 14} y={120} fontSize="10" textAnchor="middle" fill="#634f42">
                              D{l.dayIndex}
                            </text>
                          </g>
                        );
                      })}
                    </svg>
                  )}
                </div>
              </div>
            </>
          )}

          {tab === 'dishes' && (
            <table className="ledger-table ledger-compact">
              <thead>
                <tr>
                  <th>菜色</th>
                  <th style={{ textAlign: 'right' }}>售價</th>
                  <th style={{ textAlign: 'right' }}>今日 / 累計</th>
                  <th style={{ textAlign: 'right' }}>今日營收</th>
                </tr>
              </thead>
              <tbody>
                {rankedDishes.map((d) => (
                  <tr key={d.id}>
                    <td>
                      <div className="ledger-dish-cell">
                        {dishDataUrls[d.id] && <img src={dishDataUrls[d.id]} alt={d.name} className="ledger-dish-icon" />}
                        <strong style={{ fontSize: 12.5 }}>{d.name}</strong>
                      </div>
                    </td>
                    <td className="tabular" style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>${d.price}</td>
                    <td className="tabular" style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                      {d.soldToday} <span style={{ color: '#7a6552', fontSize: 11 }}>/ {d.totalSoldAllTime}</span>
                    </td>
                    <td className="tabular" style={{ textAlign: 'right', whiteSpace: 'nowrap', fontWeight: 700 }}>
                      ${d.revenueToday.toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {tab === 'stars' && (
            <div className="parchment-card">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                <Award size={18} color="#a87b32" />
                <strong style={{ fontSize: 16 }}>
                  {s.starRating >= 5 ? '已達成五星級傳說名店！' : `晉升目標：${starInfo.nextStar} 星級餐廳`}
                </strong>
              </div>
              {starInfo.checks.map((c) => (
                <div key={c.label} className="stat-row" style={{ fontSize: 13 }}>
                  <span style={{ minWidth: 105, color: '#261a14' }}>{c.label}</span>
                  <div className="stat-bar-track">
                    <div
                      className="stat-bar-fill"
                      style={{
                        width: `${c.met ? 100 : Math.min(95, (c.current / Math.max(1, c.required)) * 100)}%`,
                        background: c.met ? '#2e7d4f' : '#c89b54',
                      }}
                    />
                  </div>
                  <span className="tabular" style={{ minWidth: 86, textAlign: 'right', color: c.met ? '#246b42' : '#634f42' }}>
                    {c.label.includes('名次') || c.label.includes('冠軍') ? `#${c.current} / ≤${c.required}` : `${c.current} / ${c.required}`} {c.met ? '✓' : ''}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {s.dayPhase === 'DAILY_SETTLEMENT' && (
          <div className="folio-footer">
            <span style={{ fontSize: 12, color: '#634f42' }}>檢視完畢可返回結算畫面開啟次日</span>
            <button className="btn-brass" onClick={() => openPanel(null)}>
              ← 返回本日結算
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
