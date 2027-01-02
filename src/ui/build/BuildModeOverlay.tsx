import React, { useState } from 'react';
import { Check, Compass, Expand, Lock, Move, PlusSquare, RotateCw, Sparkles, Trash2, X } from 'lucide-react';
import { audioEngine } from '../../audio/AudioEngine';
import { FURNITURE_BY_TYPE, FURNITURE_CATALOG, SCENARIOS, SYNERGY_COMBO_CATALOG } from '../../sim/catalogs';
import { previewPlacementSynergies } from '../../sim/formulas';
import { PLOT_CATALOG, canPlaceFurniture, canUnlockPlot, getOwnedWorldBounds } from '../../sim/gridMath';
import type { FloorStyle, PlacedFurniture, PlotId, TableclothStyle, WallStyle } from '../../sim/types';
import { simInstance, useGameStore, type BuildCategory } from '../../store/gameStore';

const FACING_LABELS: Record<0 | 1 | 2 | 3, string> = {
  0: '正面朝南 ↓',
  1: '正面朝東 →',
  2: '正面朝北 ↑',
  3: '正面朝西 ←',
};

interface BuildModeOverlayProps {
  onFocusPlot?: (plotId: PlotId) => void;
}

export const BuildModeOverlay: React.FC<BuildModeOverlayProps> = ({ onFocusPlot }) => {
  const [showSynergyDrawer, setShowSynergyDrawer] = useState(false);
  const cat = useGameStore((st) => st.buildCategory);
  const setCat = useGameStore((st) => st.setBuildCategory);
  const tool = useGameStore((st) => st.buildTool);
  const setTool = useGameStore((st) => st.setBuildTool);
  const selectedType = useGameStore((st) => st.selectedBuildType);
  const setSelectedType = useGameStore((st) => st.setSelectedBuildType);
  const buildRotation = useGameStore((st) => st.buildRotation);
  const movingFurnitureId = useGameStore((st) => st.movingFurnitureId);
  const buildPreviewTile = useGameStore((st) => st.buildPreviewTile);
  const highlightedPlotId = useGameStore((st) => st.highlightedPlotId);
  const rotate = useGameStore((st) => st.rotateBuildItem);
  const confirmPlacement = useGameStore((st) => st.confirmBuildPlacement);
  const cancelMovingOrPreview = useGameStore((st) => st.cancelMovingOrPreview);
  const sellSelectedMovingFurniture = useGameStore((st) => st.sellSelectedMovingFurniture);
  const unlockPlot = useGameStore((st) => st.unlockPlot);
  const toggleBuildMode = useGameStore((st) => st.toggleBuildMode);
  const scenarioId = useGameStore((st) => st.snapshot.scenarioId);
  const surfaces = useGameStore((st) => st.snapshot.surfaces);
  const starRating = useGameStore((st) => st.snapshot.starRating);
  const funds = useGameStore((st) => st.snapshot.cash);
  const gameMode = useGameStore((st) => st.snapshot.gameMode);
  const unlockedPlots = useGameStore((st) => st.snapshot.unlockedPlots);
  const unlockedBlueprints = useGameStore((st) => st.snapshot.unlockedBlueprints);
  const metaUnlockedRewardIds = useGameStore((st) => st.snapshot.metaUnlockedRewardIds);
  const activeSynergies = useGameStore((st) => st.snapshot.activeSynergies);
  const discoveredSynergyIds = useGameStore((st) => st.snapshot.discoveredSynergyIds);
  const syncSnapshot = useGameStore((st) => st.syncSnapshot);
  const showToast = useGameStore((st) => st.showToast);

  const tabs: Array<{ id: BuildCategory; label: string }> = [
    { id: 'tables', label: '餐桌椅' },
    { id: 'kitchen', label: '廚房設備' },
    { id: 'service', label: '設施配件' },
    { id: 'art', label: '名畫藝術' },
    { id: 'decor', label: '擺飾燈光' },
    { id: 'surfaces', label: '地板牆面' },
    { id: 'expand', label: '擴建地塊' },
  ];

  const featuredSet = new Set(SCENARIOS[scenarioId]?.featuredFurnitureTags ?? []);
  const items = FURNITURE_CATALOG.filter((f) => f.category === cat).sort((a, b) => {
    const af = featuredSet.has(a.type) ? 0 : 1;
    const bf = featuredSet.has(b.type) ? 0 : 1;
    return af - bf;
  });

  const movingItem = movingFurnitureId ? simInstance.furniture.find((f) => f.id === movingFurnitureId) : null;
  const activeType = tool === 'move' && movingItem ? movingItem.type : selectedType;
  const activeDef = FURNITURE_BY_TYPE[activeType];

  const showConfirmBar =
    cat !== 'surfaces' &&
    cat !== 'expand' &&
    buildPreviewTile !== null &&
    ((tool === 'place' && !!activeDef) || (tool === 'move' && !!movingItem && !!activeDef));

  const placementCheck =
    showConfirmBar && buildPreviewTile && activeDef
      ? canPlaceFurniture(
          simInstance.furniture,
          activeType,
          activeDef.width,
          activeDef.depth,
          buildPreviewTile.tx,
          buildPreviewTile.tz,
          buildRotation,
          movingFurnitureId ?? undefined,
          unlockedPlots
        )
      : { valid: false, reason: '' };

  const previewSynergies =
    showConfirmBar && buildPreviewTile && activeDef && placementCheck.valid
      ? previewPlacementSynergies(
          simInstance.furniture,
          {
            id: '__preview__',
            type: activeType,
            tileX: buildPreviewTile.tx,
            tileZ: buildPreviewTile.tz,
            rotation: buildRotation,
            width: activeDef.width,
            depth: activeDef.depth,
            seats: activeDef.seats,
            occupiedByPartyId: null,
            isDirty: false,
            durability: 100,
            luxury: activeDef.luxury,
            trendiness: activeDef.trendiness,
            atmosphere: activeDef.atmosphere,
            auraRadius: activeDef.auraRadius,
            burnerSlots: activeDef.burnerSlots,
            cost: activeDef.cost,
          } as PlacedFurniture,
          movingFurnitureId ?? undefined,
          unlockedPlots
        )
      : null;

  const canAfford = tool === 'move' || !activeDef || gameMode === 'sandbox' || funds >= activeDef.cost;
  const canConfirm = placementCheck.valid && canAfford;
  const ownedArea = getOwnedWorldBounds(unlockedPlots).totalTiles;
  const activeSynergyIdSet = new Set(activeSynergies.map((c) => c.id));
  const discoveredSet = new Set(discoveredSynergyIds);

  const applyFloor = (floorStyle: FloorStyle) => {
    audioEngine.playSfx('build_place');
    simInstance.setSurfaceTheme({ floorStyle });
    syncSnapshot();
    showToast('已更換餐廳地板材質！');
  };

  const applyWall = (wallStyle: WallStyle) => {
    audioEngine.playSfx('build_place');
    simInstance.setSurfaceTheme({ wallStyle });
    syncSnapshot();
    showToast('已更換餐廳牆面裝潢！');
  };

  const applyCloth = (tableclothStyle: TableclothStyle) => {
    audioEngine.playSfx('build_place');
    simInstance.setSurfaceTheme({ tableclothStyle });
    syncSnapshot();
    showToast('已更換全店桌布配色！');
  };

  const totalSynergies = SYNERGY_COMBO_CATALOG.length;
  const activeComboDefs = SYNERGY_COMBO_CATALOG.filter((c) => activeSynergyIdSet.has(c.id));
  const discoveredInactiveDefs = SYNERGY_COMBO_CATALOG.filter(
    (c) => !activeSynergyIdSet.has(c.id) && discoveredSet.has(c.id)
  );
  const undiscoveredDefs = SYNERGY_COMBO_CATALOG.filter(
    (c) => !activeSynergyIdSet.has(c.id) && !discoveredSet.has(c.id)
  );

  const renderSynergyCard = (combo: (typeof SYNERGY_COMBO_CATALOG)[number], state: 'active' | 'discovered' | 'undiscovered') => {
    const isFound = state !== 'undiscovered';
    return (
      <div
        key={combo.id}
        className={`synergy-item${state === 'active' ? ' active' : state === 'undiscovered' ? ' undiscovered' : ''}`}
      >
        <div className="synergy-item-head">
          <span>
            {isFound ? combo.icon : '❓'} {isFound ? combo.name : '???'}
          </span>
          <span className="synergy-item-tag">
            {state === 'active' ? '生效中' : state === 'discovered' ? '已發現' : '未解鎖'}
          </span>
        </div>
        <div className="synergy-item-effect">
          {isFound ? combo.effectLabel : '達成擺放條件即可解鎖加成'}
        </div>
        <div className="synergy-item-hint">{combo.hint}</div>
      </div>
    );
  };

  return (
    <div className="build-overlay-stack">
      {/* Collapsible Synergy Combos Drawer (Dynamic 20 combos, grouped Active / Discovered / Undiscovered) */}
      {showSynergyDrawer && (
        <div className="bistro-hud-panel synergy-drawer folio-scroll">
          <div className="synergy-drawer-head">
            <span>
              <Sparkles size={13} style={{ verticalAlign: -2, marginRight: 5, color: '#ffd563' }} />
              空間相性組合（生效中 {activeSynergies.length} / {totalSynergies} · 已發現 {discoveredSynergyIds.length} / {totalSynergies}）
            </span>
            <button
              className="btn-walnut"
              style={{ padding: '2px 8px', fontSize: 11 }}
              onClick={() => setShowSynergyDrawer(false)}
            >
              <X size={12} /> 收起
            </button>
          </div>

          {activeComboDefs.length > 0 && (
            <div className="synergy-group">
              <div className="synergy-group-title active">✨ 生效中（{activeComboDefs.length}）</div>
              <div className="synergy-drawer-grid">
                {activeComboDefs.map((combo) => renderSynergyCard(combo, 'active'))}
              </div>
            </div>
          )}

          {discoveredInactiveDefs.length > 0 && (
            <div className="synergy-group">
              <div className="synergy-group-title">📖 已發現・未啟用（{discoveredInactiveDefs.length}）</div>
              <div className="synergy-drawer-grid">
                {discoveredInactiveDefs.map((combo) => renderSynergyCard(combo, 'discovered'))}
              </div>
            </div>
          )}

          {undiscoveredDefs.length > 0 && (
            <div className="synergy-group">
              <div className="synergy-group-title muted">🔒 未解鎖提示（{undiscoveredDefs.length}）</div>
              <div className="synergy-drawer-grid">
                {undiscoveredDefs.map((combo) => renderSynergyCard(combo, 'undiscovered'))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Live Synergy Preview Pill while hovering/placing in Build Mode */}
      {previewSynergies && previewSynergies.involvedCombos.length > 0 && (
        <div className="synergy-preview-pill" role="status">
          ✨ 將觸發相性：
          {previewSynergies.involvedCombos.map((c) => `${c.name}（${c.effectLabel}）`).join(' · ')}
        </div>
      )}

      {/* Contextual Floating Confirm / Guidance Bar above palette */}
      {showConfirmBar && activeDef && (
        <div className="bistro-hud-panel build-confirm-bar">
          <div className="build-confirm-info">
            <span className="build-confirm-title">
              {tool === 'move' ? `移動：${activeDef.name}` : `預覽：${activeDef.name}`}
            </span>
            <span className="build-facing-pill" title="場上金色箭嘴指向物件正面">
              <Compass size={11} /> {FACING_LABELS[buildRotation]}
            </span>
            <span className={`build-validity-pill ${canConfirm ? 'ok' : 'err'}`}>
              {!canAfford
                ? `資金不足（需 $${activeDef.cost.toLocaleString()}）`
                : placementCheck.valid
                  ? '可放置 · 點地板微調'
                  : placementCheck.reason || '此格無法放置'}
            </span>
          </div>

          <div className="build-confirm-actions">
            <button className="btn-walnut" onClick={rotate} title="旋轉方向 (R)">
              <RotateCw size={14} /> 旋轉
            </button>
            <button
              className="btn-brass build-confirm-primary"
              disabled={!canConfirm}
              onClick={confirmPlacement}
            >
              <Check size={14} /> {tool === 'move' ? '確認移動' : '確認放置'}
            </button>
            {tool === 'move' && movingItem && (
              <button
                className="btn-walnut btn-danger-outline"
                onClick={sellSelectedMovingFurniture}
                title="售出此傢俬"
              >
                <Trash2 size={14} /> 售出
              </button>
            )}
            <button className="btn-walnut" onClick={cancelMovingOrPreview} title="取消預覽 (Esc)">
              <X size={14} /> 取消
            </button>
          </div>
        </div>
      )}

      {/* Compact Guidance Bar + Collapsible Synergy Toggle Pill */}
      {!showConfirmBar && (
        <div className="bistro-hud-panel build-hint-pill" style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
          <span>
            {cat === 'expand'
              ? `🏗 版圖擴建與廚房規劃（${ownedArea} / 360 格）· 可一鍵遷移整組廚房`
              : cat === 'kitchen' && unlockedPlots.length > 1
                ? '🍳 想搬移成個廚房去新擴建區？'
                : tool === 'move'
                  ? '👆 點選傢俬移動 · 金箭＝正面'
                  : tool === 'delete'
                    ? '🗑 點選傢俬售出回收資金'
                    : '👆 選下方傢俬再點地板 · 金箭＝正面'}
          </span>
          {cat === 'kitchen' && unlockedPlots.length > 1 && (
            <button
              className="btn-brass"
              style={{ padding: '2px 8px', fontSize: 11 }}
              onClick={() => setCat('expand')}
            >
              一鍵遷移廚房 →
            </button>
          )}
          <button
            className={`synergy-toggle-btn${showSynergyDrawer ? ' active' : ''}`}
            onClick={() => {
              audioEngine.playSfx('ui_click');
              setShowSynergyDrawer((prev) => !prev);
            }}
          >
            <Sparkles size={11} /> 相性加成 ({activeSynergies.length}/{totalSynergies})
          </button>
        </div>
      )}

      {/* Main Compact Palette */}
      <div className="bistro-hud-panel build-palette-wrap">
        <div className="build-toolbar-row">
          <div className="build-tabs-scroll">
            {tabs.map((t) => (
              <button
                key={t.id}
                className={`btn-walnut ${cat === t.id ? 'active' : ''}`}
                onClick={() => setCat(t.id)}
              >
                {t.id === 'expand' && <Expand size={12} />}
                {t.label}
              </button>
            ))}
          </div>

          <div className="build-tools-row">
            <button
              className={`btn-walnut ${tool === 'place' && cat !== 'expand' ? 'active' : ''}`}
              onClick={() => setTool('place')}
              title="購買並放置新傢俬"
            >
              <PlusSquare size={13} /> 放置
            </button>
            <button
              className={`btn-walnut ${tool === 'move' ? 'active' : ''}`}
              onClick={() => setTool('move')}
              title="點選現有傢俬搬動位置"
            >
              <Move size={13} /> 移動
            </button>
            <button
              className={`btn-walnut ${tool === 'delete' ? 'active' : ''}`}
              onClick={() => setTool('delete')}
              title="售出傢俬回收資金"
            >
              <Trash2 size={13} /> 售出
            </button>
            <button className="btn-brass" onClick={() => toggleBuildMode(false)}>
              <Check size={14} /> 完成
            </button>
          </div>
        </div>

        {cat === 'expand' ? (
          <div className="build-items-strip folio-scroll">
            {PLOT_CATALOG.map((plot) => {
              const owned = unlockedPlots.includes(plot.id);
              const isKitchen = simInstance.kitchenPlotId === plot.id;
              const check = canUnlockPlot(plot.id, unlockedPlots);
              const affordable = gameMode === 'sandbox' || funds >= plot.cost;
              const isHighlighted = highlightedPlotId === plot.id;
              return (
                <div
                  key={plot.id}
                  className={`build-card build-plot-card ${owned ? 'owned' : ''} ${isHighlighted ? 'selected' : ''}`}
                  onClick={() => onFocusPlot?.(plot.id)}
                  role="button"
                  tabIndex={0}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 4 }}>
                    <span className="build-card-name">{plot.name}</span>
                    {owned && (
                      <span className="build-plot-badge owned">
                        {isKitchen ? '🍳 廚房區' : '已擁有'}
                      </span>
                    )}
                    {!owned && !check.ok && (
                      <span className="build-plot-badge locked">
                        <Lock size={10} /> 鎖定
                      </span>
                    )}
                  </div>
                  <span className="build-card-meta">{plot.subtitle}</span>
                  <span className="build-plot-desc">{plot.description}</span>
                  {owned ? (
                    isKitchen ? (
                      <span className="build-card-price" style={{ color: '#7ae3a2' }}>
                        ✓ 目前廚房規劃區
                      </span>
                    ) : (
                      <button
                        className="btn-brass build-plot-buy-btn"
                        onClick={(e) => {
                          e.stopPropagation();
                          const res = simInstance.relocateKitchenToPlot(plot.id);
                          if (res.ok) {
                            audioEngine.playSfx('build_place');
                            syncSnapshot();
                            onFocusPlot?.(plot.id);
                            showToast(`🍳 已一鍵遷移整組廚房（${res.movedCount} 件設備）至「${plot.name}」！`);
                          } else {
                            audioEngine.playSfx('build_invalid');
                            showToast(res.reason ?? '遷移廚房失敗');
                          }
                        }}
                      >
                        🍳 一鍵遷移廚房到此
                      </button>
                    )
                  ) : (
                    <button
                      className="btn-brass build-plot-buy-btn"
                      disabled={!check.ok || !affordable}
                      onClick={(e) => {
                        e.stopPropagation();
                        const ok = unlockPlot(plot.id);
                        if (ok) onFocusPlot?.(plot.id);
                      }}
                    >
                      {!check.ok
                        ? check.reason
                        : !affordable
                          ? `資金不足 ($${plot.cost.toLocaleString()})`
                          : `立即擴建 $${plot.cost.toLocaleString()}`}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        ) : cat === 'surfaces' ? (
          <div className="build-surfaces-row">
            <div className="build-surface-group">
              <span className="build-surface-lbl">地板</span>
              {([
                ['terrazzo', '經典水磨石'],
                ['checker', '歐風棋盤磚'],
                ['parquet', '溫潤胡桃木'],
                ['tatami_hinoki', '京都檜木榻榻米'],
              ] as Array<[FloorStyle, string]>).map(([k, lbl]) => (
                <button key={k} className={`btn-walnut ${surfaces.floorStyle === k ? 'active' : ''}`} onClick={() => applyFloor(k)}>
                  {lbl}
                </button>
              ))}
            </div>
            <div className="build-surface-group">
              <span className="build-surface-lbl">牆面</span>
              {([
                ['brick_walnut', '百老匯紅磚'],
                ['paris_cream', '巴黎奶油紋'],
                ['timber_warm', '東京洋食木樑'],
                ['kyoto_shoji', '京都障子木格'],
              ] as Array<[WallStyle, string]>).map(([k, lbl]) => (
                <button key={k} className={`btn-walnut ${surfaces.wallStyle === k ? 'active' : ''}`} onClick={() => applyWall(k)}>
                  {lbl}
                </button>
              ))}
            </div>
            <div className="build-surface-group">
              <span className="build-surface-lbl">桌布</span>
              {([
                ['peach', '蜜桃粉'],
                ['ivory', '象牙亞麻'],
                ['burgundy', '勃艮第酒紅'],
              ] as Array<[TableclothStyle, string]>).map(([k, lbl]) => (
                <button key={k} className={`btn-walnut ${surfaces.tableclothStyle === k ? 'active' : ''}`} onClick={() => applyCloth(k)}>
                  {lbl}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="build-items-strip folio-scroll">
            {items.map((item) => {
              const isFeatured = featuredSet.has(item.type);
              const metaLocked =
                Boolean(item.metaUnlockId) &&
                gameMode !== 'sandbox' &&
                !metaUnlockedRewardIds.includes(item.metaUnlockId!);
              const starLocked = !metaLocked && gameMode !== 'sandbox' && starRating < item.unlockStar;
              const blueprintLocked =
                !metaLocked &&
                !starLocked &&
                Boolean(item.craftPointCost) &&
                gameMode !== 'sandbox' &&
                !unlockedBlueprints.includes(item.type);
              const locked = metaLocked || starLocked || blueprintLocked;
              return (
                <button
                  key={item.type}
                  className={`build-card ${selectedType === item.type && tool === 'place' && !locked ? 'selected' : ''}`}
                  style={{ opacity: locked ? 0.62 : 1 }}
                  onClick={() => {
                    if (metaLocked) {
                      audioEngine.playSfx('build_invalid');
                      showToast(`需先於「${item.metaUnlockStageName ?? '指定關卡'}」達成 3★ 才可解鎖「${item.name}」！`);
                      return;
                    }
                    if (starLocked) {
                      showToast(`需要餐廳達 ${item.unlockStar}★ 才可解鎖「${item.name}」！`);
                      return;
                    }
                    if (blueprintLocked) {
                      const res = simInstance.unlockFurnitureBlueprint(item.type);
                      if (res.ok) {
                        audioEngine.playSfx('star_upgrade');
                        syncSnapshot();
                        setSelectedType(item.type);
                        showToast(`🏛 已消耗 ${item.craftPointCost} 傢俬點解鎖「${item.name}」！`);
                      } else {
                        audioEngine.playSfx('build_invalid');
                        showToast(res.reason ?? '請前往「🎁 工坊」解鎖限定藍圖');
                      }
                      return;
                    }
                    setSelectedType(item.type);
                  }}
                  title={item.description}
                >
                  <span className="build-card-name">
                    {isFeatured && !locked && <span className="build-featured-badge">推薦</span>}
                    {metaLocked && '🏆 '}
                    {blueprintLocked && '🔒 '}
                    {item.name}
                  </span>
                  <span className="build-card-meta">
                    {item.width}×{item.depth} ·{' '}
                    {item.functionTag ??
                      (item.seats > 0
                        ? `${item.seats}席`
                        : item.burnerSlots > 0
                          ? `+${item.burnerSlots}爐`
                          : `氣+${item.atmosphere}`)}
                  </span>
                  <span className="build-card-price" style={metaLocked || blueprintLocked ? { color: '#f5d378' } : undefined}>
                    {metaLocked
                      ? `🏆 ${item.metaUnlockStageName ?? '特典'} 3★`
                      : starLocked
                        ? `需 ${item.unlockStar}★`
                        : blueprintLocked
                          ? `🏛 ${item.craftPointCost}點解鎖`
                          : `$${item.cost.toLocaleString()}`}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
