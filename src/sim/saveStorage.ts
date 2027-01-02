import { SCENARIOS } from './catalogs';
import { inferStaffArchetype, normalizeStaffTraits } from './expansionCatalogs';
import type { MetaUnlockProgress, SaveSlotMeta, ScenarioId, SerializedGameState } from './types';

const SLOT_PREFIX = 'dreamrest_save_';
const META_KEY = 'dreamrest_save_meta_v1';
export const META_UNLOCKS_KEY = 'dreamrest_meta_unlocks_v1';

export function loadMetaUnlocks(): MetaUnlockProgress {
  try {
    if (typeof localStorage === 'undefined') {
      return { clearedStageIds: [], unlockedRewardIds: [] };
    }
    const raw = localStorage.getItem(META_UNLOCKS_KEY);
    if (!raw) return { clearedStageIds: [], unlockedRewardIds: [] };
    const parsed = JSON.parse(raw) as Partial<MetaUnlockProgress>;
    return {
      clearedStageIds: Array.isArray(parsed.clearedStageIds) ? [...parsed.clearedStageIds] : [],
      unlockedRewardIds: Array.isArray(parsed.unlockedRewardIds) ? [...parsed.unlockedRewardIds] : [],
    };
  } catch {
    return { clearedStageIds: [], unlockedRewardIds: [] };
  }
}

export function saveMetaUnlocks(progress: MetaUnlockProgress): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(META_UNLOCKS_KEY, JSON.stringify(progress));
  } catch {
    // ignore storage errors
  }
}

export function recordStageClearMetaUnlock(scenarioId: ScenarioId): MetaUnlockProgress {
  const cur = loadMetaUnlocks();
  const rewardId = SCENARIOS[scenarioId]?.metaReward?.id;
  if (!cur.clearedStageIds.includes(scenarioId)) {
    cur.clearedStageIds.push(scenarioId);
  }
  if (rewardId && !cur.unlockedRewardIds.includes(rewardId)) {
    cur.unlockedRewardIds.push(rewardId);
  }
  saveMetaUnlocks(cur);
  return cur;
}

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

export const CURRENT_SAVE_VERSION = 4;

export function migrateSaveState(raw: unknown): SerializedGameState {
  if (!raw || typeof raw !== 'object') {
    throw new Error('無效的存檔資料格式');
  }
  const src = raw as Partial<SerializedGameState> & Record<string, unknown>;
  const version = typeof src.version === 'number' ? src.version : 1;
  const cloned = { ...src } as SerializedGameState;

  if (version < CURRENT_SAVE_VERSION) {
    const isSandbox = cloned.gameMode === 'sandbox';
    const star = typeof cloned.starRating === 'number' ? cloned.starRating : 1;

    if (typeof cloned.smartPosUnlocked !== 'boolean') {
      cloned.smartPosUnlocked = isSandbox || star >= 2;
    }

    if (!Array.isArray(cloned.unlockedDishIds)) {
      const legacyUnlocked = new Set<string>();
      if (Array.isArray(cloned.dishes)) {
        for (const d of cloned.dishes) {
          if (
            d &&
            typeof d.id === 'string' &&
            (d.enabled || (d.totalSoldAllTime ?? 0) > 0 || (d.soldToday ?? 0) > 0 || (d.remainingStock ?? 0) > 0)
          ) {
            legacyUnlocked.add(d.id);
          }
        }
      }
      cloned.unlockedDishIds = Array.from(legacyUnlocked);
    }

    if (Array.isArray(cloned.staff)) {
      cloned.staff = cloned.staff.map((m) => ({
        ...m,
        trainCount: typeof m.trainCount === 'number' && m.trainCount >= 0 ? Math.floor(m.trainCount) : 0,
        traits: normalizeStaffTraits(m.traits, m.role),
        archetype: inferStaffArchetype(m),
      }));
    }

    cloned.version = CURRENT_SAVE_VERSION;
  } else {
    if (Array.isArray(cloned.staff)) {
      cloned.staff = cloned.staff.map((m) => ({
        ...m,
        trainCount: typeof m.trainCount === 'number' && m.trainCount >= 0 ? Math.floor(m.trainCount) : 0,
        traits: normalizeStaffTraits(m.traits, m.role),
        archetype: inferStaffArchetype(m),
      }));
    }
    if (!Array.isArray(cloned.unlockedDishIds)) {
      cloned.unlockedDishIds = [];
    }
    if (typeof cloned.smartPosUnlocked !== 'boolean') {
      cloned.smartPosUnlocked = cloned.gameMode === 'sandbox' || (cloned.starRating ?? 1) >= 2;
    }
  }

  // Phase 3 backfill (preserves version 4 compatibility)
  if (!Array.isArray(cloned.triggeredStoryIds)) {
    cloned.triggeredStoryIds = [];
  }
  if (cloned.activeStageChallenge === undefined) {
    cloned.activeStageChallenge = null;
  }
  if (cloned.activeDayEvent === undefined) {
    cloned.activeDayEvent = null;
  }
  if (typeof cloned.storyMuted !== 'boolean') {
    cloned.storyMuted = cloned.gameMode === 'sandbox';
  }
  // Phase 4 backfill (preserves version 4 compatibility)
  if (!Array.isArray(cloned.discoveredSynergyIds)) {
    cloned.discoveredSynergyIds = [];
  }

  return cloned;
}

export function loadGameFromSlot(slotId: string): SerializedGameState | null {
  try {
    const raw = localStorage.getItem(`${SLOT_PREFIX}${slotId}`);
    if (!raw) return null;
    return migrateSaveState(JSON.parse(raw));
  } catch {
    return null;
  }
}
