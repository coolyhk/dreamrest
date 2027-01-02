import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { SHOWCASE_ART } from '../../art/showcaseAssets';
import { MASTERPIECE_TYPES } from '../../art/textures/masterpiecePaintings';
import { LightingRig } from '../../engine/LightingRig';
import { FurnitureFactory } from '../../scene/FurnitureFactory';
import { BistroSimulation } from '../BistroSimulation';
import {
  CUSTOMER_ARCHETYPES,
  FURNITURE_CATALOG,
  SCENARIO_LIST,
  SCENARIOS,
  STAFF_CATALOG,
  SYNERGY_COMBO_CATALOG,
  isMasterpiecePainting,
} from '../catalogs';
import {
  CHEF_AVATARS,
  CONSUMABLE_CATALOG,
  EQUIPMENT_CATALOG,
  STAFF_TRAIT_BY_ID,
  WAITER_AVATARS,
  generateRandomCandidatePool,
} from '../expansionCatalogs';
import {
  calcDecorMetrics,
  calcDishTasteScore,
  calcEntryProbability,
  calcFairDailyWage,
  calcFairPrice,
  calcGinzaItamaeHarmony,
  calcKitchenCapabilities,
  calcStaffTrainingCost,
  calcUnitIngredientCost,
  calcWaiterEffectiveCharm,
  evaluateSynergyCombos,
  getStaffTraitModifiers,
  getStageHourlyTrafficMult,
  getTimeOfDaySpeedMult,
  isParisArtDressActive,
  isStaffOverTalentCap,
  previewPlacementSynergies,
} from '../formulas';
import { CURRENT_SAVE_VERSION, META_UNLOCKS_KEY, loadMetaUnlocks, migrateSaveState } from '../saveStorage';
import { RANDOM_DAILY_EVENTS } from '../storyCatalog';
import type { FurnitureType, PlacedFurniture } from '../types';
import {
  buildBlockedGrid,
  canPlaceFurniture,
  findFurnitureSideTile,
  findPath,
  getFurnitureWorldCenter,
  getSeatWorldPositions,
  GRID_H,
  GRID_W,
  PLOT_BY_ID,
  validateLayoutReachability,
  worldToTile,
} from '../gridMath';

