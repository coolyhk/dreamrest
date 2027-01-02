import type { ShowcaseArtKey } from '../art/showcaseAssets';

export type ScenarioId = 'tokyo' | 'newyork' | 'paris' | 'hongkong' | 'kyoto_jp';
export type NationalityCode = 'US' | 'UK' | 'JP' | 'CN' | 'HK' | 'FR';
export type StarterLayoutTemplate = 'tokyo_cozy' | 'hk_narrow' | 'ny_bistro' | 'paris_salon' | 'ginza_counter';
export type GameMode = 'standard' | 'sandbox';
export type DifficultyLevel = 'casual' | 'normal' | 'hard' | 'master';
export type SimSpeed = 0 | 1 | 2 | 4;
export type DayPhase = 'PRE_OPEN' | 'OPEN' | 'CLOSING_DRAIN' | 'DAILY_SETTLEMENT';
export type WeatherType = 'SUNNY' | 'CLOUDY' | 'RAIN';

export type DishCategory =
  | 'SOUP_SALAD'
  | 'PASTA_RICE'
  | 'GRILL_FRIED'
  | 'JAPANESE'
  | 'DESSERT'
  | 'DRINK'
  | 'ALCOHOL'
  | 'DREAM';

export interface StageGimmickRules {
  repeatRegularEntryBonus?: number;
  patienceDrainMult?: number;
  eatDurationMult?: number;
  chatDurationMult?: number;
  expressServiceMaxMins?: number;
  expressTipBonus?: number;
  tipMult?: number;
  groupSizeWeightBoost?: number;
  cleanlinessPenaltyThreshold?: number;
  cleanlinessEvalPenalty?: number;
  artDressEvalBonus?: number;
  artDressPriceToleranceBonus?: number;
  artDressMinPaintings?: number;
  spoilagePenaltyMult?: number;
  itamaeHarmonyAtmoMult?: number;
  itamaeHarmonyTasteBonus?: number;
}

export interface StageGimmickDef {
  id: string;
  title: string;
  shortDesc: string;
  rules: StageGimmickRules;
}

export interface StageMetaRewardDef {
  id: string;
  type: 'dish' | 'painting' | 'furniture';
  targetId: string;
  label: string;
  icon: string;
  description: string;
}

export interface StoryChoiceEffect {
  cashDelta?: number;
  fameDelta?: number;
  moraleDelta?: number;
  cpDelta?: number;
  apDelta?: number;
  fpDelta?: number;
  ticketDelta?: number;
  eventModifierId?: string;
  durationDays?: number;
  summonCritic?: boolean;
  tickerMsg?: string;
}

export interface StoryChoiceDef {
  id: string;
  label: string;
  hint: string;
  tone?: 'gold' | 'emerald' | 'neutral';
  requireCash?: number;
  effect: StoryChoiceEffect;
}

export interface StoryDialogueNode {
  id: string;
  kind: 'story' | 'random_event';
  scenarioId?: ScenarioId;
  trigger?: 'opening' | 'star_1_5' | 'star_2' | 'star_3';
  speakerName: string;
  speakerRole: string;
  portraitKey: string;
  title: string;
  lines: string[];
  badge?: string;
  choices?: StoryChoiceDef[];
  autoEffect?: StoryChoiceEffect;
}

export interface ActiveDayEventState {
  id: string;
  title: string;
  banner: string;
  daysLeft: number;
  severity: TickerSeverity;
  marketPriceIndex?: number;
  trafficMult?: number;
  soupHotDemandMult?: number;
  drinkDemandBonus?: number;
  cookSpeedMult?: number;
  priceToleranceDelta?: number;
  touristWeightMult?: number;
  patienceDrainMult?: number;
  spendMult?: number;
}

export interface StageChallengeProgress {
  id: string;
  label: string;
  completed: boolean;
}

export interface MetaUnlockProgress {
  clearedStageIds: ScenarioId[];
  unlockedRewardIds: string[];
}

export interface ScenarioConfig {
  id: ScenarioId;
  flagCode: 'JP' | 'US' | 'FR' | 'HK';
  countryName: string;
  district: string;
  defaultName: string;
  difficulty: 1 | 2 | 3;
  tagline: string;
  startingCash: number;
  monthlyRent: number;
  baseFootTraffic: number;
  idealLuxury: number;
  idealTrendiness: number;
  priceToleranceMult: number;
  weekendBoost: number;
  weekdayBoost: number;
  floorStyle: FloorStyle;
  wallStyle: WallStyle;
  tableclothStyle: TableclothStyle;
  trafficBar: number;
  spendBar: number;
  rentBar: number;
  cuisineTheme?: 'western' | 'japanese';
  hourlyTrafficCurve?: Record<number, number>;
  gimmick: StageGimmickDef;
  starterDishIds: string[];
  starterLayoutTemplate: StarterLayoutTemplate;
  featuredFurnitureTags?: FurnitureType[];
  metaReward: StageMetaRewardDef;
}

