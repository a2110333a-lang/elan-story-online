'use strict';

/**
 * 《艾爾蘭物語》遊戲資料（原創）。
 * 由 GET /api/data 直接以 JSON 回傳給前端；伺服器也依此生成權威怪物。
 *
 * 約定：
 * - healPct / spPct 為 0~1 的比例（0.3 = 回復 30%）。
 * - skills[].cooldown 單位為毫秒；multiplier 為傷害倍率
 *   （heal 技能的 multiplier 為回復比例，buff 技能為增益倍率）。
 * - skills[].magic = true 表示以 matk 計算傷害，否則以 atk 計算。
 * - monsters[].dropChance / cardChance 為 0~1 的機率，各自獨立判定
 *   （卡片優先，同一隻怪一次只掉一件）。
 */

const maps = [
  { id: 'town', name: '盧恩小鎮', levelRange: '安全區', theme: 'town', desc: '冒險者聚集的和平小鎮，有商店與倉庫，是旅程的起點。' },
  { id: 'plains', name: '青青草原', levelRange: 'Lv1-10', theme: 'grass', desc: '微風吹拂的翠綠草原，適合新手練功；小心成群的小蜜蜂。' },
  { id: 'forest', name: '迷霧森林', levelRange: 'Lv10-22', theme: 'forest', desc: '終年霧氣瀰漫的古老森林，精靈與野獸潛伏在樹影之間。' },
  { id: 'ruins', name: '古代遺跡', levelRange: 'Lv22-38', theme: 'ruin', desc: '失落文明的斷垣殘壁，遺跡守護者沉睡在最深處。' },
  { id: 'canyon', name: '熔火峽谷', levelRange: 'Lv38-52', theme: 'lava', desc: '岩漿河流貫穿的炙熱峽谷，熔火巨蜥盤踞於此。' },
  { id: 'snow', name: '霜雪高原', levelRange: 'Lv50+', theme: 'snow', desc: '白雪覆蓋的高原盡頭，霜雪女王的冰宮矗立在風雪之中。' },
];

