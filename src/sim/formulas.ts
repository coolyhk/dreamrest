import {
  FURNITURE_BY_TYPE,
  HOURLY_TRAFFIC_CURVE,
  PORTION_LEVEL_META,
  QUALITY_TIER_META,
  SYNERGY_COMBO_BY_ID,
} from './catalogs';
import {
  APPEAL_THEMES_CATALOG,
  EQUIPMENT_BY_ID,
  LEGACY_TRAIT_NAME_MAP,
  STAFF_TRAIT_BY_ID,
  TRAIT_BY_ID,
} from './expansionCatalogs';
import {
  DEFAULT_UNLOCKED_PLOTS,
  footprintDistToDoor,
  footprintManhattanDist,
  isAdjacentToWindowWall,
} from './gridMath';
import type {
  ActiveSynergyCombo,
  CustomerArchetype,
  DecorMetrics,
  DishState,
  KitchenCapabilities,
  OperationsConfig,
  OwnedEquipment,
  PlacedFurniture,
  PlotId,
  ScenarioConfig,
  StaffMember,
  StaffStats,
  StaffTraitEffects,
  SurfaceTheme,
  SynergyComboId,
  SynergyTotals,
} from './types';

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function getEffectiveStaffStats(
  member: StaffMember,
  ownedEquipment: ReadonlyArray<OwnedEquipment> = []
): StaffStats {
  const out: StaffStats = { ...member.stats };
  const uids = [member.equippedToolUid, member.equippedAttireUid].filter(Boolean) as string[];
  for (const uid of uids) {
    const owned = ownedEquipment.find((e) => e.uid === uid);
    if (!owned) continue;
    const def = EQUIPMENT_BY_ID[owned.defId];
    if (!def) continue;
    for (const [k, v] of Object.entries(def.statBonus)) {
      const key = k as keyof StaffStats;
      if (typeof v === 'number') {
        out[key] = clamp(out[key] + v, 1, 100);
      }
    }
  }
  return out;
}

export interface AggregatedStaffModifiers {
  grillTasteBonus: number;
  grillCookTimeMult: number;
  jpTasteBonus: number;
  westernDreamTasteBonus: number;
  wasteReduction: number;
  cookSpeedBonus: number;
  jpGrillCookSpeedBonus: number;
  staminaDrainDelta: number;
  tasteBonus: number;
  noNegativeVariance: boolean;
  stabilityBonus: number;
  walkSpeedBonus: number;
  carrySpeedBonus: number;
  serviceScoreBonus: number;
  tipBonus: number;
  checkoutDurationMult: number;
  zeroBillingDelay: boolean;
  cleanSpeedBonus: number;
  trainGainMult: number;
  xpGainMult: number;
  drinkUpsellBonus: number;
  germaphobeCleanThreshold: number;
  germaphobeMoralePenalty: number;
  vipEvalBonus: number;
  wageDemandMult: number;
  wageDemandMoralePenalty: number;
  butterfingersChance: number;
  butterfingersDelayMins: number;
  butterfingersStabilitySafe: number;
  negateButterfingers: boolean;
  shyDutyPenalty: number;
  slowStarterBeforeHour: number;
  slowStarterEarlyDelta: number;
  slowStarterDinnerHour: number;
  slowStarterDinnerDelta: number;
  orderDurationMult: number;
  drinkDessertSpeedBonus: number;
  bonusApChance: number;
  patienceRestoreBonus: number;
  grillStabilityBonus: number;
}

function mergeTraitEffect(acc: AggregatedStaffModifiers, eff: StaffTraitEffects): void {
  if (eff.grillTasteBonus) acc.grillTasteBonus += eff.grillTasteBonus;
  if (eff.grillCookTimeMult) acc.grillCookTimeMult *= eff.grillCookTimeMult;
  if (eff.jpTasteBonus) acc.jpTasteBonus += eff.jpTasteBonus;
  if (eff.westernDreamTasteBonus) acc.westernDreamTasteBonus += eff.westernDreamTasteBonus;
  if (eff.wasteReduction) acc.wasteReduction += eff.wasteReduction;
  if (eff.cookSpeedBonus) acc.cookSpeedBonus += eff.cookSpeedBonus;
  if (eff.jpGrillCookSpeedBonus) acc.jpGrillCookSpeedBonus += eff.jpGrillCookSpeedBonus;
  if (eff.staminaDrainDelta) acc.staminaDrainDelta += eff.staminaDrainDelta;
  if (eff.tasteBonus) acc.tasteBonus += eff.tasteBonus;
  if (eff.noNegativeVariance) acc.noNegativeVariance = true;
  if (eff.stabilityBonus) acc.stabilityBonus += eff.stabilityBonus;
  if (eff.walkSpeedBonus) acc.walkSpeedBonus += eff.walkSpeedBonus;
  if (eff.carrySpeedBonus) acc.carrySpeedBonus += eff.carrySpeedBonus;
  if (eff.serviceScoreBonus) acc.serviceScoreBonus += eff.serviceScoreBonus;
  if (eff.tipBonus) acc.tipBonus += eff.tipBonus;
  if (eff.checkoutDurationMult) acc.checkoutDurationMult *= eff.checkoutDurationMult;
  if (eff.zeroBillingDelay) acc.zeroBillingDelay = true;
  if (eff.cleanSpeedBonus) acc.cleanSpeedBonus += eff.cleanSpeedBonus;
  if (eff.trainGainMult) acc.trainGainMult += eff.trainGainMult;
  if (eff.xpGainMult) acc.xpGainMult += eff.xpGainMult;
  if (eff.drinkUpsellBonus) acc.drinkUpsellBonus += eff.drinkUpsellBonus;
  if (eff.germaphobeCleanThreshold) {
    acc.germaphobeCleanThreshold = Math.max(acc.germaphobeCleanThreshold, eff.germaphobeCleanThreshold);
  }
  if (eff.germaphobeMoralePenalty) {
    acc.germaphobeMoralePenalty = Math.min(acc.germaphobeMoralePenalty, eff.germaphobeMoralePenalty);
  }
  if (eff.vipEvalBonus) acc.vipEvalBonus += eff.vipEvalBonus;
  if (eff.wageDemandMult) acc.wageDemandMult = Math.max(acc.wageDemandMult, eff.wageDemandMult);
  if (eff.wageDemandMoralePenalty) {
    acc.wageDemandMoralePenalty = Math.min(acc.wageDemandMoralePenalty, eff.wageDemandMoralePenalty);
  }
  if (eff.butterfingersChance) acc.butterfingersChance = Math.max(acc.butterfingersChance, eff.butterfingersChance);
  if (eff.butterfingersDelayMins) {
    acc.butterfingersDelayMins = Math.max(acc.butterfingersDelayMins, eff.butterfingersDelayMins);
  }
  if (eff.butterfingersStabilitySafe) {
    acc.butterfingersStabilitySafe = Math.max(acc.butterfingersStabilitySafe, eff.butterfingersStabilitySafe);
  }
  if (eff.negateButterfingers) acc.negateButterfingers = true;
  if (eff.shyDutyPenalty) acc.shyDutyPenalty = Math.max(acc.shyDutyPenalty, eff.shyDutyPenalty);
  if (eff.slowStarterBeforeHour) {
    acc.slowStarterBeforeHour = Math.max(acc.slowStarterBeforeHour, eff.slowStarterBeforeHour);
  }
  if (eff.slowStarterEarlyDelta) acc.slowStarterEarlyDelta += eff.slowStarterEarlyDelta;
  if (eff.slowStarterDinnerHour) {
    acc.slowStarterDinnerHour = acc.slowStarterDinnerHour === 0 ? eff.slowStarterDinnerHour : Math.min(acc.slowStarterDinnerHour, eff.slowStarterDinnerHour);
  }
  if (eff.slowStarterDinnerDelta) acc.slowStarterDinnerDelta += eff.slowStarterDinnerDelta;
  if (eff.orderDurationMult) acc.orderDurationMult *= eff.orderDurationMult;
  if (eff.drinkDessertSpeedBonus) acc.drinkDessertSpeedBonus += eff.drinkDessertSpeedBonus;
  if (eff.bonusApChance) acc.bonusApChance = Math.min(0.85, acc.bonusApChance + eff.bonusApChance);
  if (eff.patienceRestoreBonus) acc.patienceRestoreBonus += eff.patienceRestoreBonus;
  if (eff.grillStabilityBonus) acc.grillStabilityBonus += eff.grillStabilityBonus;
}

