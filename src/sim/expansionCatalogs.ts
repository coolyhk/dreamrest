import type {
  AppealThemeDef,
  ConsumableDef,
  DishCategory,
  EquipmentDef,
  MysteryOrgDef,
  MysteryOrgId,
  NationalityCode,
  RestaurantTraitDef,
  StaffArchetype,
  StaffMember,
  StaffRarity,
  StaffTraitDef,
} from './types';
import type { ShowcaseArtKey } from '../art/showcaseAssets';

export const NATIONALITY_META: Record<NationalityCode, { label: string; flag: string }> = {
  US: { label: '美國', flag: '🇺🇸' },
  UK: { label: '英國', flag: '🇬🇧' },
  JP: { label: '日本', flag: '🇯🇵' },
  CN: { label: '中國', flag: '🇨🇳' },
  HK: { label: '香港', flag: '🇭🇰' },
  FR: { label: '法國', flag: '🇫🇷' },
};

export const ALL_NATIONALITIES: ReadonlyArray<NationalityCode> = ['US', 'UK', 'JP', 'CN', 'HK', 'FR'];

// --- 1. Staff Equipment Catalog ---
export const EQUIPMENT_CATALOG: EquipmentDef[] = [
  {
    id: 'eq_damascus_knife',
    name: '大馬士革主廚刀',
    slot: 'tool',
    rarity: 'SR',
    roleHint: 'chef',
    icon: '🔪',
    description: '手工鍛造波紋鋼主廚刀：廚藝 +14、穩定 +8。',
    statBonus: { technique: 14, stability: 8 },
    perkLabel: '和食/燒烤出餐 +25% · 體力消耗 +12%',
    perkEffect: { jpGrillCookSpeedBonus: 0.25, staminaDrainDelta: 0.12 },
  },
  {
    id: 'eq_yanagiba_blade',
    name: '堺打柳刃刺身刀',
    slot: 'tool',
    rarity: 'SSR',
    roleHint: 'chef',
    icon: '⚔️',
    description: '日本職人工坊名刀：廚藝 +20、創意 +12、熱情 +8！',
    statBonus: { technique: 20, flair: 12, passion: 8 },
    perkLabel: '和食/刺身美味 +15 · 食評家評價 +8',
    perkEffect: { jpTasteBonus: 15, vipEvalBonus: 8 },
  },
  {
    id: 'eq_truffle_shaver',
    name: '黃金松露刨刀',
    slot: 'tool',
    rarity: 'SSR',
    roleHint: 'chef',
    icon: '✨',
    description: '頂級法餐必備：廚藝 +16、創意 +18、魅力 +6！',
    statBonus: { technique: 16, flair: 18, charm: 6 },
    perkLabel: '西式主菜/夢幻料理美味 +10 · 食評家 +10',
    perkEffect: { westernDreamTasteBonus: 10, vipEvalBonus: 10 },
  },
  {
    id: 'eq_silver_tray',
    name: '法式純銀托盤',
    slot: 'tool',
    rarity: 'SR',
    roleHint: 'waiter',
    icon: '🍽️',
    description: '輕巧防滑純銀托盤：機動 +14、魅力 +12。',
    statBonus: { mobility: 14, charm: 12 },
    perkLabel: '端盤移速 +15% · 小費 +10%',
    perkEffect: { carrySpeedBonus: 0.15, tipBonus: 0.1 },
  },
  {
    id: 'eq_kyoto_teapot',
    name: '京都漆器金箔茶壺',
    slot: 'tool',
    rarity: 'SR',
    roleHint: 'waiter',
    icon: '🫖',
    description: '優雅茶道禮儀加持：魅力 +16、觀察 +10。',
    statBonus: { charm: 16, observation: 10 },
    perkLabel: '酒水推銷 +18% · 服務評價 +8',
    perkEffect: { drinkUpsellBonus: 0.18, serviceScoreBonus: 8 },
  },
  {
    id: 'eq_brass_stopwatch',
    name: '瑞士黃銅懷錶',
    slot: 'tool',
    rarity: 'R',
    roleHint: 'any',
    icon: '⏱️',
    description: '精準掌握出餐節奏：機動 +10、穩定 +10。',
    statBonus: { mobility: 10, stability: 10 },
    perkLabel: '出餐速度 +8% · 收銀耗時 -15%',
    perkEffect: { cookSpeedBonus: 0.08, checkoutDurationMult: 0.85 },
  },
  {
    id: 'eq_golden_toque',
    name: '三星黃金主廚高帽',
    slot: 'attire',
    rarity: 'SSR',
    roleHint: 'chef',
    icon: '👨‍🍳',
    description: '傳奇主廚榮譽象徵：廚藝 +15、熱情 +15、穩定 +12！',
    statBonus: { technique: 15, passion: 15, stability: 12 },
    perkLabel: '全料理美味 +8 · 消除低品質波動',
    perkEffect: { tasteBonus: 8, noNegativeVariance: true },
  },
  {
    id: 'eq_italian_loafers',
    name: '意式氣墊防滑皮鞋',
    slot: 'attire',
    rarity: 'SR',
    roleHint: 'any',
    icon: '👞',
    description: '滿場飛奔不累腳：機動 +16、耐力 +14。',
    statBonus: { mobility: 16, endurance: 14 },
    perkLabel: '移動速度 +18% · 免疫「偶爾手滑」失誤',
    perkEffect: { walkSpeedBonus: 0.18, negateButterfingers: true },
  },
  {
    id: 'eq_michelin_apron',
    name: '名廚刺繡亞麻圍裙',
    slot: 'attire',
    rarity: 'R',
    roleHint: 'any',
    icon: '🎽',
    description: '俐落體面工作服：魅力 +10、學習 +12、耐力 +8。',
    statBonus: { charm: 10, learning: 12, endurance: 8 },
    perkLabel: '經驗獲取 +25% · 體力消耗 -12%',
    perkEffect: { xpGainMult: 0.25, staminaDrainDelta: -0.12 },
  },
  {
    id: 'eq_silk_bowtie',
    name: '皇室酒紅絲綢領結',
    slot: 'attire',
    rarity: 'SR',
    roleHint: 'waiter',
    icon: '🎀',
    description: '貴賓最愛極致儀態：魅力 +18、觀察 +10！',
    statBonus: { charm: 18, observation: 10 },
    perkLabel: '服務評價 +10 · 小費 +12% · 食評家 +6',
    perkEffect: { serviceScoreBonus: 10, tipBonus: 0.12, vipEvalBonus: 6 },
  },
  // --- Phase 6C: +12 Perked Equipment (6 Tools + 6 Attires -> Total 22: 12 Tools + 10 Attires) ---
  {
    id: 'eq_cast_iron_skillet',
    name: '鑄鐵平底鍋',
    slot: 'tool',
    rarity: 'R',
    roleHint: 'chef',
    icon: '🍳',
    description: '厚實蓄熱手工鑄鐵鍋：穩定 +12、廚藝 +6。',
    statBonus: { stability: 12, technique: 6 },
    perkLabel: '燒烤/煎煮穩定度額外 +14',
    perkEffect: { grillStabilityBonus: 14 },
  },
  {
    id: 'eq_copper_saucepan',
    name: '銅製醬汁鍋',
    slot: 'tool',
    rarity: 'SR',
    roleHint: 'chef',
    icon: '🥘',
    description: '巴黎廚房紅銅導熱醬汁鍋：廚藝 +14、創意 +10。',
    statBonus: { technique: 14, flair: 10 },
    perkLabel: '西式主菜與夢幻料理美味 +12',
    perkEffect: { westernDreamTasteBonus: 12 },
  },
  {
    id: 'eq_wireless_pda',
    name: '無線點餐 PDA',
    slot: 'tool',
    rarity: 'SR',
    roleHint: 'waiter',
    icon: '📱',
    description: '即時同步廚房的高效點單終端：機動 +12、觀察 +14。',
    statBonus: { mobility: 12, observation: 14 },
    perkLabel: '桌邊點餐耗時 -35%',
    perkEffect: { orderDurationMult: 0.65 },
  },
  {
    id: 'eq_sommelier_opener',
    name: '侍酒師開瓶器',
    slot: 'tool',
    rarity: 'SR',
    roleHint: 'waiter',
    icon: '🍾',
    description: '法國拉吉奧勒手工海馬刀：魅力 +14、觀察 +12。',
    statBonus: { charm: 14, observation: 12 },
    perkLabel: '酒水點單推銷 +20% · 小費 +8%',
    perkEffect: { drinkUpsellBonus: 0.2, tipBonus: 0.08 },
  },
  {
    id: 'eq_honyaki_yanagiba',
    name: '國寶級本燒柳刃',
    slot: 'tool',
    rarity: 'SSR',
    roleHint: 'chef',
    icon: '🗡️',
    description: '水本燒絕世刺身名刀：廚藝 +22、穩定 +12、熱情 +10！',
    statBonus: { technique: 22, stability: 12, passion: 10 },
    perkLabel: '和食/壽司美味 +18 · 食評家評價 +10',
    perkEffect: { jpTasteBonus: 18, vipEvalBonus: 10 },
  },
  {
    id: 'eq_gold_portafilter',
    name: '黃金雙柄濃縮濾杯',
    slot: 'tool',
    rarity: 'SSR',
    roleHint: 'chef',
    icon: '☕',
    description: '殿堂級拉花金柄濾杯：創意 +18、機動 +14、魅力 +8！',
    statBonus: { flair: 18, mobility: 14, charm: 8 },
    perkLabel: '飲品/甜點出餐 +30% · 出餐機率 +1 AP',
    perkEffect: { drinkDessertSpeedBonus: 0.3, bonusApChance: 0.28 },
  },
  {
    id: 'eq_nonslip_clogs',
    name: '防滑膠底工作鞋',
    slot: 'attire',
    rarity: 'R',
    roleHint: 'any',
    icon: '👟',
    description: '廚房與大廳通用止滑氣墊鞋：機動 +10、耐力 +8。',
    statBonus: { mobility: 10, endurance: 8 },
    perkLabel: '移動速度 +8% · 免疫「偶爾手滑」',
    perkEffect: { walkSpeedBonus: 0.08, negateButterfingers: true },
  },
  {
    id: 'eq_linen_chef_coat',
    name: '透氣亞麻廚師服',
    slot: 'attire',
    rarity: 'SR',
    roleHint: 'chef',
    icon: '🥼',
    description: '比利時涼感純亞麻雙排扣廚服：耐力 +16、穩定 +10。',
    statBonus: { endurance: 16, stability: 10 },
    perkLabel: '工作體力消耗 -22%',
    perkEffect: { staminaDrainDelta: -0.22 },
  },
  {
    id: 'eq_french_silk_vest',
    name: '法式絲質領結背心',
    slot: 'attire',
    rarity: 'SR',
    roleHint: 'waiter',
    icon: '🦺',
    description: '巴黎左岸手工真絲侍者馬甲：魅力 +14、機動 +10。',
    statBonus: { charm: 14, mobility: 10 },
    perkLabel: '小費收益 +12% · 服務評價 +6',
    perkEffect: { tipBonus: 0.12, serviceScoreBonus: 6 },
  },
  {
    id: 'eq_indigo_samue',
    name: '職人藍染作務衣',
    slot: 'attire',
    rarity: 'SR',
    roleHint: 'chef',
    icon: '👘',
    description: '京都天然藍染板前工作服：耐力 +14、廚藝 +10、熱情 +8。',
    statBonus: { endurance: 14, technique: 10, passion: 8 },
    perkLabel: '和食美味 +10 · 食材報廢 -8%',
    perkEffect: { jpTasteBonus: 10, wasteReduction: 0.08 },
  },
  {
    id: 'eq_michelin_chef_robe',
    name: '米芝蓮三星刺繡主廚袍',
    slot: 'attire',
    rarity: 'SSR',
    roleHint: 'chef',
    icon: '👑',
    description: '最高殿堂三星金線刺繡主廚袍：廚藝 +18、創意 +14、穩定 +12！',
    statBonus: { technique: 18, flair: 14, stability: 12 },
    perkLabel: '全料理美味 +12 · VIP/食評家 +12',
    perkEffect: { tasteBonus: 12, vipEvalBonus: 12 },
  },
  {
    id: 'eq_butler_tailcoat',
    name: '頂級管家訂製燕尾服',
    slot: 'attire',
    rarity: 'SSR',
    roleHint: 'waiter',
    icon: '🤵',
    description: '薩維爾街全手工禮賓燕尾服：魅力 +18、觀察 +14、機動 +10！',
    statBonus: { charm: 18, observation: 14, mobility: 10 },
    perkLabel: '服務評價 +15 · 點餐/上菜額外安撫耐心 +10',
    perkEffect: { serviceScoreBonus: 15, patienceRestoreBonus: 10 },
  },
];

