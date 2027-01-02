import React from 'react';
import { ArrowRight, BarChart3, Star } from 'lucide-react';
import { SHOWCASE_ART } from '../../art/showcaseAssets';
import { audioEngine } from '../../audio/AudioEngine';
import { WEEKDAY_NAMES } from '../../sim/catalogs';
import { saveGameToSlot } from '../../sim/saveStorage';
import { simInstance, useGameStore } from '../../store/gameStore';

export const DailySettlementModal: React.FC = () => {
  const s = useGameStore((st) => st.snapshot);
  const ledger = s.latestLedger;
  const activePanel = useGameStore((st) => st.activePanel);
  const syncSnapshot = useGameStore((st) => st.syncSnapshot);
  const openPanel = useGameStore((st) => st.openPanel);
  const refreshSaves = useGameStore((st) => st.refreshSaves);

  if (s.dayPhase !== 'DAILY_SETTLEMENT' || !ledger || activePanel !== null) return null;

  const sealText =
    ledger.grade === 'GREAT' ? '大豐收！' : ledger.grade === 'GOOD' ? '穩健成長' : '赤字警報';
  const sealCls =
    ledger.grade === 'GREAT' ? '' : ledger.grade === 'GOOD' ? 'good' : 'warn';

  const startNext = () => {
    audioEngine.playSfx('day_open');
    simInstance.startNextDay();
    saveGameToSlot('auto', simInstance.serialize());
    refreshSaves();
    syncSnapshot();
  };

  return (
    <div className="folio-backdrop" style={{ zIndex: 55 }}>
      <div className="bistro-parchment folio-modal folio-modal-auto" style={{ width: 'min(680px, 94vw)', position: 'relative' }}>
        <div className="folio-header">
          <div className="folio-title-group">
            <h2 className="folio-title">本日結算明細</h2>
            <span className="folio-subtitle">
              第{ledger.year}年 {ledger.month}月{ledger.dayOfMonth}日 ({WEEKDAY_NAMES[ledger.weekday]})
            </span>
          </div>
        </div>

        <div className={`wax-seal ${sealCls}`}>{sealText}</div>

        <div className="folio-body folio-scroll">
          <div className="kpi-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)', marginTop: 4 }}>
            <div className="kpi-box">
              <div className="kpi-box-label">本日招待</div>
              <div className="kpi-box-val">{ledger.guestsServed} 人</div>
            </div>
            <div className="kpi-box">
              <div className="kpi-box-label">平均評價</div>
              <div className="kpi-box-val">{ledger.avgEvaluation} <span style={{ fontSize: 11 }}>/500</span></div>
            </div>
            <div className="kpi-box">
              <div className="kpi-box-label">星級與排行</div>
              <div className="kpi-box-val" style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                <Star size={15} fill="#c89b54" color="#c89b54" />
                {ledger.starRatingAfter}★ · #{ledger.magazineRank}
              </div>
            </div>
          </div>

          <table className="ledger-table ledger-compact">
            <tbody>
              <tr><td>餐點銷售收入</td><td className="tabular" style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>+${ledger.foodSales.toLocaleString()}</td></tr>
              <tr><td>飲品酒類收入</td><td className="tabular" style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>+${ledger.drinkSales.toLocaleString()}</td></tr>
              <tr><td>滿意小費獎勵</td><td className="tabular" style={{ textAlign: 'right', whiteSpace: 'nowrap', color: '#246b42' }}>+${ledger.tips.toLocaleString()}</td></tr>
              <tr><td>食材採購（報廢 ${ledger.wasteCost.toLocaleString()}）</td><td className="tabular" style={{ textAlign: 'right', whiteSpace: 'nowrap', color: '#b83b32' }}>-${ledger.ingredientCost.toLocaleString()}</td></tr>
              <tr><td>員工薪資總額</td><td className="tabular" style={{ textAlign: 'right', whiteSpace: 'nowrap', color: '#b83b32' }}>-${ledger.staffWages.toLocaleString()}</td></tr>
              <tr><td>店租與水電瓦斯</td><td className="tabular" style={{ textAlign: 'right', whiteSpace: 'nowrap', color: '#b83b32' }}>-${(ledger.rent + ledger.utilities).toLocaleString()}</td></tr>
              {(ledger.adCost + ledger.cleaningCost + ledger.repairCost) > 0 && (
                <tr><td>宣傳・清潔・維修</td><td className="tabular" style={{ textAlign: 'right', whiteSpace: 'nowrap', color: '#b83b32' }}>-${(ledger.adCost + ledger.cleaningCost + ledger.repairCost).toLocaleString()}</td></tr>
              )}
              <tr style={{ fontWeight: 900, fontSize: 15, borderTop: '2.5px double #7d5d2e' }}>
                <td>本日淨利潤</td>
                <td className="tabular" style={{ textAlign: 'right', whiteSpace: 'nowrap', color: ledger.netProfit >= 0 ? '#246b42' : '#b83b32' }}>
                  {ledger.netProfit >= 0 ? '+' : '-'}${Math.abs(ledger.netProfit).toLocaleString()}
                </td>
              </tr>
            </tbody>
          </table>

          {(ledger.liveKairoPoints || ledger.settlementKairoPoints) && (() => {
            const live = ledger.liveKairoPoints ?? { culinary: 0, appeal: 0, craft: 0 };
            const end = ledger.settlementKairoPoints ?? { culinary: 0, appeal: 0, craft: 0 };
            const items = [
              { label: '🍳 廚研 CP', live: live.culinary, end: end.culinary, color: '#9c620e' },
              { label: '✨ 魅力 AP', live: live.appeal, end: end.appeal, color: '#9e2d5c' },
              { label: '🏛 匠藝 FP', live: live.craft, end: end.craft, color: '#146b78' },
            ];
            return (
              <div className="settlement-points-strip">
                {items.map((it) => (
                  <div key={it.label} className="settlement-point-pill">
                    <div className="settlement-point-head" style={{ color: it.color }}>
                      <span>{it.label}</span>
                      <strong className="tabular">+{it.live + it.end}</strong>
                    </div>
                    <div className="settlement-point-sub tabular">
                      現場 +{it.live} · 結算 +{it.end}
                    </div>
                  </div>
                ))}
              </div>
            );
          })()}

          <div
            style={{
              marginTop: 12,
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              background: '#fdf4e2',
              border: '1px solid #d4b072',
              borderRadius: 8,
              padding: '8px 12px',
              fontSize: 12,
            }}
          >
            <img
              src={SHOWCASE_ART['mentor-owner']}
              alt="店主建議"
              style={{ width: 42, height: 42, borderRadius: '50%', objectFit: 'cover', border: '1.5px solid #c89b54' }}
            />
            <div>
              <strong>店主備忘：</strong>{ledger.tipForTomorrow}
              {ledger.starRatingAfter > ledger.starRatingBefore && (
                <div style={{ color: '#9c5a08', fontWeight: 700, marginTop: 2 }}>
                  ★ 恭喜晉升 {ledger.starRatingAfter} 星級！已解鎖新菜單與裝潢項目！
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="folio-footer">
          <button className="btn-parchment" onClick={() => openPanel('finance')}>
            <BarChart3 size={14} /> 檢視詳細報表
          </button>
          <button className="btn-brass" onClick={startNext}>
            開始次日營業 <ArrowRight size={15} />
          </button>
        </div>
      </div>
    </div>
  );
};
