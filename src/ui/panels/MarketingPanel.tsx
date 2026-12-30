import React from 'react';
import { DoorClosed, DoorOpen, Megaphone, Sparkles, X } from 'lucide-react';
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
            <h2 className="folio-title">宣傳企劃與營運設定</h2>
            <span className="folio-subtitle">品牌知名度 {Math.round(s.fame)} / 100 ｜ 美食雜誌排行 第 {s.magazineRank} 名</span>
          </div>
          <button className="hud-icon-btn" onClick={() => openPanel(null)}>
            <X size={16} />
          </button>
        </div>

        <div className="folio-body folio-scroll">
          {/* Quick Operations Controls */}
          <div className="parchment-card" style={{ marginBottom: 14, background: '#fdf4e2', borderColor: '#c89b54' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12 }}>
                <strong>空調：</strong>
                {([
                  ['OFF', '關閉'],
                  ['NORMAL', '標準'],
                  ['COMFORT', '舒適 (+氣氛)'],
                ] as const).map(([v, lbl]) => (
                  <button
                    key={v}
                    className={`btn-parchment ${s.operations.acTemp === v ? 'active' : ''}`}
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
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12 }}>
                <strong>制服：</strong>
                {([
                  ['apron', '休閒圍裙'],
                  ['vest', '經典背心'],
                  ['butler', '正式燕尾'],
                ] as const).map(([v, lbl]) => (
                  <button
                    key={v}
                    className={`btn-parchment ${s.operations.uniformStyle === v ? 'active' : ''}`}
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
              <div style={{ display: 'flex', gap: 6 }}>
                <button
                  className="btn-parchment"
                  onClick={() => {
                    if (simInstance.callCleaningCompany()) {
                      audioEngine.playSfx('customer_happy');
                      syncSnapshot();
                      showToast('全店清潔完畢，地板亮晶晶！');
                    } else showToast('資金不足（$1,500）');
                  }}
                >
                  <Sparkles size={13} /> 清潔公司 $1,500
                </button>
                <button
                  className={`btn-parchment ${!s.operations.acceptingGuests ? 'active' : ''}`}
                  onClick={() => {
                    audioEngine.playSfx('ui_click');
                    simInstance.updateOperations({ acceptingGuests: !s.operations.acceptingGuests });
                    syncSnapshot();
                  }}
                >
                  {s.operations.acceptingGuests ? <><DoorOpen size={13} /> 營業收客中</> : <><DoorClosed size={13} /> 暫停收客</>}
                </button>
              </div>
            </div>
          </div>

          <div className="card-grid-3">
            {MARKETING_CAMPAIGNS.map((c) => {
              const active = s.activeCampaigns.find((a) => a.id === c.id);
              return (
                <div
                  key={c.id}
                  className="parchment-card"
                  style={{ borderColor: active ? '#2e7d4f' : '#cbb595', background: active ? '#f0f9f3' : '#fffcf5' }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <strong style={{ fontSize: 15 }}>{c.name}</strong>
                    {active && <span className="tag-pill tag-bargain">剩 {active.daysLeft} 天</span>}
                  </div>
                  <p style={{ margin: 0, fontSize: 12, color: '#4a382b', lineHeight: 1.45 }}>{c.description}</p>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', fontSize: 11 }}>
                    <span className="tag-pill tag-fair">客流 ×{c.trafficMult.toFixed(2)}</span>
                    <span className="tag-pill tag-fair">知名 +{c.dailyFameGain}/日</span>
                    <span className="tag-pill tag-vip">VIP +{Math.round(c.vipBoost * 100)}%</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 'auto', paddingTop: 6 }}>
                    <span className="tabular" style={{ fontWeight: 700, color: '#261a14' }}>
                      ${c.cost.toLocaleString()} / {c.durationDays}日
                    </span>
                    <button
                      className="btn-brass"
                      disabled={Boolean(active) || s.cash < c.cost}
                      onClick={() => {
                        if (simInstance.launchCampaign(c.id)) {
                          audioEngine.playSfx('day_open');
                          syncSnapshot();
                          showToast(`已啟動「${c.name}」宣傳企劃！`);
                        }
                      }}
                    >
                      <Megaphone size={12} /> {active ? '進行中' : '立即刊登'}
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
