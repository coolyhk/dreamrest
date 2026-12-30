import {
  CUSTOMER_ARCHETYPES,
  DISH_CATALOG,
  FURNITURE_BY_TYPE,
  HOURLY_TRAFFIC_CURVE,
  MARKETING_CAMPAIGNS,
  SCENARIOS,
  STAFF_BADGE_COLORS,
  STAFF_CATALOG,
  WEEKDAY_NAMES,
} from './catalogs';
import {
  calcCustomerEvaluation,
  calcDecorMetrics,
  calcDishTasteScore,
  calcEntryProbability,
  calcFairDailyWage,
  calcFairPrice,
  calcKitchenCapabilities,
  calcMagazineRank,
  calcUnitIngredientCost,
  clamp,
  getNextStarRequirements,
} from './formulas';
import {
  DEFAULT_UNLOCKED_PLOTS,
  DOOR_ENTRY_WORLD,
  DOOR_TILES,
  GRID_H,
  GRID_W,
  PLOT_BY_ID,
  QUEUE_TILES,
  STREET_MAX_X,
  STREET_MIN_X,
  STREET_Z,
  type BlockedGrid,
  buildBlockedGrid,
  canPlaceFurniture,
  canUnlockPlot,
  findAdjacentWalkableTile,
  findPath,
  getFurnitureWorldCenter,
  getRotatedFootprint,
  getSeatWorldPositions,
  tileToWorld,
  validateLayoutReachability,
  worldToTile,
} from './gridMath';
import type {
  ActiveCampaign,
  AutoRestockMode,
  CustomerArchetypeId,
  CustomerEntity,
  CustomerParty,
  DailyLedger,
  DayPhase,
  DishState,
  FloorStyle,
  FurnitureType,
  GameMode,
  HudSnapshot,
  KitchenOrder,
  OperationsConfig,
  OrderedItem,
  PlacedFurniture,
  PlotId,
  ScenarioId,
  SerializedGameState,
  SimEvent,
  SimSpeed,
  StaffMember,
  SurfaceTheme,
  TableclothStyle,
  TickerEvent,
  TickerSeverity,
  WallStyle,
  WeatherType,
} from './types';

let idCounter = 1;
function uid(prefix: string): string {
  idCounter += 1;
  return `${prefix}_${idCounter}`;
}

export class BistroSimulation {
  scenarioId: ScenarioId = 'newyork';
  gameMode: GameMode = 'standard';
  restaurantName = 'Paradise';
  dayPhase: DayPhase = 'OPEN';
  year = 1;
  month = 7;
  dayOfMonth = 1;
  weekday = 0; // 0 = 月 (一)
  dayIndex = 1;
  clockMinutes = 11 * 60 + 30;
  weather: WeatherType = 'SUNNY';
  tomorrowWeather: WeatherType = 'SUNNY';
  speed: SimSpeed = 1;

  cash = 320000;
  loanBalance = 0;
  starRating = 1;
  fame = 28;
  magazineRank = 38;
  cumulativeGuests = 75;
  evalHistory: number[] = [215, 224, 210, 228];

  floorDirt = 8;
  restroomDirt = 12;
  unlockedPlots: PlotId[] = [...DEFAULT_UNLOCKED_PLOTS];

  surfaces: SurfaceTheme = {
    floorStyle: 'terrazzo',
    wallStyle: 'brick_walnut',
    tableclothStyle: 'peach',
  };

  operations: OperationsConfig = {
    openHour: 11,
    closeHour: 22,
    acTemp: 'NORMAL',
    bgmStyle: 'AUTO',
    uniformStyle: 'vest',
    autoRestockMode: 'SMART_FORECAST',
    acceptingGuests: true,
    restroomCleanInterval: 60,
  };

  dishes: DishState[] = [];
  staff: StaffMember[] = [];
  furniture: PlacedFurniture[] = [];
  customers: CustomerParty[] = [];
  kitchenOrders: KitchenOrder[] = [];
  activeCampaigns: ActiveCampaign[] = [];
  ticker: TickerEvent[] = [];
  ledgerHistory: DailyLedger[] = [];
  latestLedger: DailyLedger | null = null;

  // Today's counters
  todayGuests = 0;
  todayGuestsLost = 0;
  todayFoodSales = 0;
  todayDrinkSales = 0;
  todayTips = 0;
  todayIngredientSpent = 0;
  todayCleaningCost = 0;
  todayRepairCost = 0;
  todayAdSpent = 0;
  todayEvals: number[] = [];
  yesterdaySoldMap: Record<string, number> = {};
  recentSalesHistory: Array<Record<string, number>> = [];

  // Runtime timers & events
  marketPriceIndex = 1.0;
  activeEventBanner: string | null = null;
  activeEventDaysLeft = 0;
  hasPathWarning = false;
  pathWarningText: string | null = null;

  private simAccum = 0;
  private spawnTimer = 0.8;
  private vipCooldownDays = 4;
  private restroomCleanTimer = 0;
  private pendingEvents: SimEvent[] = [];
  private rngState = 20261230;
  private closingDrainMins = 0;

  constructor(scenarioId: ScenarioId = 'newyork', customName?: string, mode: GameMode = 'standard', demoMode = false) {
    this.startNewGame(scenarioId, customName, mode, demoMode);
  }

  private rng(): number {
    this.rngState = (this.rngState * 1664525 + 1013904223) >>> 0;
    return this.rngState / 4294967296;
  }

  setRngSeed(seed: number): void {
    this.rngState = seed >>> 0;
  }

  getScenario() {
    return SCENARIOS[this.scenarioId];
  }

  startNewGame(scenarioId: ScenarioId, customName?: string, mode: GameMode = 'standard', demoMode = false): void {
    const scenario = SCENARIOS[scenarioId];
    this.scenarioId = scenarioId;
    this.gameMode = mode;
    this.restaurantName = (customName ?? scenario.defaultName).trim() || scenario.defaultName;
    this.year = 1;
    this.month = 7;
    this.dayOfMonth = 1;
    this.weekday = 0;
    this.dayIndex = 1;
    this.clockMinutes = scenario.id === 'newyork' ? 11 * 60 + 20 : 11 * 60;
    this.dayPhase = 'OPEN';
    this.weather = 'SUNNY';
    this.tomorrowWeather = this.rollWeather();
    this.speed = 1;

    this.cash = mode === 'sandbox' ? 9999999 : scenario.startingCash;
    this.loanBalance = 0;
    this.starRating = scenario.id === 'newyork' ? 2 : 1;
    this.fame = scenario.id === 'paris' ? 35 : scenario.id === 'newyork' ? 32 : 24;
    this.magazineRank = 38;
    this.cumulativeGuests = 0;
    this.evalHistory = [212, 220, 218];
    this.floorDirt = 4;
    this.restroomDirt = 6;
    this.unlockedPlots = [...DEFAULT_UNLOCKED_PLOTS];
    this.marketPriceIndex = 1.0;
    this.activeEventBanner = null;
    this.activeEventDaysLeft = 0;

    this.surfaces = {
      floorStyle: scenario.floorStyle,
      wallStyle: scenario.wallStyle,
      tableclothStyle: scenario.tableclothStyle,
    };

    this.operations = {
      openHour: 11,
      closeHour: 22,
      acTemp: 'NORMAL',
      bgmStyle: 'AUTO',
      uniformStyle: 'vest',
      autoRestockMode: 'SMART_FORECAST',
      acceptingGuests: true,
      restroomCleanInterval: 60,
    };

    this.dishes = DISH_CATALOG.map((d) => {
      const price = Math.round((d.baseFairPrice * scenario.priceToleranceMult) / 5) * 5;
      return {
        ...d,
        enabled: d.starterEnabled,
        price,
        prepStock: d.starterEnabled ? d.starterStock : 0,
        remainingStock: d.starterEnabled ? d.starterStock : 0,
        qualityTier: 3,
        portionLevel: 3,
        richness: d.defaultRichness,
        oiliness: d.defaultOiliness,
        spice: d.defaultSpice,
        configuredCookTime: d.idealCookTime,
        masteryXp: 0,
        soldToday: 0,
        revenueToday: 0,
        lowStockWarned: false,
        soldOutWarned: false,
        totalSoldAllTime: 0,
      };
    });

    // Starter Staff
    let colorIdx = 0;
    this.staff = STAFF_CATALOG.map((s) => {
      const hired = Boolean(s.starterHired);
      const isWaiter = s.role === 'waiter';
      const badgeColor = isWaiter ? STAFF_BADGE_COLORS[colorIdx++ % STAFF_BADGE_COLORS.length] : '#F5ECE0';
      const spawn = isWaiter
        ? s.id === 'waiter_satomi'
          ? tileToWorld(7, 9)
          : tileToWorld(6, 6)
        : s.id === 'chef_kobayashi'
          ? tileToWorld(10, 8)
          : tileToWorld(10, 10);
      return {
        ...s,
        hired,
        stamina: 100,
        morale: 76,
        xp: 0,
        level: 1,
        duties: isWaiter
          ? s.id === 'waiter_satomi'
            ? { host: true, cashier: true, serve: true, clean: false }
            : { host: false, cashier: false, serve: true, clean: true }
          : { host: false, cashier: false, serve: false, clean: false },
        badgeColor,
        state: 'IDLE',
        x: spawn.x,
        z: spawn.z,
        facing: { x: -1, z: 0 },
        path: [],
        carryDishId: null,
        carryOrderId: null,
        assignedTaskId: null,
        taskTimer: 0,
        taskDuration: 0,
        targetX: spawn.x,
        targetZ: spawn.z,
        lastRaiseDay: -20,
      };
    });

    // Starter Layout honoring Bistro 2 Paradise!
    this.furniture = [];
    this.addStarterFurniture('register', 7, 10, 0);
    this.addStarterFurniture('kitchen_pass', 9, 8, 0);
    this.addStarterFurniture('kitchen_stove', 11, 8, 0);
    this.addStarterFurniture('kitchen_stove', 11, 10, 0);
    this.addStarterFurniture('kitchen_fridge', 13, 7, 0);
    this.addStarterFurniture('restroom', 12, 0, 0);

    // Classic spacious dining tables (24 seats)
    this.addStarterFurniture('table_4', 4, 2, 0);
    this.addStarterFurniture('table_4', 8, 2, 0);
    this.addStarterFurniture('table_4', 4, 5, 0);
    this.addStarterFurniture('table_4', 8, 5, 0);
    this.addStarterFurniture('table_2', 1, 3, 0);
    this.addStarterFurniture('table_2', 1, 6, 0);
    this.addStarterFurniture('table_2', 1, 9, 0);
    this.addStarterFurniture('table_2', 6, 8, 0);

    // Warm decor accents
    this.addStarterFurniture('plant_boxwood', 0, 0, 0);
    this.addStarterFurniture('plant_boxwood', 0, 11, 0);
    this.addStarterFurniture('painting_easel', 3, 0, 0);
    this.addStarterFurniture('lamp_floor', 6, 0, 0);
    this.addStarterFurniture('jukebox', 9, 0, 0);
    this.addStarterFurniture('lamp_floor', 13, 5, 0);
    this.addStarterFurniture('plant_boxwood', 10, 0, 0);

    this.customers = [];
    this.kitchenOrders = [];
    this.activeCampaigns = [];
    this.ledgerHistory = [];
    this.latestLedger = null;
    this.ticker = [];
    this.yesterdaySoldMap = {};
    this.recentSalesHistory = [];

    this.resetDailyCounters();
    this.recheckPathWarning();

    // Seed initial passersby and diners so the bistro feels alive on frame 1!
    this.seedAmbientScene(demoMode ? 4 : 2);
    this.pushTicker('info', `歡迎光臨「${this.restaurantName}」！今日開始營業。`);
    if (scenario.id === 'newyork') {
      this.pushTicker('warning', '「炸雞」的材料所剩不多了。', {
        quickAction: { label: '補貨', panel: 'inventory', filterId: 'fried_chicken' },
      });
    }
    this.pendingEvents.push({ type: 'day_open' });
  }

  private addStarterFurniture(type: FurnitureType, tileX: number, tileZ: number, rotation: 0 | 1 | 2 | 3): void {
    const def = FURNITURE_BY_TYPE[type];
    if (!def) return;
    this.furniture.push({
      id: uid('furn'),
      type,
      tileX,
      tileZ,
      rotation,
      width: def.width,
      depth: def.depth,
      seats: def.seats,
      occupiedByPartyId: null,
      isDirty: false,
      durability: 100,
      luxury: def.luxury,
      trendiness: def.trendiness,
      atmosphere: def.atmosphere,
      auraRadius: def.auraRadius,
      burnerSlots: def.burnerSlots,
      cost: def.cost,
    });
  }

