import type {
  ActiveDayEventState,
  ScenarioId,
  StoryDialogueNode,
  WeatherType,
} from './types';

export interface RandomDailyEventDef {
  id: string;
  weight: number;
  kind: 'modifier' | 'dialogue' | 'health_check';
  modifier?: Omit<ActiveDayEventState, 'daysLeft'> & { defaultDays: number };
  dialogue?: StoryDialogueNode;
}

export const EVENT_MODIFIER_PRESETS: Record<
  string,
  Omit<ActiveDayEventState, 'daysLeft'> & { defaultDays: number }
> = {
  blogger_surge: {
    id: 'blogger_surge',
    title: '網紅美食帖爆紅',
    banner: '🔥 網紅貼文爆紅：來客 +35%、知名度飆升！（剩餘）',
    defaultDays: 2,
    severity: 'vip',
    trafficMult: 1.35,
  },
  rival_discount: {
    id: 'rival_discount',
    title: '同業割喉減價戰',
    banner: '⚔️ 降價迎戰中：價格容忍 -15%（顧客超值感上升）',
    defaultDays: 2,
    severity: 'warning',
    priceToleranceDelta: -0.15,
    trafficMult: 1.08,
  },
  rival_quality_defense: {
    id: 'rival_quality_defense',
    title: '品牌質感反擊',
    banner: '✨ 主打星級品質宣傳：客單價 +12%、來客 +12%',
    defaultDays: 2,
    severity: 'positive',
    spendMult: 1.12,
    trafficMult: 1.12,
  },
  stove_malfunction: {
    id: 'stove_malfunction',
    title: '爐具火力不穩',
    banner: '🔧 爐頭故障未修：今日烹飪速度 -25%',
    defaultDays: 1,
    severity: 'critical',
    cookSpeedMult: 0.75,
  },
  film_crew_rush: {
    id: 'film_crew_rush',
    title: '劇組外燴包場',
    banner: '🎬 劇組包場湧入：客流 +45%、消費 +28%、但極易焦躁！',
    defaultDays: 1,
    severity: 'vip',
    trafficMult: 1.45,
    spendMult: 1.28,
    patienceDrainMult: 1.25,
  },
  hk_signage_boost: {
    id: 'hk_signage_boost',
    title: '老字號霓虹話題',
    banner: '🌃 霓虹燈招牌打卡熱潮：今日客流 +28%',
    defaultDays: 1,
    severity: 'positive',
    trafficMult: 1.28,
  },
};

