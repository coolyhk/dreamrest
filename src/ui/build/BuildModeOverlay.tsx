import React from 'react';
import { Check, Move, PlusSquare, RotateCw, Trash2 } from 'lucide-react';
import { audioEngine } from '../../audio/AudioEngine';
import { FURNITURE_CATALOG } from '../../sim/catalogs';
import type { FloorStyle, TableclothStyle, WallStyle } from '../../sim/types';
import { simInstance, useGameStore, type BuildCategory } from '../../store/gameStore';

export const BuildModeOverlay: React.FC = () => {
  const cat = useGameStore((st) => st.buildCategory);
  const setCat = useGameStore((st) => st.setBuildCategory);
  const tool = useGameStore((st) => st.buildTool);
  const setTool = useGameStore((st) => st.setBuildTool);
  const selectedType = useGameStore((st) => st.selectedBuildType);
  const setSelectedType = useGameStore((st) => st.setSelectedBuildType);
  const rotate = useGameStore((st) => st.rotateBuildItem);
  const toggleBuildMode = useGameStore((st) => st.toggleBuildMode);
  const surfaces = useGameStore((st) => st.snapshot.surfaces);
  const starRating = useGameStore((st) => st.snapshot.starRating);
  const syncSnapshot = useGameStore((st) => st.syncSnapshot);
  const showToast = useGameStore((st) => st.showToast);

  const tabs: Array<{ id: BuildCategory; label: string }> = [
    { id: 'tables', label: '餐桌椅' },
    { id: 'kitchen', label: '廚房設備' },
    { id: 'service', label: '收銀與保全' },
    { id: 'decor', label: '擺飾燈光' },
    { id: 'surfaces', label: '地板牆面桌布' },
  ];

  const items = FURNITURE_CATALOG.filter((f) => f.category === cat);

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
    <div className="bistro-hud-panel build-palette-wrap">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', gap: 5 }}>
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

        <div style={{ display: 'flex', gap: 5, alignItems: 'center' }}>
          <button
            className={`btn-walnut ${tool === 'place' ? 'active' : ''}`}
            onClick={() => setTool('place')}
            title="放置新傢俱"
          >
            <PlusSquare size={13} /> 放置
          </button>
          <button className="btn-walnut" onClick={rotate} title="旋轉方向 (R)">
            <RotateCw size={13} /> 旋轉 (R)
          </button>
          <button
            className={`btn-walnut ${tool === 'move' ? 'active' : ''}`}
            onClick={() => setTool('move')}
            title="點擊物件再點擊新位置移動"
          >
            <Move size={13} /> 移動
          </button>
          <button
            className={`btn-walnut ${tool === 'delete' ? 'active' : ''}`}
            onClick={() => setTool('delete')}
            title="售出傢俱回收資金"
          >
            <Trash2 size={13} /> 售出
          </button>
          <button className="btn-brass" onClick={() => toggleBuildMode(false)}>
            <Check size={14} /> 完成裝潢 (Esc)
          </button>
        </div>
      </div>

      {cat === 'surfaces' ? (
        <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', padding: '4px 2px', fontSize: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ color: '#bba896' }}>地板：</span>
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
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ color: '#bba896' }}>牆面：</span>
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
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ color: '#bba896' }}>桌布：</span>
            {([
              ['peach', '蜜桃粉（經典2代）'],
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
                  {locked ? `需 ${item.unlockStar}★ 解鎖` : `$${item.cost.toLocaleString()} 圓`}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