  private resetDailyCounters(): void {
    this.todayGuests = 0;
    this.todayGuestsLost = 0;
    this.todayFoodSales = 0;
    this.todayDrinkSales = 0;
    this.todayTips = 0;
    this.todayIngredientSpent = 0;
    this.todayCleaningCost = 0;
    this.todayRepairCost = 0;
    this.todayAdSpent = 0;
    this.todayEvals = [];
    this.closingDrainMins = 0;
    this.restroomCleanTimer = 0;
    for (const d of this.dishes) {
      d.soldToday = 0;
      d.revenueToday = 0;
      d.lowStockWarned = false;
      d.soldOutWarned = false;
    }
  }

  private seedAmbientScene(seatedParties: number): void {
    // Sidewalk strollers for instant life along the crimson red carpet
    for (let i = 0; i < 4; i++) {
      const p = this.createParty(false);
      p.x = -8 + i * 4.5;
      p.z = STREET_Z + (i % 2 === 0 ? -0.35 : 0.35);
      p.streetDir = i % 2 === 0 ? 1 : -1;
      p.facing = { x: p.streetDir, z: 0 };
      for (const m of p.members) {
        m.x = p.x + (m.seatIndex - 0.5) * 0.45;
        m.z = p.z;
        m.facing = { x: p.streetDir, z: 0 };
      }
      this.customers.push(p);
    }

    // Seed a couple of seated parties enjoying meals
    const openTables = this.furniture.filter((f) => f.seats >= 2 && !f.occupiedByPartyId);
    for (let i = 0; i < Math.min(seatedParties, openTables.length); i++) {
      const table = openTables[i];
      const party = this.createParty(false, Math.min(2, table.seats));
      party.entryEvaluated = true;
      party.assignedTableId = table.id;
      table.occupiedByPartyId = party.id;
      const seats = getSeatWorldPositions(table);
      const center = getFurnitureWorldCenter(table);
      party.x = center.x;
      party.z = center.z;
      party.state = i % 2 === 0 ? 'EATING' : 'WAIT_FOR_WAITER_ORDER';
      party.stateTimer = i % 2 === 0 ? 14 : 0;
      party.members.forEach((m, idx) => {
        const s = seats[idx % seats.length];
        m.x = s.x;
        m.z = s.z;
        m.facing = { x: s.faceX, z: s.faceZ };
        m.isSitting = true;
        if (party.state === 'EATING') {
          m.isEating = true;
          m.dishId = i === 0 ? 'hamburg_steak' : 'omurice';
        }
      });
      if (party.state === 'EATING') {
        party.bubbleDishId = i === 0 ? 'hamburg_steak' : 'omurice';
        party.orders = party.members.map(() => ({
          dishId: i === 0 ? 'hamburg_steak' : 'omurice',
          orderId: uid('ord'),
          pricePaid: 240,
          tasteScore: 76,
          ready: true,
          served: true,
          cookedByChefId: this.staff.find((s) => s.role === 'chef' && s.hired)?.id,
        }));
        party.billTotal = party.orders.reduce((s, o) => s + o.pricePaid, 0);
      } else {
        party.bubbleDishId = 'fried_chicken';
      }
      this.customers.push(party);
    }
  }

  private rollWeather(): WeatherType {
    const r = this.rng();
    if (r < 0.62) return 'SUNNY';
    if (r < 0.85) return 'CLOUDY';
    return 'RAIN';
  }

  drainEvents(): SimEvent[] {
    if (this.pendingEvents.length === 0) return [];
    const copy = this.pendingEvents;
    this.pendingEvents = [];
    return copy;
  }

  formatClock(mins = this.clockMinutes): string {
    const total = Math.floor(mins);
    const h = Math.floor(total / 60) % 24;
    const m = total % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }

  pushTicker(
    severity: TickerSeverity,
    message: string,
    opts?: Pick<TickerEvent, 'focusTarget' | 'quickAction'>
  ): void {
    this.ticker.unshift({
      id: uid('tk'),
      timestamp: this.formatClock(),
      severity,
      message,
      focusTarget: opts?.focusTarget,
      quickAction: opts?.quickAction,
    });
    if (this.ticker.length > 24) {
      this.ticker.length = 24;
    }
  }

  setSpeed(speed: SimSpeed): void {
    this.speed = speed;
  }

  step(dtRealSec: number): void {
    if (this.speed === 0 || this.dayPhase === 'DAILY_SETTLEMENT' || this.dayPhase === 'PRE_OPEN') {
      return;
    }
    const clampedDt = Math.min(0.15, dtRealSec);
    this.simAccum += clampedDt * this.speed;
    const FIXED = 0.1; // 10 Hz deterministic logical tick
    let steps = 0;
    while (this.simAccum >= FIXED && steps < 8) {
      this.simAccum -= FIXED;
      this.fixedTick(FIXED);
      steps += 1;
    }
  }

  /** Advance one deterministic 0.1s @ 1x logical tick (0.2 sim minutes per tick = 2 sim min/sec @ 1x) */
  fixedTick(dtSimSec: number): void {
    const dSimMin = dtSimSec * 2.0; // 1 real sec = 2 sim minutes at 1x!
    this.clockMinutes += dSimMin;

    // Close entrance on schedule
    const closeMin = this.operations.closeHour * 60;
    if (this.dayPhase === 'OPEN' && this.clockMinutes >= closeMin) {
      this.dayPhase = 'CLOSING_DRAIN';
      this.pushTicker('info', '已到達打烊時間，不再接待新客人。');
    }

    if (this.dayPhase === 'CLOSING_DRAIN') {
      this.closingDrainMins += dSimMin;
      const seatedOrWaiting = this.customers.some(
        (p) => p.state !== 'PASS_BY' && p.state !== 'LEAVING' && p.state !== 'LEAVE_ANGRY'
      );
      if (!seatedOrWaiting || this.closingDrainMins >= 85) {
        this.endDay();
        return;
      }
    }

    // Restroom scheduled cleanup timer
    this.restroomCleanTimer += dSimMin;

    // Spawn street passersby
    if (this.dayPhase === 'OPEN') {
      this.spawnTimer -= dtSimSec;
      if (this.spawnTimer <= 0) {
        const scenario = this.getScenario();
        const kitchenPop = calcKitchenCapabilities(this.furniture);
        const hr = Math.floor(this.clockMinutes / 60);
        const hMult = HOURLY_TRAFFIC_CURVE[hr] ?? 0.6;
        const isWeekend = this.weekday >= 5;
        const dayMult = isWeekend ? scenario.weekendBoost : scenario.weekdayBoost;
        const weatherMult = this.weather === 'RAIN' ? 0.72 : this.weather === 'CLOUDY' ? 0.94 : 1.0;
        const adTrafficMult = this.activeCampaigns.reduce((acc, c) => {
          const def = MARKETING_CAMPAIGNS.find((m) => m.id === c.id);
          return acc * (def?.trafficMult ?? 1);
        }, 1);
        const popTrafficMult = 1 + kitchenPop.totalPopularityBonus * 0.008;
        const partiesPerRealSec =
          (scenario.baseFootTraffic * hMult * dayMult * weatherMult * adTrafficMult * popTrafficMult) / 140;
        const nextDelay = clamp((1.0 / Math.max(0.18, partiesPerRealSec)) * (0.7 + this.rng() * 0.6), 1.2, 5.5);
        this.spawnTimer = nextDelay;

        const streetCount = this.customers.filter((p) => p.state === 'PASS_BY').length;
        if (streetCount < 8 && this.customers.length < 24) {
          const vipBoost =
            this.activeCampaigns.reduce(
              (a, c) => a + (MARKETING_CAMPAIGNS.find((m) => m.id === c.id)?.vipBoost ?? 0),
              0
            ) + kitchenPop.artVipBoost;
          const spawnVip = this.vipCooldownDays <= 0 && this.rng() < 0.03 + vipBoost * 0.06;
          const party = this.createParty(spawnVip);
          if (spawnVip) this.vipCooldownDays = 4;
          this.customers.push(party);
        }
      }
    }

    const blocked = buildBlockedGrid(this.furniture, undefined, this.unlockedPlots);
    const congestion = this.computeCongestionMap();
    const kitchen = calcKitchenCapabilities(this.furniture);

    this.tickCustomers(dtSimSec, dSimMin, blocked, congestion);
    this.tickChefs(dSimMin);
    this.tickWaiters(dtSimSec, dSimMin, blocked, congestion);
    this.tickKitchenPass(dSimMin);

    // Light ambient dust & stamina drain (Prep Tables, AC Towers & Staff Coffee Machine reduce fatigue & recover stamina!)
    const staffDrainRate = (this.operations.closeHour - this.operations.openHour > 11 ? 1.35 : 1.0) * (dSimMin / 60);
    for (const s of this.staff) {
      if (!s.hired) continue;
      const busy = s.state !== 'IDLE';
      const roleSave = s.role === 'chef' ? kitchen.staminaSaveMult : Math.max(0.7, 1 - kitchen.coffeeMachineCount * 0.15 - kitchen.acTowerCount * 0.06);
      if (!busy && kitchen.staffRecoveryBonus > 0) {
        s.stamina = clamp(s.stamina + 4.5 * kitchen.staffRecoveryBonus * (dSimMin / 60), 5, 100);
      } else {
        const drain = (7.2 - 3.2 * (s.stats.endurance / 100)) * (busy ? 1.25 : 0.55) * staffDrainRate * roleSave;
        s.stamina = clamp(s.stamina - drain, 5, 100);
      }
    }

    // Prune departed parties
    this.customers = this.customers.filter((p) => {
      if (p.state === 'PASS_BY' || p.state === 'LEAVING' || p.state === 'LEAVE_ANGRY') {
        if (p.x < STREET_MIN_X - 2 || p.x > STREET_MAX_X + 2) return false;
      }
      return true;
    });
  }

  private computeCongestionMap(): Map<string, number> {
    const map = new Map<string, number>();
    for (const s of this.staff) {
      if (!s.hired) continue;
      const t = worldToTile(s.x, s.z);
      const k = `${t.tx},${t.tz}`;
      map.set(k, (map.get(k) ?? 0) + 1);
    }
    return map;
  }

  private pickWeightedArchetype(forceVip: boolean): CustomerArchetypeId {
    if (forceVip) return 'FOOD_CRITIC_VIP';
    const hr = Math.floor(this.clockMinutes / 60);
    const isLunch = hr >= 11 && hr <= 14;
    const isDinner = hr >= 17 && hr <= 21;
    const isWeekend = this.weekday >= 5;

    const weights: Array<{ id: CustomerArchetypeId; w: number }> = [
      { id: 'STUDENT', w: this.scenarioId === 'tokyo' ? 24 : 16 },
      { id: 'OFFICE_WORKER', w: isLunch || this.scenarioId === 'hongkong' ? 30 : 18 },
      { id: 'COUPLE', w: isDinner || isWeekend ? 24 : 10 },
      { id: 'FAMILY', w: isWeekend ? 22 : 12 },
      { id: 'SENIOR', w: isLunch ? 14 : 9 },
      { id: 'TOURIST_GROUP', w: this.scenarioId === 'newyork' ? 22 : 12 },
      { id: 'WEALTHY_DINER', w: this.scenarioId === 'paris' ? 24 : this.starRating >= 2 ? 15 : 6 },
    ];
    const total = weights.reduce((a, b) => a + b.w, 0);
    let r = this.rng() * total;
    for (const item of weights) {
      r -= item.w;
      if (r <= 0) return item.id;
    }
    return 'OFFICE_WORKER';
  }

  private createParty(forceVip: boolean, forcedSize?: number): CustomerParty {
    const archetypeId = this.pickWeightedArchetype(forceVip);
    const arch = CUSTOMER_ARCHETYPES[archetypeId];
    let size = forcedSize ?? 2;
    if (!forcedSize) {
      const total = arch.partySizes.reduce((a, b) => a + b.weight, 0);
      let r = this.rng() * total;
      for (const ps of arch.partySizes) {
        r -= ps.weight;
        if (r <= 0) {
          size = ps.size;
          break;
        }
      }
    }

    const streetDir: 1 | -1 = this.rng() < 0.5 ? 1 : -1;
    const startX = streetDir === 1 ? STREET_MIN_X : STREET_MAX_X;
    const startZ = STREET_Z + (this.rng() - 0.5) * 0.9;
    const partyId = uid('pty');
    const members: CustomerEntity[] = [];
    for (let i = 0; i < size; i++) {
      const spriteKey = arch.spriteKeys[(i + Math.floor(this.rng() * arch.spriteKeys.length)) % arch.spriteKeys.length];
      members.push({
        id: uid('cust'),
        partyId,
        seatIndex: i,
        spriteKey,
        x: startX - streetDir * i * 0.48,
        z: startZ,
        facing: { x: streetDir, z: 0 },
        isSitting: false,
        isEating: false,
        eatProgress: 0,
        dishId: null,
      });
    }

    const maxPatience = Math.round(100 * arch.patienceScale);
    return {
      id: partyId,
      archetypeId,
      size,
      members,
      state: 'PASS_BY',
      stateTimer: 0,
      x: startX,
      z: startZ,
      facing: { x: streetDir, z: 0 },
      path: [],
      assignedTableId: null,
      patience: maxPatience,
      maxPatience,
      minPatienceRatio: 1,
      orders: [],
      billTotal: 0,
      tipAmount: 0,
      thoughtText: null,
      reaction: null,
      reactionTimer: 0,
      bubbleDishId: null,
      entryEvaluated: false,
      waiterAssignedId: null,
      sawDirtyTable: false,
      sawDirtyRestroom: false,
      waiterCharmSample: 60,
      waiterExhaustedSample: false,
      soldOutHit: false,
      pairedDrinkBonus: false,
      dreamDishOrdered: false,
      visitedRestroom: false,
      isVip: archetypeId === 'FOOD_CRITIC_VIP',
      streetDir,
    };
  }