export const STAGE_STORY_BEATS: StoryDialogueNode[] = [
  // --- TOKYO (4 beats) ---
  {
    id: 'tokyo_opening',
    kind: 'story',
    scenarioId: 'tokyo',
    trigger: 'opening',
    badge: '開幕劇情',
    speakerName: '爺爺的老徒弟・佐藤',
    speakerRole: '洋食街前輩',
    portraitKey: 'mentor-owner',
    title: '老街的蛋包飯約定',
    lines: [
      '「這間老洋食屋是你爺爺一輩子的心血，街坊鄰居每天都惦記著那鍋多蜜醬。」',
      '「先穩穩守住口碑、慢慢添置焗爐與名畫。等達成 3★，我便把他的祖傳牛舌秘方交給你！」',
    ],
  },
  {
    id: 'tokyo_star_1_5',
    kind: 'story',
    scenarioId: 'tokyo',
    trigger: 'star_1_5',
    badge: '商圈抉擇',
    speakerName: '洋食街會長・高橋',
    speakerRole: '商店街幹事',
    portraitKey: 'JP_0',
    title: '周末洋食祭攤位邀請',
    lines: [
      '「這週末商店街要辦美食祭，好多熟客都在問你們家會不會擺攤！」',
      '「要出資宣傳衝知名度，還是留著資金添購廚房設備？」',
    ],
    choices: [
      {
        id: 'booth',
        label: '出資設攤宣傳',
        hint: '資金 -$4,000 · 知名 +12 · 廚研點 +10',
        tone: 'gold',
        requireCash: 4000,
        effect: {
          cashDelta: -4000,
          fameDelta: 12,
          cpDelta: 10,
          tickerMsg: '🎪 洋食祭攤位大排長龍！知名度 +12、廚研點 +10！',
        },
      },
      {
        id: 'steady',
        label: '留守店內精進',
        hint: '全體士氣 +10 · 廚研點 +6',
        tone: 'emerald',
        effect: {
          moraleDelta: 10,
          cpDelta: 6,
          tickerMsg: '🍳 專心打磨老街熟客口味，團隊士氣 +10、廚研點 +6！',
        },
      },
    ],
  },
  {
    id: 'tokyo_star_2',
    kind: 'story',
    scenarioId: 'tokyo',
    trigger: 'star_2',
    badge: '名店挑戰',
    speakerName: '雜誌主編・小林',
    speakerRole: '《東京洋食手帖》',
    portraitKey: 'critic-vip',
    title: '懷舊名店特輯評選',
    lines: [
      '「你們家的漢堡排最近在上班族圈爆紅呢！我們想推薦評審來試試真功夫。」',
      '「要立刻迎接神秘評審暗訪，還是先領取贊助提升外觀點數？」',
    ],
    choices: [
      {
        id: 'invite',
        label: '立刻迎戰食評家',
        hint: '召喚匿名評審 · 盲盒券 +1',
        tone: 'gold',
        effect: {
          ticketDelta: 1,
          summonCritic: true,
          tickerMsg: '🌟 雜誌特輯啟動！神秘食客即刻造訪，附贈盲盒券 +1！',
        },
      },
      {
        id: 'upgrade',
        label: '翻新門面領資助',
        hint: '外觀點 +15 · 傢俬點 +12',
        tone: 'emerald',
        effect: {
          apDelta: 15,
          fpDelta: 12,
          tickerMsg: '✨ 獲商店街美化資助，外觀點 +15、傢俬點 +12！',
        },
      },
    ],
  },
  {
    id: 'tokyo_star_3',
    kind: 'story',
    scenarioId: 'tokyo',
    trigger: 'star_3',
    badge: '3★ 通關特典',
    speakerName: '爺爺的老徒弟・佐藤',
    speakerRole: '洋食街前輩',
    portraitKey: 'mentor-owner',
    title: '傳承三十年的秘製多蜜醬',
    lines: [
      '「沒想到你這麼快就把這間小店做到三星水準，老爺子在天上一定笑得合不攏嘴！」',
      '「🏆 已永久解鎖跨關卡特典：【傳承】秘製多蜜醬燉牛舌配方！今後所有分店都能研發上架！」',
    ],
    autoEffect: {
      cashDelta: 10000,
      cpDelta: 15,
      ticketDelta: 1,
      tickerMsg: '🏆 東京・洋食街 3★ 通關！跨關卡永久解鎖「傳說多蜜醬牛舌配方」！',
    },
  },

  // --- NEW YORK (4 beats) ---
  {
    id: 'ny_opening',
    kind: 'story',
    scenarioId: 'newyork',
    trigger: 'opening',
    badge: '開幕劇情',
    speakerName: '劇院經理・亞瑟',
    speakerRole: '百老匯大道製作人',
    portraitKey: 'US_1',
    title: '開演前與散場的黃金半小時',
    lines: [
      '「歡迎來到百老匯的 Paradise！午後街上冷清，但 17 點開演前和 20 點散場會擠爆整條街。」',
      '「備足食材、穩住小費口碑。只要摘下 3★，我便把劇院私藏的爵士演奏鋼琴送去你的連鎖版圖！」',
    ],
  },
  {
    id: 'ny_star_1_5',
    kind: 'story',
    scenarioId: 'newyork',
    trigger: 'star_1_5',
    badge: '劇院合作',
    speakerName: '劇院經理・亞瑟',
    speakerRole: '百老匯大道製作人',
    portraitKey: 'US_1',
    title: '音樂劇票根換餐券企劃',
    lines: [
      '「下週首映禮有大批觀光團湧入，要不要合辦『持票根送飲料』？」',
      '「前期要分攤行銷費，但回響絕對驚人！」',
    ],
    choices: [
      {
        id: 'coop',
        label: '聯名贊助首映禮',
        hint: '資金 -$5,000 · 知名 +14 · 客流飆升',
        tone: 'gold',
        requireCash: 5000,
        effect: {
          cashDelta: -5000,
          fameDelta: 14,
          eventModifierId: 'blogger_surge',
          durationDays: 2,
          tickerMsg: '🎭 百老匯聯名票根引爆人潮！知名 +14，連續兩日客流 +35%！',
        },
      },
      {
        id: 'focus_tips',
        label: '專注高小費貴賓',
        hint: '全體士氣 +8 · 傢俬點 +12',
        tone: 'emerald',
        effect: {
          moraleDelta: 8,
          fpDelta: 12,
          tickerMsg: '🍸 維持舒適翻枱與高質感接待，士氣 +8、傢俬點 +12！',
        },
      },
    ],
  },
  {
    id: 'ny_star_2',
    kind: 'story',
    scenarioId: 'newyork',
    trigger: 'star_2',
    badge: '名店挑戰',
    speakerName: '百老匯樂手・小芹',
    speakerRole: '爵士現場演出',
    portraitKey: 'waiter-star',
    title: '週五夜爵士之夜',
    lines: [
      '「觀眾在散場後最渴望一點現場氣氛與冰涼酒水！」',
      '「要立刻邀請食評家共襄盛舉，還是先投資現金儲備應對劇院波峰？」',
    ],
    choices: [
      {
        id: 'jazz_critic',
        label: '邀請紐約食評壓陣',
        hint: '召喚評審 · 外觀點 +14 · 盲盒券 +1',
        tone: 'gold',
        effect: {
          apDelta: 14,
          ticketDelta: 1,
          summonCritic: true,
          tickerMsg: '🎷 爵士夜盛大開場！神秘評審抵達百老匯現場！',
        },
      },
      {
        id: 'reserve_cash',
        label: '包場收訂金備料',
        hint: '資金 +$6,500 · 廚研點 +8',
        tone: 'emerald',
        effect: {
          cashDelta: 6500,
          cpDelta: 8,
          tickerMsg: '💵 劇團預付包場訂金 +$6,500、廚研點 +8！',
        },
      },
    ],
  },
  {
    id: 'ny_star_3',
    kind: 'story',
    scenarioId: 'newyork',
    trigger: 'star_3',
    badge: '3★ 通關特典',
    speakerName: '劇院經理・亞瑟',
    speakerRole: '百老匯大道製作人',
    portraitKey: 'US_1',
    title: '謝幕掌聲獻給今夜主廚！',
    lines: [
      '「Bravo！現在散場後沒人想回家，全都擠著預約你們家的晚宴！」',
      '「🏆 已永久解鎖跨關卡特典：【百老匯爵士演奏鋼琴】藍圖！今後所有分店免傢俬點直接擺設！」',
    ],
    autoEffect: {
      cashDelta: 12000,
      fpDelta: 20,
      ticketDelta: 1,
      tickerMsg: '🏆 紐約・百老匯 3★ 通關！跨關卡永久解鎖「百老匯爵士演奏鋼琴」！',
    },
  },

  // --- PARIS (4 beats) ---
  {
    id: 'paris_opening',
    kind: 'story',
    scenarioId: 'paris',
    trigger: 'opening',
    badge: '開幕劇情',
    speakerName: '主廚・羅蘭',
    speakerRole: '左岸沙龍領航人',
    portraitKey: 'chef-saucier',
    title: '左岸的藝術與潔癖',
    lines: [
      '「歡迎來到巴黎左岸。這裡的客人享受慢食，但只要地板稍髒（清潔 <82）便會毫不留情扣分。」',
      '「換上「燕尾」制服並陳列兩幅以上名畫，能展現沙龍格調！達成 3★ 即可獲贈羅浮宮典藏真跡！」',
    ],
  },
  {
    id: 'paris_star_1_5',
    kind: 'story',
    scenarioId: 'paris',
    trigger: 'star_1_5',
    badge: '藝廊沙龍',
    speakerName: '藝術策展人・克蕾兒',
    speakerRole: '塞納河畔畫商',
    portraitKey: 'FR_0',
    title: '私人藏品借展邀請',
    lines: [
      '「左岸文藝圈正在籌辦沙龍酒會，我可以幫你安排名畫巡展話題。」',
      '「你願意花點預算打點酒會，還是低調累積工坊外觀點數？」',
    ],
    choices: [
      {
        id: 'salon_gala',
        label: '舉辦左岸酒會',
        hint: '資金 -$5,500 · 知名 +12 · 外觀點 +20',
        tone: 'gold',
        requireCash: 5500,
        effect: {
          cashDelta: -5500,
          fameDelta: 12,
          apDelta: 20,
          tickerMsg: '🖼️ 沙龍酒會轟動左岸！知名 +12、外觀點 +20！',
        },
      },
      {
        id: 'curate_quiet',
        label: '精修店內衛生與禮儀',
        hint: '士氣 +12 · 廚研點 +10',
        tone: 'emerald',
        effect: {
          moraleDelta: 12,
          cpDelta: 10,
          tickerMsg: '🥂 全員儀態訓練大成功！士氣 +12、廚研點 +10！',
        },
      },
    ],
  },
  {
    id: 'paris_star_2',
    kind: 'story',
    scenarioId: 'paris',
    trigger: 'star_2',
    badge: '星級暗訪',
    speakerName: '總主編・米歇爾',
    speakerRole: '法國星級指南',
    portraitKey: 'critic-vip',
    title: '嚴苛評審的優雅考驗',
    lines: [
      '「你們家的氛圍越來越像真正的塞納河名店了，只差最後一道臨門一腳。」',
      '「準備好迎接我們的匿名評審，或是先換取更多藝術與裝潢資源？」',
    ],
    choices: [
      {
        id: 'accept_critic',
        label: '恭迎米芝蓮評審',
        hint: '召喚評審 · 盲盒券 +1',
        tone: 'gold',
        effect: {
          ticketDelta: 1,
          summonCritic: true,
          tickerMsg: '🎩 巴黎星級評審微服現身！請備好名畫與燕尾服！',
        },
      },
      {
        id: 'funding_art',
        label: '申請文化補助',
        hint: '資金 +$6,000 · 外觀點 +15',
        tone: 'emerald',
        effect: {
          cashDelta: 6000,
          apDelta: 15,
          tickerMsg: '🏛 獲巴黎藝術餐廳補助 +$6,000、外觀點 +15！',
        },
      },
    ],
  },
  {
    id: 'paris_star_3',
    kind: 'story',
    scenarioId: 'paris',
    trigger: 'star_3',
    badge: '3★ 通關特典',
    speakerName: '藝術策展人・克蕾兒',
    speakerRole: '塞納河畔畫商',
    portraitKey: 'FR_0',
    title: '左岸傳奇的誕生',
    lines: [
      '「Magnifique！全巴黎的貴賓都把你的餐廳稱為『塞納河的明珠』！」',
      '「🏆 已永久解鎖跨關卡特典：羅浮宮典藏《自由引導人民》！所有分店皆可懸掛提升極致人氣與高級感！」',
    ],
    autoEffect: {
      cashDelta: 15000,
      apDelta: 22,
      ticketDelta: 1,
      tickerMsg: '🏆 巴黎・左岸 3★ 通關！跨關卡永久解鎖《羅浮宮・自由引導人民》！',
    },
  },

  // --- HONG KONG (4 beats) ---
  {
    id: 'hk_opening',
    kind: 'story',
    scenarioId: 'hongkong',
    trigger: 'opening',
    badge: '開幕劇情',
    speakerName: '業主代表・霍生',
    speakerRole: '中環寫字樓物業',
    portraitKey: 'HK_0',
    title: '十二點零五分的午市海嘯',
    lines: [
      '「呢間鋪頭以前做唔住，係因為午市 12–14 點一湧入幾十個白領就塞死晒！」',
      '「記住：18 分鐘內快手上菜有額外 +$40 小費！做到 3★ 我就送你霓虹冰室真跡招牌！」',
    ],
  },
  {
    id: 'hk_star_1_5',
    kind: 'story',
    scenarioId: 'hongkong',
    trigger: 'star_1_5',
    badge: '中環商戰',
    speakerName: '業主代表・霍生',
    speakerRole: '中環寫字樓物業',
    portraitKey: 'HK_0',
    title: '外牆霓虹燈翻新提案',
    lines: [
      '「隔壁金融大廈成班客話夜晚條巷太暗，問你做唔做塊復古霓虹招牌搶眼啲？」',
      '「裝燈要夾錢，定係先收穩租金優惠補貼人手？」',
    ],
    choices: [
      {
        id: 'neon_promo',
        label: '合資裝霓虹打卡燈',
        hint: '資金 -$4,500 · 知名 +10 · 客流 +28%',
        tone: 'gold',
        requireCash: 4500,
        effect: {
          cashDelta: -4500,
          fameDelta: 10,
          eventModifierId: 'hk_signage_boost',
          durationDays: 1,
          tickerMsg: '🌃 中環霓虹打卡位爆紅！知名 +10、客流 +28%！',
        },
      },
      {
        id: 'staff_bonus',
        label: '發午市快手獎金',
        hint: '全體士氣 +15 · 廚研點 +8',
        tone: 'emerald',
        effect: {
          moraleDelta: 15,
          cpDelta: 8,
          tickerMsg: '⚡ 團隊士氣大振 +15，出餐節奏更爽快！',
        },
      },
    ],
  },
  {
    id: 'hk_star_2',
    kind: 'story',
    scenarioId: 'hongkong',
    trigger: 'star_2',
    badge: '口碑大考',
    speakerName: '食家代表・陳Sir',
    speakerRole: '香港殿堂食評',
    portraitKey: 'critic-vip',
    title: '午市極限翻枱挑戰',
    lines: [
      '「中環人食飯講求一個字：快、靚、正！連 OpenRice 讀者都熱議你哋間舖！」',
      '「敢唔敢即場請評審試吓你哋嘅極速翻枱實力？」',
    ],
    choices: [
      {
        id: 'hk_critic',
        label: '即場迎接殿堂食評',
        hint: '召喚評審 · 盲盒券 +1',
        tone: 'gold',
        effect: {
          ticketDelta: 1,
          summonCritic: true,
          tickerMsg: '🏆 香港殿堂食評突擊中環店！開足火力迎戰！',
        },
      },
      {
        id: 'hk_boost',
        label: '先領午市高效補貼',
        hint: '資金 +$7,000 · 傢俬點 +12',
        tone: 'emerald',
        effect: {
          cashDelta: 7000,
          fpDelta: 12,
          tickerMsg: '💰 寫字樓團餐結算 +$7,000、傢俬點 +12！',
        },
      },
    ],
  },
  {
    id: 'hk_star_3',
    kind: 'story',
    scenarioId: 'hongkong',
    trigger: 'star_3',
    badge: '3★ 通關特典',
    speakerName: '業主代表・霍生',
    speakerRole: '中環寫字樓物業',
    portraitKey: 'HK_0',
    title: '中環午市之王誕生！',
    lines: [
      '「好嘢！連投資銀行 MD 都排隊食你哋啲咖哩同肉醬麵，真係服晒你！」',
      '「🏆 已永久解鎖跨關卡特典：【香港霓虹冰室招牌】擺飾！今後所有分店都可擺放爆衝人氣！」',
    ],
    autoEffect: {
      cashDelta: 14000,
      fpDelta: 18,
      ticketDelta: 1,
      tickerMsg: '🏆 香港・中環 3★ 通關！跨關卡永久解鎖「霓虹冰室招牌燈飾」！',
    },
  },

  // --- GINZA / KYOTO_JP (4 beats) ---
  {
    id: 'ginza_opening',
    kind: 'story',
    scenarioId: 'kyoto_jp',
    trigger: 'opening',
    badge: '開幕劇情',
    speakerName: '板前宗師・伊賀',
    speakerRole: '銀座老料亭師傅',
    portraitKey: 'chef-iga',
    title: '檜木吧台與鮮度之魂',
    lines: [
      '「在銀座，鮮度就是生命——沒有雪櫃的生鮮報廢特別痛，但純和風雅座能喚醒板前調和（氣氛 +20%、美味 +8）！」',
      '「守住職人精神，達成 3★ 後我便把『匠心檜木壽司吧台』藍圖傳承予你的所有分店！」',
    ],
  },
  {
    id: 'ginza_star_1_5',
    kind: 'story',
    scenarioId: 'kyoto_jp',
    trigger: 'star_1_5',
    badge: '職人抉擇',
    speakerName: '築地魚販・山田',
    speakerRole: '清晨競標拍賣師',
    portraitKey: 'JP_0',
    title: '清晨黑鮪魚競標權',
    lines: [
      '「今早豐洲有一批極品漁獲，想不想湊一筆資金搶先合作打響名堂？」',
      '「還是先穩守現金流、拿點數研發新壽司？」',
    ],
    choices: [
      {
        id: 'tuna_bid',
        label: '合資搶標鮮貨',
        hint: '資金 -$5,000 · 廚研點 +18 · 知名 +10',
        tone: 'gold',
        requireCash: 5000,
        effect: {
          cashDelta: -5000,
          cpDelta: 18,
          fameDelta: 10,
          tickerMsg: '🐟 搶標成功！極鮮口碑傳遍銀座，廚研點 +18、知名 +10！',
        },
      },
      {
        id: 'craft_focus',
        label: '留存資金添置雪櫃',
        hint: '傢俬點 +16 · 士氣 +8',
        tone: 'emerald',
        effect: {
          fpDelta: 16,
          moraleDelta: 8,
          tickerMsg: '🧊 師傅讚賞你的穩健經營，傢俬點 +16、士氣 +8！',
        },
      },
    ],
  },
  {
    id: 'ginza_star_2',
    kind: 'story',
    scenarioId: 'kyoto_jp',
    trigger: 'star_2',
    badge: '料亭認證',
    speakerName: '板前宗師・伊賀',
    speakerRole: '銀座老料亭師傅',
    portraitKey: 'chef-iga',
    title: '百名店特派員的審視',
    lines: [
      '「客人越來越喜愛這裡的榻榻米與天婦羅香氣了，連百名店特派員都開始打聽。」',
      '「要即刻請對方蒞臨品鑑，還是先收集更多和風裝潢資源？」',
    ],
    choices: [
      {
        id: 'tabelog_invite',
        label: '誠邀特派員暗訪',
        hint: '召喚評審 · 廚研點 +10 · 盲盒券 +1',
        tone: 'gold',
        effect: {
          cpDelta: 10,
          ticketDelta: 1,
          summonCritic: true,
          tickerMsg: '🍣 銀座特派食評家蒞臨品鑑！',
        },
      },
      {
        id: 'garden_grant',
        label: '投資枯山水門面',
        hint: '外觀點 +18 · 傢俬點 +15',
        tone: 'emerald',
        effect: {
          apDelta: 18,
          fpDelta: 15,
          tickerMsg: '⛩️ 獲得料亭文化美化資助，外觀點 +18、傢俬點 +15！',
        },
      },
    ],
  },
  {
    id: 'ginza_star_3',
    kind: 'story',
    scenarioId: 'kyoto_jp',
    trigger: 'star_3',
    badge: '3★ 通關特典',
    speakerName: '板前宗師・伊賀',
    speakerRole: '銀座老料亭師傅',
    portraitKey: 'chef-iga',
    title: '一期一會，三星職人！',
    lines: [
      '「你的刀工與待客之心已超越老夫當年。這座檜木吧台終於找到真正的繼承者！」',
      '「🏆 已永久解鎖跨關卡特典：【匠心檜木壽司吧台】藍圖！所有分店皆可免費解鎖配置！」',
    ],
    autoEffect: {
      cashDelta: 13000,
      cpDelta: 20,
      fpDelta: 20,
      ticketDelta: 1,
      tickerMsg: '🏆 銀座・和風料亭 3★ 通關！跨關卡永久解鎖「匠心檜木壽司吧台」！',
    },
  },
];

