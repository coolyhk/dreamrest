import { create } from 'zustand';
import { audioEngine } from '../audio/AudioEngine';
import type { AudioSettings } from '../audio/types';
import { BistroSimulation } from '../sim/BistroSimulation';
import { listSaveMetas } from '../sim/saveStorage';
import type {
  FurnitureType,
  GraphicsSettings,
  HudSnapshot,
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
  | 'settings';

export type TickerState = 'compact' | 'expanded' | 'minimized';
export type BuildCategory = 'tables' | 'kitchen' | 'service' | 'decor' | 'surfaces';

// Singleton live simulation instance (kept completely outside React state for 60 FPS!)
export const simInstance = new BistroSimulation('newyork', 'Paradise', 'standard', true);

interface GameStore {
  snapshot: HudSnapshot;
  showTitleScreen: boolean;
  activePanel: ActivePanel;
  isBuildMode: boolean;
  buildCategory: BuildCategory;
  buildTool: 'place' | 'move' | 'delete';
  selectedBuildType: FurnitureType;
  buildRotation: 0 | 1 | 2 | 3;
  selectedEntity: SelectedEntityInfo | null;
  tickerState: TickerState;
  graphics: GraphicsSettings;
  audio: AudioSettings;
  saveMetas: Record<string, SaveSlotMeta | null>;
  dishDataUrls: Record<string, string>;
  toast: string | null;

  syncSnapshot: (initialized?: boolean) => void;
  setShowTitleScreen: (show: boolean) => void;
  openPanel: (panel: ActivePanel) => void;
  toggleBuildMode: (force?: boolean) => void;
  setBuildCategory: (cat: BuildCategory) => void;
  setBuildTool: (tool: 'place' | 'move' | 'delete') => void;
  setSelectedBuildType: (t: FurnitureType) => void;
  rotateBuildItem: () => void;
  setSelectedEntity: (sel: SelectedEntityInfo | null) => void;
  setTickerState: (st: TickerState) => void;
  updateGraphics: (patch: Partial<GraphicsSettings>) => void;
  updateAudio: (patch: Partial<AudioSettings>) => void;
  refreshSaves: () => void;
  setDishDataUrls: (urls: Record<string, string>) => void;
  showToast: (msg: string) => void;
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
  selectedEntity: null,
  tickerState: 'compact',
  graphics: {
    tiltShiftEnabled: true,
    tiltShiftStrength: 0.65,
    bloomEnabled: true,
    bloomIntensity: 0.62,
    shadowQuality: 'high',
    colorGrade: 'classic_warm',
    cameraQuarterTurn: 0,
  },
  audio: audioEngine.getSettings(),
  saveMetas: listSaveMetas(),
  dishDataUrls: {},
  toast: null,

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
      set({ activePanel: next, isBuildMode: false });
    } else {
      audioEngine.playSfx('ui_panel', { variant: 'close' });
      set({ activePanel: null });
    }
  },

  toggleBuildMode: (force) => {
    const next = force !== undefined ? force : !get().isBuildMode;
    audioEngine.playSfx('ui_panel', { variant: next ? 'open' : 'close' });
    set({ isBuildMode: next, activePanel: next ? null : get().activePanel, selectedEntity: null });
  },

  setBuildCategory: (cat) => {
    audioEngine.playSfx('ui_click');
    set({ buildCategory: cat });
  },

  setBuildTool: (tool) => {
    audioEngine.playSfx('ui_click');
    set({ buildTool: tool });
  },

  setSelectedBuildType: (t) => {
    audioEngine.playSfx('ui_click');
    set({ selectedBuildType: t, buildTool: 'place' });
  },

  rotateBuildItem: () => {
    audioEngine.playSfx('build_rotate');
    set((s) => ({ buildRotation: ((s.buildRotation + 1) % 4) as 0 | 1 | 2 | 3 }));
  },

  setSelectedEntity: (sel) => {
    if (sel) audioEngine.playSfx('ui_click');
    set({ selectedEntity: sel });
  },

  setTickerState: (st) => {
    audioEngine.playSfx('ui_click');
    set({ tickerState: st });
  },

  updateGraphics: (patch) => {
    set((s) => ({ graphics: { ...s.graphics, ...patch } }));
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
}));