export function getStaffTraitModifiers(
  staff: Pick<StaffMember, 'traits' | 'equippedToolUid' | 'equippedAttireUid'>,
  ownedEquipment: ReadonlyArray<OwnedEquipment> = []
): AggregatedStaffModifiers {
  const acc: AggregatedStaffModifiers = {
    grillTasteBonus: 0,
    grillCookTimeMult: 1,
    jpTasteBonus: 0,
    westernDreamTasteBonus: 0,
    wasteReduction: 0,
    cookSpeedBonus: 0,
    jpGrillCookSpeedBonus: 0,
    staminaDrainDelta: 0,
    tasteBonus: 0,
    noNegativeVariance: false,
    stabilityBonus: 0,
    walkSpeedBonus: 0,
    carrySpeedBonus: 0,
    serviceScoreBonus: 0,
    tipBonus: 0,
    checkoutDurationMult: 1,
    zeroBillingDelay: false,
    cleanSpeedBonus: 0,
    trainGainMult: 0,
    xpGainMult: 0,
    drinkUpsellBonus: 0,
    germaphobeCleanThreshold: 0,
    germaphobeMoralePenalty: 0,
    vipEvalBonus: 0,
    wageDemandMult: 1,
    wageDemandMoralePenalty: 0,
    butterfingersChance: 0,
    butterfingersDelayMins: 0,
    butterfingersStabilitySafe: 70,
    negateButterfingers: false,
    shyDutyPenalty: 0,
    slowStarterBeforeHour: 0,
    slowStarterEarlyDelta: 0,
    slowStarterDinnerHour: 0,
    slowStarterDinnerDelta: 0,
    orderDurationMult: 1,
    drinkDessertSpeedBonus: 0,
    bonusApChance: 0,
    patienceRestoreBonus: 0,
    grillStabilityBonus: 0,
  };

  for (const rawId of staff.traits ?? []) {
    const mappedId = STAFF_TRAIT_BY_ID[rawId]
      ? rawId
      : Object.prototype.hasOwnProperty.call(LEGACY_TRAIT_NAME_MAP, rawId)
        ? LEGACY_TRAIT_NAME_MAP[rawId]
        : null;
    if (!mappedId) continue;
    const def = STAFF_TRAIT_BY_ID[mappedId];
    if (def) mergeTraitEffect(acc, def.effects);
  }

  const uids = [staff.equippedToolUid, staff.equippedAttireUid].filter(Boolean) as string[];
  for (const eqUid of uids) {
    const owned = ownedEquipment.find((e) => e.uid === eqUid);
    if (!owned) continue;
    const eqDef = EQUIPMENT_BY_ID[owned.defId];
    if (eqDef?.perkEffect) mergeTraitEffect(acc, eqDef.perkEffect);
  }

  return acc;
}

export function getTimeOfDaySpeedMult(mods: AggregatedStaffModifiers, clockMinutes: number): number {
  if (mods.slowStarterBeforeHour > 0 && clockMinutes < mods.slowStarterBeforeHour * 60) {
    return Math.max(0.5, 1 + mods.slowStarterEarlyDelta);
  }
  if (mods.slowStarterDinnerHour > 0 && clockMinutes >= mods.slowStarterDinnerHour * 60) {
    return Math.max(0.5, 1 + mods.slowStarterDinnerDelta);
  }
  return 1.0;
}

export function calcWaiterEffectiveCharm(
  waiter: StaffMember,
  taskType: 'host' | 'cashier' | 'serve' | 'clean',
  ownedEquipment: ReadonlyArray<OwnedEquipment> = []
): { charm: number; serviceBonus: number; shyPenalized: boolean } {
  const eff = getEffectiveStaffStats(waiter, ownedEquipment);
  const mods = getStaffTraitModifiers(waiter, ownedEquipment);
  if ((taskType === 'host' || taskType === 'cashier') && mods.shyDutyPenalty > 0) {
    const charm = Math.round(eff.charm * (1 - mods.shyDutyPenalty));
    const serviceBonus = mods.serviceScoreBonus - Math.max(10, Math.round(eff.charm * mods.shyDutyPenalty));
    return { charm, serviceBonus, shyPenalized: true };
  }
  return { charm: eff.charm, serviceBonus: mods.serviceScoreBonus, shyPenalized: false };
}

export interface ActiveTraitEffects {
  trafficMult: number;
  tipBonus: number;
  speedBonus: number;
  costReduction: number;
  patienceSave: number;
  tasteBonus: number;
}

export function calcTraitModifiers(activeTraitIds: ReadonlyArray<string> = []): ActiveTraitEffects {
  let trafficMult = 1.0;
  let tipBonus = 0;
  let speedBonus = 0;
  let costReduction = 0;
  let patienceSave = 0;
  let tasteBonus = 0;

  for (const id of activeTraitIds) {
    const t = TRAIT_BY_ID[id];
    if (!t) continue;
    if (t.trafficMult) trafficMult += t.trafficMult;
    if (t.tipBonus) tipBonus += t.tipBonus;
    if (t.speedBonus) speedBonus += t.speedBonus;
    if (t.costReduction) costReduction += t.costReduction;
    if (t.patienceSave) patienceSave += t.patienceSave;
    if (t.tasteBonus) tasteBonus += t.tasteBonus;
  }

  return {
    trafficMult,
    tipBonus: Math.min(0.6, tipBonus),
    speedBonus: Math.min(0.45, speedBonus),
    costReduction: Math.min(0.35, costReduction),
    patienceSave: Math.min(0.35, patienceSave),
    tasteBonus: Math.min(18, tasteBonus),
  };
}

const PAINTING_TYPES = new Set([
  'painting_easel',
  'painting_starry_night',
  'painting_mona_lisa',
  'painting_pearl_earring',
  'painting_water_lilies',
  'painting_great_wave',
  'painting_sunflowers',
  'painting_louvre_masterpiece',
]);

