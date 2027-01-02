import { create } from 'zustand';
import { audioEngine } from '../audio/AudioEngine';
import type { AudioSettings } from '../audio/types';
import { BistroSimulation } from '../sim/BistroSimulation';
import { FURNITURE_BY_TYPE } from '../sim/catalogs';
import {
  PLOT_BY_ID,
  WORLD_MAX_TX,
  WORLD_MAX_TZ,
  WORLD_MIN_TX,
  WORLD_MIN_TZ,
  canPlaceFurniture,
} from '../sim/gridMath';
import { listSaveMetas } from '../sim/saveStorage';
import type {
  BlindBoxReward,
  ControlSettings,
  FurnitureType,
  GraphicsPreset,
  GraphicsSettings,
  HudSnapshot,
  PlotId,
  SaveSlotMeta,
  SelectedEntityInfo,
} from '../sim/types';

export type ActivePanel =
  | null
  | 'menu'
  | 'inventory'
  | 'staff'
  | 'marketing'
  | 'finance'
  | 'workshop'
  | 'settings';

export type TickerState = 'compact' | 'expanded' | 'minimized';
export type BuildCategory = 'tables' | 'kitchen' | 'service' | 'art' | 'decor' | 'surfaces' | 'expand';

const PREFS_KEY = 'dreamrest_prefs_v2';

export const DEFAULT_GRAPHICS: GraphicsSettings = {
  qualityPreset: 'high',
  resolutionScale: 1.0,
  antialiasMode: 'msaa',
  realisticMaterials: true,
  showFps: true,
  tiltShiftEnabled: true,
  tiltShiftStrength: 0.62,
  bloomEnabled: true,
  bloomIntensity: 0.52,
  shadowQuality: 'high',
  colorGrade: 'classic_warm',
  cameraQuarterTurn: 0,
};

export const DEFAULT_CONTROLS: ControlSettings = {
  invertPanX: false,
  invertPanY: false,
  invertRotate: false,
  panSensitivity: 1.0,
  zoomSensitivity: 1.0,
};

export const GRAPHICS_PRESET_PATCH: Record<GraphicsPreset, Partial<GraphicsSettings>> = {
  low: {
    qualityPreset: 'low',
    resolutionScale: 0.75,
    antialiasMode: 'off',
    realisticMaterials: false,
    shadowQuality: 'low',
    bloomEnabled: false,
    tiltShiftEnabled: false,
  },
  medium: {
    qualityPreset: 'medium',
    resolutionScale: 1.0,
    antialiasMode: 'fxaa',
    realisticMaterials: true,
    shadowQuality: 'medium',
    bloomEnabled: true,
    bloomIntensity: 0.48,
    tiltShiftEnabled: true,
    tiltShiftStrength: 0.42,
  },
  high: {
    qualityPreset: 'high',
    resolutionScale: 1.25,
    antialiasMode: 'msaa',
    realisticMaterials: true,
    shadowQuality: 'high',
    bloomEnabled: true,
    bloomIntensity: 0.52,
    tiltShiftEnabled: true,
    tiltShiftStrength: 0.62,
  },
  ultra: {
    qualityPreset: 'ultra',
    resolutionScale: 1.5,
    antialiasMode: 'msaa_smaa',
    realisticMaterials: true,
    shadowQuality: 'ultra',
    bloomEnabled: true,
    bloomIntensity: 0.58,
    tiltShiftEnabled: true,
    tiltShiftStrength: 0.68,
  },
};

function loadSavedPrefs(): { graphics: GraphicsSettings; controls: ControlSettings } {
  try {
    const raw = typeof window !== 'undefined' ? window.localStorage.getItem(PREFS_KEY) : null;
    if (!raw) return { graphics: { ...DEFAULT_GRAPHICS }, controls: { ...DEFAULT_CONTROLS } };
    const parsed = JSON.parse(raw) as {
      graphics?: Partial<GraphicsSettings>;
      controls?: Partial<ControlSettings>;
    };
    return {
      graphics: { ...DEFAULT_GRAPHICS, ...(parsed.graphics ?? {}) },
      controls: { ...DEFAULT_CONTROLS, ...(parsed.controls ?? {}) },
    };
  } catch {
    return { graphics: { ...DEFAULT_GRAPHICS }, controls: { ...DEFAULT_CONTROLS } };
  }
}

function persistPrefs(graphics: GraphicsSettings, controls: ControlSettings): void {
  try {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(PREFS_KEY, JSON.stringify({ graphics, controls }));
    }
  } catch {
    // ignore storage quota errors
  }
}

const initialPrefs = loadSavedPrefs();

