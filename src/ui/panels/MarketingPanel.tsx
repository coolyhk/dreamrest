import React from 'react';
import { DoorClosed, DoorOpen, Lock, Megaphone, Sparkles, X } from 'lucide-react';
import { audioEngine } from '../../audio/AudioEngine';
import { MARKETING_CAMPAIGNS } from '../../sim/catalogs';
import { simInstance, useGameStore } from '../../store/gameStore';

export const MarketingPanel: React.FC = () => {
  const s = useGameStore((st) => st.snapshot);
  const openPanel = useGameStore((st) => st.openPanel);
  const syncSnapshot = useGameStore((st) => st.syncSnapshot);
  const showToast = useGameStore((st) => st.showToast);

  return (
    <div className="folio-backdrop" onClick={() => openPanel(null)}>
      <div className="bistro-parchment folio-modal" onClick={(e) => e.stopPropagation()}>
        <div className="folio-header">
          <div className="folio-title-group">
            <h2 className="folio-title">宣傳與營運</h2>
            <span className="folio-subtitle">知名 {Math.round(s.fame)}/100 · 第 {s.magazineRank} 名</span>
          </div>
          <button className="hud-icon-btn" onClick={() => openPanel(null)}>
            <X size={16} />
          </button>
        </div>

        <div className="folio-body folio-scroll">
          {/* Quick Operations Controls */}
          <div className="parchment-card" style={{ marginBottom: 10, background: '#fdf4e2', borderColor: '#c89b54', padding: '9px 11px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11.5 }}>
                <strong>空調</strong>
                {([
                  ['OFF', '關'],
                  ['NORMAL', '標準'],
                  ['COMFORT', '舒適'],
                ] as const).map(([v, lbl]) => (
                  <button
                    key={v}
                    className={`btn-parchment ${s.operations.acTemp === v ? 'active' : ''}`}
                    style={{ padding: '3px 7px', fontSize: 11 }}
                    onClick={() => {
                      audioEngine.playSfx('ui_click');
                      simInstance.updateOperations({ acTemp: v });
                      syncSnapshot();
                    }}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11.5 }}>
                <strong>制服</strong>
                {([
                  ['apron', '圍裙'],
                  ['vest', '背心'],
                  ['butler', '燕尾'],
                ] as const).map(([v, lbl]) => (
                  <button
                    key={v}
                    className={`btn-parchment ${s.operations.uniformStyle === v ? 'active' : ''}`}
                    style={{ padding: '3px 7px', fontSize: 11 }}
                    onClick={() => {
                      audioEngine.playSfx('ui_click');
                      simInstance.updateOperations({ uniformStyle: v });
                      syncSnapshot();
                    }}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
              <div style={{ display: 'flex', gap: 5 }}>
                <button
                  className="btn-parchment"
                  style={{ padding: '3px 8px', fontSize: 11 }}
                  onClick={() => {
                    if (simInstance.callCleaningCompany()) {
                      audioEngine.playSfx('customer_happy');
                      syncSnapshot();
                      showToast('全店清潔完畢！');
                    } else showToast('資金不足（$1,500）');
                  }}
                >
                  <Sparkles size={12} /> 清潔 $1,500
                </button>
                <button
                  className={`btn-parchment ${!s.operations.acceptingGuests ? 'active' : ''}`}
                  style={{ padding: '3px 8px', fontSize: 11 }}
                  onClick={() => {
                    audioEngine.playSfx('ui_click');
                    simInstance.updateOperations({ acceptingGuests: !s.operations.acceptingGuests });
                    syncSnapshot();
                  }}
                >
                  {s.operations.acceptingGuests ? <><DoorOpen size={12} /> 收客中</> : <><DoorClosed size={12} /> 暫停收客</>}
                </button>
              </div>
            </div>
          </div>

          <div className="card-grid-3">
            {MARKETING_CAMPAIGNS.map((c) => {
              const active = s.activeCampaigns.find((a) => a.id === c.id);
              const minFame = c.minFame ?? 0;
              const fameLocked = s.gameMode !== 'sandbox' && s.fame < minFame;
              return (
                <div
                  key={c.id}
                  className="parchment-card"
                  style={{
                    borderColor: active ? '#2e7d4f' : fameLocked ? '#b8a898' : '#cbb595',
                    background: active ? '#f0f9f3' : '#fffcf5',
                    opacity: fameLocked ? 0.72 : 1,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 4 }}>
                    <strong style={{ fontSize: 14 }}>{c.name}</strong>
                    {active ? (
                      <span className="tag-pill tag-bargain">剩 {active.daysLeft} 天</span>
                    ) : fameLocked ? (
                      <span className="tag-pill tag-high">🔒 需知名 {minFame}</span>
                    ) : null}
                  </div>
                  <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap', fontSize: 11 }}>
                    <span className="tag-pill tag-fair">客流 ×{c.trafficMult.toFixed(2)}</span>
                    <span className="tag-pill tag-fair">知名 +{c.dailyFameGain}/日</span>
                    <span className="tag-pill tag-vip">VIP +{Math.round(c.vipBoost * 100)}%</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 'auto', paddingTop: 4 }}>
                    <span className="tabular" style={{ fontWeight: 700, fontSize: 12, color: '#261a14' }}>
                      ${c.cost.toLocaleString()} / {c.durationDays}日
                    </span>
                    <button
                      className="btn-brass"
                      style={{ padding: '4px 10px', fontSize: 11.5 }}
                      disabled={Boolean(active) || fameLocked || s.cash < c.cost}
                      onClick={() => {
                        if (simInstance.launchCampaign(c.id)) {
                          audioEngine.playSfx('day_open');
                          syncSnapshot();
                          showToast(`已啟動「${c.name}」！`);
                        } else if (fameLocked) {
                          audioEngine.playSfx('build_invalid');
                          showToast(`需知名度達 ${minFame} 方可刊登`);
                        }
                      }}
                    >
                      {fameLocked ? <Lock size={12} /> : <Megaphone size={12} />}{' '}
                      {active ? '進行中' : fameLocked ? `需 ${minFame}` : '刊登'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