export const RANDOM_DAILY_EVENTS: RandomDailyEventDef[] = [
  {
    id: 'evt_harvest',
    weight: 16,
    kind: 'modifier',
    modifier: {
      id: 'evt_harvest',
      title: '食材大豐收',
      banner: '🌾 食材大豐收：進貨成本 -15%！',
      defaultDays: 2,
      severity: 'positive',
      marketPriceIndex: 0.85,
    },
  },
  {
    id: 'evt_inflation',
    weight: 14,
    kind: 'modifier',
    modifier: {
      id: 'evt_inflation',
      title: '物價波動',
      banner: '📈 物價小幅波動：近期食材成本 +18%',
      defaultDays: 2,
      severity: 'warning',
      marketPriceIndex: 1.18,
    },
  },
  {
    id: 'evt_rainy_soup',
    weight: 12,
    kind: 'modifier',
    modifier: {
      id: 'evt_rainy_soup',
      title: '雨天熱湯熱潮',
      banner: '☔ 雨天熱湯渴求：湯品熱食點單 +40% · 路人 -12%',
      defaultDays: 1,
      severity: 'info',
      soupHotDemandMult: 1.4,
      trafficMult: 0.88,
    },
  },
  {
    id: 'evt_wine_sake_fair',
    weight: 12,
    kind: 'modifier',
    modifier: {
      id: 'evt_wine_sake_fair',
      title: '精釀清酒紅酒節',
      banner: '🍷 地方酒展盛事：今日酒水點單率 +50%！',
      defaultDays: 1,
      severity: 'vip',
      drinkDemandBonus: 0.5,
    },
  },
  {
    id: 'evt_gourmet_market',
    weight: 11,
    kind: 'modifier',
    modifier: {
      id: 'evt_gourmet_market',
      title: '週末美食市集',
      banner: '🛍 週末美食市集：食材成本 -20% · 觀光客激增！',
      defaultDays: 1,
      severity: 'positive',
      marketPriceIndex: 0.8,
      touristWeightMult: 1.65,
    },
  },
  {
    id: 'evt_health_inspector',
    weight: 10,
    kind: 'health_check',
  },
  {
    id: 'evt_viral_blogger',
    weight: 10,
    kind: 'dialogue',
    dialogue: {
      id: 'evt_viral_blogger',
      kind: 'random_event',
      badge: '突發事件',
      speakerName: '美食博主・艾瑪',
      speakerRole: '百萬粉絲食客',
      portraitKey: 'HK_1',
      title: '網紅部落客突然造訪',
      lines: [
        '「嗨～你們家擺盤超好拍！如果這餐能免費招待，我今晚馬上發圖文衝上熱搜！」',
        '「老闆，要投資招待換兩天爆紅人潮，還是照原價收費求穩健收入？」',
      ],
      choices: [
        {
          id: 'comp_meal',
          label: '免費招待衝熱度',
          hint: '資金 -$1,200 · 知名 +6 · 連 2 日客流 +35%',
          tone: 'gold',
          requireCash: 1200,
          effect: {
            cashDelta: -1200,
            fameDelta: 6,
            eventModifierId: 'blogger_surge',
            durationDays: 2,
            tickerMsg: '📱 網紅貼文引爆熱議！知名 +6，連續兩日客流 +35%！',
          },
        },
        {
          id: 'charge_full',
          label: '按價結帳穩妥經營',
          hint: '資金 +$1,800 · 知名 +2',
          tone: 'neutral',
          effect: {
            cashDelta: 1800,
            fameDelta: 2,
            tickerMsg: '💳 堅持公平收費，獲得餐費 +$1,800 與穩定好評！',
          },
        },
      ],
    },
  },
  {
    id: 'evt_rival_price_war',
    weight: 9,
    kind: 'dialogue',
    dialogue: {
      id: 'evt_rival_price_war',
      kind: 'random_event',
      badge: '商戰突發',
      speakerName: '資深領班・小芹',
      speakerRole: '前廳情報',
      portraitKey: 'waiter-star',
      title: '隔壁連鎖店減價搶客！',
      lines: [
        '「店長不妙！對面新開的連鎖西餐廳推出半價午市套餐，門口都排起人龍了！」',
        '「我們要限時降價防守，還是砸行銷費主打品質差異？」',
      ],
      choices: [
        {
          id: 'cut_price',
          label: '降價 15% 迎戰',
          hint: '連 2 日價格容忍 -15% · 客流 +8%',
          tone: 'neutral',
          effect: {
            eventModifierId: 'rival_discount',
            durationDays: 2,
            tickerMsg: '⚔️ 啟動兩日降價迎戰方案，穩住回頭客流！',
          },
        },
        {
          id: 'quality_pr',
          label: '主打星級品質反擊',
          hint: '資金 -$3,200 · 知名 +8 · 消費與客流 +12%',
          tone: 'gold',
          requireCash: 3200,
          effect: {
            cashDelta: -3200,
            fameDelta: 8,
            eventModifierId: 'rival_quality_defense',
            durationDays: 2,
            tickerMsg: '✨ 品質宣傳戰奏效！知名 +8，連 2 日消費 +12%！',
          },
        },
      ],
    },
  },
  {
    id: 'evt_stove_malfunction',
    weight: 9,
    kind: 'dialogue',
    dialogue: {
      id: 'evt_stove_malfunction',
      kind: 'random_event',
      badge: '緊急狀況',
      speakerName: '主廚・小林',
      speakerRole: '廚房回報',
      portraitKey: 'chef-head',
      title: '廚房爐具點火故障！',
      lines: [
        '「糟糕！主爐頭的點火閥突然漏氣不穩，今天再撐下去出餐會變慢。」',
        '「要立刻叫師傅上門急修，還是先咬牙用低火力撐過今天？」',
      ],
      choices: [
        {
          id: 'repair_now',
          label: '急召師傅全額維修',
          hint: '資金 -$2,800 · 今日恢復正常火力',
          tone: 'emerald',
          requireCash: 2800,
          effect: {
            cashDelta: -2800,
            moraleDelta: 4,
            tickerMsg: '🔧 爐具急修完成（-$2,800），廚房火力全開！',
          },
        },
        {
          id: 'limp_along',
          label: '暫緩維修節省開支',
          hint: '省現金 · 但今日烹飪速度 -25%',
          tone: 'neutral',
          effect: {
            eventModifierId: 'stove_malfunction',
            durationDays: 1,
            tickerMsg: '⚠️ 暫緩維修爐具，今日出餐速度下降 25%。',
          },
        },
      ],
    },
  },
  {
    id: 'evt_film_crew_booking',
    weight: 9,
    kind: 'dialogue',
    dialogue: {
      id: 'evt_film_crew_booking',
      kind: 'random_event',
      badge: '包場邀約',
      speakerName: '製片助理・盧卡斯',
      speakerRole: '外景劇組',
      portraitKey: 'US_2',
      title: '電影劇組外燴包場邀請',
      lines: [
        '「我們就在這條街拍夜戲，想安排大批工作人員來吃高價套餐——不過大家時間很趕！」',
        '「要不要接下這波高消費急單？」',
      ],
      choices: [
        {
          id: 'accept_crew',
          label: '接下劇組高消費急單',
          hint: '客流 +45% · 消費 +28% · 急躁 +25%',
          tone: 'gold',
          effect: {
            eventModifierId: 'film_crew_rush',
            durationDays: 1,
            tickerMsg: '🎬 劇組外燴包場啟動！準備迎接高消費尖峰！',
          },
        },
        {
          id: 'decline_crew',
          label: '婉拒並讓團隊歇口氣',
          hint: '全體士氣 +5 · 知名 +1',
          tone: 'emerald',
          effect: {
            moraleDelta: 5,
            fameDelta: 1,
            tickerMsg: '☕ 婉拒急單保持優雅節奏，全體士氣 +5！',
          },
        },
      ],
    },
  },
];

export function getStoryBeat(
  scenarioId: ScenarioId,
  trigger: 'opening' | 'star_1_5' | 'star_2' | 'star_3'
): StoryDialogueNode | undefined {
  return STAGE_STORY_BEATS.find((b) => b.scenarioId === scenarioId && b.trigger === trigger);
}

export function rollRandomDailyEvent(
  rng: () => number,
  weather: WeatherType,
  weekday: number
): RandomDailyEventDef {
  const isWeekend = weekday >= 5;
  const weighted = RANDOM_DAILY_EVENTS.map((ev) => {
    let w = ev.weight;
    if (ev.id === 'evt_rainy_soup') w = weather === 'RAIN' ? w * 3.0 : w * 0.5;
    if (ev.id === 'evt_gourmet_market' && isWeekend) w *= 2.2;
    return { ev, w };
  });
  const total = weighted.reduce((acc, x) => acc + x.w, 0);
  let r = rng() * total;
  for (const x of weighted) {
    r -= x.w;
    if (r <= 0) return x.ev;
  }
  return RANDOM_DAILY_EVENTS[0];
}