  getAverageEvaluation(): number {
    const src = this.todayEvals.length > 0 ? [...this.evalHistory.slice(-10), ...this.todayEvals] : this.evalHistory;
    if (src.length === 0) return 210;
    return Math.round(src.reduce((a, b) => a + b, 0) / src.length);
  }

  private getInStockMainDishes(): DishState[] {
    return this.dishes.filter(
      (d) =>
        d.enabled &&
        d.remainingStock > 0 &&
        (d.category === 'PASTA_RICE' || d.category === 'GRILL_FRIED' || d.category === 'DREAM')
    );
  }

  private findCompatibleTable(partySize: number): PlacedFurniture | null {
    const free = this.furniture.filter(
      (f) => f.seats >= partySize && !f.occupiedByPartyId && !f.isDirty
    );
    if (free.length === 0) return null;
    free.sort((a, b) => a.seats - b.seats);
    return free[0];
  }

  private tickCustomers(
    dtSimSec: number,
    dSimMin: number,
    blocked: BlockedGrid,
    congestion: Map<string, number>
  ): void {
    const walkSpeed = 1.95 * dtSimSec;
    const decor = calcDecorMetrics(this.furniture, this.surfaces, this.operations, this.floorDirt, this.restroomDirt);
    const kitchenCaps = calcKitchenCapabilities(this.furniture);
    const mains = this.getInStockMainDishes();
    const weightedPrice =
      mains.length > 0 ? mains.reduce((s, d) => s + d.price, 0) / mains.length : 250;
    const adEntryBonus = this.activeCampaigns.reduce(
      (a, c) => a + (MARKETING_CAMPAIGNS.find((m) => m.id === c.id)?.entryBonus ?? 0),
      0
    );
    const queueCount = this.customers.filter((p) => p.state === 'WAIT_FOR_HOST').length;

    for (const party of this.customers) {
      const arch = CUSTOMER_ARCHETYPES[party.archetypeId];
      if (party.reactionTimer > 0) {
        party.reactionTimer -= dtSimSec;
        if (party.reactionTimer <= 0) party.reaction = null;
      }

      switch (party.state) {
        case 'PASS_BY': {
          party.x += party.streetDir * walkSpeed * 0.9;
          party.facing = { x: party.streetDir, z: 0 };
          this.syncMembersFollow(party, true);

          if (!party.entryEvaluated && Math.abs(party.x - DOOR_ENTRY_WORLD.x) < 1.1) {
            party.entryEvaluated = true;
            const prob =
              party.isVip
                ? 0.95
                : calcEntryProbability(arch, {
                    starRating: this.starRating,
                    fame: this.fame,
                    avgCustomerRating: this.getAverageEvaluation(),
                    adEntryBonus,
                    popularityBonus: kitchenCaps.totalPopularityBonus,
                    queueCapacityBonus: kitchenCaps.queueCapacityBonus,
                    decor,
                    weightedMenuPrice: weightedPrice,
                    menuVarietyCount: mains.length,
                    hasCompatibleSeat: Boolean(this.findCompatibleTable(party.size)),
                    waitQueueLength: queueCount,
                    minutesUntilClose: this.operations.closeHour * 60 - this.clockMinutes,
                    acceptingGuests: this.operations.acceptingGuests && this.dayPhase === 'OPEN',
                  });
            if (this.rng() < prob) {
              party.state = 'APPROACH_DOOR';
              party.thoughtText = party.isVip ? '讓我來品鑑一下這間名店！' : '聽說這間洋食屋很不錯！';
            }
          }
          break;
        }
        case 'APPROACH_DOOR': {
          const arrived = this.moveTowardWorld(party, DOOR_ENTRY_WORLD.x, DOOR_ENTRY_WORLD.z, walkSpeed);
          this.syncMembersFollow(party, true);
          if (arrived) {
            this.pendingEvents.push({ type: 'door_enter', x: party.x, z: party.z });
            if (party.isVip) {
              this.pendingEvents.push({ type: 'vip_arrival', x: party.x, z: party.z });
              this.pushTicker('vip', '美食評論家進入餐廳！請務必用心款待！', {
                focusTarget: { type: 'customer', id: party.id, x: party.x, z: party.z },
              });
            }
            const qSlot = QUEUE_TILES[Math.min(queueCount, QUEUE_TILES.length - 1)];
            const qWorld = tileToWorld(qSlot.tx, qSlot.tz);
            party.path = findPath(blocked, worldToTile(party.x, party.z), qSlot, congestion);
            party.state = 'WAIT_FOR_HOST';
            party.thoughtText = '等候帶位中…';
            // Soft position shift if path empty
            if (party.path.length === 0) {
              party.x = qWorld.x;
              party.z = qWorld.z;
            }
          }
          break;
        }
        case 'WAIT_FOR_HOST': {
          this.followPath(party, walkSpeed, blocked);
          this.syncMembersFollow(party, true);
          const drain = this.findCompatibleTable(party.size) ? 2.8 : 2.1;
          this.drainPatience(party, drain * dSimMin, '等帶位好久喔…');
          break;
        }
        case 'WALK_TO_SEAT': {
          const done = this.followPath(party, walkSpeed * 1.1, blocked);
          this.syncMembersFollow(party, true);
          if (done) {
            const table = this.furniture.find((f) => f.id === party.assignedTableId);
            if (!table) {
              party.state = 'LEAVING';
              break;
            }
            const seats = getSeatWorldPositions(table);
            const c = getFurnitureWorldCenter(table);
            party.x = c.x;
            party.z = c.z;
            party.members.forEach((m, i) => {
              const s = seats[i % seats.length];
              m.x = s.x;
              m.z = s.z;
              m.facing = { x: s.faceX, z: s.faceZ };
              m.isSitting = true;
            });
            party.state = 'SEATED_DECIDING';
            party.stateTimer = 4 + this.rng() * 5;
            party.thoughtText = '正在瀏覽菜單…';
          }
          break;
        }
        case 'SEATED_DECIDING': {
          party.stateTimer -= dSimMin;
          if (party.stateTimer <= 0) {
            party.state = 'WAIT_FOR_WAITER_ORDER';
            party.bubbleDishId = this.previewDesiredDishId(arch);
            party.thoughtText = '請問可以點餐嗎？';
          }
          break;
        }
        case 'WAIT_FOR_WAITER_ORDER': {
          this.drainPatience(party, 3.2 * dSimMin, '請問可以點餐了嗎？');
          break;
        }
        case 'ORDERED_WAIT_FOOD': {
          const waitedLong = party.patience < party.maxPatience * 0.55;
          this.drainPatience(party, (waitedLong ? 2.1 : 1.3) * dSimMin, '餐點怎麼還沒來…');
          break;
        }
        case 'EATING': {
          party.stateTimer -= dSimMin;
          for (const m of party.members) {
            m.isEating = true;
            m.eatProgress = clamp(m.eatProgress + dSimMin / Math.max(10, arch.eatMin), 0, 1);
          }
          if (this.rng() < 0.015) {
            this.pendingEvents.push({ type: 'eat_bite', x: party.x, z: party.z });
          }
          if (party.stateTimer <= 0) {
            for (const m of party.members) m.isEating = false;
            party.bubbleDishId = null;
            party.state = 'POST_MEAL_CHAT';
            party.stateTimer = arch.chatMin * (0.6 + this.rng() * 0.7);
            const avgTaste =
              party.orders.length > 0
                ? party.orders.reduce((s, o) => s + o.tasteScore, 0) / party.orders.length
                : 65;
            if (avgTaste >= 72) {
              party.reaction = 'heart';
              party.reactionTimer = 3.2;
              party.thoughtText = '這道菜真是太美味了！';
              this.pendingEvents.push({ type: 'customer_happy', x: party.x, z: party.z });
              this.pendingEvents.push({ type: 'particle_burst', x: party.x, z: party.z, burst: 'heart' });
            } else if (avgTaste < 45) {
              party.reaction = 'sweat';
              party.reactionTimer = 2.6;
              party.thoughtText = '味道好像有點普通…';
            } else {
              party.thoughtText = '吃飽了，稍微聊個天。';
            }
          }
          break;
        }
        case 'POST_MEAL_CHAT': {
          party.stateTimer -= dSimMin;
          if (party.stateTimer <= 0) {
            const table = this.furniture.find((f) => f.id === party.assignedTableId);
            if (table) {
              table.occupiedByPartyId = null;
              table.isDirty = true;
            }
            party.assignedTableId = null;
            for (const m of party.members) {
              m.isSitting = false;
              m.dishId = null;
            }
            // Optional restroom visit
            const restroom = this.furniture.find((f) => f.type === 'restroom');
            if (restroom && !party.visitedRestroom && this.rng() < 0.22) {
              party.visitedRestroom = true;
              const rrTile = findAdjacentWalkableTile(restroom, blocked, worldToTile(party.x, party.z));
              if (rrTile) {
                party.path = findPath(blocked, worldToTile(party.x, party.z), rrTile, congestion);
                party.state = 'USE_RESTROOM';
                party.stateTimer = 5;
                party.thoughtText = '借用一下化妝室。';
                break;
              }
            }
            this.sendPartyToRegister(party, blocked, congestion);
          }
          break;
        }
        case 'USE_RESTROOM': {
          const arrived = this.followPath(party, walkSpeed, blocked);
          this.syncMembersFollow(party, true);
          if (arrived) {
            party.stateTimer -= dSimMin;
            if (party.stateTimer <= 0) {
              this.restroomDirt = clamp(this.restroomDirt + 5.5, 0, 100);
              if (this.restroomDirt > 50) {
                party.sawDirtyRestroom = true;
                party.thoughtText = '廁所好像有點髒…';
                party.reaction = 'sweat';
                party.reactionTimer = 2.5;
              }
              this.sendPartyToRegister(party, blocked, congestion);
            }
          }
          break;
        }
        case 'GO_TO_REGISTER': {
          const arrived = this.followPath(party, walkSpeed, blocked);
          this.syncMembersFollow(party, true);
          if (arrived) {
            party.state = 'WAIT_AT_REGISTER';
            party.thoughtText = '排隊結帳中…';
          }
          break;
        }
        case 'WAIT_AT_REGISTER': {
          this.drainPatience(party, 3.8 * dSimMin, '結帳等好久喔…');
          break;
        }
        case 'PAYING': {
          party.stateTimer -= dSimMin;
          if (party.stateTimer <= 0) {
            this.completePayment(party, blocked, congestion);
          }
          break;
        }
        case 'LEAVING':
        case 'LEAVE_ANGRY': {
          if (party.path.length > 0) {
            const atDoor = this.followPath(party, walkSpeed * (party.state === 'LEAVE_ANGRY' ? 1.35 : 1.0), blocked);
            this.syncMembersFollow(party, true);
            if (atDoor) {
              party.path = [];
            }
          } else if (party.z < STREET_Z - 0.15) {
            this.moveTowardWorld(party, DOOR_ENTRY_WORLD.x, STREET_Z, walkSpeed);
            this.syncMembersFollow(party, true);
          } else {
            party.x += party.streetDir * walkSpeed * 1.1;
            party.facing = { x: party.streetDir, z: 0 };
            this.syncMembersFollow(party, true);
          }
          break;
        }
      }
    }
  }