export interface DishCatalogEntry {
  id: string;
  name: string;
  enName: string;
  category: DishCategory;
  unlockStar: number;
  baseIngredientCost: number;
  baseFairPrice: number;
  idealCookTime: number;
  pairedAlcoholId?: string;
  perishable: boolean;
  baseAppeal: number;
  defaultRichness: 1 | 2 | 3 | 4 | 5;
  defaultOiliness: 1 | 2 | 3 | 4 | 5;
  defaultSpice: 1 | 2 | 3 | 4 | 5;
  starterEnabled: boolean;
  starterStock: number;
  cuisine?: 'western' | 'japanese' | 'fusion';
  isResearchDish?: boolean;
  researchCostCp?: number;
  unlockCostCp?: number;
  requiredChefSpecialty?: DishCategory;
  researchHint?: string;
  metaUnlockId?: string;
  metaUnlockStageName?: string;
}

export interface DishState extends DishCatalogEntry {
  enabled: boolean;
  price: number;
  prepStock: number;
  remainingStock: number;
  qualityTier: 1 | 2 | 3 | 4 | 5;
  portionLevel: 1 | 2 | 3 | 4 | 5;
  richness: 1 | 2 | 3 | 4 | 5;
  oiliness: 1 | 2 | 3 | 4 | 5;
  spice: 1 | 2 | 3 | 4 | 5;
  configuredCookTime: number;
  dishLevel: number; // 1..5 upgraded via Kairosoft Culinary Points
  researched: boolean; // true for standard dishes & unlocked Chef-invented recipes
  masteryXp: number;
  soldToday: number;
  revenueToday: number;
  lowStockWarned: boolean;
  soldOutWarned: boolean;
  totalSoldAllTime: number;
}

export type StaffRole = 'chef' | 'waiter';
export type StaffRarity = 'common' | 'rare' | 'legendary';
export type StaffArchetype = 'rookie' | 'specialist' | 'veteran' | 'quirky';
export type StaffTraitPolarity = 'positive' | 'negative';
export type EquipmentSlot = 'tool' | 'attire';
export type ItemRarity = 'R' | 'SR' | 'SSR';

export interface StaffTraitEffects {
  grillTasteBonus?: number;
  grillCookTimeMult?: number;
  jpTasteBonus?: number;
  westernDreamTasteBonus?: number;
  wasteReduction?: number;
  cookSpeedBonus?: number;
  jpGrillCookSpeedBonus?: number;
  staminaDrainDelta?: number;
  tasteBonus?: number;
  noNegativeVariance?: boolean;
  stabilityBonus?: number;
  walkSpeedBonus?: number;
  carrySpeedBonus?: number;
  serviceScoreBonus?: number;
  tipBonus?: number;
  checkoutDurationMult?: number;
  zeroBillingDelay?: boolean;
  cleanSpeedBonus?: number;
  trainGainMult?: number;
  xpGainMult?: number;
  drinkUpsellBonus?: number;
  germaphobeCleanThreshold?: number;
  germaphobeMoralePenalty?: number;
  vipEvalBonus?: number;
  wageDemandMult?: number;
  wageDemandMoralePenalty?: number;
  butterfingersChance?: number;
  butterfingersDelayMins?: number;
  butterfingersStabilitySafe?: number;
  negateButterfingers?: boolean;
  shyDutyPenalty?: number;
  slowStarterBeforeHour?: number;
  slowStarterEarlyDelta?: number;
  slowStarterDinnerHour?: number;
  slowStarterDinnerDelta?: number;
  orderDurationMult?: number;
  drinkDessertSpeedBonus?: number;
  bonusApChance?: number;
  patienceRestoreBonus?: number;
  grillStabilityBonus?: number;
}

export interface StaffTraitDef {
  id: string;
  name: string;
  polarity: StaffTraitPolarity;
  roleScope: 'chef' | 'waiter' | 'any';
  summary: string;
  effects: StaffTraitEffects;
}

export interface EquipmentDef {
  id: string;
  name: string;
  slot: EquipmentSlot;
  rarity: ItemRarity;
  roleHint: 'chef' | 'waiter' | 'any';
  icon: string;
  description: string;
  statBonus: Partial<StaffStats>;
  perkLabel?: string;
  perkEffect?: StaffTraitEffects;
}

export interface OwnedEquipment {
  uid: string;
  defId: string;
  equippedByStaffId: string | null;
}