// Singleton live simulation instance (kept completely outside React state for 60 FPS!)
export const simInstance = new BistroSimulation('newyork', 'Paradise', 'standard', true);

function findNearestOpenTile(
  type: FurnitureType,
  rotation: 0 | 1 | 2 | 3,
  preferTx = 5,
  preferTz = 5,
  ignoreId?: string
): { tx: number; tz: number } {
  const def = FURNITURE_BY_TYPE[type];
  if (!def) return { tx: preferTx, tz: preferTz };
  let best = { tx: preferTx, tz: preferTz };
  let bestDist = Infinity;
  for (let tx = WORLD_MIN_TX; tx < WORLD_MAX_TX; tx++) {
    for (let tz = WORLD_MIN_TZ; tz < WORLD_MAX_TZ; tz++) {
      if (
        canPlaceFurniture(
          simInstance.furniture,
          type,
          def.width,
          def.depth,
          tx,
          tz,
          rotation,
          ignoreId,
          simInstance.unlockedPlots
        ).valid
      ) {
        const d = Math.abs(tx - preferTx) + Math.abs(tz - preferTz);
        if (d < bestDist) {
          bestDist = d;
          best = { tx, tz };
        }
      }
    }
  }
  return best;
}

interface GameStore {
  snapshot: HudSnapshot;
  showTitleScreen: boolean;
  activePanel: ActivePanel;
  isBuildMode: boolean;
  buildCategory: BuildCategory;
  buildTool: 'place' | 'move' | 'delete';
  selectedBuildType: FurnitureType;
  buildRotation: 0 | 1 | 2 | 3;
  movingFurnitureId: string | null;
  buildPreviewTile: { tx: number; tz: number } | null;
  highlightedPlotId: PlotId | null;
  selectedEntity: SelectedEntityInfo | null;
  tickerState: TickerState;
  isFullscreenUi: boolean;
  graphics: GraphicsSettings;
  controls: ControlSettings;
  audio: AudioSettings;
  saveMetas: Record<string, SaveSlotMeta | null>;
  dishDataUrls: Record<string, string>;
  toast: string | null;
  latestBlindBoxReward: BlindBoxReward | null;

  syncSnapshot: (initialized?: boolean) => void;
  setShowTitleScreen: (show: boolean) => void;
  openPanel: (panel: ActivePanel) => void;
  toggleBuildMode: (force?: boolean) => void;
  setBuildCategory: (cat: BuildCategory) => void;
  setBuildTool: (tool: 'place' | 'move' | 'delete') => void;
  setSelectedBuildType: (t: FurnitureType) => void;
  rotateBuildItem: () => void;
  setBuildPreviewTile: (tile: { tx: number; tz: number } | null) => void;
  startMovingFurniture: (furnitureId: string) => void;
  cancelMovingOrPreview: () => void;
  confirmBuildPlacement: () => void;
  sellSelectedMovingFurniture: () => void;
  openPlotExpansion: (plotId?: PlotId) => void;
  unlockPlot: (plotId: PlotId) => boolean;
  setSelectedEntity: (sel: SelectedEntityInfo | null) => void;
  setTickerState: (st: TickerState) => void;
  setFullscreenUi: (on: boolean) => void;
  updateGraphics: (patch: Partial<GraphicsSettings>) => void;
  applyGraphicsPreset: (preset: GraphicsPreset) => void;
  updateControls: (patch: Partial<ControlSettings>) => void;
  resetControls: () => void;
  updateAudio: (patch: Partial<AudioSettings>) => void;
  refreshSaves: () => void;
  setDishDataUrls: (urls: Record<string, string>) => void;
  showToast: (msg: string) => void;
  setLatestBlindBoxReward: (reward: BlindBoxReward | null) => void;
}

let toastTimer: number | null = null;