export const EQUIPMENT_BY_ID: Record<string, EquipmentDef> = Object.fromEntries(
  EQUIPMENT_CATALOG.map((e) => [e.id, e])
);

// --- 2. Blind Box & Workshop Consumables (12 items: 5 Core + 7 Tactical) ---
export const CONSUMABLE_CATALOG: ConsumableDef[] = [
  {
    id: 'book_culinary',
    name: '特級廚藝秘笈',
    rarity: 'SR',
    icon: '📕',
    description: '指定員工永久「廚藝 +7、創意 +5」！',
    target: 'staff',
    statDelta: { technique: 7, flair: 5 },
  },
  {
    id: 'book_service',
    name: '五星禮賓教本',
    rarity: 'SR',
    icon: '📘',
    description: '指定員工永久「魅力 +7、觀察 +6」！',
    target: 'staff',
    statDelta: { charm: 7, observation: 6 },
  },
  {
    id: 'book_speed',
    name: '凌波微步動線指南',
    rarity: 'R',
    icon: '📗',
    description: '指定員工永久「機動 +7、耐力 +6」！',
    target: 'staff',
    statDelta: { mobility: 7, endurance: 6 },
  },
  {
    id: 'elixir_team_energy',
    name: '極品藍山提神特飲',
    rarity: 'R',
    icon: '⚡',
    description: '全體在職員工瞬間恢復 100% 體力並士氣 +20！',
    target: 'all_staff',
    staminaRestore: 100,
    moraleRestore: 20,
  },
  {
    id: 'book_master_scroll',
    name: '米芝蓮宗師手稿',
    rarity: 'SSR',
    icon: '📜',
    description: '傳奇秘傳！指定員工全核心屬性（廚藝/機動/魅力/穩定）各永久 +6！',
    target: 'staff',
    statDelta: { technique: 6, mobility: 6, charm: 6, stability: 6, flair: 6 },
  },
  // --- Phase 6C: +7 Tactical Consumables (Blind Box + Workshop Crafting) ---
  {
    id: 'cons_artisan_espresso',
    name: '特濃手沖咖啡',
    rarity: 'R',
    icon: '☕',
    description: '全體在職員工立即恢復 +50 體力，應付午晚市尖峰必備！',
    target: 'all_staff',
    staminaRestore: 50,
    craftCost: { cash: 1200, ap: 4 },
  },
  {
    id: 'cons_deep_clean_kit',
    name: '高壓蒸氣清潔組',
    rarity: 'R',
    icon: '🧼',
    description: '立即將全店地板與化妝室清潔度恢復至 100%，並清除所有髒桌！',
    target: 'restaurant',
    cleanAll: true,
    craftCost: { cash: 1400, fp: 4 },
  },
  {
    id: 'cons_vip_invite',
    name: '神祕食客邀請函',
    rarity: 'SR',
    icon: '💌',
    description: '保證今日（營業中）或下一個營業日必有權威神祕食客蒞臨暗訪！',
    target: 'restaurant',
    summonCritic: true,
    craftCost: { cash: 3200, ap: 10 },
  },
  {
    id: 'cons_talent_scroll',
    name: '名師點撥秘卷',
    rarity: 'SSR',
    icon: '🎓',
    description: '指定員工永久突破瓶頸，「天賦上限 (Talent)」+8（最高 99）！',
    target: 'staff',
    talentCapDelta: 8,
    craftCost: { cash: 5500, cp: 14 },
  },
  {
    id: 'cons_cryo_pack',
    name: '極速鎖鮮劑',
    rarity: 'R',
    icon: '❄️',
    description: '鎖鮮防護 1 天：今晚打烊所有生鮮食材報廢率降為 0%（全數保鮮留至明日）！',
    target: 'restaurant',
    cryoPreserveDays: 1,
    craftCost: { cash: 1600, fp: 5 },
  },
  {
    id: 'cons_viral_reel',
    name: '爆紅短片推流券',
    rarity: 'SR',
    icon: '📲',
    description: '連續 2 天引爆社群熱潮：街道客流 +35% 且餐廳流行度 +12%！',
    target: 'restaurant',
    viralReelDays: 2,
    craftCost: { cash: 3600, ap: 12 },
  },
  {
    id: 'cons_morale_feast',
    name: '慶功員工聚餐券',
    rarity: 'R',
    icon: '🍻',
    description: '舉辦熱鬧慶功宴！全體在職員工士氣立即 +25！',
    target: 'all_staff',
    moraleRestore: 25,
    craftCost: { cash: 1800, fp: 5 },
  },
];