const monsters = [
  // ---- 青青草原 plains（Lv1-10）----
  { id: 'slime', name: '史萊姆', map: 'plains', level: 1, hp: 45, atk: 6, def: 1, exp: 12, zeny: 8, aggressive: false, color: '#6fd66f', size: 22, shape: 'blob', dropChance: 0.12, cardChance: 0.01, drop: { name: '史萊姆凝膠劍', type: 'weapon', atk: 4, def: 0 } },
  { id: 'mushroom', name: '蘑菇怪', map: 'plains', level: 3, hp: 70, atk: 9, def: 2, exp: 20, zeny: 14, aggressive: false, color: '#e07a5f', size: 24, shape: 'mushroom', dropChance: 0.12, cardChance: 0.01, drop: { name: '蘑菇帽', type: 'helmet', atk: 0, def: 3, hp: 15 } },
  { id: 'wild_rabbit', name: '野兔', map: 'plains', level: 5, hp: 90, atk: 12, def: 3, exp: 32, zeny: 20, aggressive: false, color: '#d9c7a7', size: 20, shape: 'beast', dropChance: 0.1, cardChance: 0.01, drop: { name: '兔毛靴', type: 'shoes', atk: 0, def: 4, hp: 30 } },
  // 小蜜蜂：不會主動攻擊，只有被攻擊後才反擊攻擊者。
  { id: 'bee', name: '小蜜蜂', map: 'plains', level: 8, hp: 130, atk: 18, def: 4, exp: 55, zeny: 35, aggressive: false, color: '#f2c94c', size: 18, shape: 'insect', dropChance: 0.1, cardChance: 0.015, drop: { name: '蜂針短劍', type: 'weapon', atk: 9, def: 0 } },
  { id: 'plains_wolf', name: '草原野狼', map: 'plains', level: 10, hp: 180, atk: 24, def: 6, exp: 80, zeny: 50, aggressive: false, color: '#8d99ae', size: 26, shape: 'beast', dropChance: 0.1, cardChance: 0.015, drop: { name: '狼牙項鍊', type: 'necklace', atk: 2, def: 2, hp: 30 } },

  // ---- 迷霧森林 forest（Lv10-22）----
  { id: 'forest_sprite', name: '森之精靈', map: 'forest', level: 11, hp: 220, atk: 28, def: 8, exp: 110, zeny: 70, aggressive: false, color: '#95d5b2', size: 22, shape: 'humanoid', dropChance: 0.1, cardChance: 0.015, drop: { name: '精靈戒指', type: 'ring', atk: 4, matk: 8, def: 0, hp: 30 } },
  { id: 'venom_spider', name: '毒牙蜘蛛', map: 'forest', level: 14, hp: 300, atk: 36, def: 10, exp: 150, zeny: 95, aggressive: true, color: '#5a189a', size: 26, shape: 'spider', dropChance: 0.1, cardChance: 0.015, drop: { name: '蜘蛛絲甲', type: 'armor', atk: 0, def: 8 } },
  { id: 'treant', name: '古樹守衛', map: 'forest', level: 17, hp: 460, atk: 44, def: 16, exp: 220, zeny: 140, aggressive: false, color: '#606c38', size: 38, shape: 'tree', dropChance: 0.1, cardChance: 0.02, drop: { name: '古木盾', type: 'shield', atk: 0, def: 11, hp: 60 } },
  { id: 'shadow_panther', name: '暗影黑豹', map: 'forest', level: 20, hp: 520, atk: 58, def: 14, exp: 300, zeny: 190, aggressive: true, color: '#343a40', size: 28, shape: 'beast', dropChance: 0.1, cardChance: 0.02, drop: { name: '黑豹利爪', type: 'gloves', atk: 16, def: 4 } },
  { id: 'mist_witch', name: '迷霧女巫', map: 'forest', level: 22, hp: 650, atk: 70, def: 18, exp: 400, zeny: 260, aggressive: true, color: '#7b2cbf', size: 26, shape: 'humanoid', dropChance: 0.1, cardChance: 0.02, drop: { name: '女巫長袍', type: 'armor', atk: 0, matk: 6, def: 13 } },

  // ---- 古代遺跡 ruins（Lv22-38）----
  { id: 'skeleton', name: '骷髏戰士', map: 'ruins', level: 23, hp: 750, atk: 76, def: 22, exp: 480, zeny: 300, aggressive: true, color: '#e9ecef', size: 26, shape: 'humanoid', dropChance: 0.1, cardChance: 0.02, drop: { name: '骨劍', type: 'weapon', atk: 24, def: 0 } },
  { id: 'gargoyle', name: '石像鬼', map: 'ruins', level: 27, hp: 980, atk: 90, def: 30, exp: 650, zeny: 400, aggressive: true, color: '#6c757d', size: 32, shape: 'golem', dropChance: 0.1, cardChance: 0.02, drop: { name: '石像鬼之翼', type: 'cape', atk: 0, def: 18, hp: 120 } },
  { id: 'cursed_knight', name: '詛咒騎士', map: 'ruins', level: 31, hp: 1300, atk: 112, def: 38, exp: 900, zeny: 560, aggressive: true, color: '#495057', size: 30, shape: 'humanoid', dropChance: 0.1, cardChance: 0.02, drop: { name: '詛咒之劍', type: 'weapon', atk: 34, def: 0 } },
  { id: 'ruin_mage', name: '遺跡術士', map: 'ruins', level: 35, hp: 1500, atk: 138, def: 34, exp: 1200, zeny: 720, aggressive: true, color: '#9d4edd', size: 26, shape: 'humanoid', dropChance: 0.1, cardChance: 0.025, drop: { name: '術士法袍', type: 'armor', atk: 0, matk: 12, def: 22 } },
  { id: 'ruin_guardian', name: '遺跡守護者', map: 'ruins', level: 38, hp: 6500, atk: 175, def: 55, exp: 6000, zeny: 5000, aggressive: true, color: '#bc6c25', size: 56, shape: 'golem', boss: true, dropChance: 0.5, cardChance: 0.08, drop: { name: '守護者巨劍', type: 'weapon', atk: 55, def: 5 } },

  // ---- 熔火峽谷 canyon（Lv38-52）----
  { id: 'flame_lizard', name: '火焰蜥蜴', map: 'canyon', level: 39, hp: 1750, atk: 150, def: 42, exp: 1400, zeny: 850, aggressive: true, color: '#e85d04', size: 28, shape: 'beast', dropChance: 0.1, cardChance: 0.025, drop: { name: '火焰鱗甲', type: 'armor', atk: 0, def: 26 } },
  { id: 'magma_golem', name: '熔岩魔像', map: 'canyon', level: 43, hp: 2300, atk: 175, def: 55, exp: 1900, zeny: 1150, aggressive: true, color: '#9d0208', size: 40, shape: 'golem', dropChance: 0.1, cardChance: 0.025, drop: { name: '熔岩重鎚', type: 'weapon', atk: 46, def: 0 } },
  { id: 'ash_harpy', name: '灰燼鷹身女妖', map: 'canyon', level: 46, hp: 2600, atk: 205, def: 50, exp: 2400, zeny: 1450, aggressive: true, color: '#6a040f', size: 28, shape: 'bird', dropChance: 0.1, cardChance: 0.03, drop: { name: '灰燼之弓', type: 'weapon', atk: 52, def: 0 } },
  { id: 'magma_scorpion', name: '熔火毒蠍', map: 'canyon', level: 50, hp: 3200, atk: 235, def: 62, exp: 3100, zeny: 1900, aggressive: true, color: '#dc2f02', size: 32, shape: 'insect', dropChance: 0.1, cardChance: 0.03, drop: { name: '毒蠍手套', type: 'gloves', atk: 16, def: 10, hp: 60 } },
  { id: 'lava_drake', name: '熔火巨蜥', map: 'canyon', level: 52, hp: 9000, atk: 285, def: 80, exp: 9000, zeny: 8000, aggressive: true, color: '#f48c06', size: 52, shape: 'dragon', elite: true, dropChance: 0.5, cardChance: 0.08, drop: { name: '熔火龍鱗劍', type: 'weapon', atk: 70, def: 8 } },

  // ---- 霜雪高原 snow（Lv50-65）----
  { id: 'snow_wolf', name: '霜原雪狼', map: 'snow', level: 51, hp: 3400, atk: 250, def: 66, exp: 3400, zeny: 2100, aggressive: true, color: '#caf0f8', size: 30, shape: 'beast', dropChance: 0.1, cardChance: 0.03, drop: { name: '雪狼皮甲', type: 'armor', atk: 0, def: 38 } },
  { id: 'ice_sprite', name: '冰晶精靈', map: 'snow', level: 55, hp: 3900, atk: 285, def: 72, exp: 4200, zeny: 2600, aggressive: true, color: '#48cae4', size: 24, shape: 'humanoid', dropChance: 0.1, cardChance: 0.03, drop: { name: '冰晶法杖', type: 'weapon', atk: 8, matk: 55, def: 0 } },
  { id: 'frost_giant', name: '霜凍巨人', map: 'snow', level: 59, hp: 5400, atk: 330, def: 92, exp: 5600, zeny: 3500, aggressive: true, color: '#90e0ef', size: 48, shape: 'golem', dropChance: 0.1, cardChance: 0.03, drop: { name: '巨人冰鎚', type: 'weapon', atk: 82, def: 0 } },
  { id: 'blizzard_witch', name: '暴雪女巫', map: 'snow', level: 62, hp: 6200, atk: 385, def: 88, exp: 7000, zeny: 4500, aggressive: true, color: '#4361ee', size: 28, shape: 'humanoid', dropChance: 0.1, cardChance: 0.03, drop: { name: '暴雪長袍', type: 'armor', atk: 0, matk: 18, def: 48, hp: 150 } },
  { id: 'snow_queen', name: '霜雪女王', map: 'snow', level: 65, hp: 22000, atk: 460, def: 120, exp: 25000, zeny: 20000, aggressive: true, color: '#e0fbfc', size: 54, shape: 'humanoid', boss: true, dropChance: 0.6, cardChance: 0.1, drop: { name: '霜雪女王之杖', type: 'weapon', atk: 20, matk: 85, def: 10, hp: 100 } },
];