export interface ConsumableDef {
  id: string;
  name: string;
  rarity: ItemRarity;
  icon: string;
  description: string;
  target: 'staff' | 'all_staff' | 'restaurant';
  statDelta?: Partial<StaffStats>;
  staminaRestore?: number;
  moraleRestore?: number;
  cleanAll?: boolean;
  summonCritic?: boolean;
  talentCapDelta?: number;
  cryoPreserveDays?: number;
  viralReelDays?: number;
  craftCost?: { cash?: number; ap?: number; fp?: number; cp?: number };
}

export interface RestaurantTraitDef {
  id: string;
  name: string;
  rarity: ItemRarity;
  icon: string;
  description: string;
  trafficMult?: number;
  tipBonus?: number;
  speedBonus?: number;
  costReduction?: number;
  patienceSave?: number;
  tasteBonus?: number;
}

export type MysteryOrgId = 'michelin' | 'black_pearl' | 'gault_millau' | 'tabelog' | 'openrice';

export interface MysteryOrgDef {
  id: MysteryOrgId;
  name: string;
  badge: string;
  inspectorTitle: string;
  arrivalMessage: string;
  minEvalForPass: number;
  cashReward: number;
  fameReward: number;
  cpReward: number;
  apReward: number;
  fpReward: number;
  ticketReward: number;
}

export interface ActiveMysteryCritic {
  partyId: string;
  orgId: MysteryOrgId;
  orgName: string;
  badge: string;
  inspectorTitle: string;
  x: number;
  z: number;
  state: CustomerState;
}

export interface KairoPoints {
  culinary: number; // 廚研點 (dish upgrade & chef invention)
  appeal: number;   // 外觀點 (limited interior/facade appeal themes)
  craft: number;    // 傢俬點 (limited exclusive furniture blueprints)
}

export interface AppealThemeDef {
  id: string;
  name: string;
  icon: string;
  costAp: number;
  description: string;
  popularityBonus: number;
  luxuryBonus: number;
  atmosphereBonus: number;
  applyFloor?: FloorStyle;
  applyWall?: WallStyle;
  applyCloth?: TableclothStyle;
}

export interface BlindBoxReward {
  rarity: ItemRarity;
  kind: 'equipment' | 'consumable' | 'trait' | 'points';
  title: string;
  subtitle: string;
  icon: string;
  itemId?: string;
}

export interface WaiterDuties {
  host: boolean;
  cashier: boolean;
  serve: boolean;
  clean: boolean;
}

export interface StaffStats {
  mobility: number;
  technique: number;
  stability: number;
  passion: number;
  flair: number;
  observation: number;
  charm: number;
  endurance: number;
  learning: number;
  talent: number;
}

export type StaffActionState =
  | 'IDLE'
  | 'WALKING'
  | 'GREETING'
  | 'TAKING_ORDER'
  | 'COOKING'
  | 'PICKING_UP'
  | 'SERVING'
  | 'CASHIERING'
  | 'BUSING'
  | 'CLEANING_RESTROOM';

export interface StaffCatalogEntry {
  id: string;
  name: string;
  role: StaffRole;
  avatarId: ShowcaseArtKey;
  portraitId?: string;
  nationality?: NationalityCode;
  rarity?: StaffRarity;
  archetype?: StaffArchetype;
  spriteVariant: string;
  bio: string;
  unlockStar: number;
  dailyWage: number;
  signingFee: number;
  traits: string[];
  stats: StaffStats;
  specialtyCategory?: DishCategory;
  weakCategory?: DishCategory;
  starterHired?: boolean;
}

export interface StaffMember extends StaffCatalogEntry {
  hired: boolean;
  stamina: number;
  morale: number;
  xp: number;
  level: number;
  duties: WaiterDuties;
  badgeColor: string;
  equippedToolUid: string | null;
  equippedAttireUid: string | null;
  state: StaffActionState;
  x: number;
  z: number;
  facing: { x: number; z: number };
  path: Array<{ tx: number; tz: number }>;
  carryDishId: string | null;
  carryOrderId: string | null;
  assignedTaskId: string | null;
  taskTimer: number;
  taskDuration: number;
  targetX: number;
  targetZ: number;
  lastRaiseDay: number;
  trainCount?: number;
}

export type CustomerArchetypeId =
  | 'STUDENT'
  | 'OFFICE_WORKER'
  | 'COUPLE'
  | 'FAMILY'
  | 'SENIOR'
  | 'TOURIST_GROUP'
  | 'WEALTHY_DINER'
  | 'FOOD_CRITIC_VIP';

