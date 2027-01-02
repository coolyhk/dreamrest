import type {
  AppealThemeDef,
  ConsumableDef,
  DishCategory,
  EquipmentDef,
  MysteryOrgDef,
  MysteryOrgId,
  NationalityCode,
  RestaurantTraitDef,
  StaffMember,
  StaffRarity,
} from './types';
import type { ShowcaseArtKey } from '../art/showcaseAssets';

export const NATIONALITY_META: Record<NationalityCode, { label: string; flag: string }> = {
  US: { label: '美國', flag: '🇺🇸' },
  UK: { label: '英國', flag: '🇬🇧' },
  JP: { label: '日本', flag: '🇯🇵' },
  CN: { label: '中國', flag: '🇨🇳' },
  HK: { label: '香港', flag: '🇭🇰' },
};

export const ALL_NATIONALITIES: ReadonlyArray<NationalityCode> = ['US', 'UK', 'JP', 'CN', 'HK'];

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
  },
];

export const EQUIPMENT_BY_ID: Record<string, EquipmentDef> = Object.fromEntries(
  EQUIPMENT_CATALOG.map((e) => [e.id, e])
);

// --- 2. Blind Box Consumables (Staff Stat Books & Elixirs) ---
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
};

const STAFF_GIVEN_BY_NAT: Record<NationalityCode, string[]> = {
  US: ['亞歷克斯', '馬可斯', '艾蜜莉', '傑森', '克洛伊', '丹尼爾', '蘇菲亞', '萊恩', '盧卡斯', '奧利維亞', '伊森', '漢娜', '梅森', '佐伊', '諾亞', '莉莉'],
  UK: ['戈登', '奧利佛', '夏洛特', '阿瑟', '威廉', '愛麗絲', '亨利', '維多利亞', '喬治', '艾瑪', '愛德華', '克拉拉', '西奧', '露西', '塞巴斯蒂安', '格蕾絲'],
  JP: ['健太郎', '二郎', '美咲', '龍之介', '結衣', '翔太', '陽菜', '蓮', '大輔', '千尋', '拓海', '葵', '悠斗', '櫻', '晴人', '凜'],
  CN: ['志豪', '曉峰', '婉清', '文博', '曉明', '詩涵', '宇軒', '若曦', '子墨', '嘉寧', '浩然', '語桐', '明遠', '清雅', '俊傑', '思琪'],
  HK: ['家豪', '港生', '家欣', '國榮', '子朗', '嘉雯', '志偉', '芷晴', '俊軒', '樂兒', '栢豪', '心悠', '浩賢', '詠琪', '兆倫', '敏儀'],
};