export function calcKitchenCapabilities(
  furniture: PlacedFurniture[],
  unlockedAppealThemes: ReadonlyArray<string> = []
): KitchenCapabilities {
  let burnerSlots = 0;
  let ovenCount = 0;
  let fridgeCount = 0;
  let sinkCount = 0;
  let dishwasherCount = 0;
  let prepTableCount = 0;
  let barCount = 0;
  let passCount = 0;
  let registerCount = 0;

  let paintingCount = 0;
  const uniquePaintings = new Set<string>();
  let rawArtPop = 0;
  let coffeeMachineCount = 0;
  let waitingBenchCount = 0;
  let trashBinCount = 0;
  let acTowerCount = 0;
  let vendingCount = 0;
  let aquariumCount = 0;
  let jukeboxCount = 0;

  // Phase 6C specialty counters
  let espressoMachineCount = 0;
  let brickOvenCount = 0;
  let pastryShowcaseCount = 0;
  let wineRackCount = 0;
  let umbrellaStandCount = 0;
  let chalkboardCount = 0;
  let hostPodiumCount = 0;
  let coatRackCount = 0;
  let lanternCount = 0;
  let koiAquariumCount = 0;
  let neonHkCount = 0;

  // High-tier luxury & Kairosoft decor accumulators
  let extraPop = 0;
  let extraTip = 0;
  let extraPatienceSave = 0;
  let extraDrinkOrder = 0;
  let extraTaste = 0;
  let extraVip = 0;

  for (const f of furniture) {
    burnerSlots += f.burnerSlots;
    if (f.type === 'kitchen_oven') ovenCount += 1;
    else if (f.type === 'kitchen_fridge') fridgeCount += 1;
    else if (f.type === 'kitchen_sink') sinkCount += 1;
    else if (f.type === 'kitchen_dishwasher') dishwasherCount += 1;
    else if (f.type === 'kitchen_prep_table') prepTableCount += 1;
    else if (f.type === 'wine_bar') barCount += 1;
    else if (f.type === 'kitchen_pass') passCount += 1;
    else if (f.type === 'register') registerCount += 1;
    else if (PAINTING_TYPES.has(f.type)) {
      paintingCount += 1;
      const isNew = !uniquePaintings.has(f.type);
      uniquePaintings.add(f.type);
      const basePop = FURNITURE_BY_TYPE[f.type]?.popularityBonus ?? 5;
      rawArtPop += isNew ? basePop : Math.round(basePop * 0.35);
    } else if (f.type === 'staff_coffee_machine') coffeeMachineCount += 1;
    else if (f.type === 'waiting_bench') waitingBenchCount += 1;
    else if (f.type === 'trash_bin') trashBinCount += 1;
    else if (f.type === 'ac_tower') acTowerCount += 1;
    else if (f.type === 'dessert_vending') vendingCount += 1;
    else if (f.type === 'aquarium_display') aquariumCount += 1;
    else if (f.type === 'jukebox') jukeboxCount += 1;
    else if (f.type === 'vintage_jukebox') {
      jukeboxCount += 1;
      extraPop += 7;
    } else if (f.type === 'espresso_machine') {
      espressoMachineCount += 1;
      extraPop += 4;
    } else if (f.type === 'brick_pizza_oven') {
      brickOvenCount += 1;
      extraPop += 6;
    } else if (f.type === 'pastry_showcase') {
      pastryShowcaseCount += 1;
      extraPop += 5;
    } else if (f.type === 'wine_cellar_rack') {
      wineRackCount += 1;
      extraPop += 4;
      extraDrinkOrder += 0.2;
    } else if (f.type === 'umbrella_stand') {
      umbrellaStandCount += 1;
      extraPop += 2;
    } else if (f.type === 'menu_chalkboard') {
      chalkboardCount += 1;
      extraPop += 4;
    } else if (f.type === 'host_podium') {
      hostPodiumCount += 1;
      extraPop += 5;
      extraVip += 0.05;
    } else if (f.type === 'coat_rack_stand') {
      coatRackCount += 1;
      extraPop += 2;
      extraPatienceSave += 0.05;
    } else if (f.type === 'neon_hk_sign') {
      neonHkCount += 1;
      extraPop += 8;
    } else if (f.type === 'paper_lantern_stand') {
      lanternCount += 1;
      extraPop += 4;
    } else if (f.type === 'koi_aquarium') {
      koiAquariumCount += 1;
      aquariumCount += 1;
      extraPop += 10;
    } else if (f.type === 'booth_sofa_4') {
      extraPop += 4;
    } else if (f.type === 'marble_bistro_2') {
      extraPop += 3;
    } else if (f.type === 'hinoki_sushi_counter') {
      extraPop += 9;
      extraTaste += 4;
    } else if (f.type === 'shoji_private_booth') {
      extraPop += 10;
      extraVip += 0.06;
    } else if (f.type === 'decor_sakura_tree') {
      extraPop += 9;
      extraPatienceSave += 0.06;
    } else if (f.type === 'decor_golden_cat') {
      extraPop += 8;
      extraTip += 0.08;
    } else if (f.type === 'decor_wine_cellar') {
      extraPop += 6;
      extraDrinkOrder += 0.12;
      extraTaste += 3;
    } else if (f.type === 'decor_fountain') {
      extraPop += 13;
      extraPatienceSave += 0.1;
    } else if (f.type === 'decor_koi_pond') {
      extraPop += 14;
      extraVip += 0.08;
      extraPatienceSave += 0.08;
    } else if (f.type === 'decor_grand_piano') {
      extraPop += 16;
      extraTip += 0.14;
      extraPatienceSave += 0.15;
    } else if (f.type === 'decor_sushi_bar') {
      extraPop += 10;
      extraTaste += 10;
    } else if (f.type === 'decor_imperial_chandelier') {
      extraPop += 14;
      extraVip += 0.08;
    } else if (f.type === 'table_teppan_4') {
      extraPop += 7;
      extraTip += 0.06;
    } else if (f.type === 'table_tatami_4') {
      extraPop += 4;
    } else if (f.type === 'table_royal_6') {
      extraPop += 6;
    } else if (f.type === 'decor_hk_neon_sign') {
      extraPop += 12;
    }
  }

  // Unlocked Kairosoft Appeal Themes add permanent restaurant popularity!
  let appealThemePop = 0;
  for (const tid of unlockedAppealThemes) {
    const def = APPEAL_THEMES_CATALOG.find((a) => a.id === tid);
    if (def) appealThemePop += def.popularityBonus;
  }

  const uniquePaintingCount = uniquePaintings.size;
  const gallerySetBonus = uniquePaintingCount >= 2 ? (uniquePaintingCount - 1) * 3 : 0;
  const artPopularityBonus = Math.min(50, rawArtPop + gallerySetBonus);
  const artVipBoost = Math.min(
    0.45,
    uniquePaintingCount * 0.06 + (uniquePaintings.has('painting_mona_lisa') ? 0.08 : 0) + extraVip
  );

  const otherPop =
    Math.min(18, aquariumCount * 10) +
    Math.min(10, jukeboxCount * 5) +
    Math.min(6, vendingCount * 3) +
    Math.min(50, extraPop) +
    appealThemePop;
  const totalPopularityBonus = Math.min(125, artPopularityBonus + otherPop);

  const patienceSaveMult = Math.max(
    0.5,
    1 - barCount * 0.18 - aquariumCount * 0.12 - jukeboxCount * 0.08 - vendingCount * 0.05 - extraPatienceSave
  );

  const totalOvenUnits = ovenCount + brickOvenCount;
  const ovenSpeedMult =
    totalOvenUnits > 0
      ? Math.min(1.45, 1 + ovenCount * 0.2 + brickOvenCount * 0.18 - Math.max(0, totalOvenUnits - 1) * 0.08)
      : 1.0;

  return {
    burnerSlots,
    ovenCount,
    ovenTasteBonus: ovenCount > 0 ? Math.min(18, 10 + (ovenCount - 1) * 4) : 0,
    ovenSpeedMult,
    fridgeCount,
    spoilageReduction: Math.min(0.85, fridgeCount * 0.35),
    freshnessTasteBonus: Math.min(18, fridgeCount * 4 + extraTaste),
    sinkCount,
    dishwasherCount,
    busSpeedMult: Math.min(2.2, 1 + sinkCount * 0.3 + dishwasherCount * 0.45),
    dirtReduction: Math.min(0.75, sinkCount * 0.25 + dishwasherCount * 0.4 + trashBinCount * 0.2),
    hygieneBonus: Math.min(36, sinkCount * 10 + dishwasherCount * 18 + trashBinCount * 8),
    prepTableCount,
    cookSpeedMult: Math.min(1.35, 1 + prepTableCount * 0.15),
    staminaSaveMult: Math.max(0.55, 1 - prepTableCount * 0.12 - coffeeMachineCount * 0.15 - acTowerCount * 0.06),
    barCount,
    drinkOrderBonus: Math.min(0.45, barCount * 0.18 + extraDrinkOrder),
    tipMult: Math.min(1.7, 1 + barCount * 0.15 + Math.min(0.12, uniquePaintingCount * 0.025) + extraTip),
    patienceSaveMult,
    passCount,
    passHoldBonusMins: passCount > 1 ? Math.min(16, (passCount - 1) * 8) : 0,
    registerCount,
    checkoutSpeedMult: registerCount > 1 ? Math.min(1.6, 1 + (registerCount - 1) * 0.25) : 1.0,
    paintingCount,
    uniquePaintingCount,
    artPopularityBonus,
    artVipBoost,
    coffeeMachineCount,
    staffRecoveryBonus: Math.min(0.9, coffeeMachineCount * 0.45),
    waitingBenchCount,
    queuePatienceSaveMult: Math.max(0.55, 1 - waitingBenchCount * 0.25),
    queueCapacityBonus: Math.min(3, waitingBenchCount),
    trashBinCount,
    acTowerCount,
    vendingCount,
    vendingBonusPerParty: Math.min(190, vendingCount * 95),
    aquariumCount,
    jukeboxCount,
    totalPopularityBonus,
    espressoMachineCount,
    brickOvenCount,
    pastryShowcaseCount,
    wineRackCount,
    umbrellaStandCount,
    chalkboardCount,
    hostPodiumCount,
    coatRackCount,
    lanternCount,
    koiAquariumCount,
    dessertOrderBonus: Math.min(0.36, pastryShowcaseCount * 0.18),
    dessertSpoilageReduction: Math.min(0.85, pastryShowcaseCount * 0.55),
    hostSpeedMult: Math.min(1.5, 1 + hostPodiumCount * 0.25),
    hostVipBonus: Math.min(12, hostPodiumCount * 6),
    rainDirtNegated: umbrellaStandCount > 0,
    chalkboardEntryBonus: Math.min(0.12, chalkboardCount * 0.06 + (umbrellaStandCount > 0 ? 0.03 : 0)),
    drinkDessertSpeedMult: Math.min(1.44, 1 + espressoMachineCount * 0.22),
    drinkDessertTasteBonus: Math.min(14, espressoMachineCount * 8),
    brickOvenTasteBonus: brickOvenCount > 0 ? Math.min(16, 10 + (brickOvenCount - 1) * 4) : 0,
    nightTrafficBonus: Math.min(0.16, neonHkCount * 0.08),
  };
}

export function calcUnitIngredientCost(
  dish: DishState,
  marketPriceIndex = 1.0,
  costReduction = 0
): number {
  const qMult = QUALITY_TIER_META[dish.qualityTier]?.costMult ?? 1.0;
  const pMult = PORTION_LEVEL_META[dish.portionLevel]?.costMult ?? 1.0;
  return Math.max(10, Math.round(dish.baseIngredientCost * qMult * pMult * marketPriceIndex * (1 - costReduction)));
}

export function getStageHourlyTrafficMult(scenario: ScenarioConfig, hour: number): number {
  return scenario.hourlyTrafficCurve?.[hour] ?? HOURLY_TRAFFIC_CURVE[hour] ?? 0.6;
}

export interface GinzaHarmonyResult {
  jpCount: number;
  westernClashCount: number;
  harmonyRatio: number;
  atmoBonusMult: number;
  tasteBonus: number;
}

export function calcGinzaItamaeHarmony(furniture: PlacedFurniture[]): GinzaHarmonyResult {
  let jpCount = 0;
  let westernClashCount = 0;
  for (const f of furniture) {
    if (
      f.type === 'table_tatami_4' ||
      f.type === 'table_teppan_4' ||
      f.type === 'decor_sushi_bar' ||
      f.type === 'hinoki_sushi_counter' ||
      f.type === 'shoji_private_booth' ||
      f.type === 'paper_lantern_stand'
    ) {
      jpCount += 1;
    } else if (
      f.type === 'table_6' ||
      f.type === 'table_royal_6' ||
      f.type === 'table_booth_4' ||
      f.type === 'table_luxury'
    ) {
      westernClashCount += 1;
    }
  }
  if (jpCount === 0) {
    return { jpCount, westernClashCount, harmonyRatio: 0, atmoBonusMult: 0, tasteBonus: 0 };
  }
  const harmonyRatio = westernClashCount === 0 ? 1 : Math.max(0.25, 1 - westernClashCount * 0.4);
  return {
    jpCount,
    westernClashCount,
    harmonyRatio,
    atmoBonusMult: Number((0.2 * harmonyRatio).toFixed(3)),
    tasteBonus: Math.round(8 * harmonyRatio),
  };
}