export interface CustomerArchetype {
  id: CustomerArchetypeId;
  name: string;
  spriteKeys: string[];
  partySizes: Array<{ size: number; weight: number }>;
  targetSpendPerPerson: number;
  patienceScale: number;
  eatMin: number;
  chatMin: number;
  idealLuxury: number;
  idealTrendiness: number;
  prefRichness: number;
  prefOiliness: number;
  prefSpice: number;
  prefPortion: number;
  drinkProb: number;
  alcoholProb: number;
  dessertProb: number;
  ratingWeight: number;
  maxQueueTolerance: number;
  preferredCategories: DishCategory[];
}

export type CustomerState =
  | 'PASS_BY'
  | 'APPROACH_DOOR'
  | 'WAIT_FOR_HOST'
  | 'WALK_TO_SEAT'
  | 'SEATED_DECIDING'
  | 'WAIT_FOR_WAITER_ORDER'
  | 'ORDERED_WAIT_FOOD'
  | 'EATING'
  | 'POST_MEAL_CHAT'
  | 'USE_RESTROOM'
  | 'GO_TO_REGISTER'
  | 'WAIT_AT_REGISTER'
  | 'PAYING'
  | 'LEAVING'
  | 'LEAVE_ANGRY';

export interface OrderedItem {
  dishId: string;
  orderId: string;
  pricePaid: number;
  tasteScore: number;
  ready: boolean;
  served: boolean;
  cookedByChefId?: string;
}

export interface CustomerEntity {
  id: string;
  partyId: string;
  seatIndex: number;
  spriteKey: string;
  x: number;
  z: number;
  facing: { x: number; z: number };
  isSitting: boolean;
  isEating: boolean;
  eatProgress: number;
  dishId: string | null;
  seatY?: number;
  dishY?: number;
  seatStyle?: 'chair' | 'stool' | 'tatami' | 'booth';
}

export interface CustomerParty {
  id: string;
  archetypeId: CustomerArchetypeId;
  size: number;
  members: CustomerEntity[];
  state: CustomerState;
  stateTimer: number;
  x: number;
  z: number;
  facing: { x: number; z: number };
  path: Array<{ tx: number; tz: number }>;
  assignedTableId: string | null;
  patience: number;
  maxPatience: number;
  minPatienceRatio: number;
  orders: OrderedItem[];
  billTotal: number;
  tipAmount: number;
  thoughtText: string | null;
  reaction: 'heart' | 'star' | 'sparkle' | 'anger' | 'sweat' | null;
  reactionTimer: number;
  bubbleDishId: string | null;
  entryEvaluated: boolean;
  waiterAssignedId: string | null;
  sawDirtyTable: boolean;
  sawDirtyRestroom: boolean;
  waiterCharmSample: number;
  waiterExhaustedSample: boolean;
  soldOutHit: boolean;
  pairedDrinkBonus: boolean;
  dreamDishOrdered: boolean;
  visitedRestroom: boolean;
  isVip: boolean;
  mysteryOrgId: MysteryOrgId | null;
  nationality: NationalityCode;
  portraitId: string;
  streetDir: 1 | -1;
  waiterServiceBonus?: number;
  waiterTipBonus?: number;
  staffVipBonus?: number;
  orderedAtMins?: number;
  expressServed?: boolean;
}

export interface KitchenOrder {
  id: string;
  partyId: string;
  tableId: string;
  dishId: string;
  pricePaid: number;
  memberIndex: number;
  status: 'QUEUED' | 'COOKING' | 'READY_ON_PASS' | 'PICKED_UP' | 'SERVED';
  chefId: string | null;
  waiterId: string | null;
  cookProgress: number;
  cookDuration: number;
  passWaitMins: number;
  tasteScore: number;
}

export type PlotId = 'main' | 'east_wing' | 'north_wing' | 'northeast_wing';

export interface PlotDef {
  id: PlotId;
  name: string;
  subtitle: string;
  description: string;
  x0: number;
  x1: number; // exclusive
  z0: number;
  z1: number; // exclusive
  cost: number;
  requiresAny?: PlotId[];
}

