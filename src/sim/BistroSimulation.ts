import { pickNationPortraitId } from '../art/customerPortraits';
import {
  CUSTOMER_ARCHETYPES,
  DISH_CATALOG,
  FURNITURE_BY_TYPE,
  MARKETING_CAMPAIGNS,
  SCENARIOS,
  STAFF_BADGE_COLORS,
  STAFF_CATALOG,
  WEEKDAY_NAMES,
} from './catalogs';
import {
  ALL_NATIONALITIES,
  APPEAL_THEMES_CATALOG,
  CONSUMABLE_BY_ID,
  CONSUMABLE_CATALOG,
  DIFFICULTY_CONFIGS,
  EQUIPMENT_BY_ID,
  EQUIPMENT_CATALOG,
  MYSTERY_ORGANIZATIONS,
  MYSTERY_ORG_LIST,
  TRAIT_CATALOG,
  generateRandomCandidatePool,
  inferStaffArchetype,
  normalizeStaffTraits,
} from './expansionCatalogs';
import {
  aggregateSynergyTotals,
  calcCustomerEvaluation,
  calcDecorMetrics,
  calcDishTasteScore,
  calcEntryProbability,
  calcFairDailyWage,
  calcFairPrice,
  calcGinzaItamaeHarmony,
  calcKitchenCapabilities,
  calcMagazineRank,
  calcStaffTrainingCost,
  calcTraitModifiers,
  calcUnitIngredientCost,
  calcWaiterEffectiveCharm,
  clamp,
  createEmptySynergyTotals,
  evaluateSynergyCombos,
  getEffectiveStaffStats,
  getNextStarRequirements,
  getStaffTraitModifiers,
  getStageHourlyTrafficMult,
  getTimeOfDaySpeedMult,
  isParisArtDressActive,
  isStaffOverTalentCap,
} from './formulas';
import {
  CURRENT_SAVE_VERSION,
  loadMetaUnlocks,
  migrateSaveState,
  recordStageClearMetaUnlock,
} from './saveStorage';
import {
  EVENT_MODIFIER_PRESETS,
  RANDOM_DAILY_EVENTS,
  getStoryBeat,
  rollRandomDailyEvent,
} from './storyCatalog';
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
  findFurnitureSideTile,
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
  ActiveDayEventState,
  ActiveMysteryCritic,
  ActiveSynergyCombo,
  AutoRestockMode,
  BlindBoxReward,
  CustomerArchetypeId,
  CustomerEntity,
  CustomerParty,
  DailyLedger,
  DayPhase,
  DifficultyLevel,
  DishState,
  EquipmentSlot,
  FloatingPopupEvent,
  FloatingPopupKind,
  FloorStyle,
  SynergyComboId,
  SynergyTotals,
  FurnitureType,
  GameMode,
  HudSnapshot,
  KairoPoints,
  KitchenOrder,
  MysteryOrgId,
  NationalityCode,
  OperationsConfig,
  OrderedItem,
  OwnedEquipment,
  PlacedFurniture,
  PlotId,
  ScenarioId,
  SerializedGameState,
  SimEvent,
  SimSpeed,
  StaffMember,
  StaffStats,
  StageChallengeProgress,
  StarterLayoutTemplate,
  StoryChoiceEffect,
  StoryDialogueNode,
  SurfaceTheme,
  TableclothStyle,
  TickerEvent,
  TickerSeverity,
  WallStyle,
  WeatherType,
} from './types';

let idCounter = 1;
const SESSION_UID_TAG = Date.now().toString(36);
function uid(prefix: string): string {
  idCounter += 1;
  return `${prefix}_${SESSION_UID_TAG}_${idCounter}`;
}

export class BistroSimulation {
  scenarioId: ScenarioId = 'newyork';
  gameMode: GameMode = 'standard';
  difficulty: DifficultyLevel = 'normal';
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
  kitchenPlotId: PlotId = 'main';
  private smartRestockTimer = 0;

  // Kairosoft-style points, Blind Box Gacha, Equipment, Consumables, Permanent Traits & Mystery Critics!
  kairoPoints: KairoPoints = { culinary: 24, appeal: 18, craft: 16 };
  blindBoxTickets = 1;
  ownedEquipment: OwnedEquipment[] = [];
  ownedConsumables: Record<string, number> = {};
  activeTraitIds: string[] = [];
  unlockedAppealThemes: string[] = [];
  unlockedBlueprints: FurnitureType[] = [];
  smartPosUnlocked = false;
  unlockedDishIds: string[] = [];
  readonly smartPosCost = 6500;
  mysteryCriticsPassed = 0;
  prioritizeMysteryCritic = false;

