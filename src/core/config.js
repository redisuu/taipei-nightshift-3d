export const LEVEL_CONFIGS = [
  { level: 1, title: 'Lv.1 新手大夜班', goal: 500, maxCustomers: 3, spawnInterval: 9.5, patience: 55, illegalParkInterval: 26 },
  { level: 2, title: 'Lv.2 宵夜尖峰期', goal: 1200, maxCustomers: 4, spawnInterval: 7.5, patience: 46, illegalParkInterval: 22 },
  { level: 3, title: 'Lv.3 活網水槍覺醒', goal: 2400, maxCustomers: 5, spawnInterval: 6.2, patience: 40, illegalParkInterval: 18 },
  { level: 4, title: 'Lv.4 台北不夜城', goal: 4200, maxCustomers: 6, spawnInterval: 5.2, patience: 34, illegalParkInterval: 15 },
  { level: 5, title: 'Lv.5 終極大夜修羅場', goal: 7000, maxCustomers: 7, spawnInterval: 4.5, patience: 29, illegalParkInterval: 12 },
];

// All authentic Taiwanese convenience store products unlocked from the very start!
export const PRODUCTS = [
  // === 常溫泡麵／零食／麵包貨架 (shelf) ===
  {
    id: 'noodle', name: '滿漢大餐蔥燒牛肉麵', category: 'shelf',
    unlockLevel: 1, unlockCost: 0, restockCost: 25, basePrice: 59, minPrice: 35, maxPrice: 120,
    weight: 0.4, damage: 90, needsMicrowave: false, color: '#d9381e', accent: '#f7c948', shape: 'cup',
  },
  {
    id: 'laike', name: '來一客鮮蝦魚板杯麵', category: 'shelf',
    unlockLevel: 1, unlockCost: 0, restockCost: 14, basePrice: 28, minPrice: 18, maxPrice: 65,
    weight: 0.3, damage: 75, needsMicrowave: false, color: '#0284c7', accent: '#fef08a', shape: 'smallcup',
  },
  {
    id: 'chips', name: '樂事九州岩燒海苔', category: 'shelf',
    unlockLevel: 1, unlockCost: 0, restockCost: 20, basePrice: 45, minPrice: 25, maxPrice: 95,
    weight: 0.25, damage: 70, needsMicrowave: false, color: '#2e9e4f', accent: '#ffe066', shape: 'bag',
  },
  {
    id: 'pocky', name: '百奇草莓餅乾棒', category: 'shelf',
    unlockLevel: 1, unlockCost: 0, restockCost: 22, basePrice: 49, minPrice: 30, maxPrice: 95,
    weight: 0.22, damage: 65, needsMicrowave: false, color: '#ec4899', accent: '#fce7f3', shape: 'box',
  },
  {
    id: 'bread', name: '經典金黃菠蘿麵包', category: 'shelf',
    unlockLevel: 1, unlockCost: 0, restockCost: 16, basePrice: 38, minPrice: 25, maxPrice: 75,
    weight: 0.28, damage: 60, needsMicrowave: false, color: '#d97706', accent: '#fef3c7', shape: 'bread',
  },

  // === 四門飲料玻璃冰櫃 (fridge) ===
  {
    id: 'cola', name: '冰鎮可樂鋁罐', category: 'fridge',
    unlockLevel: 1, unlockCost: 0, restockCost: 15, basePrice: 35, minPrice: 20, maxPrice: 80,
    weight: 0.9, damage: 185, needsMicrowave: false, color: '#c81d25', accent: '#ffffff', shape: 'can',
  },
  {
    id: 'greentea', name: '御茶園特上無糖綠茶', category: 'fridge',
    unlockLevel: 1, unlockCost: 0, restockCost: 12, basePrice: 25, minPrice: 15, maxPrice: 60,
    weight: 0.8, damage: 150, needsMicrowave: false, color: '#15803d', accent: '#dcfce7', shape: 'pet',
  },
  {
    id: 'blacktea', name: '麥香紅茶鋁箔包', category: 'fridge',
    unlockLevel: 1, unlockCost: 0, restockCost: 6, basePrice: 15, minPrice: 10, maxPrice: 40,
    weight: 0.5, damage: 110, needsMicrowave: false, color: '#dc2626', accent: '#fde047', shape: 'foilpack',
  },
  {
    id: 'milktea', name: '義美重焙厚奶茶', category: 'fridge',
    unlockLevel: 1, unlockCost: 0, restockCost: 24, basePrice: 65, minPrice: 40, maxPrice: 130,
    weight: 1.1, damage: 210, needsMicrowave: false, color: '#a1683a', accent: '#f6e7d8', shape: 'carton',
  },
  {
    id: 'bigwater', name: '2000ml 鹼性大水', category: 'fridge',
    unlockLevel: 1, unlockCost: 0, restockCost: 22, basePrice: 55, minPrice: 35, maxPrice: 110,
    weight: 2.0, damage: 310, needsMicrowave: false, color: '#1e88e5', accent: '#b3e5fc', shape: 'bottle',
  },
  {
    id: 'beer', name: '台灣金牌啤酒 500ml', category: 'fridge',
    unlockLevel: 1, unlockCost: 0, restockCost: 24, basePrice: 48, minPrice: 30, maxPrice: 100,
    weight: 1.0, damage: 205, needsMicrowave: false, color: '#ca8a04', accent: '#15803d', shape: 'tallcan',
  },
  {
    id: 'coffee_can', name: '伯朗經典咖啡鋁罐', category: 'fridge',
    unlockLevel: 1, unlockCost: 0, restockCost: 14, basePrice: 30, minPrice: 18, maxPrice: 65,
    weight: 0.6, damage: 145, needsMicrowave: false, color: '#78350f', accent: '#fbbf24', shape: 'shortcan',
  },

  // === 開放式冷藏鮮食專區 (chiller) ===
  {
    id: 'onigiri', name: '經典鮪魚御飯糰', category: 'chiller',
    unlockLevel: 1, unlockCost: 0, restockCost: 16, basePrice: 36, minPrice: 22, maxPrice: 75,
    weight: 0.35, damage: 85, needsMicrowave: false, color: '#18181b', accent: '#f8fafc', shape: 'onigiri',
  },
  {
    id: 'sandwich', name: '總匯火腿蛋三明治', category: 'chiller',
    unlockLevel: 1, unlockCost: 0, restockCost: 22, basePrice: 49, minPrice: 30, maxPrice: 95,
    weight: 0.4, damage: 90, needsMicrowave: false, color: '#fef3c7', accent: '#dc2626', shape: 'sandwich',
  },
  {
    id: 'bento', name: '奮起湖排骨便當', category: 'chiller',
    unlockLevel: 1, unlockCost: 0, restockCost: 48, basePrice: 99, minPrice: 65, maxPrice: 180,
    weight: 1.2, damage: 230, needsMicrowave: true, color: '#e07a24', accent: '#3b2416', shape: 'bento',
  },
  {
    id: 'curry', name: '爪哇濃郁咖哩飯', category: 'chiller',
    unlockLevel: 1, unlockCost: 0, restockCost: 55, basePrice: 115, minPrice: 75, maxPrice: 220,
    weight: 1.35, damage: 255, needsMicrowave: true, color: '#b86e00', accent: '#fff3c4', shape: 'bento',
  },
  {
    id: 'pasta', name: '起司奶油焗烤義大利麵', category: 'chiller',
    unlockLevel: 1, unlockCost: 0, restockCost: 45, basePrice: 95, minPrice: 60, maxPrice: 175,
    weight: 1.1, damage: 215, needsMicrowave: true, color: '#eab308', accent: '#b91c1c', shape: 'pasta',
  },
  {
    id: 'pudding', name: '統一焦糖布丁', category: 'chiller',
    unlockLevel: 1, unlockCost: 0, restockCost: 10, basePrice: 25, minPrice: 15, maxPrice: 55,
    weight: 0.3, damage: 80, needsMicrowave: false, color: '#facc15', accent: '#78350f', shape: 'pudding',
  },

  // === 櫃檯熱食 (counter) ===
  {
    id: 'teaegg', name: '阿婆秘製茶葉蛋', category: 'counter',
    unlockLevel: 1, unlockCost: 0, restockCost: 6, basePrice: 18, minPrice: 10, maxPrice: 45,
    weight: 0.3, damage: 110, needsMicrowave: false, color: '#7c4d2b', accent: '#d6b48a', shape: 'egg',
  },
];