export type FurnitureType =
  | 'table_2'
  | 'table_4'
  | 'table_6'
  | 'table_luxury'
  | 'table_marble_2'
  | 'table_booth_4'
  | 'table_tatami_4'
  | 'table_royal_6'
  | 'table_teppan_4'
  | 'booth_sofa_4'
  | 'marble_bistro_2'
  | 'hinoki_sushi_counter'
  | 'shoji_private_booth'
  | 'register'
  | 'kitchen_stove'
  | 'kitchen_oven'
  | 'kitchen_fridge'
  | 'kitchen_sink'
  | 'kitchen_prep_table'
  | 'kitchen_dishwasher'
  | 'kitchen_pass'
  | 'espresso_machine'
  | 'brick_pizza_oven'
  | 'pastry_showcase'
  | 'wine_cellar_rack'
  | 'wine_bar'
  | 'restroom'
  | 'plant_boxwood'
  | 'lamp_floor'
  | 'painting_easel'
  | 'painting_starry_night'
  | 'painting_mona_lisa'
  | 'painting_pearl_earring'
  | 'painting_water_lilies'
  | 'painting_great_wave'
  | 'painting_sunflowers'
  | 'painting_louvre_masterpiece'
  | 'art_the_scream'
  | 'art_vangogh_bedroom'
  | 'art_persistence_memory'
  | 'art_the_kiss'
  | 'art_nighthawks'
  | 'art_cafe_terrace'
  | 'art_birth_of_venus'
  | 'art_creation_of_adam'
  | 'art_qingming_scroll'
  | 'art_night_watch'
  | 'art_grande_jatte'
  | 'art_arnolfini_portrait'
  | 'statue_antique'
  | 'jukebox'
  | 'vintage_jukebox'
  | 'neon_hk_sign'
  | 'paper_lantern_stand'
  | 'koi_aquarium'
  | 'chandelier'
  | 'staff_coffee_machine'
  | 'waiting_bench'
  | 'umbrella_stand'
  | 'menu_chalkboard'
  | 'host_podium'
  | 'coat_rack_stand'
  | 'trash_bin'
  | 'dessert_vending'
  | 'ac_tower'
  | 'aquarium_display'
  | 'decor_sakura_tree'
  | 'decor_koi_pond'
  | 'decor_grand_piano'
  | 'decor_fountain'
  | 'decor_golden_cat'
  | 'decor_wine_cellar'
  | 'decor_sushi_bar'
  | 'decor_imperial_chandelier'
  | 'decor_hk_neon_sign'
  | 'cctv'
  | 'sprinkler';

export type FloorStyle = 'terrazzo' | 'checker' | 'parquet' | 'tatami_hinoki';
export type WallStyle = 'brick_walnut' | 'paris_cream' | 'timber_warm' | 'kyoto_shoji';
export type TableclothStyle = 'peach' | 'ivory' | 'burgundy';

export interface FurnitureCatalogEntry {
  type: FurnitureType;
  name: string;
  category: 'tables' | 'kitchen' | 'service' | 'decor' | 'art';
  width: number;
  depth: number;
  seats: number;
  cost: number;
  sellRefundRatio: number;
  luxury: number;
  trendiness: number;
  atmosphere: number;
  auraRadius: number;
  burnerSlots: number;
  description: string;
  functionTag?: string;
  popularityBonus?: number;
  unlockStar: number;
  essential?: boolean;
  craftPointCost?: number; // Kairosoft Craft Points to unlock limited blueprint!
  metaUnlockId?: string;
  metaUnlockStageName?: string;
}

export interface PlacedFurniture {
  id: string;
  type: FurnitureType;
  tileX: number;
  tileZ: number;
  rotation: 0 | 1 | 2 | 3;
  width: number;
  depth: number;
  seats: number;
  occupiedByPartyId: string | null;
  isDirty: boolean;
  durability: number;
  luxury: number;
  trendiness: number;
  atmosphere: number;
  auraRadius: number;
  burnerSlots: number;
  cost: number;
}

export interface KitchenCapabilities {
  burnerSlots: number;
  ovenCount: number;
  ovenTasteBonus: number;
  ovenSpeedMult: number;
  fridgeCount: number;
  spoilageReduction: number; // 0..0.85
  freshnessTasteBonus: number;
  sinkCount: number;
  dishwasherCount: number;
  busSpeedMult: number;
  dirtReduction: number; // 0..0.75
  hygieneBonus: number;
  prepTableCount: number;
  cookSpeedMult: number;
  staminaSaveMult: number;
  barCount: number;
  drinkOrderBonus: number;
  tipMult: number;
  patienceSaveMult: number;
  passCount: number;
  passHoldBonusMins: number;
  registerCount: number;
  checkoutSpeedMult: number;
  // Masterpiece art gallery & Two Point amenities
  paintingCount: number;
  uniquePaintingCount: number;
  artPopularityBonus: number; // 0..45 popularity / traffic & entry boost
  artVipBoost: number; // 0..0.35
  coffeeMachineCount: number;
  staffRecoveryBonus: number;
  waitingBenchCount: number;
  queuePatienceSaveMult: number; // 0.55..1.0
  queueCapacityBonus: number;
  trashBinCount: number;
  acTowerCount: number;
  vendingCount: number;
  vendingBonusPerParty: number;
  aquariumCount: number;
  jukeboxCount: number;
  totalPopularityBonus: number;
  // Phase 6C specialty kitchen & service facilities
  espressoMachineCount: number;
  brickOvenCount: number;
  pastryShowcaseCount: number;
  wineRackCount: number;
  umbrellaStandCount: number;
  chalkboardCount: number;
  hostPodiumCount: number;
  coatRackCount: number;
  lanternCount: number;
  koiAquariumCount: number;
  dessertOrderBonus: number;
  dessertSpoilageReduction: number;
  hostSpeedMult: number;
  hostVipBonus: number;
  rainDirtNegated: boolean;
  chalkboardEntryBonus: number;
  drinkDessertSpeedMult: number;
  drinkDessertTasteBonus: number;
  brickOvenTasteBonus: number;
  nightTrafficBonus: number;
}