const jobs = [
  { id: 'novice', name: '初心者', secondName: '', desc: '剛踏上旅程的冒險者，尚未選擇未來的道路。', statBonus: { atk: 0, matk: 0, def: 0, maxHp: 0, maxSp: 0, crit: 0 } },
  { id: 'swordman', name: '劍士', secondName: '騎士', desc: '攻守兼備的近戰專家，二轉成為守護同伴的騎士。', statBonus: { atk: 12, matk: 0, def: 8, maxHp: 80, maxSp: 0, crit: 0 } },
  { id: 'mage', name: '法師', secondName: '巫師', desc: '操控元素之力的施法者，二轉成為精通魔法的巫師。', statBonus: { atk: 0, matk: 16, def: 2, maxHp: 0, maxSp: 60, crit: 0 } },
  { id: 'archer', name: '弓箭手', secondName: '獵人', desc: '百步穿楊的遠程射手，二轉成為追蹤獵物的獵人。', statBonus: { atk: 14, matk: 0, def: 3, maxHp: 20, maxSp: 10, crit: 5 } },
  { id: 'acolyte', name: '服事', secondName: '祭司', desc: '以聖光治癒同伴的支援者，二轉成為受人敬重的祭司。', statBonus: { atk: 4, matk: 10, def: 4, maxHp: 30, maxSp: 50, crit: 0 } },
  { id: 'thief', name: '盜賊', secondName: '刺客', desc: '身手矯健、擅長暴擊的潛行者，二轉成為致命的刺客。', statBonus: { atk: 13, matk: 0, def: 3, maxHp: 20, maxSp: 10, crit: 8 } },
  { id: 'merchant', name: '商人', secondName: '鐵匠', desc: '精打細算、能用金錢砸人的生意人，二轉成為鍛造大師鐵匠。', statBonus: { atk: 8, matk: 0, def: 6, maxHp: 50, maxSp: 0, crit: 0 } },
];