export const CONSUMABLE_BY_ID: Record<string, ConsumableDef> = Object.fromEntries(
  CONSUMABLE_CATALOG.map((c) => [c.id, c])
);

// --- 3. Permanent Restaurant Traits (From Blind Boxes!) ---
export const TRAIT_CATALOG: RestaurantTraitDef[] = [
  {
    id: 'trait_aroma_street',
    name: '招牌香氣滿街飄',
    rarity: 'SR',
    icon: '🌬️',
    description: '永久強化：街道客流量 +14%，吸引更多食客聞香而至！',
    trafficMult: 0.14,
  },
  {
    id: 'trait_michelin_aura',
    name: '名店口碑小費效應',
    rarity: 'SSR',
    icon: '💎',
    description: '永久強化：全店顧客小費收益 +18%，名流特別滿意！',
    tipBonus: 0.18,
  },
  {
    id: 'trait_golden_workflow',
    name: '黃金動線排班術',
    rarity: 'SR',
    icon: '🏃',
    description: '永久強化：全體服務生移速與效率 +12%！',
    speedBonus: 0.12,
  },
  {
    id: 'trait_direct_farm',
    name: '產地直送採購約',
    rarity: 'SR',
    icon: '🥬',
    description: '永久強化：所有食材進貨成本永久 -10%！',
    costReduction: 0.1,
  },
  {
    id: 'trait_jazz_acoustics',
    name: '黑膠聲學療癒空間',
    rarity: 'R',
    icon: '🎷',
    description: '永久強化：全場顧客候位及等餐耐心消耗 -12%！',
    patienceSave: 0.12,
  },
  {
    id: 'trait_wok_hei',
    name: '職人火候秘傳',
    rarity: 'SSR',
    icon: '🔥',
    description: '永久強化：全店每道現做料理美味評分永久 +6！',
    tasteBonus: 6,
  },
];

export const TRAIT_BY_ID: Record<string, RestaurantTraitDef> = Object.fromEntries(
  TRAIT_CATALOG.map((t) => [t.id, t])
);

// --- 4. Mystery Food Critic Organizations ---
export const MYSTERY_ORGANIZATIONS: Record<MysteryOrgId, MysteryOrgDef> = {
  michelin: {
    id: 'michelin',
    name: '《米芝蓮指南》',
    badge: '🌟 米芝蓮匿名評審',
    inspectorTitle: '米芝蓮指南匿名評審員',
    arrivalMessage: '⚠️ 神秘食客現身：《米芝蓮指南》匿名評審員正低調步入餐廳！請全力呈現最完美菜色與服務！',
    minEvalForPass: 245,
    cashReward: 24000,
    fameReward: 10,
    cpReward: 22,
    apReward: 16,
    fpReward: 16,
    ticketReward: 1,
  },
  black_pearl: {
    id: 'black_pearl',
    name: '《黑珍珠餐廳指南》',
    badge: '🖤 黑珍珠品鑑官',
    inspectorTitle: '黑珍珠餐廳指南品鑑師',
    arrivalMessage: '⚠️ 神秘食客現身：《黑珍珠餐廳指南》品鑑師蒞臨暗訪！重視菜品層次與佐餐酒水！',
    minEvalForPass: 240,
    cashReward: 20000,
    fameReward: 9,
    cpReward: 26,
    apReward: 18,
    fpReward: 14,
    ticketReward: 1,
  },
  gault_millau: {
    id: 'gault_millau',
    name: '《Gault & Millau 廚師帽》',
    badge: '🎩 廚師帽評鑑主編',
    inspectorTitle: 'Gault & Millau 評鑑主編',
    arrivalMessage: '⚠️ 神秘食客現身：《Gault & Millau 廚師帽》主編前來考察主廚功力與創意料理！',
    minEvalForPass: 238,
    cashReward: 18500,
    fameReward: 8,
    cpReward: 28,
    apReward: 12,
    fpReward: 15,
    ticketReward: 1,
  },
  tabelog: {
    id: 'tabelog',
    name: '《食べログ百名店》',
    badge: '🍣 食べログ特派員',
    inspectorTitle: 'Tabelog 百名店特派食評家',
    arrivalMessage: '⚠️ 神秘食客現身：《食べログ百名店》特派食評家現身！高度重視鮮度、和食工藝與 CP 值！',
    minEvalForPass: 235,
    cashReward: 17000,
    fameReward: 9,
    cpReward: 24,
    apReward: 15,
    fpReward: 18,
    ticketReward: 1,
  },
  openrice: {
    id: 'openrice',
    name: '《OpenRice 殿堂食評》',
    badge: '🏆 OpenRice 殿堂食家',
    inspectorTitle: '香港殿堂級秘密食評家',
    arrivalMessage: '⚠️ 神秘食客現身：《OpenRice 殿堂食評》人氣食家暗訪試菜！考驗上菜效率與招牌美味！',
    minEvalForPass: 232,
    cashReward: 16000,
    fameReward: 8,
    cpReward: 18,
    apReward: 20,
    fpReward: 16,
    ticketReward: 1,
  },
};