  private drainPatience(party: CustomerParty, amount: number, warnText: string): void {
    const kitchen = calcKitchenCapabilities(this.furniture);
    const seatedTable = party.assignedTableId
      ? this.furniture.find((f) => f.id === party.assignedTableId)
      : undefined;
    const luxSave = seatedTable?.type === 'table_luxury' ? 0.85 : 1.0;
    const isQueueing = party.state === 'WAIT_FOR_HOST' || party.state === 'WAIT_AT_REGISTER';
    const queueSave = isQueueing ? kitchen.queuePatienceSaveMult : 1.0;
    const effectiveAmount = amount * kitchen.patienceSaveMult * luxSave * queueSave;

    const prevRatio = party.patience / party.maxPatience;
    party.patience = Math.max(0, party.patience - effectiveAmount);
    const ratio = party.patience / party.maxPatience;
    party.minPatienceRatio = Math.min(party.minPatienceRatio, ratio);

    if (prevRatio >= 0.45 && ratio < 0.45 && ratio > 0) {
      party.reaction = 'sweat';
      party.reactionTimer = 2.6;
      party.thoughtText = warnText;
      this.pendingEvents.push({ type: 'customer_impatient', x: party.x, z: party.z });
    }
    if (party.patience <= 0) {
      this.forcePartyLeaveAngry(party, '等太久了，不吃了！');
    }
  }

  private forcePartyLeaveAngry(party: CustomerParty, reason: string): void {
    if (party.assignedTableId) {
      const t = this.furniture.find((f) => f.id === party.assignedTableId);
      if (t) {
        t.occupiedByPartyId = null;
        if (party.orders.some((o) => o.served)) t.isDirty = true;
      }
      party.assignedTableId = null;
    }
    for (const m of party.members) {
      m.isSitting = false;
      m.isEating = false;
      m.dishId = null;
    }
    party.waiterAssignedId = null;
    party.bubbleDishId = null;
    party.reaction = 'anger';
    party.reactionTimer = 4.0;
    party.thoughtText = reason;
    party.state = 'LEAVE_ANGRY';
    this.todayGuestsLost += party.size;
    const penalty = party.isVip ? 60 : 120;
    this.evalHistory.push(penalty);
    this.todayEvals.push(penalty);
    this.fame = clamp(this.fame - (party.isVip ? 5 : 0.8), 0, 100);
    const blocked = buildBlockedGrid(this.furniture, undefined, this.unlockedPlots);
    party.path = findPath(blocked, worldToTile(party.x, party.z), DOOR_TILES[0]);
    this.pendingEvents.push({ type: 'customer_angry', x: party.x, z: party.z });
    this.pushTicker('critical', `${party.isVip ? '美食評論家' : '客人'}生氣離開：「${reason}」`);
  }

  private sendPartyToRegister(
    party: CustomerParty,
    blocked: BlockedGrid,
    congestion: Map<string, number>
  ): void {
    const regs = this.furniture.filter((f) => f.type === 'register');
    if (regs.length === 0) {
      this.completePayment(party, blocked, congestion);
      return;
    }
    // Pick nearest register when multiple registers exist
    const pTile = worldToTile(party.x, party.z);
    regs.sort(
      (a, b) =>
        Math.abs(a.tileX - pTile.tx) +
        Math.abs(a.tileZ - pTile.tz) -
        (Math.abs(b.tileX - pTile.tx) + Math.abs(b.tileZ - pTile.tz))
    );
    const reg = regs[0];
    const targetTile = findAdjacentWalkableTile(reg, blocked, pTile) ?? DOOR_TILES[0];
    party.path = findPath(blocked, pTile, targetTile, congestion);
    party.state = 'GO_TO_REGISTER';
    party.thoughtText = '準備去結帳。';
  }

  private completePayment(
    party: CustomerParty,
    blocked: BlockedGrid,
    _congestion: Map<string, number>
  ): void {
    const arch = CUSTOMER_ARCHETYPES[party.archetypeId];
    const decor = calcDecorMetrics(this.furniture, this.surfaces, this.operations, this.floorDirt, this.restroomDirt);
    const kitchen = calcKitchenCapabilities(this.furniture);
    const scenario = this.getScenario();

    const avgTaste =
      party.orders.length > 0
        ? party.orders.reduce((s, o) => s + o.tasteScore, 0) / party.orders.length
        : 60;

    let sumRatio = 0;
    for (const o of party.orders) {
      const d = this.dishes.find((item) => item.id === o.dishId);
      if (d) sumRatio += o.pricePaid / Math.max(1, calcFairPrice(d, this.starRating, scenario));
    }
    const avgPriceRatio = party.orders.length > 0 ? sumRatio / party.orders.length : 1.0;
    const valueScore = clamp(78 - 85 * (avgPriceRatio - 1.0) + (avgPriceRatio < 0.9 ? 15 * (0.9 - avgPriceRatio) : 0), 10, 100);

    const luxDiff = Math.abs(decor.luxury - arch.idealLuxury);
    const decorFit = clamp(75 + (decor.atmosphere - 50) * 0.45 - Math.max(0, luxDiff - 18) * 0.65, 20, 100);

    const evalScore = calcCustomerEvaluation({
      avgDishTasteScore: avgTaste,
      priceValueScore: valueScore,
      minPatienceRatio: party.minPatienceRatio,
      avgWaiterCharm: party.waiterCharmSample,
      decorFitScore: decorFit,
      hygieneScore: decor.cleanliness,
      pairedDrinkBonus: party.pairedDrinkBonus,
      dreamDishBonus: party.dreamDishOrdered,
      sawDirtyTable: party.sawDirtyTable,
      sawDirtyRestroom: party.sawDirtyRestroom,
      waiterExhausted: party.waiterExhaustedSample,
    });

    const bill = Math.max(party.billTotal, party.size * 120);
    const baseTip = evalScore >= 245 ? Math.round(bill * (0.04 + (evalScore - 245) / 1350)) : 0;
    const tip = Math.round(baseTip * kitchen.tipMult);
    const vendingBonus =
      kitchen.vendingBonusPerParty > 0 && this.rng() < 0.65
        ? Math.round(kitchen.vendingBonusPerParty * (0.8 + party.size * 0.15))
        : 0;
    const totalPaid = bill + tip + vendingBonus;

    this.cash += totalPaid;
    this.todayGuests += party.size;
    this.cumulativeGuests += party.size;
    this.todayTips += tip;
    if (vendingBonus > 0) this.todayFoodSales += vendingBonus;
    this.todayEvals.push(evalScore);
    this.evalHistory.push(evalScore);
    if (this.evalHistory.length > 60) this.evalHistory.shift();

    const dirtMult = 1 - kitchen.dirtReduction;
    this.floorDirt = clamp(this.floorDirt + party.size * (this.weather === 'RAIN' ? 0.55 : 0.36) * dirtMult, 0, 100);
    const artFameBonus = kitchen.artPopularityBonus * 0.008;
    this.fame = clamp(
      this.fame + ((evalScore >= 240 ? 0.35 : evalScore < 170 ? -0.35 : 0.08) + artFameBonus) * arch.ratingWeight,
      0,
      100
    );

    // VIP Critic review!
    if (party.isVip) {
      if (evalScore >= 250) {
        this.fame = clamp(this.fame + 8, 0, 100);
        this.pushTicker('positive', `美食評論家盛讚「${this.restaurantName}」！評價 ${evalScore} 分，知名度飆升！`);
        this.pendingEvents.push({ type: 'particle_burst', x: party.x, z: party.z, burst: 'star' });
      } else {
        this.fame = clamp(this.fame - 5, 0, 100);
        this.pushTicker('warning', `美食評論家留下嚴厲評論（${evalScore} 分），請檢視菜色與服務！`);
      }
    }

    this.pendingEvents.push({ type: 'payment', x: party.x, z: party.z, amount: totalPaid });
    this.pendingEvents.push({
      type: 'floating_popup',
      x: party.x,
      z: party.z,
      text:
        vendingBonus > 0
          ? `+$${totalPaid} (甜點+$${vendingBonus})`
          : tip > 0
            ? `+$${totalPaid} (含小費$${tip})`
            : `+$${totalPaid}`,
      tone: tip > 0 || vendingBonus > 0 ? 'emerald' : 'gold',
    });

    party.reaction = evalScore >= 245 ? 'star' : 'heart';
    party.reactionTimer = 2.8;
    party.thoughtText = evalScore >= 260 ? '太棒了，下次還要再來！' : '謝謝招待！';
    party.state = 'LEAVING';
    party.waiterAssignedId = null;
    party.path = findPath(blocked, worldToTile(party.x, party.z), DOOR_TILES[0]);
  }

  private previewDesiredDishId(arch: (typeof CUSTOMER_ARCHETYPES)[CustomerArchetypeId]): string {
    const mains = this.getInStockMainDishes();
    const matched = mains.filter((d) => arch.preferredCategories.includes(d.category));
    const pool = matched.length > 0 ? matched : mains;
    if (pool.length === 0) return 'fried_chicken';
    return pool[Math.floor(this.rng() * pool.length)].id;
  }

  private takePartyOrder(party: CustomerParty, waiter: StaffMember): void {
    const arch = CUSTOMER_ARCHETYPES[party.archetypeId];
    const table = this.furniture.find((f) => f.id === party.assignedTableId);
    if (!table) return;
    const scenario = this.getScenario();

    party.waiterCharmSample = waiter.stats.charm + (waiter.morale >= 65 ? 6 : 0);
    party.waiterExhaustedSample = waiter.stamina < 25;
    party.sawDirtyTable = this.furniture.some(
      (f) => f.seats > 0 && f.isDirty && Math.abs(f.tileX - table.tileX) + Math.abs(f.tileZ - table.tileZ) <= 2
    );

    const newOrders: OrderedItem[] = [];
    let bill = 0;

    const pickDish = (categories: string[]): DishState | null => {
      const candidates = this.dishes.filter((d) => d.enabled && categories.includes(d.category));
      if (candidates.length === 0) return null;
      candidates.sort((a, b) => {
        const score = (d: DishState) => {
          const r = d.price / Math.max(1, calcFairPrice(d, this.starRating, scenario));
          const priceW = r <= 1.0 ? 1.2 : Math.exp(-2.5 * (r - 1.0));
          return (d.baseAppeal * priceW) * (0.6 + this.rng() * 0.8);
        };
        return score(b) - score(a);
      });
      const available = candidates.find((d) => d.remainingStock > 0);
      if (!available && candidates.length > 0) {
        party.soldOutHit = true;
      }
      return available ?? null;
    };

    const primaryCats = arch.preferredCategories.filter((c) => c === 'PASTA_RICE' || c === 'GRILL_FRIED' || c === 'DREAM');
    const mainCats = primaryCats.length > 0 ? primaryCats : ['PASTA_RICE', 'GRILL_FRIED'];

    for (let i = 0; i < party.members.length; i++) {
      let main = pickDish(mainCats);
      if (!main) main = pickDish(['PASTA_RICE', 'GRILL_FRIED', 'SOUP_SALAD', 'DREAM']);
      if (!main) {
        this.forcePartyLeaveAngry(party, '想吃的菜全都賣完了！');
        return;
      }
      this.consumeDishStock(main);
      const orderId = uid('kord');
      const item: OrderedItem = {
        dishId: main.id,
        orderId,
        pricePaid: main.price,
        tasteScore: 60,
        ready: false,
        served: false,
      };
      newOrders.push(item);
      bill += main.price;
      this.todayFoodSales += main.price;
      if (main.category === 'DREAM') party.dreamDishOrdered = true;
      party.members[i].dishId = main.id;

      this.kitchenOrders.push({
        id: orderId,
        partyId: party.id,
        tableId: table.id,
        dishId: main.id,
        pricePaid: main.price,
        memberIndex: i,
        status: 'QUEUED',
        chefId: null,
        waiterId: null,
        cookProgress: 0,
        cookDuration: main.configuredCookTime,
        passWaitMins: 0,
        tasteScore: 60,
      });

      // Paired Alcohol or Drink upsell (Wine & Espresso Bar significantly boosts drink orders!)
      const kitchenCaps = calcKitchenCapabilities(this.furniture);
      const effAlcoholProb = clamp(arch.alcoholProb + kitchenCaps.drinkOrderBonus, 0, 0.95);
      const effDrinkProb = clamp(arch.drinkProb + kitchenCaps.drinkOrderBonus, 0, 0.95);
      if (main.pairedAlcoholId && this.rng() < effAlcoholProb) {
        const alc = this.dishes.find((d) => d.id === main!.pairedAlcoholId && d.enabled && d.remainingStock > 0);
        if (alc) {
          this.consumeDishStock(alc);
          party.pairedDrinkBonus = true;
          bill += alc.price;
          this.todayDrinkSales += alc.price;
          newOrders.push({
            dishId: alc.id,
            orderId: uid('drk'),
            pricePaid: alc.price,
            tasteScore: 78,
            ready: true,
            served: true,
          });
        }
      } else if (this.rng() < effDrinkProb) {
        const drk = pickDish(['DRINK', 'ALCOHOL']);
        if (drk) {
          this.consumeDishStock(drk);
          bill += drk.price;
          this.todayDrinkSales += drk.price;
          newOrders.push({
            dishId: drk.id,
            orderId: uid('drk'),
            pricePaid: drk.price,
            tasteScore: 74,
            ready: true,
            served: true,
          });
        }
      }
    }

    party.orders = newOrders;
    party.billTotal = bill;
    party.bubbleDishId = newOrders[0]?.dishId ?? null;
    party.state = 'ORDERED_WAIT_FOOD';
    party.thoughtText = `點好了：${this.dishes.find((d) => d.id === newOrders[0]?.dishId)?.name ?? ''}`;
    party.patience = Math.min(party.maxPatience, party.patience + 18); // Waiter attention calms guest!
    this.grantStaffXp(waiter, 6);
    this.pendingEvents.push({ type: 'order_placed', x: party.x, z: party.z });
  }

