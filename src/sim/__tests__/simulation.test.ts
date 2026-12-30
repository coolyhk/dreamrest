import { describe, expect, it } from 'vitest';
import { BistroSimulation } from '../BistroSimulation';
import { CUSTOMER_ARCHETYPES, SCENARIOS } from '../catalogs';
import {
  calcDecorMetrics,
  calcDishTasteScore,
  calcEntryProbability,
  calcFairPrice,
  calcKitchenCapabilities,
} from '../formulas';
import { buildBlockedGrid, canPlaceFurniture, findPath, GRID_H, GRID_W, validateLayoutReachability } from '../gridMath';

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
    expect(decor.seats).toBeGreaterThanOrEqual(20);
    expect(decor.burnerSlots).toBe(4);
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

    // Unlock East Wing and North Wing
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

    expect(sim.placeFurniture('kitchen_oven', 2, -4, 0).ok).toBe(true);
    expect(sim.placeFurniture('kitchen_fridge', 5, -4, 0).ok).toBe(true);
    expect(sim.placeFurniture('kitchen_sink', 7, -4, 0).ok).toBe(true);
    expect(sim.placeFurniture('kitchen_prep_table', 10, -4, 0).ok).toBe(true);
    expect(sim.placeFurniture('kitchen_dishwasher', 12, -4, 0).ok).toBe(true);
    expect(sim.placeFurniture('wine_bar', 2, -2, 0).ok).toBe(true);

    const afterCaps = calcKitchenCapabilities(sim.furniture);
    expect(afterCaps.burnerSlots).toBe(beforeCaps.burnerSlots + 1);
    expect(afterCaps.ovenTasteBonus).toBeGreaterThanOrEqual(10);
    expect(afterCaps.spoilageReduction).toBeGreaterThanOrEqual(0.7); // starter fridge + 2nd fridge = 70%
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
});