export const MYSTERY_ORG_LIST: MysteryOrgDef[] = Object.values(MYSTERY_ORGANIZATIONS);

// --- 5. Kairosoft Appeal Point Limited Visual Themes ---
export const APPEAL_THEMES_CATALOG: AppealThemeDef[] = [
  {
    id: 'appeal_kyoto_hinoki',
    name: '限定外觀：京都檜木料亭風',
    icon: '⛩️',
    costAp: 25,
    description: '解鎖並套用限定「檜木榻榻米地板 + 障子木格牆」，永久人氣 +8、氣氛 +8！',
    popularityBonus: 8,
    luxuryBonus: 6,
    atmosphereBonus: 8,
    applyFloor: 'tatami_hinoki',
    applyWall: 'kyoto_shoji',
  },
  {
    id: 'appeal_versailles_gold',
    name: '限定外觀：凡爾賽金箔廳堂',
    icon: '👑',
    costAp: 35,
    description: '巴黎宮廷級華麗塗裝與酒紅金邊桌布，永久高級 +12、人氣 +10！',
    popularityBonus: 10,
    luxuryBonus: 12,
    atmosphereBonus: 8,
    applyFloor: 'checker',
    applyWall: 'paris_cream',
    applyCloth: 'burgundy',
  },
  {
    id: 'appeal_neon_ginza',
    name: '限定外觀：銀座星光門面改造',
    icon: '🏮',
    costAp: 30,
    description: '升級入口燈飾與暖簾光影吸引度，永久餐廳人氣 +12、氣氛 +6！',
    popularityBonus: 12,
    luxuryBonus: 5,
    atmosphereBonus: 6,
  },
  {
    id: 'appeal_michelin_carpet',
    name: '限定外觀：米芝蓮紅毯儀仗',
    icon: '✨',
    costAp: 45,
    description: '門前鋪設尊爵星光迎賓紅毯，永久人氣 +15、高級 +10、VIP 慕名而來！',
    popularityBonus: 15,
    luxuryBonus: 10,
    atmosphereBonus: 10,
  },
];

// --- 6. Random Staff Candidate Generator (Rich Combinatorial 5-Nation Names!) ---
const STAFF_SURNAMES_BY_NAT: Record<NationalityCode, string[]> = {
  US: ['史密斯', '米勒', '泰勒', '威爾遜', '克拉克', '卡特', '摩根', '貝克', '布魯克斯', '帕克', '庫珀', '哈里斯'],
  UK: ['溫莎', '貝克漢', '阿爾弗雷德', '肯辛頓', '布萊克', '休斯', '沃克', '班奈特', '哈里森', '格蘭特', '愛德華茲', '莫里斯'],
  JP: ['佐藤', '鈴木', '高橋', '渡邊', '伊藤', '中村', '小林', '加藤', '吉田', '山田', '佐佐木', '松本', '井上', '木村', '林', '清水'],
  CN: ['林', '陳', '蘇', '周', '陸', '沈', '顧', '許', '韓', '唐', '宋', '謝', '程', '葉', '杜', '姜'],
  HK: ['陳', '李', '張', '黃', '何', '梁', '鄭', '郭', '羅', '鄧', '曾', '蔡', '廖', '譚', '霍', '黎'],
  FR: ['杜邦', '馬丁', '伯納德', '莫雷爾', '羅蘭', '洛朗', '勒菲弗', '拉維爾', '吉拉德', '博杜安', '梅耶', '杜蘭'],
};

const STAFF_GIVEN_BY_NAT: Record<NationalityCode, string[]> = {
  US: ['亞歷克斯', '馬可斯', '艾蜜莉', '傑森', '克洛伊', '丹尼爾', '蘇菲亞', '萊恩', '盧卡斯', '奧利維亞', '伊森', '漢娜', '梅森', '佐伊', '諾亞', '莉莉'],
  UK: ['戈登', '奧利佛', '夏洛特', '阿瑟', '威廉', '愛麗絲', '亨利', '維多利亞', '喬治', '艾瑪', '愛德華', '克拉拉', '西奧', '露西', '塞巴斯蒂安', '格蕾絲'],
  JP: ['健太郎', '二郎', '美咲', '龍之介', '結衣', '翔太', '陽菜', '蓮', '大輔', '千尋', '拓海', '葵', '悠斗', '櫻', '晴人', '凜'],
  CN: ['志豪', '曉峰', '婉清', '文博', '曉明', '詩涵', '宇軒', '若曦', '子墨', '嘉寧', '浩然', '語桐', '明遠', '清雅', '俊傑', '思琪'],
  HK: ['家豪', '港生', '家欣', '國榮', '子朗', '嘉雯', '志偉', '芷晴', '俊軒', '樂兒', '栢豪', '心悠', '浩賢', '詠琪', '兆倫', '敏儀'],
  FR: ['路易', '尚恩', '皮埃爾', '卡蜜兒', '安托萬', '克蕾兒', '朱利安', '蘇菲', '馬克西姆', '艾瑪紐', '雨果', '瑪格麗特'],
};

const CHEF_TITLES_BY_NAT: Record<NationalityCode, string[]> = {
  US: ['主廚', '料理長', '燒烤師'],
  UK: ['主廚', '行政廚師', '爵士廚'],
  JP: ['板前', '職人', '料理長', '主廚'],
  CN: ['名廚', '主廚', '大廚'],
  HK: ['大廚', '主廚', '師傅'],
  FR: ['星廚', '主廚', '行政主廚'],
};

