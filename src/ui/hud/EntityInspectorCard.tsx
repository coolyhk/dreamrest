import React from 'react';
import { Move, Sparkles, X } from 'lucide-react';
import { getCustomerPortrait } from '../../art/customerPortraits';
import { SHOWCASE_ART } from '../../art/showcaseAssets';
import { CUSTOMER_ARCHETYPES, FURNITURE_BY_TYPE } from '../../sim/catalogs';
import { useGameStore } from '../../store/gameStore';

const STATE_LABELS: Record<string, string> = {
  PASS_BY: '路過門口',
  APPROACH_DOOR: '準備進店',
  WAIT_FOR_HOST: '等候帶位',
  WALK_TO_SEAT: '入座中',
  SEATED_DECIDING: '閱讀菜單中',
  WAIT_FOR_WAITER_ORDER: '等待點餐',
  ORDERED_WAIT_FOOD: '等候上菜',
  EATING: '享用餐點中',
  POST_MEAL_CHAT: '餐後閒聊',
  USE_RESTROOM: '前往化妝室',
  GO_TO_REGISTER: '前往結帳',
  WAIT_AT_REGISTER: '排隊結帳中',
  PAYING: '結帳付款中',
  LEAVING: '滿意離去',
  LEAVE_ANGRY: '生氣離店',
};

const STAFF_STATE_LABELS: Record<string, string> = {
  IDLE: '待機巡視',
  WALKING: '移動中',
  GREETING: '接待帶位',
  TAKING_ORDER: '紀錄點餐',
  COOKING: '烹飪料理中',
  PICKING_UP: '取餐中',
  SERVING: '上菜服務',
  CASHIERING: '收銀結帳',
  BUSING: '收拾餐桌',
  CLEANING_RESTROOM: '清潔化妝室',
};