export const FACILITIES = [
  { id: 'extra_shelf_1', name: '新增貨架 #2', cost: 280, unlockLevel: 1, desc: '增加商品陳列空間，並可在擺放模式自由移動位置', type: 'shelf' },
  { id: 'seating_area', name: '店內休息區桌椅', cost: 350, unlockLevel: 2, desc: '解鎖靠窗木紋高腳桌椅，顧客可坐下休息滑手機並提高消費', type: 'seating' },
  { id: 'magazine_rack', name: '大夜班雜誌書報架', cost: 300, unlockLevel: 2, desc: '解鎖實體雜誌架，互動可翻頁閱讀惡搞擦邊活網聖光特刊', type: 'magazine' },
  { id: 'extra_shelf_2', name: '新增貨架 #3', cost: 520, unlockLevel: 3, desc: '擴充陳列容量，應付中後期大量宵夜客流', type: 'shelf' },
];

export const WEAPONS = [
  {
    id: 'watergun',
    name: '高壓活網水槍',
    unlockLevel: 3,
    cost: 350,
    damage: 0,
    fireRate: 0.25,
    continuous: false,
    desc: '第 3 關解鎖｜0 傷害、純羞辱！噴濕顧客觸發崩潰狂罵台詞',
    slotIndex: 0,
  },
  {
    id: 'pistol',
    name: '大夜班防身手槍',
    unlockLevel: 3,
    cost: 850,
    damage: 500,
    fireRate: 0.45,
    continuous: false,
    desc: '單發 500 傷害！1 槍剛好打到 500 血觸發逃跑，2 槍直接收掉',
    slotIndex: 1,
  },
  {
    id: 'laser',
    name: '超頻雷射光束槍',
    unlockLevel: 4,
    cost: 1650,
    damage: 1000,
    fireRate: 0.12,
    continuous: true,
    desc: '按住持續發射高能光束！碰到瞬間造成 1000 傷害秒殺',
    slotIndex: 2,
  },
  {
    id: 'rocket',
    name: '終極拆店火箭炮',
    unlockLevel: 5,
    cost: 2800,
    damage: 1500,
    fireRate: 1.4,
    continuous: false,
    desc: '最後一關解鎖｜大範圍爆炸傷害，可直接炸毀店內場景物件（附一鍵修復）',
    slotIndex: 3,
  },
];