function pickUniqueStaffName(
  rng: () => number,
  nat: NationalityCode,
  role: 'chef' | 'waiter',
  existingNames: Set<string>
): string {
  const surnames = STAFF_SURNAMES_BY_NAT[nat];
  const givens = STAFF_GIVEN_BY_NAT[nat];
  const chefTitles = CHEF_TITLES_BY_NAT[nat];

  for (let attempt = 0; attempt < 24; attempt++) {
    const sur = surnames[Math.floor(rng() * surnames.length)];
    const giv = givens[Math.floor(rng() * givens.length)];
    let full: string;
    if (nat === 'US' || nat === 'UK' || nat === 'FR') {
      full = role === 'chef' ? `${chefTitles[Math.floor(rng() * chefTitles.length)]}・${giv}` : `${giv}・${sur}`;
      if (attempt >= 8 && role === 'chef') full = `${giv}・${sur}`;
    } else if (nat === 'JP') {
      full = role === 'chef' && attempt < 10 ? `${sur}${giv}` : `${sur} ${giv}`;
    } else {
      full = `${sur}${giv}`;
    }
    if (!existingNames.has(full)) {
      existingNames.add(full);
      return full;
    }
  }
  const fallback = `${surnames[Math.floor(rng() * surnames.length)]}${givens[Math.floor(rng() * givens.length)]}`;
  existingNames.add(fallback);
  return fallback;
}

export interface DifficultyConfig {
  id: 'casual' | 'normal' | 'hard' | 'master';
  label: string;
  shortLabel: string;
  description: string;
  startingCashMult: number;
  revenueMult: number;
  ingredientCostMult: number;
  wageMult: number;
  rentMult: number;
  patienceDrainMult: number;
  evalBonus: number;
}

export const DIFFICULTY_CONFIGS: Record<DifficultyConfig['id'], DifficultyConfig> = {
  casual: {
    id: 'casual',
    label: '休閒經營',
    shortLabel: '休閒',
    description: '充裕資金、顧客有耐性，適合輕鬆裝潢與收集菜譜。',
    startingCashMult: 1.35,
    revenueMult: 1.0,
    ingredientCostMult: 1.0,
    wageMult: 0.85,
    rentMult: 0.8,
    patienceDrainMult: 0.8,
    evalBonus: 12,
  },
  normal: {
    id: 'normal',
    label: '標準經營',
    shortLabel: '標準',
    description: '真實餐飲成本與利潤平衡，需兼顧進貨、人手與出餐節奏。',
    startingCashMult: 1.0,
    revenueMult: 0.78,
    ingredientCostMult: 1.5,
    wageMult: 1.25,
    rentMult: 1.2,
    patienceDrainMult: 1.15,
    evalBonus: -10,
  },
  hard: {
    id: 'hard',
    label: '挑戰經營',
    shortLabel: '挑戰',
    description: '高租金與挑剔食客，必須精算菜單毛利與廚房動線！',
    startingCashMult: 0.78,
    revenueMult: 0.68,
    ingredientCostMult: 1.8,
    wageMult: 1.5,
    rentMult: 1.9,
    patienceDrainMult: 1.4,
    evalBonus: -22,
  },
  master: {
    id: 'master',
    label: '地獄主廚',
    shortLabel: '地獄',
    description: '極限餐飲生存考驗：嚴苛評審、微薄毛利與瞬間翻桌壓力！',
    startingCashMult: 0.62,
    revenueMult: 0.6,
    ingredientCostMult: 2.1,
    wageMult: 1.8,
    rentMult: 2.4,
    patienceDrainMult: 1.65,
    evalBonus: -34,
  },
};

export const CHEF_AVATARS: ShowcaseArtKey[] = [
  'chef-head',
  'chef-steak',
  'chef-apprentice',
  'chef-pastry',
  'chef-saucier',
  'chef-mario',
  'chef-iga',
  'chef-anna',
  'chef-bianjichi',
  'chef-kenji',
  'chef-wing',
  'chef-colette',
  'chef-marcus',
  'chef-mei',
  'chef-henri',
];

export const WAITER_AVATARS: ShowcaseArtKey[] = [
  'waiter-star',
  'waiter-sakura',
  'waiter-bruno',
  'waiter-chihiro',
  'waiter-salvatore',
  'waiter-ajian',
  'waiter-satomi',
  'waiter-ren',
  'waiter-chloe',
  'waiter-kahei',
  'waiter-elena',
  'waiter-yumi',
  'waiter-arthur',
];

const CHEF_SPRITES = [
  'chef_a',
  'chef_b',
  'chef_c',
  'chef_pastry',
  'chef_anna',
  'chef_saucier',
  'chef_steak',
  'chef_iga',
  'chef_mario',
];

const WAITER_SPRITES = [
  'waiter_sakura',
  'waiter_satomi',
  'waiter_ajian',
  'waiter_bruno',
  'waiter_chihiro',
  'waiter_salvatore',
  'waiter_serina',
  'waiter_f',
  'waiter_m',
];

const CHEF_BIOS: string[] = [
  '曾於星級法餐廚房歷練，對火候與醬汁收汁極具天賦。',
  '擅長和洋折衷與創意擺盤，能激發嶄新限定菜單靈感！',
  '節奏明快、出餐零失誤的實力派廚師，尖峰時段最可靠。',
  '精通江戶前壽司與鐵板燒工藝，深受亞洲與歐美食客推崇。',
  '對甜點與高湯有獨特執著，客評滿意度極高。',
];

const WAITER_BIOS: string[] = [
  '精通粵英日國語四語，招呼各國貴賓游刃有餘！',
  '擁有五星飯店管家執照，微笑能瞬間安撫排隊焦躁。',
  '步伐輕快敏捷，高峰翻桌與收銀結帳速度一絕。',
  '記憶力驚人，善於推薦佐餐紅酒與清酒拉高客單價！',
];