export const EntityInspectorCard: React.FC = () => {
  const sel = useGameStore((st) => st.selectedEntity);
  const setSel = useGameStore((st) => st.setSelectedEntity);
  const snapshot = useGameStore((st) => st.snapshot);
  const openPanel = useGameStore((st) => st.openPanel);
  const startMovingFurniture = useGameStore((st) => st.startMovingFurniture);

  if (!sel) return null;

  if (sel.type === 'customer') {
    const party = snapshot.customers.find((p) => p.id === sel.id);
    if (!party) return null;
    const arch = CUSTOMER_ARCHETYPES[party.archetypeId];
    const pRatio = Math.round((party.patience / Math.max(1, party.maxPatience)) * 100);
    return (
      <div className="bistro-hud-panel inspector-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <img
              src={getCustomerPortrait(party.archetypeId)}
              alt={arch.name}
              style={{ width: 42, height: 42, borderRadius: '50%', objectFit: 'cover', border: '1.5px solid #d4a64a' }}
            />
            <div>
              <div style={{ fontWeight: 700, fontSize: 13, color: party.isVip ? '#f5d378' : '#f5ece0' }}>
                {party.isVip && <Sparkles size={12} style={{ marginRight: 3 }} />}
                {arch.name}（{party.size}位）
              </div>
              <div style={{ fontSize: 11, color: '#bba896' }}>{STATE_LABELS[party.state] ?? party.state}</div>
            </div>
          </div>
          <button className="hud-icon-btn" style={{ width: 26, height: 26 }} onClick={() => setSel(null)}>
            <X size={13} />
          </button>
        </div>

        <div style={{ fontSize: 12, marginBottom: 6, color: '#f5dda4', background: 'rgba(255,255,255,0.05)', padding: '6px 8px', borderRadius: 6 }}>
          「{party.thoughtText ?? '這間店氣氛真溫馨。'}」
        </div>

        <div className="stat-row" style={{ color: '#bba896', marginBottom: 4 }}>
          <span>耐心值</span>
          <div className="stat-bar-track" style={{ background: 'rgba(255,255,255,0.12)' }}>
            <div
              className="stat-bar-fill"
              style={{
                width: `${pRatio}%`,
                background: pRatio > 50 ? '#68d08f' : pRatio > 25 ? '#e8a23a' : '#f06e63',
              }}
            />
          </div>
          <span className="tabular">{pRatio}%</span>
        </div>

        {party.orders.length > 0 && (
          <div style={{ fontSize: 11, color: '#bba896', marginTop: 6 }}>
            已點帳單：<strong className="tabular" style={{ color: '#f5dda4' }}>${party.billTotal.toLocaleString()} 圓</strong>
            （{party.orders.length} 項）
          </div>
        )}
      </div>
    );
  }

  if (sel.type === 'staff') {
    const m = snapshot.staff.find((s) => s.id === sel.id);
    if (!m) return null;
    return (
      <div className="bistro-hud-panel inspector-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <img
              src={SHOWCASE_ART[m.avatarId]}
              alt={m.name}
              style={{ width: 42, height: 42, borderRadius: '50%', objectFit: 'cover', border: '1.5px solid #d4a64a' }}
            />
            <div>
              <div style={{ fontWeight: 700, fontSize: 13, color: '#f5dda4' }}>
                {m.name} <span style={{ fontSize: 11, color: '#bba896' }}>Lv.{m.level}</span>
              </div>
              <div style={{ fontSize: 11, color: '#bba896' }}>
                {m.role === 'chef' ? '內場主廚' : '外場服務生'} · {STAFF_STATE_LABELS[m.state] ?? m.state}
              </div>
            </div>
          </div>
          <button className="hud-icon-btn" style={{ width: 26, height: 26 }} onClick={() => setSel(null)}>
            <X size={13} />
          </button>
        </div>

        <div className="stat-row" style={{ color: '#bba896', marginBottom: 4 }}>
          <span>體力</span>
          <div className="stat-bar-track" style={{ background: 'rgba(255,255,255,0.12)' }}>
            <div className="stat-bar-fill" style={{ width: `${Math.round(m.stamina)}%`, background: '#6ea8dc' }} />
          </div>
          <span className="tabular">{Math.round(m.stamina)}</span>
        </div>
        <div className="stat-row" style={{ color: '#bba896', marginBottom: 8 }}>
          <span>士氣</span>
          <div className="stat-bar-track" style={{ background: 'rgba(255,255,255,0.12)' }}>
            <div className="stat-bar-fill" style={{ width: `${Math.round(m.morale)}%`, background: '#68d08f' }} />
          </div>
          <span className="tabular">{Math.round(m.morale)}</span>
        </div>

        <button className="btn-walnut" style={{ width: '100%' }} onClick={() => openPanel('staff')}>
          前往人事管理
        </button>
      </div>
    );
  }

  const f = snapshot.furniture.find((item) => item.id === sel.id);
  if (!f) return null;
  const def = FURNITURE_BY_TYPE[f.type];
  return (
    <div className="bistro-hud-panel inspector-card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
        <div>
          <div style={{ fontWeight: 700, fontSize: 13, color: '#f5dda4' }}>{def?.name ?? f.type}</div>
          <div style={{ fontSize: 11, color: '#bba896' }}>
            {f.seats > 0 ? `${f.seats} 人座 · ${f.occupiedByPartyId ? '使用中' : f.isDirty ? '待清潔' : '空桌可用'}` : def?.description}
          </div>
        </div>
        <button className="hud-icon-btn" style={{ width: 26, height: 26 }} onClick={() => setSel(null)}>
          <X size={13} />
        </button>
      </div>
      <div style={{ display: 'flex', gap: 10, fontSize: 11, color: '#f5ece0', marginBottom: 8 }}>
        <span>高級 +{f.luxury}</span>
        <span>流行 +{f.trendiness}</span>
        <span>氣氛 +{f.atmosphere}</span>
      </div>
      <button className="btn-brass" style={{ width: '100%' }} onClick={() => startMovingFurniture(f.id)}>
        <Move size={13} /> 移動／旋轉此傢俬
      </button>
    </div>
  );
};
