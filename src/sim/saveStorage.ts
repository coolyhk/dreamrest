import { SCENARIOS } from './catalogs';
import type { SaveSlotMeta, SerializedGameState } from './types';

const SLOT_PREFIX = 'dreamrest_save_';
const META_KEY = 'dreamrest_save_meta_v1';

export const SAVE_SLOTS: ReadonlyArray<{ slotId: string; fileName: string; label: string }> = [
  { slotId: 'auto', fileName: 'AutoSave.BIW', label: '自動存檔' },
  { slotId: 'slot1', fileName: 'Bistro2_Slot1.BIW', label: '手動存檔 1' },
  { slotId: 'slot2', fileName: 'Bistro2_Slot2.BIW', label: '手動存檔 2' },
  { slotId: 'slot3', fileName: 'Bistro2_Slot3.BIW', label: '手動存檔 3' },
];

export function listSaveMetas(): Record<string, SaveSlotMeta | null> {
  const result: Record<string, SaveSlotMeta | null> = {};
  for (const s of SAVE_SLOTS) result[s.slotId] = null;
  try {
    const raw = localStorage.getItem(META_KEY);
    if (!raw) return result;
    const parsed = JSON.parse(raw) as Record<string, SaveSlotMeta>;
    for (const s of SAVE_SLOTS) {
      if (parsed[s.slotId]) result[s.slotId] = parsed[s.slotId];
    }
  } catch {
    // ignore storage errors
  }
  return result;
}

export function saveGameToSlot(slotId: string, state: SerializedGameState): SaveSlotMeta | null {
  try {
    const slotDef = SAVE_SLOTS.find((s) => s.slotId === slotId) ?? SAVE_SLOTS[1];
    const scenario = SCENARIOS[state.scenarioId];
    localStorage.setItem(`${SLOT_PREFIX}${slotId}`, JSON.stringify(state));
    const meta: SaveSlotMeta = {
      slotId,
      fileName: slotDef.fileName,
      restaurantName: state.restaurantName,
      scenarioId: state.scenarioId,
      flagCode: scenario.flagCode,
      year: state.year,
      month: state.month,
      dayOfMonth: state.dayOfMonth,
      cash: state.cash,
      starRating: state.starRating,
      savedAt: new Date().toLocaleTimeString('zh-Hant', { hour: '2-digit', minute: '2-digit' }),
    };
    const all = listSaveMetas();
    all[slotId] = meta;
    localStorage.setItem(META_KEY, JSON.stringify(all));
    return meta;
  } catch {
    return null;
  }
}

export function loadGameFromSlot(slotId: string): SerializedGameState | null {
  try {
    const raw = localStorage.getItem(`${SLOT_PREFIX}${slotId}`);
    if (!raw) return null;
    return JSON.parse(raw) as SerializedGameState;
  } catch {
    return null;
  }
}