export function isParisArtDressActive(
  scenario: ScenarioConfig,
  furniture: PlacedFurniture[],
  ops: OperationsConfig
): boolean {
  if (scenario.id !== 'paris' || ops.uniformStyle !== 'butler') return false;
  const minPaintings = scenario.gimmick.rules.artDressMinPaintings ?? 2;
  return calcKitchenCapabilities(furniture).paintingCount >= minPaintings;
}

export function calcFairPrice(
  dish: DishState,
  starRating: number,
  scenario: ScenarioConfig,
  extraToleranceMult = 1.0
): number {
  const qFactor = 0.75 + 0.25 * (dish.qualityTier / 3);
  const pFactor = 0.8 + 0.2 * (dish.portionLevel / 3);
  const starFactor = 1 + 0.08 * starRating;
  const lvlFactor = 1 + Math.max(0, (dish.dishLevel ?? 1) - 1) * 0.12;
  return (
    Math.round(
      (dish.baseFairPrice *
        qFactor *
        pFactor *
        starFactor *
        lvlFactor *
        scenario.priceToleranceMult *
        Math.max(0.5, extraToleranceMult)) /
        5
    ) * 5
  );
}

export function getPricePerception(price: number, fairPrice: number): {
  label: string;
  tone: 'bargain' | 'fair' | 'high' | 'expensive';
  ratio: number;
} {
  const ratio = price / Math.max(1, fairPrice);
  if (ratio <= 0.88) return { label: '超值', tone: 'bargain', ratio };
  if (ratio <= 1.15) return { label: '合理', tone: 'fair', ratio };
  if (ratio <= 1.38) return { label: '偏貴', tone: 'high', ratio };
  return { label: '暴利', tone: 'expensive', ratio };
}

export function createEmptySynergyTotals(): SynergyTotals {
  return {
    cookSpeedBonus: 0,
    atmosphereMult: 0,
    atmosphereFlatBonus: 0,
    tipBonus: 0,
    luxuryBonus: 0,
    trendinessBonus: 0,
    vipEvalBonus: 0,
    patienceSave: 0,
    queuePatienceSave: 0,
    drinkOrderBonus: 0,
    dessertOrderBonus: 0,
    checkoutServeSpeedBonus: 0,
    entryProbBonus: 0,
    restroomDirtReduction: 0,
    kitchenCleanBonus: 0,
    drinkDessertPriceTolBonus: 0,
    fairPriceTolBonus: 0,
    grillTasteBonus: 0,
    jpTasteBonus: 0,
    postMealHappyBonus: 0,
    eveningTrafficBonus: 0,
    turnoverSpeedBonus: 0,
    hostSpeedBonus: 0,
    synergyTableIds: new Set<string>(),
  };
}

const SYNERGY_JP_SEATS = new Set([
  'table_tatami_4',
  'table_teppan_4',
  'decor_sushi_bar',
  'hinoki_sushi_counter',
  'shoji_private_booth',
]);
const SYNERGY_JP_NATURE = new Set(['decor_sakura_tree', 'decor_koi_pond', 'koi_aquarium', 'paper_lantern_stand']);
const SYNERGY_LUXURY_TABLES = new Set([
  'table_luxury',
  'table_royal_6',
  'table_marble_2',
  'table_booth_4',
  'marble_bistro_2',
  'shoji_private_booth',
]);
const SYNERGY_DATE_TABLES = new Set(['table_2', 'table_marble_2', 'marble_bistro_2']);
const SYNERGY_DATE_PROPS = new Set([
  'lamp_floor',
  'plant_boxwood',
  'decor_sakura_tree',
  'chandelier',
  'decor_imperial_chandelier',
  'paper_lantern_stand',
]);
const SYNERGY_JAZZ_SOURCES = new Set([
  'decor_grand_piano',
  'jukebox',
  'vintage_jukebox',
  'wine_bar',
  'decor_wine_cellar',
  'wine_cellar_rack',
]);
const SYNERGY_FOYER_LUCKY = new Set([
  'decor_golden_cat',
  'plant_boxwood',
  'decor_sakura_tree',
  'decor_fountain',
  'decor_hk_neon_sign',
  'neon_hk_sign',
]);
const SYNERGY_FRESH_PROPS = new Set([
  'plant_boxwood',
  'decor_sakura_tree',
  'decor_fountain',
  'trash_bin',
  'ac_tower',
]);
const SYNERGY_ZEN_PROPS = new Set([
  'koi_aquarium',
  'decor_koi_pond',
  'decor_sakura_tree',
  'paper_lantern_stand',
  'plant_boxwood',
]);
const SYNERGY_HOSPITALITY_PROPS = new Set(['umbrella_stand', 'menu_chalkboard', 'coat_rack_stand']);
const SYNERGY_RECEPTION_ACCENTS = new Set([
  'plant_boxwood',
  'decor_sakura_tree',
  'decor_fountain',
  'statue_antique',
  ...Array.from(PAINTING_TYPES),
]);

