import React from 'react';
import { Move, Sparkles, X, Zap } from 'lucide-react';
import { getCustomerPortrait, getNationPortrait } from '../../art/customerPortraits';
import { SHOWCASE_ART } from '../../art/showcaseAssets';
import { audioEngine } from '../../audio/AudioEngine';
import { CUSTOMER_ARCHETYPES, FURNITURE_BY_TYPE } from '../../sim/catalogs';
import { EQUIPMENT_BY_ID, MYSTERY_ORGANIZATIONS, NATIONALITY_META } from '../../sim/expansionCatalogs';
import { simInstance, useGameStore } from '../../store/gameStore';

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
  const syncSnapshot = useGameStore((st) => st.syncSnapshot);
  const showToast = useGameStore((st) => st.showToast);

  if (!sel) return null;

  if (sel.type === 'customer') {
    const party = snapshot.customers.find((p) => p.id === sel.id);
    if (!party) return null;
    const arch = CUSTOMER_ARCHETYPES[party.archetypeId];
    const pRatio = Math.round((party.patience / Math.max(1, party.maxPatience)) * 100);
    const nat = party.nationality ? NATIONALITY_META[party.nationality] : null;
    const org = party.mysteryOrgId ? MYSTERY_ORGANIZATIONS[party.mysteryOrgId] : null;
    const isPriority = snapshot.prioritizeMysteryCritic && party.isVip;

    return (
      <div className="bistro-hud-panel inspector-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <img
              src={getCustomerPortrait(party.archetypeId, party.portraitId)}
              alt={arch.name}
              style={{ width: 42, height: 42, borderRadius: '50%', objectFit: 'cover', border: '1.5px solid #d4a64a' }}
            />
            <div>
              <div style={{ fontWeight: 700, fontSize: 13, color: party.isVip ? '#f5d378' : '#f5ece0' }}>
                {party.isVip && <Sparkles size={12} style={{ marginRight: 3 }} />}
                {nat ? `${nat.flag} ` : ''}
                {org ? org.badge : arch.name}（{party.size}位）
              </div>
              <div style={{ fontSize: 11, color: '#bba896' }}>
                {nat ? `${nat.label} · ` : ''}
                {STATE_LABELS[party.state] ?? party.state}
              </div>
            </div>
          </div>
          <button className="hud-icon-btn" style={{ width: 26, height: 26 }} onClick={() => setSel(null)}>
            <X size={13} />
          </button>
        </div>

        {org && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 6,
              fontSize: 11,
              color: '#ffe29a',
              background: 'rgba(218,165,32,0.16)',
              border: '1px solid rgba(245,211,120,0.45)',
              borderRadius: 6,
              padding: '5px 8px',
              marginBottom: 7,
            }}
          >
            <span>門檻 {org.minEvalForPass}分 · 賞 ${org.cashReward.toLocaleString()}</span>
            {party.state !== 'LEAVING' && party.state !== 'LEAVE_ANGRY' && (
              <button
                className={isPriority ? 'btn-brass' : 'btn-walnut'}
                style={{ padding: '3px 8px', fontSize: 11, whiteSpace: 'nowrap' }}
                onClick={() => {
                  const next = !snapshot.prioritizeMysteryCritic;
                  audioEngine.playSfx(next ? 'star_upgrade' : 'ui_click');
                  simInstance.setPrioritizeMysteryCritic(next);
                  syncSnapshot();
                  showToast(next ? '⚡ 已開啟優先服務神秘食客！' : '已取消優先服務');
                }}
              >
                <Zap size={11} /> {isPriority ? '優先中' : '優先服務'}
              </button>
            )}
          </div>
        )}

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
    const nat = m.nationality ? NATIONALITY_META[m.nationality] : null;
    const toolDef = m.equippedToolUid
      ? EQUIPMENT_BY_ID[snapshot.ownedEquipment.find((e) => e.uid === m.equippedToolUid)?.defId ?? '']
      : null;
    const attireDef = m.equippedAttireUid
      ? EQUIPMENT_BY_ID[snapshot.ownedEquipment.find((e) => e.uid === m.equippedAttireUid)?.defId ?? '']
      : null;
    return (
      <div className="bistro-hud-panel inspector-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <img
              src={m.portraitId ? getNationPortrait(m.portraitId) : SHOWCASE_ART[m.avatarId]}
              alt={m.name}
              style={{ width: 42, height: 42, borderRadius: '50%', objectFit: 'cover', border: '1.5px solid #d4a64a' }}
            />
            <div>
              <div style={{ fontWeight: 700, fontSize: 13, color: '#f5dda4' }}>
                {nat ? `${nat.flag} ` : ''}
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

        {(toolDef || attireDef) && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginBottom: 6, fontSize: 10 }}>
            <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
              {toolDef && (
                <span className="tag-pill tag-bargain" title={toolDef.perkLabel ?? toolDef.description}>
                  {toolDef.icon} {toolDef.name}
                </span>
              )}
              {attireDef && (
                <span className="tag-pill tag-bargain" title={attireDef.perkLabel ?? attireDef.description}>
                  {attireDef.icon} {attireDef.name}
                </span>
              )}
            </div>
            {toolDef?.perkLabel && (
              <div style={{ color: '#e5c07b', fontSize: 10 }}>⚡ {toolDef.perkLabel}</div>
            )}
            {attireDef?.perkLabel && (
              <div style={{ color: '#e5c07b', fontSize: 10 }}>⚡ {attireDef.perkLabel}</div>
            )}
          </div>
        )}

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
          前往人事管理與換裝
        </button>
      </div>
    );
  }

  const f = snapshot.furniture.find((item) => item.id === sel.id);
  if (!f) return null;
  const def = FURNITURE_BY_TYPE[f.type];
  const k = snapshot.kitchen;

  const effectLines: string[] = [];
  if (f.type === 'kitchen_stove') effectLines.push(`🔥 提供 +${f.burnerSlots} 烹飪爐口（全店共 ${k.burnerSlots} 爐口）`);
  else if (f.type === 'kitchen_oven') effectLines.push(`🔥 烤焗爐口 +1 · 排餐/甜點美味 +${k.ovenTasteBonus} · 烤焗速度 +${Math.round((k.ovenSpeedMult - 1) * 100)}%`);
  else if (f.type === 'kitchen_fridge') effectLines.push(`❄️ 打烊保鮮減損 -${Math.round(k.spoilageReduction * 100)}% · 食材新鮮美味 +${k.freshnessTasteBonus}`);
  else if (f.type === 'kitchen_sink') effectLines.push(`🧼 餐桌清潔加速 +${Math.round((k.busSpeedMult - 1) * 100)}% · 髒污累積 -${Math.round(k.dirtReduction * 100)}% · 衛生 +10`);
  else if (f.type === 'kitchen_dishwasher') effectLines.push(`✨ 高溫殺菌洗碗：清潔速度 +${Math.round((k.busSpeedMult - 1) * 100)}% · 髒污 -${Math.round(k.dirtReduction * 100)}%`);
  else if (f.type === 'kitchen_prep_table') effectLines.push(`🔪 全體主廚出餐加速 +${Math.round((k.cookSpeedMult - 1) * 100)}% · 體力消耗 -${Math.round((1 - k.staminaSaveMult) * 100)}%`);
  else if (f.type === 'wine_bar') effectLines.push(`🍷 酒水點單率 +${Math.round(k.drinkOrderBonus * 100)}% · 小費 +${Math.round((k.tipMult - 1) * 100)}% · 耐心消耗 -${Math.round((1 - k.patienceSaveMult) * 100)}%`);
  else if (f.type === 'kitchen_pass') effectLines.push(`🛎 出餐保溫樞紐（全店 ${k.passCount} 座${k.passHoldBonusMins > 0 ? ` · 保溫延長 +${k.passHoldBonusMins} 分` : ''}）`);
  else if (f.type === 'register') effectLines.push(`💳 結帳收銀機（全店 ${k.registerCount} 台 · 結帳速度 ${Math.round(k.checkoutSpeedMult * 100)}%）`);
  else if (f.type === 'table_luxury') effectLines.push(`👑 貴賓包廂座：座客小費 +20% · 候餐耐心消耗 -14%`);
  else if (f.type === 'table_marble_2') effectLines.push(`💎 意式大理石雙人桌：情侶高滿意度 · 候餐耐心消耗 -14%`);
  else if (f.type === 'table_booth_4') effectLines.push(`🛋 歐陸天鵝絨卡座：極致舒適 · 候餐耐心消耗 -18%`);
  else if (f.type === 'table_tatami_4') effectLines.push(`⛩️ 京都檜木榻榻米座：和風高雅 · 人氣 +4 · 候餐耐心消耗 -18%`);
  else if (f.type === 'table_teppan_4') effectLines.push(`🔥 頂級鐵板燒餐桌：額外爐口 +1 · 人氣 +7 · 小費 +6%`);
  else if (f.type === 'table_royal_6') effectLines.push(`👑 凡爾賽皇家宴會長桌：6 人宴席 · 人氣 +6 · 候餐耐心消耗 -22%`);
  else if (f.type === 'decor_sakura_tree') effectLines.push(`🌸 京都夜櫻盆景樹：全店人氣 +9 · 顧客耐心消耗 -6%`);
  else if (f.type === 'decor_golden_cat') effectLines.push(`🐱 黃金招財貓神龕：全店人氣 +8 · 全場小費收益 +8%`);
  else if (f.type === 'decor_wine_cellar') effectLines.push(`🍾 珍藏橡木紅酒櫃：酒水點單率 +12% · 料理美味 +3 · 人氣 +6`);
  else if (f.type === 'decor_fountain') effectLines.push(`⛲ 歐式大理石噴泉：全店人氣 +13 · 顧客耐心消耗 -10%`);
  else if (f.type === 'decor_koi_pond') effectLines.push(`🎏 限定枯山水錦鯉池：人氣 +14 · 神秘食客登場率 +8% · 耐心 -8%`);
  else if (f.type === 'decor_grand_piano') effectLines.push(`🎹 限定三角演奏鋼琴：人氣 +16 · 小費 +14% · 耐心消耗 -15%`);
  else if (f.type === 'decor_sushi_bar') effectLines.push(`🍣 限定檜木壽司吧台：烹飪爐口 +2 · 料理美味 +10 · 人氣 +10`);
  else if (f.type === 'decor_imperial_chandelier') effectLines.push(`👑 限定凡爾賽巨型吊燈：人氣 +14 · 神秘食客登場率 +8%`);
  else if (f.type.startsWith('painting_')) {
    effectLines.push(
      `🎨 名畫藝廊（已收藏 ${k.uniquePaintingCount} 幅不重複名作）：全店人氣 +${k.artPopularityBonus} · VIP 出現率 +${Math.round(k.artVipBoost * 100)}%`
    );
  } else if (f.type === 'staff_coffee_machine') effectLines.push(`☕ 員工續命咖啡機：待機體力回充 +${Math.round(k.staffRecoveryBonus * 100)}% · 疲勞消耗 -15%`);
  else if (f.type === 'waiting_bench') effectLines.push(`🛋 候位舒適長椅：排隊耐心消耗 -${Math.round((1 - k.queuePatienceSaveMult) * 100)}% · 排隊上限 +${k.queueCapacityBonus} 組`);
  else if (f.type === 'trash_bin') effectLines.push(`🗑 感應衛生垃圾桶：髒污累積總減免 -${Math.round(k.dirtReduction * 100)}% · 衛生 +8`);
  else if (f.type === 'dessert_vending') effectLines.push(`🧁 甜點販賣展示櫃：客人結帳順手加購 +$${k.vendingBonusPerParty}/組 · 人氣 +3`);
  else if (f.type === 'ac_tower') effectLines.push(`❄️ 恆溫直立空調：全店室內氣氛加成 +${Math.min(14, k.acTowerCount * 6)} · 減緩員工疲勞`);
  else if (f.type === 'aquarium_display') effectLines.push(`🐠 夢幻珊瑚水族箱：餐廳人氣 +10 · 全場候餐耐心消耗 -12%`);
  else if (f.type === 'jukebox') effectLines.push(`🎵 復古點唱機：流行度 +18 · 餐廳人氣 +5 · 解悶減緩焦躁`);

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
      {effectLines.length > 0 && (
        <div style={{ fontSize: 11, color: '#7ae3a2', background: 'rgba(66,184,110,0.12)', border: '1px solid rgba(104,208,143,0.3)', borderRadius: 6, padding: '5px 7px', marginBottom: 7, lineHeight: 1.4 }}>
          {effectLines.map((line) => (
            <div key={line}>{line}</div>
          ))}
        </div>
      )}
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