export interface SurfaceTheme {
  floorStyle: FloorStyle;
  wallStyle: WallStyle;
  tableclothStyle: TableclothStyle;
}

export type AutoRestockMode = 'MANUAL' | 'REPEAT_YESTERDAY' | 'SMART_FORECAST';
export type BgmStyle = 'AUTO' | 'MORNING' | 'DAYTIME' | 'EVENING';
export type UniformStyle = 'apron' | 'vest' | 'butler';

export interface OperationsConfig {
  openHour: number;
  closeHour: number;
  acTemp: 'OFF' | 'NORMAL' | 'COMFORT';
  bgmStyle: BgmStyle;
  uniformStyle: UniformStyle;
  autoRestockMode: AutoRestockMode;
  acceptingGuests: boolean;
  restroomCleanInterval: 30 | 60 | 120;
}

export interface MarketingCampaignDef {
  id: string;
  name: string;
  description: string;
  cost: number;
  durationDays: number;
  entryBonus: number;
  trafficMult: number;
  dailyFameGain: number;
  vipBoost: number;
  minFame?: number;
  targetTags: string[];
}

export interface ActiveCampaign {
  id: string;
  daysLeft: number;
}

export type TickerSeverity = 'info' | 'positive' | 'warning' | 'critical' | 'vip';

export interface TickerEvent {
  id: string;
  timestamp: string;
  severity: TickerSeverity;
  message: string;
  focusTarget?: { type: 'customer' | 'staff' | 'table' | 'world'; id?: string; x?: number; z?: number };
  quickAction?: { label: string; panel: 'menu' | 'inventory' | 'staff' | 'marketing' | 'finance' | 'settings'; filterId?: string };
}

export interface DailyLedger {
  dayIndex: number;
  year: number;
  month: number;
  dayOfMonth: number;
  weekday: number;
  foodSales: number;
  drinkSales: number;
  tips: number;
  totalRevenue: number;
  ingredientCost: number;
  wasteCost: number;
  staffWages: number;
  rent: number;
  utilities: number;
  adCost: number;
  cleaningCost: number;
  repairCost: number;
  totalExpenses: number;
  netProfit: number;
  guestsServed: number;
  guestsLostAngry: number;
  avgEvaluation: number;
  starRatingBefore: number;
  starRatingAfter: number;
  magazineRank: number;
  topDishId: string | null;
  topDishCount: number;
  tipForTomorrow: string;
  grade: 'GREAT' | 'GOOD' | 'WARN';
  dishBreakdown: Array<{ dishId: string; name: string; count: number; revenue: number; profit: number }>;
  liveKairoPoints?: KairoPoints;
  settlementKairoPoints?: KairoPoints;
}

export type FloatingPopupKind = 'cp' | 'ap' | 'fp' | 'cash' | 'combo';

export interface FloatingPopupEvent {
  x: number;
  z: number;
  text: string;
  kind: FloatingPopupKind;
  value: number;
}

export type SynergyComboId =
  | 'golden_triangle'
  | 'sakura_tatami'
  | 'gallery_salon'
  | 'window_date'
  | 'jazz_lounge'
  | 'express_lane'
  | 'lucky_foyer'
  | 'fresh_washroom'
  | 'prep_workflow'
  | 'artisan_cafe'
  | 'hearth_bistro'
  | 'sommelier_cellar'
  | 'edomae_itamae'
  | 'zen_private_suite'
  | 'retro_diner_booth'
  | 'hk_neon_noodle'
  | 'parisian_terrace'
  | 'warm_hospitality'
  | 'vip_reception'
  | 'aquatic_tranquility';

