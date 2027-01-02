import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Crosshair, Minimize2, Zap } from 'lucide-react';
import { audioEngine } from './audio/AudioEngine';
import { BistroEngine, type ProjectedBubbleData, type WorldPopupEvent } from './engine/BistroEngine';
import { GRID_H, GRID_W, PLOT_BY_ID } from './sim/gridMath';
import type { PlotId } from './sim/types';
import { simInstance, useGameStore } from './store/gameStore';
import { BuildModeOverlay } from './ui/build/BuildModeOverlay';
import { BottomActionDock } from './ui/hud/BottomActionDock';
import { EntityInspectorCard } from './ui/hud/EntityInspectorCard';
import { LiveEventTicker } from './ui/hud/LiveEventTicker';
import { TopStatusBar } from './ui/hud/TopStatusBar';
import { DailySettlementModal } from './ui/modals/DailySettlementModal';
import { ScenarioPickerModal } from './ui/modals/ScenarioPickerModal';
import { StoryDialogueModal } from './ui/modals/StoryDialogueModal';
import { FinancePanel } from './ui/panels/FinancePanel';
import { InventoryPanel } from './ui/panels/InventoryPanel';
import { MarketingPanel } from './ui/panels/MarketingPanel';
import { MenuPanel } from './ui/panels/MenuPanel';
import { SettingsDrawer } from './ui/panels/SettingsDrawer';
import { StaffPanel } from './ui/panels/StaffPanel';
import { WorkshopPanel } from './ui/panels/WorkshopPanel';

const REACTION_SYMBOL: Record<string, string> = {
  heart: '😍',
  star: '🤩',
  sparkle: '✨',
  anger: '💢',
  sweat: '😅',
};

function resolveGuestStateEmoji(b: ProjectedBubbleData): string {
  const lowPatience = b.patienceRatio !== null && b.patienceRatio < 0.35;
  const midPatience = b.patienceRatio !== null && b.patienceRatio < 0.6;
  switch (b.state) {
    case 'WAIT_FOR_HOST':
      return lowPatience ? '😤' : midPatience ? '⏳' : '🪑';
    case 'SEATED_DECIDING':
      return '📖';
    case 'WAIT_FOR_WAITER_ORDER':
      return lowPatience ? '😤' : '🙋';
    case 'ORDERED_WAIT_FOOD':
      return lowPatience ? '😤' : '🍽️';
    case 'EATING':
      return '😋';
    case 'POST_MEAL_CHAT':
      return '😊';
    case 'USE_RESTROOM':
      return '🚻';
    case 'GO_TO_REGISTER':
    case 'WAIT_AT_REGISTER':
      return lowPatience ? '😤' : '💳';
    case 'PAYING':
      return '💰';
    case 'LEAVE_ANGRY':
      return '😡';
    default:
      return b.isMysteryCritic ? '🕵️' : b.isVip ? '👑' : '😊';
  }
}

type WebkitDoc = Document & {
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => Promise<void> | void;
};
type WebkitEl = HTMLElement & {
  webkitRequestFullscreen?: () => Promise<void> | void;
};