  private consumeDishStock(dish: DishState): void {
    dish.remainingStock = Math.max(0, dish.remainingStock - 1);
    dish.soldToday += 1;
    dish.totalSoldAllTime += 1;
    dish.revenueToday += dish.price;
    dish.masteryXp += 1;

    const threshold = Math.max(3, Math.ceil(dish.prepStock * 0.25));
    if (!dish.lowStockWarned && dish.remainingStock > 0 && dish.remainingStock <= threshold) {
      dish.lowStockWarned = true;
      this.pushTicker('warning', `「${dish.name}」的材料所剩不多了。`, {
        quickAction: { label: '補貨', panel: 'inventory', filterId: dish.id },
      });
      this.pendingEvents.push({ type: 'low_stock', dishId: dish.id });
    }
    if (!dish.soldOutWarned && dish.remainingStock === 0) {
      dish.soldOutWarned = true;
      this.pushTicker('critical', `「${dish.name}」已經售罄了！`, {
        quickAction: { label: '補貨', panel: 'inventory', filterId: dish.id },
      });
      this.pendingEvents.push({ type: 'sold_out', dishId: dish.id });
    }
  }

  private tickChefs(dSimMin: number): void {
    const chefs = this.staff.filter((s) => s.hired && s.role === 'chef');
    const cookStations = this.furniture.filter((f) => f.type === 'kitchen_stove' || f.type === 'kitchen_oven');
    const kitchen = calcKitchenCapabilities(this.furniture);
    const burnerSlots = kitchen.burnerSlots;
    if (chefs.length === 0 || burnerSlots === 0) return;

    const maxConcurrent = Math.min(burnerSlots, chefs.length * 2);

    // Progress cooking orders (Prep Tables speed up all dishes; Ovens supercharge grill/dessert/dream!)
    for (const ord of this.kitchenOrders) {
      if (ord.status !== 'COOKING') continue;
      const chef = chefs.find((c) => c.id === ord.chefId) ?? chefs[0];
      const dish = this.dishes.find((d) => d.id === ord.dishId);
      const isOvenDish = dish ? dish.category === 'GRILL_FRIED' || dish.category === 'DESSERT' || dish.category === 'DREAM' : false;
      const fatigue = chef.stamina < 25 ? 0.68 : 1.0;
      const ovenBoost = isOvenDish ? kitchen.ovenSpeedMult : 1.0;
      const speedMult = (0.78 + 0.65 * (chef.stats.mobility / 100)) * fatigue * kitchen.cookSpeedMult * ovenBoost;
      ord.cookProgress += (dSimMin * speedMult) / Math.max(1.8, ord.cookDuration);
      if (ord.cookProgress >= 1) {
        ord.status = 'READY_ON_PASS';
        ord.cookProgress = 1;
        const party = this.customers.find((p) => p.id === ord.partyId);
        if (dish && party) {
          const equipTaste = kitchen.freshnessTasteBonus + (isOvenDish ? kitchen.ovenTasteBonus : 0);
          ord.tasteScore = calcDishTasteScore(
            dish,
            chef,
            CUSTOMER_ARCHETYPES[party.archetypeId],
            0,
            () => this.rng(),
            equipTaste,
            kitchen.passHoldBonusMins
          );
          const item = party.orders.find((o) => o.orderId === ord.id);
          if (item) {
            item.ready = true;
            item.tasteScore = ord.tasteScore;
            item.cookedByChefId = chef.id;
          }
        }
        this.grantStaffXp(chef, 10);
        this.pendingEvents.push({ type: 'cook_ready', x: chef.x, z: chef.z, dishId: ord.dishId });
      }
    }

    // Update chef visual states & pick new orders
    let activeCooking = this.kitchenOrders.filter((o) => o.status === 'COOKING').length;
    for (const chef of chefs) {
      const myOrders = this.kitchenOrders.filter((o) => o.status === 'COOKING' && o.chefId === chef.id);
      if (myOrders.length < 2 && activeCooking < maxConcurrent) {
        const queued = this.kitchenOrders.find((o) => o.status === 'QUEUED');
        if (queued) {
          queued.status = 'COOKING';
          queued.chefId = chef.id;
          const dish = this.dishes.find((d) => d.id === queued.dishId);
          queued.cookDuration = dish ? dish.configuredCookTime : 6;
          activeCooking += 1;
          myOrders.push(queued);
          this.pendingEvents.push({ type: 'cook_start', x: chef.x, z: chef.z, dishId: queued.dishId });
        }
      }
      chef.state = myOrders.length > 0 ? 'COOKING' : 'IDLE';
      chef.facing = { x: 1, z: 0 };
      const station = cookStations[chefs.indexOf(chef) % cookStations.length];
      if (station) {
        const sc = getFurnitureWorldCenter(station);
        chef.x = sc.x - 1.15;
        chef.z = sc.z;
      }
    }
  }

  private tickKitchenPass(dSimMin: number): void {
    for (const ord of this.kitchenOrders) {
      if (ord.status === 'READY_ON_PASS') {
        ord.passWaitMins += dSimMin;
      }
    }
  }

  private tickWaiters(
    dtSimSec: number,
    dSimMin: number,
    blocked: BlockedGrid,
    congestion: Map<string, number>
  ): void {
    const waiters = this.staff.filter((s) => s.hired && s.role === 'waiter');
    const passes = this.furniture.filter((f) => f.type === 'kitchen_pass');
    const regs = this.furniture.filter((f) => f.type === 'register');
    const restroom = this.furniture.find((f) => f.type === 'restroom');
    const kitchen = calcKitchenCapabilities(this.furniture);

    for (const w of waiters) {
      const speed = (1.65 + 1.9 * (w.stats.mobility / 100)) * (w.stamina < 25 ? 0.65 : 1.0) * dtSimSec;

      if (w.state === 'IDLE') {
        this.assignWaiterTask(w, blocked, congestion, passes, regs, restroom, kitchen);
      }

      if (w.state === 'WALKING') {
        const arrived = this.followPath(w, speed, blocked);
        if (arrived) {
          this.onWaiterArrived(w, blocked, congestion);
        }
      } else if (
        w.state === 'GREETING' ||
        w.state === 'TAKING_ORDER' ||
        w.state === 'PICKING_UP' ||
        w.state === 'SERVING' ||
        w.state === 'CASHIERING' ||
        w.state === 'BUSING' ||
        w.state === 'CLEANING_RESTROOM'
      ) {
        w.taskTimer -= dSimMin;
        if (w.taskTimer <= 0) {
          this.finishWaiterTask(w, blocked, congestion);
        }
      }
    }
  }

  private assignWaiterTask(
    w: StaffMember,
    blocked: BlockedGrid,
    congestion: Map<string, number>,
    passes: PlacedFurniture[],
    regs: PlacedFurniture[],
    restroom: PlacedFurniture | undefined,
    kitchen: ReturnType<typeof calcKitchenCapabilities>
  ): void {
    const wTile = worldToTile(w.x, w.z);
    const pickNearest = (list: PlacedFurniture[]) => {
      if (list.length === 0) return undefined;
      return [...list].sort(
        (a, b) =>
          Math.abs(a.tileX - wTile.tx) +
          Math.abs(a.tileZ - wTile.tz) -
          (Math.abs(b.tileX - wTile.tx) + Math.abs(b.tileZ - wTile.tz))
      )[0];
    };
    const pass = pickNearest(passes);
    const reg = pickNearest(regs);

    const goTo = (goal: { tx: number; tz: number }, taskId: string, duration: number, targetW: { x: number; z: number }) => {
      w.path = findPath(blocked, wTile, goal, congestion);
      w.assignedTaskId = taskId;
      w.taskDuration = duration;
      w.targetX = targetW.x;
      w.targetZ = targetW.z;
      w.state = 'WALKING';
    };

    // Priority 1: Cashier (extra registers accelerate checkout!)
    const regParty = this.customers.find((p) => p.state === 'WAIT_AT_REGISTER' && !p.waiterAssignedId);
    if (regParty && reg && (w.duties.cashier || this.noOtherDutyWaiter('cashier', w.id))) {
      const tile = findAdjacentWalkableTile(reg, blocked, wTile);
      if (tile) {
        regParty.waiterAssignedId = w.id;
        goTo(tile, `cash:${regParty.id}`, 2.5 / kitchen.checkoutSpeedMult, getFurnitureWorldCenter(reg));
        return;
      }
    }

    // Priority 2: Ready dish on pass counter (extra pass counters speed up pickup!)
    const readyOrder = this.kitchenOrders.find((o) => o.status === 'READY_ON_PASS' && !o.waiterId);
    if (readyOrder && pass && (w.duties.serve || this.noOtherDutyWaiter('serve', w.id))) {
      const tile = findAdjacentWalkableTile(pass, blocked, wTile);
      if (tile) {
        readyOrder.waiterId = w.id;
        const pickupDur = kitchen.passCount > 1 ? 0.95 : 1.2;
        goTo(tile, `pickup:${readyOrder.id}`, pickupDur, getFurnitureWorldCenter(pass));
        return;
      }
    }

    // Priority 3: Take order
    const orderParty = this.customers.find((p) => p.state === 'WAIT_FOR_WAITER_ORDER' && !p.waiterAssignedId);
    if (orderParty && (w.duties.serve || this.noOtherDutyWaiter('serve', w.id))) {
      const table = this.furniture.find((f) => f.id === orderParty.assignedTableId);
      const tile = table ? findAdjacentWalkableTile(table, blocked, wTile) : null;
      if (table && tile) {
        orderParty.waiterAssignedId = w.id;
        goTo(tile, `order:${orderParty.id}`, 2.2, getFurnitureWorldCenter(table));
        return;
      }
    }

    // Priority 4: Seat waiting guests at door
    const waitingParty = this.customers.find((p) => p.state === 'WAIT_FOR_HOST' && !p.waiterAssignedId);
    if (waitingParty && (w.duties.host || this.noOtherDutyWaiter('host', w.id))) {
      const table = this.findCompatibleTable(waitingParty.size);
      if (table) {
        waitingParty.waiterAssignedId = w.id;
        table.occupiedByPartyId = waitingParty.id;
        waitingParty.assignedTableId = table.id;
        goTo(worldToTile(waitingParty.x, waitingParty.z), `seat:${waitingParty.id}`, 1.5, {
          x: waitingParty.x,
          z: waitingParty.z,
        });
        return;
      }
    }

    // Priority 5: Bus dirty table (Kitchen Sink & Dishwasher dramatically speed up table clearing!)
    const dirtyTable = this.furniture.find((f) => f.seats > 0 && f.isDirty && !f.occupiedByPartyId);
    if (dirtyTable && (w.duties.clean || this.noOtherDutyWaiter('clean', w.id))) {
      const claimed = this.staff.some((s) => s.assignedTaskId === `bus:${dirtyTable.id}`);
      if (!claimed) {
        const tile = findAdjacentWalkableTile(dirtyTable, blocked, wTile);
        if (tile) {
          goTo(tile, `bus:${dirtyTable.id}`, 2.4 / kitchen.busSpeedMult, getFurnitureWorldCenter(dirtyTable));
          return;
        }
      }
    }

    // Priority 6: Clean restroom
    if (
      restroom &&
      this.restroomDirt >= 42 &&
      this.restroomCleanTimer >= this.operations.restroomCleanInterval &&
      (w.duties.clean || this.noOtherDutyWaiter('clean', w.id))
    ) {
      const tile = findAdjacentWalkableTile(restroom, blocked, wTile);
      if (tile) {
        this.restroomCleanTimer = 0;
        goTo(tile, `restroom:${restroom.id}`, 3.5 / Math.sqrt(kitchen.busSpeedMult), getFurnitureWorldCenter(restroom));
      }
    }
  }

  private noOtherDutyWaiter(duty: keyof StaffMember['duties'], myId: string): boolean {
    return !this.staff.some((s) => s.hired && s.role === 'waiter' && s.id !== myId && s.duties[duty] && s.state === 'IDLE');
  }