export interface SynergyComboBonus {
  cookSpeedBonus?: number;
  atmosphereMult?: number;
  atmosphereFlatBonus?: number;
  tipBonus?: number;
  luxuryBonus?: number;
  trendinessBonus?: number;
  vipEvalBonus?: number;
  patienceSave?: number;
  queuePatienceSave?: number;
  drinkOrderBonus?: number;
  dessertOrderBonus?: number;
  checkoutServeSpeedBonus?: number;
  entryProbBonus?: number;
  restroomDirtReduction?: number;
  kitchenCleanBonus?: number;
  drinkDessertPriceTolBonus?: number;
  fairPriceTolBonus?: number;
  grillTasteBonus?: number;
  jpTasteBonus?: number;
  postMealHappyBonus?: number;
  eveningTrafficBonus?: number;
  turnoverSpeedBonus?: number;
  hostSpeedBonus?: number;
}

export interface SynergyComboDef {
  id: SynergyComboId;
  name: string;
  icon: string;
  effectLabel: string;
  hint: string;
  bonus: SynergyComboBonus;
}

export interface ActiveSynergyCombo {
  id: SynergyComboId;
  name: string;
  icon: string;
  effectLabel: string;
  memberFurnitureIds: string[];
  bonus: SynergyComboBonus;
}

export interface SynergyTotals {
  cookSpeedBonus: number;
  atmosphereMult: number;
  atmosphereFlatBonus: number;
  tipBonus: number;
  luxuryBonus: number;
  trendinessBonus: number;
  vipEvalBonus: number;
  patienceSave: number;
  queuePatienceSave: number;
  drinkOrderBonus: number;
  dessertOrderBonus: number;
  checkoutServeSpeedBonus: number;
  entryProbBonus: number;
  restroomDirtReduction: number;
  kitchenCleanBonus: number;
  drinkDessertPriceTolBonus: number;
  fairPriceTolBonus: number;
  grillTasteBonus: number;
  jpTasteBonus: number;
  postMealHappyBonus: number;
  eveningTrafficBonus: number;
  turnoverSpeedBonus: number;
  hostSpeedBonus: number;
  synergyTableIds: Set<string>;
}

export interface DecorMetrics {
  luxury: number;
  trendiness: number;
  atmosphere: number;
  cleanliness: number;
  seats: number;
  burnerSlots: number;
}

export type GraphicsPreset = 'low' | 'medium' | 'high' | 'ultra';
export type AntialiasMode = 'off' | 'fxaa' | 'msaa' | 'msaa_smaa';

export interface GraphicsSettings {
  qualityPreset: GraphicsPreset;
  resolutionScale: number; // 0.75 | 1.0 | 1.25 | 1.5 | 2.0
  antialiasMode: AntialiasMode;
  realisticMaterials: boolean;
  showFps: boolean;
  tiltShiftEnabled: boolean;
  tiltShiftStrength: number;
  bloomEnabled: boolean;
  bloomIntensity: number;
  shadowQuality: 'low' | 'medium' | 'high' | 'ultra';
  colorGrade: 'classic_warm' | 'paris_dusk' | 'tokyo_neon' | 'daylight';
  cameraQuarterTurn: 0 | 1 | 2 | 3;
}

export interface ControlSettings {
  invertPanX: boolean;
  invertPanY: boolean;
  invertRotate: boolean;
  panSensitivity: number; // 0.5..2.0
  zoomSensitivity: number; // 0.5..2.0
}

export type SimEventType =
  | 'door_enter'
  | 'order_placed'
  | 'cook_start'
  | 'cook_ready'
  | 'dish_served'
  | 'eat_bite'
  | 'payment'
  | 'customer_happy'
  | 'customer_impatient'
  | 'customer_angry'
  | 'vip_arrival'
  | 'low_stock'
  | 'sold_out'
  | 'star_upgrade'
  | 'day_open'
  | 'day_close'
  | 'build_change'
  | 'floating_popup'
  | 'particle_burst';

export interface SimEvent {
  type: SimEventType;
  x?: number;
  z?: number;
  text?: string;
  tone?: 'gold' | 'emerald' | 'coral' | 'ivory';
  burst?: 'star' | 'heart' | 'coin' | 'anger';
  amount?: number;
  dishId?: string;
  star?: number;
}

export interface SelectedEntityInfo {
  type: 'customer' | 'staff' | 'furniture';
  id: string;
}