describe('Dream Bistro Simulation Core', () => {
  it('validates starter layout reachability and detects blocked layouts', () => {
    const sim = new BistroSimulation('newyork', 'Paradise', 'standard', false);
    const res = validateLayoutReachability(sim.furniture);
    expect(res.ok).toBe(true);

    const blocked = buildBlockedGrid(sim.furniture);
    const path = findPath(blocked, { tx: 4, tz: 11 }, { tx: 8, tz: 8 });
    expect(path.length).toBeGreaterThan(0);

    // Placing furniture directly on entrance must fail
    const badPlace = sim.placeFurniture('table_2', 4, 11, 0);
    expect(badPlace.ok).toBe(false);
  });

  it('models luxury fit & price elasticity in entry probability', () => {
    const student = CUSTOMER_ARCHETYPES.STUDENT;
    const wealthy = CUSTOMER_ARCHETYPES.WEALTHY_DINER;
    const baseCtx = {
      starRating: 2,
      fame: 40,
      avgCustomerRating: 225,
      adEntryBonus: 0,
      menuVarietyCount: 5,
      hasCompatibleSeat: true,
      waitQueueLength: 0,
      minutesUntilClose: 180,
      acceptingGuests: true,
    };
    const lowLux = { luxury: 24, trendiness: 48, atmosphere: 60, cleanliness: 90, seats: 24, burnerSlots: 4 };
    const highLux = { luxury: 90, trendiness: 68, atmosphere: 75, cleanliness: 95, seats: 24, burnerSlots: 4 };

    const studentBudget = calcEntryProbability(student, { ...baseCtx, decor: lowLux, weightedMenuPrice: 220 });
    const studentExpensiveFancy = calcEntryProbability(student, { ...baseCtx, decor: highLux, weightedMenuPrice: 520 });
    expect(studentBudget).toBeGreaterThan(studentExpensiveFancy * 2);

    const wealthyFancy = calcEntryProbability(wealthy, { ...baseCtx, decor: highLux, weightedMenuPrice: 700 });
    const wealthyCheap = calcEntryProbability(wealthy, { ...baseCtx, decor: lowLux, weightedMenuPrice: 700 });
    expect(wealthyFancy).toBeGreaterThan(wealthyCheap);
  });

  it('penalizes rushed cook time (<0.75 * ideal) and rewards quality tier & specialty', () => {
    const sim = new BistroSimulation('tokyo');
    const omurice = sim.dishes.find((d) => d.id === 'omurice')!;
    const chef = sim.staff.find((s) => s.id === 'chef_kobayashi')!; // specialty: PASTA_RICE
    const arch = CUSTOMER_ARCHETYPES.OFFICE_WORKER;

    const normal = calcDishTasteScore(
      { ...omurice, configuredCookTime: omurice.idealCookTime, qualityTier: 3 },
      chef,
      arch,
      0,
      () => 0.5
    );
    const rushed = calcDishTasteScore(
      { ...omurice, configuredCookTime: 1, qualityTier: 3 },
      chef,
      arch,
      0,
      () => 0.5
    );
    const premium = calcDishTasteScore(
      { ...omurice, configuredCookTime: omurice.idealCookTime, qualityTier: 5 },
      chef,
      arch,
      0,
      () => 0.5
    );
    expect(normal).toBeGreaterThan(rushed + 15);
    expect(premium).toBeGreaterThan(normal + 10);
  });

  it('computes sensible fair prices & decor metrics', () => {
    const sim = new BistroSimulation('paris');
    const decor = calcDecorMetrics(sim.furniture, sim.surfaces, sim.operations, 0, 0);
    expect(decor.seats).toBe(10);
    expect(decor.burnerSlots).toBe(2);
    expect(decor.cleanliness).toBe(100);

    const steak = sim.dishes.find((d) => d.id === 'sirloin_steak')!;
    const parisFair = calcFairPrice(steak, 2, SCENARIOS.paris);
    const tokyoFair = calcFairPrice(steak, 2, SCENARIOS.tokyo);
    expect(parisFair).toBeGreaterThan(tokyoFair);
  });

  it('simulates a full business day through settlement without NaN or deadlocks', () => {
    const sim = new BistroSimulation('newyork', 'Paradise', 'standard', true);
    sim.setRngSeed(42);
    sim.setSpeed(1);
    let safety = 0;
    while (sim.dayPhase !== 'DAILY_SETTLEMENT' && safety < 6000) {
      sim.fixedTick(0.2); // 0.4 sim min per step -> ~1800 steps for 11h day
      safety += 1;
    }
    expect(sim.dayPhase).toBe('DAILY_SETTLEMENT');
    expect(sim.latestLedger).not.toBeNull();
    const ledger = sim.latestLedger!;
    expect(Number.isNaN(ledger.netProfit)).toBe(false);
    expect(Number.isNaN(sim.cash)).toBe(false);
    expect(ledger.guestsServed).toBeGreaterThan(0);
    expect(ledger.totalRevenue).toBeGreaterThan(0);

    // Advance cleanly to next day
    sim.startNextDay();
    expect(sim.dayIndex).toBe(2);
    expect(sim.dayPhase).toBe('OPEN');
    expect(sim.dayOfMonth).toBe(2);
  });

  it('allows moving newly purchased and occupied furniture and has 6+ distinct portraits per staff role', () => {
    const sim = new BistroSimulation('tokyo', '夢幻洋食屋', 'standard', true);
    const chefAvatars = new Set(sim.staff.filter((s) => s.role === 'chef').map((s) => s.avatarId));
    const waiterAvatars = new Set(sim.staff.filter((s) => s.role === 'waiter').map((s) => s.avatarId));
    expect(chefAvatars.size).toBeGreaterThanOrEqual(6);
    expect(waiterAvatars.size).toBeGreaterThanOrEqual(6);

    // Find two open tiles dynamically for placing & moving a new 2-seat table
    const openTiles: Array<{ tx: number; tz: number }> = [];
    for (let tx = 0; tx < GRID_W && openTiles.length < 2; tx++) {
      for (let tz = 0; tz < GRID_H && openTiles.length < 2; tz++) {
        if (canPlaceFurniture(sim.furniture, 'table_2', 1, 1, tx, tz, 0).valid) {
          openTiles.push({ tx, tz });
        }
      }
    }
    expect(openTiles.length).toBe(2);

    const beforeCount = sim.furniture.length;
    const placeRes = sim.placeFurniture('table_2', openTiles[0].tx, openTiles[0].tz, 0);
    expect(placeRes.ok).toBe(true);
    expect(sim.furniture.length).toBe(beforeCount + 1);
    const added = sim.furniture[sim.furniture.length - 1];

    const moveRes = sim.moveFurniture(added.id, openTiles[1].tx, openTiles[1].tz, 1);
    expect(moveRes.ok).toBe(true);
    expect(added.tileX).toBe(openTiles[1].tx);
    expect(added.tileZ).toBe(openTiles[1].tz);
    expect(added.rotation).toBe(1);
  });

  it('supports Two Point-style plot expansion, negative-z north wing placement, and cross-wing pathfinding', () => {
    const sim = new BistroSimulation('newyork', 'Paradise', 'standard', false);
    // Cannot place in East Wing or North Wing before buying
    expect(sim.placeFurniture('table_2', 15, 4, 0).ok).toBe(false);
    expect(sim.placeFurniture('kitchen_oven', 4, -3, 0).ok).toBe(false);
    // Cannot buy Northeast Wing before adjacent wing is unlocked
    expect(sim.unlockPlot('northeast_wing').ok).toBe(false);
    // Bootstrap starting cash cannot afford multiple expansion plots right away
    sim.cash = 10000;
    expect(sim.unlockPlot('east_wing').ok).toBe(false);

    // Grant earned profit cash and unlock East Wing + North Wing
    sim.cash = 400000;
    expect(sim.unlockPlot('east_wing').ok).toBe(true);
    expect(sim.unlockPlot('north_wing').ok).toBe(true);
    expect(sim.unlockedPlots).toContain('east_wing');
    expect(sim.unlockedPlots).toContain('north_wing');

    // Now Northeast Wing can also be unlocked!
    expect(sim.unlockPlot('northeast_wing').ok).toBe(true);

    // Placing furniture in East Wing (tx=16, tz=5) and North Wing (tx=4, tz=-4) succeeds & is reachable from entrance
    expect(sim.placeFurniture('table_4', 16, 5, 0).ok).toBe(true);
    expect(sim.placeFurniture('kitchen_oven', 4, -4, 0).ok).toBe(true);
    const blocked = buildBlockedGrid(sim.furniture, undefined, sim.unlockedPlots);
    expect(findPath(blocked, { tx: 4, tz: 11 }, { tx: 15, tz: 5 }).length).toBeGreaterThan(0);
    expect(findPath(blocked, { tx: 4, tz: 11 }, { tx: 4, tz: -2 }).length).toBeGreaterThan(0);
    expect(validateLayoutReachability(sim.furniture, sim.unlockedPlots).ok).toBe(true);
  });

  it('applies deepened kitchen & bar equipment mechanics (oven, fridge preservation, sink, prep table, dishwasher, wine bar)', () => {
    const sim = new BistroSimulation('newyork', 'Paradise', 'sandbox', false);
    sim.unlockPlot('north_wing');
    const beforeCaps = calcKitchenCapabilities(sim.furniture);
    expect(beforeCaps.fridgeCount).toBe(0);

    expect(sim.placeFurniture('kitchen_oven', 2, -4, 0).ok).toBe(true);
    expect(sim.placeFurniture('kitchen_fridge', 5, -4, 0).ok).toBe(true);
    expect(sim.placeFurniture('kitchen_sink', 7, -4, 0).ok).toBe(true);
    expect(sim.placeFurniture('kitchen_prep_table', 10, -4, 0).ok).toBe(true);
    expect(sim.placeFurniture('kitchen_dishwasher', 12, -4, 0).ok).toBe(true);
    expect(sim.placeFurniture('wine_bar', 2, -2, 0).ok).toBe(true);

    const afterCaps = calcKitchenCapabilities(sim.furniture);
    expect(afterCaps.burnerSlots).toBe(beforeCaps.burnerSlots + 1);
    expect(afterCaps.ovenTasteBonus).toBeGreaterThanOrEqual(10);
    expect(afterCaps.spoilageReduction).toBeCloseTo(0.35, 2); // No starter fridge; 1st purchased fridge = 35%
    expect(afterCaps.busSpeedMult).toBeGreaterThanOrEqual(1.7);
    expect(afterCaps.cookSpeedMult).toBeGreaterThanOrEqual(1.15);
    expect(afterCaps.drinkOrderBonus).toBeGreaterThanOrEqual(0.18);
    expect(afterCaps.tipMult).toBeGreaterThanOrEqual(1.15);

    // End-of-day fridge preservation retains perishable stock cleanly into tomorrow
    const omurice = sim.dishes.find((d) => d.id === 'omurice')!;
    omurice.remainingStock = 20;
    sim.endDay();
    expect(omurice.remainingStock).toBeGreaterThan(0);
    expect(omurice.remainingStock).toBe(Math.round(20 * afterCaps.spoilageReduction));
  });

  it('applies famous masterpiece painting popularity/VIP gallery set bonuses and Two Point accessories', () => {
    const sim = new BistroSimulation('paris', 'Le Rêve', 'sandbox', false);
    sim.unlockPlot('east_wing');
    const before = calcKitchenCapabilities(sim.furniture);

    expect(sim.placeFurniture('painting_starry_night', 15, 2, 0).ok).toBe(true);
    expect(sim.placeFurniture('painting_mona_lisa', 17, 2, 0).ok).toBe(true);
    expect(sim.placeFurniture('painting_great_wave', 15, 4, 0).ok).toBe(true);
    expect(sim.placeFurniture('staff_coffee_machine', 18, 4, 0).ok).toBe(true);
    expect(sim.placeFurniture('waiting_bench', 15, 6, 0).ok).toBe(true);
    expect(sim.placeFurniture('trash_bin', 18, 6, 0).ok).toBe(true);
    expect(sim.placeFurniture('dessert_vending', 15, 8, 0).ok).toBe(true);
    expect(sim.placeFurniture('ac_tower', 17, 8, 0).ok).toBe(true);
    expect(sim.placeFurniture('aquarium_display', 15, 10, 0).ok).toBe(true);

    const after = calcKitchenCapabilities(sim.furniture);
    expect(after.uniquePaintingCount).toBe(before.uniquePaintingCount + 3);
    expect(after.artPopularityBonus).toBeGreaterThanOrEqual(39);
    expect(after.artVipBoost).toBeGreaterThanOrEqual(0.25);
    expect(after.staffRecoveryBonus).toBeGreaterThanOrEqual(0.45);
    expect(after.queuePatienceSaveMult).toBeLessThanOrEqual(0.75);
    expect(after.queueCapacityBonus).toBeGreaterThanOrEqual(1);
    expect(after.dirtReduction).toBeGreaterThanOrEqual(0.2);
    expect(after.vendingBonusPerParty).toBeGreaterThanOrEqual(95);
    expect(after.totalPopularityBonus).toBeGreaterThanOrEqual(50);
  });

  it('supports randomized staff hiring, staff equipment stat boosts, and consumables', () => {
    const simA = new BistroSimulation('tokyo', '夢幻洋食屋', 'standard', false);
    const simB = new BistroSimulation('tokyo', '夢幻洋食屋', 'standard', false);
    simA.setRngSeed(101);
    simA.refreshCandidates(false);
    simB.setRngSeed(202);
    simB.refreshCandidates(false);
    const namesA = simA.staff.filter((s) => !s.hired).map((s) => s.name).join(',');
    const namesB = simB.staff.filter((s) => !s.hired).map((s) => s.name).join(',');
    expect(namesA).not.toBe(namesB);

    // Equip starter brass stopwatch onto a hired chef and verify effective stats increase
    const chef = simA.staff.find((s) => s.hired && s.role === 'chef')!;
    const stopwatch = simA.ownedEquipment[0];
    expect(stopwatch).toBeDefined();
    const mobBefore = chef.stats.mobility;
    expect(simA.equipItem(chef.id, stopwatch.uid).ok).toBe(true);
    expect(chef.equippedToolUid).toBe(stopwatch.uid);
    const techBefore = chef.stats.technique;
    expect(simA.useConsumable('book_culinary', chef.id).ok).toBe(true);
    expect(chef.stats.technique).toBeGreaterThan(techBefore);
    expect(simA.getSnapshot(true).ownedEquipment[0].equippedByStaffId).toBe(chef.id);
    expect(simA.unequipItem(chef.id, 'tool')).toBe(true);
    expect(chef.stats.mobility).toBe(mobBefore);
  });

  it('supports Blind Box opening, Mystery Critics, Kairosoft points, dish upgrades, chef research, and blueprints', () => {
    const sim = new BistroSimulation('newyork', 'Paradise', 'standard', false);
    sim.setRngSeed(777);

    // 1. Open Blind Box
    const ticketsBefore = sim.blindBoxTickets;
    expect(ticketsBefore).toBeGreaterThanOrEqual(2);
    const boxRes = sim.openBlindBox();
    expect(boxRes.ok).toBe(true);
    expect(boxRes.reward).toBeDefined();
    expect(sim.blindBoxTickets).toBe(ticketsBefore - 1);

    // 2. Dish Level Upgrade & Chef Research with Culinary Points
    sim.kairoPoints = { culinary: 80, appeal: 60, craft: 60 };
    const dish = sim.dishes.find((d) => d.id === 'omurice')!;
    const fairBefore = calcFairPrice(dish, sim.starRating, SCENARIOS.newyork);
    expect(sim.upgradeDishLevel('omurice').ok).toBe(true);
    expect(dish.dishLevel).toBe(2);
    expect(calcFairPrice(dish, sim.starRating, SCENARIOS.newyork)).toBeGreaterThan(fairBefore);

    const resDish = sim.dishes.find((d) => d.id === 'res_truffle_filet')!;
    expect(resDish.researched).toBe(false);
    expect(sim.researchChefDish('res_truffle_filet').ok).toBe(true);
    expect(resDish.researched).toBe(true);
    expect(resDish.enabled).toBe(true);

    // 3. Appeal Theme & Limited Furniture Blueprint
    expect(sim.unlockAppealTheme('appeal_neon_ginza').ok).toBe(true);
    expect(sim.unlockedAppealThemes).toContain('appeal_neon_ginza');
    expect(sim.placeFurniture('decor_koi_pond', 2, 2, 0).ok).toBe(false); // Locked before blueprint!
    expect(sim.unlockFurnitureBlueprint('decor_koi_pond').ok).toBe(true);
    expect(sim.unlockedBlueprints).toContain('decor_koi_pond');

    // 4. Mystery Critic Summon & Alert Snapshot
    const summonRes = sim.summonMysteryCritic('michelin');
    expect(summonRes.ok).toBe(true);
    const snap = sim.getSnapshot(true);
    expect(snap.activeMysteryCritic).not.toBeNull();
    expect(snap.activeMysteryCritic?.orgId).toBe('michelin');
  });

  it('launches Japanese Restaurant stage (kyoto_jp) with 4 bootstrap dishes & luxury star/CP gates', () => {
    const sim = new BistroSimulation('kyoto_jp', '夢幻壽司亭', 'standard', true);
    expect(sim.surfaces.floorStyle).toBe('tatami_hinoki');
    expect(sim.surfaces.wallStyle).toBe('kyoto_shoji');
    expect(validateLayoutReachability(sim.furniture, sim.unlockedPlots).ok).toBe(true);

    const enabledIds = new Set(sim.dishes.filter((d) => d.enabled).map((d) => d.id));
    expect(enabledIds.size).toBe(4);
    expect(enabledIds.has('jp_ramen_tonkotsu')).toBe(true);
    expect(enabledIds.has('jp_ebi_tempura')).toBe(true);
    expect(enabledIds.has('jp_matcha_parfait')).toBe(true);
    expect(enabledIds.has('jp_green_tea')).toBe(true);

    // Luxury dishes start locked behind Star + CP
    expect(sim.isDishUnlocked('jp_nigiri_sushi')).toBe(false);
    expect(sim.isDishUnlocked('jp_sashimi_moriawase')).toBe(false);
    expect(sim.isDishUnlocked('jp_wagyu_teppanyaki')).toBe(false);

    const furnTypes = new Set(sim.furniture.map((f) => f.type));
    expect(furnTypes.has('table_tatami_4')).toBe(true);
    expect(furnTypes.has('table_marble_2')).toBe(true);
    expect(furnTypes.has('decor_golden_cat')).toBe(true);
    expect(furnTypes.has('lamp_floor')).toBe(true);

    // 6-nation portraits are populated on customers
    expect(sim.customers.length).toBeGreaterThan(0);
    for (const c of sim.customers) {
      expect(['US', 'UK', 'JP', 'CN', 'HK', 'FR']).toContain(c.nationality);
      expect(c.portraitId).toMatch(/^(US|UK|JP|CN|HK|FR)_[0-4]$/);
    }
  });

  it('toggles Mystery Critic priority service and prioritizes critic orders in chef/waiter queues', () => {
    const sim = new BistroSimulation('tokyo', '優先測試店', 'standard', false);
    sim.setRngSeed(42);
    expect(sim.getSnapshot(true).prioritizeMysteryCritic).toBe(false);

    const summonRes = sim.summonMysteryCritic('michelin');
    expect(summonRes.ok).toBe(true);
    const criticParty = sim.customers.find((c) => c.mysteryOrgId === 'michelin')!;
    expect(criticParty).toBeDefined();

    // Toggle priority service ON
    sim.setPrioritizeMysteryCritic(true);
    expect(sim.getSnapshot(true).prioritizeMysteryCritic).toBe(true);

    // Queue a regular dish BEFORE the critic's dish and confirm chef picks critic's dish first
    const tableId = sim.furniture.find((f) => f.type.startsWith('table_'))!.id;
    sim.kitchenOrders.push(
      {
        id: 'ord_regular',
        partyId: 'regular_party_99',
        tableId,
        dishId: 'omurice',
        pricePaid: 220,
        memberIndex: 0,
        status: 'QUEUED',
        chefId: null,
        waiterId: null,
        cookProgress: 0,
        cookDuration: 10,
        passWaitMins: 0,
        tasteScore: 80,
      },
      {
        id: 'ord_critic',
        partyId: criticParty.id,
        tableId,
        dishId: 'omurice',
        pricePaid: 220,
        memberIndex: 0,
        status: 'QUEUED',
        chefId: null,
        waiterId: null,
        cookProgress: 0,
        cookDuration: 10,
        passWaitMins: 0,
        tasteScore: 80,
      }
    );

    // Advance simulation slightly so an idle chef claims a kitchen order
    for (let i = 0; i < 40; i++) {
      sim.step(0.25);
    }
    const criticOrder = sim.kitchenOrders.find((o) => o.id === 'ord_critic');
    expect(criticOrder).toBeDefined();
    expect(criticOrder?.status).not.toBe('QUEUED');

    // Toggle priority service OFF
    sim.setPrioritizeMysteryCritic(false);
    expect(sim.getSnapshot(true).prioritizeMysteryCritic).toBe(false);
  });

  it('actively auto-restocks low or sold-out dishes immediately and during business hours in SMART_FORECAST mode once 2★', () => {
    const sim = new BistroSimulation('tokyo', '夢幻洋食屋', 'standard', false);
    const enabledDishes = sim.dishes.filter((d) => d.enabled);
    expect(enabledDishes.length).toBeGreaterThan(0);

    // Locked at 1★ in standard mode
    expect(sim.setAutoRestockMode('SMART_FORECAST')).toBe(-1);
    expect(sim.operations.autoRestockMode).toBe('MANUAL');

    // Unlock at 2★
    sim.starRating = 2;

    // Drain stock to 1 on first enabled dish and 0 on second
    enabledDishes[0].remainingStock = 1;
    if (enabledDishes[1]) enabledDishes[1].remainingStock = 0;

    // Turning on SMART_FORECAST must immediately top up low dishes
    const restockedNow = sim.setAutoRestockMode('SMART_FORECAST');
    expect(restockedNow).toBeGreaterThanOrEqual(1);
    expect(enabledDishes[0].remainingStock).toBeGreaterThanOrEqual(9);
    if (enabledDishes[1]) expect(enabledDishes[1].remainingStock).toBeGreaterThanOrEqual(8);

    // Drain again during business hours and step simulation -> midday smart restock tops it up automatically
    enabledDishes[0].remainingStock = 2;
    sim.setSpeed(1);
    for (let i = 0; i < 40; i++) {
      sim.step(0.5);
    }
    expect(enabledDishes[0].remainingStock).toBeGreaterThan(2);
  });

  it('relocates the entire kitchen zone cleanly to an unlocked expanded wing and persists kitchenPlotId', () => {
    const sim = new BistroSimulation('newyork', 'Paradise', 'sandbox', false);
    expect(sim.kitchenPlotId).toBe('main');
    expect(sim.relocateKitchenToPlot('east_wing').ok).toBe(false); // locked plot rejected

    expect(sim.unlockPlot('east_wing').ok).toBe(true);
    const moveRes = sim.relocateKitchenToPlot('east_wing');
    expect(moveRes.ok).toBe(true);
    expect(sim.kitchenPlotId).toBe('east_wing');
    expect(sim.getSnapshot(true).kitchenPlotId).toBe('east_wing');

    const eastPlot = PLOT_BY_ID.east_wing;
    const kitchenItems = sim.furniture.filter((f) =>
      ['kitchen_stove', 'kitchen_oven', 'kitchen_fridge', 'kitchen_sink', 'kitchen_prep_table', 'kitchen_dishwasher', 'kitchen_pass'].includes(f.type)
    );
    expect(kitchenItems.length).toBeGreaterThan(0);
    for (const k of kitchenItems) {
      expect(k.tileX).toBeGreaterThanOrEqual(eastPlot.x0);
      expect(k.tileX).toBeLessThan(eastPlot.x1);
      expect(k.tileZ).toBeGreaterThanOrEqual(eastPlot.z0);
      expect(k.tileZ).toBeLessThan(eastPlot.z1);
    }
    expect(validateLayoutReachability(sim.furniture, sim.unlockedPlots).ok).toBe(true);

    // Serialize & deserialize preserves kitchenPlotId
    const saved = sim.serialize();
    const restored = new BistroSimulation('newyork', 'Paradise', 'sandbox', false);
    restored.deserialize(saved);
    expect(restored.kitchenPlotId).toBe('east_wing');
  });

  it('positions customers in front (+Z) and waiters behind (-Z) the cash register across rotations', () => {
    const sim = new BistroSimulation('newyork', 'Paradise', 'standard', false);
    const reg = sim.furniture.find((f) => f.type === 'register')!;
    expect(reg).toBeDefined();
    // Place register in open space in center so both front and back sides are walkable
    const moved = sim.moveFurniture(reg.id, 6, 5, 0);
    expect(moved.ok).toBe(true);
    const blocked = buildBlockedGrid(sim.furniture, undefined, sim.unlockedPlots);

    // Rotation 0: front is +Z (tz = 6), back is -Z (tz = 4)
    const front0 = findFurnitureSideTile(reg, 'front', blocked);
    const back0 = findFurnitureSideTile(reg, 'back', blocked);
    expect(front0?.tz).toBe(reg.tileZ + 1);
    expect(back0?.tz).toBe(reg.tileZ - 1);

    // Rotation 2 (180 deg): front flips to -Z (tz = 4), back flips to +Z (tz = 6)
    reg.rotation = 2;
    const blocked2 = buildBlockedGrid(sim.furniture, undefined, sim.unlockedPlots);
    const front2 = findFurnitureSideTile(reg, 'front', blocked2);
    const back2 = findFurnitureSideTile(reg, 'back', blocked2);
    expect(front2?.tz).toBe(reg.tileZ - 1);
    expect(back2?.tz).toBe(reg.tileZ + 1);
  });

  it('scales starting cash, ingredient costs, and daily rent/wages by difficulty and persists difficulty in saves', () => {
    const simCasual = new BistroSimulation('tokyo', 'Casual', 'standard', false);
    simCasual.startNewGame('tokyo', 'Casual', 'standard', false, 'casual');
    const simMaster = new BistroSimulation('tokyo', 'Master', 'standard', false);
    simMaster.startNewGame('tokyo', 'Master', 'standard', false, 'master');

    expect(simMaster.cash).toBeLessThan(simCasual.cash);
    expect(simMaster.difficulty).toBe('master');
    expect(simCasual.difficulty).toBe('casual');

    const dish = simCasual.dishes.find((d) => d.enabled)!;
    const beforeCasual = simCasual.cash;
    simCasual.buyStock(dish.id, 10, false);
    const spentCasual = beforeCasual - simCasual.cash;

    const beforeMaster = simMaster.cash;
    simMaster.buyStock(dish.id, 10, false);
    const spentMaster = beforeMaster - simMaster.cash;
    expect(spentMaster).toBeGreaterThan(spentCasual);

    const saved = simMaster.serialize();
    const restored = new BistroSimulation('tokyo', 'Restored', 'standard', false);
    restored.deserialize(saved);
    expect(restored.difficulty).toBe('master');
  });

  it('gates staff recruitment by restaurant starRating and strictly separates chef vs waiter portraits', () => {
    const sim = new BistroSimulation('tokyo', '夢幻洋食屋', 'standard', false);
    expect(sim.starRating).toBe(1);
    sim.cash = 500000;

    const candidates = sim.staff.filter((s) => !s.hired);
    expect(candidates.length).toBeGreaterThanOrEqual(8);

    // Every candidate must strictly use role-appropriate uniform portraits (no mixed civilian portraitId)
    const chefSet = new Set<string>(CHEF_AVATARS);
    const waiterSet = new Set<string>(WAITER_AVATARS);
    for (const c of candidates) {
      expect(c.portraitId).toBeUndefined();
      if (c.role === 'chef') {
        expect(chefSet.has(c.avatarId)).toBe(true);
        expect(waiterSet.has(c.avatarId)).toBe(false);
      } else {
        expect(waiterSet.has(c.avatarId)).toBe(true);
        expect(chefSet.has(c.avatarId)).toBe(false);
      }
    }

    // At 1★, rare (2★) and legendary (3★) candidates must be locked from hiring
    const lockedCand = candidates.find((c) => c.unlockStar >= 2);
    expect(lockedCand).toBeDefined();
    expect(sim.hireStaff(lockedCand!.id)).toBe(false);

    // Common (1★) candidates CAN be hired immediately at 1★
    const openCand = candidates.find((c) => c.unlockStar <= 1);
    expect(openCand).toBeDefined();
    expect(sim.hireStaff(openCand!.id)).toBe(true);

    // Once restaurant reaches required starRating, higher-tier candidate unlocks!
    sim.starRating = lockedCand!.unlockStar;
    expect(sim.hireStaff(lockedCand!.id)).toBe(true);
  });

  it('auto-heals colliding equipment UIDs from older saves, places 4 chairs outside table_luxury, and generates unique staff names', () => {
    const sim = new BistroSimulation('tokyo', '夢幻洋食屋', 'sandbox', false);
    const saved = sim.serialize();
    // Simulate a legacy save with colliding eq_2 UIDs (tool + attire)
    saved.ownedEquipment = [
      { uid: 'eq_2', defId: 'eq_brass_stopwatch', equippedByStaffId: null },
      { uid: 'eq_2', defId: 'eq_italian_loafers', equippedByStaffId: null },
    ];
    const restored = new BistroSimulation('tokyo', '夢幻洋食屋', 'sandbox', false);
    restored.deserialize(saved);
    expect(restored.ownedEquipment[0].uid).not.toBe(restored.ownedEquipment[1].uid);

    const waiter = restored.staff.find((s) => s.hired && s.role === 'waiter')!;
    expect(restored.equipItem(waiter.id, restored.ownedEquipment[0].uid).ok).toBe(true);
    expect(restored.equipItem(waiter.id, restored.ownedEquipment[1].uid).ok).toBe(true);
    expect(waiter.equippedToolUid).toBe(restored.ownedEquipment[0].uid);
    expect(waiter.equippedAttireUid).toBe(restored.ownedEquipment[1].uid);

    // table_luxury (2x1) must place all 4 seats outside the tabletop (|dz| > 0.5 for rot=0, |dx| > 0.5 for rot=1)
    restored.unlockPlot('east_wing');
    const placedLux = restored.placeFurniture('table_luxury', 16, 4, 0);
    expect(placedLux.ok).toBe(true);
    const lux = restored.furniture[restored.furniture.length - 1];
    const c0 = getFurnitureWorldCenter(lux);
    const seats0 = getSeatWorldPositions(lux);
    expect(seats0.length).toBe(4);
    for (const s of seats0) expect(Math.abs(s.z - c0.z)).toBeGreaterThan(0.5);

    const luxRot = { ...lux, rotation: 1 as const };
    const c1 = getFurnitureWorldCenter(luxRot);
    const seats1 = getSeatWorldPositions(luxRot);
    expect(seats1.length).toBe(4);
    for (const s of seats1) expect(Math.abs(s.x - c1.x)).toBeGreaterThan(0.5);

    // All 10 candidates must have unique names
    const candNames = restored.staff.filter((s) => !s.hired).map((s) => s.name);
    expect(new Set(candNames).size).toBe(candNames.length);
  });

  it('never reduces stats during trainStaff, enforces talent soft cap (+1 and 1.8x cost), refuses to charge at 99, and raises waiter wages', () => {
    const sim = new BistroSimulation('tokyo', '夢幻洋食屋', 'standard', false);
    sim.cash = 50000;

    // Chef whose stats already exceed talent (60) and 95
    const chef = sim.staff.find((s) => s.hired && s.role === 'chef')!;
    chef.stats.talent = 60;
    chef.stats.mobility = 92;
    chef.stats.technique = 97;
    chef.stats.stability = 98;
    expect(isStaffOverTalentCap(chef)).toBe(true);
    const overCapCost = calcStaffTrainingCost(0, true).cashCost; // $4,000
    expect(overCapCost).toBe(4000);
    const cashBeforeChef = sim.cash;

    expect(sim.trainStaff(chef.id)).toBe(true);
    expect(cashBeforeChef - sim.cash).toBe(overCapCost);
    expect(chef.stats.mobility).toBe(93);
    expect(chef.stats.technique).toBe(98);
    expect(chef.stats.stability).toBe(99);

    // Waiter whose stats exceed talent (55) and 95
    const waiter = sim.staff.find((s) => s.hired && s.role === 'waiter')!;
    waiter.stats.talent = 55;
    waiter.stats.mobility = 96;
    waiter.stats.charm = 97;
    waiter.stats.observation = 98;

    expect(sim.trainStaff(waiter.id)).toBe(true);
    expect(waiter.stats.mobility).toBe(97);
    expect(waiter.stats.charm).toBe(98);
    expect(waiter.stats.observation).toBe(99);

    // Train twice more to reach 99 across all trainable stats
    sim.kairoPoints.culinary = 50;
    expect(sim.trainStaff(waiter.id)).toBe(true);
    expect(sim.trainStaff(waiter.id)).toBe(true);
    expect(waiter.stats.mobility).toBe(99);
    expect(waiter.stats.charm).toBe(99);
    expect(waiter.stats.observation).toBe(99);

    // Once all trainable stats are 99, trainStaff must return false and NOT deduct cash
    const cashBeforeMax = sim.cash;
    expect(sim.trainStaff(waiter.id)).toBe(false);
    expect(sim.cash).toBe(cashBeforeMax);

    // Waiter raise wage works cleanly
    const oldWage = waiter.dailyWage;
    sim.updateStaffWage(waiter.id, oldWage + 50);
    expect(waiter.dailyWage).toBe(oldWage + 50);
  });

  it('positions chefs directly in front (+Z local) of their stove facing the burners across rotations', () => {
    const sim = new BistroSimulation('tokyo', '爐頭企位測試', 'sandbox', false);
    const stove = sim.furniture.find((f) => f.type === 'kitchen_stove')!;
    const chef = sim.staff.find((s) => s.hired && s.role === 'chef')!;
    expect(stove).toBeDefined();
    expect(chef).toBeDefined();

    // Unlock east_wing so we have wide-open empty floor in all 4 directions
    expect(sim.unlockPlot('east_wing').ok).toBe(true);
    // Remove extra stoves so chef is deterministically assigned to this single stove
    sim.furniture = sim.furniture.filter((f) => f.id === stove.id || (f.type !== 'kitchen_stove' && f.type !== 'kitchen_oven'));
    // Place stove in open center at rotation 0 (front is +Z)
    expect(sim.moveFurniture(stove.id, 16, 5, 0).ok).toBe(true);
    sim.step(0.1);
    const c0 = getFurnitureWorldCenter(stove);
    expect(chef.z).toBeGreaterThan(c0.z + 0.5);
    expect(Math.abs(chef.x - c0.x)).toBeLessThan(0.6);
    expect(chef.facing.z).toBeLessThan(0);

    // Rotate stove to 1 (front is +X)
    expect(sim.moveFurniture(stove.id, 16, 5, 1).ok).toBe(true);
    sim.step(0.1);
    const c1 = getFurnitureWorldCenter(stove);
    expect(chef.x).toBeGreaterThan(c1.x + 0.5);
    expect(Math.abs(chef.z - c1.z)).toBeLessThan(0.6);
    expect(chef.facing.x).toBeLessThan(0);

    // Rotate stove to 2 (front is -Z)
    expect(sim.moveFurniture(stove.id, 16, 5, 2).ok).toBe(true);
    sim.step(0.1);
    const c2 = getFurnitureWorldCenter(stove);
    expect(chef.z).toBeLessThan(c2.z - 0.5);
    expect(chef.facing.z).toBeGreaterThan(0);

    // Rotate stove to 3 (front is -X)
    expect(sim.moveFurniture(stove.id, 16, 5, 3).ok).toBe(true);
    sim.step(0.1);
    const c3 = getFurnitureWorldCenter(stove);
    expect(chef.x).toBeLessThan(c3.x - 0.5);
    expect(chef.facing.x).toBeGreaterThan(0);
  });

  it('applies diffCfg.ingredientCostMult to performAutoRestock and 1.10x surcharge to runSmartMiddayRestock', () => {
    const sim = new BistroSimulation('tokyo', '補貨計價測試', 'standard', false);
    sim.startNewGame('tokyo', '補貨計價測試', 'standard', false, 'master');
    sim.starRating = 2; // Unlock SMART_FORECAST
    sim.cash = 500000;
    const dish = sim.dishes.find((d) => d.enabled)!;
    const unitBase = calcUnitIngredientCost(dish, sim.marketPriceIndex, 0);
    const mult = sim.getDifficultyConfig().ingredientCostMult; // 2.1 on master

    // Test runSmartMiddayRestock() 1.10x rush surcharge + difficulty mult + ledger logging
    for (const d of sim.dishes) {
      if (d.enabled) d.remainingStock = 20;
    }
    dish.remainingStock = 1;
    sim.operations.autoRestockMode = 'SMART_FORECAST';
    sim.todayIngredientSpent = 0;
    const cashBeforeMidday = sim.cash;
    const batch = dish.perishable ? 8 : 12;
    const expectedMiddayCost = Math.round(batch * unitBase * mult * 1.1);
    expect(sim.runSmartMiddayRestock()).toBe(1);
    expect(cashBeforeMidday - sim.cash).toBe(expectedMiddayCost);
    expect(sim.todayIngredientSpent).toBe(expectedMiddayCost);

    // Test performAutoRestock() via startNextDay() using REPEAT_YESTERDAY + difficulty mult
    sim.operations.autoRestockMode = 'REPEAT_YESTERDAY';
    for (const d of sim.dishes) {
      if (d.enabled) {
        d.remainingStock = 100;
        sim.yesterdaySoldMap[d.id] = 10;
      }
    }
    dish.remainingStock = 5;
    sim.yesterdaySoldMap[dish.id] = 15; // need = 10
    const expectedMorningCost = Math.round(10 * unitBase * mult);
    // Avoid random market price fluctuations
    sim.setRngSeed(1);
    sim.activeEventDaysLeft = 5;
    sim.marketPriceIndex = 1.0;
    const cashBeforeNext = sim.cash;
    sim.startNextDay();
    expect(cashBeforeNext - sim.cash).toBe(expectedMorningCost);
    expect(sim.todayIngredientSpent).toBe(expectedMorningCost);
  });

  it('scales trainStaff cash cost exponentially and charges CP starting at trainCount >= 2', () => {
    expect(calcStaffTrainingCost(0)).toEqual({ cashCost: 2200, cpCost: 0 });
    expect(calcStaffTrainingCost(1)).toEqual({ cashCost: 3100, cpCost: 0 });
    expect(calcStaffTrainingCost(2)).toEqual({ cashCost: 4400, cpCost: 5 });
    expect(calcStaffTrainingCost(3)).toEqual({ cashCost: 6300, cpCost: 10 });

    const sim = new BistroSimulation('tokyo', '特訓遞增測試', 'standard', false);
    sim.cash = 100000;
    sim.kairoPoints.culinary = 10;
    const chef = sim.staff.find((s) => s.hired && s.role === 'chef')!;
    chef.stats.mobility = 40;
    chef.stats.technique = 40;
    chef.stats.stability = 40;
    chef.trainCount = 0;

    // 1st train: $2,200 + 0 CP
    expect(sim.trainStaff(chef.id)).toBe(true);
    expect(sim.cash).toBe(97800);
    expect(sim.kairoPoints.culinary).toBe(10);
    expect(chef.trainCount).toBe(1);

    // 2nd train: $3,100 + 0 CP
    expect(sim.trainStaff(chef.id)).toBe(true);
    expect(sim.cash).toBe(94700);
    expect(sim.kairoPoints.culinary).toBe(10);
    expect(chef.trainCount).toBe(2);

    // 3rd train: $4,400 + 5 CP
    expect(sim.trainStaff(chef.id)).toBe(true);
    expect(sim.cash).toBe(90300);
    expect(sim.kairoPoints.culinary).toBe(5);
    expect(chef.trainCount).toBe(3);

    // 4th train requires 10 CP, only 5 left -> refused without charging
    expect(sim.trainStaff(chef.id)).toBe(false);
    expect(sim.cash).toBe(90300);
    expect(sim.kairoPoints.culinary).toBe(5);
    expect(chef.trainCount).toBe(3);
  });

  it('migrates legacy v3 save payloads cleanly to v4 via migrateSaveState', () => {
    const sim = new BistroSimulation('tokyo', '舊存檔測試', 'standard', false);
    const v3Raw = sim.serialize() as unknown as Record<string, unknown>;
    v3Raw.version = 3;
    v3Raw.starRating = 2;
    delete v3Raw.smartPosUnlocked;
    delete v3Raw.unlockedDishIds;
    const rawStaff = (v3Raw.staff as Array<Record<string, unknown>>).map((s) => {
      const copy = { ...s };
      delete copy.trainCount;
      return copy;
    });
    v3Raw.staff = rawStaff;

    const migrated = migrateSaveState(v3Raw);
    expect(migrated.version).toBe(CURRENT_SAVE_VERSION);
    expect(migrated.version).toBe(4);
    expect(migrated.smartPosUnlocked).toBe(true); // starRating >= 2
    expect(migrated.staff.every((m) => m.trainCount === 0)).toBe(true);
    expect(migrated.unlockedDishIds).toContain('omurice');
    expect(migrated.unlockedDishIds).toContain('hamburg_steak');

    // Deserialize seamlessly
    const restored = new BistroSimulation('tokyo', 'Restored', 'standard', false);
    restored.deserialize(v3Raw as unknown as ReturnType<typeof sim.serialize>);
    expect(restored.smartPosUnlocked).toBe(true);
    expect(restored.staff.every((m) => m.trainCount === 0)).toBe(true);
    expect(restored.unlockedDishIds).toContain('omurice');
  });

  it('locks automation and high-fame marketing on Day 1 Standard mode while unlocking all in Sandbox', () => {
    const std = new BistroSimulation('tokyo', '白手興家', 'standard', false);
    expect(std.starRating).toBe(1);
    expect(std.canUseSmartForecast()).toBe(false);
    expect(std.canUseAutoPrice()).toBe(false);
    expect(std.canBuySmartPos()).toBe(false);
    expect(std.applySuggestedPrices()).toBe(false);
    expect(std.setAutoRestockMode('SMART_FORECAST')).toBe(-1);

    // High-fame campaigns locked at Day 1 fame=16
    expect(std.launchCampaign('magazine')).toBe(false);
    expect(std.launchCampaign('tv_ad')).toBe(false);
    expect(std.launchCampaign('signboard')).toBe(true);

    // Smart POS purchasable on Day 3 for $6,500
    std.dayIndex = 3;
    std.cash = 10000;
    expect(std.canBuySmartPos()).toBe(true);
    expect(std.unlockSmartPos().ok).toBe(true);
    expect(std.cash).toBe(3500);
    expect(std.canUseAutoPrice()).toBe(true);
    expect(std.applySuggestedPrices()).toBe(true);

    // CP-gated luxury dish unlock works once star + CP met
    expect(std.isDishUnlocked('red_wine')).toBe(false);
    std.kairoPoints.culinary = 20;
    expect(std.unlockDish('red_wine').ok).toBe(true);
    expect(std.isDishUnlocked('red_wine')).toBe(true);
    expect(std.kairoPoints.culinary).toBe(8);

    // Sandbox unlocks everything immediately on Day 1
    const sbx = new BistroSimulation('tokyo', '沙盒模式', 'sandbox', false);
    expect(sbx.canUseSmartForecast()).toBe(true);
    expect(sbx.canUseAutoPrice()).toBe(true);
    expect(sbx.applySuggestedPrices()).toBe(true);
    expect(sbx.launchCampaign('tv_ad')).toBe(true);
    expect(sbx.isDishUnlocked('dream_wagyu')).toBe(true);
  });

  it('applies active positive traits and Two Point flaws across taste, speed, morale, wages, duties, and waste', () => {
    const sim = new BistroSimulation('kyoto_jp', '特性驗證亭', 'standard', false);
    sim.setRngSeed(12345);
    const chef = sim.staff.find((s) => s.hired && s.role === 'chef')!;
    const waiter = sim.staff.find((s) => s.hired && s.role === 'waiter')!;
    const omurice = sim.dishes.find((d) => d.id === 'omurice')!;
    const sushi = sim.dishes.find((d) => d.id === 'jp_nigiri_sushi')!;
    const arch = CUSTOMER_ARCHETYPES.OFFICE_WORKER;

    // 1. perfectionist: +14 taste, -24% cook speed
    const baseChef = { ...chef, traits: [], archetype: 'specialist' as const };
    const perfChef = { ...chef, traits: ['perfectionist'], archetype: 'specialist' as const };
    const tBase = calcDishTasteScore(omurice, baseChef, arch, 0, () => 0.5);
    const tPerf = calcDishTasteScore(omurice, perfChef, arch, 0, () => 0.5);
    expect(tPerf).toBe(Math.min(100, tBase + 14));
    expect(getStaffTraitModifiers(perfChef).cookSpeedBonus).toBeCloseTo(-0.24, 2);

    // Measure actual cook progress slowing under perfectionist
    sim.staff = sim.staff.filter((s) => !s.hired || s.role === 'waiter' || s.id === chef.id);
    chef.archetype = 'specialist';
    chef.traits = [];
    const tableId = sim.furniture.find((f) => f.type.startsWith('table_'))!.id;
    sim.kitchenOrders = [
      {
        id: 'ord_spd_base',
        partyId: 'p1',
        tableId,
        dishId: 'omurice',
        pricePaid: 220,
        memberIndex: 0,
        status: 'COOKING',
        chefId: chef.id,
        waiterId: null,
        cookProgress: 0,
        cookDuration: 10,
        passWaitMins: 0,
        tasteScore: 70,
      },
    ];
    sim.fixedTick(0.1);
    const baseProg = sim.kitchenOrders[0].cookProgress;

    chef.traits = ['perfectionist'];
    sim.kitchenOrders[0].cookProgress = 0;
    sim.kitchenOrders[0].status = 'COOKING';
    sim.fixedTick(0.1);
    const perfProg = sim.kitchenOrders[0].cookProgress;
    expect(perfProg).toBeLessThan(baseProg * 0.82);

    // 2. speed_walker: +22% waiter walk speed
    expect(getStaffTraitModifiers({ ...waiter, traits: ['speed_walker'] }).walkSpeedBonus).toBeCloseTo(0.22, 2);
    waiter.traits = [];
    waiter.state = 'WALKING';
    waiter.x = 2;
    waiter.z = 6;
    waiter.path = [{ tx: 8, tz: 6 }];
    const xStart = waiter.x;
    const zStart = waiter.z;
    sim.fixedTick(0.1);
    const baseDist = Math.hypot(waiter.x - xStart, waiter.z - zStart);

    waiter.traits = ['speed_walker'];
    waiter.state = 'WALKING';
    waiter.x = 2;
    waiter.z = 6;
    waiter.path = [{ tx: 8, tz: 6 }];
    sim.fixedTick(0.1);
    const fastDist = Math.hypot(waiter.x - xStart, waiter.z - zStart);
    expect(baseDist).toBeGreaterThan(0);
    expect(fastDist).toBeGreaterThan(baseDist * 1.18);

    // 3. germaphobe: -7 morale when cleanliness < 78 at endDay, 0 penalty when >= 78
    waiter.traits = ['germaphobe'];
    waiter.morale = 80;
    sim.floorDirt = 0;
    sim.restroomDirt = 0;
    sim.endDay();
    expect(waiter.morale).toBe(80); // clean >= 78

    sim.floorDirt = 60; // drops cleanliness well below 78
    sim.endDay();
    expect(waiter.morale).toBe(73);

    // 4. prima_donna: +10 VIP eval bonus & -10 morale when dailyWage < 1.08 * fairWage
    chef.traits = ['prima_donna'];
    expect(getStaffTraitModifiers(chef).vipEvalBonus).toBe(10);
    const fair = calcFairDailyWage(chef);
    chef.dailyWage = Math.floor(fair * 1.0); // below 1.08x
    chef.morale = 80;
    sim.startNextDay();
    expect(chef.morale).toBe(70);

    chef.dailyWage = Math.ceil(fair * 1.12); // >= 1.08x
    chef.morale = 80;
    sim.startNextDay();
    expect(chef.morale).toBe(84);

    // 5. shy_greeter: -25% charm/service on host/cashier, 0 penalty on serve/clean
    waiter.traits = ['shy_greeter'];
    waiter.stats.charm = 80;
    const hostEval = calcWaiterEffectiveCharm(waiter, 'host');
    const cashEval = calcWaiterEffectiveCharm(waiter, 'cashier');
    const serveEval = calcWaiterEffectiveCharm(waiter, 'serve');
    const cleanEval = calcWaiterEffectiveCharm(waiter, 'clean');
    expect(hostEval.shyPenalized).toBe(true);
    expect(hostEval.charm).toBe(60);
    expect(cashEval.charm).toBe(60);
    expect(serveEval.shyPenalized).toBe(false);
    expect(serveEval.charm).toBe(80);
    expect(cleanEval.charm).toBe(80);

    // 6. prodigy: +50% training stat gain & +40% XP gain
    sim.cash = 100000;
    sim.kairoPoints.culinary = 50;
    chef.traits = ['prodigy'];
    chef.stats.talent = 95;
    chef.stats.learning = 10; // low learning so bonus roll rarely fires
    chef.stats.technique = 40;
    chef.stats.mobility = 40;
    chef.stats.stability = 40;
    chef.trainCount = 0;
    sim.setRngSeed(999);
    expect(sim.trainStaff(chef.id)).toBe(true);
    expect(chef.stats.technique).toBeGreaterThanOrEqual(46); // round(4 * 1.5) = 6
    expect(chef.stats.mobility).toBeGreaterThanOrEqual(45); // round(3 * 1.5) = 5

    // 7. jp_artisan: +15 Japanese taste & reduces perishable waste at endDay
    const jpNormal = calcDishTasteScore(sushi, { ...chef, traits: [], archetype: 'specialist' }, arch, 0, () => 0.5);
    const jpArt = calcDishTasteScore(sushi, { ...chef, traits: ['jp_artisan'], archetype: 'specialist' }, arch, 0, () => 0.5);
    expect(jpArt).toBe(Math.min(100, jpNormal + 15));
    chef.traits = ['jp_artisan'];
    omurice.remainingStock = 20;
    sim.endDay();
    expect(omurice.remainingStock).toBeGreaterThanOrEqual(2); // 10% preserved even with 0 fridges!

    // 8. slow_starter: -15% before 13:00, +15% from 17:00+
    const slowMods = getStaffTraitModifiers({ ...chef, traits: ['slow_starter'] });
    expect(getTimeOfDaySpeedMult(slowMods, 11 * 60 + 30)).toBeCloseTo(0.85, 2);
    expect(getTimeOfDaySpeedMult(slowMods, 14 * 60)).toBeCloseTo(1.0, 2);
    expect(getTimeOfDaySpeedMult(slowMods, 18 * 60 + 30)).toBeCloseTo(1.15, 2);
  });

  it('generates genuine stat spread across all 4 archetypes with zero dead traits across catalogs & pools', () => {
    // Every trait in STAFF_CATALOG must be a valid active trait ID
    for (const member of STAFF_CATALOG) {
      expect(member.archetype).toBeDefined();
      expect(member.traits.length).toBeGreaterThan(0);
      for (const tid of member.traits) {
        expect(STAFF_TRAIT_BY_ID[tid]).toBeDefined();
      }
    }

    let seed = 4242;
    const rng = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    const pool = generateRandomCandidatePool(rng, 10, 'kyoto_jp', new Set(), 2);
    const archetypes = new Set(pool.map((m) => m.archetype));
    expect(archetypes.has('rookie')).toBe(true);
    expect(archetypes.has('specialist')).toBe(true);
    expect(archetypes.has('veteran')).toBe(true);
    expect(archetypes.has('quirky')).toBe(true);

    for (const m of pool) {
      for (const tid of m.traits) {
        expect(STAFF_TRAIT_BY_ID[tid]).toBeDefined();
      }
    }

    const rookie = pool.find((m) => m.archetype === 'rookie')!;
    const specialist = pool.find((m) => m.archetype === 'specialist')!;
    const veteran = pool.find((m) => m.archetype === 'veteran')!;
    const quirkyChef = pool.find((m) => m.archetype === 'quirky' && m.role === 'chef')!;

    expect(rookie.stats.talent).toBeGreaterThanOrEqual(84);
    expect(rookie.dailyWage).toBeLessThanOrEqual(210);
    expect(veteran.dailyWage).toBeGreaterThanOrEqual(880);
    expect(quirkyChef.specialtyCategory).toBeDefined();
    expect(quirkyChef.weakCategory).toBeDefined();
    expect(quirkyChef.specialtyCategory).not.toBe(quirkyChef.weakCategory);

    // Specialist must have wide primary vs secondary stat spread (>= 40)
    const vals = [
      specialist.stats.mobility,
      specialist.stats.technique,
      specialist.stats.stability,
      specialist.stats.charm,
      specialist.stats.endurance,
    ];
    expect(Math.max(...vals) - Math.min(...vals)).toBeGreaterThanOrEqual(40);
  });

  it('scales stamina drain by endurance/fragile_stamina and XP gain by learning/prodigy', () => {
    const sim = new BistroSimulation('tokyo', '耐力學習測試', 'standard', false);
    const [chefA, waiterA] = sim.staff.filter((s) => s.hired);
    // Test endurance + fragile_stamina drain directly
    chefA.role = 'chef';
    chefA.state = 'COOKING';
    chefA.stamina = 100;
    chefA.traits = [];
    chefA.stats.endurance = 95;
    waiterA.role = 'waiter';
    waiterA.state = 'WALKING';
    waiterA.stamina = 100;
    waiterA.traits = ['fragile_stamina'];
    waiterA.stats.endurance = 15;
    // Freeze movement path so waiter stays busy during 1 tick
    waiterA.path = [{ tx: 2, tz: 2 }, { tx: 10, tz: 10 }];
    sim.fixedTick(0.1);
    const highEndLoss = 100 - chefA.stamina;
    const lowEndFragileLoss = 100 - waiterA.stamina;
    expect(lowEndFragileLoss).toBeGreaterThan(highEndLoss * 2);

    // Compare prodigy + high learning XP vs low learning XP
    const fastLearner = { ...chefA, xp: 0, morale: 80, traits: ['prodigy'], stats: { ...chefA.stats, learning: 92 } };
    const slowLearner = { ...chefA, xp: 0, morale: 80, traits: [], stats: { ...chefA.stats, learning: 15 } };
    const grant = (sim as unknown as { grantStaffXp: (m: typeof chefA, x: number) => void }).grantStaffXp.bind(sim);
    grant(fastLearner, 20);
    grant(slowLearner, 20);
    expect(fastLearner.xp).toBeGreaterThan(slowLearner.xp * 2.5);
  });

  it('activates equipment perks on Damascus knife, Yanagiba blade, and Italian loafers', () => {
    const sim = new BistroSimulation('kyoto_jp', '裝備詞條測試', 'standard', false);
    const chef = sim.staff.find((s) => s.hired && s.role === 'chef')!;
    const waiter = sim.staff.find((s) => s.hired && s.role === 'waiter')!;
    const eqDamascus = { uid: 'test_damascus', defId: 'eq_damascus_knife', equippedByStaffId: chef.id };
    const eqYanagiba = { uid: 'test_yanagiba', defId: 'eq_yanagiba_blade', equippedByStaffId: chef.id };
    const eqLoafers = { uid: 'test_loafers', defId: 'eq_italian_loafers', equippedByStaffId: waiter.id };
    sim.ownedEquipment.push(eqDamascus, eqYanagiba, eqLoafers);

    chef.equippedToolUid = eqDamascus.uid;
    const damMods = getStaffTraitModifiers(chef, sim.ownedEquipment);
    expect(damMods.jpGrillCookSpeedBonus).toBeCloseTo(0.25, 2);
    expect(damMods.staminaDrainDelta).toBeGreaterThanOrEqual(0.12);

    chef.equippedToolUid = eqYanagiba.uid;
    const yanMods = getStaffTraitModifiers(chef, sim.ownedEquipment);
    expect(yanMods.jpTasteBonus).toBeGreaterThanOrEqual(15);
    expect(yanMods.vipEvalBonus).toBeGreaterThanOrEqual(8);

    waiter.equippedAttireUid = eqLoafers.uid;
    const loafMods = getStaffTraitModifiers(waiter, sim.ownedEquipment);
    expect(loafMods.walkSpeedBonus).toBeGreaterThanOrEqual(0.18);
    expect(loafMods.negateButterfingers).toBe(true);
  });

  it('safely migrates legacy plain-string staff traits in v3 and v4 saves without errors', () => {
    const sim = new BistroSimulation('tokyo', '舊特質遷移測試', 'standard', false);
    const legacy = sim.serialize() as unknown as Record<string, unknown>;
    legacy.version = 4;
    const staffArr = (legacy.staff as Array<Record<string, unknown>>).map((s, idx) => {
      const copy = { ...s };
      delete copy.archetype;
      copy.traits =
        idx === 0
          ? ['穩紮穩打', '飯麵達人']
          : idx === 1
            ? ['潛力新人', '火候大師', '不存在的舊特質']
            : ['未知字串'];
      return copy;
    });
    legacy.staff = staffArr;

    const migrated = migrateSaveState(legacy);
    expect(migrated.staff[0].traits).toEqual(['iron_steady', 'slow_starter']);
    expect(migrated.staff[1].traits).toEqual(['heat_master']);
    expect(migrated.staff[2].traits.length).toBe(1);
    expect(STAFF_TRAIT_BY_ID[migrated.staff[2].traits[0]]).toBeDefined();
    expect(migrated.staff.every((m) => Boolean(m.archetype))).toBe(true);

    const restored = new BistroSimulation('tokyo', 'Restored', 'standard', false);
    expect(() => restored.deserialize(legacy as unknown as ReturnType<typeof sim.serialize>)).not.toThrow();
    for (const s of restored.staff) {
      for (const tid of s.traits) {
        expect(STAFF_TRAIT_BY_ID[tid]).toBeDefined();
      }
    }
  });

  it('gives all 5 stages distinct 4-dish starter menus, reachable layouts, and FR support in Paris', () => {
    const signatures = new Set<string>();
    for (const sc of SCENARIO_LIST) {
      const sim = new BistroSimulation(sc.id, `Test ${sc.id}`, 'standard', false);
      expect(validateLayoutReachability(sim.furniture, sim.unlockedPlots).ok).toBe(true);
      const enabled = sim.dishes.filter((d) => d.enabled);
      expect(enabled.length).toBe(4);
      const sig = enabled
        .map((d) => d.id)
        .sort()
        .join(',');
      signatures.add(sig);

      if (sc.id === 'kyoto_jp') {
        expect(enabled.every((d) => d.cuisine === 'japanese')).toBe(true);
      }
      if (sc.id === 'paris') {
        const candidates = sim.staff.filter((m) => !m.hired);
        expect(candidates.some((m) => m.nationality === 'FR')).toBe(true);
        const frPool = generateRandomCandidatePool(() => 0.1, 10, 'paris', new Set(), 1);
        expect(frPool.some((m) => m.nationality === 'FR')).toBe(true);
      }
    }
    expect(signatures.size).toBe(5);
  });

  it('applies custom stage hourly curves and all 5 stage gimmicks in simulation formulas', () => {
    // Custom traffic curves: HK lunch tsunami & NY theater waves
    expect(getStageHourlyTrafficMult(SCENARIOS.hongkong, 12)).toBe(2.55);
    expect(getStageHourlyTrafficMult(SCENARIOS.hongkong, 16)).toBe(0.6);
    expect(getStageHourlyTrafficMult(SCENARIOS.newyork, 15)).toBe(0.5);
    expect(getStageHourlyTrafficMult(SCENARIOS.newyork, 18)).toBe(2.35);
    expect(getStageHourlyTrafficMult(SCENARIOS.newyork, 21)).toBe(2.45);

    // Tokyo regular entry bonus (+10%)
    const entryBaseCtx = {
      starRating: 1,
      fame: 20,
      avgCustomerRating: 220,
      adEntryBonus: 0,
      menuVarietyCount: 4,
      hasCompatibleSeat: true,
      waitQueueLength: 0,
      minutesUntilClose: 180,
      acceptingGuests: true,
      weightedMenuPrice: 240,
      decor: { luxury: 30, trendiness: 40, atmosphere: 50, cleanliness: 90, seats: 10, burnerSlots: 1 },
    };
    const baseEntry = calcEntryProbability(CUSTOMER_ARCHETYPES.OFFICE_WORKER, {
      ...entryBaseCtx,
      stageEntryBonus: 0,
    });
    const tokyoEntry = calcEntryProbability(CUSTOMER_ARCHETYPES.OFFICE_WORKER, {
      ...entryBaseCtx,
      stageEntryBonus: SCENARIOS.tokyo.gimmick.rules.repeatRegularEntryBonus,
    });
    expect(tokyoEntry).toBeGreaterThan(baseEntry + 0.08);

    // HK rules: faster eat/chat, higher patience drain, express tip
    expect(SCENARIOS.hongkong.gimmick.rules.patienceDrainMult).toBe(1.32);
    expect(SCENARIOS.hongkong.gimmick.rules.eatDurationMult).toBe(0.72);
    expect(SCENARIOS.hongkong.gimmick.rules.chatDurationMult).toBe(0.55);
    expect(SCENARIOS.hongkong.gimmick.rules.expressTipBonus).toBe(40);
    expect(SCENARIOS.newyork.gimmick.rules.tipMult).toBe(1.38);

    // Paris Art + Butler uniform dress bonus
    const parisSim = new BistroSimulation('paris', '左岸沙龍', 'standard', false);
    expect(isParisArtDressActive(SCENARIOS.paris, parisSim.furniture, parisSim.operations)).toBe(false);
    parisSim.operations.uniformStyle = 'butler';
    parisSim.furniture.push({
      id: 'p_extra_art',
      type: 'painting_starry_night',
      tileX: 2,
      tileZ: 0,
      rotation: 0,
      width: 1,
      depth: 1,
      seats: 0,
      occupiedByPartyId: null,
      isDirty: false,
      durability: 100,
      luxury: 10,
      trendiness: 10,
      atmosphere: 10,
      auraRadius: 3,
      burnerSlots: 0,
      cost: 0,
    });
    expect(isParisArtDressActive(SCENARIOS.paris, parisSim.furniture, parisSim.operations)).toBe(true);
    expect(parisSim.getEffectivePriceToleranceMult()).toBeCloseTo(1.18, 2);

    // Ginza Itamae harmony bonus & Western banquet clash reduction
    const ginzaSim = new BistroSimulation('kyoto_jp', '銀座料亭', 'standard', false);
    expect(SCENARIOS.kyoto_jp.gimmick.rules.spoilagePenaltyMult).toBe(1.25);
    const cleanHarmony = calcGinzaItamaeHarmony(ginzaSim.furniture);
    expect(cleanHarmony.atmoBonusMult).toBeCloseTo(0.2, 2);
    expect(cleanHarmony.tasteBonus).toBe(8);
    const ginzaDecorClean = calcDecorMetrics(
      ginzaSim.furniture,
      ginzaSim.surfaces,
      ginzaSim.operations,
      0,
      0,
      [],
      SCENARIOS.kyoto_jp
    );
    ginzaSim.furniture.push({
      id: 'w_clash',
      type: 'table_6',
      tileX: 1,
      tileZ: 1,
      rotation: 0,
      width: 3,
      depth: 2,
      seats: 6,
      occupiedByPartyId: null,
      isDirty: false,
      durability: 100,
      luxury: 0,
      trendiness: 0,
      atmosphere: 0,
      auraRadius: 0,
      burnerSlots: 0,
      cost: 0,
    });
    const clashHarmony = calcGinzaItamaeHarmony(ginzaSim.furniture);
    expect(clashHarmony.westernClashCount).toBe(1);
    expect(clashHarmony.tasteBonus).toBeLessThan(8);
    const ginzaDecorClash = calcDecorMetrics(
      ginzaSim.furniture,
      ginzaSim.surfaces,
      ginzaSim.operations,
      0,
      0,
      [],
      SCENARIOS.kyoto_jp
    );
    expect(ginzaDecorClash.atmosphere).toBeLessThan(ginzaDecorClean.atmosphere);
  });

  it('triggers story beats once across save/load, handles 2-choice dialogues, mutes in Sandbox, and runs all 10 daily events', () => {
    const std = new BistroSimulation('tokyo', '物語測試店', 'standard', false);
    expect(std.pendingDialogues.length).toBe(1);
    expect(std.pendingDialogues[0].id).toBe('tokyo_opening');
    expect(std.resolveDialogue('tokyo_opening')).toBe(true);
    expect(std.pendingDialogues.length).toBe(0);
    // Re-checking does not re-trigger opening beat
    std.checkStoryTriggers();
    expect(std.pendingDialogues.length).toBe(0);

    // Persists triggeredStoryIds across serialize/deserialize
    const saved = std.serialize();
    const loaded = new BistroSimulation('tokyo', 'Reloaded', 'standard', false);
    loaded.deserialize(saved);
    expect(loaded.triggeredStoryIds).toContain('tokyo_opening');
    loaded.checkStoryTriggers();
    expect(loaded.pendingDialogues.some((d) => d.id === 'tokyo_opening')).toBe(false);

    // Advance to day 3 star_1_5 choice beat & test requireCash guard
    loaded.dayIndex = 3;
    loaded.cash = 500;
    loaded.fame = 20;
    loaded.checkStoryTriggers();
    const choiceBeat = loaded.pendingDialogues.find((d) => d.id === 'tokyo_star_1_5');
    expect(choiceBeat).toBeDefined();
    expect(choiceBeat?.choices?.length).toBe(2);
    const cashChoice = choiceBeat!.choices!.find((c) => Boolean(c.requireCash));
    if (cashChoice) {
      expect(loaded.resolveDialogue(choiceBeat!.id, cashChoice.id)).toBe(false);
      loaded.cash = (cashChoice.requireCash ?? 0) + 1000;
      expect(loaded.resolveDialogue(choiceBeat!.id, cashChoice.id)).toBe(true);
      expect(loaded.cash).toBe(1000);
    }

    // Sandbox mutes story popups by default
    const sbx = new BistroSimulation('tokyo', '沙盒無劇情', 'sandbox', false);
    expect(sbx.storyMuted).toBe(true);
    expect(sbx.pendingDialogues.length).toBe(0);

    // All 10 random daily events execute cleanly
    expect(RANDOM_DAILY_EVENTS.length).toBeGreaterThanOrEqual(10);
    for (const ev of RANDOM_DAILY_EVENTS) {
      const s = new BistroSimulation('newyork', '事件測試', 'standard', false);
      s.pendingDialogues = [];
      const triggered = s.triggerRandomDailyEvent(ev.id);
      expect(triggered).toBe(ev.id);
    }
  });

  it('persists cross-stage 3-star meta-unlocks to localStorage and unlocks rewards across stages', () => {
    const store = new Map<string, string>();
    const prevStorage = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => {
          store.set(k, v);
        },
        removeItem: (k: string) => {
          store.delete(k);
        },
        clear: () => {
          store.clear();
        },
      },
    });
    try {
      // Initially locked in fresh Standard game
      const pre = new BistroSimulation('tokyo', '未通關店', 'standard', false);
      expect(pre.isDishUnlocked('meta_demiglace_signature')).toBe(false);
      expect(pre.placeFurniture('decor_hk_neon_sign', 2, 7, 0).ok).toBe(false);
      expect(pre.placeFurniture('painting_louvre_masterpiece', 2, 0, 0).ok).toBe(false);

      // Unlock Tokyo, HK, and Paris 3-star rewards
      const tokyo = new BistroSimulation('tokyo', '東京通關', 'standard', false);
      tokyo.starRating = 3;
      expect(tokyo.unlockStageMetaReward()).toBe(true);

      const hk = new BistroSimulation('hongkong', '中環通關', 'standard', false);
      hk.starRating = 3;
      expect(hk.unlockStageMetaReward()).toBe(true);

      const paris = new BistroSimulation('paris', '巴黎通關', 'standard', false);
      paris.starRating = 3;
      expect(paris.unlockStageMetaReward()).toBe(true);

      const rawMeta = store.get(META_UNLOCKS_KEY);
      expect(rawMeta).toBeTruthy();
      const meta = loadMetaUnlocks();
      expect(meta.clearedStageIds).toEqual(expect.arrayContaining(['tokyo', 'hongkong', 'paris']));
      expect(meta.unlockedRewardIds).toEqual(
        expect.arrayContaining(['meta_tokyo_demiglace', 'meta_hk_neon', 'meta_paris_louvre'])
      );

      // Fresh game on New York now has all 3 cross-stage rewards unlocked!
      const ny = new BistroSimulation('newyork', '紐約新局', 'standard', false);
      ny.cash = 200000;
      expect(ny.isDishUnlocked('meta_demiglace_signature')).toBe(true);
      expect(ny.placeFurniture('decor_hk_neon_sign', 2, 7, 0).ok).toBe(true);
      expect(ny.placeFurniture('painting_louvre_masterpiece', 2, 0, 0).ok).toBe(true);
    } finally {
      if (prevStorage) {
        Object.defineProperty(globalThis, 'localStorage', prevStorage);
      } else {
        delete (globalThis as Record<string, unknown>).localStorage;
      }
    }
  });

  it('activates and deactivates the 8 core spatial synergy combos, boosts metrics, and persists one-time discovery bonus', () => {
    expect(SYNERGY_COMBO_CATALOG.length).toBe(20);
    const makeF = (id: string, type: FurnitureType, tileX: number, tileZ: number, w = 1, d = 1, seats = 0): PlacedFurniture => ({
      id,
      type,
      tileX,
      tileZ,
      rotation: 0,
      width: w,
      depth: d,
      seats,
      occupiedByPartyId: null,
      isDirty: false,
      durability: 100,
      luxury: 0,
      trendiness: 0,
      atmosphere: 0,
      auraRadius: 0,
      burnerSlots: 0,
      cost: 0,
    });

    const fullLayout: PlacedFurniture[] = [
      // golden_triangle
      makeF('st', 'kitchen_stove', 9, 8, 2, 1),
      makeF('fr', 'kitchen_fridge', 11, 8, 1, 1),
      makeF('ps', 'kitchen_pass', 9, 9, 2, 1),
      // express_lane (register within 3 of pass (9,9) and door (5,11))
      makeF('rg', 'register', 7, 10, 1, 1),
      // sakura_tatami
      makeF('sk', 'decor_sakura_tree', 3, 2, 1, 1),
      makeF('tt', 'table_tatami_4', 4, 2, 2, 2, 4),
      // gallery_salon
      makeF('pt', 'painting_starry_night', 7, 0, 1, 1),
      makeF('lx', 'table_luxury', 7, 2, 2, 2, 4),
      // window_date (table_2 touching x=0 exterior wall + lamp_floor within 2)
      makeF('t2', 'table_2', 0, 5, 1, 1, 2),
      makeF('lm', 'lamp_floor', 1, 5, 1, 1),
      // jazz_lounge (wine_bar within 2 of table_2)
      makeF('wb', 'wine_bar', 2, 5, 1, 1),
      // lucky_foyer (plant within 3 of door)
      makeF('pl', 'plant_boxwood', 5, 9, 1, 1),
      // fresh_washroom (restroom within 2 of plant)
      makeF('rr', 'restroom', 12, 0, 2, 2),
      makeF('pl2', 'plant_boxwood', 11, 0, 1, 1),
    ];
    const activeAll = evaluateSynergyCombos(fullLayout);
    const activeIds = new Set(activeAll.map((c) => c.id));
    for (const id of [
      'golden_triangle',
      'sakura_tatami',
      'gallery_salon',
      'window_date',
      'jazz_lounge',
      'express_lane',
      'lucky_foyer',
      'fresh_washroom',
    ] as const) {
      expect(activeIds.has(id)).toBe(true);
    }

    // End-to-end placement, discovery bonus (+5 AP / +5 FP once), save/load, move & sell
    const sim = new BistroSimulation('tokyo', '相性測試店', 'standard', false);
    sim.cash = 300000;
    sim.starRating = 3;
    const baseAtmo = sim.getSnapshot(true).decor.atmosphere;
    const baseLux = sim.getSnapshot(true).decor.luxury;
    const apBefore = sim.kairoPoints.appeal;
    const fpBefore = sim.kairoPoints.craft;

    // Tokyo starter has stove(11,8), pass(9,8); placing fridge at (11,7) activates golden_triangle!
    expect(sim.placeFurniture('kitchen_fridge', 11, 7, 0).ok).toBe(true);
    expect(sim.activeSynergies.some((c) => c.id === 'golden_triangle')).toBe(true);
    expect(sim.synergyTotals.cookSpeedBonus).toBeCloseTo(0.14, 2);
    expect(sim.discoveredSynergyIds).toContain('golden_triangle');
    expect(sim.kairoPoints.appeal).toBe(apBefore + 5);
    expect(sim.kairoPoints.craft).toBe(fpBefore + 5);

    // Move fridge far away -> combo deactivates cleanly
    const fridge = sim.furniture.find((f) => f.type === 'kitchen_fridge')!;
    expect(sim.moveFurniture(fridge.id, 0, 2, 0).ok).toBe(true);
    expect(sim.activeSynergies.some((c) => c.id === 'golden_triangle')).toBe(false);
    expect(sim.synergyTotals.cookSpeedBonus).toBe(0);

    // Re-activating after save/load does NOT double-award discovery bonus
    const saved = sim.serialize();
    const restored = new BistroSimulation('tokyo', 'Reloaded', 'standard', false);
    restored.deserialize(saved);
    expect(restored.discoveredSynergyIds).toContain('golden_triangle');
    const apAfterLoad = restored.kairoPoints.appeal;
    const fpAfterLoad = restored.kairoPoints.craft;
    const rFridge = restored.furniture.find((f) => f.type === 'kitchen_fridge')!;
    expect(restored.moveFurniture(rFridge.id, 11, 7, 0).ok).toBe(true);
    expect(restored.activeSynergies.some((c) => c.id === 'golden_triangle')).toBe(true);
    expect(restored.kairoPoints.appeal).toBe(apAfterLoad);
    expect(restored.kairoPoints.craft).toBe(fpAfterLoad);

    // Selling fridge deactivates golden_triangle again
    expect(restored.sellFurniture(rFridge.id).ok).toBe(true);
    expect(restored.activeSynergies.some((c) => c.id === 'golden_triangle')).toBe(false);

    // Placing sakura (2x2 at 1..2,8..9) + tatami (2x2 at 3..4,8..9) boosts atmosphere/tips
    expect(sim.placeFurniture('decor_sakura_tree', 1, 8, 0).ok).toBe(true);
    expect(sim.placeFurniture('table_tatami_4', 3, 8, 0).ok).toBe(true);
    expect(sim.activeSynergies.some((c) => c.id === 'sakura_tatami')).toBe(true);
    expect(sim.synergyTotals.tipBonus).toBeCloseTo(0.1, 2);
    expect(sim.placeFurniture('painting_starry_night', 5, 0, 0).ok).toBe(true);
    expect(sim.placeFurniture('table_luxury', 5, 1, 0).ok).toBe(true);
    expect(sim.activeSynergies.some((c) => c.id === 'gallery_salon')).toBe(true);
    const boosted = sim.getSnapshot(true).decor;
    expect(boosted.atmosphere).toBeGreaterThan(baseAtmo);
    expect(boosted.luxury).toBeGreaterThan(baseLux);
  });

  it('predicts synergy activation and partner furniture IDs in previewPlacementSynergies()', () => {
    const sim = new BistroSimulation('tokyo', '預覽測試', 'standard', false);
    const candidate: PlacedFurniture = {
      id: '__preview__',
      type: 'kitchen_fridge',
      tileX: 11,
      tileZ: 7,
      rotation: 0,
      width: 1,
      depth: 1,
      seats: 0,
      occupiedByPartyId: null,
      isDirty: false,
      durability: 100,
      luxury: 0,
      trendiness: 0,
      atmosphere: 0,
      auraRadius: 0,
      burnerSlots: 0,
      cost: 0,
    };
    const preview = previewPlacementSynergies(sim.furniture, candidate, undefined, sim.unlockedPlots);
    expect(preview.newlyActivated.some((c) => c.id === 'golden_triangle')).toBe(true);
    expect(preview.partnerFurnitureIds.length).toBeGreaterThanOrEqual(2);
    const stove = sim.furniture.find((f) => f.type === 'kitchen_stove')!;
    const pass = sim.furniture.find((f) => f.type === 'kitchen_pass')!;
    expect(preview.partnerFurnitureIds).toContain(stove.id);
    expect(preview.partnerFurnitureIds).toContain(pass.id);
  });

  it('earns live Kairosoft point drips with balanced settlement grants and caps pendingPopups at 32', () => {
    const sim = new BistroSimulation('newyork', '浮動點數測試', 'standard', false);
    sim.setRngSeed(99);
    // Test strict ring-buffer cap without draining
    for (let i = 0; i < 60; i++) {
      sim.pushPopup(0, 0, `+$${i * 10}`, 'cash', i * 10);
    }
    expect(sim.drainPopups().length).toBe(32);
    expect(sim.drainPopups().length).toBe(0);

    // Run a simulated business day and confirm live + settlement points are tracked & bounded
    const startPoints = { ...sim.kairoPoints };
    sim.setSpeed(1);
    let safety = 0;
    while (sim.dayPhase !== 'DAILY_SETTLEMENT' && safety < 6000) {
      sim.fixedTick(0.2);
      safety += 1;
    }
    expect(sim.dayPhase).toBe('DAILY_SETTLEMENT');
    const ledger = sim.latestLedger!;
    expect(ledger.liveKairoPoints).toBeDefined();
    expect(ledger.settlementKairoPoints).toBeDefined();

    const liveSum =
      ledger.liveKairoPoints!.culinary + ledger.liveKairoPoints!.appeal + ledger.liveKairoPoints!.craft;
    const setSum =
      ledger.settlementKairoPoints!.culinary +
      ledger.settlementKairoPoints!.appeal +
      ledger.settlementKairoPoints!.craft;
    expect(liveSum).toBeGreaterThanOrEqual(0);
    expect(setSum).toBeGreaterThanOrEqual(6);
    // Rebalanced daily total stays strictly reasonable (no runaway inflation)
    expect(ledger.liveKairoPoints!.culinary).toBeLessThanOrEqual(12);
    expect(ledger.liveKairoPoints!.appeal).toBeLessThanOrEqual(10);
    expect(ledger.liveKairoPoints!.craft).toBeLessThanOrEqual(10);
    expect(sim.kairoPoints.culinary - startPoints.culinary).toBeGreaterThanOrEqual(ledger.settlementKairoPoints!.culinary);
  });

  it('calibrates rotated seat anchors clear of counters, tabletops, backrests, and cushions across all dining furniture', () => {
    const mk = (type: FurnitureType, width: number, depth: number, rotation: 0 | 1 | 2 | 3): PlacedFurniture => ({
      id: `t_${type}_${rotation}`,
      type,
      tileX: 6,
      tileZ: 6,
      rotation,
      width,
      depth,
      seats: type === 'table_2' || type === 'table_marble_2' ? 2 : type === 'table_6' || type === 'table_royal_6' ? 6 : 4,
      occupiedByPartyId: null,
      isDirty: false,
      durability: 100,
      luxury: 0,
      trendiness: 0,
      atmosphere: 0,
      auraRadius: 0,
      burnerSlots: 0,
      cost: 1000,
    });

    // Standard tables (rot 0 & rot 1): chair style, strictly outside tabletop edge
    for (const [type, w, d, expectedCount, minClear] of [
      ['table_2', 1, 1, 2, 0.5],
      ['table_marble_2', 1, 1, 2, 0.5],
      ['table_4', 2, 1, 4, 0.5],
      ['table_luxury', 2, 1, 4, 0.5],
      ['table_6', 3, 1, 6, 0.5],
      ['table_royal_6', 3, 1, 6, 0.5],
    ] as const) {
      for (const rot of [0, 1] as const) {
        const item = mk(type, w, d, rot);
        const c = getFurnitureWorldCenter(item);
        const seats = getSeatWorldPositions(item);
        expect(seats.length).toBe(expectedCount);
        for (const s of seats) {
          expect(s.seatStyle).toBe('chair');
          expect(Number.isFinite(s.seatY)).toBe(true);
          expect(Number.isFinite(s.dishY)).toBe(true);
          expect(Number.isFinite(s.chairX)).toBe(true);
          expect(Number.isFinite(s.chairZ)).toBe(true);
          const shortAxisDist = Math.abs(s.faceX !== 0 ? s.x - c.x : s.z - c.z);
          expect(shortAxisDist).toBeGreaterThan(minClear);
        }
      }
    }

    // table_teppan_4: stools & guests sit cleanly OUTSIDE the counter box (>0.50) at rot 0 & rot 1
    for (const rot of [0, 1] as const) {
      const teppan = mk('table_teppan_4', 2, 1, rot);
      const c = getFurnitureWorldCenter(teppan);
      const seats = getSeatWorldPositions(teppan);
      expect(seats.length).toBe(4);
      for (const s of seats) {
        expect(s.seatStyle).toBe('stool');
        expect(s.seatY).toBeGreaterThanOrEqual(0.2);
        const seatDist = rot === 0 ? Math.abs(s.z - c.z) : Math.abs(s.x - c.x);
        const stoolDist = rot === 0 ? Math.abs(s.chairZ - c.z) : Math.abs(s.chairX - c.x);
        expect(seatDist).toBeGreaterThan(0.5);
        expect(stoolDist).toBeGreaterThan(0.5);
      }
    }

    // table_tatami_4: cushions & guests clear the low chabudai (>0.48) and stay inside 2x2 platform (<0.95)
    for (const rot of [0, 1] as const) {
      const tatami = mk('table_tatami_4', 2, 2, rot);
      const c = getFurnitureWorldCenter(tatami);
      const seats = getSeatWorldPositions(tatami);
      expect(seats.length).toBe(4);
      for (const s of seats) {
        expect(s.seatStyle).toBe('tatami');
        expect(s.seatY).toBeLessThanOrEqual(0.08);
        expect(s.dishY).toBeLessThan(0.65);
        const seatDist = rot === 0 ? Math.abs(s.z - c.z) : Math.abs(s.x - c.x);
        expect(seatDist).toBeGreaterThan(0.48);
        expect(seatDist).toBeLessThan(0.95);
      }
    }

    // table_booth_4: seats clear of both narrowed tabletop (>0.36) and backrest (<0.70)
    for (const rot of [0, 1] as const) {
      const booth = mk('table_booth_4', 2, 1, rot);
      const c = getFurnitureWorldCenter(booth);
      const seats = getSeatWorldPositions(booth);
      expect(seats.length).toBe(4);
      for (const s of seats) {
        expect(s.seatStyle).toBe('booth');
        const seatDist = rot === 0 ? Math.abs(s.z - c.z) : Math.abs(s.x - c.x);
        expect(seatDist).toBeGreaterThan(0.36);
        expect(seatDist).toBeLessThan(0.7);
      }
    }

    // Every stage's ambient seated customers stay strictly inside owned floor bounds
    for (const sc of SCENARIO_LIST) {
      const sim = new BistroSimulation(sc.id, sc.defaultName, 'standard', false);
      for (const party of sim.customers) {
        for (const m of party.members) {
          if (!m.isSitting) continue;
          const tile = worldToTile(m.x, m.z);
          expect(tile.tx).toBeGreaterThanOrEqual(0);
          expect(tile.tx).toBeLessThan(GRID_W);
          expect(tile.tz).toBeGreaterThanOrEqual(0);
          expect(tile.tz).toBeLessThan(GRID_H);
          expect(m.seatY).toBeDefined();
          expect(m.dishY).toBeDefined();
          expect(m.seatStyle).toBeDefined();
        }
      }
    }
  });

  it('registers 15 chef and 13 waiter painterly portraits and deduplicates the 10-person recruitment pool', () => {
    expect(CHEF_AVATARS.length).toBeGreaterThanOrEqual(15);
    expect(WAITER_AVATARS.length).toBeGreaterThanOrEqual(13);

    for (const key of [...CHEF_AVATARS, ...WAITER_AVATARS]) {
      const uri = SHOWCASE_ART[key];
      expect(typeof uri).toBe('string');
      expect(uri.startsWith('data:image/jpeg;base64,')).toBe(true);
    }

    const chefSet = new Set<string>(CHEF_AVATARS);
    const waiterSet = new Set<string>(WAITER_AVATARS);
    const excluded = new Set<string>(['chef-head', 'chef-steak', 'waiter-star', 'waiter-sakura']);
    let seed = 42;
    const rng = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 0x100000000;
    };

    const pool = generateRandomCandidatePool(rng, 10, 'paris', new Set(), 2, excluded);
    expect(pool.length).toBe(10);
    const seen = new Set<string>();
    for (const cand of pool) {
      expect(cand.avatarId).toBeDefined();
      expect(seen.has(cand.avatarId)).toBe(false);
      expect(excluded.has(cand.avatarId)).toBe(false);
      seen.add(cand.avatarId);
      if (cand.role === 'chef') {
        expect(chefSet.has(cand.avatarId)).toBe(true);
      } else {
        expect(waiterSet.has(cand.avatarId)).toBe(true);
      }
    }
  });

  it('builds and disposes all 49 FurnitureFactory 3D models cleanly with zero runtime errors and intact contact AO', () => {
    const prevDoc = (globalThis as unknown as { document?: unknown }).document;
    const prevImage = (globalThis as unknown as { Image?: unknown }).Image;
    const stubGrad = { addColorStop: () => {} };
    const stubCtx = {
      fillStyle: '',
      strokeStyle: '',
      lineWidth: 1,
      lineCap: 'butt',
      font: '',
      textAlign: 'left',
      globalAlpha: 1,
      fillRect: () => {},
      clearRect: () => {},
      strokeRect: () => {},
      beginPath: () => {},
      closePath: () => {},
      moveTo: () => {},
      lineTo: () => {},
      quadraticCurveTo: () => {},
      bezierCurveTo: () => {},
      arc: () => {},
      ellipse: () => {},
      roundRect: () => {},
      fill: () => {},
      stroke: () => {},
      save: () => {},
      restore: () => {},
      translate: () => {},
      rotate: () => {},
      scale: () => {},
      drawImage: () => {},
      fillText: () => {},
      createLinearGradient: () => stubGrad,
      createRadialGradient: () => stubGrad,
      getImageData: (_x: number, _y: number, w: number, h: number) => ({
        data: new Uint8ClampedArray(Math.max(4, w * h * 4)),
      }),
      putImageData: () => {},
    };
    (globalThis as unknown as { document: unknown }).document = {
      createElement: () => ({ width: 128, height: 128, getContext: () => stubCtx }),
    };
    (globalThis as unknown as { Image: unknown }).Image = class {
      onload: (() => void) | null = null;
      set src(_v: string) {}
    };

    try {
      const factory = new FurnitureFactory();
      expect(FURNITURE_CATALOG.length).toBeGreaterThanOrEqual(47);

      for (const entry of FURNITURE_CATALOG) {
        const item: PlacedFurniture = {
          id: `verify_${entry.type}`,
          type: entry.type,
          tileX: 4,
          tileZ: 4,
          rotation: 0,
          width: entry.width,
          depth: entry.depth,
          seats: entry.seats,
          occupiedByPartyId: null,
          isDirty: false,
          durability: 100,
          luxury: entry.luxury,
          trendiness: entry.trendiness,
          atmosphere: entry.atmosphere,
          auraRadius: entry.auraRadius,
          burnerSlots: entry.burnerSlots,
          cost: entry.cost,
        };
        const group = factory.buildMesh(item);
        let meshCount = 0;
        let hasValidMaterials = true;
        group.traverse((obj) => {
          const m = obj as { isMesh?: boolean; geometry?: unknown; material?: unknown };
          if (m.isMesh) {
            meshCount += 1;
            if (!m.geometry || !m.material) hasValidMaterials = false;
          }
        });
        expect(meshCount).toBeGreaterThanOrEqual(4);
        expect(hasValidMaterials).toBe(true);

        const ghost = factory.buildGhostMesh(entry.type, true, entry.width, entry.depth);
        factory.setGhostValid(ghost, false);
        factory.disposeGroup(ghost);
        factory.disposeGroup(group);
      }

      // Rebuild hero items after disposeGroup cycles to ensure shared cached geometries/materials remain intact
      const prepHero = factory.buildMesh({
        id: 'prep_recheck',
        type: 'kitchen_prep_table',
        tileX: 2,
        tileZ: 2,
        rotation: 0,
        width: 2,
        depth: 1,
        seats: 0,
        occupiedByPartyId: null,
        isDirty: false,
        durability: 100,
        luxury: 0,
        trendiness: 0,
        atmosphere: 0,
        auraRadius: 0,
        burnerSlots: 0,
        cost: 2800,
      });
      let prepMeshes = 0;
      prepHero.traverse((o) => {
        if ((o as { isMesh?: boolean }).isMesh) prepMeshes += 1;
      });
      expect(prepMeshes).toBeGreaterThanOrEqual(35);
      factory.disposeGroup(prepHero);
      factory.dispose();
    } finally {
      (globalThis as unknown as { document?: unknown }).document = prevDoc;
      (globalThis as unknown as { Image?: unknown }).Image = prevImage;
    }
  });

  it('registers all 16 new Phase 6C furniture pieces, supports place/sell, and exposes valid Phase 6A seat anchors', () => {
    const requiredIds: FurnitureType[] = [
      'booth_sofa_4',
      'marble_bistro_2',
      'hinoki_sushi_counter',
      'shoji_private_booth',
      'espresso_machine',
      'brick_pizza_oven',
      'pastry_showcase',
      'wine_cellar_rack',
      'waiting_bench',
      'umbrella_stand',
      'menu_chalkboard',
      'host_podium',
      'coat_rack_stand',
      'vintage_jukebox',
      'neon_hk_sign',
      'paper_lantern_stand',
      'koi_aquarium',
    ];
    const catalogTypes = new Set(FURNITURE_CATALOG.map((f) => f.type));
    expect(FURNITURE_CATALOG.length).toBeGreaterThanOrEqual(65);
    for (const id of requiredIds) {
      expect(catalogTypes.has(id)).toBe(true);
    }

    const sim = new BistroSimulation('tokyo', 'Phase 6C Test', 'sandbox', false);
    sim.unlockPlot('east_wing');

    // Place & sell each of the 16 new furniture items cleanly on empty east wing tiles
    for (const id of requiredIds) {
      const placed = sim.placeFurniture(id, 15, 3, 0);
      expect(placed.ok).toBe(true);
      const item = sim.furniture[sim.furniture.length - 1];
      expect(item.type).toBe(id);

      if (item.seats > 0) {
        const seats = getSeatWorldPositions(item);
        const center = getFurnitureWorldCenter(item);
        expect(seats.length).toBe(item.seats);
        for (const s of seats) {
          expect(Number.isFinite(s.seatY)).toBe(true);
          expect(Number.isFinite(s.dishY)).toBe(true);
          const dist = Math.abs(s.faceX !== 0 ? s.x - center.x : s.z - center.z);
          expect(dist).toBeGreaterThan(0.45);
        }
      }

      const sold = sim.sellFurniture(item.id);
      expect(sold.ok).toBe(true);
    }
  });

  it('expands equipment to 22 active-perk items and executes all 7 new tactical consumables + Workshop crafting', () => {
    expect(EQUIPMENT_CATALOG.length).toBe(22);
    expect(EQUIPMENT_CATALOG.filter((e) => e.slot === 'tool').length).toBe(12);
    expect(EQUIPMENT_CATALOG.filter((e) => e.slot === 'attire').length).toBe(10);
    expect(CONSUMABLE_CATALOG.length).toBe(12);

    // Every single equipment item must carry an active perkEffect
    for (const eq of EQUIPMENT_CATALOG) {
      expect(eq.perkLabel).toBeTruthy();
      expect(eq.perkEffect).toBeDefined();
      expect(Object.keys(eq.perkEffect ?? {}).length).toBeGreaterThan(0);
    }

    const sim = new BistroSimulation('tokyo', 'Perks & Consumables', 'standard', false);
    sim.cash = 100000;
    sim.kairoPoints = { culinary: 80, appeal: 80, craft: 80 };

    // Verify new equipment perks aggregate cleanly onto chef & waiter
    const chef = sim.staff.find((s) => s.hired && s.role === 'chef')!;
    const waiter = sim.staff.find((s) => s.hired && s.role === 'waiter')!;
    sim.ownedEquipment.push(
      { uid: 'eq_test_pda', defId: 'eq_wireless_pda', equippedByStaffId: null },
      { uid: 'eq_test_butler', defId: 'eq_butler_tailcoat', equippedByStaffId: null },
      { uid: 'eq_test_porta', defId: 'eq_gold_portafilter', equippedByStaffId: null },
      { uid: 'eq_test_robe', defId: 'eq_michelin_chef_robe', equippedByStaffId: null }
    );
    expect(sim.equipItem(waiter.id, 'eq_test_pda').ok).toBe(true);
    expect(sim.equipItem(waiter.id, 'eq_test_butler').ok).toBe(true);
    expect(sim.equipItem(chef.id, 'eq_test_porta').ok).toBe(true);
    expect(sim.equipItem(chef.id, 'eq_test_robe').ok).toBe(true);

    const wMods = getStaffTraitModifiers(waiter, sim.ownedEquipment);
    expect(wMods.orderDurationMult).toBeCloseTo(0.65, 2);
    expect(wMods.patienceRestoreBonus).toBe(10);
    expect(wMods.serviceScoreBonus).toBeGreaterThanOrEqual(15);

    const cMods = getStaffTraitModifiers(chef, sim.ownedEquipment);
    expect(cMods.drinkDessertSpeedBonus).toBeCloseTo(0.3, 2);
    expect(cMods.bonusApChance).toBeGreaterThan(0);
    expect(cMods.tasteBonus).toBeGreaterThanOrEqual(12);
    expect(cMods.vipEvalBonus).toBeGreaterThanOrEqual(12);

    // 1. cons_artisan_espresso (+50 stamina to all hired staff)
    expect(sim.craftConsumable('cons_artisan_espresso').ok).toBe(true);
    chef.stamina = 30;
    waiter.stamina = 40;
    expect(sim.useConsumable('cons_artisan_espresso').ok).toBe(true);
    expect(chef.stamina).toBe(80);
    expect(waiter.stamina).toBe(90);

    // 2. cons_morale_feast (+25 morale to all hired staff)
    expect(sim.craftConsumable('cons_morale_feast').ok).toBe(true);
    chef.morale = 50;
    waiter.morale = 60;
    expect(sim.useConsumable('cons_morale_feast').ok).toBe(true);
    expect(chef.morale).toBe(75);
    expect(waiter.morale).toBe(85);

    // 3. cons_deep_clean_kit (restores floor & restroom dirt to 0 and cleans dirty tables)
    expect(sim.craftConsumable('cons_deep_clean_kit').ok).toBe(true);
    sim.floorDirt = 65;
    sim.restroomDirt = 80;
    const anyTable = sim.furniture.find((f) => f.seats > 0)!;
    anyTable.isDirty = true;
    expect(sim.useConsumable('cons_deep_clean_kit').ok).toBe(true);
    expect(sim.floorDirt).toBe(0);
    expect(sim.restroomDirt).toBe(0);
    expect(anyTable.isDirty).toBe(false);

    // 4. cons_talent_scroll (+8 talent cap, max 99)
    expect(sim.craftConsumable('cons_talent_scroll').ok).toBe(true);
    chef.stats.talent = 76;
    expect(sim.useConsumable('cons_talent_scroll', chef.id).ok).toBe(true);
    expect(chef.stats.talent).toBe(84);

    // 5. cons_cryo_pack (0% perishable spoilage tonight)
    expect(sim.craftConsumable('cons_cryo_pack').ok).toBe(true);
    expect(sim.useConsumable('cons_cryo_pack').ok).toBe(true);
    expect(sim.cryoPreserveDays).toBe(1);
    const perishableDish = sim.dishes.find((d) => d.perishable && d.enabled)!;
    perishableDish.remainingStock = 15;
    const ledger = sim.endDay();
    expect(ledger.wasteCost).toBe(0);
    expect(perishableDish.remainingStock).toBe(15);

    // 6. cons_viral_reel (2 days traffic +35% & trendiness +12%)
    sim.startNextDay();
    expect(sim.cryoPreserveDays).toBe(0);
    expect(sim.craftConsumable('cons_viral_reel').ok).toBe(true);
    expect(sim.useConsumable('cons_viral_reel').ok).toBe(true);
    expect(sim.viralReelDays).toBe(2);

    // 7. cons_vip_invite (summons critic immediately while OPEN or queues guaranteedCriticNextDay)
    expect(sim.craftConsumable('cons_vip_invite').ok).toBe(true);
    expect(sim.useConsumable('cons_vip_invite').ok).toBe(true);
    const hasVipOrQueued =
      sim.customers.some((c) => c.isVip) || sim.guaranteedCriticNextDay;
    expect(hasVipOrQueued).toBe(true);
  });

  it('expands spatial synergies to 20 combos, activates/deactivates newly added combos cleanly, and keeps legacy v4 saves compatible', () => {
    expect(SYNERGY_COMBO_CATALOG.length).toBe(20);

    const sim = new BistroSimulation('tokyo', 'Synergy 20 Test', 'sandbox', false);
    sim.unlockPlot('east_wing');

    // Combo A: artisan_cafe (espresso_machine + pastry_showcase)
    expect(sim.placeFurniture('espresso_machine', 15, 2, 0).ok).toBe(true);
    expect(sim.placeFurniture('pastry_showcase', 16, 2, 0).ok).toBe(true);
    expect(sim.activeSynergies.some((c) => c.id === 'artisan_cafe')).toBe(true);
    expect(sim.synergyTotals.dessertOrderBonus).toBeGreaterThanOrEqual(0.15);
    expect(sim.synergyTotals.drinkDessertPriceTolBonus).toBeGreaterThanOrEqual(0.12);

    // Combo B: edomae_itamae (hinoki_sushi_counter + paper_lantern_stand)
    expect(sim.placeFurniture('hinoki_sushi_counter', 15, 5, 0).ok).toBe(true);
    expect(sim.placeFurniture('paper_lantern_stand', 18, 5, 0).ok).toBe(true);
    expect(sim.activeSynergies.some((c) => c.id === 'edomae_itamae')).toBe(true);
    expect(sim.synergyTotals.jpTasteBonus).toBeGreaterThanOrEqual(12);

    // Combo C: retro_diner_booth (booth_sofa_4 + vintage_jukebox) & hk_neon_noodle (+ neon_hk_sign)
    expect(sim.placeFurniture('booth_sofa_4', 15, 8, 0).ok).toBe(true);
    expect(sim.placeFurniture('vintage_jukebox', 17, 8, 0).ok).toBe(true);
    expect(sim.placeFurniture('neon_hk_sign', 14, 8, 0).ok).toBe(true);
    expect(sim.activeSynergies.some((c) => c.id === 'retro_diner_booth')).toBe(true);
    expect(sim.activeSynergies.some((c) => c.id === 'hk_neon_noodle')).toBe(true);
    expect(sim.synergyTotals.turnoverSpeedBonus).toBeGreaterThanOrEqual(0.12);

    // Combo D: aquatic_tranquility (koi_aquarium near 2 dining tables)
    expect(sim.placeFurniture('marble_bistro_2', 14, 10, 0).ok).toBe(true);
    expect(sim.placeFurniture('marble_bistro_2', 18, 10, 0).ok).toBe(true);
    expect(sim.placeFurniture('koi_aquarium', 15, 10, 0).ok).toBe(true);
    const koiItem = sim.furniture[sim.furniture.length - 1];
    expect(sim.activeSynergies.some((c) => c.id === 'aquatic_tranquility')).toBe(true);

    // Removing koi_aquarium cleanly deactivates aquatic_tranquility
    expect(sim.sellFurniture(koiItem.id).ok).toBe(true);
    expect(sim.activeSynergies.some((c) => c.id === 'aquatic_tranquility')).toBe(false);

    // Legacy v4 save payload without Phase 6C fields loads cleanly with zero errors
    const legacySim = new BistroSimulation('paris', 'Legacy V4', 'standard', false);
    const serialized = legacySim.serialize();
    delete serialized.cryoPreserveDays;
    delete serialized.viralReelDays;
    delete serialized.guaranteedCriticNextDay;
    expect(serialized.version).toBe(CURRENT_SAVE_VERSION);

    const restored = new BistroSimulation('tokyo', 'Placeholder', 'standard', false);
    restored.deserialize(serialized);
    expect(restored.restaurantName).toBe('Legacy V4');
    expect(restored.cryoPreserveDays).toBe(0);
    expect(restored.viralReelDays).toBe(0);
    expect(restored.guaranteedCriticNextDay).toBe(false);
    expect(restored.furniture.length).toBeGreaterThan(0);
  });

  it('adds 12 brand-new non-duplicate masterpiece paintings (including The Scream & Bedroom in Arles) wired into art synergies and Paris prestige', () => {
    const newMasterpieces: FurnitureType[] = [
      'art_the_scream',
      'art_vangogh_bedroom',
      'art_persistence_memory',
      'art_the_kiss',
      'art_nighthawks',
      'art_cafe_terrace',
      'art_birth_of_venus',
      'art_creation_of_adam',
      'art_qingming_scroll',
      'art_night_watch',
      'art_grande_jatte',
      'art_arnolfini_portrait',
    ];
    expect(newMasterpieces.length).toBe(12);

    // Zero duplicate furniture types across entire catalog
    const allTypes = FURNITURE_CATALOG.map((f) => f.type);
    expect(new Set(allTypes).size).toBe(allTypes.length);
    expect(FURNITURE_CATALOG.length).toBeGreaterThanOrEqual(77);

    // Total 20 artworks (8 existing + 12 net-new), all registered in MASTERPIECE_TYPES & isMasterpiecePainting
    const artCatalog = FURNITURE_CATALOG.filter((f) => f.category === 'art');
    expect(artCatalog.length).toBe(20);
    expect(MASTERPIECE_TYPES.size).toBe(20);
    for (const id of newMasterpieces) {
      expect(MASTERPIECE_TYPES.has(id)).toBe(true);
      expect(isMasterpiecePainting(id)).toBe(true);
    }

    const sim = new BistroSimulation('paris', 'Gallery 6D Test', 'sandbox', false);
    sim.unlockPlot('east_wing');
    sim.operations.uniformStyle = 'butler';

    // Place & sell all 12 new artworks cleanly
    for (const id of newMasterpieces) {
      const placed = sim.placeFurniture(id, 15, 3, 0);
      expect(placed.ok).toBe(true);
      const item = sim.furniture[sim.furniture.length - 1];
      expect(item.type).toBe(id);
      expect(sim.sellFurniture(item.id).ok).toBe(true);
    }

    // Verify new masterpieces activate gallery_salon, parisian_terrace, vip_reception & Paris Art & Dress Prestige Bonus!
    expect(sim.placeFurniture('art_the_scream', 18, 1, 0).ok).toBe(true);
    expect(sim.placeFurniture('marble_bistro_2', 19, 1, 0).ok).toBe(true); // touches east exterior window wall!
    expect(sim.placeFurniture('art_vangogh_bedroom', 15, 5, 0).ok).toBe(true);
    expect(sim.placeFurniture('table_luxury', 15, 6, 0).ok).toBe(true);
    expect(sim.placeFurniture('host_podium', 17, 1, 0).ok).toBe(true);
    expect(sim.placeFurniture('register', 15, 1, 0).ok).toBe(true);

    const caps = calcKitchenCapabilities(sim.furniture);
    expect(caps.paintingCount).toBeGreaterThanOrEqual(2);
    expect(isParisArtDressActive(SCENARIOS.paris, sim.furniture, sim.operations)).toBe(true);
    expect(sim.activeSynergies.some((c) => c.id === 'gallery_salon')).toBe(true);
    expect(sim.activeSynergies.some((c) => c.id === 'parisian_terrace')).toBe(true);
    expect(sim.activeSynergies.some((c) => c.id === 'vip_reception')).toBe(true);
  });

  it('brightens and warms the existing pooled Kitchen PointLight in LightingRig without adding extra lights or shadow casters', () => {
    const scene = new THREE.Scene();
    const rig = new LightingRig(scene);

    expect(rig.zoneLights.length).toBe(6);
    expect(rig.sun.castShadow).toBe(true);
    // Keep strictly 1 shadow-casting light in the entire rig (mobile 60 FPS guardrail)
    let shadowCasters = 0;
    scene.traverse((obj) => {
      if ((obj as THREE.Light).isLight && obj.castShadow) shadowCasters += 1;
    });
    expect(shadowCasters).toBe(1);

    const kitchenLight = rig.zoneLights[3];
    expect(kitchenLight.distance).toBeGreaterThanOrEqual(13);
    expect(kitchenLight.color.getHexString()).toBe('ffe4bc');

    // Noon (12:30): kitchen light stays distinctly brighter than dining lights so stainless gleams
    rig.update(12 * 60 + 30, 0);
    const noonKitchen = kitchenLight.intensity;
    const noonDining = rig.zoneLights[1].intensity;
    expect(noonKitchen).toBeGreaterThan(noonDining * 1.5);

    // Dinner service (20:00): warm golden kitchen illumination stays high
    rig.update(20 * 60, 0);
    expect(kitchenLight.intensity).toBeGreaterThan(noonKitchen);
  });
});