  private onWaiterArrived(
    w: StaffMember,
    _blocked: BlockedGrid,
    _congestion: Map<string, number>
  ): void {
    const task = w.assignedTaskId ?? '';
    w.taskTimer = w.taskDuration;
    if (task.startsWith('cash:')) w.state = 'CASHIERING';
    else if (task.startsWith('pickup:')) w.state = 'PICKING_UP';
    else if (task.startsWith('deliver:')) w.state = 'SERVING';
    else if (task.startsWith('order:')) w.state = 'TAKING_ORDER';
    else if (task.startsWith('seat:')) w.state = 'GREETING';
    else if (task.startsWith('bus:')) w.state = 'BUSING';
    else if (task.startsWith('restroom:')) w.state = 'CLEANING_RESTROOM';
    else w.state = 'IDLE';
  }

  private finishWaiterTask(
    w: StaffMember,
    blocked: BlockedGrid,
    congestion: Map<string, number>
  ): void {
    const task = w.assignedTaskId ?? '';
    w.assignedTaskId = null;

    if (task.startsWith('cash:')) {
      const pid = task.slice(5);
      const p = this.customers.find((c) => c.id === pid);
      if (p && p.state === 'WAIT_AT_REGISTER') {
        p.state = 'PAYING';
        p.stateTimer = 1.6 / calcKitchenCapabilities(this.furniture).checkoutSpeedMult;
        p.waiterCharmSample = Math.max(p.waiterCharmSample, w.stats.charm);
        this.grantStaffXp(w, 5);
      }
      w.state = 'IDLE';
      return;
    }

    if (task.startsWith('pickup:')) {
      const oid = task.slice(7);
      const ord = this.kitchenOrders.find((o) => o.id === oid);
      if (!ord) {
        w.state = 'IDLE';
        return;
      }
      const table = this.furniture.find((f) => f.id === ord.tableId);
      const tile = table ? findAdjacentWalkableTile(table, blocked, worldToTile(w.x, w.z)) : null;
      if (table && tile) {
        ord.status = 'PICKED_UP';
        w.carryDishId = ord.dishId;
        w.carryOrderId = ord.id;
        w.assignedTaskId = `deliver:${ord.id}`;
        w.taskDuration = 1.4;
        w.path = findPath(blocked, worldToTile(w.x, w.z), tile, congestion);
        w.state = 'WALKING';
        return;
      }
      w.state = 'IDLE';
      return;
    }

    if (task.startsWith('deliver:')) {
      const oid = task.slice(8);
      const ord = this.kitchenOrders.find((o) => o.id === oid);
      w.carryDishId = null;
      w.carryOrderId = null;
      if (ord) {
        ord.status = 'SERVED';
        const party = this.customers.find((c) => c.id === ord.partyId);
        if (party) {
          const item = party.orders.find((o) => o.orderId === ord.id);
          if (item) item.served = true;
          this.pendingEvents.push({ type: 'dish_served', x: party.x, z: party.z, dishId: ord.dishId });
          // Start eating once all cooked orders for the party are served!
          const allServed = party.orders.every((o) => o.served);
          if (allServed && party.state === 'ORDERED_WAIT_FOOD') {
            const arch = CUSTOMER_ARCHETYPES[party.archetypeId];
            party.state = 'EATING';
            party.stateTimer = arch.eatMin * (0.85 + this.rng() * 0.35);
            party.thoughtText = '看起來好好吃，開動囉！';
            party.patience = Math.min(party.maxPatience, party.patience + 30);
          }
        }
        this.grantStaffXp(w, 6);
      }
      this.kitchenOrders = this.kitchenOrders.filter((o) => o.status !== 'SERVED');
      w.state = 'IDLE';
      return;
    }

    if (task.startsWith('order:')) {
      const pid = task.slice(6);
      const p = this.customers.find((c) => c.id === pid);
      if (p && p.state === 'WAIT_FOR_WAITER_ORDER') {
        p.waiterAssignedId = null;
        this.takePartyOrder(p, w);
      }
      w.state = 'IDLE';
      return;
    }

    if (task.startsWith('seat:')) {
      const pid = task.slice(5);
      const p = this.customers.find((c) => c.id === pid);
      const table = p ? this.furniture.find((f) => f.id === p.assignedTableId) : undefined;
      if (p && table && p.state === 'WAIT_FOR_HOST') {
        const tile = findAdjacentWalkableTile(table, blocked, worldToTile(p.x, p.z)) ?? {
          tx: table.tileX,
          tz: table.tileZ,
        };
        p.path = findPath(blocked, worldToTile(p.x, p.z), tile, congestion);
        p.state = 'WALK_TO_SEAT';
        p.waiterAssignedId = null;
        p.thoughtText = '謝謝帶位！';
        this.grantStaffXp(w, 4);
      }
      w.state = 'IDLE';
      return;
    }

    if (task.startsWith('bus:')) {
      const fid = task.slice(4);
      const table = this.furniture.find((f) => f.id === fid);
      if (table) table.isDirty = false;
      this.grantStaffXp(w, 4);
      w.state = 'IDLE';
      return;
    }

    if (task.startsWith('restroom:')) {
      this.restroomDirt = clamp(this.restroomDirt - 42, 0, 100);
      this.grantStaffXp(w, 5);
      w.state = 'IDLE';
      return;
    }

    w.state = 'IDLE';
  }

  private grantStaffXp(member: StaffMember, baseXp: number): void {
    const moraleMult = member.morale >= 65 ? 1.15 : member.morale < 35 ? 0.5 : 0.85;
    member.xp += baseXp * (0.65 + member.stats.learning / 95) * moraleMult;
    if (member.xp >= 100) {
      member.xp -= 100;
      member.level += 1;
      const cap = Math.max(member.stats.technique, member.stats.talent);
      if (member.role === 'chef') {
        member.stats.technique = Math.min(cap, member.stats.technique + 2);
        member.stats.mobility = Math.min(cap, member.stats.mobility + 1);
      } else {
        member.stats.mobility = Math.min(95, member.stats.mobility + 2);
        member.stats.charm = Math.min(95, member.stats.charm + 1);
      }
      this.pushTicker('info', `${member.name} 的工作熟練度提升了！（Lv.${member.level}）`);
    }
  }

  private moveTowardWorld(
    entity: { x: number; z: number; facing: { x: number; z: number } },
    tx: number,
    tz: number,
    step: number
  ): boolean {
    const dx = tx - entity.x;
    const dz = tz - entity.z;
    const dist = Math.hypot(dx, dz);
    if (dist <= step + 0.05) {
      entity.x = tx;
      entity.z = tz;
      return true;
    }
    const nx = dx / dist;
    const nz = dz / dist;
    entity.x += nx * step;
    entity.z += nz * step;
    entity.facing = { x: nx, z: nz };
    return false;
  }

  private followPath(
    entity: { x: number; z: number; facing: { x: number; z: number }; path: Array<{ tx: number; tz: number }> },
    step: number,
    _blocked: BlockedGrid
  ): boolean {
    if (entity.path.length === 0) return true;
    const next = entity.path[0];
    const w = tileToWorld(next.tx, next.tz);
    const done = this.moveTowardWorld(entity, w.x, w.z, step);
    if (done) {
      entity.path.shift();
      return entity.path.length === 0;
    }
    return false;
  }

  private syncMembersFollow(party: CustomerParty, standing: boolean): void {
    const fx = party.facing.x || 1;
    const fz = party.facing.z || 0;
    party.members.forEach((m, idx) => {
      const offset = idx * 0.42;
      const side = (idx % 2 === 0 ? -1 : 1) * 0.14;
      const tx = party.x - fx * offset - fz * side;
      const tz = party.z - fz * offset + fx * side;
      m.x += (tx - m.x) * 0.25;
      m.z += (tz - m.z) * 0.25;
      m.facing = { x: fx, z: fz };
      if (standing) m.isSitting = false;
    });
  }

  // --- End of Day & Star Progression ---
  endDay(): DailyLedger {
    this.dayPhase = 'DAILY_SETTLEMENT';
    this.speed = 0;

    const scenario = this.getScenario();
    const foodSales = this.todayFoodSales;
    const drinkSales = this.todayDrinkSales;
    const tips = this.todayTips;
    const totalRevenue = foodSales + drinkSales + tips;

    // Waste calculation for leftover perishables (Commercial Fridges preserve stock into tomorrow!)
    const kitchen = calcKitchenCapabilities(this.furniture);
    let wasteCost = 0;
    let savedByFridgeCount = 0;
    const soldMap: Record<string, number> = {};
    for (const d of this.dishes) {
      soldMap[d.id] = d.soldToday;
      if (d.perishable && d.remainingStock > 0) {
        const preserved = Math.round(d.remainingStock * kitchen.spoilageReduction);
        const spoiled = Math.max(0, d.remainingStock - preserved);
        savedByFridgeCount += preserved;
        wasteCost += spoiled * calcUnitIngredientCost(d, this.marketPriceIndex);
        d.remainingStock = preserved;
      }
    }
    if (savedByFridgeCount > 0) {
      this.pushTicker(
        'positive',
        `商用雪櫃成功保鮮 ${savedByFridgeCount} 份生鮮食材至明日（減損 ${Math.round(kitchen.spoilageReduction * 100)}%）！`
      );
    }
    this.yesterdaySoldMap = soldMap;
    this.recentSalesHistory.push(soldMap);
    if (this.recentSalesHistory.length > 7) this.recentSalesHistory.shift();

    const staffWages = this.staff.filter((s) => s.hired).reduce((s, m) => s + m.dailyWage, 0);
    const rent = Math.round(scenario.monthlyRent / 28) + (this.unlockedPlots.length - 1) * 320;
    const acCost = this.operations.acTemp === 'COMFORT' ? 220 : this.operations.acTemp === 'NORMAL' ? 110 : 30;
    const utilities =
      240 +
      acCost +
      this.furniture.filter((f) => f.type === 'kitchen_stove' || f.type === 'kitchen_oven').length * 140;
    const totalExpenses =
      this.todayIngredientSpent +
      staffWages +
      rent +
      utilities +
      this.todayAdSpent +
      this.todayCleaningCost +
      this.todayRepairCost;

    // Deduct daily fixed OpEx
    this.cash -= staffWages + rent + utilities;
    const netProfit = totalRevenue - totalExpenses;

    const avgEvaluation =
      this.todayEvals.length > 0
        ? Math.round(this.todayEvals.reduce((a, b) => a + b, 0) / this.todayEvals.length)
        : this.getAverageEvaluation();

    const decor = calcDecorMetrics(this.furniture, this.surfaces, this.operations, this.floorDirt, this.restroomDirt);
    const rolling28 = this.getRolling28Guests();
    this.magazineRank = calcMagazineRank(avgEvaluation, this.fame, rolling28, decor);

    const starBefore = this.starRating;
    const avgChefTech = this.getAvgChefTech();
    const avgMorale = this.getAvgStaffMorale();
    const hasSecurity = this.furniture.some((f) => f.type === 'cctv' || f.type === 'sprinkler');
    const starCheck = getNextStarRequirements({
      starRating: this.starRating,
      cumulativeGuests: this.cumulativeGuests,
      rolling28Guests: rolling28,
      avgEvaluation,
      lastMonthProfit: netProfit * 28,
      lastMonthRevenue: totalRevenue * 28,
      magazineRank: this.magazineRank,
      fame: this.fame,
      avgChefTech,
      avgStaffMorale: avgMorale,
      cleanliness: decor.cleanliness,
      hasSecurity,
      loanBalance: this.loanBalance,
    });
    if (starCheck.allMet && this.starRating < 5) {
      this.starRating += 1;
      const bonus = this.starRating * 25000;
      this.cash += bonus;
      this.pushTicker('vip', `恭喜！餐廳晉升為 ${this.starRating} 星級名店！獲得獎勵金 $${bonus.toLocaleString()} 圓！`);
      this.pendingEvents.push({ type: 'star_upgrade', star: this.starRating });
    }

    const sortedDishes = [...this.dishes]
      .filter((d) => d.soldToday > 0)
      .sort((a, b) => b.soldToday - a.soldToday);
    const topDish = sortedDishes[0];

    const grade: DailyLedger['grade'] =
      netProfit >= 6000 && avgEvaluation >= 225 ? 'GREAT' : netProfit >= 0 ? 'GOOD' : 'WARN';

    const tomorrowWeekend = (this.weekday + 1) % 7 >= 5;
    const tipForTomorrow =
      this.floorDirt >= 45
        ? '地板有點髒了，記得呼叫清潔公司保持五星衛生！'
        : tomorrowWeekend
          ? '明日適逢週末人潮高峰，建議預先多備 25% 食材！'
          : wasteCost > 1200
            ? '昨日部分生鮮食材報廢，建議改用「智慧預測」精準進貨。'
            : '服務流暢度極佳，可以考慮調整高人氣菜色定價提升利潤！';

    const ledger: DailyLedger = {
      dayIndex: this.dayIndex,
      year: this.year,
      month: this.month,
      dayOfMonth: this.dayOfMonth,
      weekday: this.weekday,
      foodSales,
      drinkSales,
      tips,
      totalRevenue,
      ingredientCost: this.todayIngredientSpent,
      wasteCost,
      staffWages,
      rent,
      utilities,
      adCost: this.todayAdSpent,
      cleaningCost: this.todayCleaningCost,
      repairCost: this.todayRepairCost,
      totalExpenses,
      netProfit,
      guestsServed: this.todayGuests,
      guestsLostAngry: this.todayGuestsLost,
      avgEvaluation,
      starRatingBefore: starBefore,
      starRatingAfter: this.starRating,
      magazineRank: this.magazineRank,
      topDishId: topDish?.id ?? null,
      topDishCount: topDish?.soldToday ?? 0,
      tipForTomorrow,
      grade,
      dishBreakdown: sortedDishes.slice(0, 8).map((d) => ({
        dishId: d.id,
        name: d.name,
        count: d.soldToday,
        revenue: d.revenueToday,
        profit: d.revenueToday - d.soldToday * calcUnitIngredientCost(d, this.marketPriceIndex),
      })),
    };

    this.ledgerHistory.unshift(ledger);
    if (this.ledgerHistory.length > 30) this.ledgerHistory.length = 30;
    this.latestLedger = ledger;
    this.pendingEvents.push({ type: 'day_close' });
    return ledger;
  }