export function evaluateSynergyCombos(
  furniture: ReadonlyArray<PlacedFurniture>,
  unlockedPlots: ReadonlyArray<PlotId> = DEFAULT_UNLOCKED_PLOTS
): ActiveSynergyCombo[] {
  const active: ActiveSynergyCombo[] = [];
  const pushCombo = (id: SynergyComboId, ids: Iterable<string>) => {
    const def = SYNERGY_COMBO_BY_ID[id];
    const memberFurnitureIds = Array.from(new Set(ids));
    if (!def || memberFurnitureIds.length === 0) return;
    active.push({
      id: def.id,
      name: def.name,
      icon: def.icon,
      effectLabel: def.effectLabel,
      memberFurnitureIds,
      bonus: def.bonus,
    });
  };

  // 1. golden_triangle: stove/oven/brick_pizza_oven within <= 2 of BOTH fridge AND pass
  const cookers = furniture.filter(
    (f) => f.type === 'kitchen_stove' || f.type === 'kitchen_oven' || f.type === 'brick_pizza_oven'
  );
  const fridges = furniture.filter((f) => f.type === 'kitchen_fridge');
  const passes = furniture.filter((f) => f.type === 'kitchen_pass');
  if (cookers.length > 0 && fridges.length > 0 && passes.length > 0) {
    const members: string[] = [];
    for (const c of cookers) {
      const nearFridge = fridges.find((fr) => footprintManhattanDist(c, fr) <= 2);
      const nearPass = passes.find((ps) => footprintManhattanDist(c, ps) <= 2);
      if (nearFridge && nearPass) {
        members.push(c.id, nearFridge.id, nearPass.id);
      }
    }
    if (members.length > 0) pushCombo('golden_triangle', members);
  }

  // 2. sakura_tatami: sakura/koi within <= 2 of tatami/teppan/sushi_bar
  const jpNature = furniture.filter((f) => SYNERGY_JP_NATURE.has(f.type));
  const jpSeats = furniture.filter((f) => SYNERGY_JP_SEATS.has(f.type));
  if (jpNature.length > 0 && jpSeats.length > 0) {
    const members: string[] = [];
    for (const s of jpSeats) {
      for (const n of jpNature) {
        if (footprintManhattanDist(s, n) <= 2) {
          members.push(s.id, n.id);
        }
      }
    }
    if (members.length > 0) pushCombo('sakura_tatami', members);
  }

  // 3. gallery_salon: masterpiece painting within <= 2 of luxury table
  const paintings = furniture.filter((f) => PAINTING_TYPES.has(f.type));
  const luxTables = furniture.filter((f) => SYNERGY_LUXURY_TABLES.has(f.type));
  if (paintings.length > 0 && luxTables.length > 0) {
    const members: string[] = [];
    for (const t of luxTables) {
      for (const p of paintings) {
        if (footprintManhattanDist(t, p) <= 2) {
          members.push(t.id, p.id);
        }
      }
    }
    if (members.length > 0) pushCombo('gallery_salon', members);
  }

  // 4. window_date: table_2/table_marble_2/marble_bistro_2 touching exterior wall AND within <= 2 of lamp/plant
  const dateTables = furniture.filter((f) => SYNERGY_DATE_TABLES.has(f.type));
  const dateProps = furniture.filter((f) => SYNERGY_DATE_PROPS.has(f.type));
  if (dateTables.length > 0 && dateProps.length > 0) {
    const members: string[] = [];
    for (const t of dateTables) {
      if (!isAdjacentToWindowWall(t, unlockedPlots)) continue;
      const nearProp = dateProps.find((p) => footprintManhattanDist(t, p) <= 2);
      if (nearProp) {
        members.push(t.id, nearProp.id);
      }
    }
    if (members.length > 0) pushCombo('window_date', members);
  }

  // 5. jazz_lounge: piano/jukebox/wine_bar/wine_cellar within <= 2 of any dining table
  const jazzSources = furniture.filter((f) => SYNERGY_JAZZ_SOURCES.has(f.type));
  const diningTables = furniture.filter((f) => f.seats > 0);
  if (jazzSources.length > 0 && diningTables.length > 0) {
    const members: string[] = [];
    for (const j of jazzSources) {
      const nearTables = diningTables.filter((t) => footprintManhattanDist(j, t) <= 2);
      if (nearTables.length > 0) {
        members.push(j.id, ...nearTables.map((t) => t.id));
      }
    }
    if (members.length > 0) pushCombo('jazz_lounge', members);
  }

  // 6. express_lane: register within <= 3 of kitchen_pass AND <= 3 of entrance door
  const registers = furniture.filter((f) => f.type === 'register');
  if (registers.length > 0 && passes.length > 0) {
    const members: string[] = [];
    for (const r of registers) {
      if (footprintDistToDoor(r) > 3) continue;
      const nearPass = passes.find((ps) => footprintManhattanDist(r, ps) <= 3);
      if (nearPass) {
        members.push(r.id, nearPass.id);
      }
    }
    if (members.length > 0) pushCombo('express_lane', members);
  }

  // 7. lucky_foyer: golden cat / plant / sakura / fountain / neon sign within <= 3 of entrance door
  const foyerMembers = furniture
    .filter((f) => SYNERGY_FOYER_LUCKY.has(f.type) && footprintDistToDoor(f) <= 3)
    .map((f) => f.id);
  if (foyerMembers.length > 0) pushCombo('lucky_foyer', foyerMembers);

  // 8. fresh_washroom: restroom within <= 2 of plant/sakura/fountain/trash_bin/ac_tower
  const restrooms = furniture.filter((f) => f.type === 'restroom');
  const freshProps = furniture.filter((f) => SYNERGY_FRESH_PROPS.has(f.type));
  if (restrooms.length > 0 && freshProps.length > 0) {
    const members: string[] = [];
    for (const rr of restrooms) {
      const nearProp = freshProps.find((p) => footprintManhattanDist(rr, p) <= 2);
      if (nearProp) {
        members.push(rr.id, nearProp.id);
      }
    }
    if (members.length > 0) pushCombo('fresh_washroom', members);
  }

  // --- Phase 6C: 12 New Spatial Synergy Combos (Total 20) ---

  // 9. prep_workflow: kitchen_prep_table within <= 2 of stove/brick_oven AND kitchen_sink
  const preps = furniture.filter((f) => f.type === 'kitchen_prep_table');
  const sinks = furniture.filter((f) => f.type === 'kitchen_sink' || f.type === 'kitchen_dishwasher');
  if (preps.length > 0 && cookers.length > 0 && sinks.length > 0) {
    const members: string[] = [];
    for (const pr of preps) {
      const nearCook = cookers.find((c) => footprintManhattanDist(pr, c) <= 2);
      const nearSink = sinks.find((sk) => footprintManhattanDist(pr, sk) <= 2);
      if (nearCook && nearSink) {
        members.push(pr.id, nearCook.id, nearSink.id);
      }
    }
    if (members.length > 0) pushCombo('prep_workflow', members);
  }

  // 10. artisan_cafe: espresso_machine within <= 2 of pastry_showcase
  const espressos = furniture.filter((f) => f.type === 'espresso_machine');
  const pastries = furniture.filter((f) => f.type === 'pastry_showcase');
  if (espressos.length > 0 && pastries.length > 0) {
    const members: string[] = [];
    for (const es of espressos) {
      for (const ps of pastries) {
        if (footprintManhattanDist(es, ps) <= 2) members.push(es.id, ps.id);
      }
    }
    if (members.length > 0) pushCombo('artisan_cafe', members);
  }

  // 11. hearth_bistro: brick_pizza_oven within <= 3 of dining tables
  const brickOvens = furniture.filter((f) => f.type === 'brick_pizza_oven');
  if (brickOvens.length > 0 && diningTables.length > 0) {
    const members: string[] = [];
    for (const bo of brickOvens) {
      const nearTables = diningTables.filter((t) => footprintManhattanDist(bo, t) <= 3);
      if (nearTables.length > 0) {
        members.push(bo.id, ...nearTables.map((t) => t.id));
      }
    }
    if (members.length > 0) pushCombo('hearth_bistro', members);
  }

  // 12. sommelier_cellar: wine_cellar_rack within <= 2 of table_luxury or marble_bistro_2 (or table_marble_2)
  const wineRacks = furniture.filter((f) => f.type === 'wine_cellar_rack');
  const sommelierTables = furniture.filter(
    (f) => f.type === 'table_luxury' || f.type === 'marble_bistro_2' || f.type === 'table_marble_2'
  );
  if (wineRacks.length > 0 && sommelierTables.length > 0) {
    const members: string[] = [];
    for (const wr of wineRacks) {
      for (const t of sommelierTables) {
        if (footprintManhattanDist(wr, t) <= 2) members.push(wr.id, t.id);
      }
    }
    if (members.length > 0) pushCombo('sommelier_cellar', members);
  }

  // 13. edomae_itamae: hinoki_sushi_counter within <= 2 of paper_lantern_stand or decor_sakura_tree
  const sushiCounters = furniture.filter((f) => f.type === 'hinoki_sushi_counter');
  const edomaeProps = furniture.filter(
    (f) => f.type === 'paper_lantern_stand' || f.type === 'decor_sakura_tree'
  );
  if (sushiCounters.length > 0 && edomaeProps.length > 0) {
    const members: string[] = [];
    for (const sc of sushiCounters) {
      for (const ep of edomaeProps) {
        if (footprintManhattanDist(sc, ep) <= 2) members.push(sc.id, ep.id);
      }
    }
    if (members.length > 0) pushCombo('edomae_itamae', members);
  }

  // 14. zen_private_suite: shoji_private_booth within <= 2 of koi_aquarium / koi_pond / lantern / sakura / plant
  const shojiBooths = furniture.filter((f) => f.type === 'shoji_private_booth');
  const zenProps = furniture.filter((f) => SYNERGY_ZEN_PROPS.has(f.type));
  if (shojiBooths.length > 0 && zenProps.length > 0) {
    const members: string[] = [];
    for (const sb of shojiBooths) {
      for (const zp of zenProps) {
        if (footprintManhattanDist(sb, zp) <= 2) members.push(sb.id, zp.id);
      }
    }
    if (members.length > 0) pushCombo('zen_private_suite', members);
  }

  // 15. retro_diner_booth: booth_sofa_4 within <= 2 of vintage_jukebox (or jukebox)
  const retroBooths = furniture.filter((f) => f.type === 'booth_sofa_4');
  const retroJukes = furniture.filter((f) => f.type === 'vintage_jukebox' || f.type === 'jukebox');
  if (retroBooths.length > 0 && retroJukes.length > 0) {
    const members: string[] = [];
    for (const rb of retroBooths) {
      for (const rj of retroJukes) {
        if (footprintManhattanDist(rb, rj) <= 2) members.push(rb.id, rj.id);
      }
    }
    if (members.length > 0) pushCombo('retro_diner_booth', members);
  }

  // 16. hk_neon_noodle: neon_hk_sign (or decor_hk_neon_sign) within <= 2 of booth_sofa_4 or table_4
  const hkNeons = furniture.filter((f) => f.type === 'neon_hk_sign' || f.type === 'decor_hk_neon_sign');
  const hkTables = furniture.filter((f) => f.type === 'booth_sofa_4' || f.type === 'table_4');
  if (hkNeons.length > 0 && hkTables.length > 0) {
    const members: string[] = [];
    for (const hn of hkNeons) {
      for (const ht of hkTables) {
        if (footprintManhattanDist(hn, ht) <= 2) members.push(hn.id, ht.id);
      }
    }
    if (members.length > 0) pushCombo('hk_neon_noodle', members);
  }

  // 17. parisian_terrace: marble_bistro_2 touching exterior window wall AND within <= 2 of painting or lamp
  const marbleBistros = furniture.filter((f) => f.type === 'marble_bistro_2');
  const parisProps = furniture.filter(
    (f) => PAINTING_TYPES.has(f.type) || f.type === 'lamp_floor' || f.type === 'chandelier'
  );
  if (marbleBistros.length > 0 && parisProps.length > 0) {
    const members: string[] = [];
    for (const mb of marbleBistros) {
      if (!isAdjacentToWindowWall(mb, unlockedPlots)) continue;
      const nearProp = parisProps.find((p) => footprintManhattanDist(mb, p) <= 2);
      if (nearProp) members.push(mb.id, nearProp.id);
    }
    if (members.length > 0) pushCombo('parisian_terrace', members);
  }

  // 18. warm_hospitality: waiting_bench near entrance (<= 4) AND within <= 2 of umbrella_stand / menu_chalkboard / coat_rack_stand
  const benches = furniture.filter((f) => f.type === 'waiting_bench');
  const hospProps = furniture.filter((f) => SYNERGY_HOSPITALITY_PROPS.has(f.type));
  if (benches.length > 0 && hospProps.length > 0) {
    const members: string[] = [];
    for (const wb of benches) {
      if (footprintDistToDoor(wb) > 4) continue;
      const nearProp = hospProps.find((hp) => footprintManhattanDist(wb, hp) <= 2);
      if (nearProp) members.push(wb.id, nearProp.id);
    }
    if (members.length > 0) pushCombo('warm_hospitality', members);
  }

  // 19. vip_reception: host_podium within <= 2 of register AND plant/art
  const podiums = furniture.filter((f) => f.type === 'host_podium');
  const recAccents = furniture.filter((f) => SYNERGY_RECEPTION_ACCENTS.has(f.type));
  if (podiums.length > 0 && registers.length > 0 && recAccents.length > 0) {
    const members: string[] = [];
    for (const pd of podiums) {
      const nearReg = registers.find((r) => footprintManhattanDist(pd, r) <= 2);
      const nearAcc = recAccents.find((a) => footprintManhattanDist(pd, a) <= 2);
      if (nearReg && nearAcc) members.push(pd.id, nearReg.id, nearAcc.id);
    }
    if (members.length > 0) pushCombo('vip_reception', members);
  }

  // 20. aquatic_tranquility: koi_aquarium within <= 2 of at least 2 dining tables
  const koiTanks = furniture.filter((f) => f.type === 'koi_aquarium');
  if (koiTanks.length > 0 && diningTables.length >= 2) {
    const members: string[] = [];
    for (const kt of koiTanks) {
      const nearTables = diningTables.filter((t) => footprintManhattanDist(kt, t) <= 2);
      if (nearTables.length >= 2) {
        members.push(kt.id, ...nearTables.map((t) => t.id));
      }
    }
    if (members.length > 0) pushCombo('aquatic_tranquility', members);
  }

  return active;
}