export const MEME_LINES = {
  jpCarYield: [
    '快走啦！我要趕下班捏！',
    '馬路你家開的喔？斑馬線在旁邊啦！',
    '大哥借過一下，綠燈快變紅燈了！',
    '台北行人真的好猛，我先讓你...',
  ],
  crosswalkHorn: [
    '叭叭叭！行人皇帝最大啦！',
    '未禮讓行人罰六千，我不敢動...',
    '大哥慢慢走，我乖乖等你...',
  ],
  bmw89Pass: [
    '閃開啦破車！雙黃線當參考用的！',
    '沒看過 C300 加滿 300 喔？借過！',
    '擋什麼路啦！直接跨線超車！',
  ],
  bmw89Hit: [
    '撞到啦！誰叫你不走斑馬線！',
    '賠不起啦先閃了！',
  ],
  illegalParkTaunt: [
    '臨停買個菸馬上走啦！砸什麼車！',
    '欸！我這台剛鍍膜耶！你賠得起嗎？',
    '住手啦！綠色人行道不就是給你停的嗎？',
    '報警囉！算了你這店員瘋子我先開走！',
  ],
  customerWait: [
    '店員在發呆喔？我要叫你們店長出來！',
    '大夜班都這麼慢的嗎？準備吃一星負評！',
    '結帳是有多難？我要客訴到總公司！',
  ],
  customerFlee: [
    '救命啊！這間超商店員瘋啦！！',
    '不要打我！我只是想買個宵夜啊！！',
    '我要發 Threads 爆料！！救命！！',
  ],
  watergunHumiliate: [
    '欸靠北不要噴水！我剛吹好的頭髮！',
    '你拿水槍噴我幹嘛啦！有夠丟臉！',
    '這店員是不是活網到壞掉了？噴什麼水！',
    '褲子濕了看起來像尿褲子啦！混蛋！',
  ],
  microwaveRefuse: [
    '叫我自己回家微波？！那我來超商幹嘛！',
    '太扯了吧！一星負評送你！',
  ],
  noChangeRefuse: [
    '黑吃黑喔？！不找錢我就報警抓你！',
    '喂 110 嗎？這間超商店員搶錢啊！',
  ],
  managerBoss: [
    '負評爆表了！你這個月薪水全扣光！',
    '客訴信箱塞爆啦！給我過來受死！',
  ],
  policeBoss: [
    '拒繳罰金還敢拒捕！現行犯逮捕！',
    '大安分局支援到位！乖乖束手就擒！',
  ],
};