const CHEF_TITLES_BY_NAT: Record<NationalityCode, string[]> = {
  US: ['主廚', '料理長', '燒烤師'],
  UK: ['主廚', '行政廚師', '爵士廚'],
  JP: ['板前', '職人', '料理長', '主廚'],
  CN: ['名廚', '主廚', '大廚'],
  HK: ['大廚', '主廚', '師傅'],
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
    if (nat === 'US' || nat === 'UK') {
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
];

export const WAITER_AVATARS: ShowcaseArtKey[] = [
  'waiter-star',
  'waiter-sakura',
  'waiter-bruno',
  'waiter-chihiro',
  'waiter-salvatore',
  'waiter-ajian',
  'waiter-satomi',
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

const CHEF_TRAIT_POOL = ['火候大師', '和食匠心', '鐵板高手', '疾風切配', '醬汁魔術師', '零失誤穩定', '創意靈感'];
const WAITER_TRAIT_POOL = ['四語接待', '神速步法', '微笑魅力', '收銀達人', '潔癖清潔', '酒水推銷'];
const CHEF_SPECS: DishCategory[] = ['GRILL_FRIED', 'PASTA_RICE', 'JAPANESE', 'DESSERT', 'SOUP_SALAD'];

let randStaffSeq = 1;

export function generateRandomCandidatePool(
  rng: () => number,
  count: number,
  scenarioId: string,
  existingNames: Set<string>,
  starRating = 1
): StaffMember[] {
  const out: StaffMember[] = [];
  const badgePalette = ['#6EA8DC', '#E8A23A', '#68D08F', '#D982B5', '#5EC6C6', '#F5D378'];
  const usedChefAvatars = new Set<string>(['chef-head', 'chef-steak']);
  const usedWaiterAvatars = new Set<string>(['waiter-star', 'waiter-sakura']);

  for (let i = 0; i < count; i++) {
    const role: 'chef' | 'waiter' = i % 2 === 0 ? 'chef' : 'waiter';
    // Weighted nationality favoring local stage flavor while mixing all 5 nations!
    let nat: NationalityCode = ALL_NATIONALITIES[i % ALL_NATIONALITIES.length];
    if (rng() < 0.3) {
      if (scenarioId === 'kyoto_jp' || scenarioId === 'tokyo') nat = 'JP';
      else if (scenarioId === 'hongkong') nat = 'HK';
      else if (scenarioId === 'newyork') nat = 'US';
    } else if (rng() < 0.5) {
      nat = ALL_NATIONALITIES[Math.floor(rng() * ALL_NATIONALITIES.length)];
    }

    const pickedName = pickUniqueStaffName(rng, nat, role, existingNames);

    // Restaurant Star-Level gated rarity distribution:
    // 1★: mostly R (1★ hireable) + preview SR (2★ locked) + 1 SSR (3★ locked)
    // 2★: R (1★) & SR (2★ hireable) + preview SSR (3★ locked)
    // 3★+: full access to R, SR, and SSR (3★/4★)!
    let rarity: StaffRarity;
    if (starRating <= 1) {
      rarity = i < 6 ? 'common' : i < 9 ? 'rare' : 'legendary';
    } else if (starRating === 2) {
      rarity = i < 3 ? 'common' : i < 8 ? 'rare' : 'legendary';
    } else {
      const roll = rng();
      rarity = roll > 0.62 ? 'legendary' : roll > 0.22 ? 'rare' : 'common';
    }

    const unlockStar =
      rarity === 'legendary'
        ? starRating >= 4 && rng() > 0.5
          ? 4
          : 3
        : rarity === 'rare'
          ? 2
          : 1;
    const statBase =
      rarity === 'legendary' ? (unlockStar >= 4 ? 82 : 76) : rarity === 'rare' ? 60 : 45;
    const statCap = rarity === 'legendary' ? 95 : rarity === 'rare' ? 76 : 60;
    const randStat = (bias = 0) =>
      Math.min(statCap, Math.max(32, Math.round(statBase + bias + (rng() * 14 - 6))));

    const spec =
      role === 'chef'
        ? scenarioId === 'kyoto_jp' && rng() < 0.55
          ? 'JAPANESE'
          : CHEF_SPECS[Math.floor(rng() * CHEF_SPECS.length)]
        : undefined;

    const traitPool = role === 'chef' ? CHEF_TRAIT_POOL : WAITER_TRAIT_POOL;
    const t1 = traitPool[Math.floor(rng() * traitPool.length)];
    const t2 = traitPool[(traitPool.indexOf(t1) + 1 + Math.floor(rng() * (traitPool.length - 1))) % traitPool.length];
    const rarityTag = rarity === 'legendary' ? '傳奇星才' : rarity === 'rare' ? '精銳好手' : '潛力新人';

    // Strictly separate Chef uniform portraits vs Waiter uniform portraits (never mix with civilian customer portraits!)
    const avatarList = role === 'chef' ? CHEF_AVATARS : WAITER_AVATARS;
    const usedSet = role === 'chef' ? usedChefAvatars : usedWaiterAvatars;
    const unusedAvatars = avatarList.filter((a) => !usedSet.has(a));
    const avatarPool = unusedAvatars.length > 0 ? unusedAvatars : avatarList;
    const avatarId = avatarPool[Math.floor(rng() * avatarPool.length)];
    usedSet.add(avatarId);

    const spritePool = role === 'chef' ? CHEF_SPRITES : WAITER_SPRITES;
    const spriteVariant = spritePool[Math.floor(rng() * spritePool.length)];

    const dailyWage =
      rarity === 'legendary'
        ? 1150 + Math.round(rng() * 320)
        : rarity === 'rare'
          ? 720 + Math.round(rng() * 200)
          : 440 + Math.round(rng() * 140);
    const signingFee = Math.round((dailyWage * (rarity === 'legendary' ? 14 : rarity === 'rare' ? 9 : 5)) / 100) * 100;

    randStaffSeq += 1;
    out.push({
      id: `cand_${Date.now().toString(36)}_${randStaffSeq}_${i}`,
      name: pickedName,
      role,
      avatarId,
      nationality: nat,
      rarity,
      spriteVariant,
      bio: (role === 'chef' ? CHEF_BIOS : WAITER_BIOS)[Math.floor(rng() * (role === 'chef' ? CHEF_BIOS.length : WAITER_BIOS.length))],
      unlockStar,
      dailyWage: Math.round(dailyWage / 10) * 10,
      signingFee,
      traits: [rarityTag, t1, t2],
      stats: {
        mobility: randStat(role === 'waiter' ? 8 : 0),
        technique: randStat(role === 'chef' ? 10 : -10),
        stability: randStat(3),
        passion: randStat(3),
        flair: randStat(role === 'chef' ? 6 : 0),
        observation: randStat(role === 'waiter' ? 8 : 0),
        charm: randStat(role === 'waiter' ? 10 : -4),
        endurance: randStat(3),
        learning: randStat(5),
        talent: randStat(rarity === 'legendary' ? 10 : 3),
      },
      specialtyCategory: spec,
      hired: false,
      stamina: 100,
      morale: 84,
      xp: 0,
      level: rarity === 'legendary' ? 3 : rarity === 'rare' ? 2 : 1,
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