const skills = [
  // 初心者
  { id: 'first_aid', job: 'novice', name: '急救', sp: 5, cooldown: 5000, multiplier: 0.3, range: 0, type: 'heal', desc: '緊急包紮，回復 30% HP。' },

  // 劍士
  { id: 'bash', job: 'swordman', name: '重擊', sp: 8, cooldown: 1500, multiplier: 1.8, range: 90, type: 'attack', desc: '以全身力量揮出沉重的一擊。' },
  { id: 'whirlwind', job: 'swordman', name: '旋風斬', sp: 15, cooldown: 4000, multiplier: 1.4, range: 140, type: 'aoe', desc: '旋轉身體橫掃周圍的敵人。' },
  { id: 'endure', job: 'swordman', name: '忍耐', sp: 10, cooldown: 20000, multiplier: 1.3, range: 0, type: 'buff', desc: '短時間內提升防禦力。' },

  // 法師
  { id: 'fireball', job: 'mage', name: '火球術', sp: 12, cooldown: 1200, multiplier: 2.0, range: 360, type: 'attack', magic: true, desc: '擲出一顆燃燒的火球。' },
  { id: 'frost_nova', job: 'mage', name: '冰霜新星', sp: 20, cooldown: 5000, multiplier: 1.6, range: 200, type: 'aoe', magic: true, desc: '以自身為中心爆發寒冰。' },
  { id: 'lightning', job: 'mage', name: '雷擊術', sp: 25, cooldown: 3000, multiplier: 2.6, range: 380, type: 'attack', magic: true, desc: '召喚落雷轟擊目標。' },

  // 弓箭手
  { id: 'double_strafe', job: 'archer', name: '二連矢', sp: 10, cooldown: 1500, multiplier: 1.9, range: 420, type: 'attack', desc: '快速射出兩支箭矢。' },
  { id: 'arrow_rain', job: 'archer', name: '箭雨', sp: 18, cooldown: 5000, multiplier: 1.5, range: 380, type: 'aoe', desc: '朝天空放箭，箭矢如雨落下。' },
  { id: 'eagle_eye', job: 'archer', name: '鷹眼', sp: 10, cooldown: 20000, multiplier: 1.25, range: 0, type: 'buff', desc: '短時間內提升攻擊力與暴擊率。' },

  // 服事
  { id: 'heal', job: 'acolyte', name: '治癒術', sp: 15, cooldown: 3000, multiplier: 0.5, range: 0, type: 'heal', magic: true, desc: '以聖光回復 50% HP。' },
  { id: 'holy_light', job: 'acolyte', name: '聖光術', sp: 14, cooldown: 1500, multiplier: 1.7, range: 340, type: 'attack', magic: true, desc: '以神聖之光懲戒敵人。' },
  { id: 'blessing', job: 'acolyte', name: '祝福', sp: 12, cooldown: 20000, multiplier: 1.2, range: 0, type: 'buff', desc: '短時間內提升全能力。' },

  // 盜賊
  { id: 'deadly_strike', job: 'thief', name: '致命一擊', sp: 12, cooldown: 2500, multiplier: 2.2, range: 90, type: 'attack', desc: '瞄準要害的致命攻擊，暴擊率提升。' },
  { id: 'poison_blade', job: 'thief', name: '毒刃', sp: 10, cooldown: 2000, multiplier: 1.6, range: 90, type: 'attack', desc: '塗上劇毒的短刃攻擊。' },
  { id: 'hide', job: 'thief', name: '隱匿', sp: 8, cooldown: 15000, multiplier: 1.3, range: 0, type: 'buff', desc: '短時間內提升閃避與暴擊率。' },

  // 商人（金錢攻擊消耗 Zeny，由前端扣除並檢查餘額）
  { id: 'mammonite', job: 'merchant', name: '金錢攻擊', sp: 5, cooldown: 1500, multiplier: 2.4, range: 110, type: 'attack', zenyCost: 100, desc: '消耗 100 Zeny，把錢袋狠狠砸向敵人。' },
  { id: 'cart_ram', job: 'merchant', name: '手推車衝擊', sp: 12, cooldown: 3000, multiplier: 1.8, range: 130, type: 'aoe', desc: '推著滿載貨物的手推車衝撞敵人。' },
  { id: 'golden_shield', job: 'merchant', name: '金錢護盾', sp: 10, cooldown: 20000, multiplier: 1.3, range: 0, type: 'buff', desc: '短時間內提升防禦力。' },
];