  startNextDay(): void {
    // Advance calendar
    this.dayIndex += 1;
    this.weekday = (this.weekday + 1) % 7;
    this.dayOfMonth += 1;
    if (this.dayOfMonth > 28) {
      this.dayOfMonth = 1;
      this.month += 1;
      if (this.month > 12) {
        this.month = 1;
        this.year += 1;
      }
    }
    this.weather = this.tomorrowWeather;
    this.tomorrowWeather = this.rollWeather();
    this.vipCooldownDays -= 1;

    // Campaign decay & daily fame
    this.activeCampaigns = this.activeCampaigns
      .map((c) => {
        const def = MARKETING_CAMPAIGNS.find((m) => m.id === c.id);
        if (def) this.fame = clamp(this.fame + def.dailyFameGain, 0, 100);
        return { ...c, daysLeft: c.daysLeft - 1 };
      })
      .filter((c) => c.daysLeft > 0);

    // Random market event
    if (this.activeEventDaysLeft > 0) {
      this.activeEventDaysLeft -= 1;
      if (this.activeEventDaysLeft === 0) {
        this.marketPriceIndex = 1.0;
        this.activeEventBanner = null;
      }
    } else if (this.rng() < 0.22) {
      const r = this.rng();
      if (r < 0.5) {
        this.marketPriceIndex = 0.85;
        this.activeEventBanner = '食材大豐收：今日進貨成本 -15%！';
        this.activeEventDaysLeft = 2;
        this.pushTicker('positive', this.activeEventBanner);
      } else {
        this.marketPriceIndex = 1.18;
        this.activeEventBanner = '物價小幅波動：近期食材成本 +18%';
        this.activeEventDaysLeft = 2;
        this.pushTicker('warning', this.activeEventBanner);
      }
    }

    // Staff rest & fair-wage morale update (prevents classic $1->$2 wage exploit!)
    for (const s of this.staff) {
      if (!s.hired) continue;
      s.stamina = 100;
      s.state = 'IDLE';
      s.carryDishId = null;
      s.carryOrderId = null;
      s.assignedTaskId = null;
      s.path = [];
      const fair = calcFairDailyWage(s);
      const ratio = s.dailyWage / Math.max(1, fair);
      const delta = ratio >= 1.1 ? 4 : ratio >= 0.92 ? 1 : ratio >= 0.78 ? -3 : -9;
      s.morale = clamp(s.morale + delta, 10, 100);
    }

    // Floor baseline wear & clear dining state
    this.floorDirt = clamp(this.floorDirt + 3, 0, 100);
    for (const f of this.furniture) {
      f.occupiedByPartyId = null;
      f.isDirty = false;
    }
    this.customers = [];
    this.kitchenOrders = [];

    this.resetDailyCounters();

    // Auto-restock enabled dishes
    this.performAutoRestock();

    this.clockMinutes = this.operations.openHour * 60;
    this.dayPhase = 'OPEN';
    this.speed = 1;
    this.seedAmbientScene(1);
    this.pushTicker(
      'info',
      `第${this.year}年 ${this.month}月${this.dayOfMonth}日 (${WEEKDAY_NAMES[this.weekday]}) 開始營業！`
    );
    this.pendingEvents.push({ type: 'day_open' });
  }

  private performAutoRestock(): void {
    const mode = this.operations.autoRestockMode;
    if (mode === 'MANUAL') return;
    for (const d of this.dishes) {
      if (!d.enabled) continue;
      let target = d.prepStock || d.starterStock || 15;
      if (mode === 'REPEAT_YESTERDAY') {
        target = Math.max(10, this.yesterdaySoldMap[d.id] ?? target);
      } else if (mode === 'SMART_FORECAST') {
        const avg =
          this.recentSalesHistory.length > 0
            ? this.recentSalesHistory.reduce((s, m) => s + (m[d.id] ?? 0), 0) / this.recentSalesHistory.length
            : d.starterStock || 18;
        const weekendMult = this.weekday >= 5 ? 1.25 : 1.05;
        target = Math.max(12, Math.ceil(avg * weekendMult * 1.15));
      }
      const need = Math.max(0, target - d.remainingStock);
      if (need > 0) {
        const cost = need * calcUnitIngredientCost(d, this.marketPriceIndex);
        if (this.cash >= cost) {
          this.cash -= cost;
          this.todayIngredientSpent += cost;
          d.remainingStock += need;
          d.prepStock = d.remainingStock;
        }
      }
    }
  }

  // --- Player Management Actions ---
  updateDish(
    dishId: string,
    patch: Partial<
      Pick<DishState, 'enabled' | 'price' | 'qualityTier' | 'portionLevel' | 'richness' | 'oiliness' | 'spice' | 'configuredCookTime'>
    >
  ): void {
    const d = this.dishes.find((item) => item.id === dishId);
    if (!d) return;
    Object.assign(d, patch);
  }

  applySuggestedPrices(): void {
    const scenario = this.getScenario();
    for (const d of this.dishes) {
      d.price = calcFairPrice(d, this.starRating, scenario);
    }
    this.pushTicker('positive', '已依據星級與食材品質，套用全菜單建議定價！');
  }

  buyStock(dishId: string, qty: number, emergency = false): boolean {
    const d = this.dishes.find((item) => item.id === dishId);
    if (!d || qty <= 0) return false;
    const mult = emergency && this.dayPhase === 'OPEN' ? 1.2 : 1.0;
    const cost = Math.round(qty * calcUnitIngredientCost(d, this.marketPriceIndex) * mult);
    if (this.cash < cost) return false;
    this.cash -= cost;
    this.todayIngredientSpent += cost;
    d.remainingStock += qty;
    d.prepStock = Math.max(d.prepStock, d.remainingStock);
    d.lowStockWarned = false;
    d.soldOutWarned = false;
    this.pushTicker('info', `已採購「${d.name}」${qty} 份（$${cost.toLocaleString()} 圓）`);
    return true;
  }

  restockAllLow(): number {
    let totalCost = 0;
    for (const d of this.dishes) {
      if (!d.enabled) continue;
      const target = Math.max(20, d.starterStock);
      const need = Math.max(0, target - d.remainingStock);
      if (need > 0 && this.buyStock(d.id, need, false)) {
        totalCost += need * calcUnitIngredientCost(d, this.marketPriceIndex);
      }
    }
    return totalCost;
  }

  hireStaff(staffId: string): boolean {
    const s = this.staff.find((m) => m.id === staffId);
    if (!s || s.hired) return false;
    if (this.cash < s.signingFee) return false;
    this.cash -= s.signingFee;
    s.hired = true;
    s.state = 'IDLE';
    const spawn = s.role === 'chef' ? tileToWorld(10, 9) : tileToWorld(6, 7);
    s.x = spawn.x;
    s.z = spawn.z;
    this.pushTicker('positive', `歡迎新成員「${s.name}」加入團隊！`);
    return true;
  }

  fireStaff(staffId: string): boolean {
    const s = this.staff.find((m) => m.id === staffId);
    if (!s || !s.hired) return false;
    const sameRole = this.staff.filter((m) => m.hired && m.role === s.role);
    if (sameRole.length <= 1) return false; // Always keep at least 1 chef and 1 waiter
    s.hired = false;
    s.state = 'IDLE';
    s.assignedTaskId = null;
    this.pushTicker('info', `已與「${s.name}」解除聘約。`);
    return true;
  }

  updateWaiterDuties(staffId: string, duties: Partial<StaffMember['duties']>): void {
    const s = this.staff.find((m) => m.id === staffId && m.role === 'waiter');
    if (!s) return;
    s.duties = { ...s.duties, ...duties };
  }

  updateStaffWage(staffId: string, wage: number): void {
    const s = this.staff.find((m) => m.id === staffId);
    if (!s) return;
    const oldWage = s.dailyWage;
    s.dailyWage = clamp(Math.round(wage), 80, 3000);
    if (s.dailyWage > oldWage * 1.1 && this.dayIndex - s.lastRaiseDay >= 7) {
      s.morale = clamp(s.morale + 10, 0, 100);
      s.lastRaiseDay = this.dayIndex;
      this.pushTicker('positive', `「${s.name}」對加薪非常開心！士氣提升。`);
    }
  }

  trainStaff(staffId: string): boolean {
    const s = this.staff.find((m) => m.id === staffId && m.hired);
    if (!s || this.cash < 2500) return false;
    this.cash -= 2500;
    s.stats.mobility = Math.min(s.stats.talent, s.stats.mobility + 3);
    if (s.role === 'chef') {
      s.stats.technique = Math.min(s.stats.talent, s.stats.technique + 4);
      s.stats.stability = Math.min(s.stats.talent, s.stats.stability + 2);
    } else {
      s.stats.charm = Math.min(95, s.stats.charm + 4);
      s.stats.observation = Math.min(95, s.stats.observation + 3);
    }
    s.morale = clamp(s.morale + 6, 0, 100);
    this.pushTicker('positive', `「${s.name}」完成專業特訓，能力大幅提升！`);
    return true;
  }

  launchCampaign(campaignId: string): boolean {
    const def = MARKETING_CAMPAIGNS.find((m) => m.id === campaignId);
    if (!def || this.cash < def.cost) return false;
    if (this.activeCampaigns.some((c) => c.id === campaignId)) return false;
    this.cash -= def.cost;
    this.todayAdSpent += def.cost;
    this.activeCampaigns.push({ id: campaignId, daysLeft: def.durationDays });
    this.pushTicker('positive', `宣傳企劃「${def.name}」正式啟動！（持續 ${def.durationDays} 天）`);
    return true;
  }

  callCleaningCompany(): boolean {
    const cost = 1500;
    if (this.cash < cost) return false;
    this.cash -= cost;
    this.todayCleaningCost += cost;
    this.floorDirt = 0;
    this.restroomDirt = 0;
    for (const f of this.furniture) f.isDirty = false;
    this.pushTicker('positive', '專業清潔公司已完成全店深度打掃，煥然一新！');
    return true;
  }

  setSurfaceTheme(patch: Partial<{ floorStyle: FloorStyle; wallStyle: WallStyle; tableclothStyle: TableclothStyle }>): void {
    this.surfaces = { ...this.surfaces, ...patch };
    this.pendingEvents.push({ type: 'build_change' });
  }

  updateOperations(patch: Partial<OperationsConfig>): void {
    this.operations = { ...this.operations, ...patch };
  }

  setAutoRestockMode(mode: AutoRestockMode): void {
    this.operations.autoRestockMode = mode;
  }

  placeFurniture(type: FurnitureType, tileX: number, tileZ: number, rotation: 0 | 1 | 2 | 3): { ok: boolean; reason?: string } {
    const def = FURNITURE_BY_TYPE[type];
    if (!def) return { ok: false, reason: '未知物件' };
    if (this.cash < def.cost) return { ok: false, reason: '資金不足' };
    const check = canPlaceFurniture(this.furniture, type, def.width, def.depth, tileX, tileZ, rotation, undefined, this.unlockedPlots);
    if (!check.valid) return { ok: false, reason: check.reason };
    this.cash -= def.cost;
    this.furniture.push({
      id: uid('furn'),
      type,
      tileX,
      tileZ,
      rotation,
      width: def.width,
      depth: def.depth,
      seats: def.seats,
      occupiedByPartyId: null,
      isDirty: false,
      durability: 100,
      luxury: def.luxury,
      trendiness: def.trendiness,
      atmosphere: def.atmosphere,
      auraRadius: def.auraRadius,
      burnerSlots: def.burnerSlots,
      cost: def.cost,
    });
    this.recheckPathWarning();
    this.pendingEvents.push({ type: 'build_change' });
    return { ok: true };
  }

