import React, { useEffect, useRef } from 'react';
import { audioEngine } from './audio/AudioEngine';
import { BistroEngine, type ProjectedBubbleData, type WorldPopupEvent } from './engine/BistroEngine';
import { simInstance, useGameStore } from './store/gameStore';
import { BuildModeOverlay } from './ui/build/BuildModeOverlay';
import { BottomActionDock } from './ui/hud/BottomActionDock';
import { EntityInspectorCard } from './ui/hud/EntityInspectorCard';
import { LiveEventTicker } from './ui/hud/LiveEventTicker';
import { TopStatusBar } from './ui/hud/TopStatusBar';
import { DailySettlementModal } from './ui/modals/DailySettlementModal';
import { ScenarioPickerModal } from './ui/modals/ScenarioPickerModal';
import { FinancePanel } from './ui/panels/FinancePanel';
import { InventoryPanel } from './ui/panels/InventoryPanel';
import { MarketingPanel } from './ui/panels/MarketingPanel';
import { MenuPanel } from './ui/panels/MenuPanel';
import { SettingsDrawer } from './ui/panels/SettingsDrawer';
import { StaffPanel } from './ui/panels/StaffPanel';

const REACTION_SYMBOL: Record<string, string> = {
  heart: '❤️',
  star: '⭐',
  sparkle: '✨',
  anger: '💢',
  sweat: '💦',
};

export const App: React.FC = () => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const bubbleLayerRef = useRef<HTMLDivElement | null>(null);
  const popupLayerRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<BistroEngine | null>(null);

  const showTitleScreen = useGameStore((st) => st.showTitleScreen);
  const activePanel = useGameStore((st) => st.activePanel);
  const isBuildMode = useGameStore((st) => st.isBuildMode);
  const buildTool = useGameStore((st) => st.buildTool);
  const selectedBuildType = useGameStore((st) => st.selectedBuildType);
  const buildRotation = useGameStore((st) => st.buildRotation);
  const selectedEntity = useGameStore((st) => st.selectedEntity);
  const graphics = useGameStore((st) => st.graphics);
  const toast = useGameStore((st) => st.toast);

  // Mount Three.js HD-2D Engine cleanly (React 19 StrictMode safe!)
  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    audioEngine.init();
    audioEngine.setBgmMood('title');

    const bubbleNodes = new Map<string, HTMLDivElement>();
    const popupNodes = new Map<string, HTMLDivElement>();

    const engine = new BistroEngine(mount, simInstance, useGameStore.getState().graphics, {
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
      onBuildAction: (action, tx, tz, furnId) => {
        const st = useGameStore.getState();
        if (action === 'place') {
          const res = simInstance.placeFurniture(st.selectedBuildType, tx, tz, st.buildRotation);
          if (res.ok) {
            audioEngine.playSfx('build_place');
            st.syncSnapshot();
          } else {
            audioEngine.playSfx('build_invalid');
            if (res.reason) st.showToast(res.reason);
          }
        } else if (action === 'move' && furnId) {
          const res = simInstance.moveFurniture(furnId, tx, tz, st.buildRotation);
          if (res.ok) {
            audioEngine.playSfx('build_place');
            st.syncSnapshot();
          } else {
            audioEngine.playSfx('build_invalid');
            if (res.reason) st.showToast(res.reason);
          }
        } else if (action === 'sell' && furnId) {
          const res = simInstance.sellFurniture(furnId);
          if (res.ok) {
            audioEngine.playSfx('build_remove');
            st.showToast(`已售出物件，回收 $${(res.refund ?? 0).toLocaleString()} 圓`);
            st.syncSnapshot();
          } else {
            audioEngine.playSfx('build_invalid');
            if (res.reason) st.showToast(res.reason);
          }
        }
      },
      onQuarterChange: (turn) => {
        useGameStore.getState().updateGraphics({ cameraQuarterTurn: turn });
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
              el.className = `world-bubble${b.isVip ? ' vip' : ''}`;
              el.style.transform = `translate3d(${b.screenX}px, ${b.screenY}px, 0) translate(-50%, -100%)`;
              const dishUrl = b.dishId ? dishUrls[b.dishId] : null;
              const contentKey = `${b.reaction ?? ''}|${b.dishId ?? ''}|${b.patienceRatio !== null ? Math.round(b.patienceRatio * 10) : -1}`;
              if (el.dataset.k !== contentKey) {
                el.dataset.k = contentKey;
                const inner = b.reaction
                  ? `<span class="world-bubble-reaction">${REACTION_SYMBOL[b.reaction] ?? '✨'}</span>`
                  : dishUrl
                    ? `<img src="${dishUrl}" class="world-bubble-dish" alt="" />`
                    : `<span class="world-bubble-reaction">${b.isVip ? '👑' : '💬'}</span>`;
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
    engineRef.current?.setBuildState(isBuildMode, buildTool, selectedBuildType, buildRotation);
  }, [isBuildMode, buildTool, selectedBuildType, buildRotation]);

  useEffect(() => {
    engineRef.current?.setSelectedEntity(selectedEntity);
  }, [selectedEntity]);

  // Global non-WASD keyboard hotkeys
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      engineRef.current?.setKeyboardPan(e.code, true);
      const st = useGameStore.getState();
      if (st.showTitleScreen) return;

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
        case 'KeyV':
          st.updateAudio({ masterMuted: !st.audio.masterMuted });
          break;
        case 'Escape':
          if (st.isBuildMode) st.toggleBuildMode(false);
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

  return (
    <div className="game-root">
      {/* Layer 0: Live Three.js HD-2D Bistro Diorama */}
      <div ref={mountRef} className="viewport-layer" />

      {/* Layer 1: Zero-re-render projected speech bubbles & cash popups */}
      <div ref={bubbleLayerRef} className="world-overlay-layer" />
      <div ref={popupLayerRef} className="world-overlay-layer" />

      {/* Layer 2: Unobstructed Traditional Chinese Bistro HUD */}
      {!showTitleScreen && (
        <div className="hud-layer">
          <div className="hud-top-wrap">
            <TopStatusBar onRotateCamera={rotateCam} onResetCamera={resetCam} />
            <LiveEventTicker onFocusTarget={focusTarget} />
          </div>

          <div className="hud-bottom-wrap">
            {isBuildMode ? <BuildModeOverlay /> : <BottomActionDock />}
          </div>
        </div>
      )}

      {/* Contextual Floating Inspector */}
      {!showTitleScreen && !isBuildMode && <EntityInspectorCard />}

      {/* Management Parchment Folios */}
      {!showTitleScreen && activePanel === 'menu' && <MenuPanel />}
      {!showTitleScreen && activePanel === 'inventory' && <InventoryPanel />}
      {!showTitleScreen && activePanel === 'staff' && <StaffPanel />}
      {!showTitleScreen && activePanel === 'marketing' && <MarketingPanel />}
      {!showTitleScreen && activePanel === 'finance' && <FinancePanel />}
      {!showTitleScreen && activePanel === 'settings' && (
        <SettingsDrawer onRotateCamera={rotateCam} onResetCamera={resetCam} />
      )}

      {/* Daily Settlement & Title Screen Overlays */}
      {!showTitleScreen && <DailySettlementModal />}
      <ScenarioPickerModal />

      {/* Toast Notification */}
      {toast && <div className="toast-pill">{toast}</div>}
    </div>
  );
};

export default App;