export interface HudSnapshot {
  initialized: boolean;
  scenarioId: ScenarioId;
  gameMode: GameMode;
  restaurantName: string;
  district: string;
  flagCode: 'JP' | 'US' | 'FR' | 'HK';
  dayPhase: DayPhase;
  year: number;
  month: number;
  dayOfMonth: number;
  weekday: number;
  dayIndex: number;
  clockMinutes: number;
  weather: WeatherType;
  tomorrowWeather: WeatherType;
  speed: SimSpeed;
  cash: number;
  loanBalance: number;
  todayGuests: number;
  todayRevenue: number;
  todayFoodSales: number;
  todayDrinkSales: number;
  todayTips: number;
  todayIngredientSpent: number;
  todayGuestsLost: number;
  seatedCount: number;
  maxSeats: number;
  activeChefsCooking: number;
  starRating: number;
  starScore: number;
  avgEvaluation: number;
  fame: number;
  magazineRank: number;
  cumulativeGuests: number;
  rolling28Guests: number;
  lastMonthRevenue: number;
  lastMonthProfit: number;
  floorDirt: number;
  restroomDirt: number;
  decor: DecorMetrics;
  kitchen: KitchenCapabilities;
  unlockedPlots: PlotId[];
  kitchenPlotId: PlotId;
  difficulty: DifficultyLevel;
  surfaces: SurfaceTheme;
  operations: OperationsConfig;
  dishes: DishState[];
  staff: StaffMember[];
  activeCampaigns: ActiveCampaign[];
  ticker: TickerEvent[];
  ledgerHistory: DailyLedger[];
  latestLedger: DailyLedger | null;
  lowStockCount: number;
  soldOutCount: number;
  hasPathWarning: boolean;
  pathWarningText: string | null;
  activeMarketPriceIndex: number;
  activeEventBanner: string | null;
  activeMysteryCritic: ActiveMysteryCritic | null;
  prioritizeMysteryCritic: boolean;
  mysteryCriticsPassed: number;
  kairoPoints: KairoPoints;
  blindBoxTickets: number;
  ownedEquipment: OwnedEquipment[];
  ownedConsumables: Record<string, number>;
  activeTraitIds: string[];
  unlockedAppealThemes: string[];
  unlockedBlueprints: FurnitureType[];
  smartPosUnlocked: boolean;
  unlockedDishIds: string[];
  activeDialogue: StoryDialogueNode | null;
  activeDayEvent: ActiveDayEventState | null;
  activeStageChallenge: StageChallengeProgress | null;
  storyMuted: boolean;
  metaUnlockedRewardIds: string[];
  gimmickStatusText: string | null;
  activeSynergies: ActiveSynergyCombo[];
  discoveredSynergyIds: SynergyComboId[];
  todayLivePoints: KairoPoints;
  cryoPreserveDays: number;
  viralReelDays: number;
  guaranteedCriticNextDay: boolean;
  furniture: PlacedFurniture[];
  customers: CustomerParty[];
  kitchenOrders: KitchenOrder[];
}

export interface SaveSlotMeta {
  slotId: string;
  fileName: string;
  restaurantName: string;
  scenarioId: ScenarioId;
  flagCode: 'JP' | 'US' | 'FR' | 'HK';
  year: number;
  month: number;
  dayOfMonth: number;
  cash: number;
  starRating: number;
  savedAt: string;
}

export interface SerializedGameState {
  version: number;
  scenarioId: ScenarioId;
  gameMode: GameMode;
  difficulty?: DifficultyLevel;
  restaurantName: string;
  year: number;
  month: number;
  dayOfMonth: number;
  weekday: number;
  dayIndex: number;
  clockMinutes: number;
  dayPhase: DayPhase;
  weather: WeatherType;
  tomorrowWeather: WeatherType;
  cash: number;
  loanBalance: number;
  starRating: number;
  fame: number;
  magazineRank: number;
  cumulativeGuests: number;
  evalHistory: number[];
  floorDirt: number;
  restroomDirt: number;
  unlockedPlots?: PlotId[];
  kitchenPlotId?: PlotId;
  kairoPoints?: KairoPoints;
  blindBoxTickets?: number;
  ownedEquipment?: OwnedEquipment[];
  ownedConsumables?: Record<string, number>;
  activeTraitIds?: string[];
  unlockedAppealThemes?: string[];
  unlockedBlueprints?: FurnitureType[];
  smartPosUnlocked?: boolean;
  unlockedDishIds?: string[];
  mysteryCriticsPassed?: number;
  triggeredStoryIds?: string[];
  activeStageChallenge?: StageChallengeProgress | null;
  activeDayEvent?: ActiveDayEventState | null;
  storyMuted?: boolean;
  discoveredSynergyIds?: SynergyComboId[];
  cryoPreserveDays?: number;
  viralReelDays?: number;
  guaranteedCriticNextDay?: boolean;
  surfaces: SurfaceTheme;
  operations: OperationsConfig;
  dishes: DishState[];
  staff: StaffMember[];
  furniture: PlacedFurniture[];
  activeCampaigns: ActiveCampaign[];
  ledgerHistory: DailyLedger[];
  ticker: TickerEvent[];
  yesterdaySoldMap: Record<string, number>;
  recentSalesHistory: Array<Record<string, number>>;
}