// --- 7. Active Staff Trait & Flaw Catalog (10 Positive + 7 Two-Point Flaws; ZERO dead traits!) ---
export const STAFF_TRAIT_CATALOG: StaffTraitDef[] = [
  // Positive Traits (10)
  {
    id: 'heat_master',
    name: '火候大師',
    polarity: 'positive',
    roleScope: 'chef',
    summary: '燒烤/熱食美味 +12 · 烹飪耗時 -10%',
    effects: { grillTasteBonus: 12, grillCookTimeMult: 0.9 },
  },
  {
    id: 'jp_artisan',
    name: '和食匠心',
    polarity: 'positive',
    roleScope: 'chef',
    summary: '和食美味 +15 · 打烊食材損耗 -10%',
    effects: { jpTasteBonus: 15, wasteReduction: 0.1 },
  },
  {
    id: 'flash_knife',
    name: '疾風切配',
    polarity: 'positive',
    roleScope: 'chef',
    summary: '出餐速度 +20% · 工作體力消耗 +8%',
    effects: { cookSpeedBonus: 0.2, staminaDrainDelta: 0.08 },
  },
  {
    id: 'iron_steady',
    name: '零失誤穩定',
    polarity: 'positive',
    roleScope: 'chef',
    summary: '穩定等效 +15 · 消除負面品質波動',
    effects: { stabilityBonus: 15, noNegativeVariance: true },
  },
  {
    id: 'speed_walker',
    name: '神速步法',
    polarity: 'positive',
    roleScope: 'waiter',
    summary: '移動速度 +22%',
    effects: { walkSpeedBonus: 0.22 },
  },
  {
    id: 'smile_angel',
    name: '微笑天使',
    polarity: 'positive',
    roleScope: 'waiter',
    summary: '服務評價 +12 · 小費收益 +15%',
    effects: { serviceScoreBonus: 12, tipBonus: 0.15 },
  },
  {
    id: 'pro_cashier',
    name: '神速收銀',
    polarity: 'positive',
    roleScope: 'waiter',
    summary: '結帳耗時 -40% · 零收銀延遲',
    effects: { checkoutDurationMult: 0.6, zeroBillingDelay: true },
  },
  {
    id: 'neat_freak_pro',
    name: '閃電清潔',
    polarity: 'positive',
    roleScope: 'waiter',
    summary: '收桌與廁所清潔速度 +60%',
    effects: { cleanSpeedBonus: 0.6 },
  },
  {
    id: 'prodigy',
    name: '天賦異稟',
    polarity: 'positive',
    roleScope: 'any',
    summary: '特訓能力成長 +50% · 經驗獲取 +40%',
    effects: { trainGainMult: 0.5, xpGainMult: 0.4 },
  },
  {
    id: 'sommelier_eye',
    name: '酒水推銷',
    polarity: 'positive',
    roleScope: 'waiter',
    summary: '服務客人加點酒水機率 +22%',
    effects: { drinkUpsellBonus: 0.22 },
  },
  // Negative Flaws — Two Point Style (7)
  {
    id: 'perfectionist',
    name: '完美主義',
    polarity: 'negative',
    roleScope: 'chef',
    summary: '料理美味 +14 · 但烹飪速度 -24%',
    effects: { tasteBonus: 14, cookSpeedBonus: -0.24 },
  },
  {
    id: 'germaphobe',
    name: '重度潔癖',
    polarity: 'negative',
    roleScope: 'any',
    summary: '清潔速度 +50% · 打烊清潔度 <78 時士氣 -7',
    effects: { cleanSpeedBonus: 0.5, germaphobeCleanThreshold: 78, germaphobeMoralePenalty: -7 },
  },
  {
    id: 'prima_donna',
    name: '高傲名廚',
    polarity: 'negative',
    roleScope: 'chef',
    summary: '食評家評價 +10 · 日薪 < 行情 1.08× 每日士氣 -10',
    effects: { vipEvalBonus: 10, wageDemandMult: 1.08, wageDemandMoralePenalty: -10 },
  },
  {
    id: 'fragile_stamina',
    name: '體力薄弱',
    polarity: 'negative',
    roleScope: 'any',
    summary: '工作時體力消耗 +35%',
    effects: { staminaDrainDelta: 0.35 },
  },
  {
    id: 'butterfingers',
    name: '偶爾手滑',
    polarity: 'negative',
    roleScope: 'waiter',
    summary: '端盤移速 -10% · 送餐 6% 機率重擺 (+2.5秒，穩定≥70免疫)',
    effects: {
      carrySpeedBonus: -0.1,
      butterfingersChance: 0.06,
      butterfingersDelayMins: 5.0,
      butterfingersStabilitySafe: 70,
    },
  },
  {
    id: 'shy_greeter',
    name: '社恐內向',
    polarity: 'negative',
    roleScope: 'waiter',
    summary: '指派帶位或收銀時魅力/服務 -25%（適合專職上菜/清潔）',
    effects: { shyDutyPenalty: 0.25 },
  },
  {
    id: 'slow_starter',
    name: '慢熱型',
    polarity: 'negative',
    roleScope: 'any',
    summary: '13:00 前效率 -15% · 17:00 晚餐後效率 +15%',
    effects: {
      slowStarterBeforeHour: 13,
      slowStarterEarlyDelta: -0.15,
      slowStarterDinnerHour: 17,
      slowStarterDinnerDelta: 0.15,
    },
  },
];

export const STAFF_TRAIT_BY_ID: Record<string, StaffTraitDef> = Object.fromEntries(
  STAFF_TRAIT_CATALOG.map((t) => [t.id, t])
);

export const STAFF_ARCHETYPE_META: Record<
  StaffArchetype,
  { id: StaffArchetype; label: string; shortLabel: string; color: string; bg: string; summary: string }
> = {
  rookie: {
    id: 'rookie',
    label: '潛力白紙',
    shortLabel: '白紙',
    color: '#1e633a',
    bg: 'rgba(46, 125, 79, 0.14)',
    summary: '低日薪、高天賦與學習力，長期培育報酬率最高！',
  },
  specialist: {
    id: 'specialist',
    label: '極端偏科',
    shortLabel: '偏科',
    color: '#1d568a',
    bg: 'rgba(59, 130, 184, 0.15)',
    summary: '單項強悍但短板明顯，搭配職責勾選可發揮最大戰力！',
  },
  veteran: {
    id: 'veteran',
    label: '高薪即戰',
    shortLabel: '即戰',
    color: '#8f5a00',
    bg: 'rgba(218, 165, 32, 0.2)',
    summary: '數值紮實即刻上手，但日薪與簽約金高昂。',
  },
  quirky: {
    id: 'quirky',
    label: '怪咖專才',
    shortLabel: '怪咖',
    color: '#73389e',
    bg: 'rgba(130, 88, 210, 0.15)',
    summary: '專精領域美味/速度 +28%，弱項 -25%，並附帶鮮明個性缺點。',
  },
};

export const LEGACY_TRAIT_NAME_MAP: Record<string, string | null> = {
  // Drop legacy rarity strings
  傳奇星才: null,
  精銳好手: null,
  潛力新人: null,
  // Direct legacy names -> active trait IDs
  火候大師: 'heat_master',
  和食匠心: 'jp_artisan',
  鐵板高手: 'heat_master',
  疾風切配: 'flash_knife',
  醬汁魔術師: 'perfectionist',
  零失誤穩定: 'iron_steady',
  創意靈感: 'prodigy',
  四語接待: 'smile_angel',
  神速步法: 'speed_walker',
  微笑魅力: 'smile_angel',
  收銀達人: 'pro_cashier',
  潔癖清潔: 'germaphobe',
  酒水推銷: 'sommelier_eye',
  // Legacy STAFF_CATALOG descriptors
  穩紮穩打: 'iron_steady',
  飯麵達人: 'slow_starter',
  隱藏奇才: 'prodigy',
  學習飛快: 'prodigy',
  '高薪陷阱？': 'prima_donna',
  紙上談兵: 'perfectionist',
  甜點新星: 'prodigy',
  人氣滿點: 'smile_angel',
  義式靈魂: 'heat_master',
  高顏值擺盤: 'perfectionist',
  醬汁專家: 'iron_steady',
  極致穩定: 'iron_steady',
  牛排魔人: 'heat_master',
  鐵腕快火: 'flash_knife',
  傳說主廚: 'jp_artisan',
  神速刀工: 'flash_knife',
  職人堅持: 'iron_steady',
  微笑天使: 'smile_angel',
  活力十足: 'speed_walker',
  零失誤收銀: 'pro_cashier',
  優雅帶位: 'smile_angel',
  自戀跑腿王: 'speed_walker',
  觀察力低: 'shy_greeter',
  神速送餐: 'speed_walker',
  鋼鐵雙腿: 'neat_freak_pro',
  貴賓寵兒: 'smile_angel',
  極致禮儀: 'sommelier_eye',
  鷹眼觀察: 'germaphobe',
  全能王牌: 'smile_angel',
  星級魅力: 'sommelier_eye',
};