export function aggregateSynergyTotals(
  activeSynergies: ReadonlyArray<ActiveSynergyCombo>,
  furniture: ReadonlyArray<PlacedFurniture>
): SynergyTotals {
  const totals = createEmptySynergyTotals();
  const tableIdSet = new Set(furniture.filter((f) => f.seats > 0).map((f) => f.id));
  for (const combo of activeSynergies) {
    const b = combo.bonus;
    totals.cookSpeedBonus += b.cookSpeedBonus ?? 0;
    totals.atmosphereMult += b.atmosphereMult ?? 0;
    totals.atmosphereFlatBonus += b.atmosphereFlatBonus ?? 0;
    totals.tipBonus += b.tipBonus ?? 0;
    totals.luxuryBonus += b.luxuryBonus ?? 0;
    totals.trendinessBonus += b.trendinessBonus ?? 0;
    totals.vipEvalBonus += b.vipEvalBonus ?? 0;
    totals.patienceSave += b.patienceSave ?? 0;
    totals.queuePatienceSave += b.queuePatienceSave ?? 0;
    totals.drinkOrderBonus += b.drinkOrderBonus ?? 0;
    totals.dessertOrderBonus += b.dessertOrderBonus ?? 0;
    totals.checkoutServeSpeedBonus += b.checkoutServeSpeedBonus ?? 0;
    totals.entryProbBonus += b.entryProbBonus ?? 0;
    totals.restroomDirtReduction += b.restroomDirtReduction ?? 0;
    totals.kitchenCleanBonus += b.kitchenCleanBonus ?? 0;
    totals.drinkDessertPriceTolBonus += b.drinkDessertPriceTolBonus ?? 0;
    totals.fairPriceTolBonus += b.fairPriceTolBonus ?? 0;
    totals.grillTasteBonus += b.grillTasteBonus ?? 0;
    totals.jpTasteBonus += b.jpTasteBonus ?? 0;
    totals.postMealHappyBonus += b.postMealHappyBonus ?? 0;
    totals.eveningTrafficBonus += b.eveningTrafficBonus ?? 0;
    totals.turnoverSpeedBonus += b.turnoverSpeedBonus ?? 0;
    totals.hostSpeedBonus += b.hostSpeedBonus ?? 0;
    for (const fid of combo.memberFurnitureIds) {
      if (tableIdSet.has(fid)) totals.synergyTableIds.add(fid);
    }
  }
  // Balanced synergy caps so smart layout shines without trivializing 5-star endgame
  totals.cookSpeedBonus = Math.min(0.32, totals.cookSpeedBonus);
  totals.atmosphereMult = Math.min(0.35, totals.atmosphereMult);
  totals.atmosphereFlatBonus = Math.min(32, totals.atmosphereFlatBonus);
  totals.tipBonus = Math.min(0.3, totals.tipBonus);
  totals.luxuryBonus = Math.min(36, totals.luxuryBonus);
  totals.trendinessBonus = Math.min(28, totals.trendinessBonus);
  totals.vipEvalBonus = Math.min(22, totals.vipEvalBonus);
  totals.patienceSave = Math.min(0.42, totals.patienceSave);
  totals.queuePatienceSave = Math.min(0.35, totals.queuePatienceSave);
  totals.drinkOrderBonus = Math.min(0.38, totals.drinkOrderBonus);
  totals.dessertOrderBonus = Math.min(0.25, totals.dessertOrderBonus);
  totals.checkoutServeSpeedBonus = Math.min(0.22, totals.checkoutServeSpeedBonus);
  totals.entryProbBonus = Math.min(0.14, totals.entryProbBonus);
  totals.restroomDirtReduction = Math.min(0.45, totals.restroomDirtReduction);
  totals.kitchenCleanBonus = Math.min(18, totals.kitchenCleanBonus);
  totals.drinkDessertPriceTolBonus = Math.min(0.16, totals.drinkDessertPriceTolBonus);
  totals.fairPriceTolBonus = Math.min(0.14, totals.fairPriceTolBonus);
  totals.grillTasteBonus = Math.min(12, totals.grillTasteBonus);
  totals.jpTasteBonus = Math.min(14, totals.jpTasteBonus);
  totals.postMealHappyBonus = Math.min(14, totals.postMealHappyBonus);
  totals.eveningTrafficBonus = Math.min(0.14, totals.eveningTrafficBonus);
  totals.turnoverSpeedBonus = Math.min(0.18, totals.turnoverSpeedBonus);
  totals.hostSpeedBonus = Math.min(0.3, totals.hostSpeedBonus);
  return totals;
}

export function previewPlacementSynergies(
  furniture: ReadonlyArray<PlacedFurniture>,
  candidate: PlacedFurniture,
  ignoreId: string | undefined,
  unlockedPlots: ReadonlyArray<PlotId> = DEFAULT_UNLOCKED_PLOTS
): {
  newlyActivated: ActiveSynergyCombo[];
  involvedCombos: ActiveSynergyCombo[];
  partnerFurnitureIds: string[];
} {
  const baseList = ignoreId ? furniture.filter((f) => f.id !== ignoreId) : furniture;
  const beforeIds = new Set(evaluateSynergyCombos(baseList, unlockedPlots).map((c) => c.id));
  const afterCombos = evaluateSynergyCombos([...baseList, candidate], unlockedPlots);
  const involvedCombos = afterCombos.filter((c) => c.memberFurnitureIds.includes(candidate.id));
  const newlyActivated = involvedCombos.filter((c) => !beforeIds.has(c.id));
  const partners = new Set<string>();
  for (const c of involvedCombos) {
    for (const mid of c.memberFurnitureIds) {
      if (mid !== candidate.id) partners.add(mid);
    }
  }
  return {
    newlyActivated,
    involvedCombos,
    partnerFurnitureIds: Array.from(partners),
  };
}