export const App: React.FC = () => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const bubbleLayerRef = useRef<HTMLDivElement | null>(null);
  const popupLayerRef = useRef<HTMLDivElement | null>(null);
  const fpsBadgeRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<BistroEngine | null>(null);

  const [isNativeFullscreen, setIsNativeFullscreen] = useState(false);
  const nativeFsEnteredAtRef = useRef<number>(0);

  const showTitleScreen = useGameStore((st) => st.showTitleScreen);
  const activePanel = useGameStore((st) => st.activePanel);
  const isBuildMode = useGameStore((st) => st.isBuildMode);
  const buildTool = useGameStore((st) => st.buildTool);
  const selectedBuildType = useGameStore((st) => st.selectedBuildType);
  const buildRotation = useGameStore((st) => st.buildRotation);
  const movingFurnitureId = useGameStore((st) => st.movingFurnitureId);
  const buildPreviewTile = useGameStore((st) => st.buildPreviewTile);
  const selectedEntity = useGameStore((st) => st.selectedEntity);
  const isFullscreenUi = useGameStore((st) => st.isFullscreenUi);
  const setFullscreenUi = useGameStore((st) => st.setFullscreenUi);
  const graphics = useGameStore((st) => st.graphics);
  const controls = useGameStore((st) => st.controls);
  const toast = useGameStore((st) => st.toast);
  const activeMysteryCritic = useGameStore((st) => st.snapshot.activeMysteryCritic);
  const prioritizeMysteryCritic = useGameStore((st) => st.snapshot.prioritizeMysteryCritic);
  const activeEventBanner = useGameStore((st) => st.snapshot.activeEventBanner);
  const activeDayEvent = useGameStore((st) => st.snapshot.activeDayEvent);
  const setSelectedEntity = useGameStore((st) => st.setSelectedEntity);
  const syncSnapshot = useGameStore((st) => st.syncSnapshot);
  const showToast = useGameStore((st) => st.showToast);

  // Sync native browser Fullscreen exit (e.g. pressing browser Esc after entering OS fullscreen)
  useEffect(() => {
    const onFsChange = () => {
      const wdoc = document as WebkitDoc;
      const active = Boolean(document.fullscreenElement || wdoc.webkitFullscreenElement);
      setIsNativeFullscreen(active);
      if (active) {
        nativeFsEnteredAtRef.current = Date.now();
      } else if (
        nativeFsEnteredAtRef.current > 0 &&
        Date.now() - nativeFsEnteredAtRef.current > 600 &&
        useGameStore.getState().isFullscreenUi
      ) {
        nativeFsEnteredAtRef.current = 0;
        setFullscreenUi(false);
      }
    };
    document.addEventListener('fullscreenchange', onFsChange);
    document.addEventListener('webkitfullscreenchange', onFsChange as EventListener);
    return () => {
      document.removeEventListener('fullscreenchange', onFsChange);
      document.removeEventListener('webkitfullscreenchange', onFsChange as EventListener);
    };
  }, [setFullscreenUi]);

  const toggleFullscreen = useCallback(() => {
    audioEngine.playSfx('ui_click');
    const wdoc = document as WebkitDoc;
    const docEl = document.documentElement as WebkitEl;
    const nativeActive = Boolean(document.fullscreenElement || wdoc.webkitFullscreenElement);
    const currentlyFullscreen = isFullscreenUi || nativeActive;

    if (currentlyFullscreen) {
      setFullscreenUi(false);
      if (nativeActive) {
        try {
          const p = document.exitFullscreen ? document.exitFullscreen() : wdoc.webkitExitFullscreen?.();
          if (p && typeof (p as Promise<void>).catch === 'function') {
            (p as Promise<void>).catch(() => {});
          }
        } catch {
          // ignore
        }
      }
      return;
    }

    // Enter clean Fullscreen mode immediately (works 100% on iPhone Safari, Android, Desktop, & webviews)
    setFullscreenUi(true);

    // Also request OS-level browser Fullscreen best-effort without blocking UI
    const canRequest =
      document.fullscreenEnabled !== false &&
      (typeof docEl.requestFullscreen === 'function' || typeof docEl.webkitRequestFullscreen === 'function');
    if (canRequest) {
      try {
        const p = docEl.requestFullscreen ? docEl.requestFullscreen() : docEl.webkitRequestFullscreen?.();
        if (p && typeof (p as Promise<void>).catch === 'function') {
          (p as Promise<void>).catch(() => {});
        }
      } catch {
        // ignore unsupported browser
      }
    } else {
      useGameStore.getState().showToast('已進入全螢幕模式（iPhone 可點分享→加入主畫面享無網址列滿版）');
    }
  }, [isFullscreenUi, setFullscreenUi]);

  // Mount Three.js HD-2D Engine cleanly (React 19 StrictMode safe!)
  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    audioEngine.init();
    audioEngine.setBgmMood('title');

    const bubbleNodes = new Map<string, HTMLDivElement>();
    const popupNodes = new Map<string, HTMLDivElement>();

    const initState = useGameStore.getState();
    const engine = new BistroEngine(mount, simInstance, initState.graphics, initState.controls, {
      onSimEvent: (ev) => {
        switch (ev.type) {
          case 'door_enter':
            audioEngine.playSfx('door_bell');
            break;
          case 'order_placed':
            audioEngine.playSfx('order_ticket');
            break;
          case 'cook_start':
            audioEngine.playSfx('cook_sizzle');
            break;
          case 'cook_ready':
            audioEngine.playSfx('cook_complete');
            break;
          case 'dish_served':
            audioEngine.playSfx('plate_serve');
            break;
          case 'eat_bite':
            audioEngine.playSfx('eat_bite');
            break;
          case 'payment':
            audioEngine.playSfx('cash_register');
            break;
          case 'customer_happy':
            audioEngine.playSfx('customer_happy');
            break;
          case 'customer_impatient':
            audioEngine.playSfx('customer_impatient');
            break;
          case 'customer_angry':
            audioEngine.playSfx('customer_angry');
            break;
          case 'vip_arrival':
            audioEngine.playSfx('vip_arrival');
            break;
          case 'low_stock':
          case 'sold_out':
            audioEngine.playSfx('low_ingredient');
            break;
          case 'star_upgrade':
            audioEngine.playSfx('star_upgrade');
            break;
          case 'day_open':
            audioEngine.playSfx('day_open');
            break;
          case 'day_close':
            audioEngine.playSfx('eod_tally_done');
            break;
        }
      },
      onSelectEntity: (sel) => {
        useGameStore.getState().setSelectedEntity(sel);
      },
      onSelectLockedPlot: (plotId) => {
        const def = PLOT_BY_ID[plotId];
        if (def) {
          const cx = (def.x0 + def.x1) * 0.5 - GRID_W / 2;
          const cz = (def.z0 + def.z1) * 0.5 - GRID_H / 2;
          engine.focusOn(cx, cz);
        }
        useGameStore.getState().openPlotExpansion(plotId);
      },
      onBuildPreviewTile: (tx, tz, isDoubleTapSameTile) => {
        const st = useGameStore.getState();
        if (isDoubleTapSameTile) {
          st.confirmBuildPlacement();
        } else {
          audioEngine.playSfx('ui_click');
          st.setBuildPreviewTile({ tx, tz });
        }
      },
      onPickFurnitureForMove: (furnId) => {
        useGameStore.getState().startMovingFurniture(furnId);
      },
      onBuildSell: (furnId) => {
        const st = useGameStore.getState();
        const res = simInstance.sellFurniture(furnId);
        if (res.ok) {
          audioEngine.playSfx('build_remove');
          st.showToast(`已售出傢俬，回收 $${(res.refund ?? 0).toLocaleString()} 圓`);
          st.syncSnapshot();
        } else {
          audioEngine.playSfx('build_invalid');
          if (res.reason) st.showToast(res.reason);
        }
      },
      onQuarterChange: (turn) => {
        useGameStore.getState().updateGraphics({ cameraQuarterTurn: turn });
      },
      onFpsUpdate: (fps, frameMs) => {
        const el = fpsBadgeRef.current;
        if (!el) return;
        const tone = fps >= 50 ? 'good' : fps >= 30 ? 'mid' : 'low';
        el.dataset.tone = tone;
        el.textContent = `${fps} FPS · ${frameMs.toFixed(1)}ms`;
      },
      onOverlayFrame: (bubbles: ProjectedBubbleData[], popups: WorldPopupEvent[]) => {
        const bLayer = bubbleLayerRef.current;
        const pLayer = popupLayerRef.current;
        const dishUrls = useGameStore.getState().dishDataUrls;
        const hideOverlays = useGameStore.getState().showTitleScreen;

        if (bLayer) {
          const alive = new Set<string>();
          if (!hideOverlays) {
            for (const b of bubbles) {
              alive.add(b.id);
              let el = bubbleNodes.get(b.id);
              if (!el) {
                el = document.createElement('div');
                el.className = 'world-bubble';
                bLayer.appendChild(el);
                bubbleNodes.set(b.id, el);
              }
              const isUrgent = b.patienceRatio !== null && b.patienceRatio < 0.3;
              el.className = `world-bubble${b.isVip || b.isMysteryCritic ? ' vip' : ''}${isUrgent ? ' urgent' : ''}`;
              el.style.transform = `translate3d(${b.screenX}px, ${b.screenY}px, 0) translate(-50%, -100%)`;
              const dishUrl = b.dishId ? dishUrls[b.dishId] : null;
              const stateEmoji = resolveGuestStateEmoji(b);
              const contentKey = `${b.state}|${b.reaction ?? ''}|${b.dishId ?? ''}|${b.isMysteryCritic ? 1 : 0}|${b.patienceRatio !== null ? Math.round(b.patienceRatio * 10) : -1}`;
              if (el.dataset.k !== contentKey) {
                el.dataset.k = contentKey;
                const criticPrefix = b.isMysteryCritic ? `<span class="world-bubble-badge">🕵️</span>` : '';
                const inner = b.reaction
                  ? `<div class="world-bubble-row">${criticPrefix}<span class="world-bubble-reaction">${REACTION_SYMBOL[b.reaction] ?? '✨'}</span></div>`
                  : dishUrl && b.state === 'ORDERED_WAIT_FOOD'
                    ? `<div class="world-bubble-row">${criticPrefix}<img src="${dishUrl}" class="world-bubble-dish" alt="" /><span class="world-bubble-badge">${isUrgent ? '😤' : '⏳'}</span></div>`
                    : `<div class="world-bubble-row">${criticPrefix}<span class="world-bubble-reaction">${stateEmoji}</span></div>`;
                const barColor =
                  b.patienceRatio !== null
                    ? b.patienceRatio > 0.5
                      ? '#42b86e'
                      : b.patienceRatio > 0.25
                        ? '#e8a23a'
                        : '#e65045'
                    : '';
                const bar =
                  b.patienceRatio !== null
                    ? `<div class="patience-track"><div class="patience-fill" style="width:${Math.round(b.patienceRatio * 100)}%;background:${barColor}"></div></div>`
                    : '';
                el.innerHTML = `${inner}${bar}`;
              }
            }
          }
          for (const [id, el] of bubbleNodes) {
            if (!alive.has(id)) {
              el.remove();
              bubbleNodes.delete(id);
            }
          }
        }

        if (pLayer) {
          const alive = new Set<string>();
          for (const p of popups) {
            alive.add(p.id);
            let el = popupNodes.get(p.id);
            if (!el) {
              el = document.createElement('div');
              el.className = `world-popup ${p.tone}`;
              el.textContent = p.text;
              pLayer.appendChild(el);
              popupNodes.set(p.id, el);
            }
            const op = p.age < 0.2 ? p.age / 0.2 : Math.max(0, 1 - (p.age - 1.1) / 0.75);
            el.style.opacity = String(op);
            el.style.transform = `translate3d(${p.screenX}px, ${p.screenY}px, 0) translate(-50%, -100%)`;
          }
          for (const [id, el] of popupNodes) {
            if (!alive.has(id)) {
              el.remove();
              popupNodes.delete(id);
            }
          }
        }
      },
      onTickSnapshot: () => {
        const st = useGameStore.getState();
        st.syncSnapshot();
        const snap = simInstance.getSnapshot(!st.showTitleScreen);
        // Adaptive BGM mood & restaurant ambience sync
        if (st.showTitleScreen) {
          audioEngine.setBgmMood('title');
        } else {
          const hr = Math.floor(snap.clockMinutes / 60);
          audioEngine.setBgmMood(hr >= 18 ? 'evening' : hr < 11 ? 'morning' : 'daytime');
        }
        audioEngine.setRushIntensity(snap.seatedCount / Math.max(1, snap.maxSeats));
        audioEngine.updateAmbience({
          customerCount: snap.seatedCount,
          maxSeats: snap.maxSeats,
          activeChefs: snap.activeChefsCooking,
          weather: snap.weather,
        });
      },
    });

    engine.setTitleShowcaseMode(initState.showTitleScreen);
    engineRef.current = engine;
    useGameStore.getState().setDishDataUrls(engine.dishBank.dataUrls);

    return () => {
      engine.dispose();
      engineRef.current = null;
      bubbleNodes.forEach((el) => el.remove());
      popupNodes.forEach((el) => el.remove());
    };
  }, []);

  // Sync reactive store states into BistroEngine
  useEffect(() => {
    engineRef.current?.setGraphicsSettings(graphics);
  }, [graphics]);

  useEffect(() => {
    engineRef.current?.setControlSettings(controls);
  }, [controls]);

  useEffect(() => {
    engineRef.current?.setTitleShowcaseMode(showTitleScreen);
  }, [showTitleScreen]);

  useEffect(() => {
    engineRef.current?.setBuildState(
      isBuildMode,
      buildTool,
      selectedBuildType,
      buildRotation,
      movingFurnitureId,
      buildPreviewTile
    );
  }, [isBuildMode, buildTool, selectedBuildType, buildRotation, movingFurnitureId, buildPreviewTile]);

  useEffect(() => {
    engineRef.current?.setSelectedEntity(selectedEntity);
  }, [selectedEntity]);

  // Global non-WASD keyboard hotkeys
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      engineRef.current?.setKeyboardPan(e.code, true);
      const st = useGameStore.getState();
      if (st.showTitleScreen) {
        if (e.code === 'Escape' && st.activePanel === 'settings') st.openPanel(null);
        return;
      }

      switch (e.code) {
        case 'KeyQ':
          engineRef.current?.rotateCamera(-1);
          break;
        case 'KeyE':
          engineRef.current?.rotateCamera(1);
          break;
        case 'Space':
          e.preventDefault();
          simInstance.setSpeed(simInstance.speed === 0 ? 1 : 0);
          st.syncSnapshot();
          break;
        case 'Digit1':
          simInstance.setSpeed(1);
          st.syncSnapshot();
          break;
        case 'Digit2':
          simInstance.setSpeed(2);
          st.syncSnapshot();
          break;
        case 'Digit3':
          simInstance.setSpeed(4);
          st.syncSnapshot();
          break;
        case 'KeyM':
          st.openPanel('menu');
          break;
        case 'KeyI':
          st.openPanel('inventory');
          break;
        case 'KeyH':
          st.openPanel('staff');
          break;
        case 'KeyB':
          st.toggleBuildMode();
          break;
        case 'KeyW':
          st.openPanel('workshop');
          break;
        case 'KeyP':
          st.openPanel('marketing');
          break;
        case 'KeyF':
          st.openPanel('finance');
          break;
        case 'KeyG':
          st.openPanel('settings');
          break;
        case 'KeyR':
          if (st.isBuildMode) st.rotateBuildItem();
          break;
        case 'Enter':
          if (st.isBuildMode && st.buildPreviewTile) {
            e.preventDefault();
            st.confirmBuildPlacement();
          }
          break;
        case 'KeyV':
          st.updateAudio({ masterMuted: !st.audio.masterMuted });
          break;
        case 'Escape':
          if (st.isFullscreenUi) st.setFullscreenUi(false);
          else if (st.isBuildMode && (st.movingFurnitureId || st.buildPreviewTile)) st.cancelMovingOrPreview();
          else if (st.isBuildMode) st.toggleBuildMode(false);
          else if (st.activePanel) st.openPanel(null);
          else if (st.selectedEntity) st.setSelectedEntity(null);
          break;
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      engineRef.current?.setKeyboardPan(e.code, false);
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  const rotateCam = (d: 1 | -1) => engineRef.current?.rotateCamera(d);
  const resetCam = () => engineRef.current?.resetCamera();
  const focusTarget = (x: number, z: number) => engineRef.current?.focusOn(x, z);
  const focusPlot = (plotId: PlotId) => {
    const def = PLOT_BY_ID[plotId];
    if (!def) return;
    engineRef.current?.focusOn((def.x0 + def.x1) * 0.5 - GRID_W / 2, (def.z0 + def.z1) * 0.5 - GRID_H / 2);
  };
  const isFullscreenActive = isNativeFullscreen || isFullscreenUi;

  return (
    <div className={`game-root${isFullscreenUi ? ' immersive-fs' : ''}`}>
      {/* Layer 0: Live Three.js HD-2D Bistro Diorama */}
      <div ref={mountRef} className="viewport-layer" />

      {/* Layer 1: Zero-re-render projected speech bubbles & cash popups */}
      <div ref={bubbleLayerRef} className="world-overlay-layer" />
      <div ref={popupLayerRef} className="world-overlay-layer" />

      {/* Layer 2: Unobstructed Traditional Chinese Bistro HUD */}
      {!showTitleScreen && (
        <div className="hud-layer">
          {!isFullscreenUi ? (
            <div className="hud-top-wrap">
              <TopStatusBar
                onRotateCamera={rotateCam}
                onResetCamera={resetCam}
                isFullscreen={isFullscreenActive}
                onToggleFullscreen={toggleFullscreen}
              />
              <LiveEventTicker onFocusTarget={focusTarget} />
              {activeEventBanner && (
                <div className="active-event-pill" role="status">
                  <span>{activeEventBanner}</span>
                  {activeDayEvent && activeDayEvent.daysLeft > 0 && (
                    <span className="active-event-days tabular">剩 {activeDayEvent.daysLeft} 天</span>
                  )}
                </div>
              )}
              {activeMysteryCritic && (
                <div className={`mystery-critic-banner${prioritizeMysteryCritic ? ' priority-on' : ''}`} role="status">
                  <span className="mystery-critic-badge">⚠️ {activeMysteryCritic.badge}</span>
                  <span className="mystery-critic-sub">{activeMysteryCritic.orgName}</span>
                  <div className="mystery-critic-actions">
                    <button
                      className={`mystery-critic-priority-btn${prioritizeMysteryCritic ? ' active' : ''}`}
                      onClick={() => {
                        const next = !prioritizeMysteryCritic;
                        simInstance.setPrioritizeMysteryCritic(next);
                        syncSnapshot();
                        audioEngine.playSfx(next ? 'customer_happy' : 'ui_click');
                        showToast(next ? '⚡ 全員已切換優先服務神秘食客！' : '已恢復一般出餐順序');
                      }}
                    >
                      <Zap size={12} /> {prioritizeMysteryCritic ? '優先中' : '優先服務'}
                    </button>
                    <button
                      className="btn-brass mystery-critic-focus-btn"
                      onClick={() => {
                        audioEngine.playSfx('ui_click');
                        focusTarget(activeMysteryCritic.x, activeMysteryCritic.z);
                        setSelectedEntity({ type: 'customer', id: activeMysteryCritic.partyId });
                      }}
                    >
                      <Crosshair size={12} /> 定位
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="hud-immersive-exit-wrap">
              <button
                className="bistro-hud-panel hud-immersive-exit-btn"
                onClick={toggleFullscreen}
                title="退出全螢幕沉浸模式"
              >
                <Minimize2 size={15} />
                <span>退出全螢幕</span>
              </button>
            </div>
          )}

          {!isFullscreenUi && (
            <div className="hud-bottom-wrap">
              {isBuildMode ? <BuildModeOverlay onFocusPlot={focusPlot} /> : <BottomActionDock />}
            </div>
          )}
        </div>
      )}

      {/* Contextual Floating Inspector */}
      {!showTitleScreen && !isBuildMode && <EntityInspectorCard />}

      {/* Management Parchment Folios */}
      {!showTitleScreen && activePanel === 'menu' && <MenuPanel />}
      {!showTitleScreen && activePanel === 'inventory' && <InventoryPanel />}
      {!showTitleScreen && activePanel === 'staff' && <StaffPanel />}
      {!showTitleScreen && activePanel === 'workshop' && <WorkshopPanel />}
      {!showTitleScreen && activePanel === 'marketing' && <MarketingPanel />}
      {!showTitleScreen && activePanel === 'finance' && <FinancePanel />}

      {/* Daily Settlement, Story Dialogues & Title Screen Overlays */}
      {!showTitleScreen && <DailySettlementModal />}
      {!showTitleScreen && <StoryDialogueModal />}
      <ScenarioPickerModal />

      {/* Settings Drawer (Accessible both from Main Menu and In-Game!) */}
      {activePanel === 'settings' && (
        <SettingsDrawer onRotateCamera={rotateCam} onResetCamera={resetCam} />
      )}

      {/* Live FPS Performance Counter Pill (auto-hidden when modals, inspector, or Build Mode are open) */}
      {graphics.showFps && !activePanel && !isBuildMode && !selectedEntity && (
        <div
          ref={fpsBadgeRef}
          className={`fps-counter-pill${showTitleScreen ? ' on-title' : ''}`}
          data-tone="good"
          aria-label="即時幀數顯示"
        >
          60 FPS · 16.7ms
        </div>
      )}

      {/* Toast Notification */}
      {toast && <div className="toast-pill">{toast}</div>}
    </div>
  );
};

export default App;