export function normalizeStaffTraits(
  traits: ReadonlyArray<string> | undefined,
  role: 'chef' | 'waiter'
): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of traits ?? []) {
    if (STAFF_TRAIT_BY_ID[raw]) {
      if (!seen.has(raw)) {
        seen.add(raw);
        out.push(raw);
      }
      continue;
    }
    if (Object.prototype.hasOwnProperty.call(LEGACY_TRAIT_NAME_MAP, raw)) {
      const mapped = LEGACY_TRAIT_NAME_MAP[raw];
      if (mapped && STAFF_TRAIT_BY_ID[mapped] && !seen.has(mapped)) {
        seen.add(mapped);
        out.push(mapped);
      }
    }
  }
  if (out.length === 0) {
    out.push(role === 'chef' ? 'iron_steady' : 'smile_angel');
  }
  return out;
}

export function inferStaffArchetype(
  member: Pick<StaffMember, 'archetype' | 'rarity' | 'stats' | 'traits' | 'weakCategory'>
): StaffArchetype {
  if (member.archetype && STAFF_ARCHETYPE_META[member.archetype]) {
    return member.archetype;
  }
  if (member.weakCategory) return 'quirky';
  if (member.rarity === 'legendary') return 'veteran';
  if (member.stats && member.stats.talent >= 85 && member.stats.technique < 50 && member.stats.charm < 50) {
    return 'rookie';
  }
  return 'specialist';
}

const CHEF_SPECS: DishCategory[] = ['GRILL_FRIED', 'PASTA_RICE', 'JAPANESE', 'DESSERT', 'SOUP_SALAD'];
const CHEF_POS_TRAITS = ['heat_master', 'jp_artisan', 'flash_knife', 'iron_steady'];
const CHEF_QUIRKY_FLAWS = ['perfectionist', 'germaphobe', 'slow_starter'];
const WAITER_POS_TRAITS = ['speed_walker', 'smile_angel', 'pro_cashier', 'neat_freak_pro', 'sommelier_eye'];
const WAITER_QUIRKY_FLAWS = ['germaphobe', 'slow_starter', 'butterfingers'];
const MINOR_FLAWS_CHEF = ['fragile_stamina', 'slow_starter', 'germaphobe'];
const MINOR_FLAWS_WAITER = ['butterfingers', 'slow_starter', 'fragile_stamina'];

let randStaffSeq = 1;

