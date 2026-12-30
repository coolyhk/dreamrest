import React from 'react';
import { Check, Move, PlusSquare, RotateCw, Trash2, X } from 'lucide-react';
import { audioEngine } from '../../audio/AudioEngine';
import { FURNITURE_BY_TYPE, FURNITURE_CATALOG } from '../../sim/catalogs';
import { canPlaceFurniture } from '../../sim/gridMath';
import type { FloorStyle, TableclothStyle, WallStyle } from '../../sim/types';
import { simInstance, useGameStore, type BuildCategory } from '../../store/gameStore';

export const BuildModeOverlay: React.FC = () => {
  const cat = useGameStore((st) => st.buildCategory);
  const setCat = useGameStore((st) => st.setBuildCategory);
  const tool = useGameStore((st) => st.buildTool);
  const setTool = useGameStore((st) => st.setBuildTool);
  const selectedType = useGameStore((st) => st.selectedBuildType);
  const setSelectedType = useGameStore((st) => st.setSelectedBuildType);
  const buildRotation = useGameStore((st) => st.buildRotation);
  const movingFurnitureId = useGameStore((st) => st.movingFurnitureId);
  const buildPreviewTile = useGameStore((st) => st.buildPreviewTile);
  const rotate = useGameStore((st) => st.rotateBuildItem);
  const confirmPlacement = useGameStore((st) => st.confirmBuildPlacement);
  const cancelMovingOrPreview = useGameStore((st) => st.cancelMovingOrPreview);
  const sellSelectedMovingFurniture = useGameStore((st) => st.sellSelectedMovingFurniture);
  const toggleBuildMode = useGameStore((st) => st.toggleBuildMode);
  const surfaces = useGameStore((st) => st.snapshot.surfaces);
  const starRating = useGameStore((st) => st.snapshot.starRating);
  const funds = useGameStore((st) => st.snapshot.cash);
  const syncSnapshot = useGameStore((st) => st.syncSnapshot);
  const showToast = useGameStore((st) => st.showToast);

  const tabs: Array<{ id: BuildCategory; label: string }> = [
    { id: 'tables', label: '餐桌椅' },
    { id: 'kitchen', label: '廚房' },
    { id: 'service', label: '收銀保全' },
    { id: 'decor', label: '擺飾燈光' },
    { id: 'surfaces', label: '地板牆面' },
  ];

  const items = FURNITURE_CATALOG.filter((f) => f.category === cat);

  const movingItem = movingFurnitureId ? simInstance.furniture.find((f) => f.id === movingFurnitureId) : null;
  const activeType = tool === 'move' && movingItem ? movingItem.type : selectedType;
  const activeDef = FURNITURE_BY_TYPE[activeType];

  const showConfirmBar =
    cat !== 'surfaces' &&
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
          movingFurnitureId ?? undefined
        )
      : { valid: false, reason: '' };

  const canAfford = tool === 'move' || !activeDef || funds >= activeDef.cost;
  const canConfirm = placementCheck.valid && canAfford;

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

  return (
    <div className="build-overlay-stack">
      {/* Contextual Floating Confirm / Guidance Bar above palette */}
      {showConfirmBar && activeDef && (
        <div className="bistro-hud-panel build-confirm-bar">
          <div className="build-confirm-info">
            <span className="build-confirm-title">
              {tool === 'move' ? `移動：${activeDef.name}` : `預覽：${activeDef.name}`}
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

      {!showConfirmBar && cat !== 'surfaces' && (
        <div className="bistro-hud-panel build-hint-pill">
          {tool === 'move'
            ? '👆 點選場上任意傢俬即可搬動位置（單指拖曳移動地圖、雙指縮放）'
            : tool === 'delete'
              ? '🗑 點選場上任意傢俬即可售出並回收 60% 資金'
              : '👆 點選下方傢俬後，點擊地板挑選位置再按確認'}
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
                {t.label}
              </button>
            ))}
          </div>

          <div className="build-tools-row">
            <button
              className={`btn-walnut ${tool === 'place' ? 'active' : ''}`}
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

        {cat === 'surfaces' ? (
          <div className="build-surfaces-row">
            <div className="build-surface-group">
              <span className="build-surface-lbl">地板</span>
              {([
                ['terrazzo', '經典水磨石'],
                ['checker', '歐風棋盤磚'],
                ['parquet', '溫潤胡桃木'],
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
              const locked = starRating < item.unlockStar;
              return (
                <button
                  key={item.type}
                  className={`build-card ${selectedType === item.type && tool === 'place' ? 'selected' : ''}`}
                  disabled={locked}
                  style={{ opacity: locked ? 0.5 : 1 }}
                  onClick={() => setSelectedType(item.type)}
                >
                  <span className="build-card-name">{item.name}</span>
                  <span className="build-card-meta">
                    {item.width}×{item.depth} {item.seats > 0 ? `· ${item.seats}席` : item.burnerSlots > 0 ? `· +${item.burnerSlots}爐` : `· 氣+${item.atmosphere}`}
                  </span>
                  <span className="build-card-price">
                    {locked ? `需 ${item.unlockStar}★` : `$${item.cost.toLocaleString()}`}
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