const shop = [
  { id: 'red_potion', name: '紅色藥水', type: 'potion', price: 50, healPct: 0.3 },
  { id: 'orange_potion', name: '橙色藥水', type: 'potion', price: 150, healPct: 0.6 },
  { id: 'white_potion', name: '白色藥水', type: 'potion', price: 400, healPct: 1.0 },
  { id: 'blue_potion', name: '藍色藥水', type: 'potion', price: 120, spPct: 0.5 },
  { id: 'grape_juice', name: '葡萄果汁', type: 'potion', price: 300, spPct: 1.0 },

  { id: 'wooden_sword', name: '木劍', type: 'weapon', price: 100, atk: 5 },
  { id: 'iron_sword', name: '鐵劍', type: 'weapon', price: 450, atk: 12 },
  { id: 'knight_blade', name: '騎士長劍', type: 'weapon', price: 1500, atk: 25 },
  { id: 'mithril_sword', name: '秘銀劍', type: 'weapon', price: 5000, atk: 45 },
  { id: 'frost_blade', name: '霜雪之刃', type: 'weapon', price: 15000, atk: 75 },
  { id: 'apprentice_staff', name: '學徒法杖', type: 'weapon', price: 450, atk: 3, matk: 14 },
  { id: 'sage_staff', name: '賢者法杖', type: 'weapon', price: 5000, atk: 10, matk: 50 },
  // 弓手武器
  { id: 'short_bow', name: '短弓', type: 'weapon', price: 400, atk: 10 },
  { id: 'hunter_bow', name: '獵弓', type: 'weapon', price: 1400, atk: 22 },
  { id: 'elf_longbow', name: '精靈長弓', type: 'weapon', price: 4800, atk: 42, sp: 30 },
  { id: 'wind_bow', name: '疾風之弓', type: 'weapon', price: 14000, atk: 68, hp: 100, sp: 60 },
  // 弓手防具
  { id: 'feather_cap', name: '羽毛帽', type: 'helmet', price: 800, atk: 4, def: 5, hp: 40 },
  { id: 'hunter_leather', name: '獵人皮甲', type: 'armor', price: 3200, atk: 8, def: 20, hp: 100 },
  { id: 'wind_bracers', name: '疾風護腕', type: 'gloves', price: 3600, atk: 16, def: 6, sp: 30 },
  { id: 'hunter_boots', name: '獵人長靴', type: 'shoes', price: 3000, atk: 6, def: 10, hp: 80 },
  { id: 'wing_cape', name: '羽翼披風', type: 'cape', price: 6500, atk: 12, def: 12, hp: 150, sp: 40 },

  { id: 'cloth_armor', name: '布衣', type: 'armor', price: 120, def: 3 },
  { id: 'leather_armor', name: '皮甲', type: 'armor', price: 500, def: 8 },
  { id: 'chain_mail', name: '鎖子甲', type: 'armor', price: 1800, def: 16 },
  { id: 'knight_armor', name: '騎士鎧甲', type: 'armor', price: 6000, def: 28 },
  { id: 'dragon_scale_armor', name: '龍鱗鎧甲', type: 'armor', price: 18000, def: 45 },

  // 頭盔
  { id: 'cloth_cap', name: '布帽', type: 'helmet', price: 100, def: 2, hp: 10 },
  { id: 'iron_helm', name: '鐵盔', type: 'helmet', price: 600, def: 6, hp: 30 },
  { id: 'knight_helm', name: '騎士頭盔', type: 'helmet', price: 2500, def: 12, hp: 80 },
  { id: 'dragon_helm', name: '龍鱗頭盔', type: 'helmet', price: 9000, def: 20, hp: 180 },
  // 盾牌
  { id: 'wooden_shield', name: '木盾', type: 'shield', price: 150, def: 4 },
  { id: 'iron_shield', name: '鐵盾', type: 'shield', price: 700, def: 9, hp: 20 },
  { id: 'knight_shield', name: '騎士盾', type: 'shield', price: 3000, def: 17, hp: 60 },
  { id: 'dragon_shield', name: '龍鱗盾', type: 'shield', price: 11000, def: 28, hp: 150 },
  // 鞋子
  { id: 'cloth_shoes', name: '布鞋', type: 'shoes', price: 80, def: 1, hp: 10 },
  { id: 'leather_boots', name: '皮靴', type: 'shoes', price: 450, def: 4, hp: 25 },
  { id: 'knight_boots', name: '騎士長靴', type: 'shoes', price: 2200, def: 9, hp: 70 },
  { id: 'wind_boots', name: '疾風之靴', type: 'shoes', price: 8000, atk: 5, def: 15, hp: 120 },
  { id: 'dragon_boots', name: '龍鱗靴', type: 'shoes', price: 11000, atk: 8, def: 18, hp: 160 },
  // 披風
  { id: 'linen_cape', name: '麻布披風', type: 'cape', price: 120, def: 2, hp: 15 },
  { id: 'traveler_cape', name: '旅行者披風', type: 'cape', price: 600, def: 5, hp: 40 },
  { id: 'knight_cape', name: '騎士披風', type: 'cape', price: 2800, def: 10, hp: 100 },
  { id: 'star_cape', name: '星辰披風', type: 'cape', price: 10000, matk: 10, def: 16, hp: 200, sp: 50 },
  // 手套
  { id: 'cloth_gloves', name: '布手套', type: 'gloves', price: 100, atk: 2, def: 1 },
  { id: 'leather_gloves', name: '皮手套', type: 'gloves', price: 500, atk: 5, def: 3 },
  { id: 'knight_gloves', name: '騎士手套', type: 'gloves', price: 2400, atk: 11, def: 7 },
  { id: 'dragon_gloves', name: '龍鱗手套', type: 'gloves', price: 9500, atk: 20, def: 12, hp: 80 },
  // 戒指
  { id: 'copper_ring', name: '銅戒指', type: 'ring', price: 200, atk: 3 },
  { id: 'silver_ring', name: '銀戒指', type: 'ring', price: 900, atk: 7, matk: 7 },
  { id: 'mithril_ring', name: '秘銀戒指', type: 'ring', price: 4000, atk: 14, matk: 14, hp: 50 },
  { id: 'starcore_ring', name: '星核戒指', type: 'ring', price: 14000, atk: 24, matk: 24, hp: 120, sp: 40 },
  // 項鍊
  { id: 'wood_bead_necklace', name: '木珠項鍊', type: 'necklace', price: 200, hp: 30, sp: 10 },
  { id: 'silver_necklace', name: '銀項鍊', type: 'necklace', price: 1000, matk: 8, hp: 60, sp: 25 },
  { id: 'mithril_necklace', name: '秘銀項鍊', type: 'necklace', price: 4500, atk: 10, matk: 16, hp: 120, sp: 50 },
  { id: 'starcore_necklace', name: '星核項鍊', type: 'necklace', price: 16000, atk: 18, matk: 28, hp: 220, sp: 90 },
];

const world = { width: 1600, height: 1200 };

module.exports = { maps, monsters, jobs, skills, shop, world };