  moveFurniture(id: string, tileX: number, tileZ: number, rotation: 0 | 1 | 2 | 3): { ok: boolean; reason?: string } {
    const item = this.furniture.find((f) => f.id === id);
    if (!item) return { ok: false, reason: '找不到該物件' };
    const check = canPlaceFurniture(this.furniture, item.type, item.width, item.depth, tileX, tileZ, rotation, id, this.unlockedPlots);
    if (!check.valid) return { ok: false, reason: check.reason };
    item.tileX = tileX;
    item.tileZ = tileZ;
    item.rotation = rotation;
    // If guests are seated at this table, relocate them cleanly to the table's new seats!
    if (item.occupiedByPartyId) {
      const party = this.customers.find((p) => p.id === item.occupiedByPartyId);
      if (party) {
        const seats = getSeatWorldPositions(item);
        const center = getFurnitureWorldCenter(item);
        if (party.state === 'SEATED_DECIDING' || party.state === 'WAIT_FOR_WAITER_ORDER' || party.state === 'ORDERED_WAIT_FOOD' || party.state === 'EATING' || party.state === 'POST_MEAL_CHAT') {
          party.x = center.x;
          party.z = center.z;
          party.members.forEach((m, idx) => {
            const s = seats[idx % seats.length];
            if (s) {
              m.x = s.x;
              m.z = s.z;
              m.facing = { x: s.faceX, z: s.faceZ };
            }
          });
        }
      }
    }
    this.recheckPathWarning();
    this.pendingEvents.push({ type: 'build_change' });
    return { ok: true };
  }

  sellFurniture(id: string): { ok: boolean; refund?: number; reason?: string } {
    const idx = this.furniture.findIndex((f) => f.id === id);
    if (idx === -1) return { ok: false, reason: '找不到物件' };
    const item = this.furniture[idx];
    if (item.occupiedByPartyId) return { ok: false, reason: '客人使用中，無法移除' };
    const def = FURNITURE_BY_TYPE[item.type];
    if (def?.essential && this.furniture.filter((f) => f.type === item.type).length <= 1) {
      return { ok: false, reason: '必須保留至少一座核心設備' };
    }
    const refund = Math.round(item.cost * (def?.sellRefundRatio ?? 0.6));
    this.cash += refund;
    this.furniture.splice(idx, 1);
    this.recheckPathWarning();
    this.pendingEvents.push({ type: 'build_change' });
    return { ok: true, refund };
  }

  /** Two Point-style adjacent wing/plot expansion! */
  unlockPlot(plotId: PlotId): { ok: boolean; reason?: string } {
    const check = canUnlockPlot(plotId, this.unlockedPlots);
    if (!check.ok) return check;
    const def = PLOT_BY_ID[plotId];
    if (!def) return { ok: false, reason: '未知地塊' };
    if (this.gameMode !== 'sandbox' && this.cash < def.cost) {
      return { ok: false, reason: `資金不足（需 $${def.cost.toLocaleString()} 圓）` };
    }
    if (this.gameMode !== 'sandbox') {
      this.cash -= def.cost;
    }
    this.unlockedPlots.push(plotId);
    this.recheckPathWarning();
    const cx = (def.x0 + def.x1) * 0.5 - GRID_W / 2;
    const cz = (def.z0 + def.z1) * 0.5 - GRID_H / 2;
    this.pendingEvents.push({ type: 'build_change' });
    this.pendingEvents.push({ type: 'star_upgrade', star: this.starRating });
    this.pendingEvents.push({ type: 'particle_burst', x: cx, z: cz, burst: 'star' });
    this.pushTicker('vip', `成功擴建「${def.name}」（${def.subtitle}）！牆面已打通，立即佈置全新空間！`, {
      focusTarget: { type: 'world', x: cx, z: cz },
    });
    return { ok: true };
  }

  private recheckPathWarning(): void {
    const res = validateLayoutReachability(this.furniture, this.unlockedPlots);
    this.hasPathWarning = !res.ok;
    this.pathWarningText = res.warning;
  }

  getRotatedFootprintForType(type: FurnitureType, rotation: 0 | 1 | 2 | 3) {
    const def = FURNITURE_BY_TYPE[type];
    return def ? getRotatedFootprint(def.width, def.depth, rotation) : { w: 1, d: 1 };
  }

  getRolling28Guests(): number {
    return this.ledgerHistory.slice(0, 27).reduce((s, l) => s + l.guestsServed, this.todayGuests);
  }

  getAvgChefTech(): number {
    const chefs = this.staff.filter((s) => s.hired && s.role === 'chef');
    if (chefs.length === 0) return 0;
    return Math.round(chefs.reduce((a, c) => a + c.stats.technique, 0) / chefs.length);
  }

  getAvgStaffMorale(): number {
    const hired = this.staff.filter((s) => s.hired);
    if (hired.length === 0) return 0;
    return Math.round(hired.reduce((a, c) => a + c.morale, 0) / hired.length);
  }

  getSnapshot(initialized: boolean): HudSnapshot {
    const scenario = this.getScenario();
    const decor = calcDecorMetrics(this.furniture, this.surfaces, this.operations, this.floorDirt, this.restroomDirt);
    const kitchen = calcKitchenCapabilities(this.furniture);
    const avgEval = this.getAverageEvaluation();
    const lowStockCount = this.dishes.filter((d) => d.enabled && d.remainingStock > 0 && d.remainingStock <= Math.max(3, Math.ceil(d.prepStock * 0.25))).length;
    const soldOutCount = this.dishes.filter((d) => d.enabled && d.remainingStock === 0).length;
    const seatedCount = this.customers
      .filter((p) => p.assignedTableId && p.state !== 'LEAVING' && p.state !== 'LEAVE_ANGRY')
      .reduce((s, p) => s + p.size, 0);
    const activeChefsCooking = this.staff.filter((s) => s.hired && s.role === 'chef' && s.state === 'COOKING').length;
    const lastMonthProfit = this.ledgerHistory.slice(0, 28).reduce((s, l) => s + l.netProfit, 0);
    const lastMonthRevenue = this.ledgerHistory.slice(0, 28).reduce((s, l) => s + l.totalRevenue, 0);

    return {
      initialized,
      scenarioId: this.scenarioId,
      gameMode: this.gameMode,
      restaurantName: this.restaurantName,
      district: scenario.district,
      flagCode: scenario.flagCode,
      dayPhase: this.dayPhase,
      year: this.year,
      month: this.month,
      dayOfMonth: this.dayOfMonth,
      weekday: this.weekday,
      dayIndex: this.dayIndex,
      clockMinutes: this.clockMinutes,
      weather: this.weather,
      tomorrowWeather: this.tomorrowWeather,
      speed: this.speed,
      cash: this.cash,
      loanBalance: this.loanBalance,
      todayGuests: this.todayGuests,
      todayRevenue: this.todayFoodSales + this.todayDrinkSales + this.todayTips,
      todayFoodSales: this.todayFoodSales,
      todayDrinkSales: this.todayDrinkSales,
      todayTips: this.todayTips,
      todayIngredientSpent: this.todayIngredientSpent,
      todayGuestsLost: this.todayGuestsLost,
      seatedCount,
      maxSeats: decor.seats,
      activeChefsCooking,
      starRating: this.starRating,
      starScore: Number(clamp(this.starRating + (avgEval - 200) / 100, 1.0, 5.0).toFixed(1)),
      avgEvaluation: avgEval,
      fame: this.fame,
      magazineRank: this.magazineRank,
      cumulativeGuests: this.cumulativeGuests,
      rolling28Guests: this.getRolling28Guests(),
      lastMonthRevenue,
      lastMonthProfit,
      floorDirt: this.floorDirt,
      restroomDirt: this.restroomDirt,
      decor,
      kitchen,
      unlockedPlots: [...this.unlockedPlots],
      surfaces: { ...this.surfaces },
      operations: { ...this.operations },
      dishes: this.dishes.map((d) => ({ ...d })),
      staff: this.staff.map((s) => ({ ...s, stats: { ...s.stats }, duties: { ...s.duties } })),
      activeCampaigns: this.activeCampaigns.map((c) => ({ ...c })),
      ticker: this.ticker.slice(0, 20),
      ledgerHistory: this.ledgerHistory.slice(0, 14),
      latestLedger: this.latestLedger,
      lowStockCount,
      soldOutCount,
      hasPathWarning: this.hasPathWarning,
      pathWarningText: this.pathWarningText,
      activeMarketPriceIndex: this.marketPriceIndex,
      activeEventBanner: this.activeEventBanner,
      furniture: this.furniture.map((f) => ({ ...f })),
      customers: this.customers,
      kitchenOrders: this.kitchenOrders,
    };
  }

  serialize(): SerializedGameState {
    return {
      version: 2,
      scenarioId: this.scenarioId,
      gameMode: this.gameMode,
      restaurantName: this.restaurantName,
      year: this.year,
      month: this.month,
      dayOfMonth: this.dayOfMonth,
      weekday: this.weekday,
      dayIndex: this.dayIndex,
      clockMinutes: this.clockMinutes,
      dayPhase: this.dayPhase,
      weather: this.weather,
      tomorrowWeather: this.tomorrowWeather,
      cash: this.cash,
      loanBalance: this.loanBalance,
      starRating: this.starRating,
      fame: this.fame,
      magazineRank: this.magazineRank,
      cumulativeGuests: this.cumulativeGuests,
      evalHistory: [...this.evalHistory],
      floorDirt: this.floorDirt,
      restroomDirt: this.restroomDirt,
      unlockedPlots: [...this.unlockedPlots],
      surfaces: { ...this.surfaces },
      operations: { ...this.operations },
      dishes: this.dishes.map((d) => ({ ...d })),
      staff: this.staff.map((s) => ({ ...s, stats: { ...s.stats }, duties: { ...s.duties }, path: [] })),
      furniture: this.furniture.map((f) => ({ ...f, occupiedByPartyId: null })),
      activeCampaigns: [...this.activeCampaigns],
      ledgerHistory: [...this.ledgerHistory],
      ticker: [...this.ticker],
      yesterdaySoldMap: { ...this.yesterdaySoldMap },
      recentSalesHistory: [...this.recentSalesHistory],
    };
  }

  deserialize(data: SerializedGameState): void {
    this.scenarioId = data.scenarioId;
    this.gameMode = data.gameMode;
    this.restaurantName = data.restaurantName;
    this.year = data.year;
    this.month = data.month;
    this.dayOfMonth = data.dayOfMonth;
    this.weekday = data.weekday;
    this.dayIndex = data.dayIndex;
    this.clockMinutes = data.clockMinutes;
    this.dayPhase = data.dayPhase === 'DAILY_SETTLEMENT' ? 'OPEN' : data.dayPhase;
    this.weather = data.weather;
    this.tomorrowWeather = data.tomorrowWeather;
    this.cash = data.cash;
    this.loanBalance = data.loanBalance;
    this.starRating = data.starRating;
    this.fame = data.fame;
    this.magazineRank = data.magazineRank;
    this.cumulativeGuests = data.cumulativeGuests;
    this.evalHistory = data.evalHistory.length > 0 ? data.evalHistory : [215];
    this.floorDirt = data.floorDirt;
    this.restroomDirt = data.restroomDirt;
    this.unlockedPlots = data.unlockedPlots && data.unlockedPlots.length > 0 ? [...data.unlockedPlots] : [...DEFAULT_UNLOCKED_PLOTS];
    this.surfaces = data.surfaces;
    this.operations = data.operations;
    this.dishes = data.dishes;
    this.staff = data.staff;
    this.furniture = data.furniture;
    this.activeCampaigns = data.activeCampaigns;
    this.ledgerHistory = data.ledgerHistory;
    this.ticker = data.ticker;
    this.yesterdaySoldMap = data.yesterdaySoldMap;
    this.recentSalesHistory = data.recentSalesHistory;
    this.customers = [];
    this.kitchenOrders = [];
    this.latestLedger = this.ledgerHistory[0] ?? null;
    this.recheckPathWarning();
    this.seedAmbientScene(2);
    this.pendingEvents.push({ type: 'build_change' });
    this.pushTicker('info', `已載入存檔：「${this.restaurantName}」`);
  }

  /** Helper for unit tests / quick checks */
  getGridDimensions() {
    return { width: GRID_W, height: GRID_H };
  }
}