export function generateRandomCandidatePool(
  rng: () => number,
  count: number,
  scenarioId: string,
  existingNames: Set<string>,
  starRating = 1,
  excludeAvatars?: Iterable<string>
): StaffMember[] {
  const out: StaffMember[] = [];
  const badgePalette = ['#6EA8DC', '#E8A23A', '#68D08F', '#D982B5', '#5EC6C6', '#F5D378'];
  const usedChefAvatars = new Set<string>(['chef-head', 'chef-steak']);
  const usedWaiterAvatars = new Set<string>(['waiter-star', 'waiter-sakura']);
  if (excludeAvatars) {
    for (const a of excludeAvatars) {
      usedChefAvatars.add(a);
      usedWaiterAvatars.add(a);
    }
  }

  const randRange = (min: number, max: number) => Math.round(min + rng() * (max - min));
  const pick = <T,>(arr: ReadonlyArray<T>): T => arr[Math.floor(rng() * arr.length)];

  for (let i = 0; i < count; i++) {
    const role: 'chef' | 'waiter' = i % 2 === 0 ? 'chef' : 'waiter';
    let nat: NationalityCode = ALL_NATIONALITIES[i % ALL_NATIONALITIES.length];
    if (scenarioId === 'paris' && (i === 0 || i === 3 || rng() < 0.35)) {
      nat = 'FR';
    } else if (rng() < 0.3) {
      if (scenarioId === 'kyoto_jp' || scenarioId === 'tokyo') nat = 'JP';
      else if (scenarioId === 'hongkong') nat = 'HK';
      else if (scenarioId === 'newyork') nat = 'US';
      else if (scenarioId === 'paris') nat = 'FR';
    } else if (rng() < 0.5) {
      nat = pick(ALL_NATIONALITIES);
    }

    const pickedName = pickUniqueStaffName(rng, nat, role, existingNames);

    // Deterministic archetype spread across the 10-slot pool so EVERY pool offers meaningful trade-offs:
    // 0(C),1(W): rookie | 2(C),3(W),6(C): specialist | 4(C),5(W): quirky | 7(W),8(C),9(W): veteran
    const slot = i % 10;
    const archetype: StaffArchetype =
      slot === 0 || slot === 1
        ? 'rookie'
        : slot === 2 || slot === 3 || slot === 6
          ? 'specialist'
          : slot === 4 || slot === 5
            ? 'quirky'
            : 'veteran';

    let rarity: StaffRarity;
    let unlockStar: number;
    let level: number;
    let dailyWage: number;
    let signingFee: number;
    let spec: DishCategory | undefined;
    let weak: DishCategory | undefined;
    let traits: string[];
    let stats: StaffMember['stats'];

    if (archetype === 'rookie') {
      rarity = 'common';
      unlockStar = 1;
      level = 1;
      dailyWage = Math.round(randRange(140, 210) / 10) * 10;
      signingFee = Math.round((dailyWage * 4) / 100) * 100;
      spec =
        role === 'chef'
          ? scenarioId === 'kyoto_jp' && rng() < 0.55
            ? 'JAPANESE'
            : pick(CHEF_SPECS)
          : undefined;
      traits = ['prodigy', pick(role === 'chef' ? MINOR_FLAWS_CHEF : MINOR_FLAWS_WAITER)];
      stats = {
        mobility: randRange(24, 38),
        technique: randRange(24, 38),
        stability: randRange(24, 38),
        passion: randRange(48, 68),
        flair: randRange(26, 40),
        observation: randRange(26, 40),
        charm: randRange(24, 38),
        endurance: randRange(52, 72),
        learning: randRange(75, 92),
        talent: randRange(84, 96),
      };
    } else if (archetype === 'specialist') {
      rarity = slot < 4 ? 'common' : 'rare';
      unlockStar = slot < 4 ? 1 : 2;
      level = rarity === 'rare' ? 2 : 1;
      dailyWage = Math.round(randRange(360, 560) / 10) * 10;
      signingFee = Math.round((dailyWage * 6) / 100) * 100;
      if (role === 'waiter') {
        const isPureRunner = rng() < 0.5;
        if (isPureRunner) {
          traits = [rng() < 0.5 ? 'speed_walker' : 'neat_freak_pro', 'shy_greeter'];
          stats = {
            mobility: randRange(78, 88),
            technique: randRange(18, 30),
            stability: randRange(46, 62),
            passion: randRange(45, 65),
            flair: randRange(30, 48),
            observation: randRange(26, 42),
            charm: randRange(18, 30),
            endurance: randRange(60, 76),
            learning: randRange(48, 66),
            talent: randRange(66, 80),
          };
        } else {
          traits = [rng() < 0.5 ? 'pro_cashier' : 'smile_angel', 'fragile_stamina'];
          stats = {
            mobility: randRange(38, 52),
            technique: randRange(18, 30),
            stability: randRange(60, 76),
            passion: randRange(52, 70),
            flair: randRange(50, 66),
            observation: randRange(76, 86),
            charm: randRange(78, 88),
            endurance: randRange(20, 32),
            learning: randRange(48, 66),
            talent: randRange(66, 80),
          };
        }
      } else {
        const isFastWok = slot === 2;
        spec = scenarioId === 'kyoto_jp' && rng() < 0.5 ? 'JAPANESE' : pick(CHEF_SPECS);
        if (isFastWok) {
          traits = ['flash_knife', 'fragile_stamina'];
          stats = {
            mobility: randRange(76, 88),
            technique: randRange(76, 88),
            stability: randRange(18, 32),
            passion: randRange(58, 76),
            flair: randRange(48, 66),
            observation: randRange(38, 52),
            charm: randRange(30, 46),
            endurance: randRange(20, 32),
            learning: randRange(48, 66),
            talent: randRange(66, 80),
          };
        } else {
          traits = ['iron_steady', 'slow_starter'];
          stats = {
            mobility: randRange(20, 32),
            technique: randRange(78, 88),
            stability: randRange(78, 88),
            passion: randRange(56, 72),
            flair: randRange(54, 70),
            observation: randRange(46, 62),
            charm: randRange(26, 40),
            endurance: randRange(22, 32),
            learning: randRange(48, 66),
            talent: randRange(66, 80),
          };
        }
      }
    } else if (archetype === 'quirky') {
      rarity = 'rare';
      unlockStar = slot === 4 ? 1 : 2;
      level = 2;
      dailyWage = Math.round(randRange(420, 680) / 10) * 10;
      signingFee = Math.round((dailyWage * 7) / 100) * 100;
      if (role === 'chef') {
        spec = scenarioId === 'kyoto_jp' && rng() < 0.55 ? 'JAPANESE' : pick(CHEF_SPECS);
        const weakPool = CHEF_SPECS.filter((c) => c !== spec);
        weak = pick(weakPool);
        traits = [pick(CHEF_POS_TRAITS), pick(CHEF_QUIRKY_FLAWS)];
      } else {
        traits = [pick(WAITER_POS_TRAITS), pick(WAITER_QUIRKY_FLAWS)];
      }
      stats = {
        mobility: randRange(48, 68),
        technique: randRange(role === 'chef' ? 54 : 26, role === 'chef' ? 68 : 42),
        stability: randRange(48, 68),
        passion: randRange(58, 78),
        flair: randRange(52, 72),
        observation: randRange(48, 68),
        charm: randRange(role === 'waiter' ? 54 : 38, role === 'waiter' ? 68 : 56),
        endurance: randRange(48, 68),
        learning: randRange(55, 74),
        talent: randRange(74, 88),
      };
    } else {
      // veteran
      const isLeg = slot >= 8;
      rarity = isLeg ? 'legendary' : 'rare';
      unlockStar = isLeg ? (slot === 8 && starRating >= 4 && rng() > 0.5 ? 4 : 3) : 2;
      level = isLeg ? 3 : 2;
      dailyWage = Math.round(randRange(880, 1450) / 10) * 10;
      signingFee = Math.round((dailyWage * 10) / 100) * 100;
      if (role === 'chef') {
        spec = scenarioId === 'kyoto_jp' && rng() < 0.55 ? 'JAPANESE' : pick(CHEF_SPECS);
        const pos = pick(['heat_master', 'jp_artisan', 'iron_steady']);
        traits = rng() < 0.6 ? [pos, 'prima_donna'] : [pos, 'flash_knife'];
      } else {
        const pos = pick(['smile_angel', 'sommelier_eye', 'pro_cashier']);
        const extra = pick(['speed_walker', 'neat_freak_pro', 'slow_starter']);
        traits = pos === extra ? [pos] : [pos, extra];
      }
      const lo = isLeg ? 76 : 70;
      const hi = isLeg ? 88 : 84;
      stats = {
        mobility: randRange(lo, hi),
        technique: role === 'chef' ? randRange(lo, hi) : randRange(32, 48),
        stability: randRange(lo, hi),
        passion: randRange(70, 86),
        flair: randRange(68, 86),
        observation: randRange(lo, hi),
        charm: role === 'waiter' ? randRange(lo, hi) : randRange(56, 72),
        endurance: randRange(68, 86),
        learning: randRange(35, 58),
        talent: randRange(78, 92),
      };
    }

    // Strictly separate Chef uniform portraits vs Waiter uniform portraits (never mix with civilian customer portraits!)
    const avatarList = role === 'chef' ? CHEF_AVATARS : WAITER_AVATARS;
    const usedSet = role === 'chef' ? usedChefAvatars : usedWaiterAvatars;
    const unusedAvatars = avatarList.filter((a) => !usedSet.has(a));
    const avatarPool = unusedAvatars.length > 0 ? unusedAvatars : avatarList;
    const avatarId = pick(avatarPool);
    usedSet.add(avatarId);

    const spritePool = role === 'chef' ? CHEF_SPRITES : WAITER_SPRITES;
    const spriteVariant = pick(spritePool);

    randStaffSeq += 1;
    out.push({
      id: `cand_${Date.now().toString(36)}_${randStaffSeq}_${i}`,
      name: pickedName,
      role,
      archetype,
      avatarId,
      nationality: nat,
      rarity,
      spriteVariant,
      bio: pick(role === 'chef' ? CHEF_BIOS : WAITER_BIOS),
      unlockStar,
      dailyWage,
      signingFee,
      traits: normalizeStaffTraits(traits, role),
      stats,
      specialtyCategory: spec,
      weakCategory: weak,
      hired: false,
      stamina: 100,
      morale: 84,
      xp: 0,
      level,
      duties: { host: true, cashier: true, serve: true, clean: true },
      badgeColor: badgePalette[i % badgePalette.length],
      equippedToolUid: null,
      equippedAttireUid: null,
      state: 'IDLE',
      x: 0,
      z: 0,
      facing: { x: 0, z: 1 },
      path: [],
      carryDishId: null,
      carryOrderId: null,
      assignedTaskId: null,
      taskTimer: 0,
      taskDuration: 0,
      targetX: 0,
      targetZ: 0,
      lastRaiseDay: 0,
      trainCount: 0,
    });
  }

  return out;
}