export const useGameStore = create<GameStore>((set, get) => ({
  snapshot: simInstance.getSnapshot(false),
  showTitleScreen: true,
  activePanel: null,
  isBuildMode: false,
  buildCategory: 'tables',
  buildTool: 'place',
  selectedBuildType: 'table_2',
  buildRotation: 0,
  movingFurnitureId: null,
  buildPreviewTile: null,
  highlightedPlotId: null,
  selectedEntity: null,
  tickerState: 'compact',
  isFullscreenUi: false,
  graphics: initialPrefs.graphics,
  controls: initialPrefs.controls,
  audio: audioEngine.getSettings(),
  saveMetas: listSaveMetas(),
  dishDataUrls: {},
  toast: null,
  latestBlindBoxReward: null,

  syncSnapshot: (initialized) => {
    const isInit = initialized !== undefined ? initialized : !get().showTitleScreen;
    set({ snapshot: simInstance.getSnapshot(isInit) });
  },

  setShowTitleScreen: (show) => {
    set({ showTitleScreen: show });
    get().syncSnapshot(!show);
  },

  openPanel: (panel) => {
    const cur = get().activePanel;
    const next = cur === panel ? null : panel;
    if (next) {
      audioEngine.playSfx('ui_panel', { variant: 'open' });
      set({ activePanel: next, isBuildMode: false, movingFurnitureId: null, buildPreviewTile: null, highlightedPlotId: null });
    } else {
      audioEngine.playSfx('ui_panel', { variant: 'close' });
      set({ activePanel: null });
    }
  },

  toggleBuildMode: (force) => {
    const next = force !== undefined ? force : !get().isBuildMode;
    audioEngine.playSfx('ui_panel', { variant: next ? 'open' : 'close' });
    if (next) {
      const curType = get().selectedBuildType;
      const openTile = findNearestOpenTile(curType, 0, 5, 5);
      set({
        isBuildMode: true,
        activePanel: null,
        selectedEntity: null,
        buildTool: 'place',
        movingFurnitureId: null,
        buildRotation: 0,
        buildPreviewTile: get().buildCategory === 'surfaces' || get().buildCategory === 'expand' ? null : openTile,
        highlightedPlotId: null,
      });
    } else {
      set({
        isBuildMode: false,
        movingFurnitureId: null,
        buildPreviewTile: null,
        highlightedPlotId: null,
      });
    }
  },

  setBuildCategory: (cat) => {
    audioEngine.playSfx('ui_click');
    if (cat === 'surfaces' || cat === 'expand') {
      set({ buildCategory: cat, movingFurnitureId: null, buildPreviewTile: null });
    } else {
      set({ buildCategory: cat, highlightedPlotId: null });
    }
  },

  setBuildTool: (tool) => {
    audioEngine.playSfx('ui_click');
    if (tool === 'place') {
      const t = get().selectedBuildType;
      const open = findNearestOpenTile(t, get().buildRotation, 5, 5);
      const nextCat = get().buildCategory === 'expand' || get().buildCategory === 'surfaces' ? 'tables' : get().buildCategory;
      set({ buildTool: 'place', buildCategory: nextCat, movingFurnitureId: null, buildPreviewTile: open });
    } else if (tool === 'move') {
      set({ buildTool: 'move', movingFurnitureId: null, buildPreviewTile: null });
      get().showToast('請點擊場上想移動的傢俬（金色箭嘴為正面方向）');
    } else {
      set({ buildTool: 'delete', movingFurnitureId: null, buildPreviewTile: null });
      get().showToast('請點擊場上想售出的傢俬');
    }
  },

  setSelectedBuildType: (t) => {
    audioEngine.playSfx('ui_click');
    const curPreview = get().buildPreviewTile;
    const tile = findNearestOpenTile(t, 0, curPreview?.tx ?? 5, curPreview?.tz ?? 5);
    set({
      selectedBuildType: t,
      buildTool: 'place',
      movingFurnitureId: null,
      buildRotation: 0,
      buildPreviewTile: tile,
    });
  },

  rotateBuildItem: () => {
    audioEngine.playSfx('build_rotate');
    set((s) => ({ buildRotation: ((s.buildRotation + 1) % 4) as 0 | 1 | 2 | 3 }));
  },

  setBuildPreviewTile: (tile) => {
    set({ buildPreviewTile: tile });
  },

  startMovingFurniture: (furnitureId) => {
    const item = simInstance.furniture.find((f) => f.id === furnitureId);
    if (!item) return;
    audioEngine.playSfx('ui_click');
    set({
      isBuildMode: true,
      activePanel: null,
      selectedEntity: null,
      buildTool: 'move',
      movingFurnitureId: item.id,
      selectedBuildType: item.type,
      buildRotation: item.rotation,
      buildPreviewTile: { tx: item.tileX, tz: item.tileZ },
    });
    const def = FURNITURE_BY_TYPE[item.type];
    get().showToast(`已選取「${def?.name ?? item.type}」，金色箭嘴代表正面，點地板調整後按確認！`);
  },

  cancelMovingOrPreview: () => {
    audioEngine.playSfx('ui_click');
    if (get().buildTool === 'move') {
      set({ movingFurnitureId: null, buildPreviewTile: null });
    } else {
      set({ buildPreviewTile: null });
    }
  },

  confirmBuildPlacement: () => {
    const st = get();
    const tile = st.buildPreviewTile;
    if (!tile) return;

    if (st.buildTool === 'move' && st.movingFurnitureId) {
      const res = simInstance.moveFurniture(st.movingFurnitureId, tile.tx, tile.tz, st.buildRotation);
      if (res.ok) {
        audioEngine.playSfx('build_place');
        set({ movingFurnitureId: null, buildPreviewTile: null });
        st.syncSnapshot();
        st.showToast('已移動傢俬位置！');
      } else {
        audioEngine.playSfx('build_invalid');
        st.showToast(res.reason ?? '無法移動到此位置');
      }
      return;
    }

    if (st.buildTool === 'place') {
      const res = simInstance.placeFurniture(st.selectedBuildType, tile.tx, tile.tz, st.buildRotation);
      if (res.ok) {
        audioEngine.playSfx('build_place');
        // Shift preview neatly to next open spot for effortless multi-placing!
        const nextTile = findNearestOpenTile(st.selectedBuildType, st.buildRotation, tile.tx, tile.tz);
        set({ buildPreviewTile: nextTile });
        st.syncSnapshot();
        st.showToast('已放置傢俬！');
      } else {
        audioEngine.playSfx('build_invalid');
        st.showToast(res.reason ?? '無法放置在此位置');
      }
    }
  },

  sellSelectedMovingFurniture: () => {
    const st = get();
    if (!st.movingFurnitureId) return;
    const res = simInstance.sellFurniture(st.movingFurnitureId);
    if (res.ok) {
      audioEngine.playSfx('build_remove');
      set({ movingFurnitureId: null, buildPreviewTile: null });
      st.syncSnapshot();
      st.showToast(`已售出傢俬，回收 $${(res.refund ?? 0).toLocaleString()} 圓`);
    } else {
      audioEngine.playSfx('build_invalid');
      st.showToast(res.reason ?? '無法售出此物件');
    }
  },

  openPlotExpansion: (plotId) => {
    audioEngine.playSfx('ui_panel', { variant: 'open' });
    set({
      isBuildMode: true,
      activePanel: null,
      selectedEntity: null,
      buildCategory: 'expand',
      movingFurnitureId: null,
      buildPreviewTile: null,
      highlightedPlotId: plotId ?? null,
    });
    if (plotId) {
      const def = PLOT_BY_ID[plotId];
      if (def) {
        get().showToast(`可擴建「${def.name}」（$${def.cost.toLocaleString()} 圓）`);
      }
    }
  },

  unlockPlot: (plotId) => {
    const res = simInstance.unlockPlot(plotId);
    if (res.ok) {
      audioEngine.playSfx('star_upgrade');
      get().syncSnapshot();
      const def = PLOT_BY_ID[plotId];
      set({ highlightedPlotId: null });
      get().showToast(`🎉 成功擴建「${def?.name ?? plotId}」！空間已全面打通！`);
      return true;
    }
    audioEngine.playSfx('build_invalid');
    get().showToast(res.reason ?? '無法擴建此地塊');
    return false;
  },

  setSelectedEntity: (sel) => {
    if (sel) audioEngine.playSfx('ui_click');
    set({ selectedEntity: sel });
  },

  setTickerState: (st) => {
    audioEngine.playSfx('ui_click');
    set({ tickerState: st });
  },

  setFullscreenUi: (on) => {
    set({ isFullscreenUi: on });
  },

  updateGraphics: (patch) => {
    set((s) => {
      const next = { ...s.graphics, ...patch };
      persistPrefs(next, s.controls);
      return { graphics: next };
    });
  },

  applyGraphicsPreset: (preset) => {
    audioEngine.playSfx('ui_click');
    set((s) => {
      const next = { ...s.graphics, ...GRAPHICS_PRESET_PATCH[preset] };
      persistPrefs(next, s.controls);
      return { graphics: next };
    });
  },

  updateControls: (patch) => {
    set((s) => {
      const next = { ...s.controls, ...patch };
      persistPrefs(s.graphics, next);
      return { controls: next };
    });
  },

  resetControls: () => {
    audioEngine.playSfx('ui_click');
    set((s) => {
      const next = { ...DEFAULT_CONTROLS };
      persistPrefs(s.graphics, next);
      return { controls: next };
    });
  },

  updateAudio: (patch) => {
    audioEngine.updateSettings(patch);
    set({ audio: audioEngine.getSettings() });
  },

  refreshSaves: () => {
    set({ saveMetas: listSaveMetas() });
  },

  setDishDataUrls: (urls) => {
    set({ dishDataUrls: urls });
  },

  showToast: (msg) => {
    set({ toast: msg });
    if (toastTimer !== null) clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => set({ toast: null }), 2600);
  },

  setLatestBlindBoxReward: (reward) => {
    set({ latestBlindBoxReward: reward });
  },
}));