  // Phase 3: Storyline dialogues, dynamic day events, stage challenge & cross-stage meta-unlocks
  triggeredStoryIds: string[] = [];
  pendingDialogues: StoryDialogueNode[] = [];
  activeStageChallenge: StageChallengeProgress | null = null;
  activeDayEvent: ActiveDayEventState | null = null;
  storyMuted = false;
  metaUnlockedRewardIds: string[] = [];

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
    autoRestockMode: 'MANUAL',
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
  private vipCooldownDays = 2;
  private restroomCleanTimer = 0;
  private pendingEvents: SimEvent[] = [];
  private pendingPopups: FloatingPopupEvent[] = [];
  activeSynergies: ActiveSynergyCombo[] = [];
  synergyTotals: SynergyTotals = createEmptySynergyTotals();
  discoveredSynergyIds: SynergyComboId[] = [];
  todayLivePoints: KairoPoints = { culinary: 0, appeal: 0, craft: 0 };
  cryoPreserveDays = 0;
  viralReelDays = 0;
  guaranteedCriticNextDay = false;
  private lastLivePopupMins: Record<'cp' | 'ap' | 'fp', number> = { cp: -99, ap: -99, fp: -99 };
  private rngState = 20261230;
  private hasCustomSeed = false;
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
    this.hasCustomSeed = true;
  }

  getScenario() {
    return SCENARIOS[this.scenarioId];
  }

  setDifficulty(level: DifficultyLevel): void {
    this.difficulty = level;
    const cfg = DIFFICULTY_CONFIGS[level];
    this.pushTicker('info', `已切換經營難度為「${cfg.label}」`);
  }

  getDifficultyConfig() {
    return DIFFICULTY_CONFIGS[this.difficulty] ?? DIFFICULTY_CONFIGS.normal;
  }

  startNewGame(
    scenarioId: ScenarioId,
    customName?: string,
    mode: GameMode = 'standard',
    demoMode = false,
    difficulty: DifficultyLevel = 'normal'
  ): void {
    const scenario = SCENARIOS[scenarioId];
    this.scenarioId = scenarioId;
    this.gameMode = mode;
    this.difficulty = difficulty;
    const diffCfg = this.getDifficultyConfig();
    this.restaurantName = (customName ?? scenario.defaultName).trim() || scenario.defaultName;
    if (!this.hasCustomSeed) {
      // Fresh randomness on every new game so recruitment pools differ each run!
      this.rngState = ((Date.now() ^ Math.floor(Math.random() * 0xffffffff)) >>> 0) || 20261230;
    }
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

    this.cash =
      mode === 'sandbox'
        ? 9999999
        : Math.round((scenario.startingCash * diffCfg.startingCashMult) / 500) * 500;
    this.loanBalance = 0;
    this.starRating = 1;
    this.fame =
      scenario.id === 'paris'
        ? 22
        : scenario.id === 'kyoto_jp'
          ? 20
          : scenario.id === 'newyork'
            ? 19
            : scenario.id === 'hongkong'
              ? 18
              : 16;
    this.magazineRank = 38;
    this.cumulativeGuests = 0;
    this.evalHistory = [212, 220, 218];
    this.floorDirt = 4;
    this.restroomDirt = 6;
    this.unlockedPlots = [...DEFAULT_UNLOCKED_PLOTS];
    this.marketPriceIndex = 1.0;
    this.activeEventBanner = null;
    this.activeEventDaysLeft = 0;
    this.vipCooldownDays = 1;
    this.cryoPreserveDays = 0;
    this.viralReelDays = 0;
    this.guaranteedCriticNextDay = false;

    // Kairosoft points, Blind Box, Starter Gear & Cross-Stage Meta-Unlocks
    const meta = loadMetaUnlocks();
    this.metaUnlockedRewardIds = [...meta.unlockedRewardIds];
    this.storyMuted = mode === 'sandbox';
    this.triggeredStoryIds = [];
    this.pendingDialogues = [];
    this.activeDayEvent = null;
    this.activeStageChallenge = {
      id: `${scenarioId}_3star`,
      label: `達成 3★ 解鎖「${scenario.metaReward.label}」`,
      completed: meta.clearedStageIds.includes(scenarioId),
    };

    this.kairoPoints =
      mode === 'sandbox'
        ? { culinary: 300, appeal: 300, craft: 300 }
        : { culinary: 26, appeal: 20, craft: 18 };
    this.blindBoxTickets = mode === 'sandbox' ? 8 : 2;
    this.ownedEquipment = [
      { uid: uid('eq'), defId: 'eq_brass_stopwatch', equippedByStaffId: null },
      ...(scenario.cuisineTheme === 'japanese'
        ? [{ uid: uid('eq'), defId: 'eq_damascus_knife', equippedByStaffId: null }]
        : []),
    ];
    this.ownedConsumables = {
      book_culinary: 1,
      elixir_team_energy: 1,
    };
    this.activeTraitIds = [];
    this.unlockedAppealThemes = [];
    const unlockedBps = new Set<FurnitureType>(
      mode === 'sandbox'
        ? ['decor_koi_pond', 'decor_grand_piano', 'decor_sushi_bar', 'decor_imperial_chandelier']
        : []
    );
    if (this.metaUnlockedRewardIds.includes('meta_ny_piano')) unlockedBps.add('decor_grand_piano');
    if (this.metaUnlockedRewardIds.includes('meta_ginza_sushi_counter')) unlockedBps.add('decor_sushi_bar');
    this.unlockedBlueprints = Array.from(unlockedBps);
    this.smartPosUnlocked = mode === 'sandbox';
    const unlockedDishes = new Set<string>(
      mode === 'sandbox' ? DISH_CATALOG.filter((d) => !d.isResearchDish).map((d) => d.id) : []
    );
    if (this.metaUnlockedRewardIds.includes('meta_tokyo_demiglace')) {
      unlockedDishes.add('meta_demiglace_signature');
    }
    this.unlockedDishIds = Array.from(unlockedDishes);
    this.mysteryCriticsPassed = 0;
    this.prioritizeMysteryCritic = false;
    this.kitchenPlotId = 'main';
    this.smartRestockTimer = 0;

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
      autoRestockMode: mode === 'sandbox' ? 'SMART_FORECAST' : 'MANUAL',
      acceptingGuests: true,
      restroomCleanInterval: 60,
    };

    const isJapaneseStage = scenario.cuisineTheme === 'japanese';
    const starterDishSet = new Set<string>(scenario.starterDishIds);
    this.dishes = DISH_CATALOG.map((d) => {
      const price = Math.round((d.baseFairPrice * scenario.priceToleranceMult) / 5) * 5;
      const researched = !d.isResearchDish;
      const enabled = researched && starterDishSet.has(d.id);
      const starterStock = enabled ? Math.max(18, d.starterStock || 20) : 0;
      return {
        ...d,
        enabled,
        price,
        prepStock: starterStock,
        remainingStock: starterStock,
        qualityTier: 3,
        portionLevel: 3,
        richness: d.defaultRichness,
        oiliness: d.defaultOiliness,
        spice: d.defaultSpice,
        configuredCookTime: d.idealCookTime,
        dishLevel: 1,
        researched,
        masteryXp: 0,
        soldToday: 0,
        revenueToday: 0,
        lowStockWarned: false,
        soldOutWarned: false,
        totalSoldAllTime: 0,
      };
    });

    // Starter Staff (hired core team + fresh randomized candidate pool every new game!)
    let colorIdx = 0;
    const starterHiredStaff: StaffMember[] = STAFF_CATALOG.filter((s) => Boolean(s.starterHired)).map((s) => {
      const isWaiter = s.role === 'waiter';
      const badgeColor = isWaiter ? STAFF_BADGE_COLORS[colorIdx++ % STAFF_BADGE_COLORS.length] : '#F5ECE0';
      const spawn = isWaiter
        ? s.id === 'waiter_satomi'
          ? tileToWorld(7, 9)
          : tileToWorld(6, 6)
        : s.id === 'chef_kobayashi'
          ? tileToWorld(10, 8)
          : tileToWorld(10, 10);
      const isJpChef = isJapaneseStage && s.role === 'chef';
      const nat: NationalityCode =
        scenario.id === 'paris' && s.id === 'waiter_satomi'
          ? 'FR'
          : isJapaneseStage
            ? 'JP'
            : s.nationality ?? (s.id.includes('satomi') || s.id.includes('kobayashi') ? 'JP' : 'HK');
      const traits = isJpChef ? ['jp_artisan', 'iron_steady'] : normalizeStaffTraits(s.traits, s.role);
      return {
        ...s,
        avatarId: isJpChef ? 'chef-iga' : s.avatarId,
        spriteVariant: isJpChef ? 'chef_iga' : s.spriteVariant,
        archetype: inferStaffArchetype(s),
        traits,
        nationality: nat,
        rarity: s.rarity ?? 'common',
        specialtyCategory: isJpChef ? 'JAPANESE' : s.specialtyCategory,
        hired: true,
        stamina: 100,
        morale: 78,
        xp: 0,
        level: 1,
        duties: isWaiter
          ? s.id === 'waiter_satomi'
            ? { host: true, cashier: true, serve: true, clean: false }
            : { host: false, cashier: false, serve: true, clean: true }
          : { host: false, cashier: false, serve: false, clean: false },
        badgeColor,
        equippedToolUid: null,
        equippedAttireUid: null,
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
        trainCount: 0,
      };
    });

    const existingNames = new Set(starterHiredStaff.map((s) => s.name));
    const existingAvatars = new Set(starterHiredStaff.map((s) => s.avatarId));
    const randomCandidates = generateRandomCandidatePool(
      () => this.rng(),
      10,
      scenarioId,
      existingNames,
      this.starRating,
      existingAvatars
    );
    this.staff = [...starterHiredStaff, ...randomCandidates];

    // Stage-Differentiated Bootstrap Starter Layout (always 10 seats, 1 stove, 1 pass, 1 register, 1 restroom, 0 fridges!)
    this.furniture = [];
    this.buildStarterLayout(scenario.starterLayoutTemplate);

    this.customers = [];
    this.kitchenOrders = [];
    this.activeCampaigns = [];
    this.ledgerHistory = [];
    this.latestLedger = null;
    this.ticker = [];
    this.yesterdaySoldMap = {};
    this.recentSalesHistory = [];

    this.discoveredSynergyIds = [];
    this.pendingPopups = [];
    this.rebuildDecorAndSynergies(false);

    this.resetDailyCounters();
    this.recheckPathWarning();

    // Seed initial passersby and diners so the bistro feels alive on frame 1!
    this.seedAmbientScene(demoMode ? 4 : 2);
    this.pushTicker(
      'info',
      isJapaneseStage
        ? `歡迎光臨「${this.restaurantName}」和風料亭！${scenario.gimmick.title}生效中！`
        : `歡迎光臨「${this.restaurantName}」！「${scenario.gimmick.title}」生效中，已贈送 2 張盲盒券！`
    );
    if (scenario.id === 'newyork') {
      this.pushTicker('warning', '「炸雞」的材料所剩不多了。', {
        quickAction: { label: '補貨', panel: 'inventory', filterId: 'fried_chicken' },
      });
    }
    if (!demoMode && !this.storyMuted) {
      this.checkStoryTriggers();
    }
    this.pendingEvents.push({ type: 'day_open' });
  }

  private buildStarterLayout(template: StarterLayoutTemplate): void {
    // Common core stations placed cleanly within main plot (0..13, 0..11) leaving door (4,11)-(5,11) & queue clear
    if (template === 'hk_narrow') {
      // Compact narrow corridor optimized for rapid Central HK lunch turnover
      this.addStarterFurniture('register', 6, 10, 0);
      this.addStarterFurniture('kitchen_pass', 9, 8, 0);
      this.addStarterFurniture('kitchen_stove', 11, 8, 0);
      this.addStarterFurniture('restroom', 12, 0, 0);
      this.addStarterFurniture('table_2', 1, 2, 0);
      this.addStarterFurniture('table_2', 1, 5, 0);
      this.addStarterFurniture('table_2', 1, 8, 0);
      this.addStarterFurniture('table_4', 5, 3, 0);
      this.addStarterFurniture('plant_boxwood', 0, 0, 0);
      return;
    }

    if (template === 'paris_salon') {
      // Artistic Left Bank salon: 10 seats, burgundy velvet vibes + 1 starter painting easel
      this.addStarterFurniture('register', 7, 10, 0);
      this.addStarterFurniture('kitchen_pass', 9, 8, 0);
      this.addStarterFurniture('kitchen_stove', 11, 8, 0);
      this.addStarterFurniture('restroom', 12, 0, 0);
      this.addStarterFurniture('table_4', 3, 3, 0);
      this.addStarterFurniture('table_4', 7, 3, 0);
      this.addStarterFurniture('table_2', 1, 6, 0);
      this.addStarterFurniture('painting_easel', 0, 1, 0);
      this.addStarterFurniture('lamp_floor', 6, 0, 0);
      return;
    }

    if (template === 'ginza_counter') {
      // Authentic Japanese Ginza layout: tatami seating + marble counter + lucky golden cat + warm lantern
      this.addStarterFurniture('register', 7, 10, 0);
      this.addStarterFurniture('kitchen_pass', 9, 8, 0);
      this.addStarterFurniture('kitchen_stove', 11, 8, 0);
      this.addStarterFurniture('restroom', 12, 0, 0);
      this.addStarterFurniture('table_tatami_4', 4, 3, 0);
      this.addStarterFurniture('table_tatami_4', 8, 3, 0);
      this.addStarterFurniture('table_marble_2', 1, 6, 0);
      this.addStarterFurniture('decor_golden_cat', 0, 0, 0);
      this.addStarterFurniture('lamp_floor', 6, 0, 0);
      return;
    }

    if (template === 'tokyo_cozy') {
      // Warm cozy neighborhood Yoshoku diner
      this.addStarterFurniture('register', 7, 10, 0);
      this.addStarterFurniture('kitchen_pass', 9, 8, 0);
      this.addStarterFurniture('kitchen_stove', 11, 8, 0);
      this.addStarterFurniture('restroom', 12, 0, 0);
      this.addStarterFurniture('table_4', 3, 2, 0);
      this.addStarterFurniture('table_4', 7, 2, 0);
      this.addStarterFurniture('table_2', 1, 5, 0);
      this.addStarterFurniture('plant_boxwood', 0, 0, 0);
      this.addStarterFurniture('lamp_floor', 10, 0, 0);
      return;
    }

    // Default: 'ny_bistro' (classic Paradise layout, keeps (8,8) walkable!)
    this.addStarterFurniture('register', 7, 10, 0);
    this.addStarterFurniture('kitchen_pass', 9, 8, 0);
    this.addStarterFurniture('kitchen_stove', 11, 8, 0);
    this.addStarterFurniture('restroom', 12, 0, 0);
    this.addStarterFurniture('table_4', 4, 3, 0);
    this.addStarterFurniture('table_4', 8, 3, 0);
    this.addStarterFurniture('table_2', 1, 6, 0);
    this.addStarterFurniture('plant_boxwood', 0, 0, 0);
    this.addStarterFurniture('lamp_floor', 6, 0, 0);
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
    this.todayLivePoints = { culinary: 0, appeal: 0, craft: 0 };
    this.lastLivePopupMins = { cp: -99, ap: -99, fp: -99 };
    for (const d of this.dishes) {
      d.soldToday = 0;
      d.revenueToday = 0;
      d.lowStockWarned = false;
      d.soldOutWarned = false;
    }
  }

  private seedAmbientScene(seatedParties: number): void {
    const enabledMains = this.dishes.filter(
      (d) =>
        d.enabled &&
        d.researched &&
        d.category !== 'DRINK' &&
        d.category !== 'ALCOHOL' &&
        d.category !== 'DESSERT'
    );
    const dishA = enabledMains[0]?.id ?? this.getScenario().starterDishIds[0] ?? 'omurice';
    const dishB = enabledMains[1]?.id ?? enabledMains[0]?.id ?? dishA;
    const dishWait = enabledMains[enabledMains.length - 1]?.id ?? dishA;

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
      const eatenDish = i === 0 ? dishA : dishB;
      party.members.forEach((m, idx) => {
        const s = seats[idx % seats.length];
        m.x = s.x;
        m.z = s.z;
        m.facing = { x: s.faceX, z: s.faceZ };
        m.isSitting = true;
        m.seatY = s.seatY;
        m.dishY = s.dishY;
        m.seatStyle = s.seatStyle;
        if (party.state === 'EATING') {
          m.isEating = true;
          m.dishId = eatenDish;
        }
      });
      if (party.state === 'EATING') {
        party.bubbleDishId = eatenDish;
        const dishObj = this.dishes.find((d) => d.id === eatenDish);
        party.orders = party.members.map(() => ({
          dishId: eatenDish,
          orderId: uid('ord'),
          pricePaid: dishObj?.price ?? 240,
          tasteScore: 76,
          ready: true,
          served: true,
          cookedByChefId: this.staff.find((s) => s.role === 'chef' && s.hired)?.id,
        }));
        party.billTotal = party.orders.reduce((s, o) => s + o.pricePaid, 0);
      } else {
        party.bubbleDishId = dishWait;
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

  pushPopup(x: number, z: number, text: string, kind: FloatingPopupKind, value: number): void {
    if (this.pendingPopups.length >= 32) {
      this.pendingPopups.shift();
    }
    this.pendingPopups.push({ x, z, text, kind, value });
  }

  drainPopups(): FloatingPopupEvent[] {
    if (this.pendingPopups.length === 0) return [];
    const copy = this.pendingPopups;
    this.pendingPopups = [];
    return copy;
  }

  private grantLiveKairoPoint(kind: 'cp' | 'ap' | 'fp', x: number, z: number, amount = 1): boolean {
    const caps: Record<'cp' | 'ap' | 'fp', number> = { cp: 12, ap: 10, fp: 10 };
    const currentToday =
      kind === 'cp'
        ? this.todayLivePoints.culinary
        : kind === 'ap'
          ? this.todayLivePoints.appeal
          : this.todayLivePoints.craft;
    if (currentToday >= caps[kind]) return false;
    if (this.clockMinutes - this.lastLivePopupMins[kind] < 0.6) return false;
    this.lastLivePopupMins[kind] = this.clockMinutes;

    const granted = Math.min(amount, caps[kind] - currentToday);
    if (granted <= 0) return false;
    if (kind === 'cp') {
      this.kairoPoints.culinary += granted;
      this.todayLivePoints.culinary += granted;
      this.pushPopup(x, z, `+${granted} CP`, 'cp', granted);
    } else if (kind === 'ap') {
      this.kairoPoints.appeal += granted;
      this.todayLivePoints.appeal += granted;
      this.pushPopup(x, z, `+${granted} AP`, 'ap', granted);
    } else {
      this.kairoPoints.craft += granted;
      this.todayLivePoints.craft += granted;
      this.pushPopup(x, z, `+${granted} FP`, 'fp', granted);
    }
    return true;
  }

  rebuildDecorAndSynergies(announceDiscovery = false): void {
    this.activeSynergies = evaluateSynergyCombos(this.furniture, this.unlockedPlots);
    this.synergyTotals = aggregateSynergyTotals(this.activeSynergies, this.furniture);
    if (!announceDiscovery) {
      for (const c of this.activeSynergies) {
        if (!this.discoveredSynergyIds.includes(c.id)) {
          this.discoveredSynergyIds.push(c.id);
        }
      }
      return;
    }
    for (const c of this.activeSynergies) {
      if (this.discoveredSynergyIds.includes(c.id)) continue;
      this.discoveredSynergyIds.push(c.id);
      this.kairoPoints.appeal += 5;
      this.kairoPoints.craft += 5;
      this.pushTicker(
        'vip',
        `✨ 發現空間相性【${c.name}】：${c.effectLabel}！（首次獎勵 魅力+5、匠藝+5）`
      );
      this.pendingEvents.push({ type: 'star_upgrade', star: this.starRating });
      const member = this.furniture.find((f) => f.id === c.memberFurnitureIds[0]);
      if (member) {
        const pos = getFurnitureWorldCenter(member);
        this.pushPopup(pos.x, pos.z, 'Combo!', 'combo', 1);
      }
    }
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
        const kitchenPop = calcKitchenCapabilities(this.furniture, this.unlockedAppealThemes);
        const traitMods = calcTraitModifiers(this.activeTraitIds);
        const hr = Math.floor(this.clockMinutes / 60);
        const hMult = getStageHourlyTrafficMult(scenario, hr);
        const isWeekend = this.weekday >= 5;
        const dayMult = isWeekend ? scenario.weekendBoost : scenario.weekdayBoost;
        const weatherMult = this.weather === 'RAIN' ? 0.72 : this.weather === 'CLOUDY' ? 0.94 : 1.0;
        const adTrafficMult = this.activeCampaigns.reduce((acc, c) => {
          const def = MARKETING_CAMPAIGNS.find((m) => m.id === c.id);
          return acc * (def?.trafficMult ?? 1);
        }, 1);
        const eventTrafficMult = this.activeDayEvent?.trafficMult ?? 1.0;
        const viralTrafficMult = this.viralReelDays > 0 ? 1.35 : 1.0;
        const eveningSynergyMult =
          hr >= 17 ? 1 + this.synergyTotals.eveningTrafficBonus + kitchenPop.nightTrafficBonus : 1.0;
        const popTrafficMult =
          (1 + kitchenPop.totalPopularityBonus * 0.008) * traitMods.trafficMult * viralTrafficMult * eveningSynergyMult;
        const partiesPerRealSec =
          (scenario.baseFootTraffic * hMult * dayMult * weatherMult * adTrafficMult * eventTrafficMult * popTrafficMult) / 140;
        const nextDelay = clamp((1.0 / Math.max(0.18, partiesPerRealSec)) * (0.7 + this.rng() * 0.6), 1.2, 5.5);
        this.spawnTimer = nextDelay;

        const streetCount = this.customers.filter((p) => p.state === 'PASS_BY').length;
        const hasActiveCritic = this.customers.some((p) => p.isVip && p.state !== 'LEAVING' && p.state !== 'LEAVE_ANGRY');
        if (this.guaranteedCriticNextDay && !hasActiveCritic && this.clockMinutes >= this.operations.openHour * 60 + 25) {
          this.guaranteedCriticNextDay = false;
          this.summonMysteryCritic();
        } else if (streetCount < 8 && this.customers.length < 24) {
          const vipBoost =
            this.activeCampaigns.reduce(
              (a, c) => a + (MARKETING_CAMPAIGNS.find((m) => m.id === c.id)?.vipBoost ?? 0),
              0
            ) + kitchenPop.artVipBoost;
          const spawnVip = !hasActiveCritic && this.vipCooldownDays <= 0 && this.rng() < 0.045 + vipBoost * 0.07;
          const party = this.createParty(spawnVip);
          if (spawnVip) this.vipCooldownDays = 2;
          this.customers.push(party);
        }
      }
    }

    const blocked = buildBlockedGrid(this.furniture, undefined, this.unlockedPlots);
    const congestion = this.computeCongestionMap();
    const kitchen = calcKitchenCapabilities(this.furniture, this.unlockedAppealThemes);

    this.tickCustomers(dtSimSec, dSimMin, blocked, congestion);
    this.tickChefs(dSimMin, blocked);
    this.tickWaiters(dtSimSec, dSimMin, blocked, congestion);
    this.tickKitchenPass(dSimMin);
    this.tickSmartMiddayRestock(dSimMin);

    // Light ambient dust & stamina drain (Prep Tables, AC Towers, Staff Coffee Machine, endurance & traits!)
    const staffDrainRate = (this.operations.closeHour - this.operations.openHour > 11 ? 1.35 : 1.0) * (dSimMin / 60);
    for (const s of this.staff) {
      if (!s.hired) continue;
      const effStats = getEffectiveStaffStats(s, this.ownedEquipment);
      const staffMods = getStaffTraitModifiers(s, this.ownedEquipment);
      const busy = s.state !== 'IDLE';
      const roleSave = s.role === 'chef' ? kitchen.staminaSaveMult : Math.max(0.7, 1 - kitchen.coffeeMachineCount * 0.15 - kitchen.acTowerCount * 0.06);
      if (!busy && kitchen.staffRecoveryBonus > 0) {
        s.stamina = clamp(s.stamina + 4.5 * kitchen.staffRecoveryBonus * (dSimMin / 60), 5, 100);
      } else {
        const enduranceMult = 1.35 - 0.7 * (effStats.endurance / 100);
        const traitDrainMult = Math.max(0.5, 1 + (busy ? staffMods.staminaDrainDelta : 0));
        const drain = 5.4 * enduranceMult * (busy ? 1.25 : 0.55) * staffDrainRate * roleSave * traitDrainMult;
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
    const groupBoost = this.getScenario().gimmick.rules.groupSizeWeightBoost ?? 1.0;
    const touristEventMult = this.activeDayEvent?.touristWeightMult ?? 1.0;

    const weights: Array<{ id: CustomerArchetypeId; w: number }> = [
      { id: 'STUDENT', w: this.scenarioId === 'tokyo' ? 24 : 16 },
      { id: 'OFFICE_WORKER', w: isLunch || this.scenarioId === 'hongkong' ? 30 : 18 },
      { id: 'COUPLE', w: isDinner || isWeekend ? 24 : 10 },
      { id: 'FAMILY', w: (isWeekend ? 22 : 12) * groupBoost },
      { id: 'SENIOR', w: isLunch || this.scenarioId === 'kyoto_jp' ? 16 : 9 },
      { id: 'TOURIST_GROUP', w: (this.scenarioId === 'newyork' || this.scenarioId === 'kyoto_jp' ? 22 : 12) * groupBoost * touristEventMult },
      { id: 'WEALTHY_DINER', w: this.scenarioId === 'paris' || this.scenarioId === 'kyoto_jp' ? 24 : this.starRating >= 2 ? 15 : 6 },
    ];
    const total = weights.reduce((a, b) => a + b.w, 0);
    let r = this.rng() * total;
    for (const item of weights) {
      r -= item.w;
      if (r <= 0) return item.id;
    }
    return 'OFFICE_WORKER';
  }

  private pickCustomerNationality(): NationalityCode {
    if (this.rng() < 0.34) {
      if (this.scenarioId === 'kyoto_jp' || this.scenarioId === 'tokyo') return 'JP';
      if (this.scenarioId === 'hongkong') return 'HK';
      if (this.scenarioId === 'newyork') return 'US';
      if (this.scenarioId === 'paris') return 'FR';
    }
    return ALL_NATIONALITIES[Math.floor(this.rng() * ALL_NATIONALITIES.length)];
  }

  private pickMysteryOrgId(): MysteryOrgId {
    if (this.rng() < 0.4) {
      if (this.scenarioId === 'kyoto_jp' || this.scenarioId === 'tokyo') return 'tabelog';
      if (this.scenarioId === 'hongkong') return 'openrice';
      if (this.scenarioId === 'paris') return 'michelin';
    }
    return MYSTERY_ORG_LIST[Math.floor(this.rng() * MYSTERY_ORG_LIST.length)].id;
  }

  private createParty(forceVip: boolean, forcedSize?: number): CustomerParty {
    const archetypeId = this.pickWeightedArchetype(forceVip);
    const arch = CUSTOMER_ARCHETYPES[archetypeId];
    const groupBoost = this.getScenario().gimmick.rules.groupSizeWeightBoost ?? 1.0;
    let size = forcedSize ?? 2;
    if (!forcedSize) {
      const scaledSizes = arch.partySizes.map((ps) => ({
        size: ps.size,
        weight: ps.size >= 4 ? ps.weight * groupBoost : ps.weight,
      }));
      const total = scaledSizes.reduce((a, b) => a + b.weight, 0);
      let r = this.rng() * total;
      for (const ps of scaledSizes) {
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

    const nationality = this.pickCustomerNationality();
    const portraitId = pickNationPortraitId(nationality, () => this.rng());
    const isVip = archetypeId === 'FOOD_CRITIC_VIP';
    const mysteryOrgId = isVip ? this.pickMysteryOrgId() : null;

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
      isVip,
      mysteryOrgId,
      nationality,
      portraitId,
      streetDir,
      waiterServiceBonus: 0,
      waiterTipBonus: 0,
      staffVipBonus: 0,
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
        d.researched &&
        d.remainingStock > 0 &&
        (d.category === 'PASTA_RICE' ||
          d.category === 'GRILL_FRIED' ||
          d.category === 'JAPANESE' ||
          d.category === 'DREAM')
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
    const scenario = this.getScenario();
    const baseDecor = calcDecorMetrics(
      this.furniture,
      this.surfaces,
      this.operations,
      this.floorDirt,
      this.restroomDirt,
      this.unlockedAppealThemes,
      scenario,
      this.synergyTotals
    );
    const decor =
      this.viralReelDays > 0
        ? { ...baseDecor, trendiness: clamp(Math.round(baseDecor.trendiness * 1.12), 0, 100) }
        : baseDecor;
    const kitchenCaps = calcKitchenCapabilities(this.furniture, this.unlockedAppealThemes);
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
                ? 0.98
                : calcEntryProbability(arch, {
                    starRating: this.starRating,
                    fame: this.fame,
                    avgCustomerRating: this.getAverageEvaluation(),
                    adEntryBonus,
                    stageEntryBonus: scenario.gimmick.rules.repeatRegularEntryBonus ?? 0,
                    synergyEntryBonus: this.synergyTotals.entryProbBonus + kitchenCaps.chalkboardEntryBonus,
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
              const org = party.mysteryOrgId ? MYSTERY_ORGANIZATIONS[party.mysteryOrgId] : null;
              party.thoughtText = org
                ? `我是${org.name}匿名評審，讓我來品鑑一下！`
                : this.getScenario().cuisineTheme === 'japanese'
                  ? '聽說這間日本料理非常道地！'
                  : '聽說這間名店很不錯！';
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
              const org = party.mysteryOrgId ? MYSTERY_ORGANIZATIONS[party.mysteryOrgId] : MYSTERY_ORGANIZATIONS.michelin;
              this.pendingEvents.push({ type: 'vip_arrival', x: party.x, z: party.z });
              this.pushTicker('vip', org.arrivalMessage, {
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
              m.seatY = s.seatY;
              m.dishY = s.dishY;
              m.seatStyle = s.seatStyle;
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
          const eatMult = scenario.gimmick.rules.eatDurationMult ?? 1.0;
          for (const m of party.members) {
            m.isEating = true;
            m.eatProgress = clamp(m.eatProgress + dSimMin / Math.max(8, arch.eatMin * eatMult), 0, 1);
          }
          if (this.rng() < 0.015) {
            this.pendingEvents.push({ type: 'eat_bite', x: party.x, z: party.z });
          }
          if (party.stateTimer <= 0) {
            for (const m of party.members) m.isEating = false;
            party.bubbleDishId = null;
            party.state = 'POST_MEAL_CHAT';
            party.stateTimer = arch.chatMin * (scenario.gimmick.rules.chatDurationMult ?? 1.0) * (0.6 + this.rng() * 0.7);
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
              m.seatY = undefined;
              m.dishY = undefined;
              m.seatStyle = undefined;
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
              const rrMult = 1 - this.synergyTotals.restroomDirtReduction;
              this.restroomDirt = clamp(this.restroomDirt + 5.5 * rrMult, 0, 100);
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
    const kitchen = calcKitchenCapabilities(this.furniture, this.unlockedAppealThemes);
    const traitMods = calcTraitModifiers(this.activeTraitIds);
    const seatedTable = party.assignedTableId
      ? this.furniture.find((f) => f.id === party.assignedTableId)
      : undefined;
    const tableSave =
      seatedTable?.type === 'table_royal_6' ||
      seatedTable?.type === 'booth_sofa_4' ||
      seatedTable?.type === 'shoji_private_booth'
        ? 0.78
        : seatedTable?.type === 'table_booth_4' || seatedTable?.type === 'table_tatami_4'
          ? 0.82
          : seatedTable?.type === 'hinoki_sushi_counter'
            ? 0.84
            : seatedTable?.type === 'table_luxury' ||
                seatedTable?.type === 'table_marble_2' ||
                seatedTable?.type === 'marble_bistro_2' ||
                seatedTable?.type === 'table_teppan_4'
              ? 0.86
              : 1.0;
    const isQueueing = party.state === 'WAIT_FOR_HOST' || party.state === 'WAIT_AT_REGISTER';
    const queueSave = isQueueing
      ? Math.max(0.45, kitchen.queuePatienceSaveMult * (1 - this.synergyTotals.queuePatienceSave))
      : 1.0;
    const diffCfg = this.getDifficultyConfig();
    const stagePatienceMult = this.getScenario().gimmick.rules.patienceDrainMult ?? 1.0;
    const eventPatienceMult = this.activeDayEvent?.patienceDrainMult ?? 1.0;
    const effectiveAmount =
      amount *
      kitchen.patienceSaveMult *
      tableSave *
      queueSave *
      (1 - traitMods.patienceSave) *
      (1 - this.synergyTotals.patienceSave) *
      diffCfg.patienceDrainMult *
      stagePatienceMult *
      eventPatienceMult;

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
      m.seatY = undefined;
      m.dishY = undefined;
      m.seatStyle = undefined;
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
    const org = party.mysteryOrgId ? MYSTERY_ORGANIZATIONS[party.mysteryOrgId] : null;
    this.pushTicker('critical', `${org ? org.badge : party.isVip ? '美食評論家' : '客人'}生氣離開：「${reason}」`);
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
    const targetTile = findFurnitureSideTile(reg, 'front', blocked, pTile) ?? DOOR_TILES[0];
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
    const scenario = this.getScenario();
    const decor = calcDecorMetrics(
      this.furniture,
      this.surfaces,
      this.operations,
      this.floorDirt,
      this.restroomDirt,
      this.unlockedAppealThemes,
      scenario,
      this.synergyTotals
    );
    const kitchen = calcKitchenCapabilities(this.furniture, this.unlockedAppealThemes);
    const traitMods = calcTraitModifiers(this.activeTraitIds);
    const rules = scenario.gimmick.rules;
    const priceTolMult = this.getEffectivePriceToleranceMult();

    const avgTaste =
      party.orders.length > 0
        ? party.orders.reduce((s, o) => s + o.tasteScore, 0) / party.orders.length
        : 60;

    let sumRatio = 0;
    for (const o of party.orders) {
      const d = this.dishes.find((item) => item.id === o.dishId);
      if (d) {
        const isDrinkOrDessert = d.category === 'DRINK' || d.category === 'ALCOHOL' || d.category === 'DESSERT';
        const dishTol = priceTolMult + (isDrinkOrDessert ? this.synergyTotals.drinkDessertPriceTolBonus : 0);
        sumRatio += o.pricePaid / Math.max(1, calcFairPrice(d, this.starRating, scenario, dishTol));
      }
    }
    const avgPriceRatio = party.orders.length > 0 ? sumRatio / party.orders.length : 1.0;
    const valueScore = clamp(78 - 85 * (avgPriceRatio - 1.0) + (avgPriceRatio < 0.9 ? 15 * (0.9 - avgPriceRatio) : 0), 10, 100);

    const luxDiff = Math.abs(decor.luxury - arch.idealLuxury);
    const decorFit = clamp(75 + (decor.atmosphere - 50) * 0.45 - Math.max(0, luxDiff - 18) * 0.65, 20, 100);

    let staffVipBonus = party.staffVipBonus ?? 0;
    for (const o of party.orders) {
      if (!o.cookedByChefId) continue;
      const cook = this.staff.find((st) => st.id === o.cookedByChefId);
      if (cook) {
        staffVipBonus = Math.max(staffVipBonus, getStaffTraitModifiers(cook, this.ownedEquipment).vipEvalBonus);
      }
    }

    // Paris Left Bank gimmick: strict cleanliness penalty & Art+Dress Prestige Bonus
    let stageEvalDelta = 0;
    if (
      rules.cleanlinessPenaltyThreshold !== undefined &&
      decor.cleanliness < rules.cleanlinessPenaltyThreshold
    ) {
      stageEvalDelta += rules.cleanlinessEvalPenalty ?? -18;
    }
    if (
      rules.artDressEvalBonus &&
      isParisArtDressActive(scenario, this.furniture, this.operations)
    ) {
      stageEvalDelta += rules.artDressEvalBonus;
    }

    const diffCfg = this.getDifficultyConfig();
    const evalScore = clamp(
      calcCustomerEvaluation({
        avgDishTasteScore: avgTaste,
        priceValueScore: valueScore,
        minPatienceRatio: party.minPatienceRatio,
        avgWaiterCharm: party.waiterCharmSample,
        serviceScoreBonus: party.waiterServiceBonus ?? 0,
        decorFitScore: decorFit,
        hygieneScore: decor.cleanliness,
        pairedDrinkBonus: party.pairedDrinkBonus,
        dreamDishBonus: party.dreamDishOrdered,
        sawDirtyTable: party.sawDirtyTable,
        sawDirtyRestroom: party.sawDirtyRestroom,
        waiterExhausted: party.waiterExhaustedSample,
      }) +
        diffCfg.evalBonus +
        stageEvalDelta +
        this.synergyTotals.postMealHappyBonus +
        (party.isVip ? staffVipBonus + this.synergyTotals.vipEvalBonus + kitchen.hostVipBonus : 0),
      40,
      500
    );

    const eventSpendMult = this.activeDayEvent?.spendMult ?? 1.0;
    const bill = Math.round(Math.max(party.billTotal, party.size * 120) * diffCfg.revenueMult * eventSpendMult);
    const baseTip = evalScore >= 240 ? Math.round(bill * (0.04 + (evalScore - 240) / 1300)) : 0;
    const expressTip = party.expressServed ? (rules.expressTipBonus ?? 0) : 0;
    const tip =
      Math.round(
        baseTip *
          kitchen.tipMult *
          (rules.tipMult ?? 1.0) *
          (1 + traitMods.tipBonus + this.synergyTotals.tipBonus + (party.waiterTipBonus ?? 0))
      ) + expressTip;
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

    // Live Kairosoft Appeal point drip on joyful dining parties (rebalanced with trimmed settlement bonus)
    if (evalScore >= 230) {
      this.grantLiveKairoPoint('ap', party.x, party.z, 1);
    }

    const dirtMult = 1 - kitchen.dirtReduction;
    const rainDirtFactor = this.weather === 'RAIN' && !kitchen.rainDirtNegated ? 0.55 : 0.36;
    this.floorDirt = clamp(this.floorDirt + party.size * rainDirtFactor * dirtMult, 0, 100);
    const artFameBonus = kitchen.artPopularityBonus * 0.008;
    this.fame = clamp(
      this.fame + ((evalScore >= 240 ? 0.35 : evalScore < 170 ? -0.35 : 0.08) + artFameBonus) * arch.ratingWeight,
      0,
      100
    );

    // Mystery Food Critic (Michelin / Black Pearl / Gault & Millau / Tabelog / OpenRice) Evaluation!
    if (party.isVip) {
      const org = party.mysteryOrgId ? MYSTERY_ORGANIZATIONS[party.mysteryOrgId] : MYSTERY_ORGANIZATIONS.michelin;
      if (evalScore >= org.minEvalForPass) {
        this.mysteryCriticsPassed += 1;
        this.cash += org.cashReward;
        this.fame = clamp(this.fame + org.fameReward, 0, 100);
        this.kairoPoints.culinary += org.cpReward;
        this.kairoPoints.appeal += org.apReward;
        this.kairoPoints.craft += org.fpReward;
        this.blindBoxTickets += org.ticketReward;
        this.pushTicker(
          'vip',
          `🏆 ${org.name} 評鑑大獲好評（${evalScore} 分）！獎金 +$${org.cashReward.toLocaleString()}、三色點數 +${org.cpReward}/${org.apReward}/${org.fpReward}、盲盒券 +${org.ticketReward}！`
        );
        this.pendingEvents.push({ type: 'star_upgrade', star: this.starRating });
        this.pendingEvents.push({ type: 'particle_burst', x: party.x, z: party.z, burst: 'star' });
      } else {
        this.fame = clamp(this.fame - 4, 0, 100);
        this.kairoPoints.culinary += 5;
        this.pushTicker(
          'warning',
          `${org.name} 評鑑未達標準（${evalScore}/${org.minEvalForPass} 分），獲贈 5 廚研點作改良鼓勵，請檢視美味度與服務！`
        );
      }
    }

    this.pendingEvents.push({ type: 'payment', x: party.x, z: party.z, amount: totalPaid });
    this.pushPopup(party.x, party.z, `+$${totalPaid}`, 'cash', totalPaid);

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
    const waiterMods = getStaffTraitModifiers(waiter, this.ownedEquipment);
    const charmEval = calcWaiterEffectiveCharm(waiter, 'serve', this.ownedEquipment);
    const priceTolMult = this.getEffectivePriceToleranceMult();
    const soupHotMult = this.activeDayEvent?.soupHotDemandMult ?? 1.0;
    const drinkEventBonus = this.activeDayEvent?.drinkDemandBonus ?? 0;

    party.orderedAtMins = this.clockMinutes;
    party.expressServed = false;
    party.waiterCharmSample = charmEval.charm + (waiter.morale >= 65 ? 6 : 0);
    party.waiterServiceBonus = (party.waiterServiceBonus ?? 0) + charmEval.serviceBonus;
    party.waiterTipBonus = Math.max(party.waiterTipBonus ?? 0, waiterMods.tipBonus);
    party.staffVipBonus = Math.max(party.staffVipBonus ?? 0, waiterMods.vipEvalBonus);
    party.waiterExhaustedSample = waiter.stamina < 25;
    party.sawDirtyTable = this.furniture.some(
      (f) => f.seats > 0 && f.isDirty && Math.abs(f.tileX - table.tileX) + Math.abs(f.tileZ - table.tileZ) <= 2
    );

    const newOrders: OrderedItem[] = [];
    let bill = 0;

    const pickDish = (categories: string[]): DishState | null => {
      const candidates = this.dishes.filter((d) => d.enabled && d.researched && categories.includes(d.category));
      if (candidates.length === 0) return null;
      candidates.sort((a, b) => {
        const score = (d: DishState) => {
          const r = d.price / Math.max(1, calcFairPrice(d, this.starRating, scenario, priceTolMult));
          const priceW = r <= 1.0 ? 1.2 : Math.exp(-2.5 * (r - 1.0));
          const lvlW = 1 + Math.max(0, (d.dishLevel ?? 1) - 1) * 0.08;
          const soupBoost =
            d.category === 'SOUP_SALAD' || d.category === 'PASTA_RICE' || d.category === 'GRILL_FRIED'
              ? soupHotMult
              : 1.0;
          return d.baseAppeal * priceW * lvlW * soupBoost * (0.6 + this.rng() * 0.8);
        };
        return score(b) - score(a);
      });
      const available = candidates.find((d) => d.remainingStock > 0);
      if (!available && candidates.length > 0) {
        party.soldOutHit = true;
      }
      return available ?? null;
    };

    const primaryCats = arch.preferredCategories.filter(
      (c) => c === 'PASTA_RICE' || c === 'GRILL_FRIED' || c === 'JAPANESE' || c === 'DREAM'
    );
    const mainCats =
      scenario.cuisineTheme === 'japanese'
        ? ['JAPANESE', 'DREAM', ...primaryCats]
        : primaryCats.length > 0
          ? [...primaryCats, 'JAPANESE']
          : ['PASTA_RICE', 'GRILL_FRIED', 'JAPANESE'];

    for (let i = 0; i < party.members.length; i++) {
      let main = pickDish(mainCats);
      if (!main) main = pickDish(['JAPANESE', 'PASTA_RICE', 'GRILL_FRIED', 'SOUP_SALAD', 'DREAM']);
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

      // Paired Alcohol or Drink upsell (Wine & Espresso Bar / Wine Cellar / sommelier_eye / kyoto teapot / Wine Fair / Jazz Lounge!)
      const kitchenCaps = calcKitchenCapabilities(this.furniture, this.unlockedAppealThemes);
      const effAlcoholProb = clamp(
        arch.alcoholProb +
          kitchenCaps.drinkOrderBonus +
          waiterMods.drinkUpsellBonus +
          drinkEventBonus +
          this.synergyTotals.drinkOrderBonus,
        0,
        0.95
      );
      const effDrinkProb = clamp(
        arch.drinkProb +
          kitchenCaps.drinkOrderBonus +
          waiterMods.drinkUpsellBonus +
          drinkEventBonus +
          this.synergyTotals.drinkOrderBonus,
        0,
        0.95
      );
      if (main.pairedAlcoholId && this.rng() < effAlcoholProb) {
        const alc = this.dishes.find((d) => d.id === main!.pairedAlcoholId && d.enabled && d.researched && d.remainingStock > 0);
        if (alc) {
          this.consumeDishStock(alc);
          party.pairedDrinkBonus = true;
          bill += alc.price;
          this.todayDrinkSales += alc.price;
          newOrders.push({
            dishId: alc.id,
            orderId: uid('drk'),
            pricePaid: alc.price,
            tasteScore: 78 + kitchenCaps.drinkDessertTasteBonus,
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
            tasteScore: 74 + kitchenCaps.drinkDessertTasteBonus,
            ready: true,
            served: true,
          });
          if (kitchenCaps.espressoMachineCount > 0 && this.rng() < 0.25) {
            this.grantLiveKairoPoint('ap', party.x, party.z, 1);
          }
        }
      }

      // Dessert showcase & Artisan Cafe upsell!
      const effDessertProb = clamp(
        arch.dessertProb + kitchenCaps.dessertOrderBonus + this.synergyTotals.dessertOrderBonus,
        0,
        0.92
      );
      if (this.rng() < effDessertProb) {
        const des = pickDish(['DESSERT']);
        if (des) {
          this.consumeDishStock(des);
          bill += des.price;
          this.todayFoodSales += des.price;
          newOrders.push({
            dishId: des.id,
            orderId: uid('des'),
            pricePaid: des.price,
            tasteScore: 76 + kitchenCaps.drinkDessertTasteBonus,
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
    party.patience = Math.min(party.maxPatience, party.patience + 18 + waiterMods.patienceRestoreBonus); // Waiter attention calms guest!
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

  private tickChefs(dSimMin: number, blocked: BlockedGrid): void {
    const chefs = this.staff.filter((s) => s.hired && s.role === 'chef');
    const cookStations = this.furniture.filter(
      (f) =>
        f.type === 'kitchen_stove' ||
        f.type === 'kitchen_oven' ||
        f.type === 'brick_pizza_oven' ||
        f.type === 'decor_sushi_bar' ||
        f.type === 'table_teppan_4'
    );
    const kitchen = calcKitchenCapabilities(this.furniture, this.unlockedAppealThemes);
    const traitMods = calcTraitModifiers(this.activeTraitIds);
    const burnerSlots = kitchen.burnerSlots;
    if (chefs.length === 0 || burnerSlots === 0) return;

    const maxConcurrent = Math.min(burnerSlots, chefs.length * 2);

    const activeCritic = this.prioritizeMysteryCritic
      ? this.customers.find((p) => p.isVip && p.state !== 'LEAVING' && p.state !== 'LEAVE_ANGRY')
      : undefined;

    // Progress cooking orders (Prep Tables, Ovens, Brick Ovens, Espresso Machine, Chef Traits, Equipment Perks & Time-of-Day curve!)
    for (const ord of this.kitchenOrders) {
      if (ord.status !== 'COOKING') continue;
      const chef = chefs.find((c) => c.id === ord.chefId) ?? chefs[0];
      const effChef = getEffectiveStaffStats(chef, this.ownedEquipment);
      const chefMods = getStaffTraitModifiers(chef, this.ownedEquipment);
      const todMult = getTimeOfDaySpeedMult(chefMods, this.clockMinutes);
      const dish = this.dishes.find((d) => d.id === ord.dishId);
      const isOvenDish = dish ? dish.category === 'GRILL_FRIED' || dish.category === 'DESSERT' || dish.category === 'DREAM' : false;
      const isDrinkOrDessert = dish ? dish.category === 'DRINK' || dish.category === 'ALCOHOL' || dish.category === 'DESSERT' : false;
      const isHotOrGrill = dish
        ? dish.category === 'GRILL_FRIED' ||
          dish.category === 'PASTA_RICE' ||
          dish.category === 'SOUP_SALAD' ||
          dish.category === 'DREAM'
        : false;
      const isJpDish = dish ? dish.category === 'JAPANESE' || dish.cuisine === 'japanese' : false;
      const isJpOrGrill = dish
        ? isJpDish || dish.category === 'GRILL_FRIED'
        : false;
      const fatigue = chef.stamina < 25 ? 0.68 : 1.0;
      const ovenBoost = isOvenDish ? kitchen.ovenSpeedMult : 1.0;
      const drinkDessertBoost = isDrinkOrDessert
        ? kitchen.drinkDessertSpeedMult * (1 + chefMods.drinkDessertSpeedBonus)
        : 1.0;
      const traitCookSpeedMult = Math.max(
        0.45,
        1 + chefMods.cookSpeedBonus + (isJpOrGrill ? chefMods.jpGrillCookSpeedBonus : 0)
      );
      const hotTimeBoost = isHotOrGrill ? 1 / Math.max(0.5, chefMods.grillCookTimeMult) : 1.0;
      const quirkySpeedMult =
        chef.archetype === 'quirky' && dish
          ? chef.specialtyCategory === dish.category
            ? 1.28
            : chef.weakCategory === dish.category
              ? 0.75
              : 1.0
          : 1.0;
      const isVipFocus = Boolean(activeCritic && ord.partyId === activeCritic.id);
      const eventCookMult = this.activeDayEvent?.cookSpeedMult ?? 1.0;
      const speedMult =
        (0.78 + 0.65 * (effChef.mobility / 100)) *
        fatigue *
        kitchen.cookSpeedMult *
        (1 + this.synergyTotals.cookSpeedBonus) *
        ovenBoost *
        drinkDessertBoost *
        traitCookSpeedMult *
        hotTimeBoost *
        quirkySpeedMult *
        todMult *
        eventCookMult *
        (isVipFocus ? 1.15 : 1.0);
      ord.cookProgress += (dSimMin * speedMult) / Math.max(1.8, ord.cookDuration);
      if (ord.cookProgress >= 1) {
        ord.status = 'READY_ON_PASS';
        ord.cookProgress = 1;
        const party = this.customers.find((p) => p.id === ord.partyId);
        if (dish && party) {
          const ginzaHarmony =
            this.scenarioId === 'kyoto_jp' ? calcGinzaItamaeHarmony(this.furniture).tasteBonus : 0;
          const synergyTaste =
            (isHotOrGrill ? this.synergyTotals.grillTasteBonus : 0) +
            (isJpDish ? this.synergyTotals.jpTasteBonus : 0);
          const equipTaste =
            kitchen.freshnessTasteBonus +
            (isOvenDish ? kitchen.ovenTasteBonus + kitchen.brickOvenTasteBonus : 0) +
            (isDrinkOrDessert ? kitchen.drinkDessertTasteBonus : 0) +
            traitMods.tasteBonus +
            ginzaHarmony +
            synergyTaste +
            (isVipFocus ? 5 : 0);
          ord.tasteScore = calcDishTasteScore(
            dish,
            chef,
            CUSTOMER_ARCHETYPES[party.archetypeId],
            0,
            () => this.rng(),
            equipTaste,
            kitchen.passHoldBonusMins,
            this.ownedEquipment
          );
          if (chefMods.vipEvalBonus > 0) {
            party.staffVipBonus = Math.max(party.staffVipBonus ?? 0, chefMods.vipEvalBonus);
          }
          const item = party.orders.find((o) => o.orderId === ord.id);
          if (item) {
            item.ready = true;
            item.tasteScore = ord.tasteScore;
            item.cookedByChefId = chef.id;
          }
          if (ord.tasteScore >= 82 || (dish.dishLevel ?? 1) >= 3) {
            this.grantLiveKairoPoint('cp', chef.x, chef.z, 1);
          }
          if (chefMods.bonusApChance > 0 && this.rng() < chefMods.bonusApChance) {
            this.grantLiveKairoPoint('ap', chef.x, chef.z, 1);
          }
        }
        this.grantStaffXp(chef, 10);
        this.pendingEvents.push({ type: 'cook_ready', x: chef.x, z: chef.z, dishId: ord.dishId });
      }
    }

    // Update chef visual states & pick new orders (Priority 0: Mystery Critic when Priority Service is ON!)
    let activeCooking = this.kitchenOrders.filter((o) => o.status === 'COOKING').length;
    const primaryKitchenStations = cookStations.filter(
      (f) => f.type === 'kitchen_stove' || f.type === 'kitchen_oven' || f.type === 'decor_sushi_bar'
    );
    const stationPool = primaryKitchenStations.length > 0 ? primaryKitchenStations : cookStations;
    for (const chef of chefs) {
      const myOrders = this.kitchenOrders.filter((o) => o.status === 'COOKING' && o.chefId === chef.id);
      if (myOrders.length < 2 && activeCooking < maxConcurrent) {
        const vipQueued = activeCritic
          ? this.kitchenOrders.find((o) => o.status === 'QUEUED' && o.partyId === activeCritic.id)
          : undefined;
        const queued = vipQueued ?? this.kitchenOrders.find((o) => o.status === 'QUEUED');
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
      const chefIdx = chefs.indexOf(chef);
      const station = stationPool[chefIdx % stationPool.length];
      if (station) {
        const sc = getFurnitureWorldCenter(station);
        const rotY = station.rotation * (Math.PI / 2);
        // Local front of kitchen_stove / kitchen_oven / sushi_bar is +Z; rotates to (sin(rotY), cos(rotY))
        const frontX = Math.round(Math.sin(rotY));
        const frontZ = Math.round(Math.cos(rotY));
        // Local lateral axis along stove width (+X) rotates to (cos(rotY), -sin(rotY))
        const latX = Math.round(Math.cos(rotY));
        const latZ = Math.round(-Math.sin(rotY));

        // If multiple chefs share one 2-wide stove, place them side-by-side at left/right burners
        const chefsOnStation = chefs.filter((_, i) => stationPool[i % stationPool.length] === station);
        const slotIdx = chefsOnStation.indexOf(chef);
        const latOffset =
          chefsOnStation.length <= 1 || station.width < 2
            ? 0
            : (slotIdx % 2 === 0 ? -0.42 : 0.42);
        const standDist = station.depth / 2 + 0.44;
        const idealX = sc.x + frontX * standDist + latX * latOffset;
        const idealZ = sc.z + frontZ * standDist + latZ * latOffset;
        const idealTile = worldToTile(idealX, idealZ);

        if (blocked.isWalkable(idealTile.tx, idealTile.tz)) {
          chef.x = idealX;
          chef.z = idealZ;
          chef.facing = { x: -frontX, z: -frontZ };
        } else {
          const fallback = findFurnitureSideTile(station, 'front', blocked);
          if (fallback) {
            const wPos = tileToWorld(fallback.tx, fallback.tz);
            chef.x = wPos.x;
            chef.z = wPos.z;
            const dx = sc.x - wPos.x;
            const dz = sc.z - wPos.z;
            const len = Math.hypot(dx, dz) || 1;
            chef.facing = { x: dx / len, z: dz / len };
          } else {
            chef.x = idealX;
            chef.z = idealZ;
            chef.facing = { x: -frontX, z: -frontZ };
          }
        }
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
    const kitchen = calcKitchenCapabilities(this.furniture, this.unlockedAppealThemes);
    const traitMods = calcTraitModifiers(this.activeTraitIds);

    for (const w of waiters) {
      const effStats = getEffectiveStaffStats(w, this.ownedEquipment);
      const wMods = getStaffTraitModifiers(w, this.ownedEquipment);
      const todMult = getTimeOfDaySpeedMult(wMods, this.clockMinutes);
      const traitWalkMult = Math.max(
        0.45,
        1 + wMods.walkSpeedBonus + (w.carryDishId ? wMods.carrySpeedBonus : 0)
      );
      const carryExpressMult = w.carryDishId ? 1 + this.synergyTotals.checkoutServeSpeedBonus : 1.0;
      const speed =
        (1.65 + 1.9 * (effStats.mobility / 100)) *
        (w.stamina < 25 ? 0.65 : 1.0) *
        (1 + traitMods.speedBonus) *
        traitWalkMult *
        carryExpressMult *
        todMult *
        dtSimSec;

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
    const wMods = getStaffTraitModifiers(w, this.ownedEquipment);
    const todMult = getTimeOfDaySpeedMult(wMods, this.clockMinutes);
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

    // Priority 0: Mystery Critic VIP Priority Service (when player toggled Priority ON!)
    if (this.prioritizeMysteryCritic) {
      const critic = this.customers.find((p) => p.isVip && p.state !== 'LEAVING' && p.state !== 'LEAVE_ANGRY');
      if (critic) {
        if (critic.state === 'WAIT_AT_REGISTER' && !critic.waiterAssignedId && reg) {
          const tile = findFurnitureSideTile(reg, 'back', blocked, wTile);
          if (tile) {
            critic.waiterAssignedId = w.id;
            const cashDur = (1.9 / kitchen.checkoutSpeedMult) * (wMods.checkoutDurationMult / todMult);
            goTo(tile, `cash:${critic.id}`, cashDur, getFurnitureWorldCenter(reg));
            return;
          }
        }
        const criticReady = this.kitchenOrders.find(
          (o) => o.partyId === critic.id && o.status === 'READY_ON_PASS' && !o.waiterId
        );
        if (criticReady && pass) {
          const tile = findAdjacentWalkableTile(pass, blocked, wTile);
          if (tile) {
            criticReady.waiterId = w.id;
            goTo(tile, `pickup:${criticReady.id}`, 0.85 / todMult, getFurnitureWorldCenter(pass));
            return;
          }
        }
        if (critic.state === 'WAIT_FOR_WAITER_ORDER' && !critic.waiterAssignedId) {
          const table = this.furniture.find((f) => f.id === critic.assignedTableId);
          const tile = table ? findAdjacentWalkableTile(table, blocked, wTile) : null;
          if (table && tile) {
            critic.waiterAssignedId = w.id;
            goTo(tile, `order:${critic.id}`, 1.6 / todMult, getFurnitureWorldCenter(table));
            return;
          }
        }
        if (critic.state === 'WAIT_FOR_HOST' && !critic.waiterAssignedId) {
          const table = this.findCompatibleTable(critic.size);
          if (table) {
            critic.waiterAssignedId = w.id;
            table.occupiedByPartyId = critic.id;
            critic.assignedTableId = table.id;
            goTo(worldToTile(critic.x, critic.z), `seat:${critic.id}`, 1.1 / todMult, {
              x: critic.x,
              z: critic.z,
            });
            return;
          }
        }
      }
    }

    // Priority 1: Cashier (staff stands behind the register counter, guest in front!)
    const regParty = this.customers.find((p) => p.state === 'WAIT_AT_REGISTER' && !p.waiterAssignedId);
    if (regParty && reg && (w.duties.cashier || this.noOtherDutyWaiter('cashier', w.id))) {
      const tile = findFurnitureSideTile(reg, 'back', blocked, wTile);
      if (tile) {
        regParty.waiterAssignedId = w.id;
        const cashDur = (2.5 / kitchen.checkoutSpeedMult) * (wMods.checkoutDurationMult / todMult);
        goTo(tile, `cash:${regParty.id}`, cashDur, getFurnitureWorldCenter(reg));
        return;
      }
    }

    // Priority 2: Ready dish on pass counter (extra pass counters speed up pickup!)
    const readyOrder = this.kitchenOrders.find((o) => o.status === 'READY_ON_PASS' && !o.waiterId);
    if (readyOrder && pass && (w.duties.serve || this.noOtherDutyWaiter('serve', w.id))) {
      const tile = findAdjacentWalkableTile(pass, blocked, wTile);
      if (tile) {
        readyOrder.waiterId = w.id;
        const pickupDur = (kitchen.passCount > 1 ? 0.95 : 1.2) / todMult;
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
        goTo(tile, `order:${orderParty.id}`, (2.2 * wMods.orderDurationMult) / todMult, getFurnitureWorldCenter(table));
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
        const hostSpeed = kitchen.hostSpeedMult * (1 + this.synergyTotals.hostSpeedBonus);
        goTo(worldToTile(waitingParty.x, waitingParty.z), `seat:${waitingParty.id}`, 1.5 / (todMult * hostSpeed), {
          x: waitingParty.x,
          z: waitingParty.z,
        });
        return;
      }
    }

    // Priority 5: Bus dirty table (Kitchen Sink, Dishwasher & neat_freak_pro/germaphobe dramatically speed up clearing!)
    const dirtyTable = this.furniture.find((f) => f.seats > 0 && f.isDirty && !f.occupiedByPartyId);
    if (dirtyTable && (w.duties.clean || this.noOtherDutyWaiter('clean', w.id))) {
      const claimed = this.staff.some((s) => s.assignedTaskId === `bus:${dirtyTable.id}`);
      if (!claimed) {
        const tile = findAdjacentWalkableTile(dirtyTable, blocked, wTile);
        if (tile) {
          const cleanSpeed = Math.max(0.5, 1 + wMods.cleanSpeedBonus) * todMult;
          goTo(tile, `bus:${dirtyTable.id}`, 2.4 / (kitchen.busSpeedMult * cleanSpeed), getFurnitureWorldCenter(dirtyTable));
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
        const cleanSpeed = Math.max(0.5, 1 + wMods.cleanSpeedBonus) * todMult;
        goTo(tile, `restroom:${restroom.id}`, 3.5 / (Math.sqrt(kitchen.busSpeedMult) * cleanSpeed), getFurnitureWorldCenter(restroom));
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
    else if (task.startsWith('deliver:')) {
      const wMods = getStaffTraitModifiers(w, this.ownedEquipment);
      const effW = getEffectiveStaffStats(w, this.ownedEquipment);
      if (
        wMods.butterfingersChance > 0 &&
        !wMods.negateButterfingers &&
        effW.stability < wMods.butterfingersStabilitySafe &&
        this.rng() < wMods.butterfingersChance
      ) {
        w.taskTimer += wMods.butterfingersDelayMins;
        this.pendingEvents.push({
          type: 'floating_popup',
          x: w.x,
          z: w.z,
          text: '😅 差點手滑！',
          tone: 'coral',
        });
        const oid = task.slice(8);
        const ord = this.kitchenOrders.find((o) => o.id === oid);
        const party = ord ? this.customers.find((c) => c.id === ord.partyId) : undefined;
        if (party) {
          party.reaction = 'sweat';
          party.reactionTimer = 2.5;
        }
      }
      w.state = 'SERVING';
    } else if (task.startsWith('order:')) w.state = 'TAKING_ORDER';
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
        const wMods = getStaffTraitModifiers(w, this.ownedEquipment);
        const charmEval = calcWaiterEffectiveCharm(w, 'cashier', this.ownedEquipment);
        p.state = 'PAYING';
        p.stateTimer = wMods.zeroBillingDelay
          ? 0.1
          : 1.6 /
            (calcKitchenCapabilities(this.furniture, this.unlockedAppealThemes).checkoutSpeedMult *
              (1 + this.synergyTotals.checkoutServeSpeedBonus));
        if (charmEval.shyPenalized) {
          p.waiterCharmSample = Math.min(p.waiterCharmSample, charmEval.charm);
          p.waiterServiceBonus = (p.waiterServiceBonus ?? 0) + charmEval.serviceBonus;
        } else {
          p.waiterCharmSample = Math.max(p.waiterCharmSample, charmEval.charm);
          p.waiterServiceBonus = Math.max(p.waiterServiceBonus ?? 0, charmEval.serviceBonus);
        }
        p.waiterTipBonus = Math.max(p.waiterTipBonus ?? 0, wMods.tipBonus);
        p.staffVipBonus = Math.max(p.staffVipBonus ?? 0, wMods.vipEvalBonus);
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
        w.taskDuration = 1.4 / (1 + this.synergyTotals.checkoutServeSpeedBonus);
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
          const wMods = getStaffTraitModifiers(w, this.ownedEquipment);
          party.waiterTipBonus = Math.max(party.waiterTipBonus ?? 0, wMods.tipBonus);
          party.waiterServiceBonus = Math.max(party.waiterServiceBonus ?? 0, wMods.serviceScoreBonus);
          const item = party.orders.find((o) => o.orderId === ord.id);
          if (item) item.served = true;
          this.pendingEvents.push({ type: 'dish_served', x: party.x, z: party.z, dishId: ord.dishId });
          // Start eating once all cooked orders for the party are served!
          const allServed = party.orders.every((o) => o.served);
          if (allServed && party.state === 'ORDERED_WAIT_FOOD') {
            const arch = CUSTOMER_ARCHETYPES[party.archetypeId];
            const scenarioRules = this.getScenario().gimmick.rules;
            const eatMult = scenarioRules.eatDurationMult ?? 1.0;
            if (
              scenarioRules.expressServiceMaxMins !== undefined &&
              party.orderedAtMins !== undefined &&
              this.clockMinutes - party.orderedAtMins <= scenarioRules.expressServiceMaxMins
            ) {
              party.expressServed = true;
              this.pendingEvents.push({
                type: 'floating_popup',
                x: party.x,
                z: party.z,
                text: `⚡ 快手上菜 +$${scenarioRules.expressTipBonus ?? 40}`,
                tone: 'emerald',
              });
            }
            if (party.expressServed || this.activeSynergies.some((c) => c.id === 'express_lane')) {
              this.grantLiveKairoPoint('fp', party.x, party.z, 1);
            }
            party.state = 'EATING';
            const turnoverMult = 1 / (1 + this.synergyTotals.turnoverSpeedBonus);
            party.stateTimer = arch.eatMin * eatMult * turnoverMult * (0.85 + this.rng() * 0.35);
            party.thoughtText = '看起來好好吃，開動囉！';
            party.patience = Math.min(party.maxPatience, party.patience + 30 + wMods.patienceRestoreBonus);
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
        const charmEval = calcWaiterEffectiveCharm(w, 'host', this.ownedEquipment);
        p.waiterCharmSample = charmEval.charm;
        if (charmEval.shyPenalized) {
          p.waiterServiceBonus = (p.waiterServiceBonus ?? 0) + charmEval.serviceBonus;
        } else {
          p.waiterServiceBonus = Math.max(p.waiterServiceBonus ?? 0, charmEval.serviceBonus);
        }
        const tile = findAdjacentWalkableTile(table, blocked, worldToTile(p.x, p.z)) ?? {
          tx: table.tileX,
          tz: table.tileZ,
        };
        p.path = findPath(blocked, worldToTile(p.x, p.z), tile, congestion);
        p.state = 'WALK_TO_SEAT';
        p.waiterAssignedId = null;
        p.thoughtText = '謝謝帶位！';
        if (this.synergyTotals.synergyTableIds.has(table.id)) {
          const center = getFurnitureWorldCenter(table);
          this.grantLiveKairoPoint('ap', center.x, center.z, 1);
        }
        this.grantStaffXp(w, 4);
      }
      w.state = 'IDLE';
      return;
    }

    if (task.startsWith('bus:')) {
      const fid = task.slice(4);
      const table = this.furniture.find((f) => f.id === fid);
      if (table) table.isDirty = false;
      this.grantLiveKairoPoint('fp', w.x, w.z, 1);
      this.grantStaffXp(w, 4);
      w.state = 'IDLE';
      return;
    }

    if (task.startsWith('restroom:')) {
      this.restroomDirt = clamp(this.restroomDirt - 42, 0, 100);
      this.grantLiveKairoPoint('fp', w.x, w.z, 1);
      this.grantStaffXp(w, 5);
      w.state = 'IDLE';
      return;
    }

    w.state = 'IDLE';
  }

  private grantStaffXp(member: StaffMember, baseXp: number): void {
    const eff = getEffectiveStaffStats(member, this.ownedEquipment);
    const mods = getStaffTraitModifiers(member, this.ownedEquipment);
    const moraleMult = member.morale >= 65 ? 1.15 : member.morale < 35 ? 0.5 : 0.85;
    const learningMult = 0.55 + eff.learning / 100;
    member.xp += baseXp * learningMult * moraleMult * (1 + mods.xpGainMult);
    if (member.xp >= 100) {
      member.xp -= 100;
      member.level += 1;
      const talent = member.stats.talent;
      const bump = (cur: number, baseGain: number) => {
        const gain = cur >= talent ? 1 : baseGain;
        return Math.max(cur, Math.min(99, cur + gain));
      };
      if (member.role === 'chef') {
        member.stats.technique = bump(member.stats.technique, 2);
        member.stats.mobility = bump(member.stats.mobility, 1);
      } else {
        member.stats.mobility = bump(member.stats.mobility, 2);
        member.stats.charm = bump(member.stats.charm, 1);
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
      if (standing) {
        m.isSitting = false;
        m.seatY = undefined;
        m.dishY = undefined;
        m.seatStyle = undefined;
      }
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

    // Waste calculation for leftover perishables (Commercial Fridges & jp_artisan chefs preserve stock into tomorrow!)
    const kitchen = calcKitchenCapabilities(this.furniture, this.unlockedAppealThemes);
    const traitMods = calcTraitModifiers(this.activeTraitIds);
    const diffCfg = this.getDifficultyConfig();
    const chefWasteReduction = Math.min(
      0.35,
      this.staff
        .filter((s) => s.hired && s.role === 'chef')
        .reduce((sum, c) => sum + getStaffTraitModifiers(c, this.ownedEquipment).wasteReduction, 0)
    );
    const cryoActive = this.cryoPreserveDays > 0;
    const effectivePreservation = cryoActive
      ? 1.0
      : Math.min(0.92, kitchen.spoilageReduction + chefWasteReduction);
    const spoilageMult =
      kitchen.fridgeCount === 0 && !cryoActive ? (scenario.gimmick.rules.spoilagePenaltyMult ?? 1.0) : 1.0;
    let wasteCost = 0;
    let savedByFridgeCount = 0;
    const soldMap: Record<string, number> = {};
    for (const d of this.dishes) {
      soldMap[d.id] = d.soldToday;
      if (d.perishable && d.remainingStock > 0) {
        const dishPreservation = cryoActive
          ? 1.0
          : d.category === 'DESSERT'
            ? Math.min(0.95, effectivePreservation + kitchen.dessertSpoilageReduction)
            : effectivePreservation;
        const preserved = Math.round(d.remainingStock * dishPreservation);
        const spoiled = Math.max(0, d.remainingStock - preserved);
        savedByFridgeCount += preserved;
        wasteCost += Math.round(
          spoiled *
            calcUnitIngredientCost(d, this.marketPriceIndex, traitMods.costReduction) *
            diffCfg.ingredientCostMult *
            spoilageMult
        );
        d.remainingStock = preserved;
      }
    }
    if (cryoActive && savedByFridgeCount > 0) {
      this.pushTicker('positive', `❄️ 極速鎖鮮劑生效：今晚 ${savedByFridgeCount} 份生鮮食材 0% 報廢全數保鮮！`);
    } else if (savedByFridgeCount > 0) {
      this.pushTicker(
        'positive',
        `保鮮系統與和食職人成功保存 ${savedByFridgeCount} 份生鮮食材至明日（減損 ${Math.round(effectivePreservation * 100)}%）！`
      );
    }
    this.yesterdaySoldMap = soldMap;
    this.recentSalesHistory.push(soldMap);
    if (this.recentSalesHistory.length > 7) this.recentSalesHistory.shift();

    const staffWages = Math.round(
      this.staff.filter((s) => s.hired).reduce((s, m) => s + m.dailyWage, 0) * diffCfg.wageMult
    );
    const baseRent = Math.round(scenario.monthlyRent / 28) + (this.unlockedPlots.length - 1) * 420;
    const rent = Math.round(baseRent * diffCfg.rentMult);
    const acCost = this.operations.acTemp === 'COMFORT' ? 220 : this.operations.acTemp === 'NORMAL' ? 110 : 30;
    const utilities = Math.round(
      (260 + acCost + this.furniture.filter((f) => f.type === 'kitchen_stove' || f.type === 'kitchen_oven').length * 160) *
        diffCfg.rentMult
    );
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

    const decor = calcDecorMetrics(
      this.furniture,
      this.surfaces,
      this.operations,
      this.floorDirt,
      this.restroomDirt,
      this.unlockedAppealThemes,
      scenario,
      this.synergyTotals
    );
    // Germaphobe flaw: morale drops at day end when restaurant cleanliness is below threshold (78)
    for (const s of this.staff) {
      if (!s.hired) continue;
      const sMods = getStaffTraitModifiers(s, this.ownedEquipment);
      if (sMods.germaphobeCleanThreshold > 0 && decor.cleanliness < sMods.germaphobeCleanThreshold) {
        s.morale = clamp(s.morale + sMods.germaphobeMoralePenalty, 10, 100);
        this.pushTicker(
          'warning',
          `重度潔癖「${s.name}」嫌棄店內清潔度不足（${decor.cleanliness}/${sMods.germaphobeCleanThreshold}），士氣 ${sMods.germaphobeMoralePenalty}！`
        );
      }
    }
    const rolling28 = this.getRolling28Guests();
    this.magazineRank = calcMagazineRank(avgEvaluation, this.fame, rolling28, decor);

    // Kairosoft-style Daily Settlement Points (~40% trimmed so live drip + settlement stays balanced)
    const cpGain = Math.max(2, Math.round((4 + this.todayGuests * 0.35 + (avgEvaluation >= 230 ? 4 : 0)) * 0.6));
    const apGain = Math.max(2, Math.round((3 + (decor.atmosphere + decor.luxury) / 38) * 0.6));
    const fpGain = Math.max(2, Math.round((3 + this.furniture.length * 0.25 + (netProfit > 0 ? 3 : 0)) * 0.6));
    this.kairoPoints.culinary += cpGain;
    this.kairoPoints.appeal += apGain;
    this.kairoPoints.craft += fpGain;
    const totalCpDay = this.todayLivePoints.culinary + cpGain;
    const totalApDay = this.todayLivePoints.appeal + apGain;
    const totalFpDay = this.todayLivePoints.craft + fpGain;
    if (this.dayIndex % 2 === 0 || (this.todayGuests >= 14 && avgEvaluation >= 235)) {
      this.blindBoxTickets += 1;
      this.pushTicker(
        'positive',
        `🎁 營業里程碑達成！獲得 1 張盲盒券與三色工坊點數（廚研+${totalCpDay} 魅力+${totalApDay} 匠藝+${totalFpDay}）！`
      );
    } else {
      this.pushTicker('info', `今日累計工坊點數：廚研 +${totalCpDay}、魅力 +${totalApDay}、匠藝 +${totalFpDay}！`);
    }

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
      const bonus = this.starRating * 8000;
      this.cash += bonus;
      this.blindBoxTickets += 2;
      this.kairoPoints.culinary += 15;
      this.kairoPoints.appeal += 15;
      this.kairoPoints.craft += 15;
      this.pushTicker(
        'vip',
        `恭喜！餐廳晉升為 ${this.starRating} 星級名店！獲得獎金 $${bonus.toLocaleString()}、盲盒券 +2 及三色點數 +15！`
      );
      this.pendingEvents.push({ type: 'star_upgrade', star: this.starRating });
    }
    if (this.starRating >= 3) {
      this.unlockStageMetaReward();
    }
    this.checkStoryTriggers();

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
            : '別忘了前往「🎁 工坊」抽盲盒、升級招牌菜式或研發限定菜單！';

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
        profit: d.revenueToday - d.soldToday * calcUnitIngredientCost(d, this.marketPriceIndex, traitMods.costReduction),
      })),
      liveKairoPoints: { ...this.todayLivePoints },
      settlementKairoPoints: { culinary: cpGain, appeal: apGain, craft: fpGain },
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
    if (this.cryoPreserveDays > 0) this.cryoPreserveDays -= 1;
    if (this.viralReelDays > 0) this.viralReelDays -= 1;

    // Campaign decay & daily fame
    this.activeCampaigns = this.activeCampaigns
      .map((c) => {
        const def = MARKETING_CAMPAIGNS.find((m) => m.id === c.id);
        if (def) this.fame = clamp(this.fame + def.dailyFameGain, 0, 100);
        return { ...c, daysLeft: c.daysLeft - 1 };
      })
      .filter((c) => c.daysLeft > 0);

    // Random market & interactive daily events (10+ events)
    if (this.activeEventDaysLeft > 0) {
      this.activeEventDaysLeft -= 1;
      if (this.activeDayEvent) {
        this.activeDayEvent.daysLeft = this.activeEventDaysLeft;
      }
      if (this.activeEventDaysLeft === 0) {
        this.marketPriceIndex = 1.0;
        this.activeEventBanner = null;
        this.activeDayEvent = null;
      }
    } else if (this.rng() < 0.38) {
      this.triggerRandomDailyEvent();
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
      const sMods = getStaffTraitModifiers(s, this.ownedEquipment);
      const ratio = s.dailyWage / Math.max(1, fair);
      let delta: number;
      if (sMods.wageDemandMult > 1 && s.dailyWage < Math.ceil(fair * sMods.wageDemandMult)) {
        delta = sMods.wageDemandMoralePenalty;
        this.pushTicker(
          'warning',
          `高傲名廚「${s.name}」不滿日薪低於行情 ${Math.round(sMods.wageDemandMult * 100)}%（需 $${Math.ceil(fair * sMods.wageDemandMult)}），士氣 ${delta}！`
        );
      } else {
        delta = ratio >= 1.1 ? 4 : ratio >= 0.92 ? 1 : ratio >= 0.78 ? -3 : -9;
      }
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
    this.checkStoryTriggers();
    this.pendingEvents.push({ type: 'day_open' });
  }

  private performAutoRestock(): void {
    const mode = this.operations.autoRestockMode;
    if (mode === 'MANUAL') return;
    if (mode === 'SMART_FORECAST' && !this.canUseSmartForecast()) return;
    const traitMods = calcTraitModifiers(this.activeTraitIds);
    const diffCfg = this.getDifficultyConfig();
    let totalUnits = 0;
    let totalCost = 0;
    for (const d of this.dishes) {
      if (!d.enabled || !d.researched) continue;
      let target = d.prepStock || d.starterStock || 12;
      if (mode === 'REPEAT_YESTERDAY') {
        target = Math.max(6, this.yesterdaySoldMap[d.id] ?? target);
      } else if (mode === 'SMART_FORECAST') {
        const avg =
          this.recentSalesHistory.length > 0
            ? this.recentSalesHistory.reduce((s, m) => s + (m[d.id] ?? 0), 0) / this.recentSalesHistory.length
            : Math.min(16, d.starterStock || 12);
        const weekendMult = this.weekday >= 5 ? 1.22 : 1.05;
        const soldOutBump = d.soldOutWarned ? 1.25 : 1.0;
        target = Math.max(6, Math.ceil(avg * weekendMult * soldOutBump * 1.15));
      }
      const need = Math.max(0, target - d.remainingStock);
      if (need > 0) {
        const cost = Math.round(
          need * calcUnitIngredientCost(d, this.marketPriceIndex, traitMods.costReduction) * diffCfg.ingredientCostMult
        );
        if (this.cash >= cost) {
          this.cash -= cost;
          this.todayIngredientSpent += cost;
          d.remainingStock += need;
          d.prepStock = d.remainingStock;
          d.lowStockWarned = false;
          d.soldOutWarned = false;
          totalUnits += need;
          totalCost += cost;
        }
      }
    }
    if (totalUnits > 0) {
      this.pushTicker(
        'info',
        `${mode === 'SMART_FORECAST' ? '🤖 智慧預測' : '📦 自動備料'}已採購 ${totalUnits} 份食材（$${totalCost.toLocaleString()}）`
      );
    }
  }

  private tickSmartMiddayRestock(dSimMin: number): void {
    if (this.operations.autoRestockMode !== 'SMART_FORECAST' || !this.canUseSmartForecast()) return;
    if (this.dayPhase !== 'OPEN') return;
    // Don't auto-buy perishable stock right before closing time (prevents end-of-day waste!)
    if (this.clockMinutes >= this.operations.closeHour * 60 - 45) return;
    this.smartRestockTimer += dSimMin;
    if (this.smartRestockTimer < 10) return;
    this.smartRestockTimer = 0;
    this.runSmartMiddayRestock();
  }

  /** Actively tops up critically low dishes (<=3 portions) with a 1.10x convenience rush surcharge */
  runSmartMiddayRestock(): number {
    if (this.operations.autoRestockMode !== 'SMART_FORECAST' || !this.canUseSmartForecast()) return 0;
    const traitMods = calcTraitModifiers(this.activeTraitIds);
    const diffCfg = this.getDifficultyConfig();
    let dishesRestocked = 0;
    let totalCost = 0;
    for (const d of this.dishes) {
      if (!d.enabled || !d.researched) continue;
      if (d.remainingStock > 3) continue;
      const batch = d.perishable ? 8 : 12;
      const cost = Math.round(
        batch * calcUnitIngredientCost(d, this.marketPriceIndex, traitMods.costReduction) * diffCfg.ingredientCostMult * 1.1
      );
      if (this.cash >= cost) {
        this.cash -= cost;
        this.todayIngredientSpent += cost;
        d.remainingStock += batch;
        d.prepStock = Math.max(d.prepStock, d.remainingStock);
        d.lowStockWarned = false;
        d.soldOutWarned = false;
        dishesRestocked++;
        totalCost += cost;
      }
    }
    if (dishesRestocked > 0) {
      this.pushTicker(
        'positive',
        `🤖 智慧補貨自動補充了 ${dishesRestocked} 道快售罄菜色（$${totalCost.toLocaleString()}，含 +10% 急送費）`
      );
    }
    return dishesRestocked;
  }

  // --- Phase 3: Stage Gimmicks, Storyline Dialogues, Random Events & Meta-Unlocks ---
  getEffectivePriceToleranceMult(): number {
    const scenario = this.getScenario();
    const rules = scenario.gimmick.rules;
    const parisBonus =
      rules.artDressPriceToleranceBonus &&
      isParisArtDressActive(scenario, this.furniture, this.operations)
        ? rules.artDressPriceToleranceBonus
        : 0;
    const eventDelta = this.activeDayEvent?.priceToleranceDelta ?? 0;
    return Math.max(0.6, 1 + parisBonus + eventDelta + this.synergyTotals.fairPriceTolBonus);
  }

  getGimmickStatusText(): string | null {
    const scenario = this.getScenario();
    if (scenario.id === 'paris') {
      const active = isParisArtDressActive(scenario, this.furniture, this.operations);
      return active ? '燕尾服+名畫沙龍生效中：評價+15 · 容忍價+18%' : '提示：換「燕尾」制服＋擺放≥2幅名畫享沙龍加成';
    }
    if (scenario.id === 'kyoto_jp') {
      const h = calcGinzaItamaeHarmony(this.furniture);
      return h.jpCount === 0
        ? '提示：擺放和風榻榻米/鐵板/壽司台啟用板前調和'
        : `板前調和：氣氛+${Math.round(h.atmoBonusMult * 100)}% · 美味+${h.tasteBonus}${h.westernClashCount > 0 ? '（西式長桌削弱中）' : ''}`;
    }
    if (scenario.id === 'hongkong') {
      return `午市海嘯：12–14時 2.55× · 急躁 ×1.32 · 18分內上菜 +$${scenario.gimmick.rules.expressTipBonus ?? 40}`;
    }
    if (scenario.id === 'newyork') {
      return '劇院潮汐：17–19時 2.35× · 20–22時 2.45× · 小費 ×1.38';
    }
    return '熟客情懷：街坊回訪進店率 +10%';
  }

  unlockStageMetaReward(): boolean {
    const scenario = this.getScenario();
    const reward = scenario.metaReward;
    const updated = recordStageClearMetaUnlock(this.scenarioId);
    const alreadyHad = this.metaUnlockedRewardIds.includes(reward.id);
    this.metaUnlockedRewardIds = [...updated.unlockedRewardIds];
    if (this.activeStageChallenge) {
      this.activeStageChallenge.completed = true;
    }
    if (reward.id === 'meta_ny_piano' && !this.unlockedBlueprints.includes('decor_grand_piano')) {
      this.unlockedBlueprints.push('decor_grand_piano');
    }
    if (reward.id === 'meta_ginza_sushi_counter' && !this.unlockedBlueprints.includes('decor_sushi_bar')) {
      this.unlockedBlueprints.push('decor_sushi_bar');
    }
    if (reward.id === 'meta_tokyo_demiglace' && !this.unlockedDishIds.includes('meta_demiglace_signature')) {
      this.unlockedDishIds.push('meta_demiglace_signature');
    }
    if (!alreadyHad) {
      this.pushTicker('vip', `🏆 已永久解鎖跨關卡特典：${reward.icon}「${reward.label}」！`);
      return true;
    }
    return false;
  }

  checkStoryTriggers(): void {
    const queueIfNew = (trigger: 'opening' | 'star_1_5' | 'star_2' | 'star_3') => {
      const beat = getStoryBeat(this.scenarioId, trigger);
      if (!beat || this.triggeredStoryIds.includes(beat.id)) return;
      this.triggeredStoryIds.push(beat.id);
      if (!this.storyMuted && !this.pendingDialogues.some((d) => d.id === beat.id)) {
        this.pendingDialogues.push(beat);
      }
    };

    if (this.dayIndex === 1) {
      queueIfNew('opening');
    }
    if (this.dayIndex >= 2 && (this.getStarScore() >= 1.5 || this.dayIndex >= 3)) {
      queueIfNew('star_1_5');
    }
    if (this.starRating >= 2) {
      queueIfNew('star_2');
    }
    if (this.starRating >= 3) {
      this.unlockStageMetaReward();
      queueIfNew('star_3');
    }
  }

  private applyEventModifierPreset(presetId: string, durationOverride?: number): void {
    const preset = EVENT_MODIFIER_PRESETS[presetId];
    if (!preset) return;
    const days = durationOverride ?? preset.defaultDays;
    this.activeDayEvent = {
      id: preset.id,
      title: preset.title,
      banner: preset.banner,
      daysLeft: days,
      severity: preset.severity,
      marketPriceIndex: preset.marketPriceIndex,
      trafficMult: preset.trafficMult,
      soupHotDemandMult: preset.soupHotDemandMult,
      drinkDemandBonus: preset.drinkDemandBonus,
      cookSpeedMult: preset.cookSpeedMult,
      priceToleranceDelta: preset.priceToleranceDelta,
      touristWeightMult: preset.touristWeightMult,
      patienceDrainMult: preset.patienceDrainMult,
      spendMult: preset.spendMult,
    };
    this.activeEventBanner = preset.banner;
    this.activeEventDaysLeft = days;
    this.marketPriceIndex = preset.marketPriceIndex ?? 1.0;
  }

  triggerRandomDailyEvent(forcedId?: string): string | null {
    const ev = forcedId
      ? (RANDOM_DAILY_EVENTS.find((e) => e.id === forcedId) ??
        rollRandomDailyEvent(() => this.rng(), this.weather, this.weekday))
      : rollRandomDailyEvent(() => this.rng(), this.weather, this.weekday);

    if (ev.kind === 'health_check') {
      const decor = calcDecorMetrics(
        this.furniture,
        this.surfaces,
        this.operations,
        this.floorDirt,
        this.restroomDirt,
        this.unlockedAppealThemes,
        this.getScenario(),
        this.synergyTotals
      );
      const passed = decor.cleanliness >= 85;
      const fined = decor.cleanliness < 75;
      const cashDelta = passed ? 5000 : fined ? -3500 : 0;
      const fameDelta = passed ? 8 : fined ? -3 : 2;
      this.cash = Math.max(0, this.cash + cashDelta);
      this.fame = clamp(this.fame + fameDelta, 0, 100);
      const summary = passed
        ? `衛生稽查突檢大獲好評（清潔 ${decor.cleanliness}）！獲頒獎金 +$5,000、知名 +8！`
        : fined
          ? `衛生稽查警告（清潔 ${decor.cleanliness}）！罰鍰 -$3,500、知名 -3，請立即打掃！`
          : `衛生稽查通過（清潔 ${decor.cleanliness}），知名度 +2！`;
      this.pushTicker(passed ? 'positive' : fined ? 'critical' : 'info', summary);
      if (!this.storyMuted) {
        this.pendingDialogues.push({
          id: `evt_health_${this.dayIndex}`,
          kind: 'random_event',
          badge: '突擊稽查',
          speakerName: '衛生稽查員・陳',
          speakerRole: '食安署',
          portraitKey: 'HK_0',
          title: '衛生環境突擊檢查',
          lines: [
            `「今日隨機抽檢店內清潔度得分：${decor.cleanliness} / 100。」`,
            passed
              ? '「廚房與客席一塵不染！特頒優良獎金 +$5,000 與知名度 +8！」'
              : fined
                ? '「清潔度低於 75 標準，依法罰鍰 $3,500，請立刻安排清潔！」'
                : '「整體符合標準，再加把勁達到 85 以上就能領獎金了！」',
          ],
        });
      }
      return 'evt_health_inspector';
    }

    if (ev.kind === 'modifier' && ev.modifier) {
      const m = ev.modifier;
      this.activeDayEvent = {
        id: m.id,
        title: m.title,
        banner: m.banner,
        daysLeft: m.defaultDays,
        severity: m.severity,
        marketPriceIndex: m.marketPriceIndex,
        trafficMult: m.trafficMult,
        soupHotDemandMult: m.soupHotDemandMult,
        drinkDemandBonus: m.drinkDemandBonus,
        cookSpeedMult: m.cookSpeedMult,
        priceToleranceDelta: m.priceToleranceDelta,
        touristWeightMult: m.touristWeightMult,
        patienceDrainMult: m.patienceDrainMult,
        spendMult: m.spendMult,
      };
      this.activeEventBanner = m.banner;
      this.activeEventDaysLeft = m.defaultDays;
      this.marketPriceIndex = m.marketPriceIndex ?? 1.0;
      this.pushTicker(m.severity, m.banner);
      return m.id;
    }

    if (ev.kind === 'dialogue' && ev.dialogue) {
      if (!this.storyMuted) {
        this.pendingDialogues.push({
          ...ev.dialogue,
          id: `${ev.dialogue.id}_${this.dayIndex}`,
        });
      } else {
        this.pushTicker('info', `今日動態：${ev.dialogue.title}（沙盒已靜音劇情彈窗）`);
      }
      return ev.id;
    }
    return null;
  }

  private applyStoryEffect(effect?: StoryChoiceEffect): void {
    if (!effect) return;
    if (effect.cashDelta) {
      this.cash = Math.max(0, this.cash + effect.cashDelta);
    }
    if (effect.fameDelta) {
      this.fame = clamp(this.fame + effect.fameDelta, 0, 100);
    }
    if (effect.moraleDelta) {
      for (const s of this.staff) {
        if (s.hired) s.morale = clamp(s.morale + effect.moraleDelta, 10, 100);
      }
    }
    if (effect.cpDelta) this.kairoPoints.culinary += effect.cpDelta;
    if (effect.apDelta) this.kairoPoints.appeal += effect.apDelta;
    if (effect.fpDelta) this.kairoPoints.craft += effect.fpDelta;
    if (effect.ticketDelta) this.blindBoxTickets += effect.ticketDelta;
    if (effect.eventModifierId) {
      this.applyEventModifierPreset(effect.eventModifierId, effect.durationDays);
    }
    if (effect.summonCritic) {
      this.summonMysteryCritic();
    }
    if (effect.tickerMsg) {
      this.pushTicker('vip', effect.tickerMsg);
    }
  }

  resolveDialogue(dialogueId: string, choiceId?: string): boolean {
    const idx = this.pendingDialogues.findIndex((d) => d.id === dialogueId);
    if (idx === -1) return false;
    const node = this.pendingDialogues[idx];
    if (node.choices && node.choices.length > 0) {
      const picked = node.choices.find((c) => c.id === choiceId);
      if (!picked) return false;
      if (picked.requireCash && this.gameMode !== 'sandbox' && this.cash < picked.requireCash) {
        return false;
      }
      this.pendingDialogues.splice(idx, 1);
      this.applyStoryEffect(picked.effect);
      return true;
    }
    this.pendingDialogues.splice(idx, 1);
    this.applyStoryEffect(node.autoEffect);
    return true;
  }

  setStoryMuted(muted: boolean): void {
    this.storyMuted = muted;
    if (muted) {
      this.pendingDialogues = [];
    }
  }

  // --- Progression Gates & Dish Unlocks ---
  isDishUnlocked(dishId: string): boolean {
    const d = this.dishes.find((item) => item.id === dishId);
    if (!d) return false;
    if (d.isResearchDish) return d.researched;
    if (this.gameMode === 'sandbox') return true;
    if (d.metaUnlockId && !this.metaUnlockedRewardIds.includes(d.metaUnlockId)) return false;
    if (this.starRating < d.unlockStar) return false;
    if ((d.unlockCostCp ?? 0) > 0 && !this.unlockedDishIds.includes(d.id)) return false;
    return true;
  }

  unlockDish(dishId: string): { ok: boolean; reason?: string } {
    const d = this.dishes.find((item) => item.id === dishId);
    if (!d || d.isResearchDish) return { ok: false, reason: '找不到可解鎖的菜式' };
    if (this.isDishUnlocked(d.id)) return { ok: true };
    if (this.gameMode !== 'sandbox' && d.metaUnlockId && !this.metaUnlockedRewardIds.includes(d.metaUnlockId)) {
      return { ok: false, reason: `需先於「${d.metaUnlockStageName ?? '指定關卡'}」達成 3★` };
    }
    if (this.gameMode !== 'sandbox' && this.starRating < d.unlockStar) {
      return { ok: false, reason: `需先達到 ${d.unlockStar}★` };
    }
    const cpCost = this.gameMode === 'sandbox' ? 0 : (d.unlockCostCp ?? 0);
    if (this.kairoPoints.culinary < cpCost) {
      return { ok: false, reason: `廚研點不足（需 ${cpCost} CP，目前 ${this.kairoPoints.culinary} CP）` };
    }
    this.kairoPoints.culinary -= cpCost;
    if (!this.unlockedDishIds.includes(d.id)) {
      this.unlockedDishIds.push(d.id);
    }
    d.enabled = true;
    const starterGift = this.gameMode === 'sandbox' ? Math.max(12, d.starterStock || 12) : 6;
    d.remainingStock = Math.max(d.remainingStock, starterGift);
    d.prepStock = Math.max(d.prepStock, d.remainingStock);
    this.pushTicker('positive', `🔓 已解鎖招牌菜「${d.name}」，附贈 ${starterGift} 份試作食材！`);
    return { ok: true };
  }

  getStarScore(): number {
    const avgEval = this.getAverageEvaluation();
    return Number(clamp(this.starRating + (avgEval - 200) / 100, 1.0, 5.0).toFixed(1));
  }

  canUseAutoPrice(): boolean {
    return this.gameMode === 'sandbox' || this.starRating >= 2 || this.smartPosUnlocked;
  }

  canBuySmartPos(): boolean {
    if (this.canUseAutoPrice()) return false;
    return this.dayIndex >= 3 || this.getStarScore() >= 1.4;
  }

  unlockSmartPos(): { ok: boolean; reason?: string } {
    if (this.canUseAutoPrice()) return { ok: true };
    if (!this.canBuySmartPos()) {
      return { ok: false, reason: '需第 3 日起或評分達 1.4★ 方可購置智慧 POS' };
    }
    if (this.cash < this.smartPosCost) {
      return { ok: false, reason: `資金不足（需 $${this.smartPosCost.toLocaleString()}）` };
    }
    this.cash -= this.smartPosCost;
    this.smartPosUnlocked = true;
    this.pushTicker('positive', '💻 已購置「智慧 POS」，解鎖一鍵建議定價！');
    return { ok: true };
  }

  canUseSmartForecast(): boolean {
    return this.gameMode === 'sandbox' || this.starRating >= 2;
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
    if (patch.enabled && (!d.researched || !this.isDishUnlocked(d.id))) return;
    Object.assign(d, patch);
  }

  applySuggestedPrices(): boolean {
    if (!this.canUseAutoPrice()) {
      this.pushTicker('warning', '尚未解鎖「一鍵建議定價」（達 2★ 或第 3 日起購置智慧 POS $6,500）');
      return false;
    }
    const scenario = this.getScenario();
    for (const d of this.dishes) {
      d.price = calcFairPrice(d, this.starRating, scenario);
    }
    this.pushTicker('positive', '已依據星級、菜式等級與食材品質，套用全菜單建議定價！');
    return true;
  }

  buyStock(dishId: string, qty: number, emergency = false): boolean {
    const d = this.dishes.find((item) => item.id === dishId);
    if (!d || qty <= 0 || !d.researched || !this.isDishUnlocked(d.id)) return false;
    const traitMods = calcTraitModifiers(this.activeTraitIds);
    const diffCfg = this.getDifficultyConfig();
    const mult = (emergency && this.dayPhase === 'OPEN' ? 1.2 : 1.0) * diffCfg.ingredientCostMult;
    const cost = Math.round(qty * calcUnitIngredientCost(d, this.marketPriceIndex, traitMods.costReduction) * mult);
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
    const traitMods = calcTraitModifiers(this.activeTraitIds);
    const diffCfg = this.getDifficultyConfig();
    for (const d of this.dishes) {
      if (!d.enabled || !d.researched) continue;
      const target = Math.max(20, d.starterStock);
      const need = Math.max(0, target - d.remainingStock);
      if (need > 0 && this.buyStock(d.id, need, false)) {
        totalCost += Math.round(
          need * calcUnitIngredientCost(d, this.marketPriceIndex, traitMods.costReduction) * diffCfg.ingredientCostMult
        );
      }
    }
    return totalCost;
  }

  hireStaff(staffId: string): boolean {
    const s = this.staff.find((m) => m.id === staffId);
    if (!s || s.hired) return false;
    if (this.gameMode !== 'sandbox' && this.starRating < s.unlockStar) return false;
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
    // Return equipped items to inventory cleanly!
    if (s.equippedToolUid) this.unequipItem(s.id, 'tool');
    if (s.equippedAttireUid) this.unequipItem(s.id, 'attire');
    s.hired = false;
    s.state = 'IDLE';
    s.assignedTaskId = null;
    this.pushTicker('info', `已與「${s.name}」解除聘約。`);
    return true;
  }

  /** Refresh candidate pool with fresh randomized 5-nation talent scaled to current restaurant star level! */
  refreshCandidates(paid = true): { ok: boolean; reason?: string } {
    const cost = paid && this.gameMode !== 'sandbox' ? 1200 : 0;
    if (cost > 0 && this.cash < cost) {
      return { ok: false, reason: `資金不足（需 $${cost.toLocaleString()} 圓刊登招募）` };
    }
    if (cost > 0) this.cash -= cost;
    const hired = this.staff.filter((s) => s.hired);
    const existingNames = new Set(hired.map((s) => s.name));
    const existingAvatars = new Set(hired.map((s) => s.avatarId));
    const fresh = generateRandomCandidatePool(
      () => this.rng(),
      10,
      this.scenarioId,
      existingNames,
      this.starRating,
      existingAvatars
    );
    this.staff = [...hired, ...fresh];
    this.pushTicker('info', `已依目前 ${this.starRating}★ 餐廳等級刷新國際應徵名單！`);
    return { ok: true };
  }

  /** Equip an owned gear item onto a hired staff member (swaps cleanly if occupied). */
  equipItem(staffId: string, itemUid: string): { ok: boolean; reason?: string } {
    const member = this.staff.find((s) => s.id === staffId && s.hired);
    if (!member) return { ok: false, reason: '找不到在職員工' };
    const owned = this.ownedEquipment.find((e) => e.uid === itemUid);
    if (!owned) return { ok: false, reason: '找不到該裝備' };
    const def = EQUIPMENT_BY_ID[owned.defId];
    if (!def) return { ok: false, reason: '未知裝備資料' };

    // Unequip from previous holder if currently worn by someone else
    if (owned.equippedByStaffId && owned.equippedByStaffId !== staffId) {
      const prev = this.staff.find((s) => s.id === owned.equippedByStaffId);
      if (prev) {
        if (prev.equippedToolUid === itemUid) prev.equippedToolUid = null;
        if (prev.equippedAttireUid === itemUid) prev.equippedAttireUid = null;
      }
    }

    // Unequip whatever this staff currently wears in that slot
    const prevUid = def.slot === 'tool' ? member.equippedToolUid : member.equippedAttireUid;
    if (prevUid && prevUid !== itemUid) {
      const prevOwned = this.ownedEquipment.find((e) => e.uid === prevUid);
      if (prevOwned) prevOwned.equippedByStaffId = null;
    }

    if (def.slot === 'tool') member.equippedToolUid = itemUid;
    else member.equippedAttireUid = itemUid;
    owned.equippedByStaffId = member.id;

    this.pushTicker('positive', `已為「${member.name}」裝備 ${def.icon} ${def.name}！`);
    return { ok: true };
  }

  unequipItem(staffId: string, slot: EquipmentSlot): boolean {
    const member = this.staff.find((s) => s.id === staffId);
    if (!member) return false;
    const itemUid = slot === 'tool' ? member.equippedToolUid : member.equippedAttireUid;
    if (!itemUid) return false;
    const owned = this.ownedEquipment.find((e) => e.uid === itemUid);
    if (owned) owned.equippedByStaffId = null;
    if (slot === 'tool') member.equippedToolUid = null;
    else member.equippedAttireUid = null;
    return true;
  }

  /** Craft a tactical consumable in the Workshop using Cash and/or Kairosoft points. */
  craftConsumable(consumableId: string): { ok: boolean; reason?: string } {
    const def = CONSUMABLE_BY_ID[consumableId];
    if (!def || !def.craftCost) return { ok: false, reason: '此道具不可於工坊製作' };
    const cost = def.craftCost;
    if (this.gameMode !== 'sandbox') {
      if (cost.cash && this.cash < cost.cash) return { ok: false, reason: `資金不足（需 $${cost.cash.toLocaleString()}）` };
      if (cost.cp && this.kairoPoints.culinary < cost.cp) return { ok: false, reason: `廚研點不足（需 ${cost.cp} CP）` };
      if (cost.ap && this.kairoPoints.appeal < cost.ap) return { ok: false, reason: `外觀點不足（需 ${cost.ap} AP）` };
      if (cost.fp && this.kairoPoints.craft < cost.fp) return { ok: false, reason: `傢俬點不足（需 ${cost.fp} FP）` };
      if (cost.cash) this.cash -= cost.cash;
      if (cost.cp) this.kairoPoints.culinary -= cost.cp;
      if (cost.ap) this.kairoPoints.appeal -= cost.ap;
      if (cost.fp) this.kairoPoints.craft -= cost.fp;
    }
    this.ownedConsumables[consumableId] = (this.ownedConsumables[consumableId] ?? 0) + 1;
    this.pushTicker('positive', `工坊製作完成：${def.icon}「${def.name}」×1！`);
    return { ok: true };
  }

  /** Use a Blind Box / Workshop Consumable (Stat Books, Talent Scroll, Team Elixirs & Tactical Restaurant Buffs). */
  useConsumable(consumableId: string, staffId?: string): { ok: boolean; reason?: string; message?: string } {
    const qty = this.ownedConsumables[consumableId] ?? 0;
    if (qty <= 0) return { ok: false, reason: '道具數量不足' };
    const def = CONSUMABLE_BY_ID[consumableId];
    if (!def) return { ok: false, reason: '未知道具' };

    const consumeOne = () => {
      this.ownedConsumables[consumableId] = qty - 1;
      if (this.ownedConsumables[consumableId] <= 0) delete this.ownedConsumables[consumableId];
    };

    if (def.target === 'all_staff') {
      for (const s of this.staff) {
        if (!s.hired) continue;
        if (def.staminaRestore) s.stamina = clamp(s.stamina + def.staminaRestore, 0, 100);
        if (def.moraleRestore) s.morale = clamp(s.morale + def.moraleRestore, 0, 100);
      }
      consumeOne();
      const parts: string[] = [];
      if (def.staminaRestore) parts.push(`體力 +${def.staminaRestore}`);
      if (def.moraleRestore) parts.push(`士氣 +${def.moraleRestore}`);
      const msg = `已使用 ${def.icon}「${def.name}」，全體在職員工 ${parts.join('、')}！`;
      this.pushTicker('positive', msg);
      return { ok: true, message: msg };
    }

    if (def.target === 'restaurant') {
      if (def.cleanAll) {
        this.floorDirt = 0;
        this.restroomDirt = 0;
        for (const f of this.furniture) {
          if (f.isDirty) f.isDirty = false;
        }
        consumeOne();
        const msg = `已使用 ${def.icon}「${def.name}」，全店地板、化妝室與餐桌清潔度瞬間 100%！`;
        this.pushTicker('positive', msg);
        return { ok: true, message: msg };
      }

      if (def.summonCritic) {
        const hasActive = this.customers.some((p) => p.isVip && p.state !== 'LEAVING' && p.state !== 'LEAVE_ANGRY');
        if (this.dayPhase === 'OPEN' && !hasActive) {
          const summoned = this.summonMysteryCritic();
          if (summoned.ok) {
            consumeOne();
            const msg = `已寄出 ${def.icon}「${def.name}」，${summoned.orgName} 神秘食客即刻現身！`;
            return { ok: true, message: msg };
          }
        }
        this.guaranteedCriticNextDay = true;
        consumeOne();
        const msg = `已寄出 ${def.icon}「${def.name}」，已預約神秘食客於下一個營業時段蒞臨暗訪！`;
        this.pushTicker('vip', msg);
        return { ok: true, message: msg };
      }

      if (def.cryoPreserveDays) {
        this.cryoPreserveDays += def.cryoPreserveDays;
        consumeOne();
        const msg = `已啟動 ${def.icon}「${def.name}」，鎖鮮防護 ${this.cryoPreserveDays} 天（打烊報廢率 0%）！`;
        this.pushTicker('positive', msg);
        return { ok: true, message: msg };
      }

      if (def.viralReelDays) {
        this.viralReelDays += def.viralReelDays;
        consumeOne();
        const msg = `已啟用 ${def.icon}「${def.name}」，客流 +35% 與流行度 +12%（剩餘 ${this.viralReelDays} 天）！`;
        this.pushTicker('positive', msg);
        return { ok: true, message: msg };
      }

      return { ok: false, reason: '無效的餐廳道具效果' };
    }

    const member = this.staff.find((s) => s.id === staffId && s.hired);
    if (!member) return { ok: false, reason: '請先選擇一名在職員工' };

    if (def.talentCapDelta) {
      if (member.stats.talent >= 99) {
        return { ok: false, reason: `「${member.name}」的天賦上限已達滿級 99！` };
      }
      const before = member.stats.talent;
      member.stats.talent = Math.min(99, member.stats.talent + def.talentCapDelta);
      member.morale = clamp(member.morale + 8, 0, 100);
      consumeOne();
      const msg = `「${member.name}」領悟 ${def.icon}「${def.name}」，天賦上限由 ${before} 提升至 ${member.stats.talent}！`;
      this.pushTicker('positive', msg);
      return { ok: true, message: msg };
    }

    if (def.statDelta) {
      for (const [k, delta] of Object.entries(def.statDelta)) {
        const key = k as keyof StaffStats;
        if (typeof delta === 'number') {
          member.stats[key] = clamp(member.stats[key] + delta, 1, 100);
        }
      }
    }
    member.morale = clamp(member.morale + 5, 0, 100);
    consumeOne();
    const msg = `「${member.name}」研讀了 ${def.icon}「${def.name}」，屬性永久提升！`;
    this.pushTicker('positive', msg);
    return { ok: true, message: msg };
  }

  /** Open 1 Mystery Blind Box using a Blind Box Ticket (drops Equipment, Stat Books, Permanent Traits or Kairo Points)! */
  openBlindBox(): { ok: boolean; reward?: BlindBoxReward; reason?: string } {
    if (this.blindBoxTickets <= 0) {
      return { ok: false, reason: '目前沒有盲盒券（營業里程碑、升星或款待神秘食客即可獲得！）' };
    }
    this.blindBoxTickets -= 1;

    const unlockedTraits = new Set(this.activeTraitIds);
    const availableTraits = TRAIT_CATALOG.filter((t) => !unlockedTraits.has(t.id));

    const roll = this.rng();
    let reward: BlindBoxReward;

    if (roll < 0.24 && availableTraits.length > 0) {
      // Permanent Restaurant Trait!
      const picked = availableTraits[Math.floor(this.rng() * availableTraits.length)];
      this.activeTraitIds.push(picked.id);
      reward = {
        rarity: picked.rarity,
        kind: 'trait',
        title: `餐廳永久特性：${picked.name}`,
        subtitle: picked.description,
        icon: picked.icon,
        itemId: picked.id,
      };
    } else if (roll < 0.66) {
      // Staff Equipment!
      const rarityRoll = this.rng();
      const targetRarity = rarityRoll > 0.78 ? 'SSR' : rarityRoll > 0.35 ? 'SR' : 'R';
      const pool = EQUIPMENT_CATALOG.filter((e) => e.rarity === targetRarity);
      const picked = (pool.length > 0 ? pool : EQUIPMENT_CATALOG)[
        Math.floor(this.rng() * (pool.length > 0 ? pool.length : EQUIPMENT_CATALOG.length))
      ];
      this.ownedEquipment.push({
        uid: uid('eq'),
        defId: picked.id,
        equippedByStaffId: null,
      });
      reward = {
        rarity: picked.rarity,
        kind: 'equipment',
        title: `員工裝備：${picked.name}`,
        subtitle: picked.description,
        icon: picked.icon,
        itemId: picked.id,
      };
    } else if (roll < 0.92) {
      // Staff Stat Boost Book / Elixir!
      const picked = CONSUMABLE_CATALOG[Math.floor(this.rng() * CONSUMABLE_CATALOG.length)];
      this.ownedConsumables[picked.id] = (this.ownedConsumables[picked.id] ?? 0) + 1;
      reward = {
        rarity: picked.rarity,
        kind: 'consumable',
        title: `能力道具：${picked.name}`,
        subtitle: picked.description,
        icon: picked.icon,
        itemId: picked.id,
      };
    } else {
      // Jackpot Kairosoft Points Bundle!
      this.kairoPoints.culinary += 25;
      this.kairoPoints.appeal += 20;
      this.kairoPoints.craft += 20;
      reward = {
        rarity: 'SR',
        kind: 'points',
        title: '工坊點數大禮包',
        subtitle: '獲得 🍳 廚研點 +25、✨ 外觀點 +20、🏛 傢俬點 +20！',
        icon: '💎',
      };
    }

    this.pushTicker('vip', `🎁 盲盒抽中 [${reward.rarity}] ${reward.icon} ${reward.title}！`);
    this.pendingEvents.push({ type: 'star_upgrade', star: this.starRating });
    return { ok: true, reward };
  }

  /** Upgrade any researched dish Lv.1 -> Lv.5 using Culinary Points (+12% fair price & +5 taste per level!). */
  upgradeDishLevel(dishId: string): { ok: boolean; reason?: string; costCp?: number } {
    const d = this.dishes.find((item) => item.id === dishId);
    if (!d || !d.researched) return { ok: false, reason: '找不到已研發的菜式' };
    const curLv = d.dishLevel ?? 1;
    if (curLv >= 5) return { ok: false, reason: '此菜式已達滿級 Lv.5！' };
    const costCp = 10 + curLv * 8;
    if (this.kairoPoints.culinary < costCp) {
      return { ok: false, reason: `廚研點不足（需 ${costCp} 點，目前 ${this.kairoPoints.culinary} 點）` };
    }
    this.kairoPoints.culinary -= costCp;
    d.dishLevel = curLv + 1;
    // Automatically bump suggested price proportionally so player feels instant profit gain!
    const scenario = this.getScenario();
    const newFair = calcFairPrice(d, this.starRating, scenario);
    if (d.price < newFair) d.price = newFair;
    this.pushTicker('positive', `🍳「${d.name}」升級至 Lv.${d.dishLevel}！美味度 +5、建議定價升至 $${newFair}！`);
    return { ok: true, costCp };
  }

  /** Assign a hired Chef + Culinary Points to invent & unlock a new Chef-Created Signature Dish! */
  researchChefDish(dishId: string, chefId?: string): { ok: boolean; reason?: string } {
    const d = this.dishes.find((item) => item.id === dishId);
    if (!d || !d.isResearchDish) return { ok: false, reason: '此菜式無需研發' };
    if (d.researched) return { ok: false, reason: '此限定菜單已研發完成' };

    const hiredChefs = this.staff.filter((s) => s.hired && s.role === 'chef');
    const chef = (chefId ? hiredChefs.find((c) => c.id === chefId) : hiredChefs[0]) ?? hiredChefs[0];
    if (!chef) return { ok: false, reason: '需要至少一名在職主廚才能研發新菜單' };

    const baseCost = d.researchCostCp ?? 20;
    const specialtyDiscount = chef.specialtyCategory && chef.specialtyCategory === d.requiredChefSpecialty ? 0.8 : 1.0;
    const costCp = Math.max(8, Math.round(baseCost * specialtyDiscount));
    if (this.kairoPoints.culinary < costCp) {
      return { ok: false, reason: `廚研點不足（需 ${costCp} 點，目前 ${this.kairoPoints.culinary} 點）` };
    }

    this.kairoPoints.culinary -= costCp;
    d.researched = true;
    d.enabled = true;
    d.remainingStock = Math.max(d.remainingStock, d.starterStock || 15);
    d.prepStock = Math.max(d.prepStock, d.remainingStock);
    this.grantStaffXp(chef, 35);
    this.pushTicker(
      'vip',
      `👨‍🍳 主廚「${chef.name}」成功創作限定新菜單「${d.name}」！已自動上架並備貨 ${d.remainingStock} 份！`
    );
    this.pendingEvents.push({ type: 'star_upgrade', star: this.starRating });
    return { ok: true };
  }

  /** Spend Kairosoft Appeal Points (AP) to unlock a Limited Visual Appeal Theme! */
  unlockAppealTheme(themeId: string): { ok: boolean; reason?: string } {
    const def = APPEAL_THEMES_CATALOG.find((a) => a.id === themeId);
    if (!def) return { ok: false, reason: '找不到此限定外觀主題' };
    if (this.unlockedAppealThemes.includes(themeId)) {
      // Already unlocked — re-apply its visual surfaces if it has them!
      if (def.applyFloor || def.applyWall || def.applyCloth) {
        this.setSurfaceTheme({
          ...(def.applyFloor ? { floorStyle: def.applyFloor } : {}),
          ...(def.applyWall ? { wallStyle: def.applyWall } : {}),
          ...(def.applyCloth ? { tableclothStyle: def.applyCloth } : {}),
        });
      }
      return { ok: true };
    }
    if (this.kairoPoints.appeal < def.costAp) {
      return { ok: false, reason: `外觀點不足（需 ${def.costAp} 點，目前 ${this.kairoPoints.appeal} 點）` };
    }
    this.kairoPoints.appeal -= def.costAp;
    this.unlockedAppealThemes.push(themeId);
    if (def.applyFloor || def.applyWall || def.applyCloth) {
      this.setSurfaceTheme({
        ...(def.applyFloor ? { floorStyle: def.applyFloor } : {}),
        ...(def.applyWall ? { wallStyle: def.applyWall } : {}),
        ...(def.applyCloth ? { tableclothStyle: def.applyCloth } : {}),
      });
    }
    this.pushTicker('vip', `✨ 已解鎖「${def.name}」！永久人氣 +${def.popularityBonus}、氣氛 +${def.atmosphereBonus}！`);
    this.pendingEvents.push({ type: 'star_upgrade', star: this.starRating });
    return { ok: true };
  }

  /** Spend Kairosoft Craft Points (FP) to unlock a Limited Furniture Blueprint! */
  unlockFurnitureBlueprint(type: FurnitureType): { ok: boolean; reason?: string } {
    const def = FURNITURE_BY_TYPE[type];
    if (!def || !def.craftPointCost) return { ok: false, reason: '此傢俬無需解鎖藍圖' };
    if (this.unlockedBlueprints.includes(type)) return { ok: true };
    if (this.kairoPoints.craft < def.craftPointCost) {
      return { ok: false, reason: `傢俬點不足（需 ${def.craftPointCost} 點，目前 ${this.kairoPoints.craft} 點）` };
    }
    this.kairoPoints.craft -= def.craftPointCost;
    this.unlockedBlueprints.push(type);
    this.pushTicker('vip', `🏛 已解鎖限定傢俬藍圖「${def.name}」！快進入裝修模式擺放吧！`);
    this.pendingEvents.push({ type: 'star_upgrade', star: this.starRating });
    return { ok: true };
  }

  /** Invite a Mystery Critic (or trigger via VIP marketing) immediately if none is currently inside! */
  summonMysteryCritic(orgId?: MysteryOrgId): { ok: boolean; orgName?: string; reason?: string } {
    const existing = this.customers.find((p) => p.isVip && p.state !== 'LEAVING' && p.state !== 'LEAVE_ANGRY');
    if (existing) {
      return { ok: false, reason: '餐廳目前已有神秘食客正在暗訪評鑑中！' };
    }
    const party = this.createParty(true, 1);
    if (orgId && MYSTERY_ORGANIZATIONS[orgId]) {
      party.mysteryOrgId = orgId;
    }
    party.x = DOOR_ENTRY_WORLD.x - 1.2;
    party.z = STREET_Z;
    party.streetDir = 1;
    party.entryEvaluated = true;
    party.state = 'APPROACH_DOOR';
    const org = party.mysteryOrgId ? MYSTERY_ORGANIZATIONS[party.mysteryOrgId] : MYSTERY_ORGANIZATIONS.michelin;
    party.thoughtText = `我是${org.name}匿名評審，讓我來品鑑一下！`;
    for (const m of party.members) {
      m.x = party.x;
      m.z = party.z;
    }
    this.customers.push(party);
    this.vipCooldownDays = 2;
    this.pendingEvents.push({ type: 'vip_arrival', x: party.x, z: party.z });
    this.pushTicker('vip', org.arrivalMessage, {
      focusTarget: { type: 'customer', id: party.id, x: party.x, z: party.z },
    });
    return { ok: true, orgName: org.name };
  }

  /** Toggle VIP Priority Service for the currently visiting Mystery Critic! */
  setPrioritizeMysteryCritic(enabled: boolean): void {
    this.prioritizeMysteryCritic = enabled;
    if (enabled) {
      this.pushTicker('vip', '⚡ 已開啟「優先服務神秘食客」！全體主廚與侍應將優先款待評審！');
    } else {
      this.pushTicker('info', '已恢復一般出餐與服務順序。');
    }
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
    if (!s) return false;

    const MAX_STAT = 99;
    const prevMob = s.stats.mobility;
    const prevTech = s.stats.technique;
    const prevStab = s.stats.stability;
    const prevCharm = s.stats.charm;
    const prevObs = s.stats.observation;

    if (s.role === 'chef') {
      if (prevMob >= MAX_STAT && prevTech >= MAX_STAT && prevStab >= MAX_STAT) return false;
    } else {
      if (prevMob >= MAX_STAT && prevCharm >= MAX_STAT && prevObs >= MAX_STAT) return false;
    }

    const count = s.trainCount ?? 0;
    const overCap = isStaffOverTalentCap(s);
    const { cashCost, cpCost } = calcStaffTrainingCost(count, overCap);
    if (this.cash < cashCost || this.kairoPoints.culinary < cpCost) return false;

    const mods = getStaffTraitModifiers(s, this.ownedEquipment);
    const eff = getEffectiveStaffStats(s, this.ownedEquipment);
    const talent = s.stats.talent;

    const calcNewStat = (current: number, baseGain: number) => {
      if (current >= MAX_STAT) return current;
      let gain: number;
      if (current >= talent) {
        gain = 1;
      } else {
        gain = Math.max(1, Math.round(baseGain * (1 + mods.trainGainMult)));
        if (this.rng() < eff.learning / 140) gain += 1;
      }
      return Math.max(current, Math.min(MAX_STAT, current + gain));
    };

    this.cash -= cashCost;
    this.kairoPoints.culinary -= cpCost;
    s.trainCount = count + 1;

    if (s.role === 'chef') {
      s.stats.mobility = calcNewStat(prevMob, 3);
      s.stats.technique = calcNewStat(prevTech, 4);
      s.stats.stability = calcNewStat(prevStab, 2);
    } else {
      s.stats.mobility = calcNewStat(prevMob, 3);
      s.stats.charm = calcNewStat(prevCharm, 4);
      s.stats.observation = calcNewStat(prevObs, 3);
    }
    s.morale = clamp(s.morale + 6, 0, 100);
    this.pushTicker(
      'positive',
      `「${s.name}」完成第 ${s.trainCount} 次特訓${overCap ? '（已越天賦上限）' : ''}（$${cashCost.toLocaleString()}${cpCost > 0 ? ` + ${cpCost} CP` : ''}），能力提升！`
    );
    return true;
  }

  launchCampaign(campaignId: string): boolean {
    const def = MARKETING_CAMPAIGNS.find((m) => m.id === campaignId);
    if (!def || this.cash < def.cost) return false;
    if (this.gameMode !== 'sandbox' && this.fame < (def.minFame ?? 0)) return false;
    if (this.activeCampaigns.some((c) => c.id === campaignId)) return false;
    this.cash -= def.cost;
    this.todayAdSpent += def.cost;
    this.activeCampaigns.push({ id: campaignId, daysLeft: def.durationDays });
    this.pushTicker('positive', `宣傳企劃「${def.name}」正式啟動！（持續 ${def.durationDays} 天）`);
    // VIP-oriented PR campaign also has high chance to draw a Mystery Critic soon!
    if (def.vipBoost >= 0.45 && this.dayPhase === 'OPEN') {
      this.summonMysteryCritic();
    }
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

  setAutoRestockMode(mode: AutoRestockMode): number {
    if (mode === 'SMART_FORECAST' && !this.canUseSmartForecast()) {
      this.pushTicker('warning', '「智慧補貨」將於 2★ 名店解鎖（沙盒模式免限制）');
      return -1;
    }
    this.operations.autoRestockMode = mode;
    if (mode === 'SMART_FORECAST') {
      return this.runSmartMiddayRestock();
    }
    return 0;
  }

  /**
   * Relocate ALL kitchen equipment (stoves, ovens, fridges, sinks, prep tables, dishwashers, pass counters)
   * together as a tidy, walkable commercial kitchen into any unlocked plot & move the kitchen tile floor zone!
   */
  relocateKitchenToPlot(plotId: PlotId): { ok: boolean; movedCount: number; reason?: string } {
    if (!this.unlockedPlots.includes(plotId)) {
      return { ok: false, movedCount: 0, reason: '請先解鎖該擴建地塊！' };
    }
    const plot = PLOT_BY_ID[plotId];
    if (!plot) return { ok: false, movedCount: 0, reason: '未知地塊' };

    const KITCHEN_TYPES: ReadonlySet<FurnitureType> = new Set([
      'kitchen_stove',
      'kitchen_oven',
      'kitchen_fridge',
      'kitchen_sink',
      'kitchen_prep_table',
      'kitchen_dishwasher',
      'kitchen_pass',
    ]);

    const kitchenItems = this.furniture.filter((f) => KITCHEN_TYPES.has(f.type));
    const nonKitchen = this.furniture.filter((f) => !KITCHEN_TYPES.has(f.type));

    // Define preferred kitchen zone bounds per plot so chefs get a neat back-row + front-pass layout
    const zone =
      plotId === 'main'
        ? { x0: 9, x1: 14, z0: 6, z1: 12, backWall: 'east' as const }
        : plotId === 'east_wing'
          ? { x0: 15, x1: 20, z0: 1, z1: 11, backWall: 'east' as const }
          : plotId === 'north_wing'
            ? { x0: 1, x1: 13, z0: -6, z1: -1, backWall: 'north' as const }
            : { x0: 14, x1: 20, z0: -6, z1: -1, backWall: 'north' as const };

    // Sort equipment: heavy cookline against back wall first, pass counters / prep tables along dining-facing edge!
    const backEquip = kitchenItems.filter((f) => f.type !== 'kitchen_pass' && f.type !== 'kitchen_prep_table');
    const frontEquip = kitchenItems.filter((f) => f.type === 'kitchen_pass' || f.type === 'kitchen_prep_table');
    const ordered = [...backEquip, ...frontEquip];

    const simulated: PlacedFurniture[] = nonKitchen.map((f) => ({ ...f }));
    const placements: Array<{ item: PlacedFurniture; tx: number; tz: number; rot: 0 | 1 | 2 | 3 }> = [];

    const tryFindSlot = (
      item: PlacedFurniture,
      isFront: boolean
    ): { tx: number; tz: number; rot: 0 | 1 | 2 | 3 } | null => {
      const preferredRots: Array<0 | 1 | 2 | 3> =
        zone.backWall === 'north' ? [0, 2, 1, 3] : [3, 1, 0, 2];

      // Build ordered scan coordinates inside the chosen kitchen zone first, then full plot fallback
      const scanBounds = [zone, { x0: plot.x0, x1: plot.x1, z0: plot.z0, z1: plot.z1 }];
      for (const b of scanBounds) {
        const xs: number[] = [];
        const zs: number[] = [];
        if (zone.backWall === 'north') {
          for (let z = isFront ? b.z1 - 1 : b.z0; isFront ? z >= b.z0 : z < b.z1; z += isFront ? -1 : 1) zs.push(z);
          for (let x = b.x0; x < b.x1; x++) xs.push(x);
        } else {
          for (let x = isFront ? b.x0 : b.x1 - 1; isFront ? x < b.x1 : x >= b.x0; x += isFront ? 1 : -1) xs.push(x);
          for (let z = b.z0; z < b.z1; z++) zs.push(z);
        }

        for (const rot of preferredRots) {
          for (const z of zs) {
            for (const x of xs) {
              // Leave a 1-tile walkable aisle between back cookline and front pass counter when possible
              const check = canPlaceFurniture(
                simulated,
                item.type,
                item.width,
                item.depth,
                x,
                z,
                rot,
                undefined,
                this.unlockedPlots
              );
              if (check.valid) {
                return { tx: x, tz: z, rot };
              }
            }
          }
        }
      }
      return null;
    };

    for (const item of ordered) {
      const isFront = item.type === 'kitchen_pass' || item.type === 'kitchen_prep_table';
      const slot = tryFindSlot(item, isFront);
      if (!slot) {
        return {
          ok: false,
          movedCount: 0,
          reason: `「${plot.name}」目前擺放太多物件，請先清出空間再搬遷廚房！`,
        };
      }
      const placed: PlacedFurniture = { ...item, tileX: slot.tx, tileZ: slot.tz, rotation: slot.rot };
      simulated.push(placed);
      placements.push({ item, tx: slot.tx, tz: slot.tz, rot: slot.rot });
    }

    // Commit all placements atomically!
    for (const p of placements) {
      p.item.tileX = p.tx;
      p.item.tileZ = p.tz;
      p.item.rotation = p.rot;
    }
    this.kitchenPlotId = plotId;

    // Move chefs smoothly into their new kitchen station and reset stale paths
    const newStove = this.furniture.find((f) => f.type === 'kitchen_stove' || f.type === 'kitchen_oven');
    const blocked = buildBlockedGrid(this.furniture, undefined, this.unlockedPlots);
    for (const s of this.staff) {
      if (!s.hired) continue;
      s.path = [];
      if (s.role === 'chef' && newStove) {
        const adj = findFurnitureSideTile(newStove, 'front', blocked);
        if (adj) {
          const wPos = tileToWorld(adj.tx, adj.tz);
          s.x = wPos.x;
          s.z = wPos.z;
        }
      }
    }

    this.rebuildDecorAndSynergies(true);
    this.recheckPathWarning();
    this.pendingEvents.push({ type: 'build_change' });
    this.pushTicker('positive', `🍳 已將整組廚房（${placements.length} 件設備）遷移至「${plot.name}」！`);
    return { ok: true, movedCount: placements.length };
  }

  placeFurniture(type: FurnitureType, tileX: number, tileZ: number, rotation: 0 | 1 | 2 | 3): { ok: boolean; reason?: string } {
    const def = FURNITURE_BY_TYPE[type];
    if (!def) return { ok: false, reason: '未知物件' };
    if (def.metaUnlockId && this.gameMode !== 'sandbox' && !this.metaUnlockedRewardIds.includes(def.metaUnlockId)) {
      return { ok: false, reason: `需先於「${def.metaUnlockStageName ?? '指定關卡'}」達成 3★` };
    }
    if (def.craftPointCost && this.gameMode !== 'sandbox' && !this.unlockedBlueprints.includes(type)) {
      return { ok: false, reason: `需先於「🎁 工坊」以 ${def.craftPointCost} 傢俬點解鎖藍圖` };
    }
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
    this.rebuildDecorAndSynergies(true);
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
              m.seatY = s.seatY;
              m.dishY = s.dishY;
              m.seatStyle = s.seatStyle;
            }
          });
        }
      }
    }
    this.rebuildDecorAndSynergies(true);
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
    this.rebuildDecorAndSynergies(true);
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
    this.rebuildDecorAndSynergies(true);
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
    return Math.round(
      chefs.reduce((a, c) => a + getEffectiveStaffStats(c, this.ownedEquipment).technique, 0) / chefs.length
    );
  }

  getAvgStaffMorale(): number {
    const hired = this.staff.filter((s) => s.hired);
    if (hired.length === 0) return 0;
    return Math.round(hired.reduce((a, c) => a + c.morale, 0) / hired.length);
  }

  getActiveMysteryCritic(): ActiveMysteryCritic | null {
    const p = this.customers.find(
      (c) => c.isVip && c.state !== 'PASS_BY' && c.state !== 'LEAVING' && c.state !== 'LEAVE_ANGRY'
    );
    if (!p) return null;
    const org = p.mysteryOrgId ? MYSTERY_ORGANIZATIONS[p.mysteryOrgId] : MYSTERY_ORGANIZATIONS.michelin;
    return {
      partyId: p.id,
      orgId: org.id,
      orgName: org.name,
      badge: org.badge,
      inspectorTitle: org.inspectorTitle,
      x: p.x,
      z: p.z,
      state: p.state,
    };
  }

  getSnapshot(initialized: boolean): HudSnapshot {
    const scenario = this.getScenario();
    const decor = calcDecorMetrics(
      this.furniture,
      this.surfaces,
      this.operations,
      this.floorDirt,
      this.restroomDirt,
      this.unlockedAppealThemes,
      scenario,
      this.synergyTotals
    );
    const kitchen = calcKitchenCapabilities(this.furniture, this.unlockedAppealThemes);
    const avgEval = this.getAverageEvaluation();
    const lowStockCount = this.dishes.filter(
      (d) => d.enabled && d.researched && d.remainingStock > 0 && d.remainingStock <= Math.max(3, Math.ceil(d.prepStock * 0.25))
    ).length;
    const soldOutCount = this.dishes.filter((d) => d.enabled && d.researched && d.remainingStock === 0).length;
    const seatedCount = this.customers
      .filter((p) => p.assignedTableId && p.state !== 'LEAVING' && p.state !== 'LEAVE_ANGRY')
      .reduce((s, p) => s + p.size, 0);
    const activeChefsCooking = this.staff.filter((s) => s.hired && s.role === 'chef' && s.state === 'COOKING').length;
    const lastMonthProfit = this.ledgerHistory.slice(0, 28).reduce((s, l) => s + l.netProfit, 0);
    const lastMonthRevenue = this.ledgerHistory.slice(0, 28).reduce((s, l) => s + l.totalRevenue, 0);

    const activeCritic = this.getActiveMysteryCritic();
    if (!activeCritic && this.prioritizeMysteryCritic) {
      this.prioritizeMysteryCritic = false;
    }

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
      starScore: this.getStarScore(),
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
      kitchenPlotId: this.kitchenPlotId,
      difficulty: this.difficulty,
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
      activeMysteryCritic: activeCritic,
      prioritizeMysteryCritic: this.prioritizeMysteryCritic,
      mysteryCriticsPassed: this.mysteryCriticsPassed,
      kairoPoints: { ...this.kairoPoints },
      blindBoxTickets: this.blindBoxTickets,
      ownedEquipment: this.ownedEquipment.map((e) => ({ ...e })),
      ownedConsumables: { ...this.ownedConsumables },
      activeTraitIds: [...this.activeTraitIds],
      unlockedAppealThemes: [...this.unlockedAppealThemes],
      unlockedBlueprints: [...this.unlockedBlueprints],
      smartPosUnlocked: this.smartPosUnlocked,
      unlockedDishIds: [...this.unlockedDishIds],
      activeDialogue: this.pendingDialogues[0] ?? null,
      activeDayEvent: this.activeDayEvent ? { ...this.activeDayEvent } : null,
      activeStageChallenge: this.activeStageChallenge ? { ...this.activeStageChallenge } : null,
      storyMuted: this.storyMuted,
      metaUnlockedRewardIds: [...this.metaUnlockedRewardIds],
      gimmickStatusText: this.getGimmickStatusText(),
      activeSynergies: this.activeSynergies.map((c) => ({ ...c, memberFurnitureIds: [...c.memberFurnitureIds] })),
      discoveredSynergyIds: [...this.discoveredSynergyIds],
      todayLivePoints: { ...this.todayLivePoints },
      cryoPreserveDays: this.cryoPreserveDays,
      viralReelDays: this.viralReelDays,
      guaranteedCriticNextDay: this.guaranteedCriticNextDay,
      furniture: this.furniture.map((f) => ({ ...f })),
      customers: this.customers,
      kitchenOrders: this.kitchenOrders,
    };
  }

  serialize(): SerializedGameState {
    return {
      version: CURRENT_SAVE_VERSION,
      scenarioId: this.scenarioId,
      gameMode: this.gameMode,
      difficulty: this.difficulty,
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
      kitchenPlotId: this.kitchenPlotId,
      kairoPoints: { ...this.kairoPoints },
      blindBoxTickets: this.blindBoxTickets,
      ownedEquipment: this.ownedEquipment.map((e) => ({ ...e })),
      ownedConsumables: { ...this.ownedConsumables },
      activeTraitIds: [...this.activeTraitIds],
      unlockedAppealThemes: [...this.unlockedAppealThemes],
      unlockedBlueprints: [...this.unlockedBlueprints],
      smartPosUnlocked: this.smartPosUnlocked,
      unlockedDishIds: [...this.unlockedDishIds],
      triggeredStoryIds: [...this.triggeredStoryIds],
      activeStageChallenge: this.activeStageChallenge ? { ...this.activeStageChallenge } : null,
      activeDayEvent: this.activeDayEvent ? { ...this.activeDayEvent } : null,
      storyMuted: this.storyMuted,
      discoveredSynergyIds: [...this.discoveredSynergyIds],
      cryoPreserveDays: this.cryoPreserveDays,
      viralReelDays: this.viralReelDays,
      guaranteedCriticNextDay: this.guaranteedCriticNextDay,
      mysteryCriticsPassed: this.mysteryCriticsPassed,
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

  deserialize(rawInput: SerializedGameState): void {
    const data = migrateSaveState(rawInput);
    this.scenarioId = data.scenarioId;
    this.gameMode = data.gameMode;
    this.difficulty = data.difficulty ?? 'normal';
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
    this.kitchenPlotId = data.kitchenPlotId ?? 'main';
    this.kairoPoints = data.kairoPoints ? { ...data.kairoPoints } : { culinary: 26, appeal: 20, craft: 18 };
    this.blindBoxTickets = data.blindBoxTickets ?? 2;
    const seenEqUids = new Set<string>();
    this.ownedEquipment = data.ownedEquipment
      ? data.ownedEquipment.map((e) => {
          let nextUid = e.uid;
          if (seenEqUids.has(nextUid)) {
            nextUid = uid('eq');
            seenEqUids.add(nextUid);
            return { ...e, uid: nextUid, equippedByStaffId: null };
          }
          seenEqUids.add(nextUid);
          return { ...e };
        })
      : [];
    this.ownedConsumables = data.ownedConsumables ? { ...data.ownedConsumables } : {};
    this.activeTraitIds = data.activeTraitIds ? [...data.activeTraitIds] : [];
    this.unlockedAppealThemes = data.unlockedAppealThemes ? [...data.unlockedAppealThemes] : [];
    this.unlockedBlueprints = data.unlockedBlueprints ? [...data.unlockedBlueprints] : [];
    this.smartPosUnlocked = Boolean(data.smartPosUnlocked);
    this.unlockedDishIds = data.unlockedDishIds ? [...data.unlockedDishIds] : [];
    const meta = loadMetaUnlocks();
    this.metaUnlockedRewardIds = [...meta.unlockedRewardIds];
    if (this.metaUnlockedRewardIds.includes('meta_ny_piano') && !this.unlockedBlueprints.includes('decor_grand_piano')) {
      this.unlockedBlueprints.push('decor_grand_piano');
    }
    if (this.metaUnlockedRewardIds.includes('meta_ginza_sushi_counter') && !this.unlockedBlueprints.includes('decor_sushi_bar')) {
      this.unlockedBlueprints.push('decor_sushi_bar');
    }
    if (this.metaUnlockedRewardIds.includes('meta_tokyo_demiglace') && !this.unlockedDishIds.includes('meta_demiglace_signature')) {
      this.unlockedDishIds.push('meta_demiglace_signature');
    }
    this.triggeredStoryIds = data.triggeredStoryIds ? [...data.triggeredStoryIds] : [];
    this.activeStageChallenge = data.activeStageChallenge ? { ...data.activeStageChallenge } : null;
    this.activeDayEvent = data.activeDayEvent ? { ...data.activeDayEvent } : null;
    this.storyMuted = Boolean(data.storyMuted);
    this.pendingDialogues = [];
    if (this.activeDayEvent) {
      this.activeEventBanner = this.activeDayEvent.banner;
      this.activeEventDaysLeft = this.activeDayEvent.daysLeft;
      this.marketPriceIndex = this.activeDayEvent.marketPriceIndex ?? 1.0;
    } else {
      this.activeEventBanner = null;
      this.activeEventDaysLeft = 0;
      this.marketPriceIndex = 1.0;
    }
    this.mysteryCriticsPassed = data.mysteryCriticsPassed ?? 0;
    this.surfaces = data.surfaces;
    this.operations = data.operations;
    // Merge any newly added catalog dishes (e.g. Japanese & Chef Research dishes) into older saves!
    const existingById = new Map(
      data.dishes.map((d) => [
        d.id,
        {
          ...d,
          dishLevel: d.dishLevel ?? 1,
          researched: d.researched ?? !d.isResearchDish,
        },
      ])
    );
    const scenario = this.getScenario();
    this.dishes = DISH_CATALOG.map((cat) => {
      const saved = existingById.get(cat.id);
      if (saved) return { ...cat, ...saved };
      return {
        ...cat,
        enabled: false,
        price: Math.round((cat.baseFairPrice * scenario.priceToleranceMult) / 5) * 5,
        prepStock: 0,
        remainingStock: 0,
        qualityTier: 3,
        portionLevel: 3,
        richness: cat.defaultRichness,
        oiliness: cat.defaultOiliness,
        spice: cat.defaultSpice,
        configuredCookTime: cat.idealCookTime,
        dishLevel: 1,
        researched: !cat.isResearchDish,
        masteryXp: 0,
        soldToday: 0,
        revenueToday: 0,
        lowStockWarned: false,
        soldOutWarned: false,
        totalSoldAllTime: 0,
      };
    });
    this.staff = data.staff.map((s) => ({
      ...s,
      archetype: inferStaffArchetype(s),
      traits: normalizeStaffTraits(s.traits, s.role),
      equippedToolUid: s.equippedToolUid ?? null,
      equippedAttireUid: s.equippedAttireUid ?? null,
      nationality: s.nationality ?? 'HK',
      rarity: s.rarity ?? 'common',
      trainCount: s.trainCount ?? 0,
    }));
    this.furniture = data.furniture;
    this.discoveredSynergyIds = Array.isArray(data.discoveredSynergyIds) ? [...data.discoveredSynergyIds] : [];
    this.cryoPreserveDays = typeof data.cryoPreserveDays === 'number' ? Math.max(0, data.cryoPreserveDays) : 0;
    this.viralReelDays = typeof data.viralReelDays === 'number' ? Math.max(0, data.viralReelDays) : 0;
    this.guaranteedCriticNextDay = Boolean(data.guaranteedCriticNextDay);
    this.pendingPopups = [];
    this.todayLivePoints = { culinary: 0, appeal: 0, craft: 0 };
    this.lastLivePopupMins = { cp: -99, ap: -99, fp: -99 };
    this.rebuildDecorAndSynergies(false);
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