export function calcDecorMetrics(
  furniture: PlacedFurniture[],
  surfaces: SurfaceTheme,
  ops: OperationsConfig,
  floorDirt: number,
  restroomDirt: number,
  unlockedAppealThemes: ReadonlyArray<string> = [],
  scenario?: ScenarioConfig,
  synergyTotals?: SynergyTotals
): DecorMetrics {
  const floorBase =
    surfaces.floorStyle === 'checker'
      ? { lux: 38, trend: 34, atmo: 10 }
      : surfaces.floorStyle === 'tatami_hinoki'
        ? { lux: 34, trend: 32, atmo: 16 }
        : surfaces.floorStyle === 'parquet'
          ? { lux: 26, trend: 28, atmo: 12 }
          : { lux: 20, trend: 30, atmo: 8 };
  const wallBase =
    surfaces.wallStyle === 'paris_cream'
      ? { lux: 34, trend: 28, atmo: 12 }
      : surfaces.wallStyle === 'kyoto_shoji'
        ? { lux: 32, trend: 32, atmo: 16 }
        : surfaces.wallStyle === 'brick_walnut'
          ? { lux: 26, trend: 36, atmo: 11 }
          : { lux: 22, trend: 24, atmo: 10 };
  const clothBase =
    surfaces.tableclothStyle === 'burgundy'
      ? { lux: 16, trend: 8, atmo: 8 }
      : surfaces.tableclothStyle === 'ivory'
        ? { lux: 12, trend: 10, atmo: 6 }
        : { lux: 6, trend: 12, atmo: 7 };

  const seats = furniture.reduce((acc, f) => acc + f.seats, 0);
  const burnerSlots = furniture.reduce((acc, f) => acc + f.burnerSlots, 0);
  const sumLux = furniture.reduce((acc, f) => acc + f.luxury, 0);
  const sumTrend = furniture.reduce((acc, f) => acc + f.trendiness, 0);
  const sumAtmo = furniture.reduce((acc, f) => acc + f.atmosphere, 0);
  const kitchen = calcKitchenCapabilities(furniture, unlockedAppealThemes);

  let themeLux = 0;
  let themeAtmo = 0;
  for (const tid of unlockedAppealThemes) {
    const def = APPEAL_THEMES_CATALOG.find((a) => a.id === tid);
    if (def) {
      themeLux += def.luxuryBonus;
      themeAtmo += def.atmosphereBonus;
    }
  }

  const uniformBonus =
    ops.uniformStyle === 'butler'
      ? { lux: 12, trend: -3, atmo: 5 }
      : ops.uniformStyle === 'vest'
        ? { lux: 6, trend: 4, atmo: 5 }
        : { lux: 0, trend: 5, atmo: 2 };

  const acBonus = (ops.acTemp === 'COMFORT' ? 8 : ops.acTemp === 'NORMAL' ? 2 : -12) + Math.min(14, kitchen.acTowerCount * 6);
  const bgmBonus = ops.bgmStyle === 'AUTO' ? 6 : 4;

  const luxury = clamp(
    Math.round(
      (floorBase.lux + wallBase.lux) * 0.5 +
        clothBase.lux +
        sumLux * 0.25 +
        uniformBonus.lux +
        themeLux +
        (synergyTotals?.luxuryBonus ?? 0)
    ),
    0,
    100
  );
  const trendiness = clamp(
    Math.round(
      (floorBase.trend + wallBase.trend) * 0.5 +
        clothBase.trend +
        sumTrend * 0.24 +
        uniformBonus.trend +
        (synergyTotals?.trendinessBonus ?? 0)
    ),
    0,
    100
  );
  let atmosphere = clamp(
    Math.round(
      floorBase.atmo +
        wallBase.atmo +
        clothBase.atmo +
        sumAtmo * 0.24 +
        uniformBonus.atmo +
        acBonus +
        bgmBonus +
        themeAtmo +
        (synergyTotals?.atmosphereFlatBonus ?? 0)
    ),
    0,
    100
  );
  if (scenario?.id === 'kyoto_jp') {
    const harmony = calcGinzaItamaeHarmony(furniture);
    if (harmony.atmoBonusMult > 0) {
      atmosphere = clamp(Math.round(atmosphere * (1 + harmony.atmoBonusMult)), 0, 100);
    }
  }
  if (synergyTotals && synergyTotals.atmosphereMult > 0) {
    atmosphere = clamp(Math.round(atmosphere * (1 + synergyTotals.atmosphereMult)), 0, 100);
  }

  const dirtyTableCount = furniture.filter((f) => f.seats > 0 && f.isDirty).length;
  const cleanliness = clamp(
    Math.round(
      100 +
        (kitchen.hygieneBonus + (synergyTotals?.kitchenCleanBonus ?? 0)) * 0.45 -
        floorDirt * 0.65 -
        restroomDirt * 0.25 -
        dirtyTableCount * 6
    ),
    0,
    100
  );

  return { luxury, trendiness, atmosphere, cleanliness, seats, burnerSlots };
}

export interface EntryEvalContext {
  starRating: number;
  fame: number;
  avgCustomerRating: number;
  adEntryBonus: number;
  stageEntryBonus?: number;
  synergyEntryBonus?: number;
  popularityBonus?: number;
  queueCapacityBonus?: number;
  decor: DecorMetrics;
  weightedMenuPrice: number;
  menuVarietyCount: number;
  hasCompatibleSeat: boolean;
  waitQueueLength: number;
  minutesUntilClose: number;
  acceptingGuests: boolean;
}

export function calcEntryProbability(archetype: CustomerArchetype, ctx: EntryEvalContext): number {
  if (!ctx.acceptingGuests || ctx.minutesUntilClose < 18) return 0;
  if (ctx.menuVarietyCount === 0) return 0;

  const effFame = clamp(ctx.fame + (ctx.popularityBonus ?? 0) * 0.85, 0, 120);
  const fameFactor = 0.2 + 0.26 * (effFame / 100) + 0.04 * ctx.starRating;
  const ratingMod = clamp((ctx.avgCustomerRating - 180) / 260, -0.22, 0.38);

  // Authentic Bistro mechanic: Luxury fit band (+/- 18), too fancy intimidates students!
  const luxDiff = Math.abs(ctx.decor.luxury - archetype.idealLuxury);
  const luxFit = 1.0 - clamp((luxDiff - 18) / 85, 0, 0.52);
  const trendFit = 0.88 + 0.22 * clamp(ctx.decor.trendiness / Math.max(20, archetype.idealTrendiness), 0, 1.2);
  const atmoFactor = 0.84 + 0.32 * (ctx.decor.atmosphere / 100);
  const decorMult = luxFit * trendFit * atmoFactor;

  const priceRatio = ctx.weightedMenuPrice / Math.max(1, archetype.targetSpendPerPerson);
  const priceMult =
    priceRatio <= 1.0
      ? 1.0 + 0.18 * (1.0 - priceRatio)
      : Math.exp(-2.4 * Math.pow(priceRatio - 1.0, 1.5));

  const varietyMult = 0.78 + 0.22 * Math.min(1, ctx.menuVarietyCount / 5);
  const cleanMult =
    ctx.decor.cleanliness >= 50
      ? 1.0 + 0.08 * ((ctx.decor.cleanliness - 50) / 50)
      : 0.45 + 0.55 * (ctx.decor.cleanliness / 50);

  let seatMult = 1.0;
  const maxQueueTol = archetype.maxQueueTolerance + (ctx.queueCapacityBonus ?? 0);
  if (!ctx.hasCompatibleSeat) {
    if (ctx.waitQueueLength >= maxQueueTol) return 0;
    seatMult = Math.max(0.22, 0.72 - 0.16 * ctx.waitQueueLength);
  }

  const popEntryBoost = Math.min(0.18, (ctx.popularityBonus ?? 0) * 0.003);
  const raw =
    (fameFactor * (1 + ratingMod) +
      ctx.adEntryBonus +
      (ctx.stageEntryBonus ?? 0) +
      (ctx.synergyEntryBonus ?? 0) +
      popEntryBoost) *
    decorMult *
    priceMult *
    varietyMult *
    cleanMult *
    seatMult;
  return clamp(raw, 0.04, 0.94);
}

export function calcDishTasteScore(
  dish: DishState,
  chef: StaffMember | undefined,
  archetype: CustomerArchetype,
  passWaitMins: number,
  rng: () => number,
  equipmentTasteBonus = 0,
  passHoldBonusMins = 0,
  ownedEquipment: ReadonlyArray<OwnedEquipment> = []
): number {
  const qBonus = QUALITY_TIER_META[dish.qualityTier]?.tasteBonus ?? 0;

  // Cook-time sweet spot prevents the classic 0-cook-time exploit!
  const cookTimeRatio = dish.configuredCookTime / Math.max(1, dish.idealCookTime);
  const cookTimeMod =
    cookTimeRatio < 0.75
      ? (-36 * (0.75 - cookTimeRatio)) / 0.75
      : cookTimeRatio > 1.35
        ? -12 * Math.min(1, cookTimeRatio - 1.35)
        : 6 * (1 - Math.abs(cookTimeRatio - 1.0) / 0.35);

  const flavorError =
    Math.abs(dish.richness - archetype.prefRichness) +
    Math.abs(dish.oiliness - archetype.prefOiliness) +
    Math.abs(dish.spice - archetype.prefSpice) * 1.15 +
    Math.abs(dish.portionLevel - archetype.prefPortion) * 0.7;
  const flavorFit = 20 - flavorError * 3.4;

  const effStats = chef ? getEffectiveStaffStats(chef, ownedEquipment) : null;
  const mods = chef ? getStaffTraitModifiers(chef, ownedEquipment) : null;
  const tech = effStats ? effStats.technique : 45;
  const passion = effStats ? effStats.passion : 45;
  const flair = effStats ? effStats.flair : 40;
  const isGrillOrHotForStab =
    dish.category === 'GRILL_FRIED' || dish.category === 'PASTA_RICE' || dish.category === 'DREAM';
  const stability = effStats
    ? clamp(
        effStats.stability + (mods?.stabilityBonus ?? 0) + (isGrillOrHotForStab ? (mods?.grillStabilityBonus ?? 0) : 0),
        1,
        100
      )
    : 55;
  const exhaustionPenalty = chef && chef.stamina < 25 ? -10 : 0;

  const specMod = chef
    ? chef.weakCategory === dish.category
      ? -18
      : chef.specialtyCategory === dish.category
        ? 8
        : 0
    : 0;
  const rawVariance = (rng() * 2 - 1) * ((100 - stability) * 0.25);
  const variance = mods?.noNegativeVariance ? Math.max(0, rawVariance) : rawVariance;
  const chefContrib = 0.45 * tech + 0.12 * passion + 0.1 * flair + specMod + exhaustionPenalty + variance;

  let traitTaste = 0;
  if (mods) {
    const isHotOrGrill =
      dish.category === 'GRILL_FRIED' ||
      dish.category === 'PASTA_RICE' ||
      dish.category === 'SOUP_SALAD' ||
      dish.category === 'DREAM';
    const isJapanese = dish.category === 'JAPANESE' || dish.cuisine === 'japanese';
    const isWesternDream =
      dish.category === 'GRILL_FRIED' || dish.category === 'PASTA_RICE' || dish.category === 'DREAM';
    traitTaste =
      mods.tasteBonus +
      (isHotOrGrill ? mods.grillTasteBonus : 0) +
      (isJapanese ? mods.jpTasteBonus : 0) +
      (isWesternDream ? mods.westernDreamTasteBonus : 0);
  }

  const masteryBonus = Math.min(8, Math.floor(dish.masteryXp / 5));
  const levelBonus = Math.max(0, (dish.dishLevel ?? 1) - 1) * 5;
  const passDecay = Math.max(0, (passWaitMins - (14 + passHoldBonusMins)) * 0.8);

  let rawScore =
    24 +
    dish.baseAppeal * 0.24 +
    qBonus +
    cookTimeMod +
    flavorFit +
    chefContrib * 0.46 +
    masteryBonus +
    levelBonus +
    equipmentTasteBonus +
    traitTaste -
    passDecay;

  if (chef?.archetype === 'quirky') {
    if (chef.specialtyCategory === dish.category) rawScore *= 1.28;
    else if (chef.weakCategory === dish.category) rawScore *= 0.75;
  }

  return clamp(Math.round(rawScore), 5, 100);
}

export interface MealEvalInput {
  avgDishTasteScore: number;
  priceValueScore: number;
  minPatienceRatio: number;
  avgWaiterCharm: number;
  serviceScoreBonus?: number;
  decorFitScore: number;
  hygieneScore: number;
  pairedDrinkBonus: boolean;
  dreamDishBonus: boolean;
  sawDirtyTable: boolean;
  sawDirtyRestroom: boolean;
  waiterExhausted: boolean;
}

export function calcCustomerEvaluation(meal: MealEvalInput): number {
  const taste = clamp(meal.avgDishTasteScore, 0, 100);
  const value = clamp(meal.priceValueScore, 0, 100);
  const service = clamp(
    0.55 * meal.minPatienceRatio * 100 + 0.45 * meal.avgWaiterCharm + (meal.serviceScoreBonus ?? 0),
    0,
    100
  );
  const decor = clamp(meal.decorFitScore, 0, 100);
  const hygiene = clamp(meal.hygieneScore, 0, 100);

  const weighted = 0.35 * taste + 0.2 * value + 0.2 * service + 0.15 * decor + 0.1 * hygiene;
  let score = weighted * 3.75 + (meal.pairedDrinkBonus ? 18 : 0) + (meal.dreamDishBonus ? 30 : 0);
  if (meal.sawDirtyTable) score -= 28;
  if (meal.sawDirtyRestroom) score -= 22;
  if (meal.waiterExhausted) score -= 14;
  return clamp(Math.round(score), 20, 500);
}

export function calcFairDailyWage(member: StaffMember): number {
  if (member.role === 'chef') {
    const avg =
      (member.stats.technique + member.stats.mobility + member.stats.stability + member.stats.passion) / 4;
    return Math.round(140 + avg * 8.2);
  }
  const avg = (member.stats.mobility + member.stats.observation + member.stats.charm) / 3;
  return Math.round(95 + avg * 3.2);
}

export function isStaffOverTalentCap(member: StaffMember): boolean {
  const cap = member.stats.talent;
  if (member.role === 'chef') {
    return member.stats.technique >= cap;
  }
  return Math.max(member.stats.mobility, member.stats.charm) >= cap;
}

export function calcStaffTrainingCost(
  trainCount = 0,
  overTalentCap = false
): { cashCost: number; cpCost: number } {
  const count = Math.max(0, Math.floor(trainCount));
  const baseCash = Math.round((2200 * Math.pow(1.42, count)) / 100) * 100;
  const cashCost = overTalentCap ? Math.round((baseCash * 1.8) / 100) * 100 : baseCash;
  const cpCost = count >= 2 ? (count - 1) * 5 : 0;
  return { cashCost, cpCost };
}

export function calcMagazineRank(
  avgEval: number,
  fame: number,
  rollingGuests: number,
  decor: DecorMetrics
): number {
  const decorAvg = (decor.luxury + decor.trendiness + decor.atmosphere) / 3;
  const score = 0.4 * avgEval + 0.3 * fame * 2.8 + 0.2 * Math.min(300, rollingGuests * 0.45) + 0.1 * decorAvg * 2.5;
  // ~100 score -> #45, ~180 -> #20, ~250 -> #6, ~290+ -> #1
  const rank = Math.round(52 - (score - 80) * 0.24);
  return clamp(rank, 1, 50);
}

export interface StarRequirementCheck {
  targetStar: number;
  label: string;
  current: number;
  required: number;
  met: boolean;
}

export function getNextStarRequirements(params: {
  starRating: number;
  cumulativeGuests: number;
  rolling28Guests: number;
  avgEvaluation: number;
  lastMonthProfit: number;
  lastMonthRevenue: number;
  magazineRank: number;
  fame: number;
  avgChefTech: number;
  avgStaffMorale: number;
  cleanliness: number;
  hasSecurity: boolean;
  loanBalance: number;
}): { nextStar: number; checks: StarRequirementCheck[]; allMet: boolean } {
  const next = Math.min(5, params.starRating + 1);
  if (params.starRating >= 5) {
    return { nextStar: 5, checks: [], allMet: false };
  }
  const checks: StarRequirementCheck[] = [];
  if (next === 1) {
    checks.push(
      { targetStar: 1, label: '累積來客數', current: params.cumulativeGuests, required: 40, met: params.cumulativeGuests >= 40 },
      { targetStar: 1, label: '客人平均評價', current: params.avgEvaluation, required: 200, met: params.avgEvaluation >= 200 },
      { targetStar: 1, label: '環境清潔度', current: params.cleanliness, required: 60, met: params.cleanliness >= 60 }
    );
  } else if (next === 2) {
    checks.push(
      { targetStar: 2, label: '累積來客數', current: params.cumulativeGuests, required: 150, met: params.cumulativeGuests >= 150 },
      { targetStar: 2, label: '客人平均評價', current: params.avgEvaluation, required: 215, met: params.avgEvaluation >= 215 },
      { targetStar: 2, label: '雜誌排行名次', current: params.magazineRank, required: 25, met: params.magazineRank <= 25 },
      { targetStar: 2, label: '員工平均士氣', current: params.avgStaffMorale, required: 55, met: params.avgStaffMorale >= 55 }
    );
  } else if (next === 3) {
    checks.push(
      { targetStar: 3, label: '累積來客數', current: params.cumulativeGuests, required: 380, met: params.cumulativeGuests >= 380 },
      { targetStar: 3, label: '客人平均評價', current: params.avgEvaluation, required: 230, met: params.avgEvaluation >= 230 },
      { targetStar: 3, label: '雜誌排行名次', current: params.magazineRank, required: 12, met: params.magazineRank <= 12 },
      { targetStar: 3, label: '主廚平均技術', current: params.avgChefTech, required: 58, met: params.avgChefTech >= 58 },
      { targetStar: 3, label: '安全防護設備', current: params.hasSecurity ? 1 : 0, required: 1, met: params.hasSecurity }
    );
  } else if (next === 4) {
    checks.push(
      { targetStar: 4, label: '累積來客數', current: params.cumulativeGuests, required: 750, met: params.cumulativeGuests >= 750 },
      { targetStar: 4, label: '客人平均評價', current: params.avgEvaluation, required: 245, met: params.avgEvaluation >= 245 },
      { targetStar: 4, label: '餐廳知名度', current: Math.round(params.fame), required: 60, met: params.fame >= 60 },
      { targetStar: 4, label: '雜誌排行名次', current: params.magazineRank, required: 5, met: params.magazineRank <= 5 },
      { targetStar: 4, label: '無未償融資', current: params.loanBalance, required: 0, met: params.loanBalance <= 0 }
    );
  } else {
    checks.push(
      { targetStar: 5, label: '累積來客數', current: params.cumulativeGuests, required: 1400, met: params.cumulativeGuests >= 1400 },
      { targetStar: 5, label: '客人平均評價', current: params.avgEvaluation, required: 265, met: params.avgEvaluation >= 265 },
      { targetStar: 5, label: '餐廳知名度', current: Math.round(params.fame), required: 82, met: params.fame >= 82 },
      { targetStar: 5, label: '雜誌排行冠軍', current: params.magazineRank, required: 1, met: params.magazineRank === 1 },
      { targetStar: 5, label: '無未償融資', current: params.loanBalance, required: 0, met: params.loanBalance <= 0 }
    );
  }
  return { nextStar: next, checks, allMet: checks.every((c) => c.met) };
}
