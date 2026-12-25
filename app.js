'use strict';
/* 《艾爾蘭物語》公開線上版前端 — 原生 JS，依後端協定原創實作 */
const $ = (id) => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rand = (a, b) => a + Math.random() * (b - a);
const randi = (a, b) => Math.floor(rand(a, b + 1));
const uid = () => 'u' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = (n) => Math.floor(n || 0).toLocaleString('zh-TW');

/* ---------------- 造型 / 職業配色 ---------------- */
const HAIR_NAMES = ['俐落短髮', '飄逸長髮', '高馬尾', '雙馬尾', '龐克頭', '丸子頭', '刺蝟頭', '齊肩短髮', '麻花辮', '捲捲頭', '側分瀏海', '雙丸子'];
const HAIR_COLORS = ['#2b2118', '#5a3a1e', '#8a5a2b', '#c98f3d', '#e8c96a', '#b03a2e', '#e06a9a', '#7a4fd0', '#3a6fd8', '#3fae8a', '#e8e8f0', '#4a4a55'];
const JOB_COLORS = { novice: '#8a9a5b', swordsman: '#b03a2e', swordman: '#b03a2e', mage: '#5a4fd0', archer: '#3f8a4d', acolyte: '#e8e0c8', thief: '#3a3a4a', merchant: '#c98f3d' };
const JOB_ICONS = { novice: '🌱', swordsman: '⚔️', swordman: '⚔️', mage: '🔮', archer: '🏹', acolyte: '✨', thief: '🗡️', merchant: '💰' };
function jobColor(job) { return JOB_COLORS[job] || '#5a7ab0'; }
function jobIcon(job) { return JOB_ICONS[job] || '⭐'; }

/* ---------------- 裝備欄位（9 欄） ---------------- */
const EQUIP_SLOTS = [
  ['weapon', '⚔️ 武器'], ['helmet', '🪖 頭盔'], ['armor', '🛡️ 盔甲'],
  ['shield', '🛡️ 盾牌'], ['shoes', '👢 鞋子'], ['cape', '🧥 披風'],
  ['gloves', '🧤 手套'], ['ring', '💍 戒指'], ['necklace', '📿 項鍊']
];
const EQUIP_TYPES = EQUIP_SLOTS.map(([slot]) => slot);
const SLOT_LABELS = Object.fromEntries(EQUIP_SLOTS);
const SLOT_NAMES = { weapon: '武器', helmet: '頭盔', armor: '盔甲', shield: '盾牌', shoes: '鞋子', cape: '披風', gloves: '手套', ring: '戒指', necklace: '項鍊' };
const emptyEquipped = () => Object.fromEntries(EQUIP_TYPES.map((slot) => [slot, null]));
function isEquippedItem(it) {
  return !!(char && it && EQUIP_TYPES.some((slot) => char.equipped[slot] === it.uid));
}

/* ---------------- 後端資料未到時的容錯預設 ---------------- */
const FALLBACK = {
  world: { width: 1600, height: 1200 },
  maps: [
    { id: 'town', name: '艾爾蘭小鎮', levelRange: '安全區', theme: 'town', desc: '冒險者的家，商店與倉庫都在這裡。' },
    { id: 'plains', name: '微風草原', levelRange: 'Lv 1–10', theme: 'plains', desc: '史萊姆與小蜜蜂出沒的和平草原。' },
    { id: 'forest', name: '迷霧森林', levelRange: 'Lv 10–20', theme: 'forest', desc: '野狼與樹精盤據的幽暗森林。' },
    { id: 'ruins', name: '古代遺跡', levelRange: 'Lv 20–35', theme: 'ruins', desc: '骷髏與石像鬼守護的遠古遺跡。' },
    { id: 'canyon', name: '熔火峽谷', levelRange: 'Lv 35–50', theme: 'canyon', desc: '熔岩流淌，火蜥蜴與熔岩巨人棲息之地。' },
    { id: 'snow', name: '霜雪高原', levelRange: 'Lv 50+', theme: 'snow', desc: '冰雪覆蓋的高原，傳說有冰霜巨龍。' }
  ],
  monsters: [
    { id: 'slime', name: '小史萊姆', map: 'plains', level: 2, hp: 45, atk: 6, def: 0, exp: 14, zeny: 12, aggressive: false, color: '#6fd86f', size: 22, shape: 'blob' },
    { id: 'bee', name: '小蜜蜂', map: 'plains', level: 8, hp: 90, atk: 14, def: 2, exp: 40, zeny: 30, aggressive: false, color: '#f2c53d', size: 20, shape: 'fly' },
    { id: 'wolf', name: '野狼', map: 'forest', level: 14, hp: 220, atk: 26, def: 5, exp: 110, zeny: 80, aggressive: false, color: '#7a7f8a', size: 26, shape: 'beast' },
    { id: 'treant', name: '樹精', map: 'forest', level: 18, hp: 380, atk: 30, def: 12, exp: 180, zeny: 130, aggressive: false, color: '#4d7a3a', size: 34, shape: 'plant' },
    { id: 'skeleton', name: '骷髏兵', map: 'ruins', level: 26, hp: 620, atk: 48, def: 14, exp: 340, zeny: 260, aggressive: true, color: '#e8e4d8', size: 28, shape: 'biped' },
    { id: 'gargoyle', name: '石像鬼', map: 'ruins', level: 33, hp: 1050, atk: 66, def: 26, exp: 620, zeny: 480, aggressive: true, color: '#6a6f7d', size: 34, shape: 'fly' },
    { id: 'salamander', name: '火蜥蜴', map: 'canyon', level: 40, hp: 1600, atk: 92, def: 30, exp: 1050, zeny: 820, aggressive: true, color: '#e05a2b', size: 32, shape: 'beast' },
    { id: 'magma', name: '熔岩巨人', map: 'canyon', level: 47, hp: 2800, atk: 124, def: 48, exp: 1850, zeny: 1500, aggressive: true, color: '#a8321e', size: 46, shape: 'biped', elite: true },
    { id: 'yeti', name: '雪怪', map: 'snow', level: 54, hp: 4200, atk: 158, def: 58, exp: 2900, zeny: 2400, aggressive: true, color: '#dfeaf5', size: 44, shape: 'biped' },
    { id: 'frost_dragon', name: '冰霜巨龍', map: 'snow', level: 65, hp: 15000, atk: 260, def: 90, exp: 12000, zeny: 12000, aggressive: true, color: '#7ac2e8', size: 62, shape: 'dragon', boss: true }
  ],
  jobs: [
    { id: 'novice', name: '初心者', secondName: '初心者', desc: '剛踏上旅途的冒險者。', statBonus: {} },
    { id: 'swordsman', name: '劍士', secondName: '騎士', desc: '攻守兼備的近戰專家。', statBonus: { str: 5, vit: 5 } },
    { id: 'mage', name: '法師', secondName: '巫師', desc: '以強大魔法與範圍攻擊著稱。', statBonus: { int: 8, dex: 2 } },
    { id: 'archer', name: '弓箭手', secondName: '獵人', desc: '遠距離精準射擊。', statBonus: { dex: 7, agi: 3 } },
    { id: 'acolyte', name: '服事', secondName: '祭司', desc: '治療與輔助的守護者。', statBonus: { int: 5, vit: 5 } },
    { id: 'thief', name: '盜賊', secondName: '刺客', desc: '敏捷暴擊，來去無蹤。', statBonus: { agi: 6, luk: 4 } },
    { id: 'merchant', name: '商人', secondName: '鐵匠', desc: '金錢就是力量，也擅長精煉。', statBonus: { str: 4, luk: 4, vit: 2 } }
  ],
  skills: [
    { id: 'bash', job: 'swordsman', name: '重擊', sp: 8, cooldown: 3, multiplier: 2.2, range: 90, type: 'attack', desc: '造成 220% 傷害。' },
    { id: 'fireball', job: 'mage', name: '火球術', sp: 12, cooldown: 4, multiplier: 2.6, range: 280, type: 'attack', desc: '造成 260% 魔法傷害。' },
    { id: 'storm', job: 'mage', name: '暴風雪', sp: 30, cooldown: 10, multiplier: 3.4, range: 280, type: 'aoe', desc: '範圍魔法攻擊。' },
    { id: 'double_strafe', job: 'archer', name: '二連矢', sp: 10, cooldown: 3, multiplier: 2.4, range: 300, type: 'attack', desc: '連射兩箭。' },
    { id: 'heal', job: 'acolyte', name: '治癒術', sp: 14, cooldown: 5, multiplier: 0, range: 0, type: 'heal', desc: '回復大量 HP。' },
    { id: 'blessing', job: 'acolyte', name: '祝福', sp: 20, cooldown: 30, multiplier: 0, range: 0, type: 'buff', desc: '30 秒內攻擊與防禦提升。' },
    { id: 'sonic_blow', job: 'thief', name: '音速投擲', sp: 12, cooldown: 4, multiplier: 2.8, range: 110, type: 'attack', desc: '高速連擊。' },
    { id: 'mammonite', job: 'merchant', name: '金錢攻擊', sp: 5, cooldown: 3, multiplier: 3.2, range: 90, type: 'attack', desc: '消耗 Zeny 造成高傷害。', zenyCost: 200 },
    { id: 'first_aid', job: 'novice', name: '急救', sp: 5, cooldown: 8, multiplier: 0, range: 0, type: 'heal', desc: '回復少量 HP。' }
  ],
  shop: [
    { id: 'red_potion', name: '紅色藥水', type: 'potion', price: 50, healPct: 30 },
    { id: 'orange_potion', name: '橙色藥水', type: 'potion', price: 150, healPct: 60 },
    { id: 'blue_potion', name: '藍色藥水', type: 'potion', price: 120, spPct: 50 },
    { id: 'wood_sword', name: '木劍', type: 'weapon', price: 300, atk: 12 },
    { id: 'iron_sword', name: '鐵劍', type: 'weapon', price: 1500, atk: 32 },
    { id: 'mithril_blade', name: '秘銀之刃', type: 'weapon', price: 8000, atk: 68 },
    { id: 'cloth_armor', name: '布衣', type: 'armor', price: 250, def: 6 },
    { id: 'chain_armor', name: '鎖子甲', type: 'armor', price: 1800, def: 18 },
    { id: 'plate_armor', name: '板金鎧甲', type: 'armor', price: 9000, def: 38 }
  ]
};

/* ---------------- 全域狀態 ---------------- */
let DATA = JSON.parse(JSON.stringify(FALLBACK));
let token = localStorage.getItem('elan_token') || '';
let username = localStorage.getItem('elan_user') || '';
let save = null;            // {characters,activeSlot,sharedWarehouse,version}
let char = null;            // 目前角色（save.characters[activeSlot] 參照）
let derived = null;         // 推導屬性
let ws = null, wsOpen = false, playerId = null, reconnectTimer = null, reconnectDelay = 1000, pingTimer = null;
let players = [];           // 其他玩家（presence）
let monsters = [];          // 目前地圖怪物實體（伺服器或本地模擬）
let localMode = true;       // 未連上伺服器時本地模擬怪物，連上後切換為伺服器權威
let chatLog = [];
let bubbles = {};           // name -> {text,until}
let floaters = [];          // 傷害飄字
let fxEffects = [];         // 世界特效（投射物/命中火花/光圈），performance.now 時鐘
let myAttackAnim = null;    // {at, dur, type} 自己攻擊動畫
let playerAnims = {};       // 其他玩家 id -> {at, dur, type, facing}
let myHurtAt = 0;           // 自己受傷時間（紅閃/後仰）
let playerWalkState = {};   // 其他玩家 id -> {x, y, phase, at} 推測走路動畫
let moveTarget = null, targetMonsterId = null, keys = {};
let autoBattle = false;
let lastAttackAt = 0, lastMoveSentAt = 0, lastJoinSentAt = 0;
let lastPotionAtByKind = {};   // 紅/橙/藍各自 800ms 間隔，互不擋
let manualTargetId = null;     // 玩家手動點選的目標（自動戰鬥不因指定清單而丟棄）
let autoMoveSuppress = false;  // 自動中手動點地面移動：到達前暫停選怪
let autoStandbyAt = 0;         // 無目標待命提醒節流
let lastSkillCastAt = 0;       // 自動技能全域間隔，避免同幀連放
let wasMoving = false;
let skillCooldowns = {};    // skillId -> readyAt timestamp
let buffUntil = 0;
let facing = 1, walkPhase = 0, moving = false;
let camera = { x: 0, y: 0 };
let panelTab = 'character';
let party = null;           // {id, leaderId, members:[...]}，以伺服器 party_update 為準
let chatChannel = 'world';  // 'world' | 'party'
let partyInviteFromId = null, partyInviteTimer = null;
let authMode = 'login';
let createSel = { slot: -1, hairStyle: 0, hairColor: HAIR_COLORS[1] };
let saveTimer = null, inGame = false, lastFrame = performance.now(), lastTickSecond = 0;

const WORLD = () => DATA.world || { width: 1600, height: 1200 };
const mapDef = (id) => DATA.maps.find((m) => m.id === id) || DATA.maps[0];
const monsterDef = (id) => DATA.monsters.find((m) => m.id === id);
const jobDef = (id) => DATA.jobs.find((j) => j.id === id) || { id: id || 'novice', name: id || '初心者', secondName: id || '初心者', desc: '', statBonus: {} };
function jobName(c) { const j = jobDef(c.job); return c.secondJob && j.secondName ? j.secondName : j.name; }
function mySkills() {
  if (!char) return [];
  return DATA.skills.filter((s) => s.job === char.job || s.job === 'novice' || s.job === 'all' || !s.job);
}
function isMoneySkill(s) { return (s.zenyCost && s.zenyCost > 0) || /金錢|mammonite/i.test(s.name + s.id); }

/* ---------------- 存檔 ---------------- */
function newCharacter(name, hairStyle, hairColor) {
  return {
    name, hairStyle, hairColor, level: 1, exp: 0, jobLevel: 1, jobExp: 0,
    job: 'novice', secondJob: false,
    stats: { str: 5, agi: 5, vit: 5, int: 5, dex: 5, luk: 5 }, points: 0,
    hp: 9999, sp: 9999, zeny: 500, map: 'town', x: 800, y: 650,
    inventory: [], equipped: emptyEquipped(),
    potions: { red: 10, orange: 0, blue: 5 },
    settings: { autoHpPct: 80, autoSpPct: 30, autoBlue: true, targetMonsters: [], autoSkills: {} },
    quest: null, chainStep: 0, chainCount: 0,
    storyStep: 0, storyCount: 0, storyIntroSeen: false,
    warehouse: { items: [], zeny: 0 }, lastSeen: Date.now(), kills: 0,
    offlineAuto: null, offlineReport: null
  };
}
function normalizeSave(s) {
  if (!s || typeof s !== 'object') s = {};
  if (!Array.isArray(s.characters)) s.characters = [];
  s.characters = s.characters.slice(0, 6).map((c) => (c ? Object.assign(newCharacter(c.name || '冒險者', 0, HAIR_COLORS[1]), c) : null));
  while (s.characters.length < 6) s.characters.push(null);
  let typeByName = null; // 供共用倉庫修正舊物品類型用
  s.characters.forEach((c) => {
    if (!c) return;
    c.stats = Object.assign({ str: 5, agi: 5, vit: 5, int: 5, dex: 5, luk: 5 }, c.stats || {});
    c.potions = Object.assign({ red: 0, orange: 0, blue: 0 }, c.potions || {});
    c.settings = Object.assign({ autoHpPct: 80, autoSpPct: 30, autoBlue: true, targetMonsters: [], autoSkills: {} }, c.settings || {});
    c.equipped = Object.assign(emptyEquipped(), c.equipped || {}); // 舊存檔補齊新欄位，舊武器/盔甲保留
    // 依名稱修正舊物品類型（例如更新前掉的古木盾被記成盔甲）
    if (typeof DATA !== 'undefined' && DATA.shop) {
      if (!typeByName) {
        typeByName = {};
        DATA.shop.forEach((x) => { if (EQUIP_TYPES.includes(x.type)) typeByName[x.name] = x.type; });
        (DATA.monsters || []).forEach((m) => { if (m.drop && EQUIP_TYPES.includes(m.drop.type)) typeByName[m.drop.name] = m.drop.type; });
      }
      // 背包與個人倉庫都要修正，否則倉庫取出舊裝備又會變回盔甲
      [c.inventory, c.warehouse && c.warehouse.items].forEach((items) => {
        if (!Array.isArray(items)) return;
        items.forEach((it) => {
          if (it && typeByName[it.name] && EQUIP_TYPES.includes(it.type)) it.type = typeByName[it.name];
        });
      });
    }
    // 修正舊版把頭盔/盾牌/項鍊等都塞進盔甲欄的問題：依物品類型搬回正確欄位
    if (Array.isArray(c.inventory)) {
      EQUIP_TYPES.forEach((slot) => {
        const uidEq = c.equipped[slot];
        if (!uidEq) return;
        const it = c.inventory.find((i) => i.uid === uidEq);
        if (it && EQUIP_TYPES.includes(it.type) && it.type !== slot) {
          if (!c.equipped[it.type]) c.equipped[it.type] = uidEq;
          c.equipped[slot] = null;
        }
      });
    }
    // 修正重複 uid：同 uid 會讓鑲嵌/賣出抓到錯的物品
    if (Array.isArray(c.inventory)) {
      const seenUids = new Set();
      c.inventory.forEach((it) => {
        if (!it) return;
        if (!it.uid || seenUids.has(it.uid)) it.uid = uid();
        seenUids.add(it.uid);
      });
    }
    c.warehouse = Object.assign({ items: [], zeny: 0 }, c.warehouse || {});
    if (!Array.isArray(c.inventory)) c.inventory = [];
    if (!Array.isArray(c.warehouse.items)) c.warehouse.items = [];
    // 主線故事欄位（舊存檔補預設）
    c.storyStep = Number.isInteger(c.storyStep) ? Math.min(10, Math.max(0, c.storyStep)) : 0;
    c.storyCount = Number.isInteger(c.storyCount) && c.storyCount > 0 ? c.storyCount : 0;
    c.storyIntroSeen = !!c.storyIntroSeen;
    c.offlineAuto = (c.offlineAuto && typeof c.offlineAuto === 'object') ? c.offlineAuto : null;
    c.offlineReport = (c.offlineReport && typeof c.offlineReport === 'object') ? c.offlineReport : null;
  });
  if (typeof s.activeSlot !== 'number' || s.activeSlot < 0 || s.activeSlot > 5) s.activeSlot = 0;
  s.sharedWarehouse = Object.assign({ items: [], zeny: 0 }, s.sharedWarehouse || {});
  if (!Array.isArray(s.sharedWarehouse.items)) s.sharedWarehouse.items = [];
  // 共用倉庫的舊裝備同樣依名稱修正類型
  if (typeByName) s.sharedWarehouse.items.forEach((it) => {
    if (it && typeByName[it.name] && EQUIP_TYPES.includes(it.type)) it.type = typeByName[it.name];
  });
  s.version = 1;
  s.savedAt = typeof s.savedAt === 'number' ? s.savedAt : 0;
  return s;
}
/* 存檔保險：本機備份 + 失敗重試 + 登入過期提示。
   （舊版 putSave 不看回應狀態，token 失效/離線時靜默失敗，玩家以為有存檔其實沒有。） */
let saveRetryTimer = null, saveFailNotifiedAt = 0;
// 只有成功讀到伺服器存檔（或本機備份）後才允許寫入，避免讀取失敗時的空存檔覆蓋真進度。
let saveLoaded = false;
let saveBaseAt = 0; // 本機進度所依據的伺服器存檔時間，防舊分頁覆蓋新進度
const progressScoreOf = (sv) => ((sv && sv.characters) || []).reduce((sum, c) => sum + (c ? (c.level || 1) * 1000000 + (c.exp || 0) * 10 + (c.zeny || 0) : 0), 0);
function backupSaveLocal() {
  if (!save || !username || !saveLoaded) return;
  try {
    const key = 'elan_save_backup_' + username;
    const raw = localStorage.getItem(key);
    if (raw) {
      const old = JSON.parse(raw);
      const oldChars = old && Array.isArray(old.characters) ? old.characters.filter(Boolean).length : 0;
      const newChars = Array.isArray(save.characters) ? save.characters.filter(Boolean).length : 0;
      // 空存檔或較舊的存檔永遠不能覆蓋已有角色的備份。
      if (newChars === 0 && oldChars > 0) return;
      if ((old.savedAt || 0) > (save.savedAt || 0)) return;
    }
    localStorage.setItem(key, JSON.stringify(save));
  } catch (e) { /* 忽略 */ }
}
// 開著自動戰鬥（野外）時持續更新離線打怪旗標，startedAt 約等於最後在線時刻；
// 關頁面後伺服器依此結算離線收益（上限 8 小時）。
function awayFromGame() { return document.hidden || !document.hasFocus(); }
function touchOfflineAuto() {
  if (!char || awayFromGame()) return;
  if (autoBattle && char.map !== 'town' && char.hp > 0) {
    char.offlineAuto = { on: true, map: char.map, startedAt: Date.now() };
  }
}
function scheduleSave() {
  if (!save || !token || !saveLoaded) return;
  if (char) char.lastSeen = Date.now();
  touchOfflineAuto();
  save.savedAt = Date.now();
  backupSaveLocal();
  clearTimeout(saveTimer);
  saveTimer = setTimeout(putSave, 800);
}
async function putSave(force) {
  if (!save || !token || !saveLoaded) return;
  if (!force && awayFromGame()) return;
  backupSaveLocal();
  try {
    const sentSavedAt = save.savedAt || 0;
    const bodyText = JSON.stringify({ save, baseSavedAt: saveBaseAt });
    const res = await fetch('/api/save', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
      body: bodyText,
      // keepalive 請求有 64KB 上限，存檔太大時改用一般請求避免直接失敗
      keepalive: bodyText.length < 60000
    });
    if (res.status === 401) {
      // 登入失效時重試也沒用：進度留在本機備份，重新登入後 loadSave 會自動還原並同步。
      clearTimeout(saveRetryTimer); saveRetryTimer = null;
      if (typeof toast === 'function') toast('⚠️ 登入已過期，進度已備份在本機，請重新登入後繼續');
      return;
    }
    if (res.status === 409) {
      // 伺服器有較新進度（例如掛機結算或其他分頁）：改用伺服器進度，不回溯
      try {
        const data = await res.json();
        if (data && data.save) {
          const serverSave = normalizeSave(data.save);
          if (progressScoreOf(save) > progressScoreOf(serverSave)) {
            // 本機進度比伺服器多（例如結算 based on 舊存檔）：保留本機，重新上傳
            saveBaseAt = serverSave.savedAt || 0;
            save.savedAt = Date.now();
            setTimeout(() => putSave(true), 300);
            return;
          }
          const slot = save.activeSlot;
          save = serverSave;
          saveBaseAt = save.savedAt || 0;
          if (inGame && save.characters[slot]) {
            char = save.characters[slot];
            calcDerived(); buildHotbar(); updateHud(); sendJoin(true);
          }
          backupSaveLocal();
          if (typeof toast === 'function') toast('💾 已同步伺服器最新進度');
        }
      } catch (e) { /* 下次存檔再同步 */ }
      return;
    }
    if (!res.ok) throw new Error('save http ' + res.status);
    saveBaseAt = Math.max(saveBaseAt, sentSavedAt);
    clearTimeout(saveRetryTimer); saveRetryTimer = null;
  } catch (e) {
    // 失敗自動重試（進度已備份在本機，不跳提醒打擾玩家）
    clearTimeout(saveRetryTimer);
    saveRetryTimer = setTimeout(putSave, 5000);
  }
}
function flushSave() {
  if (!save || !token || !saveLoaded) return;
  if (char) char.lastSeen = Date.now();
  touchOfflineAuto();
  save.savedAt = Date.now();
  backupSaveLocal();
  putSave(true);
}
window.addEventListener('beforeunload', flushSave);
window.addEventListener('pagehide', flushSave);
let hiddenAt = 0, settlingResume = false;
window.addEventListener('blur', () => { if (!hiddenAt) { hiddenAt = Date.now(); flushSave(); } });
window.addEventListener('focus', () => settleOnReturn());
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { if (!hiddenAt) hiddenAt = Date.now(); flushSave(); return; }
  settleOnReturn();
});
function settleOnReturn() {
  // 切回遊戲畫面：離開超過 1 分鐘且開著自動戰鬥，向伺服器結算離線打怪
  if (!inGame || !token || !saveLoaded || !autoBattle || settlingResume) return;
  if (!hiddenAt || Date.now() - hiddenAt < 30000) return;
  settlingResume = true;
  (async () => {
    try {
      const { ok, data } = await apiFetch('/api/save', { headers: { Authorization: 'Bearer ' + token } });
      if (ok && data && data.save) {
        const slot = save.activeSlot;
        const fresh = normalizeSave(data.save);
        const freshChar = fresh.characters[slot];
        if (freshChar && freshChar.offlineReport && progressScoreOf(fresh) >= progressScoreOf(save)) {
          save = fresh; char = freshChar; saveBaseAt = save.savedAt || 0;
          calcDerived(); buildHotbar(); updateHud(); sendJoin(true);
          offlineSettlement();
        }
      }
    } catch (e) { /* 結算失敗下次登入再結算 */ }
    settlingResume = false;
    hiddenAt = 0;
    scheduleSave(); // 恢復 heartbeat，繼續累積下一次離線
  })();
}
// 每 15 秒自動存檔一次，長時間掛機也不怕
setInterval(() => { if (inGame && save && token && !awayFromGame()) scheduleSave(); }, 15000);

/* ---------------- 屬性推導 ---------------- */
function equippedItem(slot) {
  if (!char || !char.equipped[slot]) return null;
  return char.inventory.find((i) => i.uid === char.equipped[slot]) || null;
}
function itemStat(it, key) {
  if (!it) return 0;
  let v = (it[key] || 0) * (1 + (it.refine || 0) * 0.12); // 精煉每級 +12%
  if (it.card && it.card[key]) v += it.card[key]; // 鑲嵌卡片加成
  return Math.round(v);
}
function itemAtk(it) { return itemStat(it, 'atk'); }
function itemDef(it) { return itemStat(it, 'def'); }
// 全部已裝備物品的屬性總和（atk/matk/def/hp/sp）
function equippedStatSum(key) {
  return EQUIP_TYPES.reduce((sum, slot) => sum + itemStat(equippedItem(slot), key), 0);
}
function calcDerived() {
  if (!char) return null;
  const st = char.stats, bonus = jobDef(char.job).statBonus || {};
  const g = (k) => (st[k] || 0) + (bonus[k] || 0) * (char.secondJob ? 2 : 1);
  const weapon = equippedItem('weapon');
  const buffMul = Date.now() < buffUntil ? 1.2 : 1;
  const maxHp = Math.round(120 + char.level * 22 + g('vit') * 14 + ((char.job === 'swordsman' || char.job === 'swordman') ? char.level * 8 : 0) + equippedStatSum('hp'));
  const maxSp = Math.round(50 + char.level * 7 + g('int') * 9 + equippedStatSum('sp'));
  const atk = Math.round((12 + (char.job === 'archer' ? g('dex') * 2.2 + g('str') * 0.6 : g('str') * 2.2 + g('dex') * 0.6) + char.level * 1.5 + equippedStatSum('atk')) * buffMul);
  // matk：裝備 matk 全額 + 武器 atk 的 0.6（保留舊法杖只有 atk 時的魔攻）
  const matk = Math.round((12 + g('int') * 2.8 + char.level * 1.5 + equippedStatSum('matk') + itemAtk(weapon) * 0.6) * buffMul);
  const def = Math.round((g('vit') * 0.7 + equippedStatSum('def')) * buffMul);
  const range = (char.job === 'archer' || char.job === 'mage') ? 260 : 78;
  const atkInterval = clamp(950 - g('agi') * 12, 380, 950);
  const crit = clamp(3 + g('luk') * 0.5, 3, 60);
  derived = { maxHp, maxSp, atk, matk, def, range, atkInterval, crit, eff: { str: g('str'), agi: g('agi'), vit: g('vit'), int: g('int'), dex: g('dex'), luk: g('luk') } };
  char.hp = clamp(char.hp, 0, maxHp);
  char.sp = clamp(char.sp, 0, maxSp);
  return derived;
}
const expNeed = (lv) => Math.round(60 * Math.pow(lv, 1.55));
const jobExpNeed = (lv) => Math.round(40 * Math.pow(lv, 1.45));

/* ---------------- API（含喚醒重試） ---------------- */
async function apiFetch(path, opts, onSlow) {
  let slowTimer = setTimeout(() => { if (onSlow) onSlow(); }, 2500);
  try {
    const res = await fetch(path, opts);
    clearTimeout(slowTimer);
    let data = {};
    try { data = await res.json(); } catch (e) { /* 非 JSON */ }
    return { ok: res.ok, status: res.status, data };
  } catch (e) {
    clearTimeout(slowTimer);
    throw e;
  }
}
async function loadData() {
  try {
    const { ok, data } = await apiFetch('/api/data', {});
    if (ok && data && Array.isArray(data.maps) && data.maps.length) {
      DATA = {
        maps: data.maps,
        monsters: Array.isArray(data.monsters) ? data.monsters : FALLBACK.monsters,
        jobs: Array.isArray(data.jobs) && data.jobs.length ? data.jobs : FALLBACK.jobs,
        skills: Array.isArray(data.skills) ? data.skills : FALLBACK.skills,
        shop: Array.isArray(data.shop) ? data.shop : FALLBACK.shop,
        world: data.world && data.world.width ? data.world : FALLBACK.world
      };
    }
  } catch (e) { /* 用容錯預設資料，遊戲仍可開啟 */ }
}
async function loadSave(onSlow) {
  saveLoaded = false;
  let lastErr = null;
  // 伺服器喚醒/重新部署時讀取可能暫時失敗，先重試，不要直接當成沒有存檔。
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const { ok, status, data } = await apiFetch('/api/save', { headers: { Authorization: 'Bearer ' + token } }, onSlow);
      if (status === 401) throw new Error('登入已過期，請重新登入');
      if (!ok) throw new Error((data && data.error) || '讀取存檔失敗');
      save = normalizeSave(data ? data.save : null);
      saveBaseAt = save.savedAt || 0;
      saveLoaded = true;
      try {
        const raw = username && localStorage.getItem('elan_save_backup_' + username);
        if (raw) {
          const local = normalizeSave(JSON.parse(raw));
          // 本機備份只有在進度真的比較多時才還原，避免舊裝置備份把等級蓋回去
          const progressScore = (sv) => (sv.characters || []).reduce((sum, c) => sum + (c ? (c.level || 1) * 100000 + (c.exp || 0) + (c.zeny || 0) : 0), 0);
          if ((local.savedAt || 0) > (save.savedAt || 0) && progressScore(local) > progressScore(save)) {
            save = local;
            setTimeout(() => { scheduleSave(); if (typeof toast === 'function') toast('💾 已還原本機備份的進度'); }, 500);
          }
        }
      } catch (e) { /* 備份損壞就用伺服器存檔 */ }
      return;
    } catch (e) {
      if (/過期/.test(e.message)) throw e;
      lastErr = e;
      if (attempt < 2) await new Promise((r) => setTimeout(r, 2500));
    }
  }
  // 伺服器讀不到時改用本機備份；連備份都沒有就擋下，絕不用空存檔進入遊戲覆蓋進度。
  try {
    const raw = username && localStorage.getItem('elan_save_backup_' + username);
    if (raw) {
      const local = normalizeSave(JSON.parse(raw));
      if (local.characters.some(Boolean)) {
        save = local;
        saveLoaded = true;
        setTimeout(() => { scheduleSave(); if (typeof toast === 'function') toast('⚠️ 伺服器存檔讀取失敗，先用本機備份進度，連線恢復會自動同步'); }, 500);
        return;
      }
    }
  } catch (e) { /* 備份損壞就往下擋 */ }
  throw lastErr || new Error('讀取存檔失敗');
}

/* ---------------- 紙娃娃繪製 ---------------- */
/* 以 (x,y) 為腳底中心，s 為縮放（1 ≈ 64px 高）。
   opts.attack = {t:0~1, type:'normal'|'attack'|'aoe'|'heal'|'buff'} 攻擊動畫進度；
   opts.hurt = 0~1 受傷進度；opts.idle = performance.now() 待機呼吸相位。
   預覽 canvas 不傳新參數時就是靜態站姿。 */
function shadeColor(hex, amt) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex || '');
  if (!m) return hex || '#888';
  const n = parseInt(m[1], 16);
  const ch = (v) => clamp(Math.round(amt >= 0 ? v + (255 - v) * amt : v * (1 + amt)), 0, 255);
  return 'rgb(' + ch(n >> 16 & 255) + ',' + ch(n >> 8 & 255) + ',' + ch(n & 255) + ')';
}
const lerpN = (a, b, t) => a + (b - a) * t;
/* 關鍵影格插值：keys = [[t, value], ...]，段內 smoothstep */
function animKey(t, keys) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    if (t <= keys[i][0]) {
      const p = (t - keys[i - 1][0]) / Math.max(0.0001, keys[i][0] - keys[i - 1][0]);
      return lerpN(keys[i - 1][1], keys[i][1], p * p * (3 - 2 * p));
    }
  }
  return keys[keys.length - 1][1];
}
function drawStarShape(ctx, x, y, r, color) {
  ctx.fillStyle = color; ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r;
    const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath(); ctx.fill();
}
function drawCharacter(ctx, x, y, s, opts) {
  const o = Object.assign({ hairStyle: 0, hairColor: HAIR_COLORS[1], job: 'novice', facing: 1, walk: 0, secondJob: false }, opts || {});
  const f = o.facing >= 0 ? 1 : -1;
  const job = o.job;
  const isCaster = job === 'mage' || job === 'acolyte';
  const isArcher = job === 'archer';
  const atk = o.attack && typeof o.attack.t === 'number' ? o.attack : null;
  const at = atk ? clamp(atk.t, 0, 1) : 0;
  const aType = atk ? (atk.type || 'normal') : null;
  const isSkill = aType === 'attack' || aType === 'aoe';
  const hurtP = typeof o.hurt === 'number' ? clamp(o.hurt, 0, 1) : -1;
  const hurtK = hurtP >= 0 ? Math.sin(hurtP * Math.PI) : 0;
  const walking = Math.abs(o.walk) > 0.01;
  const bob = walking ? Math.abs(Math.sin(o.walk)) * 3 : 0;
  const breathe = !walking && o.idle ? Math.sin(o.idle / 560) * 0.9 : 0;

  /* 攻擊姿勢關鍵影格：蓄力(0~.3) → 揮出(.3~.55) → 收招(.55~1) */
  let armTheta = 1.14 + (walking ? Math.sin(o.walk) * 0.38 : Math.sin((o.idle || 0) / 560) * 0.05);
  let weaponRot = isCaster ? 0.18 : 0.5;
  let lunge = 0, lean = 0, bowPull = 0, castGlow = 0;
  let backHand = { x: -15, y: -30 + (walking ? Math.sin(o.walk) * 4.5 : 0) };
  if (atk) {
    if (aType === 'heal' || aType === 'buff') {
      armTheta = animKey(at, [[0, 1.14], [0.35, -1.5], [0.7, -1.7], [1, 1.14]]);
      weaponRot = animKey(at, [[0, 0.18], [0.35, -0.25], [0.7, -0.4], [1, 0.18]]);
      castGlow = Math.sin(Math.min(at / 0.8, 1) * Math.PI);
      lean = -0.04 * castGlow;
    } else if (isArcher) {
      armTheta = animKey(at, [[0, 1.14], [0.3, 0.05], [0.8, 0.05], [1, 1.14]]);
      weaponRot = animKey(at, [[0, 0.5], [0.3, 0.05], [0.8, 0.05], [1, 0.5]]);
      bowPull = animKey(at, [[0, 0], [0.45, 1], [0.55, 0], [1, 0]]);
      const pullHand = animKey(at, [[0, 0], [0.45, 1], [0.55, 0.25], [1, 0]]);
      backHand = { x: lerpN(-15, 1, pullHand), y: lerpN(-30, -47, pullHand) };
      lunge = at > 0.55 ? -2.5 * Math.sin((at - 0.55) / 0.45 * Math.PI) : 1.5 * Math.min(at / 0.3, 1);
      lean = 0.05 * Math.min(at / 0.3, 1) * (at > 0.8 ? (1 - at) / 0.2 : 1);
    } else if (isCaster) {
      armTheta = animKey(at, [[0, 1.14], [0.3, -1.55], [0.55, 0.15], [1, 1.14]]);
      weaponRot = animKey(at, [[0, 0.18], [0.3, -0.35], [0.55, 1.05], [1, 0.18]]);
      castGlow = animKey(at, [[0, 0], [0.3, 0.7], [0.55, 1], [1, 0]]);
      lunge = (isSkill ? 5 : 3.5) * Math.sin(Math.min(at / 0.6, 1) * Math.PI);
      lean = 0.07 * Math.sin(Math.min(at / 0.6, 1) * Math.PI);
    } else { /* 近戰揮擊：劍士/盜賊/商人/初心者 */
      const big = isSkill ? 1.25 : 1;
      armTheta = animKey(at, [[0, 1.14], [0.3, -1.95 * big], [0.55, 0.32], [1, 1.14]]);
      weaponRot = animKey(at, [[0, 0.5], [0.3, -0.75 * big], [0.55, 1.4], [1, 0.5]]);
      lunge = (isSkill ? 10 : 7) * Math.sin(Math.min(at / 0.62, 1) * Math.PI);
      lean = 0.13 * Math.sin(Math.min(at / 0.62, 1) * Math.PI);
      backHand = { x: -15 - lunge * 0.35, y: -30 - lunge * 0.25 };
    }
  }
  const shoulder = { x: 9.5, y: -44 };
  const hand = { x: shoulder.x + Math.cos(armTheta) * 16.5, y: shoulder.y + Math.sin(armTheta) * 16.5 };

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(f * s, s);
  // 影子（隨跳動縮放）
  const shK = 1 - bob * 0.05;
  ctx.fillStyle = 'rgba(0,0,0,.25)';
  ctx.beginPath(); ctx.ellipse(0, 2, 16 * shK, 5 * shK, 0, 0, Math.PI * 2); ctx.fill();
  // 突進 / 後仰 / 前傾（純視覺偏移，不動邏輯座標）
  ctx.translate(lunge - hurtK * 5, -bob + breathe * 0.4);
  ctx.rotate(lean - hurtK * 0.09);

  const equip = o.equip || {};
  const body = jobColor(job);
  const bodyDark = shadeColor(body, -0.32), bodyLight = shadeColor(body, 0.28);
  const outline = 'rgba(43,30,38,.55)';
  const skin = '#ffd9b3', skinDark = '#f0b98c';

  /* 背後配件：披風 / 箭筒 / 兜帽 */
  if (equip.cape || job === 'swordsman' || job === 'swordman' || (o.secondJob && job === 'mage')) {
    const sway = walking ? Math.sin(o.walk) * 3 : Math.sin((o.idle || 0) / 700) * 1.6;
    const capeCol = equip.cape
      ? (/星辰|星核/.test(equip.cape) ? '#5a4a9e' : /騎士|龍鱗/.test(equip.cape) ? '#3a5a9e' : /旅行/.test(equip.cape) ? '#4a7a4e' : '#8a6a48')
      : shadeColor(body, -0.45);
    const capeGrad = ctx.createLinearGradient(0, -47, 0, -8);
    capeGrad.addColorStop(0, shadeColor(capeCol, 0.18)); capeGrad.addColorStop(1, shadeColor(capeCol, -0.3));
    ctx.fillStyle = capeGrad;
    ctx.beginPath();
    ctx.moveTo(-8, -47); ctx.quadraticCurveTo(-19, -34, -17 + sway, -12);
    ctx.quadraticCurveTo(-9, -17, -4, -13); ctx.quadraticCurveTo(-7, -30, -3, -46);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = outline; ctx.lineWidth = 1.3; ctx.stroke();
  }
  if (isArcher) { /* 箭筒 */
    ctx.save(); ctx.translate(-11, -40); ctx.rotate(0.5);
    ctx.fillStyle = '#7a4a22'; ctx.fillRect(-4, -12, 8, 22);
    ctx.strokeStyle = outline; ctx.lineWidth = 1.2; ctx.strokeRect(-4, -12, 8, 22);
    ctx.strokeStyle = '#d8c9a8'; ctx.lineWidth = 1.6;
    [-2.5, 0, 2.5].forEach((dx) => { ctx.beginPath(); ctx.moveTo(dx, -12); ctx.lineTo(dx, -19); ctx.stroke(); });
    ctx.fillStyle = '#e05a7a';
    [-2.5, 0, 2.5].forEach((dx) => { ctx.beginPath(); ctx.moveTo(dx, -19); ctx.lineTo(dx - 2.4, -15); ctx.lineTo(dx + 2.4, -15); ctx.fill(); });
    ctx.restore();
  }
  if (job === 'thief') { /* 兜帽（在頭後） */
    ctx.fillStyle = shadeColor(body, -0.15);
    ctx.beginPath(); ctx.arc(-1, -60, 16, Math.PI * 0.6, Math.PI * 1.75);
    ctx.quadraticCurveTo(-14, -44, -7, -42); ctx.quadraticCurveTo(-12, -54, -9, -62);
    ctx.closePath(); ctx.fill();
  }

  /* 後手臂（身體後方） */
  ctx.strokeStyle = bodyDark; ctx.lineWidth = 6.5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-9.5, -44); ctx.lineTo(backHand.x, backHand.y); ctx.stroke();
  ctx.fillStyle = skin;
  ctx.beginPath(); ctx.arc(backHand.x, backHand.y, 3.6, 0, Math.PI * 2); ctx.fill();
  if (job === 'thief' && !atk) drawWeapon(ctx, 'thief', backHand.x, backHand.y, 2.6, {});

  /* 腿與鞋 */
  const legSwing = walking ? Math.sin(o.walk) * 7 : 0;
  const pants = job === 'mage' || job === 'acolyte' ? shadeColor(body, -0.1) : '#4a3a5a';
  ctx.strokeStyle = pants; ctx.lineWidth = 7.5;
  ctx.beginPath(); ctx.moveTo(-5, -22); ctx.lineTo(-5 + legSwing, -3); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(5, -22); ctx.lineTo(5 - legSwing, -3); ctx.stroke();
  const shoeCol = equip.shoes ? (/疾風/.test(equip.shoes) ? '#7ab8d8' : /騎士/.test(equip.shoes) ? '#8a93a8' : /皮/.test(equip.shoes) ? '#7a4a26' : '#a8895a') : '#5a3a22';
  [[-5 + legSwing], [5 - legSwing]].forEach(([fx]) => {
    ctx.fillStyle = shoeCol;
    ctx.beginPath(); ctx.ellipse(fx + 2, -2.4, 6.4, 3.6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = outline; ctx.lineWidth = 1.1; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.35)';
    ctx.beginPath(); ctx.ellipse(fx + 3.5, -3.8, 2.6, 1.3, -0.3, 0, Math.PI * 2); ctx.fill();
  });

  /* 身體：漸層 + 描邊（法師/服事長袍下襬較寬） */
  const robe = isCaster;
  const hemW = robe ? 15 : 12.5, hemY = robe ? -15 : -23;
  const grad = ctx.createLinearGradient(0, -52, 0, hemY);
  grad.addColorStop(0, bodyLight); grad.addColorStop(0.45, body); grad.addColorStop(1, bodyDark);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(-hemW, hemY); ctx.lineTo(-10.5, -46);
  ctx.quadraticCurveTo(0, -53, 10.5, -46);
  ctx.lineTo(hemW, hemY); ctx.quadraticCurveTo(0, hemY + 5, -hemW, hemY);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = outline; ctx.lineWidth = 1.6; ctx.stroke();
  /* 側面陰影 */
  ctx.fillStyle = 'rgba(0,0,0,.13)';
  ctx.beginPath();
  ctx.moveTo(4, -50); ctx.quadraticCurveTo(11, -48, hemW - 1, hemY + 1);
  ctx.quadraticCurveTo(6, hemY + 4, 3, hemY + 2); ctx.closePath(); ctx.fill();

  /* 職業服裝細節 */
  if (job === 'swordsman' || job === 'swordman') { /* 胸甲 + 肩甲 */
    ctx.fillStyle = '#d7dee9';
    ctx.beginPath();
    ctx.moveTo(-8, -47); ctx.quadraticCurveTo(0, -51, 8, -47); ctx.lineTo(7, -33);
    ctx.quadraticCurveTo(0, -30, -7, -33); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(70,85,110,.7)'; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.strokeStyle = 'rgba(120,140,170,.8)';
    ctx.beginPath(); ctx.moveTo(0, -49); ctx.lineTo(0, -32); ctx.stroke();
    drawStarShape(ctx, 0, -41, 3.4, '#c98f3d');
    [[-11.5], [11.5]].forEach(([px]) => {
      ctx.fillStyle = '#c3cedd';
      ctx.beginPath(); ctx.ellipse(px, -46, 5.6, 4.4, px < 0 ? 0.5 : -0.5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(70,85,110,.7)'; ctx.stroke();
    });
  } else if (job === 'mage') { /* 星星袍紋 */
    drawStarShape(ctx, -5, -36, 2.6, 'rgba(255,231,150,.95)');
    drawStarShape(ctx, 5.5, -28, 2.1, 'rgba(255,231,150,.8)');
    drawStarShape(ctx, 1, -20, 1.7, 'rgba(255,231,150,.65)');
  } else if (job === 'acolyte') { /* 白袍金邊 + 十字飾 */
    ctx.strokeStyle = '#d9a83d'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-hemW + 2, hemY + 1); ctx.quadraticCurveTo(0, hemY + 6, hemW - 2, hemY + 1); ctx.stroke();
    ctx.strokeStyle = 'rgba(160,130,80,.65)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(0, -47); ctx.lineTo(0, hemY + 2); ctx.stroke();
    ctx.fillStyle = '#d9a83d';
    ctx.fillRect(-1.1, -42, 2.2, 7); ctx.fillRect(-3.2, -40, 6.4, 2.2);
  } else if (job === 'thief') { /* 交叉綁帶 */
    ctx.strokeStyle = '#6a4a2b'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-8, -47); ctx.lineTo(8, -32); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(8, -47); ctx.lineTo(-8, -32); ctx.stroke();
    ctx.fillStyle = '#cfd8e6'; ctx.beginPath(); ctx.arc(0, -39.5, 2.4, 0, Math.PI * 2); ctx.fill();
  } else if (job === 'merchant') { /* 圍裙 + 口袋 */
    ctx.fillStyle = '#f2e6cc';
    ctx.beginPath();
    ctx.moveTo(-7, -42); ctx.lineTo(7, -42); ctx.lineTo(8.5, -24);
    ctx.quadraticCurveTo(0, -21, -8.5, -24); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(150,115,70,.7)'; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.strokeRect(-4, -31, 8, 6);
    ctx.fillStyle = '#ffd97a'; ctx.beginPath(); ctx.arc(0, -28, 2.2, 0, Math.PI * 2); ctx.fill();
  } else if (isArcher) { /* V 領綁帶 */
    ctx.strokeStyle = '#5a3a22'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-4, -48); ctx.lineTo(3, -38); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(4, -48); ctx.lineTo(-3, -38); ctx.stroke();
  }
  /* 腰帶 + 扣環 */
  if (!robe) {
    ctx.fillStyle = '#4a3220'; ctx.fillRect(-11.5, -28.5, 23, 4.4);
    ctx.fillStyle = '#ffd97a'; ctx.fillRect(-2.6, -28.2, 5.2, 3.8);
    ctx.fillStyle = '#8a6a20'; ctx.fillRect(-1.2, -27.4, 2.4, 2.2);
  } else {
    ctx.fillStyle = shadeColor(body, -0.35); ctx.fillRect(-11, -33, 22, 3.6);
    ctx.fillStyle = '#ffd97a'; ctx.beginPath(); ctx.arc(0, -31.2, 2.3, 0, Math.PI * 2); ctx.fill();
  }
  if (job === 'merchant') { /* 腰間錢袋 */
    ctx.fillStyle = '#a86a2b';
    ctx.beginPath(); ctx.ellipse(12.5, -24, 4.6, 5.4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = outline; ctx.lineWidth = 1.1; ctx.stroke();
    ctx.fillStyle = '#ffd97a'; ctx.font = 'bold 6px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('$', 12.5, -22);
  }
  /* 領口 / 圍巾 */
  if (job === 'novice') {
    ctx.fillStyle = '#e05a5a';
    ctx.beginPath(); ctx.moveTo(-7, -49); ctx.lineTo(7, -49); ctx.lineTo(0, -39); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = outline; ctx.lineWidth = 1.1; ctx.stroke();
  } else if (isArcher) {
    ctx.fillStyle = '#e8c96a';
    ctx.beginPath(); ctx.ellipse(0, -47.5, 8.5, 3.6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(6, -46); ctx.quadraticCurveTo(13, -40 + (walking ? Math.sin(o.walk) * 2 : 0), 11, -34);
    ctx.lineTo(6.5, -35); ctx.quadraticCurveTo(8, -41, 4, -44); ctx.closePath(); ctx.fill();
  } else {
    ctx.fillStyle = o.secondJob ? '#ffd97a' : 'rgba(255,255,255,.85)';
    ctx.beginPath(); ctx.moveTo(-5.5, -49); ctx.lineTo(5.5, -49); ctx.lineTo(0, -41); ctx.closePath(); ctx.fill();
  }
  if (o.secondJob) { /* 二轉金邊肩線 */
    ctx.strokeStyle = '#ffd97a'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(-10.5, -45.5); ctx.quadraticCurveTo(0, -51, 10.5, -45.5); ctx.stroke();
  }

  /* 前手臂 + 袖口 + 手 */
  ctx.strokeStyle = body; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(shoulder.x, shoulder.y); ctx.lineTo(hand.x, hand.y); ctx.stroke();
  ctx.strokeStyle = bodyDark; ctx.lineWidth = 7;
  const cuffX = lerpN(shoulder.x, hand.x, 0.72), cuffY = lerpN(shoulder.y, hand.y, 0.72);
  ctx.beginPath(); ctx.moveTo(cuffX, cuffY); ctx.lineTo(hand.x, hand.y); ctx.stroke();
  ctx.fillStyle = equip.gloves ? (/龍鱗/.test(equip.gloves) ? '#b03a3a' : /騎士/.test(equip.gloves) ? '#9aa8c0' : '#8a5a34') : skin;
  ctx.beginPath(); ctx.arc(hand.x, hand.y, job === 'novice' && atk ? 4.6 : 3.8, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(160,100,60,.5)'; ctx.lineWidth = 1; ctx.stroke();

  /* 盾牌（裝備外觀，持在身體側面） */
  if (equip.shield) {
    const shCol = /龍鱗/.test(equip.shield) ? '#c9862e' : /騎士/.test(equip.shield) ? '#b8c6dc' : /鐵/.test(equip.shield) ? '#8d97a8' : /古木/.test(equip.shield) ? '#5a7a44' : '#9a6c3e';
    ctx.save(); ctx.translate(-15.5, -33); ctx.rotate(0.08);
    const shGrad = ctx.createLinearGradient(-8, 0, 8, 0);
    shGrad.addColorStop(0, shadeColor(shCol, 0.3)); shGrad.addColorStop(0.55, shCol); shGrad.addColorStop(1, shadeColor(shCol, -0.3));
    ctx.fillStyle = shGrad;
    ctx.beginPath();
    ctx.moveTo(-8.5, -11); ctx.quadraticCurveTo(0, -14.5, 8.5, -11);
    ctx.quadraticCurveTo(8.5, 4, 0, 13); ctx.quadraticCurveTo(-8.5, 4, -8.5, -11);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = outline; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(-5.5, -9); ctx.quadraticCurveTo(0, -11.5, 5.5, -9);
    ctx.quadraticCurveTo(5.5, 2.5, 0, 9.5); ctx.quadraticCurveTo(-5.5, 2.5, -5.5, -9); ctx.stroke();
    drawStarShape(ctx, 0, -2, 3.6, /龍鱗|騎士/.test(equip.shield) ? '#ffd97a' : 'rgba(255,255,255,.75)');
    ctx.restore();
  }
  /* 項鍊墜飾 */
  if (equip.necklace) {
    ctx.strokeStyle = 'rgba(217,168,61,.9)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(0, -49, 5.5, 0.25 * Math.PI, 0.75 * Math.PI); ctx.stroke();
    ctx.fillStyle = /星核/.test(equip.necklace) ? '#a678ff' : /秘銀/.test(equip.necklace) ? '#bfe8ff' : '#ffd97a';
    ctx.beginPath(); ctx.arc(0, -42.6, 2.3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.9)';
    ctx.beginPath(); ctx.arc(-0.7, -43.4, 0.8, 0, Math.PI * 2); ctx.fill();
  }
  /* 武器 */
  drawWeapon(ctx, job, hand.x, hand.y, weaponRot, { pull: bowPull, glow: castGlow, skill: isSkill });

  /* 揮擊弧光（近戰） */
  if (atk && !isCaster && !isArcher && aType !== 'heal' && aType !== 'buff' && at > 0.26 && at < 0.85) {
    const p = (at - 0.26) / 0.59;
    const headA = lerpN(-2.1, 0.55, Math.min(p * 1.6, 1));
    const R = isSkill ? 47 : 36;
    ctx.lineCap = 'round';
    ctx.strokeStyle = isSkill ? 'rgba(255,205,80,' + (0.75 * (1 - p)) + ')' : 'rgba(220,240,255,' + (0.7 * (1 - p)) + ')';
    ctx.lineWidth = (isSkill ? 11 : 8) * (1 - p * 0.6);
    ctx.beginPath(); ctx.arc(6, -42, R, headA - 1.15, headA); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,' + (0.85 * (1 - p)) + ')';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(6, -42, R - 7, headA - 0.95, headA); ctx.stroke();
  }
  /* 施法光暈火花 */
  if (atk && castGlow > 0.05) {
    const tipX = hand.x + Math.sin(weaponRot) * 30, tipY = hand.y - Math.cos(weaponRot) * 30;
    const col = aType === 'heal' ? '140,255,170' : aType === 'buff' ? '255,220,110' : job === 'mage' ? '180,140,255' : '255,235,160';
    ctx.fillStyle = 'rgba(' + col + ',' + (0.35 * castGlow) + ')';
    ctx.beginPath(); ctx.arc(tipX, tipY, 13 * castGlow + 4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,' + (0.8 * castGlow) + ')';
    for (let i = 0; i < 5; i++) {
      const a = at * 9 + i * (Math.PI * 2 / 5);
      ctx.beginPath(); ctx.arc(tipX + Math.cos(a) * 11, tipY + Math.sin(a) * 11, 1.8, 0, Math.PI * 2); ctx.fill();
    }
  }

  /* 頭 */
  ctx.fillStyle = skin;
  ctx.beginPath(); ctx.ellipse(-13, -59, 3, 4, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(13, -59, 3, 4, 0, 0, Math.PI * 2); ctx.fill();
  const skinGrad = ctx.createLinearGradient(0, -74, 0, -46);
  skinGrad.addColorStop(0, '#ffe6c8'); skinGrad.addColorStop(1, skinDark);
  ctx.fillStyle = skinGrad;
  ctx.beginPath(); ctx.arc(0, -60, 15, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = outline; ctx.lineWidth = 1.5; ctx.stroke();
  /* 臉：大眼+高光、眉毛、腮紅、嘴 */
  const blink = o.idle && (o.idle % 3400) > 3260;
  [-4.6, 4.6].forEach((ex) => {
    if (blink) {
      ctx.strokeStyle = '#4a3226'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(ex - 2.4, -59.5); ctx.quadraticCurveTo(ex, -57.8, ex + 2.4, -59.5); ctx.stroke();
    } else {
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.ellipse(ex, -59.5, 3.2, 4.1, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#4a2e1e';
      ctx.beginPath(); ctx.ellipse(ex + 0.4, -59.2, 2.3, 3.3, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#1d120b';
      ctx.beginPath(); ctx.ellipse(ex + 0.4, -59, 1, 1.6, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(ex + 1.1, -60.4, 0.85, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(ex - 0.3, -57.8, 0.45, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#3a2618'; ctx.lineWidth = 1.5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(ex, -60.2, 2.9, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
    }
    ctx.strokeStyle = shadeColor(o.hairColor, -0.15); ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(ex - 2.6, -64.6); ctx.quadraticCurveTo(ex, -65.8, ex + 2.6, -64.4); ctx.stroke();
  });
  ctx.fillStyle = 'rgba(245,130,150,.7)';
  ctx.beginPath(); ctx.ellipse(8.6, -54.5, 3.4, 2.1, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(-8.6, -54.5, 3.4, 2.1, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(200,130,90,.8)';
  ctx.beginPath(); ctx.arc(0.4, -56.2, 0.8, 0, Math.PI * 2); ctx.fill();
  if (atk && at > 0.3 && at < 0.65 && aType !== 'heal' && aType !== 'buff') {
    ctx.fillStyle = '#8a4a3a';
    ctx.beginPath(); ctx.ellipse(0.4, -51.8, 2.1, 2.6, 0, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.strokeStyle = '#a85a44'; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(0.4, -53.4, 3.1, 0.2 * Math.PI, 0.8 * Math.PI); ctx.stroke();
  }
  if (job === 'thief') { /* 面罩（下半臉） */
    ctx.fillStyle = 'rgba(58,58,74,.92)';
    ctx.beginPath();
    ctx.moveTo(-11, -56); ctx.quadraticCurveTo(0, -51.5, 11, -56);
    ctx.quadraticCurveTo(10, -46.5, 0, -46.8); ctx.quadraticCurveTo(-10, -46.5, -11, -56);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.25)'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(-9, -53.5); ctx.quadraticCurveTo(0, -50, 9, -53.5); ctx.stroke();
  }

  /* 髮型 + 高光層次 */
  drawHair(ctx, o.hairStyle | 0, o.hairColor);
  ctx.strokeStyle = 'rgba(255,255,255,.38)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(-1, -64, 10.5, Math.PI * 1.15, Math.PI * 1.62); ctx.stroke();
  ctx.strokeStyle = shadeColor(o.hairColor, 0.35); ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(1, -63, 11.5, Math.PI * 1.55, Math.PI * 1.88); ctx.stroke();
  /* 頭盔（裝備外觀，蓋在髮型上） */
  if (equip.helmet) {
    const cloth = /布|蘑菇/.test(equip.helmet);
    const hmCol = /龍鱗/.test(equip.helmet) ? '#c9862e' : /騎士/.test(equip.helmet) ? '#c2d0e4' : /鐵/.test(equip.helmet) ? '#99a4b8' : /蘑菇/.test(equip.helmet) ? '#d95f5f' : '#b8a888';
    const hmGrad = ctx.createLinearGradient(0, -78, 0, -60);
    hmGrad.addColorStop(0, shadeColor(hmCol, 0.32)); hmGrad.addColorStop(1, shadeColor(hmCol, -0.22));
    ctx.fillStyle = hmGrad;
    ctx.beginPath(); ctx.arc(0, -61, 14.6, Math.PI * 1.02, Math.PI * 1.98);
    ctx.quadraticCurveTo(0, -66.5, -14.6, -61); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = outline; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.fillStyle = shadeColor(hmCol, -0.18);
    ctx.beginPath(); ctx.ellipse(0, -62.5, 15.4, 3.1, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = outline; ctx.lineWidth = 1.1; ctx.stroke();
    if (cloth) {
      ctx.fillStyle = 'rgba(255,255,255,.85)';
      [[-7, -70], [3, -74], [9, -67]].forEach(([dx, dy]) => { ctx.beginPath(); ctx.arc(dx, dy, 2.4, 0, Math.PI * 2); ctx.fill(); });
    } else {
      ctx.fillStyle = /龍鱗/.test(equip.helmet) ? '#e04a4a' : '#e8c96a';
      ctx.beginPath(); ctx.moveTo(-2.4, -75.5); ctx.quadraticCurveTo(0, -84, 3.2, -75.5);
      ctx.quadraticCurveTo(0, -72.8, -2.4, -75.5); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.65)';
      ctx.beginPath(); ctx.ellipse(-6, -70, 4.5, 2.2, -0.6, 0, Math.PI * 2); ctx.fill();
    }
  }
  /* 頭飾（不遮髮型主體） */
  if (job === 'mage') drawStarShape(ctx, 12.5, -69, 4.2, '#ffd97a');
  if (isArcher) { /* 羽毛髮飾 */
    ctx.save(); ctx.translate(12, -70); ctx.rotate(0.7);
    ctx.fillStyle = '#7be495';
    ctx.beginPath(); ctx.ellipse(0, -6, 3, 8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#2e7a44'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(0, 2); ctx.lineTo(0, -13); ctx.stroke();
    ctx.restore();
  }
  if (job === 'acolyte') { /* 小翅膀髮飾 */
    ctx.fillStyle = 'rgba(255,255,255,.95)';
    ctx.beginPath(); ctx.ellipse(13, -68, 6, 3, -0.6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(15, -64.5, 4.6, 2.4, -0.9, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(180,160,120,.8)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.ellipse(13, -68, 6, 3, -0.6, 0, Math.PI * 2); ctx.stroke();
  }

  /* 治療 / 增益 / 範圍技光圈 */
  if (atk && (aType === 'heal' || aType === 'buff' || aType === 'aoe')) {
    const col = aType === 'heal' ? '110,240,150' : aType === 'buff' ? '255,215,100' : '190,150,255';
    const ringR = (aType === 'aoe' ? 52 : 30) * (0.4 + at * 0.9);
    ctx.strokeStyle = 'rgba(' + col + ',' + (0.8 * (1 - at)) + ')';
    ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.ellipse(0, 0, ringR, ringR * 0.36, 0, 0, Math.PI * 2); ctx.stroke();
    if (aType !== 'aoe') {
      ctx.fillStyle = 'rgba(' + col + ',' + (0.16 * Math.sin(at * Math.PI)) + ')';
      ctx.beginPath(); ctx.ellipse(0, -38, 17, 40, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(' + col + ',' + (0.9 * (1 - at)) + ')';
      for (let i = 0; i < 4; i++) {
        const px = -14 + i * 9.5, py = -18 - at * 46 - (i % 2) * 9;
        if (aType === 'heal') { ctx.fillRect(px - 1.4, py - 4.5, 2.8, 9); ctx.fillRect(px - 4.5, py - 1.4, 9, 2.8); }
        else drawStarShape(ctx, px, py, 3.4, 'rgba(' + col + ',' + (0.9 * (1 - at)) + ')');
      }
    }
  }
  /* 受傷紅閃 */
  if (hurtK > 0.03) {
    ctx.fillStyle = 'rgba(255,60,60,' + (0.34 * hurtK) + ')';
    ctx.beginPath(); ctx.ellipse(0, -40, 17, 38, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}
function drawWeapon(ctx, job, hx, hy, rot, fx) {
  const pull = (fx && fx.pull) || 0, glow = (fx && fx.glow) || 0;
  ctx.save(); ctx.translate(hx, hy); ctx.rotate(rot || 0);
  ctx.lineCap = 'round';
  if (job === 'swordsman' || job === 'swordman') {
    const blade = ctx.createLinearGradient(0, 0, 6, -30);
    blade.addColorStop(0, '#aebdd2'); blade.addColorStop(0.5, '#eef4fc'); blade.addColorStop(1, '#c8d6ea');
    ctx.fillStyle = blade;
    ctx.beginPath();
    ctx.moveTo(-2.6, -3); ctx.lineTo(-1.8, -27); ctx.lineTo(2.2, -33); ctx.lineTo(3.4, -26); ctx.lineTo(2.8, -3);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(90,110,140,.8)'; ctx.lineWidth = 1.1; ctx.stroke();
    ctx.strokeStyle = 'rgba(140,165,200,.9)';
    ctx.beginPath(); ctx.moveTo(0.4, -5); ctx.lineTo(1.2, -27); ctx.stroke();
    ctx.fillStyle = '#d9a83d'; ctx.fillRect(-6, -4.6, 12.5, 3.4);
    ctx.strokeStyle = '#6a4a20'; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.moveTo(0.4, -1); ctx.lineTo(0.4, 6); ctx.stroke();
    ctx.fillStyle = '#d9a83d'; ctx.beginPath(); ctx.arc(0.4, 7.4, 2.6, 0, Math.PI * 2); ctx.fill();
  } else if (job === 'mage' || job === 'acolyte') {
    ctx.strokeStyle = '#7a4a22'; ctx.lineWidth = 3.6;
    ctx.beginPath(); ctx.moveTo(0, 9); ctx.lineTo(1.5, -25); ctx.stroke();
    ctx.strokeStyle = '#a8763e'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(-0.8, 6); ctx.lineTo(0.6, -22); ctx.stroke();
    const orbC = job === 'mage' ? '#9a6bff' : '#ffe27a';
    if (glow > 0.05) {
      ctx.fillStyle = job === 'mage' ? 'rgba(170,130,255,' + (0.4 * glow) + ')' : 'rgba(255,230,140,' + (0.45 * glow) + ')';
      ctx.beginPath(); ctx.arc(2, -30, 11 + glow * 6, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = '#d9a83d'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(2, -30, 7.6, 0, Math.PI * 2); ctx.stroke();
    const og = ctx.createRadialGradient(0, -33, 1, 2, -30, 6.4);
    og.addColorStop(0, '#ffffff'); og.addColorStop(0.45, orbC); og.addColorStop(1, shadeColor(orbC, -0.35));
    ctx.fillStyle = og;
    ctx.beginPath(); ctx.arc(2, -30, 6.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.9)';
    ctx.beginPath(); ctx.arc(-0.2, -33, 1.9, 0, Math.PI * 2); ctx.fill();
    if (job === 'acolyte') { ctx.fillStyle = '#d9a83d'; ctx.fillRect(1.1, -20, 1.8, 5.4); ctx.fillRect(-0.6, -18.4, 5.2, 1.8); }
  } else if (job === 'archer') {
    ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.arc(0, -8, 19, -Math.PI * 0.6, Math.PI * 0.6); ctx.stroke();
    ctx.strokeStyle = '#b07a3e'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(-1, -8, 19, -Math.PI * 0.6, Math.PI * 0.6); ctx.stroke();
    const topX = 19 * Math.cos(-Math.PI * 0.6), topY = -8 + 19 * Math.sin(-Math.PI * 0.6);
    const botX = 19 * Math.cos(Math.PI * 0.6), botY = -8 + 19 * Math.sin(Math.PI * 0.6);
    const pullX = 6 - pull * 17;
    ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.moveTo(topX, topY); ctx.lineTo(pullX, -8); ctx.lineTo(botX, botY); ctx.stroke();
    if (pull > 0.08) { /* 搭箭 */
      ctx.strokeStyle = '#d8c9a8'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(pullX, -8); ctx.lineTo(24, -8); ctx.stroke();
      ctx.fillStyle = '#cfd8e6';
      ctx.beginPath(); ctx.moveTo(24, -10.4); ctx.lineTo(29, -8); ctx.lineTo(24, -5.6); ctx.fill();
      ctx.fillStyle = '#e05a7a';
      ctx.beginPath(); ctx.moveTo(pullX, -8); ctx.lineTo(pullX - 4, -11.5); ctx.lineTo(pullX - 1, -8); ctx.lineTo(pullX - 4, -4.5); ctx.fill();
    }
    ctx.fillStyle = '#5a3a22'; ctx.fillRect(-2.6, -12, 4.6, 8);
  } else if (job === 'thief') {
    const blade = ctx.createLinearGradient(0, 0, 8, -16);
    blade.addColorStop(0, '#aebdd2'); blade.addColorStop(1, '#eef4fc');
    ctx.fillStyle = blade;
    ctx.beginPath();
    ctx.moveTo(-2, -2); ctx.lineTo(5, -15); ctx.lineTo(9.5, -17.5); ctx.lineTo(6.5, -9); ctx.lineTo(2.4, -1);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(90,110,140,.8)'; ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = '#3a3a4a'; ctx.fillRect(-3.6, -3.4, 8, 2.8);
    ctx.strokeStyle = '#22222e'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-1.5, 5.5); ctx.stroke();
  } else if (job === 'merchant') {
    ctx.fillStyle = '#8a5a2b';
    ctx.beginPath(); ctx.moveTo(-3, -13); ctx.quadraticCurveTo(0, -17, 3.5, -13); ctx.lineTo(2, -10); ctx.lineTo(-1.5, -10); ctx.closePath(); ctx.fill();
    const sack = ctx.createRadialGradient(-2, -6, 2, 1, -3, 12);
    sack.addColorStop(0, '#e0aa52'); sack.addColorStop(1, '#a86a2b');
    ctx.fillStyle = sack;
    ctx.beginPath(); ctx.ellipse(1, -2, 9, 10.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(90,55,20,.7)'; ctx.lineWidth = 1.3; ctx.stroke();
    ctx.fillStyle = '#ffd97a'; ctx.beginPath(); ctx.arc(1, -2, 5.4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#b8860b'; ctx.lineWidth = 1.1; ctx.stroke();
    ctx.fillStyle = '#8a5a10'; ctx.font = 'bold 8px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('$', 1, 1);
  }
  /* 初心者：揮拳（無武器，手部已放大 + 弧光表現） */
  ctx.restore();
}
function drawHair(ctx, style, color) {
  ctx.fillStyle = color; ctx.strokeStyle = color; ctx.lineCap = 'round';
  const cap = () => { ctx.beginPath(); ctx.arc(0, -63, 13.5, Math.PI * 0.95, Math.PI * 2.05); ctx.quadraticCurveTo(0, -70, -13, -60); ctx.fill(); };
  switch (((style % 12) + 12) % 12) {
    case 0: cap(); ctx.beginPath(); ctx.ellipse(0, -71, 13, 6, 0, 0, Math.PI * 2); ctx.fill(); break; // 短髮
    case 1: // 長髮
      ctx.beginPath(); ctx.moveTo(-14, -72); ctx.quadraticCurveTo(-17, -40, -13, -28); ctx.lineTo(-7, -28);
      ctx.quadraticCurveTo(-10, -48, -9, -62); ctx.lineTo(9, -62); ctx.quadraticCurveTo(10, -48, 7, -28);
      ctx.lineTo(13, -28); ctx.quadraticCurveTo(17, -40, 14, -72); ctx.quadraticCurveTo(0, -80, -14, -72); ctx.fill(); break;
    case 2: // 高馬尾
      cap(); ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(-4, -74); ctx.quadraticCurveTo(-18, -66, -16, -38); ctx.stroke();
      ctx.fillStyle = '#e05a7a'; ctx.beginPath(); ctx.arc(-4, -74, 4, 0, Math.PI * 2); ctx.fill(); break;
    case 3: // 雙馬尾
      cap(); ctx.lineWidth = 7.5;
      ctx.beginPath(); ctx.moveTo(-12, -68); ctx.quadraticCurveTo(-21, -52, -18, -32); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(12, -68); ctx.quadraticCurveTo(21, -52, 18, -32); ctx.stroke();
      ctx.fillStyle = '#5ab0e0';
      ctx.beginPath(); ctx.arc(-12, -68, 3.6, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(12, -68, 3.6, 0, Math.PI * 2); ctx.fill(); break;
    case 4: // 龐克頭
      ctx.beginPath(); ctx.moveTo(-5, -70); ctx.lineTo(0, -92); ctx.lineTo(3, -76); ctx.lineTo(8, -88); ctx.lineTo(7, -68);
      ctx.quadraticCurveTo(0, -64, -5, -70); ctx.fill(); break;
    case 5: // 丸子頭
      cap(); ctx.beginPath(); ctx.arc(0, -79, 7, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffd97a'; ctx.beginPath(); ctx.arc(0, -79, 2.4, 0, Math.PI * 2); ctx.fill(); break;
    case 6: // 刺蝟頭
      ctx.beginPath();
      for (let i = 0; i <= 6; i++) { const a = Math.PI + i * Math.PI / 6; const r1 = 13, r2 = 20;
        ctx.lineTo(Math.cos(a) * r1, -62 + Math.sin(a) * r1); ctx.lineTo(Math.cos(a + 0.26) * r2, -62 + Math.sin(a + 0.26) * r2); }
      ctx.quadraticCurveTo(0, -68, -13, -62); ctx.fill(); break;
    case 7: // 齊肩短髮（Bob）
      ctx.beginPath(); ctx.moveTo(-14, -74); ctx.quadraticCurveTo(-16, -48, -12, -44); ctx.lineTo(-8, -44);
      ctx.quadraticCurveTo(-10, -58, -8, -64); ctx.lineTo(8, -64); ctx.quadraticCurveTo(10, -58, 8, -44);
      ctx.lineTo(12, -44); ctx.quadraticCurveTo(16, -48, 14, -74); ctx.quadraticCurveTo(0, -81, -14, -74); ctx.fill(); break;
    case 8: // 麻花辮
      cap(); ctx.lineWidth = 6;
      for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(-13 + (i % 2 ? 3 : -1), -58 + i * 7, 4.4, 0, Math.PI * 2); ctx.fill(); }
      ctx.fillStyle = '#e05a7a'; ctx.beginPath(); ctx.arc(-12, -22, 3.4, 0, Math.PI * 2); ctx.fill(); break;
    case 9: // 捲捲頭
      for (let i = 0; i < 9; i++) { const a = Math.PI + i * Math.PI / 8;
        ctx.beginPath(); ctx.arc(Math.cos(a) * 11, -64 + Math.sin(a) * 10, 6.5, 0, Math.PI * 2); ctx.fill(); }
      ctx.beginPath(); ctx.arc(0, -74, 8, 0, Math.PI * 2); ctx.fill(); break;
    case 10: // 側分瀏海
      ctx.beginPath(); ctx.moveTo(-14, -62); ctx.quadraticCurveTo(-14, -78, 2, -78);
      ctx.quadraticCurveTo(15, -78, 14, -64); ctx.quadraticCurveTo(4, -70, -6, -66);
      ctx.quadraticCurveTo(-12, -63, -14, -62); ctx.fill(); break;
    default: // 雙丸子
      cap();
      ctx.beginPath(); ctx.arc(-12, -75, 6.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(12, -75, 6.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#e06a9a';
      ctx.beginPath(); ctx.arc(-12, -75, 2.2, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(12, -75, 2.2, 0, Math.PI * 2); ctx.fill(); break;
  }
}

/* ---------------- 怪物繪製 ---------------- */

/* 怪物圖鑑圖（使用者提供的 sprite sheet 切圖，5x5） */
const MONSTER_SPRITE_ORDER = ['slime','mushroom','wild_rabbit','bee','plains_wolf','forest_sprite','venom_spider','treant','shadow_panther','mist_witch','skeleton','gargoyle','cursed_knight','ruin_mage','ruin_guardian','flame_lizard','magma_golem','ash_harpy','magma_scorpion','lava_drake','snow_wolf','ice_sprite','frost_giant','blizzard_witch','snow_queen'];
const monsterAtlas = new Image();
let monsterAtlasReady = false;
monsterAtlas.onload = () => { monsterAtlasReady = true; };
monsterAtlas.src = '/monsters.webp?v=20261222z';
function drawMonster(ctx, x, y, def, t, hurtFlash, hurtFx) {
  const size = def.size || 26;
  const s = size / 26;
  const hop = def.shape === 'blob' || def.shape === 'fly' ? Math.abs(Math.sin(t / 280 + x * 0.05)) * 5 : Math.sin(t / 350 + x * 0.03) * 1.6;
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = 'rgba(0,0,0,.16)';
  ctx.beginPath(); ctx.ellipse(0, 4, size * 0.9, size * 0.3, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,.28)';
  ctx.beginPath(); ctx.ellipse(0, 3, size * 0.68, size * 0.22, 0, 0, Math.PI * 2); ctx.fill();
  if (def.boss || def.elite) { // 菁英/MVP 光環
    const auraCol = def.boss ? '255,190,60' : '200,150,255';
    const pulse = 1 + Math.sin(t / 300) * 0.08;
    ctx.strokeStyle = 'rgba(' + auraCol + ',.75)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(0, 3, size * 1.05 * pulse, size * 0.36 * pulse, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(' + auraCol + ',.35)'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.ellipse(0, 3, size * 1.18 * pulse, size * 0.42 * pulse, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = 'rgba(' + auraCol + ',.9)';
    for (let i = 0; i < 3; i++) {
      const a = t / 650 + i * (Math.PI * 2 / 3);
      ctx.beginPath(); ctx.arc(Math.cos(a) * size * 0.95, -size * 0.7 + Math.sin(a) * size * 0.5, 2.6, 0, Math.PI * 2); ctx.fill();
    }
  }
  if (hurtFx) ctx.translate(hurtFx.dx || 0, 0); // 擊退視覺偏移
  ctx.translate(0, -hop); ctx.scale(s * (hurtFx ? hurtFx.sx : 1), s * (hurtFx ? hurtFx.sy : 1));
  const spriteIdx = MONSTER_SPRITE_ORDER.indexOf(def.id);
  if (monsterAtlasReady && spriteIdx >= 0) {
    const cell = 128, dw = 88, dh = 88;
    const frame = Math.floor(t / 190 + x * 0.013) % 4; // 走路動畫 4 幀輪播
    if (hurtFlash) ctx.globalAlpha = 0.55;
    ctx.drawImage(monsterAtlas, frame * cell, spriteIdx * cell, cell, cell, -dw / 2, -dh + 4, dw, dh);
    ctx.globalAlpha = 1;
    ctx.restore();
    return;
  }
  const col = hurtFlash ? '#ffffff' : (def.color || '#9a9a9a');
  ctx.fillStyle = col; ctx.strokeStyle = col; ctx.lineCap = 'round';
  const shape = { bird: 'fly', insect: 'fly', tree: 'plant', golem: 'biped', humanoid: 'biped', mushroom: 'blob', spider: 'beast' }[def.shape] || def.shape || 'blob';
  if (shape === 'blob') {
    const sq = 1 + Math.sin(t / 200 + x) * 0.06;
    ctx.beginPath(); ctx.ellipse(0, -14, 19 * sq, 15 / sq, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.45)';
    ctx.beginPath(); ctx.ellipse(-7, -22, 6, 4, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#3f8a4d'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, -28); ctx.quadraticCurveTo(1, -34, 4, -36); ctx.stroke();
    ctx.fillStyle = '#5cb85c';
    ctx.beginPath(); ctx.ellipse(7, -37, 5, 3, 0.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(-3, -38, 4.4, 2.7, -0.6, 0, Math.PI * 2); ctx.fill();
  } else if (shape === 'fly') {
    const flap = Math.sin(t / 60 + x) * 0.7;
    ctx.fillStyle = 'rgba(255,255,255,.75)';
    ctx.save(); ctx.translate(-8, -30); ctx.rotate(-0.6 - flap * 0.4);
    ctx.beginPath(); ctx.ellipse(-10, 0, 13, 6, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    ctx.save(); ctx.translate(8, -30); ctx.rotate(0.6 + flap * 0.4);
    ctx.beginPath(); ctx.ellipse(10, 0, 13, 6, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.ellipse(0, -18, 15, 17, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,.55)';
    ctx.fillRect(-15, -24, 30, 5); ctx.fillRect(-14, -14, 28, 5);
  } else if (shape === 'beast') {
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(-13, -14); ctx.lineTo(-14, -1); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(11, -14); ctx.lineTo(12, -1); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(0, -20, 22, 13, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(20, -28, 11, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(14, -37); ctx.lineTo(16, -46); ctx.lineTo(20, -38); ctx.fill();
    ctx.beginPath(); ctx.moveTo(24, -37); ctx.lineTo(27, -45); ctx.lineTo(29, -36); ctx.fill();
    ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-21, -24); ctx.quadraticCurveTo(-32, -30, -30, -16); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.85)';
    ctx.beginPath(); ctx.moveTo(26, -22); ctx.lineTo(29, -16); ctx.lineTo(23, -18); ctx.fill();
    ctx.fillStyle = 'rgba(245,160,180,.9)';
    ctx.beginPath(); ctx.moveTo(16.5, -38); ctx.lineTo(17.5, -43); ctx.lineTo(19.5, -38.5); ctx.fill();
    ctx.beginPath(); ctx.moveTo(25.5, -38); ctx.lineTo(27, -42.5); ctx.lineTo(28.5, -37.5); ctx.fill();
  } else if (shape === 'plant') {
    ctx.fillRect(-6, -30, 12, 30);
    ctx.beginPath(); ctx.arc(0, -42, 20, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(-16, -32, 12, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(16, -32, 12, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,.25)';
    ctx.beginPath(); ctx.arc(-8, -48, 5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(9, -40, 4, 0, Math.PI * 2); ctx.fill();
  } else if (shape === 'dragon') {
    const flap = Math.sin(t / 220 + x) * 0.35;
    ctx.save(); ctx.translate(-6, -38); ctx.rotate(-0.5 - flap);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-38, -22); ctx.lineTo(-30, 2); ctx.lineTo(-40, 4); ctx.lineTo(-8, 10); ctx.fill(); ctx.restore();
    ctx.save(); ctx.translate(6, -38); ctx.rotate(0.5 + flap);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(38, -22); ctx.lineTo(30, 2); ctx.lineTo(40, 4); ctx.lineTo(8, 10); ctx.fill(); ctx.restore();
    ctx.beginPath(); ctx.ellipse(0, -24, 20, 24, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(0, -54, 14, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-10, -64); ctx.lineTo(-15, -78); ctx.lineTo(-4, -68); ctx.fill();
    ctx.beginPath(); ctx.moveTo(10, -64); ctx.lineTo(15, -78); ctx.lineTo(4, -68); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.55)';
    ctx.beginPath(); ctx.ellipse(0, -20, 11, 17, 0, 0, Math.PI * 2); ctx.fill();
  } else { /* biped 及其他 */
    ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(-7, -22); ctx.lineTo(-8, -2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(7, -22); ctx.lineTo(8, -2); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(0, -36, 15, 17, 0, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = 6;
    const swing = Math.sin(t / 300 + x * 0.04) * 5;
    ctx.beginPath(); ctx.moveTo(-13, -44); ctx.lineTo(-20, -28 + swing); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(13, -44); ctx.lineTo(20, -28 - swing); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, -62, 13.5, 0, Math.PI * 2); ctx.fill();
    if (def.boss || def.elite) {
      ctx.fillStyle = '#ffd97a';
      ctx.beginPath(); ctx.moveTo(-9, -70); ctx.lineTo(-9, -80); ctx.lineTo(-4, -73); ctx.lineTo(0, -82);
      ctx.lineTo(4, -73); ctx.lineTo(9, -80); ctx.lineTo(9, -70); ctx.fill();
    }
  }
  // 身體高光與底部陰影（立體感）
  if (!hurtFlash) {
    ctx.fillStyle = 'rgba(255,255,255,.20)';
    ctx.beginPath(); ctx.ellipse(-6, shape === 'biped' ? -44 : -30, 9, 6, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,.14)';
    ctx.beginPath(); ctx.ellipse(4, shape === 'biped' ? -24 : -8, 12, 5, 0.2, 0, Math.PI * 2); ctx.fill();
  }
  // 眼睛（主動怪紅眼）+ 高光
  const ey = shape === 'blob' ? -16 : shape === 'fly' ? -22 : shape === 'beast' ? -30 : shape === 'plant' ? -44 : shape === 'dragon' ? -56 : -63;
  const ex = shape === 'beast' ? 23 : 5;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.ellipse(ex - 5, ey, 4, 4.8, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(ex + 5, ey, 4, 4.8, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = def.aggressive ? '#ff2b2b' : '#22262e';
  ctx.beginPath(); ctx.arc(ex - 5, ey + 0.4, 2.7, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(ex + 5, ey + 0.4, 2.7, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(ex - 4.2, ey - 0.8, 0.85, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(ex + 5.8, ey - 0.8, 0.85, 0, Math.PI * 2); ctx.fill();
  if (def.aggressive) { // 怒眉
    ctx.strokeStyle = 'rgba(40,20,20,.8)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(ex - 8.5, ey - 6); ctx.lineTo(ex - 2, ey - 3.6); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(ex + 8.5, ey - 6); ctx.lineTo(ex + 2, ey - 3.6); ctx.stroke();
  }
  { // 腮紅 + 小嘴（全部怪物都可愛）
    ctx.fillStyle = 'rgba(245,130,150,.55)';
    ctx.beginPath(); ctx.ellipse(ex - 11, ey + 6, 3.6, 2.2, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(ex + 11, ey + 6, 3.6, 2.2, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(60,40,40,.75)'; ctx.lineWidth = 1.7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(ex, ey + 5.5, 3.2, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  }
  ctx.restore();
}

/* ---------------- 畫面切換 ---------------- */
function showScreen(id) {
  ['authScreen', 'selectScreen', 'gameScreen'].forEach((s) => $(s).classList.toggle('hidden', s !== id));
  inGame = id === 'gameScreen';
  if (inGame) resizeCanvas(); else stopMusic();
}

/* ---------------- 登入 / 註冊 ---------------- */
function setAuthMode(mode) {
  authMode = mode;
  $('authTitle').textContent = mode === 'login' ? '登入' : '註冊新帳號';
  $('authSubmit').textContent = mode === 'login' ? '登入' : '註冊並進入遊戲';
  $('authToggle').textContent = mode === 'login' ? '還沒有帳號？註冊新帳號' : '已有帳號？回到登入';
  $('authError').textContent = ''; $('authStatus').textContent = '';
  $('authPass').autocomplete = mode === 'login' ? 'current-password' : 'new-password';
}
$('authToggle').addEventListener('click', () => setAuthMode(authMode === 'login' ? 'register' : 'login'));

$('authForm').addEventListener('submit', async (ev) => {
  ev.preventDefault();
  const u = $('authUser').value.trim(), p = $('authPass').value;
  $('authError').textContent = '';
  if (!u || !p) { $('authError').textContent = '請輸入帳號與密碼'; return; }
  if (authMode === 'register' && p.length < 4) { $('authError').textContent = '密碼至少 4 個字'; return; }
  $('authSubmit').disabled = true;
  const path = authMode === 'login' ? '/api/login' : '/api/register';
  let lastErr = null;
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      $('authStatus').textContent = attempt === 0 ? '連線中…' : '伺服器喚醒中，請稍候…（自動重試 ' + attempt + '/3）';
      const { ok, data } = await apiFetch(path, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: u, password: p })
      }, () => { $('authStatus').textContent = '伺服器喚醒中，請稍候…'; });
      if (!ok) { $('authError').textContent = (data && data.error) || '登入失敗，請再試一次'; $('authStatus').textContent = ''; $('authSubmit').disabled = false; return; }
      token = data.token; username = data.username || u;
      localStorage.setItem('elan_token', token);
      localStorage.setItem('elan_user', username);
      $('authStatus').textContent = '登入成功，載入世界資料…';
      await enterSelect();
      $('authSubmit').disabled = false;
      return;
    } catch (e) {
      lastErr = e;
      await new Promise((r) => setTimeout(r, 2500));
    }
  }
  $('authStatus').textContent = '';
  $('authError').textContent = '連不上伺服器（可能正在喚醒），請稍候再試。' + (lastErr ? '' : '');
  $('authSubmit').disabled = false;
});

async function enterSelect() {
  await loadData();
  try {
    await loadSave(() => { $('authStatus').textContent = '伺服器喚醒中，請稍候…'; });
  } catch (e) {
    if (/過期/.test(e.message)) { logout(); $('authError').textContent = e.message; return; }
    // 讀不到存檔就停在登入頁保護進度，絕不用空存檔進入角色選擇（會覆蓋伺服器存檔）。
    saveLoaded = false;
    showScreen('authScreen');
    $('authUser').value = username;
    $('authStatus').textContent = '';
    $('authError').textContent = '⚠️ 存檔讀取失敗，為了保護你的進度先不進入遊戲，請稍候幾秒重新登入。';
    return;
  }
  $('selectUser').textContent = '👤 ' + username;
  showScreen('selectScreen');
  renderSlots();
}
function logout() {
  token = ''; username = ''; save = null; char = null; saveLoaded = false; inGame = false;
  localStorage.removeItem('elan_token'); localStorage.removeItem('elan_user');
  closeWs();
  showScreen('authScreen');
}
$('logoutBtn').addEventListener('click', logout);

/* ---------------- 角色選擇 / 創角 ---------------- */
function renderSlots() {
  const grid = $('slotGrid');
  grid.innerHTML = '';
  save.characters.forEach((c, i) => {
    const div = document.createElement('div');
    if (!c) {
      div.className = 'slot empty';
      div.innerHTML = '<div class="plus">＋</div><div>空欄位 ' + (i + 1) + '</div>' +
        '<div class="sbtns"><button class="btn primary" data-create="' + i + '">建立角色</button></div>';
    } else {
      div.className = 'slot' + (save.activeSlot === i ? ' active' : '');
      div.innerHTML =
        '<canvas width="110" height="120"></canvas>' +
        '<div class="sname">' + esc(c.name) + '</div>' +
        '<div class="smeta">' + jobIcon(c.job) + ' ' + esc(jobName(c)) + ' Lv.' + c.level + '</div>' +
        '<div class="smeta">📍 ' + esc(mapDef(c.map).name) + '　💰 ' + fmt(c.zeny) + '</div>' +
        '<div class="sbtns"><button class="btn primary" data-play="' + i + '">進入遊戲</button>' +
        '<button class="btn" data-del="' + i + '">刪除</button></div>';
      const cv = div.querySelector('canvas');
      drawCharacter(cv.getContext('2d'), 55, 112, 1.35, c);
    }
    grid.appendChild(div);
  });
  grid.querySelectorAll('[data-play]').forEach((b) => b.addEventListener('click', () => startGame(+b.dataset.play)));
  grid.querySelectorAll('[data-create]').forEach((b) => b.addEventListener('click', () => openCreate(+b.dataset.create)));
  grid.querySelectorAll('[data-del]').forEach((b) => b.addEventListener('click', () => {
    const c = save.characters[+b.dataset.del];
    if (c && confirm('確定要刪除角色「' + c.name + '」（Lv.' + c.level + '）嗎？此操作無法復原！')) {
      save.characters[+b.dataset.del] = null;
      scheduleSave(); renderSlots();
    }
  }));
}
function openCreate(slot) {
  createSel = { slot, hairStyle: 0, hairColor: HAIR_COLORS[1] };
  $('newName').value = ''; $('createError').textContent = '';
  const hg = $('hairGrid'); hg.innerHTML = '';
  HAIR_NAMES.forEach((name, i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'hair-opt' + (i === 0 ? ' sel' : '');
    b.innerHTML = '<canvas width="48" height="52"></canvas><span>' + name + '</span>';
    b.addEventListener('click', () => {
      createSel.hairStyle = i;
      hg.querySelectorAll('.hair-opt').forEach((el, j) => el.classList.toggle('sel', j === i));
      drawCreatePreview();
    });
    hg.appendChild(b);
  });
  const cg = $('colorGrid'); cg.innerHTML = '';
  HAIR_COLORS.forEach((col) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'color-opt' + (col === createSel.hairColor ? ' sel' : '');
    b.style.background = col; b.title = col;
    b.addEventListener('click', () => {
      createSel.hairColor = col;
      cg.querySelectorAll('.color-opt').forEach((el) => el.classList.toggle('sel', el.title === col));
      drawCreatePreview(); refreshHairThumbs();
    });
    cg.appendChild(b);
  });
  refreshHairThumbs(); drawCreatePreview();
  $('createPanel').classList.remove('hidden');
  $('createPanel').scrollIntoView({ behavior: 'smooth' });
}
function refreshHairThumbs() {
  $('hairGrid').querySelectorAll('canvas').forEach((cv, i) => {
    const ctx = cv.getContext('2d'); ctx.clearRect(0, 0, 48, 52);
    drawCharacter(ctx, 24, 50, 0.62, { hairStyle: i, hairColor: createSel.hairColor, job: 'novice' });
  });
}
function drawCreatePreview() {
  const cv = $('previewCanvas'), ctx = cv.getContext('2d');
  ctx.clearRect(0, 0, cv.width, cv.height);
  drawCharacter(ctx, 90, 205, 2.1, { hairStyle: createSel.hairStyle, hairColor: createSel.hairColor, job: 'novice' });
}
$('createCancel').addEventListener('click', () => $('createPanel').classList.add('hidden'));
$('createConfirm').addEventListener('click', () => {
  const name = $('newName').value.trim();
  if (name.length < 2) { $('createError').textContent = '名字至少 2 個字'; return; }
  if (save.characters.some((c) => c && c.name === name)) { $('createError').textContent = '你已有同名角色，請換一個名字'; return; }
  const c = newCharacter(name, createSel.hairStyle, createSel.hairColor);
  save.characters[createSel.slot] = c;
  $('createPanel').classList.add('hidden');
  scheduleSave();
  startGame(createSel.slot);
});

/* ---------------- 進入遊戲 / 離線結算 ---------------- */
function startGame(slot) {
  save.activeSlot = slot;
  char = save.characters[slot];
  if (!char) return;
  if (!mapDef(char.map)) char.map = 'town';
  char.x = clamp(char.x || 800, 40, WORLD().width - 40);
  char.y = clamp(char.y || 650, 40, WORLD().height - 40);
  calcDerived();
  if (char.hp <= 0) char.hp = derived.maxHp;
  if (char.sp < 0) char.sp = derived.maxSp;
  targetMonsterId = null; manualTargetId = null; moveTarget = null; autoBattle = false; autoMoveSuppress = false;
  char.offlineAuto = null;
  party = null; renderPartyFrames(); hidePartyInvite();
  $('autoBtn').classList.remove('on');
  showScreen('gameScreen');
  setMusicTheme(themeKey(mapDef(char.map)));
  buildHotbar(); updateHud(); renderChat();
  spawnLocalMonsters();
  connectWs();
  offlineSettlement();
  scheduleSave();
  toast('歡迎來到' + mapDef(char.map).name + '，' + char.name + '！');
  systemChat('點擊地面移動、點擊怪物攻擊；右側按鈕開啟系統面板。');
}
function offlineSettlement() {
  const now = Date.now();
  if (char.offlineReport) {
    char.lastSeen = now;
    const r = char.offlineReport;
    const hrs = Math.floor((r.minutes || 0) / 60), mins = (r.minutes || 0) % 60;
    const itemCounts = {};
    (r.items || []).forEach((n) => { itemCounts[n] = (itemCounts[n] || 0) + 1; });
    const itemText = Object.keys(itemCounts).map((n) => n + (itemCounts[n] > 1 ? ' ×' + itemCounts[n] : '')).join('、');
    $('offlineBody').innerHTML =
      '<p>🤖 你離線期間，角色在<b>' + esc(mapDef(r.map || char.map).name) + '</b>自動打怪了約 <b>' +
      (hrs ? hrs + ' 小時 ' : '') + mins + ' 分鐘</b>：</p>' +
      '<div class="stat-grid">' +
      '<div class="stat-cell"><span>擊殺</span><b>' + fmt(r.kills || 0) + ' 隻</b></div>' +
      '<div class="stat-cell"><span>經驗值</span><b>+' + fmt(r.exp || 0) + '</b></div>' +
      '<div class="stat-cell"><span>Zeny</span><b>+' + fmt(r.zeny || 0) + '</b></div>' +
      '<div class="stat-cell"><span>藥水消耗</span><b>' + fmt(r.potionsUsed || 0) + ' 瓶</b></div></div>' +
      (r.leveledTo > r.leveledFrom ? '<p>🎉 等級提升：Lv.' + r.leveledFrom + ' → Lv.' + r.leveledTo + '</p>' : '') +
      (itemText ? '<p>🎁 掉落：' + esc(itemText) + '</p>' : '') +
      (r.stoppedReason ? '<p class="muted">⏸ ' + esc(r.stoppedReason) + '</p>' : '');
    $('offlineModal').classList.remove('hidden');
    updateHud();
    return;
  }
  const elapsedMs = now - (char.lastSeen || now);
  char.lastSeen = now;
  if (elapsedMs < 5 * 60 * 1000) return;
  const hours = Math.min(elapsedMs / 3600000, 8);
  const mapLv = { town: 1, plains: 5, forest: 15, ruins: 27, canyon: 42, snow: 55 }[themeKey(mapDef(char.map))] || 5;
  const rate = Math.max(1, Math.min(mapLv, char.level + 5));
  const exp = Math.round(hours * (40 + rate * 22));
  const zeny = Math.round(hours * (30 + rate * 16));
  const reds = Math.floor(hours * 2);
  gainExp(exp, true);
  char.zeny += zeny;
  char.potions.red += reds;
  $('offlineBody').innerHTML =
    '<p>你離開了約 <b>' + (elapsedMs / 3600000 >= 1 ? (elapsedMs / 3600000).toFixed(1) + ' 小時' : Math.round(elapsedMs / 60000) + ' 分鐘') + '</b>' +
    (elapsedMs > 8 * 3600000 ? '（結算上限 8 小時）' : '') + '，夥伴們幫你巡邏了' + esc(mapDef(char.map).name) + '：</p>' +
    '<div class="stat-grid">' +
    '<div class="stat-cell"><span>經驗值</span><b>+' + fmt(exp) + '</b></div>' +
    '<div class="stat-cell"><span>Zeny</span><b>+' + fmt(zeny) + '</b></div>' +
    '<div class="stat-cell"><span>紅色藥水</span><b>+' + reds + '</b></div></div>';
  $('offlineModal').classList.remove('hidden');
  updateHud(); scheduleSave();
}
$('offlineOk').addEventListener('click', () => {
  $('offlineModal').classList.add('hidden');
  if (char && char.offlineReport) { char.offlineReport = null; scheduleSave(); }
});

let toastTimer = null;
function toast(text) {
  const el = $('toast');
  el.textContent = text; el.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add('hidden'), 2600);
}


/* ---------------- 音效 / 背景音樂（Web Audio 合成，無外部音檔） ---------------- */
const soundSettings = (() => {
  const def = { sfx: true, music: true, volume: 0.7, muted: false };
  try {
    const raw = localStorage.getItem('elan_sound');
    if (raw) Object.assign(def, JSON.parse(raw) || {});
  } catch (e) { /* localStorage 不可用就用預設 */ }
  def.volume = clamp(+def.volume || 0, 0, 1);
  return def;
})();
function saveSoundSettings() {
  try { localStorage.setItem('elan_sound', JSON.stringify(soundSettings)); } catch (e) { /* 忽略 */ }
}
let audioCtx = null, masterGain = null, sfxGain = null, musicGain = null, noiseBuffer = null;
const sfxLastAt = {}; // 同種音效節流，避免自動戰鬥洗頻
function ensureAudio() {
  try {
    if (!audioCtx) {
      // 還沒有使用者手勢就不建立（避免 autoplay 警告與 suspended context）
      if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return null;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      audioCtx = new AC();
      masterGain = audioCtx.createGain();
      masterGain.gain.value = soundSettings.muted ? 0 : soundSettings.volume;
      masterGain.connect(audioCtx.destination);
      sfxGain = audioCtx.createGain(); sfxGain.gain.value = 0.9; sfxGain.connect(masterGain);
      musicGain = audioCtx.createGain(); musicGain.gain.value = 0.32; musicGain.connect(masterGain);
      const len = audioCtx.sampleRate;
      noiseBuffer = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    }
    if (audioCtx.state === 'suspended') audioCtx.resume();
    return audioCtx;
  } catch (e) { return null; } // 不支援/被擋就靜默降級
}
function applySoundSettings() {
  saveSoundSettings();
  if (masterGain && audioCtx) {
    masterGain.gain.setTargetAtTime(soundSettings.muted ? 0 : soundSettings.volume, audioCtx.currentTime, 0.03);
  }
  const btn = $('muteBtn');
  if (btn) btn.innerHTML = (soundSettings.muted ? '🔇' : '🔊') + '<span>音效</span>';
  if (bgmAudio) bgmAudio.volume = bgmVolume();
  if (!soundSettings.music || soundSettings.muted) stopMusic();
  else maybeStartMusic();
}
// 第一次使用者手勢才建立 AudioContext（autoplay 政策）；之後手勢負責 resume
['pointerdown', 'click', 'keydown'].forEach((ev) =>
  window.addEventListener(ev, () => { if (ensureAudio()) maybeStartMusic(); }, { passive: true }));
document.addEventListener('visibilitychange', () => {
  if (document.hidden) stopMusic();
  else maybeStartMusic();
});
function sfxReady(kind, minGapMs) {
  if (!soundSettings.sfx || soundSettings.muted) return false;
  const now = performance.now();
  if (minGapMs && now - (sfxLastAt[kind] || 0) < minGapMs) return false;
  sfxLastAt[kind] = now;
  return !!ensureAudio();
}
// 合成單音：oscillator + 音高滑動 + 包絡
function tone(freq, dur, opts) {
  const o = opts || {};
  const t0 = audioCtx.currentTime + (o.delay || 0);
  const osc = audioCtx.createOscillator();
  const g = audioCtx.createGain();
  osc.type = o.type || 'sine';
  osc.frequency.setValueAtTime(freq, t0);
  if (o.slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.slideTo), t0 + dur);
  const vol = o.vol != null ? o.vol : 0.2;
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + (o.attack || 0.008));
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g); g.connect(o.dest || sfxGain);
  osc.start(t0); osc.stop(t0 + dur + 0.05);
}
// 合成噪聲：noise buffer + 濾波掃頻（揮擊 whoosh、命中 thud）
function noise(dur, opts) {
  const o = opts || {};
  const t0 = audioCtx.currentTime + (o.delay || 0);
  const src = audioCtx.createBufferSource();
  src.buffer = noiseBuffer; src.loop = true;
  const filter = audioCtx.createBiquadFilter();
  filter.type = o.filterType || 'bandpass';
  filter.Q.value = o.q || 1.1;
  filter.frequency.setValueAtTime(o.from || 1200, t0);
  filter.frequency.exponentialRampToValueAtTime(Math.max(40, o.to || 300), t0 + dur);
  const g = audioCtx.createGain();
  const vol = o.vol != null ? o.vol : 0.18;
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + (o.attack || 0.01));
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter); filter.connect(g); g.connect(sfxGain);
  src.start(t0); src.stop(t0 + dur + 0.05);
}
function arp(notes, stepSec, opts) {
  notes.forEach((f, i) => tone(f, (opts && opts.dur) || 0.22,
    Object.assign({}, opts, { delay: i * stepSec })));
}

/* ----- 各種音效 ----- */
function sfxSwing(job, skillType) {
  if (!sfxReady('swing', 80)) return;
  if (skillType === 'aoe') { noise(0.35, { from: 500, to: 2400, vol: 0.16 }); tone(220, 0.3, { type: 'sawtooth', slideTo: 660, vol: 0.05 }); }
  else if (job === 'archer') { noise(0.16, { from: 2600, to: 700, vol: 0.13 }); tone(880, 0.1, { type: 'triangle', slideTo: 440, vol: 0.05 }); }
  else if (job === 'mage' || job === 'acolyte') { tone(660, 0.22, { type: 'sine', slideTo: 1320, vol: 0.09 }); tone(990, 0.18, { type: 'triangle', slideTo: 1760, vol: 0.05, delay: 0.03 }); }
  else if (job === 'merchant') { noise(0.14, { from: 900, to: 250, vol: 0.16 }); tone(1568, 0.12, { type: 'square', vol: 0.035, delay: 0.02 }); tone(2093, 0.1, { type: 'square', vol: 0.03, delay: 0.06 }); }
  else if (job === 'thief') { noise(0.1, { from: 3200, to: 900, vol: 0.12 }); }
  else if (job === 'swordsman' || job === 'swordman') { noise(0.18, { from: 1800, to: 350, vol: 0.17 }); }
  else { noise(0.12, { from: 700, to: 200, vol: 0.14 }); } // 初心者揮拳
}
function sfxHit(crit, aoe) {
  if (!sfxReady('hit', 70)) return;
  noise(crit ? 0.22 : 0.13, { filterType: 'lowpass', from: crit ? 2600 : 1600, to: 180, vol: crit ? 0.3 : 0.2 });
  tone(crit ? 180 : 140, 0.12, { type: 'sine', slideTo: 60, vol: crit ? 0.28 : 0.18 });
  if (crit) { tone(1568, 0.18, { type: 'triangle', vol: 0.12 }); tone(2349, 0.14, { type: 'triangle', vol: 0.08, delay: 0.04 }); }
  if (aoe) noise(0.3, { filterType: 'lowpass', from: 900, to: 90, vol: 0.22 });
}
function sfxMonsterDie() {
  if (!sfxReady('die', 120)) return;
  tone(392, 0.16, { type: 'triangle', slideTo: 196, vol: 0.14 });
  noise(0.2, { filterType: 'lowpass', from: 800, to: 120, vol: 0.1 });
}
function sfxSkill(type) {
  if (!sfxReady('skill', 120)) return;
  if (type === 'heal') arp([659, 880, 1047, 1319], 0.07, { type: 'sine', vol: 0.11, dur: 0.3 });
  else if (type === 'buff') arp([523, 659, 784, 1047], 0.06, { type: 'triangle', vol: 0.12, dur: 0.32 });
  else if (type === 'aoe') { tone(196, 0.4, { type: 'sawtooth', slideTo: 784, vol: 0.07 }); noise(0.4, { from: 400, to: 3000, vol: 0.12 }); }
  else tone(740, 0.2, { type: 'triangle', slideTo: 1480, vol: 0.09 });
}
function sfxHurt() {
  if (!sfxReady('hurt', 200)) return;
  tone(220, 0.16, { type: 'square', slideTo: 110, vol: 0.09 });
  noise(0.1, { filterType: 'lowpass', from: 900, to: 200, vol: 0.1 });
}
function sfxDeath() {
  if (!sfxReady('death', 500)) return;
  arp([392, 330, 262, 196], 0.16, { type: 'triangle', vol: 0.14, dur: 0.35 });
}
function sfxPotion() {
  if (!sfxReady('potion', 150)) return;
  tone(520, 0.14, { type: 'sine', slideTo: 780, vol: 0.1 });
  tone(780, 0.12, { type: 'sine', slideTo: 1040, vol: 0.08, delay: 0.09 });
  noise(0.08, { from: 2000, to: 3200, vol: 0.04 });
}
function sfxCoin() {
  if (!sfxReady('coin', 160)) return;
  tone(1568, 0.09, { type: 'square', vol: 0.045 });
  tone(2093, 0.16, { type: 'square', vol: 0.045, delay: 0.06 });
}
function sfxItem() {
  if (!sfxReady('item', 200)) return;
  arp([880, 1175, 1568], 0.06, { type: 'triangle', vol: 0.11, dur: 0.2 });
}
function sfxLevelUp() {
  if (!sfxReady('levelup', 400)) return;
  arp([523, 659, 784, 1047, 1319], 0.09, { type: 'triangle', vol: 0.15, dur: 0.35 });
  tone(262, 0.5, { type: 'sine', vol: 0.08 });
}
function sfxFanfare() { // 轉職 / 主線完成
  if (!sfxReady('fanfare', 400)) return;
  arp([523, 523, 523, 659, 784, 1047], 0.11, { type: 'triangle', vol: 0.16, dur: 0.4 });
  arp([262, 330, 392, 523], 0.11, { type: 'sine', vol: 0.09, dur: 0.5 });
}
function sfxQuest() {
  if (!sfxReady('quest', 300)) return;
  arp([784, 988, 1175], 0.08, { type: 'triangle', vol: 0.13, dur: 0.3 });
}
function sfxRefine(ok) {
  if (!sfxReady('refine', 200)) return;
  if (ok) { noise(0.08, { from: 3000, to: 5000, vol: 0.08 }); arp([1047, 1319, 1568], 0.07, { type: 'triangle', vol: 0.12, dur: 0.25 }); }
  else { tone(330, 0.25, { type: 'sawtooth', slideTo: 165, vol: 0.09 }); noise(0.2, { filterType: 'lowpass', from: 1200, to: 150, vol: 0.12 }); }
}
function sfxClick() {
  if (!sfxReady('click', 50)) return;
  tone(880, 0.05, { type: 'triangle', vol: 0.06 });
}
function sfxPanel() {
  if (!sfxReady('panel', 120)) return;
  tone(587, 0.09, { type: 'sine', slideTo: 880, vol: 0.08 });
}
function sfxTeleport() {
  if (!sfxReady('teleport', 300)) return;
  tone(440, 0.45, { type: 'sine', slideTo: 1760, vol: 0.1 });
  noise(0.4, { from: 600, to: 3600, vol: 0.06 });
}
function sfxChat() {
  if (!sfxReady('chat', 150)) return;
  tone(1047, 0.07, { type: 'sine', vol: 0.07 });
}
function sfxToggle(on) {
  if (!sfxReady('toggle', 120)) return;
  if (on) arp([659, 988], 0.06, { type: 'triangle', vol: 0.11, dur: 0.16 });
  else arp([988, 659], 0.06, { type: 'triangle', vol: 0.09, dur: 0.16 });
}
function sfxError() {
  if (!sfxReady('error', 250)) return;
  tone(160, 0.18, { type: 'square', slideTo: 120, vol: 0.07 });
}
function sfxInvite() {
  if (!sfxReady('invite', 400)) return;
  arp([880, 880, 1175], 0.12, { type: 'sine', vol: 0.12, dur: 0.25 });
}

/* ----- 背景音樂：《遊戲主題曲》（使用者提供，Suno 生成）循環播放 ----- */
let bgmAudio = null;
function bgmVolume() {
  return (soundSettings.muted || !soundSettings.music) ? 0 : 0.45 * soundSettings.volume;
}
function ensureBgm() {
  if (!bgmAudio) {
    bgmAudio = new Audio('bgm.mp3');
    bgmAudio.loop = true;
    bgmAudio.preload = 'auto';
  }
  bgmAudio.volume = bgmVolume();
  return bgmAudio;
}
function maybeStartMusic() {
  if (!soundSettings.music || soundSettings.muted || !inGame) return;
  if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
  const a = ensureBgm();
  if (a.paused) { const p = a.play(); if (p && p.catch) p.catch(() => {}); }
}
function stopMusic() {
  if (bgmAudio && !bgmAudio.paused) bgmAudio.pause();
}
function setMusicTheme(theme) {
  // 主題曲全地圖共用，切地圖不中斷播放
  maybeStartMusic();
}

/* ---------------- 經驗 / 升級 ---------------- */
function gainExp(amount, silent) {
  if (!char || amount <= 0) return;
  char.exp += amount;
  char.jobExp += Math.round(amount * 0.7);
  let leveled = false;
  while (char.exp >= expNeed(char.level)) {
    char.exp -= expNeed(char.level);
    char.level++; char.points += 3; leveled = true;
  }
  while (char.jobLevel < 50 && char.jobExp >= jobExpNeed(char.jobLevel)) {
    char.jobExp -= jobExpNeed(char.jobLevel);
    char.jobLevel++;
    if (!silent) { systemChat('🎉 Job 等級提升至 ' + char.jobLevel + '！'); sfxQuest(); }
    if (char.job === 'novice' && char.jobLevel >= 10) toast('Job Lv.10！到「角色」面板轉職吧');
    if (!char.secondJob && char.job !== 'novice' && char.jobLevel >= 20) toast('Job Lv.20！可進行二轉');
  }
  calcDerived();
  if (leveled) {
    char.hp = derived.maxHp; char.sp = derived.maxSp;
    addFloater(char.x, char.y - 95, 'LEVEL UP! Lv.' + char.level, '#ffd97a', 24);
    spawnFx({ kind: 'levelup', x: char.x, y: char.y, dur: 1100 });
    systemChat('🎉 升級！現在是 Lv.' + char.level + '，獲得 3 點屬性點數。');
    sfxLevelUp();
    sendJoin(true);
  }
  updateHud(); scheduleSave();
}

/* ---------------- WebSocket ---------------- */
function wsUrl() {
  const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
  return proto + '//' + location.host + '/ws?token=' + encodeURIComponent(token);
}
function setConn(on, text) {
  const el = $('connStatus');
  el.className = 'conn ' + (on ? 'on' : 'off');
  el.textContent = '● ' + text;
}
function connectWs() {
  closeWs(true);
  if (!token) return;
  setConn(false, '連線中…');
  let socket;
  try { socket = new WebSocket(wsUrl()); } catch (e) { scheduleReconnect(); return; }
  ws = socket;
  const wakeTimer = setTimeout(() => { if (!wsOpen) setConn(false, '伺服器喚醒中…'); }, 3000);
  socket.onopen = () => {
    clearTimeout(wakeTimer);
    wsOpen = true; reconnectDelay = 1000;
    setConn(true, '已連線');
    sendJoin(true);
    clearInterval(pingTimer);
    pingTimer = setInterval(() => wsSend({ type: 'ping' }), 25000);
  };
  socket.onmessage = (ev) => {
    let msg; try { msg = JSON.parse(ev.data); } catch (e) { return; }
    handleWs(msg);
  };
  socket.onclose = () => {
    clearTimeout(wakeTimer);
    const wasOpen = wsOpen;
    wsOpen = false; clearInterval(pingTimer);
    if (inGame && token) {
      setConn(false, '斷線重連中…');
      if (wasOpen) systemChat('⚠️ 與伺服器斷線，自動重連中…（期間可本地遊玩）');
      localMode = true; spawnLocalMonsters();
      scheduleReconnect();
    }
  };
  socket.onerror = () => { try { socket.close(); } catch (e) { /* noop */ } };
}
function scheduleReconnect() {
  clearTimeout(reconnectTimer);
  reconnectTimer = setTimeout(() => { if (inGame && token) connectWs(); }, reconnectDelay);
  reconnectDelay = Math.min(reconnectDelay * 1.8, 15000);
}
function closeWs(keepTimer) {
  clearInterval(pingTimer);
  if (!keepTimer) clearTimeout(reconnectTimer);
  if (ws) { try { ws.onclose = null; ws.close(); } catch (e) { /* noop */ } ws = null; }
  wsOpen = false;
}
function wsSend(obj) {
  if (ws && wsOpen && ws.readyState === WebSocket.OPEN) {
    try { ws.send(JSON.stringify(obj)); return true; } catch (e) { return false; }
  }
  return false;
}
function sendJoin(force) {
  if (!char || !derived) return;
  const now = Date.now();
  if (!force && now - lastJoinSentAt < 1500) return;
  lastJoinSentAt = now;
  wsSend({
    type: 'join',
    character: {
      name: char.name, level: char.level, job: char.job,
      hairStyle: char.hairStyle, hairColor: char.hairColor,
      map: char.map, x: Math.round(char.x), y: Math.round(char.y),
      hp: Math.round(char.hp), maxHp: derived.maxHp,
      atk: Math.max(derived.atk, Math.round(derived.matk * 0.9)), matk: derived.matk, def: derived.def, range: derived.range
    }
  });
}
function sendMove(force) {
  const now = Date.now();
  if (!force && now - lastMoveSentAt < 120) return;
  lastMoveSentAt = now;
  wsSend({ type: 'move', x: Math.round(char.x), y: Math.round(char.y), map: char.map, hp: Math.round(char.hp), maxHp: derived.maxHp });
}
/* 合併伺服器怪物快照：保留既有物件做位置插值（快照每 250ms 跳一步，
   直接換陣列會讓怪物瞬移、追怪抖動）；切換本地/伺服器清單時，
   目標遺失則改鎖同種類最近的一隻，不讓自動戰鬥突然亂跑。 */
function mergeMonsters(list) {
  const oldTarget = monsters.find((m) => m.id === targetMonsterId) || null;
  const byId = new Map(monsters.map((m) => [m.id, m]));
  monsters = (list || []).map((nm) => {
    const old = byId.get(nm.id);
    if (old) {
      old.defId = nm.defId; old.map = nm.map; old.hp = nm.hp; old.maxHp = nm.maxHp;
      old.tx = nm.x; old.ty = nm.y;
      if (Math.hypot(nm.x - old.x, nm.y - old.y) > 280) { old.x = nm.x; old.y = nm.y; } // 重生/傳送才瞬移
      return old;
    }
    return Object.assign({}, nm, { tx: nm.x, ty: nm.y });
  });
  if (targetMonsterId && !monsters.some((m) => m.id === targetMonsterId && m.hp > 0)) {
    // 目標死亡/消失：清空目標，交給自動選怪重新挑（打最近的、輪換種類），
    // 不要自動改鎖同種類，否則會一直打同一種怪。
    targetMonsterId = null;
    manualTargetId = null;
  }
}
function handleWs(msg) {
  switch (msg.type) {
    case 'kicked':
      // 同帳號在其他裝置登入：停止重連與存檔，回到登入畫面
      inGame = false; autoBattle = false;
      closeWs();
      alert('此帳號已在其他裝置登入，你已被登出。');
      logout();
      break;
    case 'welcome':
      playerId = msg.playerId;
      players = (msg.players || []).filter((p) => p.id !== playerId);
      if (Array.isArray(msg.monsters)) { mergeMonsters(msg.monsters); localMode = false; }
      if (Array.isArray(msg.chat)) {
        chatLog = msg.chat.map((c) => ({ from: c.from, text: c.text, at: c.at, channel: c.channel }));
        renderChat();
      }
      party = msg.party || null;
      renderPartyFrames();
      systemChat('🌐 已連上伺服器，歡迎來到艾爾蘭世界！');
      break;
    case 'presence':
      players = (msg.players || []).filter((p) => p.id !== playerId);
      if ((panelTab === 'online' || panelTab === 'party') && !$('panelModal').classList.contains('hidden')) renderPanel();
      break;
    case 'party_update':
      party = msg.party || null;
      renderPartyFrames();
      if (panelTab === 'party' && !$('panelModal').classList.contains('hidden')) renderPanel();
      break;
    case 'party_invite':
      sfxInvite();
      showPartyInvite(msg);
      break;
    case 'monsters':
      mergeMonsters(msg.monsters || []);
      localMode = false;
      break;
    case 'chat':
      pushChat(msg.from, msg.text, msg.channel);
      if (msg.from && msg.from !== char.name) bubbles[msg.from] = { text: msg.text, until: Date.now() + 4500 };
      break;
    case 'hit': {
      const m = monsters.find((x) => x.id === msg.monsterId);
      const hx = typeof msg.x === 'number' ? msg.x : (m ? m.x : char.x);
      const hy = typeof msg.y === 'number' ? msg.y : (m ? m.y : char.y);
      addFloater(hx + rand(-14, 14), hy - 55, String(msg.damage) + (msg.crit ? '!' : ''),
        msg.crit ? '#ffcf3d' : (msg.playerId === playerId ? '#ffffff' : '#cfe2ff'), msg.crit ? 26 : 19);
      const aType = skillTypeById(msg.skillId);
      let attackerX = char.x, attackerY = char.y, attackerJob = char.job;
      if (msg.playerId === playerId) {
        // 自己：doAttack 已觸發動畫就不重啟（避免節奏被打斷）；沒觸發過才補
        if (!myAttackAnim || performance.now() - myAttackAnim.at > 160) triggerMyAttack(aType);
      } else {
        const ap = players.find((pp) => pp.id === msg.playerId);
        if (ap) {
          attackerX = ap.x; attackerY = ap.y; attackerJob = ap.job;
          triggerPlayerAttack(ap.id, aType, hx >= ap.x ? 1 : -1);
          spawnProjectile(ap.x, ap.y, hx, hy, ap.job, aType);
        }
      }
      if (m) {
        m.hurtAt = performance.now(); // 與 drawWorld 的 rAF 時鐘一致
        m.hurtDir = hx >= attackerX ? 1 : -1;
        m.hurtCrit = !!msg.crit;
      }
      if (msg.playerId === playerId) sfxHit(!!msg.crit, aType === 'aoe');
      spawnImpact(hx, hy, msg.crit, aType === 'aoe' ? '#c9a8ff' : undefined);
      if (aType === 'aoe') spawnFx({ kind: 'ring', x: hx, y: hy, r: 95, dur: 420, color: '#c9a8ff' });
      break;
    }
    case 'reward': onReward(msg.exp || 0, msg.zeny || 0, msg.item || null, msg.monsterName || '', !!msg.partyShare, msg.bell || 0);
      break;
    case 'damage': onDamage(msg.amount || 0, msg.monsterName || '怪物');
      break;
    case 'system': systemChat(msg.text || ''); break;
    case 'pong': break;
    default: break;
  }
}

/* ---------------- 本地模擬怪物（斷線/未連上時） ---------------- */
function spawnLocalMonsters() {
  if (!char) return;
  const defs = DATA.monsters.filter((d) => d.map === char.map);
  const list = [];
  defs.forEach((d) => {
    const n = d.boss ? 1 : d.elite ? 2 : 6;
    for (let i = 0; i < n; i++) {
      list.push({
        id: 'local_' + d.id + '_' + i, defId: d.id, map: d.map,
        x: rand(90, WORLD().width - 90), y: rand(90, WORLD().height - 90),
        hp: d.hp, maxHp: d.hp, wanderAt: 0, tx: 0, ty: 0, atkAt: 0
      });
    }
  });
  mergeMonsters(list);
}
function tickLocalMonsters(now, dt) {
  if (!localMode || !char) return;
  monsters.forEach((m) => {
    const def = monsterDef(m.defId); if (!def) return;
    const dx = char.x - m.x, dy = char.y - m.y, dist = Math.hypot(dx, dy);
    if (def.aggressive && dist < 240 && dist > 46) {
      m.x += (dx / dist) * 62 * dt; m.y += (dy / dist) * 62 * dt;
    } else if (now > m.wanderAt) {
      m.wanderAt = now + rand(2000, 5000);
      m.tx = clamp(m.x + rand(-160, 160), 60, WORLD().width - 60);
      m.ty = clamp(m.y + rand(-160, 160), 60, WORLD().height - 60);
    } else if (dist >= 46 || !def.aggressive) {
      const wx = m.tx - m.x, wy = m.ty - m.y, wd = Math.hypot(wx, wy);
      if (wd > 6) { m.x += (wx / wd) * 34 * dt; m.y += (wy / wd) * 34 * dt; }
    }
    if (dist < 62 && now - (m.atkAt || 0) > 1400 && char.hp > 0) {
      m.atkAt = now;
      onDamage(Math.max(1, Math.round(def.atk * rand(0.8, 1.2))), def.name);
    }
    m.tx = m.x; m.ty = m.y;
  });
}

/* ---------------- 獎勵 / 受傷 / 死亡 ---------------- */
function potionKind(idName, healPct, spPct) {
  if (spPct || /blue|藍|grape|葡萄/i.test(idName || '')) return 'blue';
  if ((healPct && healPct >= 50) || /orange|橙|white|白/i.test(idName || '')) return 'orange';
  return 'red';
}
function normalizeItem(item) {
  if (!item) return null;
  if (typeof item === 'string') {
    const shop = DATA.shop.find((s) => s.name === item || s.id === item);
    if (shop && shop.type !== 'potion') return { uid: uid(), name: shop.name, type: shop.type, atk: shop.atk || 0, matk: shop.matk || 0, def: shop.def || 0, hp: shop.hp || 0, sp: shop.sp || 0, refine: 0, card: null };
    if (/卡/.test(item)) return { uid: uid(), name: item, type: 'card', atk: randi(3, 10), def: randi(0, 5), refine: 0, card: null };
    if (/藥水|葡萄汁/.test(item)) return { potion: potionKind(item) };
    return { uid: uid(), name: item, type: 'misc', atk: 0, def: 0, refine: 0, card: null };
  }
  if (typeof item === 'object') {
    if (item.type === 'potion' || /藥水/.test(item.name || '')) {
      return { potion: potionKind((item.name || '') + (item.id || ''), item.healPct, item.spPct) };
    }
    const it = {
      uid: item.uid || uid(), name: item.name || '未知物品',
      type: item.type || (/卡/.test(item.name || '') ? 'card' : 'misc'),
      atk: item.atk || 0, matk: item.matk || 0, def: item.def || 0,
      hp: item.hp || 0, sp: item.sp || 0, refine: item.refine || 0, card: item.card || null
    };
    // 伺服器卡片掉落以 stat/amount 表示，轉成對應屬性欄位
    if (item.stat && item.amount) {
      const key = item.stat === 'maxHp' ? 'hp' : item.stat;
      if (['atk', 'matk', 'def', 'hp', 'sp'].includes(key)) it[key] = (it[key] || 0) + item.amount;
    }
    return it;
  }
  return null;
}
const XMAS_END = Date.parse('2026-12-28T23:59:59+08:00');
const xmasOn = () => Date.now() <= XMAS_END;
function onReward(exp, zeny, item, monsterName, partyShare, bell) {
  if (!char) return;
  if (!partyShare) sfxMonsterDie();
  if (item) sfxItem(); else if (zeny > 0) sfxCoin();
  if (!partyShare) char.kills = (char.kills || 0) + 1;
  char.zeny += zeny;
  if (exp > 0) addFloater(char.x, char.y - 88, (partyShare ? '🤝 +' : '+') + exp + ' EXP', partyShare ? '#7be495' : '#ffe27a', 16);
  if (zeny > 0) addFloater(char.x, char.y - 70, '+' + zeny + ' Zeny', '#ffd97a', 14);
  gainExp(exp);
  const it = normalizeItem(item);
  if (it && it.potion) { char.potions[it.potion]++; systemChat('🎁 獲得藥水 ×1'); }
  else if (it) { char.inventory.push(it); systemChat('🎁 獲得物品：' + it.name); toast('獲得 ' + it.name + '！'); }
  if (bell > 0) { for (let i = 0; i < bell; i++) char.inventory.push({ uid: uid(), name: '聖誕鈴鐺', type: 'event', atk: 0, matk: 0, def: 0, hp: 0, sp: 0, refine: 0, card: null }); systemChat('🔔 獲得聖誕鈴鐺 ×' + bell + '（集 10 個到商店換聖誕帽）'); addFloater(char.x, char.y - 104, '🔔 聖誕鈴鐺 +' + bell, '#ffd93d', 15); }
  // 討伐任務進度
  const def = DATA.monsters.find((d) => d.name === monsterName);
  if (char.quest && def && char.quest.defId === def.id && char.quest.count < char.quest.need) {
    char.quest.count++;
    if (char.quest.count >= char.quest.need) { toast('討伐任務完成！到任務面板領獎'); systemChat('📜 討伐任務完成，可領取獎勵！'); }
  }
  // 遠征任務鏈進度
  const step = CHAIN[char.chainStep];
  if (step && def) {
    if (step.type === 'kill' && def.map === step.map && char.chainCount < step.need) char.chainCount++;
    if (step.type === 'boss' && (def.boss || def.elite) && char.chainCount < step.need) char.chainCount++;
    if (step.type === 'kill' && char.chainCount >= step.need) toast('遠征任務「' + step.title + '」完成！');
  }
  storyKillProgress(def); // 主線進度（隊伍分享擊殺也計）
  if (targetMonsterId && !monsters.some((m) => m.id === targetMonsterId && m.hp > 0)) targetMonsterId = null;
  updateHud(); buildHotbar(); scheduleSave();
  if (!$('panelModal').classList.contains('hidden') && panelTab === 'quest') renderPanel();
}
function onDamage(amount, monsterName) {
  if (!char || char.hp <= 0) return;
  const reduced = Math.max(1, Math.round(amount * 100 / (100 + derived.def * 2.2)));
  char.hp -= reduced;
  myHurtAt = performance.now();
  sfxHurt();
  addFloater(char.x + rand(-10, 10), char.y - 82, '-' + reduced, '#ff6b6b', 19);
  if (char.hp <= 0) {
    char.hp = 0;
    char.offlineAuto = null;
    autoBattle = false; autoMoveSuppress = false; targetMonsterId = null; manualTargetId = null; moveTarget = null;
    $('autoBtn').classList.remove('on');
    sfxDeath();
    toast('你被' + monsterName + '擊倒了…回到小鎮復活');
    systemChat('💀 你被' + monsterName + '擊倒，回到' + mapDef('town').name + '復活。');
    setTimeout(() => {
      char.map = 'town'; char.x = 800; char.y = 650;
      calcDerived(); char.hp = derived.maxHp; char.sp = derived.maxSp;
      targetMonsterId = null; manualTargetId = null; moveTarget = null; autoBattle = false; autoMoveSuppress = false;
      $('autoBtn').classList.remove('on');
      if (localMode) spawnLocalMonsters();
      setMusicTheme('town');
      sendJoin(true); updateHud(); scheduleSave();
    }, 900);
  }
  updateHud(); scheduleSave();
}

/* ---------------- 聊天 ---------------- */
function pushChat(from, text, channel) {
  chatLog.push({ from, text, at: Date.now(), channel: channel || 'world' });
  if (chatLog.length > 80) chatLog.shift();
  renderChat();
}
function systemChat(text) { if (text) pushChat(null, text); }
function renderChat() {
  const log = $('chatLog');
  if (!log) return;
  log.innerHTML = chatLog.map((c) => c.from
    ? (c.channel === 'party'
      ? '<div class="party"><span class="who">[隊伍] ' + esc(c.from) + '：</span>' + esc(c.text) + '</div>'
      : '<div><span class="who">' + esc(c.from) + '：</span>' + esc(c.text) + '</div>')
    : '<div class="sys">' + esc(c.text) + '</div>').join('');
  log.scrollTop = log.scrollHeight;
}
$('chatForm').addEventListener('submit', (ev) => {
  ev.preventDefault();
  const input = $('chatInput');
  const text = input.value.trim();
  if (!text || !char) return;
  input.value = '';
  if (chatChannel === 'party' && !party) { toast('你還沒有隊伍，先邀請朋友組隊吧！'); sfxError(); return; }
  sfxChat();
  if (!wsSend({ type: 'chat', text, channel: chatChannel })) {
    pushChat(char.name, text, chatChannel);
    systemChat('（目前離線，訊息只顯示在本地）');
  }
  bubbles[char.name] = { text, until: Date.now() + 4500 };
});
document.querySelectorAll('#chatChannels button').forEach((b) => b.addEventListener('click', () => {
  chatChannel = b.dataset.channel;
  document.querySelectorAll('#chatChannels button').forEach((x) => x.classList.toggle('sel', x === b));
  $('chatInput').placeholder = chatChannel === 'party' ? '輸入隊伍訊息…' : '輸入訊息…';
  $('chatInput').focus();
}));
$('chatToggle').addEventListener('click', () => {
  const box = $('chatBox');
  box.classList.toggle('collapsed');
  $('chatArrow').textContent = box.classList.contains('collapsed') ? '▸' : '▾';
});

/* ---------------- 組隊 UI ---------------- */
function isPartyMember(id) {
  return !!(party && party.members.some((m) => m.id === id));
}
function renderPartyFrames() {
  const box = $('partyFrames');
  if (!box) return;
  const others = party ? party.members.filter((m) => m.id !== playerId) : [];
  if (!others.length) { box.classList.add('hidden'); box.innerHTML = ''; return; }
  box.classList.remove('hidden');
  box.innerHTML = others.map((m) => {
    const pct = m.maxHp ? clamp(m.hp / m.maxHp * 100, 0, 100) : 0;
    return '<div class="party-frame"><span class="pf-map">' + esc(mapDef(m.map).name) + '</span>' +
      '<div class="pf-name">' + (party.leaderId === m.id ? '👑 ' : '') + esc(m.name) + ' Lv.' + m.level + '</div>' +
      '<div class="pf-hp"><div style="width:' + pct + '%"></div></div></div>';
  }).join('');
}
function hidePartyInvite() {
  $('partyInvite').classList.add('hidden');
  partyInviteFromId = null;
  clearTimeout(partyInviteTimer);
}
function showPartyInvite(msg) {
  partyInviteFromId = msg.fromId;
  $('partyInviteText').textContent = '🤝 ' + msg.fromName + '（Lv.' + (msg.level || 1) + ' ' +
    jobName({ job: msg.job }) + '）邀請你加入隊伍';
  $('partyInvite').classList.remove('hidden');
  clearTimeout(partyInviteTimer);
  partyInviteTimer = setTimeout(hidePartyInvite, msg.expiresInMs || 30000); // 30 秒自動消失
  toast('🤝 收到組隊邀請');
}
$('partyInviteAccept').addEventListener('click', () => {
  if (partyInviteFromId != null) wsSend({ type: 'party_accept', fromId: partyInviteFromId });
  hidePartyInvite();
});
$('partyInviteDecline').addEventListener('click', () => {
  if (partyInviteFromId != null) wsSend({ type: 'party_decline', fromId: partyInviteFromId });
  hidePartyInvite();
});

/* ---------------- Canvas / 世界渲染 ---------------- */
const canvas = $('gameCanvas');
const ctx = canvas.getContext('2d');
let viewW = 0, viewH = 0, dpr = 1;
function resizeCanvas() {
  dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  viewW = window.innerWidth; viewH = window.innerHeight;
  canvas.width = viewW * dpr; canvas.height = viewH * dpr;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

function themeKey(map) {
  const t = (map && map.theme) || (map && map.id) || 'plains';
  return { grass: 'plains', ruin: 'ruins', lava: 'canyon' }[t] || t;
}
const THEMES = {
  town:   { ground: '#cbb98a', ground2: '#bfae7c', deco: '#8a9a5b', path: '#a98f5f' },
  plains: { ground: '#8fd07a', ground2: '#7fc46c', deco: '#5da84c', path: '#d8c98f' },
  forest: { ground: '#4d7a4a', ground2: '#426b3f', deco: '#2e5230', path: '#8a7a55' },
  ruins:  { ground: '#a89a80', ground2: '#978a6e', deco: '#6e6250', path: '#c2b498' },
  canyon: { ground: '#8a4a32', ground2: '#7a3f2a', deco: '#5a2c1c', path: '#c97a4a' },
  snow:   { ground: '#e6f0f8', ground2: '#d4e4f2', deco: '#a8c4dc', path: '#c4d8ea' }
};
/* 決定性偽隨機裝飾（同地圖每次相同） */
function seeded(seed) { let s = seed; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
const decoCache = {};
function decorations(mapId) {
  if (decoCache[mapId]) return decoCache[mapId];
  const rnd = seeded(mapId.split('').reduce((a, c) => a + c.charCodeAt(0) * 131, 7));
  const list = [];
  for (let i = 0; i < 130; i++) list.push({ x: rnd() * WORLD().width, y: rnd() * WORLD().height, r: rnd(), kind: Math.floor(rnd() * 4) });
  decoCache[mapId] = list;
  return list;
}
/* 地面預渲染：每張地圖畫一次到 offscreen canvas，之後每幀只貼圖，手機不掉幀 */
const groundCache = {};
function groundCanvas(mapId, themeName, theme) {
  if (groundCache[mapId]) return groundCache[mapId];
  const W = WORLD().width, H = WORLD().height;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d');
  const rnd = seeded(mapId.split('').reduce((a, c) => a + c.charCodeAt(0) * 977, 31));
  // 漸層底色
  const grad = g.createLinearGradient(0, 0, W * 0.3, H);
  grad.addColorStop(0, shadeColor(theme.ground, 0.10));
  grad.addColorStop(0.55, theme.ground);
  grad.addColorStop(1, shadeColor(theme.ground2, -0.06));
  g.fillStyle = grad; g.fillRect(0, 0, W, H);
  // 柔和色塊（草地深淺/雪堆/岩面）
  for (let i = 0; i < 46; i++) {
    const x = rnd() * W, y = rnd() * H, r = 90 + rnd() * 230;
    const rg = g.createRadialGradient(x, y, 0, x, y, r);
    const c = rnd() > 0.5 ? shadeColor(theme.ground, 0.13) : shadeColor(theme.ground2, -0.10);
    rg.addColorStop(0, c + ''); rg.addColorStop(1, 'rgba(0,0,0,0)');
    g.globalAlpha = 0.35; g.fillStyle = rg;
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }
  g.globalAlpha = 1;
  // 棋盤格（很淡，增加地面層次）
  const tile = 100;
  g.fillStyle = 'rgba(255,255,255,.05)';
  for (let gx = 0; gx < W; gx += tile) for (let gy = 0; gy < H; gy += tile)
    if (((gx / tile) + (gy / tile)) % 2 === 0) g.fillRect(gx, gy, tile, tile);
  // 中央道路：底色 + 邊緣石子 + 路面斑點
  g.fillStyle = theme.path; g.globalAlpha = 0.6;
  g.fillRect(0, H / 2 - 45, W, 90); g.fillRect(W / 2 - 45, 0, 90, H);
  g.globalAlpha = 1;
  g.fillStyle = shadeColor(theme.path, -0.25);
  for (let x = 14; x < W; x += 34) {
    g.beginPath(); g.ellipse(x + rnd() * 8, H / 2 - 47, 7, 4, 0, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.ellipse(x + rnd() * 8, H / 2 + 47, 7, 4, 0, 0, Math.PI * 2); g.fill();
  }
  for (let y = 14; y < H; y += 34) {
    g.beginPath(); g.ellipse(W / 2 - 47, y + rnd() * 8, 4, 7, 0, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.ellipse(W / 2 + 47, y + rnd() * 8, 4, 7, 0, 0, Math.PI * 2); g.fill();
  }
  for (let i = 0; i < 260; i++) {
    const onH = rnd() > 0.5;
    const x = onH ? rnd() * W : W / 2 - 40 + rnd() * 80;
    const y = onH ? H / 2 - 40 + rnd() * 80 : rnd() * H;
    g.fillStyle = rnd() > 0.5 ? 'rgba(0,0,0,.10)' : 'rgba(255,255,255,.12)';
    g.beginPath(); g.ellipse(x, y, 3 + rnd() * 6, 2 + rnd() * 3, rnd() * 3, 0, Math.PI * 2); g.fill();
  }
  // 主題紋理
  if (themeName === 'plains' || themeName === 'forest' || themeName === 'town') {
    g.strokeStyle = shadeColor(theme.deco, 0.08); g.lineWidth = 2; g.lineCap = 'round';
    for (let i = 0; i < 520; i++) {
      const x = rnd() * W, y = rnd() * H, h = 6 + rnd() * 9;
      g.globalAlpha = 0.35 + rnd() * 0.4;
      g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 2, y - h * 0.6, x + (rnd() * 6 - 3), y - h); g.stroke();
    }
    g.globalAlpha = 1;
    const flowerCols = ['#e06a9a', '#ffd97a', '#ffffff', '#b48ae0'];
    for (let i = 0; i < (themeName === 'town' ? 40 : 70); i++) {
      g.fillStyle = flowerCols[Math.floor(rnd() * 4)];
      const x = rnd() * W, y = rnd() * H;
      for (let k = 0; k < 4; k++) { g.beginPath(); g.arc(x + Math.cos(k * 1.57) * 3, y + Math.sin(k * 1.57) * 3, 2.4, 0, Math.PI * 2); g.fill(); }
      g.fillStyle = '#ffe27a'; g.beginPath(); g.arc(x, y, 1.8, 0, Math.PI * 2); g.fill();
    }
  } else if (themeName === 'snow') {
    for (let i = 0; i < 420; i++) {
      g.fillStyle = rnd() > 0.4 ? 'rgba(255,255,255,.8)' : 'rgba(168,196,220,.55)';
      g.beginPath(); g.ellipse(rnd() * W, rnd() * H, 2 + rnd() * 7, 1.5 + rnd() * 3, 0, 0, Math.PI * 2); g.fill();
    }
    g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 1.6; g.lineCap = 'round';
    for (let i = 0; i < 60; i++) { // 雪地閃光十字
      const x = rnd() * W, y = rnd() * H, r = 3 + rnd() * 4;
      g.beginPath(); g.moveTo(x - r, y); g.lineTo(x + r, y); g.moveTo(x, y - r); g.lineTo(x, y + r); g.stroke();
    }
  } else if (themeName === 'canyon') {
    g.strokeStyle = 'rgba(40,16,8,.55)'; g.lineWidth = 2.4; g.lineCap = 'round';
    for (let i = 0; i < 42; i++) { // 岩石裂縫
      let x = rnd() * W, y = rnd() * H;
      g.beginPath(); g.moveTo(x, y);
      for (let k = 0; k < 5; k++) { x += rnd() * 70 - 35; y += rnd() * 44 - 22; g.lineTo(x, y); }
      g.stroke();
    }
    for (let i = 0; i < 26; i++) { // 熔岩細縫微光
      let x = rnd() * W, y = rnd() * H;
      g.strokeStyle = 'rgba(255,110,40,.5)'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(x, y);
      for (let k = 0; k < 4; k++) { x += rnd() * 60 - 30; y += rnd() * 36 - 18; g.lineTo(x, y); }
      g.stroke();
    }
    for (let i = 0; i < 300; i++) {
      g.fillStyle = rnd() > 0.5 ? 'rgba(0,0,0,.16)' : 'rgba(255,190,140,.14)';
      g.beginPath(); g.ellipse(rnd() * W, rnd() * H, 3 + rnd() * 8, 2 + rnd() * 4, rnd() * 3, 0, Math.PI * 2); g.fill();
    }
  } else if (themeName === 'ruins') {
    g.strokeStyle = 'rgba(90,78,58,.4)'; g.lineWidth = 2;
    for (let x = 0; x <= W; x += 100) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
    for (let y = 0; y <= H; y += 100) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
    g.strokeStyle = 'rgba(70,60,44,.5)';
    for (let i = 0; i < 36; i++) {
      let x = rnd() * W, y = rnd() * H;
      g.beginPath(); g.moveTo(x, y);
      for (let k = 0; k < 4; k++) { x += rnd() * 56 - 28; y += rnd() * 40 - 20; g.lineTo(x, y); }
      g.stroke();
    }
    for (let i = 0; i < 200; i++) {
      g.fillStyle = rnd() > 0.5 ? 'rgba(0,0,0,.12)' : 'rgba(255,250,230,.14)';
      g.beginPath(); g.ellipse(rnd() * W, rnd() * H, 3 + rnd() * 7, 2 + rnd() * 3, rnd() * 3, 0, Math.PI * 2); g.fill();
    }
    g.fillStyle = 'rgba(90,130,70,.5)'; // 青苔
    for (let i = 0; i < 90; i++) { g.beginPath(); g.ellipse(rnd() * W, rnd() * H, 5 + rnd() * 12, 3 + rnd() * 5, 0, 0, Math.PI * 2); g.fill(); }
  }
  for (const k of Object.keys(groundCache)) delete groundCache[k]; // 只留目前地圖，省記憶體
  groundCache[mapId] = cv;
  return cv;
}
/* 氛圍粒子：花粉/螢火蟲/雪花/火星，螢幕空間 26 顆，位置由時間推算不需狀態 */
function drawAmbient(themeName, now) {
  const conf = {
    plains: ['255,240,180', 0.5, 2.2], town: ['255,230,170', 0.45, 2],
    forest: ['190,255,170', 0.8, 2.4], snow: ['255,255,255', 0.9, 2.6],
    canyon: ['255,160,80', 0.85, 2.2], ruins: ['230,220,190', 0.4, 2]
  }[themeName] || ['255,240,180', 0.5, 2.2];
  ctx.save();
  for (let i = 0; i < 26; i++) {
    const seedX = (i * 137.5) % 1, seedY = (i * 89.3) % 1;
    const drift = themeName === 'snow' ? 0.016 : themeName === 'canyon' ? -0.02 : 0.006;
    let px = (seedX + Math.sin(now / 2600 + i * 2.1) * 0.02) * viewW;
    let py = ((seedY + now * drift / 1000 + 1) % 1) * viewH;
    const tw = 0.35 + 0.65 * Math.abs(Math.sin(now / 700 + i * 1.7));
    ctx.fillStyle = 'rgba(' + conf[0] + ',' + (conf[1] * tw) + ')';
    ctx.beginPath(); ctx.arc(px, py, conf[2] * (0.7 + tw * 0.5), 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}
let vignetteCache = null;
function drawVignette() {
  const key = viewW + 'x' + viewH;
  if (!vignetteCache || vignetteCache.key !== key) {
    const cv = document.createElement('canvas'); cv.width = Math.max(2, viewW); cv.height = Math.max(2, viewH);
    const g = cv.getContext('2d');
    const rg = g.createRadialGradient(viewW / 2, viewH / 2, Math.min(viewW, viewH) * 0.42, viewW / 2, viewH / 2, Math.max(viewW, viewH) * 0.78);
    rg.addColorStop(0, 'rgba(0,0,0,0)'); rg.addColorStop(1, 'rgba(8,10,26,.34)');
    g.fillStyle = rg; g.fillRect(0, 0, viewW, viewH);
    const top = g.createLinearGradient(0, 0, 0, viewH * 0.16);
    top.addColorStop(0, 'rgba(255,244,200,.10)'); top.addColorStop(1, 'rgba(255,244,200,0)');
    g.fillStyle = top; g.fillRect(0, 0, viewW, viewH * 0.16);
    vignetteCache = { key, cv };
  }
  ctx.drawImage(vignetteCache.cv, 0, 0);
}
const NPCS = [
  { name: '商人・阿金', job: 'merchant', hairStyle: 0, hairColor: '#5a3a1e', x: 660, y: 560, line: '藥水裝備應有盡有！' },
  { name: '祭司・莉亞', job: 'acolyte', hairStyle: 1, hairColor: '#e8c96a', x: 940, y: 560, line: '願女神祝福你。' },
  { name: '鐵匠・老鐵', job: 'merchant', hairStyle: 4, hairColor: '#b03a2e', x: 800, y: 430, line: '精煉找我就對了！' },
  { name: '守衛・卡爾', job: 'swordsman', hairStyle: 6, hairColor: '#2b2118', x: 800, y: 820, line: '草原在傳送門方向，小心蜜蜂！' }
];
function drawWorld(now) {
  if (!char) return;
  const theme = THEMES[themeKey(mapDef(char.map))] || THEMES.plains;
  camera.x = clamp(char.x - viewW / 2, 0, Math.max(0, WORLD().width - viewW));
  camera.y = clamp(char.y - viewH / 2, 0, Math.max(0, WORLD().height - viewH));
  if (WORLD().width < viewW) camera.x = (WORLD().width - viewW) / 2;
  if (WORLD().height < viewH) camera.y = (WORLD().height - viewH) / 2;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = theme.ground2; ctx.fillRect(0, 0, viewW, viewH);
  ctx.save(); ctx.translate(-camera.x, -camera.y);
  // 預渲染地面（漸層/紋理/道路一次畫好）
  ctx.drawImage(groundCanvas(char.map, themeKey(mapDef(char.map)), theme), 0, 0);
  // 世界邊界
  ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, WORLD().width - 6, WORLD().height - 6);
  // 裝飾
  decorations(char.map).forEach((d) => {
    if (d.x < camera.x - 80 || d.x > camera.x + viewW + 80 || d.y < camera.y - 80 || d.y > camera.y + viewH + 80) return;
    drawDeco(d, themeKey(mapDef(char.map)), theme, now);
  });
  if (themeKey(mapDef(char.map)) === 'town') drawTown(now);
  if (themeKey(mapDef(char.map)) === 'town' && Date.now() <= Date.parse('2026-12-28T23:59:59+08:00')) drawXmas(now);
  if (themeKey(mapDef(char.map)) === 'canyon') drawLava(now);
  // 傳送門（地圖中央上方，點擊開地圖面板）
  drawPortal(WORLD().width / 2, 150, now);

  // 依 y 排序繪製實體（近的蓋住遠的）
  const entities = [];
  monsters.filter((m) => m.map === char.map && m.hp > 0).forEach((m) => entities.push({ y: m.y, kind: 'monster', m }));
  players.filter((p) => p.map === char.map).forEach((p) => entities.push({ y: p.y, kind: 'player', p }));
  if (themeKey(mapDef(char.map)) === 'town') NPCS.forEach((n) => entities.push({ y: n.y, kind: 'npc', n }));
  entities.push({ y: char.y, kind: 'me' });
  entities.sort((a, b) => a.y - b.y);
  entities.forEach((e) => {
    if (e.kind === 'monster') drawMonsterEntity(e.m, now);
    else if (e.kind === 'player') drawPlayerEntity(e.p, now, false);
    else if (e.kind === 'npc') drawNpc(e.n, now);
    else drawPlayerEntity({ name: char.name, level: char.level, job: char.job, hairStyle: char.hairStyle, hairColor: char.hairColor, x: char.x, y: char.y, hp: char.hp, maxHp: derived.maxHp, secondJob: char.secondJob }, now, true);
  });
  drawFx(now);
  // 飄字
  floaters = floaters.filter((f) => now - f.at < 1100);
  floaters.forEach((f) => {
    const t = (now - f.at) / 1100;
    ctx.globalAlpha = 1 - t * t;
    ctx.font = '800 ' + f.size + 'px sans-serif'; ctx.textAlign = 'center';
    ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,.65)';
    const yy = f.y - t * 52;
    ctx.strokeText(f.text, f.x, yy); ctx.fillStyle = f.color; ctx.fillText(f.text, f.x, yy);
    ctx.globalAlpha = 1;
  });
  ctx.restore();
  drawAmbient(themeKey(mapDef(char.map)), now);
  drawVignette();
  drawMinimap();
}
function drawDeco(d, themeName, theme, now) {
  ctx.save(); ctx.translate(d.x, d.y);
  // 接地柔影
  ctx.fillStyle = 'rgba(0,0,0,.18)';
  ctx.beginPath(); ctx.ellipse(3, 2, 20 + d.r * 10, 6, 0, 0, Math.PI * 2); ctx.fill();
  if (themeName === 'forest' || (themeName === 'plains' && d.kind === 0)) {
    // 樹
    ctx.fillStyle = '#6a4a2b'; ctx.fillRect(-4, -16, 8, 18);
    const canopy = themeName === 'forest' ? '#2e5c34' : '#4d9440';
    ctx.fillStyle = shadeColor(canopy, -0.22);
    ctx.beginPath(); ctx.arc(0, -30, 23 + d.r * 10, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = canopy;
    ctx.beginPath(); ctx.arc(0, -36, 22 + d.r * 10, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(-14, -24, 14, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(14, -24, 14, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = shadeColor(canopy, 0.3);
    ctx.beginPath(); ctx.arc(-7, -44, 11 + d.r * 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,220,.5)';
    [[-12, -40], [4, -50], [13, -33]].forEach(([lx, ly]) => { ctx.beginPath(); ctx.arc(lx, ly, 2.2, 0, Math.PI * 2); ctx.fill(); });
    if (themeName === 'plains' && d.r > 0.72) { // 蘋果樹
      ctx.fillStyle = '#e04a4a';
      [[-10, -32], [8, -40], [14, -26], [-3, -48]].forEach(([lx, ly]) => { ctx.beginPath(); ctx.arc(lx, ly, 3, 0, Math.PI * 2); ctx.fill(); });
    }
  } else if (themeName === 'snow' && d.kind < 2) {
    // 松樹（積雪）
    ctx.fillStyle = '#5a4632'; ctx.fillRect(-3, -12, 6, 14);
    ctx.fillStyle = '#3a6b5a';
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-18 + i * 4, -10 - i * 14); ctx.lineTo(18 - i * 4, -10 - i * 14); ctx.lineTo(0, -34 - i * 14); ctx.fill(); }
    ctx.fillStyle = 'rgba(255,255,255,.85)';
    ctx.beginPath(); ctx.moveTo(-7, -52); ctx.lineTo(7, -52); ctx.lineTo(0, -62); ctx.fill();
  } else if (themeName === 'ruins') {
    // 石柱 / 斷牆
    ctx.fillStyle = '#8d8271';
    if (d.kind === 0) { ctx.fillRect(-9, -52 - d.r * 30, 18, 54 + d.r * 30); ctx.fillRect(-13, -58 - d.r * 30, 26, 8); }
    else if (d.kind === 1) { ctx.fillRect(-24, -20, 48, 20); ctx.fillStyle = '#7a6f5e'; ctx.fillRect(-24, -20, 48, 5); }
    else { ctx.beginPath(); ctx.ellipse(0, -6, 14 + d.r * 10, 9, 0, 0, Math.PI * 2); ctx.fill(); }
  } else if (themeName === 'canyon') {
    ctx.fillStyle = d.kind === 0 ? '#4a2418' : '#6e3a26';
    ctx.beginPath(); ctx.moveTo(-18, 0); ctx.lineTo(-8, -26 - d.r * 26); ctx.lineTo(6, -34 - d.r * 20); ctx.lineTo(18, 0); ctx.fill();
    if (d.kind === 2) { ctx.fillStyle = 'rgba(255,120,40,' + (0.5 + Math.sin(now / 300 + d.x) * 0.3) + ')';
      ctx.beginPath(); ctx.ellipse(0, -3, 12, 4, 0, 0, Math.PI * 2); ctx.fill(); }
  } else if (themeName === 'town') {
    if (d.kind === 0) { // 花圃
      ctx.fillStyle = '#7ab35c'; ctx.beginPath(); ctx.ellipse(0, -4, 22, 10, 0, 0, Math.PI * 2); ctx.fill();
      ['#e06a9a', '#ffd97a', '#ffffff'].forEach((c, i) => { ctx.fillStyle = c;
        ctx.beginPath(); ctx.arc(-12 + i * 12, -8 - (i % 2) * 4, 3.4, 0, Math.PI * 2); ctx.fill(); });
    } else if (d.kind === 1) { // 路燈
      const glow = ctx.createRadialGradient(0, -47, 2, 0, -47, 34);
      glow.addColorStop(0, 'rgba(255,225,140,.5)'); glow.addColorStop(1, 'rgba(255,225,140,0)');
      ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(0, -47, 34, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#4a4238'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -42); ctx.stroke();
      ctx.fillStyle = '#3a332a'; ctx.fillRect(-6, -56, 12, 4);
      ctx.fillStyle = '#ffe9a0'; ctx.beginPath(); ctx.arc(0, -47, 6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff8dc'; ctx.beginPath(); ctx.arc(-1.5, -49, 2.4, 0, Math.PI * 2); ctx.fill();
    } else { ctx.fillStyle = theme.deco; ctx.beginPath(); ctx.ellipse(0, -3, 12 + d.r * 8, 6, 0, 0, Math.PI * 2); ctx.fill(); }
  } else {
    // 草叢 / 花 / 石頭
    if (d.kind === 1) {
      ctx.strokeStyle = theme.deco; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
      for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(i * 4, 0); ctx.quadraticCurveTo(i * 5, -10, i * 7, -15 - d.r * 6); ctx.stroke(); }
    } else if (d.kind === 2) {
      ctx.fillStyle = ['#e06a9a', '#ffd97a', '#ffffff', '#b48ae0'][Math.floor(d.r * 4) % 4];
      ctx.beginPath(); ctx.arc(0, -7, 4, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = theme.deco; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -5); ctx.stroke();
    } else {
      ctx.fillStyle = themeName === 'snow' ? '#ffffff' : '#9aa39a';
      ctx.beginPath(); ctx.ellipse(0, -5, 11 + d.r * 9, 7, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}
function drawXmas(now) {
  const tx = WORLD().width / 2, ty = 430;
  ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(tx, ty + 6, 70, 16, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#6b4a2a'; ctx.fillRect(tx - 9, ty - 26, 18, 30);
  [[-64, -20, 128, 64], [-50, -78, 100, 60], [-34, -130, 68, 56]].forEach(([dx, dy, w, h]) => {
    ctx.fillStyle = '#1e7a46'; ctx.beginPath();
    ctx.moveTo(tx + dx, ty + dy + h); ctx.lineTo(tx, ty + dy); ctx.lineTo(tx + dx + w, ty + dy + h); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.beginPath();
    ctx.moveTo(tx - w * 0.18, ty + dy + h * 0.34); ctx.lineTo(tx, ty + dy); ctx.lineTo(tx + w * 0.18, ty + dy + h * 0.34); ctx.closePath(); ctx.fill();
  });
  const cols = ['#ff5a5a', '#ffd93d', '#5ab0ff', '#ff9ad5'];
  for (let i = 0; i < 26; i++) {
    const a = i * 2.399, r = 12 + (i % 7) * 8, yy = ty - 150 + i * 5.2;
    ctx.fillStyle = cols[i % 4]; ctx.globalAlpha = 0.65 + 0.35 * Math.sin(now / 300 + i);
    ctx.beginPath(); ctx.arc(tx + Math.cos(a) * r, yy, 4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1; ctx.font = '26px sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('⭐', tx, ty - 158);
  ctx.fillStyle = 'rgba(255,255,255,.9)';
  for (let i = 0; i < 90; i++) {
    const sx = camera.x + ((i * 173 + now * 0.02 * (1 + (i % 3) * 0.4)) % (viewW + 40)) - 20;
    const sy = camera.y + ((i * 211 + now * 0.05 * (1 + (i % 4) * 0.3)) % (viewH + 40)) - 20;
    ctx.beginPath(); ctx.arc(sx, sy, 1.6 + (i % 3), 0, Math.PI * 2); ctx.fill();
  }
}
function drawTown(now) {
  const houses = [
    { x: 330, y: 380, c: '#b03a2e', label: '道具店' }, { x: 1270, y: 380, c: '#3a6fd8', label: '武器店' },
    { x: 330, y: 820, c: '#3f8a4d', label: '旅館' }, { x: 1270, y: 820, c: '#7a4fd0', label: '倉庫' },
    { x: 800, y: 300, c: '#c98f3d', label: '冒險者公會' }
  ];
  houses.forEach((h) => {
    ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.beginPath(); ctx.ellipse(h.x, h.y + 62, 95, 16, 0, 0, Math.PI * 2); ctx.fill();
    const wall = ctx.createLinearGradient(h.x - 80, 0, h.x + 80, 0);
    wall.addColorStop(0, '#e8d8b4'); wall.addColorStop(0.5, '#f7ecd2'); wall.addColorStop(1, '#dcc9a0');
    ctx.fillStyle = wall; ctx.fillRect(h.x - 80, h.y - 30, 160, 92);
    ctx.strokeStyle = 'rgba(122,90,50,.55)'; ctx.lineWidth = 3; ctx.strokeRect(h.x - 80, h.y - 30, 160, 92);
    ctx.strokeStyle = 'rgba(150,115,70,.35)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(h.x - 80, h.y + 8); ctx.lineTo(h.x + 80, h.y + 8); ctx.stroke();
    const roof = ctx.createLinearGradient(h.x - 95, h.y - 92, h.x + 95, h.y - 28);
    roof.addColorStop(0, shadeColor(h.c, 0.25)); roof.addColorStop(0.55, h.c); roof.addColorStop(1, shadeColor(h.c, -0.28));
    ctx.fillStyle = roof;
    ctx.beginPath(); ctx.moveTo(h.x - 95, h.y - 28); ctx.lineTo(h.x, h.y - 92); ctx.lineTo(h.x + 95, h.y - 28); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,.22)'; ctx.lineWidth = 2;
    for (let i = 1; i <= 3; i++) {
      const yy = h.y - 28 - i * 16, ww = 95 * (1 - i * 0.25);
      ctx.beginPath(); ctx.moveTo(h.x - ww, yy); ctx.lineTo(h.x + ww, yy); ctx.stroke();
    }
    ctx.fillStyle = '#8a7a68'; ctx.fillRect(h.x + 44, h.y - 84, 16, 30); // 煙囪
    ctx.fillStyle = 'rgba(255,255,255,.55)';
    const puff = (now / 900 + h.x) % 1;
    ctx.beginPath(); ctx.arc(h.x + 52 + puff * 8, h.y - 92 - puff * 22, 5 + puff * 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#6a4a2b'; ctx.fillRect(h.x - 17, h.y + 12, 34, 50);
    ctx.fillStyle = '#ffe9a0'; ctx.fillRect(h.x - 62, h.y - 8, 28, 28); ctx.fillRect(h.x + 34, h.y - 8, 28, 28);
    ctx.strokeStyle = '#8a6a42'; ctx.lineWidth = 3;
    ctx.strokeRect(h.x - 62, h.y - 8, 28, 28); ctx.strokeRect(h.x + 34, h.y - 8, 28, 28);
    ctx.font = '700 17px sans-serif'; ctx.textAlign = 'center';
    ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,.55)';
    ctx.strokeText(h.label, h.x, h.y - 100); ctx.fillStyle = '#fff'; ctx.fillText(h.label, h.x, h.y - 100);
  });
  // 中央噴泉
  const fx = 800, fy = 600;
  ctx.fillStyle = '#9ab8cc'; ctx.beginPath(); ctx.ellipse(fx, fy, 74, 30, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#6fc3e8'; ctx.beginPath(); ctx.ellipse(fx, fy - 3, 64, 24, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c8d8e4'; ctx.fillRect(fx - 8, fy - 52, 16, 48);
  ctx.strokeStyle = 'rgba(160,220,255,.85)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath(); ctx.moveTo(fx, fy - 54);
    ctx.quadraticCurveTo(fx + i * 22, fy - 78 - Math.sin(now / 240 + i) * 5, fx + i * 30, fy - 8); ctx.stroke();
  }
}
function drawLava(now) {
  [[300, 300], [1300, 420], [520, 940], [1150, 960]].forEach(([x, y], i) => {
    const g = 0.75 + Math.sin(now / 420 + i * 2) * 0.25;
    ctx.fillStyle = 'rgba(255,90,30,' + (0.55 * g) + ')';
    ctx.beginPath(); ctx.ellipse(x, y, 120, 44, 0.3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,180,60,' + (0.6 * g) + ')';
    ctx.beginPath(); ctx.ellipse(x, y, 76, 26, 0.3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,240,180,' + (0.75 * g) + ')';
    ctx.beginPath(); ctx.ellipse(x - 18, y - 4, 34, 11, 0.3, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(60,20,8,.7)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x - 90, y + 14); ctx.lineTo(x - 34, y + 2); ctx.lineTo(x + 8, y + 16); ctx.lineTo(x + 70, y + 4); ctx.stroke();
    ctx.fillStyle = 'rgba(255,220,140,.9)';
    const bub = (now / 700 + i * 0.37) % 1;
    ctx.beginPath(); ctx.arc(x + 30, y - 6 - bub * 12, 3 + bub * 3, 0, Math.PI * 2); ctx.fill();
  });
}
function drawPortal(x, y, now) {
  const pulse = 1 + Math.sin(now / 320) * 0.07;
  ctx.save(); ctx.translate(x, y); ctx.scale(pulse, pulse);
  const grad = ctx.createRadialGradient(0, -40, 6, 0, -40, 58);
  grad.addColorStop(0, 'rgba(220,245,255,.95)');
  grad.addColorStop(0.55, 'rgba(110,190,255,.75)');
  grad.addColorStop(1, 'rgba(70,90,220,.15)');
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.ellipse(0, -40, 42, 58, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(200,235,255,.9)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(0, -40, 42, 58, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
  ctx.font = '700 15px sans-serif'; ctx.textAlign = 'center';
  ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,.55)';
  ctx.strokeText('傳送門（點我換地圖）', x, y + 24); ctx.fillStyle = '#dff2ff'; ctx.fillText('傳送門（點我換地圖）', x, y + 24);
}
function nameTag(x, y, text, color, sub) {
  ctx.font = '700 14px sans-serif'; ctx.textAlign = 'center';
  ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,.7)';
  ctx.strokeText(text, x, y); ctx.fillStyle = color; ctx.fillText(text, x, y);
  if (sub) { ctx.font = '600 11px sans-serif'; ctx.strokeText(sub, x, y + 14); ctx.fillStyle = '#e8eef8'; ctx.fillText(sub, x, y + 14); }
}
function hpBar(x, y, w, pct, color) {
  ctx.fillStyle = 'rgba(0,0,0,.62)';
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x - w / 2, y, w, 7, 3.5); else ctx.rect(x - w / 2, y, w, 7);
  ctx.fill();
  const fw = Math.max(0, (w - 2) * clamp(pct, 0, 1));
  if (fw > 0) {
    ctx.fillStyle = color;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x - w / 2 + 1, y + 1, fw, 5, 2.5); else ctx.rect(x - w / 2 + 1, y + 1, fw, 5);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.45)';
    ctx.fillRect(x - w / 2 + 2, y + 1.6, Math.max(0, fw - 2), 1.8);
  }
}
function drawMonsterEntity(m, now) {
  const def = monsterDef(m.defId) || { name: m.defId, level: '?', color: '#999', size: 26, shape: 'blob' };
  if (m.id === targetMonsterId) {
    const tp = 1 + Math.sin(now / 180) * 0.07;
    ctx.strokeStyle = 'rgba(255,80,80,.9)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(m.x, m.y + 3, (def.size || 26) * 1.05 * tp, (def.size || 26) * 0.38 * tp, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,160,120,.5)'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.ellipse(m.x, m.y + 3, (def.size || 26) * 1.16 * tp, (def.size || 26) * 0.44 * tp, 0, 0, Math.PI * 2); ctx.stroke();
  }
  let hurtFx = null;
  if (m.hurtAt && now - m.hurtAt < 240) {
    const k = Math.sin((now - m.hurtAt) / 240 * Math.PI);
    const amp = m.hurtCrit ? 1.7 : 1;
    hurtFx = { dx: (m.hurtDir || 1) * 7 * amp * k, sx: 1 + 0.13 * amp * k, sy: 1 - 0.16 * amp * k };
  }
  drawMonster(ctx, m.x, m.y, def, now, m.hurtAt && now - m.hurtAt < 130, hurtFx);
  const topY = m.y - (def.size || 26) * 2.15 - 16;
  const label = (def.boss ? '👑MVP ' : def.elite ? '⭐精英 ' : '') + def.name + ' Lv.' + def.level;
  nameTag(m.x, topY, label, def.boss ? '#ffd93d' : def.aggressive ? '#ff7b7b' : '#ffffff');
  hpBar(m.x, topY + 6, Math.max(46, (def.size || 26) * 1.7), m.maxHp ? m.hp / m.maxHp : 1, def.boss ? '#ffb02e' : '#e83a3a');
}
function drawPlayerEntity(p, now, isMe) {
  let walk = 0, face = 1, attack = null, hurt = -1;
  if (isMe) {
    walk = moving ? walkPhase : 0;
    face = facing;
    attack = animState(myAttackAnim, now);
    if (myHurtAt && now - myHurtAt < 300) hurt = (now - myHurtAt) / 300;
  } else {
    const anim = playerAnims[p.id];
    attack = animState(anim, now);
    if (attack && anim) face = anim.facing || 1;
    // 依位置變化推測其他玩家走路動畫
    const st = playerWalkState[p.id] || (playerWalkState[p.id] = { x: p.x, y: p.y, phase: 0, at: now });
    const moved = Math.hypot(p.x - st.x, p.y - st.y);
    if (moved > 1.2) {
      st.phase += moved * 0.055;
      if (!attack) face = p.x >= st.x ? 1 : -1;
      st.face = face;
      walk = st.phase;
    } else if (st.face && !attack) face = st.face;
    st.x = p.x; st.y = p.y; st.at = now;
  }
  let equip = null;
  if (isMe && char) {
    equip = {};
    EQUIP_TYPES.forEach((slot) => { const it = equippedItem(slot); if (it) equip[slot] = it.name; });
  }
  drawCharacter(ctx, p.x, p.y, 1, {
    hairStyle: p.hairStyle || 0, hairColor: p.hairColor || HAIR_COLORS[1],
    job: p.job || 'novice', facing: face, walk, secondJob: !!p.secondJob,
    attack, hurt, idle: now + (isMe ? 0 : (p.id || 0) * 137), equip
  });
  nameTag(p.x, p.y - 120, (isMe ? '▼ ' : '') + p.name,
    isMe ? '#ffe27a' : (isPartyMember(p.id) ? '#7be495' : '#6db3ff'),
    'Lv.' + (p.level || 1) + ' ' + jobName({ job: p.job, secondJob: p.secondJob }));
  if (p.maxHp) hpBar(p.x, p.y - 104, 48, p.hp / p.maxHp, '#3fae4d');
  const b = bubbles[p.name];
  if (b && Date.now() < b.until) drawBubble(p.x, p.y - 112, b.text);
}
function drawNpc(n, now) {
  drawCharacter(ctx, n.x, n.y, 1, { hairStyle: n.hairStyle, hairColor: n.hairColor, job: n.job, idle: now + n.x });
  nameTag(n.x, n.y - 120, n.name, '#a8e6a1', 'NPC');
  if (char && Math.hypot(char.x - n.x, char.y - n.y) < 120) drawBubble(n.x, n.y - 112, n.line);
}
function drawBubble(x, y, text) {
  ctx.font = '600 13px sans-serif';
  const t = text.length > 22 ? text.slice(0, 22) + '…' : text;
  const w = ctx.measureText(t).width + 18;
  ctx.fillStyle = 'rgba(255,255,255,.94)';
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x - w / 2, y - 22, w, 26, 9); else ctx.rect(x - w / 2, y - 22, w, 26);
  ctx.fill();
  ctx.beginPath(); ctx.moveTo(x - 6, y + 4); ctx.lineTo(x + 6, y + 4); ctx.lineTo(x, y + 13); ctx.fill();
  ctx.fillStyle = '#22304a'; ctx.textAlign = 'center'; ctx.fillText(t, x, y - 4);
}
function addFloater(x, y, text, color, size) {
  if (floaters.length > 40) floaters.splice(0, floaters.length - 40);
  floaters.push({ x, y, text, color: color || '#fff', size: size || 18, at: performance.now() });
  if (floaters.length > 40) floaters.shift();
}
/* ---------------- 攻擊動畫 / 特效觸發 ---------------- */
function attackDur(type) {
  return type === 'aoe' ? 430 : (type === 'heal' || type === 'buff') ? 460 : type === 'attack' ? 360 : 300;
}
function triggerMyAttack(type) {
  myAttackAnim = { at: performance.now(), dur: attackDur(type), type: type || 'normal' };
}
function triggerPlayerAttack(id, type, faceDir) {
  if (id == null) return;
  playerAnims[id] = { at: performance.now(), dur: attackDur(type), type: type || 'normal', facing: faceDir || 1 };
}
function animState(anim, now) {
  if (!anim) return null;
  const age = now - anim.at;
  if (age < 0 || age > anim.dur) return null;
  return { t: age / anim.dur, type: anim.type };
}
function skillTypeById(id) {
  if (!id) return 'normal';
  const sk = DATA.skills.find((x) => x.id === id);
  return sk ? (sk.type || 'attack') : 'attack';
}
function spawnFx(e) {
  e.at = performance.now();
  fxEffects.push(e);
  if (fxEffects.length > 60) fxEffects.shift();
}
/* 遠程職業投射物：弓箭 / 魔法彈 / 光彈 */
function spawnProjectile(fromX, fromY, toX, toY, job, type) {
  if (job !== 'archer' && job !== 'mage' && job !== 'acolyte') return;
  spawnFx({
    kind: 'projectile', x1: fromX, y1: fromY - 46, x2: toX, y2: toY - 34,
    dur: 190, arrow: job === 'archer',
    color: job === 'mage' ? (type === 'aoe' ? '#c9a8ff' : '#a678ff') : job === 'acolyte' ? '#ffe9a0' : '#e8dcc0'
  });
}
function spawnImpact(x, y, crit, color) {
  spawnFx({ kind: 'impact', x, y: y - 36, dur: crit ? 320 : 230, crit: !!crit, color: color || '#fff2c8' });
}
function drawFx(now) {
  fxEffects = fxEffects.filter((e) => now - e.at < e.dur);
  fxEffects.forEach((e) => {
    const t = clamp((now - e.at) / e.dur, 0, 1);
    if (e.kind === 'projectile') {
      const x = lerpN(e.x1, e.x2, t), y = lerpN(e.y1, e.y2, t) - Math.sin(t * Math.PI) * 14;
      const ang = Math.atan2(e.y2 - e.y1, e.x2 - e.x1);
      ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
      if (e.arrow) {
        ctx.strokeStyle = '#e8dcc0'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(-13, 0); ctx.lineTo(9, 0); ctx.stroke();
        ctx.fillStyle = '#cfd8e6';
        ctx.beginPath(); ctx.moveTo(9, -3); ctx.lineTo(15, 0); ctx.lineTo(9, 3); ctx.fill();
        ctx.fillStyle = '#e05a7a';
        ctx.beginPath(); ctx.moveTo(-13, 0); ctx.lineTo(-18, -4); ctx.lineTo(-15, 0); ctx.lineTo(-18, 4); ctx.fill();
      } else {
        for (let k = 1; k <= 3; k++) { // 魔法拖尾
          ctx.fillStyle = e.color; ctx.globalAlpha = 0.3 / k;
          ctx.beginPath(); ctx.arc(-7 * k, Math.sin(t * 22 + k) * 2.4, 6.5 - k * 1.4, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = e.color; ctx.globalAlpha = 0.35;
        ctx.beginPath(); ctx.arc(-6, 0, 8, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1;
        ctx.beginPath(); ctx.arc(0, 0, 5.4, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.arc(1.4, -1.4, 2.2, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    } else if (e.kind === 'impact') {
      const R = (e.crit ? 30 : 20) * (0.35 + t * 0.9);
      ctx.strokeStyle = e.color; ctx.globalAlpha = 0.85 * (1 - t);
      ctx.lineWidth = e.crit ? 4 : 3; ctx.lineCap = 'round';
      for (let i = 0; i < 6; i++) {
        const a = i * Math.PI / 3 + 0.4;
        ctx.beginPath();
        ctx.moveTo(e.x + Math.cos(a) * R * 0.45, e.y + Math.sin(a) * R * 0.45);
        ctx.lineTo(e.x + Math.cos(a) * R, e.y + Math.sin(a) * R);
        ctx.stroke();
      }
      ctx.fillStyle = e.color;
      for (let i = 0; i < 7; i++) { // 命中碎屑粒子
        const a = i * 0.9 + 0.3, rr = R * (0.7 + (i % 3) * 0.28);
        ctx.globalAlpha = 0.9 * (1 - t);
        ctx.beginPath(); ctx.arc(e.x + Math.cos(a) * rr, e.y + Math.sin(a) * rr + t * t * 14, e.crit ? 3 : 2.2, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
    } else if (e.kind === 'levelup') {
      const fade = Math.sin(Math.min(t * 1.15, 1) * Math.PI);
      const pillar = ctx.createLinearGradient(0, e.y, 0, e.y - 190);
      pillar.addColorStop(0, 'rgba(255,215,110,' + (0.5 * fade) + ')');
      pillar.addColorStop(1, 'rgba(255,215,110,0)');
      ctx.fillStyle = pillar;
      ctx.beginPath();
      ctx.moveTo(e.x - 26, e.y); ctx.lineTo(e.x - 13, e.y - 190);
      ctx.lineTo(e.x + 13, e.y - 190); ctx.lineTo(e.x + 26, e.y);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(255,215,110,' + (0.85 * fade) + ')'; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.ellipse(e.x, e.y, 34 + t * 40, (34 + t * 40) * 0.36, 0, 0, Math.PI * 2); ctx.stroke();
      for (let i = 0; i < 8; i++) {
        const a = i * (Math.PI / 4) + t * 2.4;
        const sx = e.x + Math.cos(a) * 26, sy = e.y - 12 - t * 120 - (i % 3) * 16;
        drawStarShape(ctx, sx, sy, 4.4, 'rgba(255,231,150,' + (0.95 * fade) + ')');
      }
    } else if (e.kind === 'ring') {
      ctx.strokeStyle = e.color; ctx.globalAlpha = 0.75 * (1 - t);
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.ellipse(e.x, e.y, e.r * (0.3 + t), e.r * 0.38 * (0.3 + t), 0, 0, Math.PI * 2); ctx.stroke();
      ctx.globalAlpha = 1;
    }
  });
}
function drawMinimap() {
  const mm = $('minimap'); if (!mm || !char) return;
  const c = mm.getContext('2d');
  const theme = THEMES[themeKey(mapDef(char.map))] || THEMES.plains;
  c.fillStyle = theme.ground; c.fillRect(0, 0, mm.width, mm.height);
  const sx = mm.width / WORLD().width, sy = mm.height / WORLD().height;
  c.fillStyle = '#e83a3a';
  monsters.filter((m) => m.map === char.map && m.hp > 0).forEach((m) => { c.beginPath(); c.arc(m.x * sx, m.y * sy, 2.4, 0, Math.PI * 2); c.fill(); });
  c.fillStyle = '#3a8ae0';
  players.filter((p) => p.map === char.map).forEach((p) => { c.beginPath(); c.arc(p.x * sx, p.y * sy, 3, 0, Math.PI * 2); c.fill(); });
  c.fillStyle = '#ffd93d'; c.strokeStyle = '#7a5210'; c.lineWidth = 1.4;
  c.beginPath(); c.arc(char.x * sx, char.y * sy, 4, 0, Math.PI * 2); c.fill(); c.stroke();
}
$('minimapBox').addEventListener('click', () => openPanel('map'));

/* ---------------- HUD / 快捷列 ---------------- */
function updateHud() {
  if (!char || !derived) return;
  $('charInfo').textContent = jobIcon(char.job) + ' ' + char.name + '　Lv.' + char.level + ' ' + jobName(char) + '（Job ' + char.jobLevel + '）';
  $('hpFill').style.width = clamp(char.hp / derived.maxHp * 100, 0, 100) + '%';
  $('hpText').textContent = 'HP ' + Math.ceil(char.hp) + ' / ' + derived.maxHp;
  $('spFill').style.width = clamp(char.sp / derived.maxSp * 100, 0, 100) + '%';
  $('spText').textContent = 'SP ' + Math.ceil(char.sp) + ' / ' + derived.maxSp;
  $('expFill').style.width = clamp(char.exp / expNeed(char.level) * 100, 0, 100) + '%';
  $('expText').textContent = 'EXP ' + Math.floor(char.exp / expNeed(char.level) * 100) + '%';
  $('zenyText').textContent = '💰 ' + fmt(char.zeny);
  $('mapName').textContent = mapDef(char.map).name + (localMode ? '（本地）' : '');
  const t = monsters.find((m) => m.id === targetMonsterId && m.hp > 0);
  const ti = $('targetInfo');
  if (t) {
    const def = monsterDef(t.defId);
    ti.textContent = '🎯 ' + (def ? def.name + ' Lv.' + def.level : '') + '　HP ' + Math.ceil(t.hp) + '/' + t.maxHp;
    ti.classList.remove('hidden');
  } else ti.classList.add('hidden');
  updateStoryBadge();
}
const SKILL_ICONS = { attack: '💥', heal: '💚', buff: '🌟', aoe: '🌀' };
function buildHotbar() {
  if (!char) return;
  const bar = $('hotbar');
  bar.innerHTML = '';
  mySkills().slice(0, 6).forEach((s) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'hot'; b.dataset.skill = s.id;
    b.title = s.name + '（SP ' + s.sp + '）' + (s.desc || '');
    b.innerHTML = (SKILL_ICONS[s.type] || '✨') + '<span>' + esc(s.name) + '</span><small>SP ' + s.sp + '</small>';
    b.addEventListener('click', () => castSkill(s, true));
    bar.appendChild(b);
  });
  [['red', '🧪', '紅水'], ['orange', '🍊', '橙水'], ['blue', '🔵', '藍水']].forEach(([key, icon, label]) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'hot'; b.dataset.potion = key;
    b.innerHTML = icon + '<span>' + label + '</span><small>×' + (char.potions[key] || 0) + '</small>';
    b.addEventListener('click', () => usePotion(key, true));
    bar.appendChild(b);
  });
}
function refreshHotbarCooldowns(now) {
  document.querySelectorAll('#hotbar .hot[data-skill]').forEach((b) => {
    const ready = skillCooldowns[b.dataset.skill] || 0;
    let cd = b.querySelector('.cd');
    if (now < ready) {
      if (!cd) { cd = document.createElement('div'); cd.className = 'cd'; b.appendChild(cd); }
      cd.textContent = Math.ceil((ready - now) / 1000);
    } else if (cd) cd.remove();
  });
}
function setAutoBattle(on) {
  autoBattle = !!on;
  sfxToggle(autoBattle);
  $('autoBtn').classList.toggle('on', autoBattle);
  autoStandbyAt = 0;
  if (autoBattle) {
    moveTarget = null; autoMoveSuppress = false;
    if (char && char.map !== 'town') {
      char.offlineAuto = { on: true, map: char.map, startedAt: Date.now() };
    } else if (char) char.offlineAuto = null;
    const wanted = (char && char.settings.targetMonsters) || [];
    const names = wanted.map((id) => { const d = monsterDef(id); return d ? d.name : id; });
    toast(names.length ? '🤖 自動戰鬥開啟：只打「' + names.join('、') + '」' : '🤖 自動戰鬥開啟');
  } else {
    targetMonsterId = null; manualTargetId = null; autoMoveSuppress = false;
    if (char) char.offlineAuto = null;
    toast('自動戰鬥關閉');
  }
  scheduleSave();
  updateHud();
}
$('autoBtn').addEventListener('click', () => setAutoBattle(!autoBattle));

/* ---------------- 輸入：點擊移動 / 點怪攻擊 ---------------- */
function screenToWorld(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  return { x: clientX - rect.left + camera.x, y: clientY - rect.top + camera.y };
}
canvas.addEventListener('pointerdown', (ev) => {
  if (!char || char.hp <= 0) return;
  const w = screenToWorld(ev.clientX, ev.clientY);
  // 傳送門
  if (Math.hypot(w.x - WORLD().width / 2, w.y - 110) < 70) { openPanel('map'); return; }
  // 找點擊附近的怪物（寬容半徑，手機好點）
  let best = null, bestD = 64;
  monsters.filter((m) => m.map === char.map && m.hp > 0).forEach((m) => {
    const d = Math.hypot(m.x - w.x, m.y - (m.y - 26));
    const dd = Math.hypot(m.x - w.x, m.y - 26 - w.y);
    if (dd < bestD) { bestD = dd; best = m; }
    void d;
  });
  if (best) {
    targetMonsterId = best.id;
    manualTargetId = best.id;
    moveTarget = null; autoMoveSuppress = false;
    updateHud();
  } else {
    targetMonsterId = null; manualTargetId = null;
    moveTarget = { x: clamp(w.x, 30, WORLD().width - 30), y: clamp(w.y, 30, WORLD().height - 30) };
    if (autoBattle) autoMoveSuppress = true; // 先走到點的位置，到達後自動戰鬥再接手選怪
    updateHud();
  }
});
window.addEventListener('keydown', (ev) => {
  if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement && document.activeElement.tagName || '')) return;
  keys[ev.key.toLowerCase()] = true;
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(ev.key.toLowerCase())) ev.preventDefault();
  if (ev.key === ' ') setAutoBattle(!autoBattle);
});
window.addEventListener('keyup', (ev) => { keys[ev.key.toLowerCase()] = false; });

/* ---------------- 藥水 / 技能 ---------------- */
function usePotion(kind, manual) {
  if (!char || char.hp <= 0) return false;
  const now = Date.now();
  if (now - (lastPotionAtByKind[kind] || 0) < 800) return false;
  if ((char.potions[kind] || 0) <= 0) { if (manual) { toast('沒有這種藥水了，去商店買吧'); sfxError(); } return false; }
  if (kind === 'blue') {
    if (char.sp >= derived.maxSp) { if (manual) { toast('SP 已滿'); sfxError(); } return false; }
    char.sp = clamp(char.sp + derived.maxSp * 0.5, 0, derived.maxSp);
    addFloater(char.x, char.y - 88, '+SP', '#6db3ff', 16);
  } else {
    if (char.hp >= derived.maxHp) { if (manual) { toast('HP 已滿'); sfxError(); } return false; }
    const pct = kind === 'orange' ? 0.6 : 0.3;
    const heal = Math.round(derived.maxHp * pct);
    char.hp = clamp(char.hp + heal, 0, derived.maxHp);
    addFloater(char.x, char.y - 88, '+' + heal, '#7be495', 18);
  }
  char.potions[kind]--;
  sfxPotion();
  lastPotionAtByKind[kind] = now;
  updateHud(); buildHotbar(); scheduleSave(); sendMove();
  return true;
}
/* 伺服器資料 cooldown 單位是毫秒，容錯預設資料是秒；統一換算成毫秒。
   （舊版一律 *1000，伺服器技能放一次要冷卻 25 分鐘，自動技能等於沒用。） */
function skillCooldownMs(skill) {
  const cd = skill.cooldown || 3;
  return cd > 100 ? cd : cd * 1000;
}
function castSkill(skill, manual) {
  if (!char || char.hp <= 0) return false;
  const now = Date.now();
  if (now < (skillCooldowns[skill.id] || 0)) { if (manual) { toast(skill.name + ' 冷卻中'); sfxError(); } return false; }
  if (char.sp < skill.sp) { if (manual) { toast('SP 不足'); sfxError(); } return false; }
  if (isMoneySkill(skill) && char.zeny < (skill.zenyCost || 0)) { if (manual) { toast('Zeny 不足，無法使用金錢攻擊'); sfxError(); } return false; }
  if (skill.type === 'heal') {
    if (char.hp >= derived.maxHp * 0.98) { if (manual) { toast('HP 已滿'); sfxError(); } return false; }
    const heal = Math.round(derived.maxHp * (char.job === 'acolyte' ? 0.45 : 0.22) + derived.matk * 1.2);
    char.hp = clamp(char.hp + heal, 0, derived.maxHp);
    triggerMyAttack('heal'); sfxSkill('heal');
    addFloater(char.x, char.y - 92, '💚 +' + heal, '#7be495', 20);
  } else if (skill.type === 'buff') {
    buffUntil = now + 30000;
    triggerMyAttack('buff'); sfxSkill('buff');
    calcDerived();
    addFloater(char.x, char.y - 92, '🌟 ' + skill.name + '!', '#ffe27a', 19);
    systemChat('🌟 施放' + skill.name + '，30 秒內攻擊與防禦提升 20%。');
    sendJoin(true);
  } else { /* attack / aoe */
    const target = currentTarget() || nearestMonster(derived.range + 160);
    if (!target) { if (manual) { toast('附近沒有目標，先點選一隻怪物'); sfxError(); } return false; }
    targetMonsterId = target.id;
    const dist = Math.hypot(target.x - char.x, target.y - char.y);
    const range = skill.range || derived.range;
    if (dist > range + 30) { if (manual) { toast('距離太遠，走近一點'); sfxError(); } if (!autoBattle) moveTarget = { x: target.x, y: target.y }; return false; }
    doAttack(target, skill);
  }
  char.sp -= skill.sp;
  if (isMoneySkill(skill)) char.zeny -= (skill.zenyCost || 0);
  skillCooldowns[skill.id] = now + skillCooldownMs(skill);
  updateHud(); scheduleSave();
  return true;
}
function currentTarget() {
  return monsters.find((m) => m.id === targetMonsterId && m.map === char.map && m.hp > 0) || null;
}
function nearestMonster(maxDist) {
  let best = null, bestD = maxDist || Infinity;
  monsters.filter((m) => m.map === char.map && m.hp > 0).forEach((m) => {
    const d = Math.hypot(m.x - char.x, m.y - char.y);
    if (d < bestD) { bestD = d; best = m; }
  });
  return best;
}
function doAttack(target, skill) {
  const now = Date.now();
  lastAttackAt = now;
  facing = target.x >= char.x ? 1 : -1;
  const aType = skill ? (skill.type || 'attack') : 'normal';
  triggerMyAttack(aType);
  sfxSwing(char.job, aType);
  if (skill && (aType === 'attack' || aType === 'aoe')) sfxSkill(aType);
  spawnProjectile(char.x, char.y, target.x, target.y, char.job, aType);
  if (aType === 'aoe') spawnFx({ kind: 'ring', x: target.x, y: target.y, r: 95, dur: 430, color: '#c9a8ff' });
  if (!localMode && wsOpen) {
    sendMove(true); // 先同步最新位置，伺服器距離判定才不會用到舊座標
    wsSend({ type: 'attack', monsterId: target.id, skillId: skill ? skill.id : undefined });
    return;
  }
  // 本地模擬結算
  const def = monsterDef(target.defId) || { atk: 5, def: 0, exp: 10, zeny: 10, name: '怪物' };
  const base = (char.job === 'mage' || char.job === 'acolyte') ? derived.matk : derived.atk;
  const mul = skill ? (skill.multiplier || 1) : 1;
  const crit = Math.random() * 100 < derived.crit;
  let dmg = Math.round(base * mul * rand(0.85, 1.15) * 100 / (100 + (def.def || 0) * 2));
  if (crit) dmg = Math.round(dmg * 1.7);
  dmg = Math.max(1, dmg);
  const victims = skill && skill.type === 'aoe'
    ? monsters.filter((m) => m.map === char.map && m.hp > 0 && Math.hypot(m.x - target.x, m.y - target.y) < 130)
    : [target];
  sfxHit(crit, aType === 'aoe'); // 本地模式直接播命中（伺服器模式以 hit 廣播為準）
  victims.forEach((v) => {
    v.hp -= dmg; v.hurtAt = performance.now();
    v.hurtDir = v.x >= char.x ? 1 : -1; v.hurtCrit = crit;
    spawnImpact(v.x, v.y, crit, aType === 'aoe' ? '#c9a8ff' : undefined);
    addFloater(v.x + rand(-12, 12), v.y - 58, String(dmg) + (crit ? '!' : ''), crit ? '#ffcf3d' : '#ffffff', crit ? 26 : 19);
    if (v.hp <= 0) {
      const vd = monsterDef(v.defId) || def;
      let item = null;
      const roll = Math.random();
      if (roll < 0.06) item = vd.name + '卡片';
      else if (roll < 0.16) item = Math.random() < 0.5 ? '紅色藥水' : '藍色藥水';
      else if (roll < 0.2) {
        const gear = DATA.shop.filter((s) => s.type !== 'potion');
        if (gear.length) item = gear[randi(0, Math.min(gear.length - 1, 3 + Math.floor(char.level / 12)))].name;
      }
      setTimeout(() => {
        v.hp = v.maxHp;
        v.x = rand(90, WORLD().width - 90); v.y = rand(90, WORLD().height - 90);
      }, 3500);
      onReward(vd.exp || 10, vd.zeny || 10, item, vd.name);
      if (targetMonsterId === v.id) targetMonsterId = null;
    }
  });
  updateHud();
}

/* ---------------- 自動戰鬥 / 自動藥水技能 ---------------- */
/* 未指定獵物時的安全上限：避開 MVP/精英，等級不超過玩家 +4。
   指定獵物則嚴格只打清單內的種類（可指定 MVP/精英/高等級）。 */
function autoTargetValid(m) {
  if (!m || m.hp <= 0 || m.map !== char.map) return false;
  if (manualTargetId === m.id) return true; // 玩家手動點選的目標優先
  const def = monsterDef(m.defId);
  if (!def) return false;
  const wanted = char.settings.targetMonsters || [];
  if (wanted.length) return wanted.includes(m.defId);
  return true; // 未指定獵物：全部怪都打（含菁英/BOSS/高等級）
}
let lastAutoDefId = null;
function autoPickTarget() {
  const wanted = char.settings.targetMonsters || [];
  let best = null, bestScore = Infinity;
  monsters.forEach((m) => {
    if (!autoTargetValid(m)) return;
    const def = monsterDef(m.defId);
    const d = Math.hypot(m.x - char.x, m.y - char.y);
    // 選最近的怪（殘血優先收尾），不依等級偏好，附近有什麼打什麼
    const score = d + (m.hp / Math.max(1, m.maxHp)) * 30 + (m.defId === lastAutoDefId ? 3000 : 0);
    if (score < bestScore) { bestScore = score; best = m; }
  });
  return best;
}
function autoSkillEnabled(skill) {
  const map = char.settings.autoSkills || {};
  if (skill.id in map) return !!map[skill.id];
  return !isMoneySkill(skill); // 金錢攻擊預設關
}
function tickAuto(now) {
  if (!char || char.hp <= 0 || !autoBattle) return;
  if (themeKey(mapDef(char.map)) === 'town') return; // 小鎮安全區不喝藥、不放技能
  const hpPct = char.hp / derived.maxHp * 100;
  const spPct = char.sp / derived.maxSp * 100;
  // 自動喝藥（僅自動戰鬥中、野外）：紅水優先，沒紅水才喝橙水；藍水獨立間隔
  if (hpPct <= (char.settings.autoHpPct != null ? char.settings.autoHpPct : 80)) {
    if (char.potions.red > 0) usePotion('red');
    else if (char.potions.orange > 0) usePotion('orange');
  }
  if (char.settings.autoBlue !== false && spPct <= (char.settings.autoSpPct != null ? char.settings.autoSpPct : 30)) {
    usePotion('blue');
  }
  // 自動技能：一次只放一個（治療 > 增益 > 攻擊），全域間隔 700ms，
  // 不與普攻同幀爆發；增益只在交戰中補，範圍技等怪聚集才放。
  if (now - lastSkillCastAt < 700) return;
  const target = currentTarget();
  const order = { heal: 0, buff: 1, attack: 2, aoe: 3 };
  const skills = mySkills()
    .filter((sk) => autoSkillEnabled(sk) && now >= (skillCooldowns[sk.id] || 0))
    .sort((a, b) => (order[a.type] != null ? order[a.type] : 2) - (order[b.type] != null ? order[b.type] : 2));
  for (const sk of skills) {
    let ok = false;
    if (sk.type === 'heal') {
      ok = hpPct <= 60 && char.sp >= sk.sp;
    } else if (sk.type === 'buff') {
      ok = !!target && now >= buffUntil && char.sp > derived.maxSp * 0.2 + sk.sp;
    } else if (target && now - lastAttackAt >= 300
      && Math.hypot(target.x - char.x, target.y - char.y) <= (sk.range || derived.range)
      && char.sp - sk.sp >= derived.maxSp * 0.2) {
      if (sk.type === 'aoe') {
        const near = monsters.filter((m) => m.map === char.map && m.hp > 0
          && Math.hypot(m.x - target.x, m.y - target.y) < 140).length;
        ok = near >= 3;
      } else ok = true;
    }
    if (ok && castSkill(sk)) { lastSkillCastAt = now; return; }
  }
}

/* ---------------- 主迴圈 ---------------- */
function gameTick(frameNow) {
  requestAnimationFrame(gameTick);
  const dt = clamp((frameNow - lastFrame) / 1000, 0, 0.05);
  lastFrame = frameNow;
  const now = Date.now(); // 戰鬥邏輯時鐘（與 lastAttackAt/技能冷卻一致）
  if (!inGame || !char || !derived) return;
  const speed = 215;
  let vx = 0, vy = 0;
  if (keys['a'] || keys['arrowleft']) vx -= 1;
  if (keys['d'] || keys['arrowright']) vx += 1;
  if (keys['w'] || keys['arrowup']) vy -= 1;
  if (keys['s'] || keys['arrowdown']) vy += 1;
  if (vx || vy) { moveTarget = null; autoMoveSuppress = false; }
  // 伺服器怪物位置插值：平滑追向快照座標，避免 250ms 一跳造成追怪抖動
  if (!localMode) {
    const k = 1 - Math.exp(-dt * 10);
    monsters.forEach((m) => {
      if (typeof m.tx !== 'number') return;
      m.x += (m.tx - m.x) * k;
      m.y += (m.ty - m.y) * k;
      if (Math.hypot(m.tx - m.x, m.ty - m.y) < 1) { m.x = m.tx; m.y = m.ty; }
    });
  }
  // 目前目標若不符合自動戰鬥條件（改了指定清單等）就放棄重選
  if (autoBattle && targetMonsterId) {
    const cur = currentTarget();
    if (cur && !autoTargetValid(cur)) { targetMonsterId = null; manualTargetId = null; }
  }
  // 自動戰鬥選目標（手動點地面移動期間暫停，到達後再接手）
  if (autoBattle && char.hp > 0 && !autoMoveSuppress && !currentTarget()) {
    const t = autoPickTarget();
    if (t) { targetMonsterId = t.id; lastAutoDefId = t.defId; autoStandbyAt = 0; updateHud(); }
    else if (now - autoStandbyAt > 15000) {
      autoStandbyAt = now;
      const wanted = char.settings.targetMonsters || [];
      if (themeKey(mapDef(char.map)) === 'town') systemChat('🤖 自動戰鬥待命：小鎮沒有怪物，傳送到野外地圖就會開始打怪。');
      else if (wanted.length) {
        const names = wanted.map((id) => { const d = monsterDef(id); return d ? d.name : id; }).join('、');
        systemChat('🤖 自動戰鬥待命：目前地圖沒有指定怪物「' + names + '」，不會改打其他怪。');
      } else systemChat('🤖 自動戰鬥待命：附近沒有怪物。');
    }
  }
  const target = currentTarget();
  let moveStep = speed * dt;
  if (target && char.hp > 0 && !vx && !vy) {
    const dx = target.x - char.x, dy = target.y - char.y;
    const dist = Math.hypot(dx, dy);
    const stopDist = derived.range * 0.85;
    if (dist > derived.range) {
      // 追怪：步長不超過到停步點的距離，不走過頭、不在射程邊界來回抖
      vx = dx / dist; vy = dy / dist;
      moveStep = Math.min(moveStep, dist - stopDist);
    } else {
      facing = dx >= 0 ? 1 : -1;
      if (now - lastAttackAt >= derived.atkInterval) doAttack(target, null);
    }
  } else if (moveTarget && !vx && !vy) {
    const dx = moveTarget.x - char.x, dy = moveTarget.y - char.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 10) { moveTarget = null; autoMoveSuppress = false; }
    else { vx = dx / dist; vy = dy / dist; moveStep = Math.min(moveStep, dist); }
  }
  moving = !!(vx || vy) && char.hp > 0;
  if (moving) {
    const len = Math.hypot(vx, vy) || 1;
    char.x = clamp(char.x + vx / len * moveStep, 26, WORLD().width - 26);
    char.y = clamp(char.y + vy / len * moveStep, 40, WORLD().height - 16);
    if (vx) facing = vx > 0 ? 1 : -1;
    walkPhase += dt * 11;
    sendMove();
  } else if (wasMoving) {
    sendMove(true); // 停下時同步最終位置，伺服器判定不落後
  }
  wasMoving = moving;
  tickLocalMonsters(now, dt);
  tickAuto(now);
  // 每秒：SP/HP 微回復、lastSeen、HUD
  if (now - lastTickSecond > 1000) {
    lastTickSecond = now;
    if (char.hp > 0) {
      char.sp = clamp(char.sp + 2 + derived.eff.int * 0.15, 0, derived.maxSp);
      if (themeKey(mapDef(char.map)) === 'town') char.hp = clamp(char.hp + derived.maxHp * 0.03, 0, derived.maxHp);
    }
    char.lastSeen = Date.now();
    updateHud();
    if (moving) scheduleSave();
  }
  refreshHotbarCooldowns(now);
  drawWorld(frameNow); // 繪製動畫/飄字用 rAF 時鐘
}
requestAnimationFrame(gameTick);

/* ---------------- 遠征任務鏈（7 章） ---------------- */
const CHAIN = [
  { title: '第一章・微風草原', type: 'kill', map: 'plains', need: 5, desc: '到微風草原討伐 5 隻怪物，熟悉戰鬥。', exp: 200, zeny: 300 },
  { title: '第二章・迷霧森林', type: 'kill', map: 'forest', need: 8, desc: '深入迷霧森林，討伐 8 隻怪物。', exp: 800, zeny: 900 },
  { title: '第三章・古代遺跡', type: 'kill', map: 'ruins', need: 8, desc: '探索古代遺跡，討伐 8 隻守衛。', exp: 2400, zeny: 2600 },
  { title: '第四章・磨練實力', type: 'level', need: 20, desc: '提升等級至 Lv.20，為熔火峽谷做準備。', exp: 3000, zeny: 3000 },
  { title: '第五章・熔火峽谷', type: 'kill', map: 'canyon', need: 10, desc: '穿越熔火峽谷，討伐 10 隻火焰怪物。', exp: 9000, zeny: 10000 },
  { title: '第六章・霜雪高原', type: 'kill', map: 'snow', need: 10, desc: '登上霜雪高原，討伐 10 隻冰雪怪物。', exp: 16000, zeny: 18000 },
  { title: '最終章・傳說討伐', type: 'boss', need: 1, desc: '討伐 1 隻精英或 MVP 怪物，成為傳說！', exp: 40000, zeny: 50000 }
];
function chainProgress() {
  const step = CHAIN[char.chainStep];
  if (!step) return null;
  const cur = step.type === 'level' ? char.level : (char.chainCount || 0);
  return { step, cur: Math.min(cur, step.need), done: cur >= step.need };
}


/* ---------------- 主線故事 ----------------
   char.storyStep：0~9 = 目前進行中的章節 index；10 = 主線已完成。
   char.storyCount：目前章節目標進度；char.storyIntroSeen：本章開場對白是否看過。 */
const STORY_SPEAKERS = {
  narrator: { name: '旁白', emoji: '📖', look: null },
  mayor: { name: '鎮長奧德', emoji: '👴', look: { hairStyle: 0, hairColor: '#e8e8f0', job: 'merchant' } },
  mia: { name: '治療師米雅', emoji: '💗', look: { hairStyle: 1, hairColor: '#e06a9a', job: 'acolyte' } },
  lia: { name: '森之精靈莉亞', emoji: '🧝‍♀️', look: { hairStyle: 3, hairColor: '#3fae8a', job: 'archer' } },
  guardian: { name: '遺跡守護者', emoji: '🤖', look: { hairStyle: 6, hairColor: '#4a4a55', job: 'swordman' } },
  queen: { name: '霜雪女王艾絲特', emoji: '👸', look: { hairStyle: 1, hairColor: '#e8e8f0', job: 'mage', secondJob: true } },
  player: { name: '你', emoji: '⚔️', look: null } // 用玩家自己的造型
};
const STORY = [
  {
    title: '第一章・初到盧恩', type: 'talk', need: 1,
    summary: '你來到盧恩小鎮，鎮長奧德似乎有話想對新來的冒險者說。',
    objective: '與鎮長奧德對話',
    reward: { exp: 200, zeny: 300, potions: { red: 5 } },
    intro: [
      ['narrator', '艾爾蘭大陸的中央，曾有一顆「星核」維持著四季與魔力的平衡。三年前，星核碎裂了。'],
      ['narrator', '碎片散落各地，黑色的霧氣「霧蝕」隨之蔓延，被侵蝕的怪物變得狂暴而危險。'],
      ['mayor', '喔，新面孔。歡迎來到盧恩小鎮，年輕的冒險者。我是鎮長奧德。'],
      ['player', '鎮長您好。聽說這附近的怪物最近不太對勁？'],
      ['mayor', '何止不對勁。草原上的小動物眼睛都紅了，見人就撲。三年前星核碎裂後，一年更比一年糟。'],
      ['mia', '我是治療師米雅。受傷了就回小鎮找我，千萬別逞強喔。'],
      ['mayor', '先去青青草原看看情況吧。小心些，霧蝕可不會跟你講道理。']
    ],
    outro: [
      ['mayor', '很好，有膽識。這些藥水和盤纏你收下，算是小鎮的一點心意。'],
      ['mia', '草原就在小鎮外。記得，紅眼睛的怪物特別兇，別被包圍了。'],
      ['player', '交給我吧。我會查清楚霧蝕的源頭。']
    ]
  },
  {
    title: '第二章・草原異變', type: 'killMap', map: 'plains', need: 5,
    summary: '青青草原的怪物被霧蝕侵蝕，眼睛泛著紅光。先清理一波，觀察異變。',
    objective: '在青青草原擊殺任意怪物 5 隻',
    reward: { exp: 400, zeny: 400, potions: { red: 5, blue: 3 } },
    intro: [
      ['narrator', '微風吹過青青草原，本該和平的草地上，卻瀰漫著淡淡的黑霧。'],
      ['player', '史萊姆的眼睛……是紅色的。果然被霧蝕侵蝕了。'],
      ['mia', '（傳訊）小心！被霧蝕控制的怪物不會逃跑，只會一直攻擊。先清理五隻，看看霧氣會不會散。'],
      ['player', '明白。來吧！']
    ],
    outro: [
      ['player', '呼……打倒之後，黑霧就從牠們身上散開了。'],
      ['mia', '太好了，你沒事。可是你看，遠處的蜂群好像更躁動了……'],
      ['player', '霧氣好像是從蜂群那邊飄過來的。我去看看。']
    ]
  },
  {
    title: '第三章・蜂群躁動', type: 'killDef', defId: 'bee', map: 'plains', need: 3,
    summary: '小蜜蜂群異常躁動，黑霧似乎以牠們為中心擴散。',
    objective: '擊殺小蜜蜂 3 隻',
    reward: { exp: 800, zeny: 600, potions: { orange: 3 } },
    intro: [
      ['narrator', '嗡嗡聲震耳欲聾，成群的小蜜蜂在半空中盤旋，翅膀上沾著黑色的霧氣。'],
      ['player', '平常溫順的小蜜蜂，現在居然主動圍攻路人……'],
      ['mia', '（傳訊）蜂群中央的霧氣最濃，說不定藏著什麼。先驅散牠們吧，別被螫太多下！'],
      ['player', '知道了。對不住了，小傢伙們。']
    ],
    outro: [
      ['narrator', '蜂群散去後，草叢中露出微微發光的痕跡，像是某種碎片殘留的氣息。'],
      ['player', '這股光……和星核有關？氣息一路往迷霧森林的方向去了。'],
      ['mayor', '（傳訊）星核碎片的氣息！年輕人，森林裡住著精靈一族，她們或許知道更多。'],
      ['player', '迷霧森林……好，我這就出發。']
    ]
  },
  {
    title: '第四章・霧起森林', type: 'killMap', map: 'forest', need: 8,
    summary: '追著碎片的氣息進入迷霧森林，霧氣比草原濃重得多。',
    objective: '在迷霧森林擊殺任意怪物 8 隻',
    reward: { exp: 1500, zeny: 1200, potions: { orange: 5, blue: 5 } },
    intro: [
      ['narrator', '迷霧森林終年霧氣瀰漫，如今黑霧與白霧交纏，連陽光都透不進來。'],
      ['player', '這裡的怪物明顯更兇了……碎片的氣息也更強。'],
      ['lia', '站住！人類，你身上有星核碎片的氣味。你是什麼人？'],
      ['player', '我是受鎮長之託來調查霧蝕的冒險者。你是……精靈？'],
      ['lia', '哼，算你有眼光。我是莉亞。想證明你不是霧蝕的爪牙，就先清理這片林子的狂暴怪物給我看。'],
      ['player', '正合我意。看好了！']
    ],
    outro: [
      ['lia', '……身手還不賴嘛。好吧，勉強相信你。'],
      ['player', '所以，星核碎片真的在這附近？'],
      ['lia', '碎片不在森林，但霧蝕的源頭在往遺跡的方向蔓延。還有，毒牙蜘蛛最近成群出沒，毒液裡全是黑霧。'],
      ['lia', '先幫我除掉幾隻毒牙蜘蛛，我再告訴你遺跡的秘密。別誤會，我只是討厭蜘蛛而已！']
    ]
  },
  {
    title: '第五章・精靈的警告', type: 'killDef', defId: 'venom_spider', map: 'forest', need: 3,
    summary: '莉亞請你清除帶著霧蝕毒液的毒牙蜘蛛，作為交換情報的條件。',
    objective: '擊殺毒牙蜘蛛 3 隻',
    reward: { exp: 2500, zeny: 2000, item: { name: '蜘蛛絲甲', type: 'armor', atk: 0, def: 8 } },
    intro: [
      ['lia', '毒牙蜘蛛的巢穴就在前面。牠們的毒液被霧蝕污染，咬一口就會頭暈目眩。'],
      ['player', '你不一起來嗎？'],
      ['lia', '我、我才不是怕蜘蛛！我是要在這裡守著結界……快去快回啦！'],
      ['player', '（原來精靈也會怕蜘蛛啊……）知道了，交給我。']
    ],
    outro: [
      ['lia', '回來了？……哼，沒被咬死，算你厲害。這件蜘蛛絲甲送你，防毒又輕便。'],
      ['player', '謝謝。那麼，遺跡的秘密是？'],
      ['lia', '古代遺跡深處沉睡著「遺跡守護者」，是星核時代的機械守衛。它守著一塊碎片，也守著通往熔火峽谷的路。'],
      ['lia', '不過它被霧蝕侵蝕後，見誰都打。你……小心點，別死在那裡。']
    ]
  },
  {
    title: '第六章・遺跡低語', type: 'killMap', map: 'ruins', need: 8,
    summary: '古代遺跡中迴盪著機械的低語，守衛們已被霧蝕喚醒。',
    objective: '在古代遺跡擊殺任意怪物 8 隻',
    reward: { exp: 4500, zeny: 3500, potions: { orange: 8, blue: 8 } },
    intro: [
      ['narrator', '古代遺跡的石柱上刻滿星核時代的文字，黑霧在斷垣殘壁間緩緩流動。'],
      ['player', '骷髏和石像鬼都醒了……這裡的霧蝕比森林還濃。'],
      ['guardian', '（遠處傳來機械的聲音）……警告……入侵者……星核……守護……'],
      ['player', '那就是遺跡守護者的聲音。先清理這些守衛，再去會會它。']
    ],
    outro: [
      ['narrator', '守衛們倒下後，遺跡深處傳來沉重的腳步聲，地面微微震動。'],
      ['guardian', '入侵者……霧蝕……清除……星核碎片……不容奪取……'],
      ['player', '它把我當成霧蝕了。沒辦法，只能先打醒它——這傢伙很強，找夥伴組隊會比較安全。'],
      ['mia', '（傳訊）遺跡守護者是 MVP 級的強敵，千萬別一個人硬撐，組隊再上！']
    ]
  },
  {
    title: '第七章・守護者試煉', type: 'killDef', defId: 'ruin_guardian', map: 'ruins', need: 1,
    summary: '遺跡守護者被霧蝕侵蝕，將所有人視為入侵者。擊敗它，喚醒它的意識。（建議組隊）',
    objective: '擊殺遺跡守護者 1 隻（建議組隊）',
    reward: { exp: 10000, zeny: 8000, potions: { orange: 10, blue: 10 }, item: { name: '守護者巨劍', type: 'weapon', atk: 55, def: 5 } },
    intro: [
      ['guardian', '星核碎片……守護……霧蝕……清除……清除……'],
      ['player', '守護者！我不是霧蝕，我是來修復星核的！'],
      ['guardian', '言語……不可信……試煉……開始……'],
      ['player', '看來只能用實力證明了。夥伴們，上吧！']
    ],
    outro: [
      ['guardian', '霧蝕……消退……意識……恢復。冒險者，你通過了試煉。'],
      ['player', '你清醒了！星核碎片在哪裡？'],
      ['guardian', '碎片共有數塊。我守護的這一塊，已融入我的核心，無法取出。但熔火峽谷的裂縫中，有另一塊碎片的反應。'],
      ['guardian', '收下這把守護者巨劍。前往峽谷，霧蝕的源頭……在更北方，雪原的冰宮之中。'],
      ['player', '熔火峽谷，然後是霜雪高原。謝謝你，守護者。']
    ]
  },
  {
    title: '第八章・熔火裂縫', type: 'killMap', map: 'canyon', need: 8,
    summary: '熔火峽谷的裂縫中透出星核碎片的光芒，火焰怪物卻被霧蝕點燃了狂暴。',
    objective: '在熔火峽谷擊殺任意怪物 8 隻',
    reward: { exp: 14000, zeny: 10000, potions: { orange: 10, blue: 10 } },
    intro: [
      ['narrator', '熔火峽谷岩漿奔流，裂縫深處透出微弱的星光，與黑霧糾纏在一起。'],
      ['player', '好熱……火焰蜥蜴的眼睛全是紅的，霧蝕連這裡都侵蝕了。'],
      ['lia', '（傳訊）喂，你還活著吧？峽谷的碎片氣息很強，但怪物也最狂暴，別逞強。'],
      ['player', '放心，我會把碎片的氣息帶回去的。']
    ],
    outro: [
      ['narrator', '裂縫中的星光逐漸穩定，黑霧退散了一大片，你感受到碎片的力量流入體內。'],
      ['player', '這就是星核碎片的力量……溫暖，又悲傷。'],
      ['lia', '（傳訊）做得好。最後的源頭在霜雪高原——女王的冰宮。那裡的霧蝕，濃得化不開。'],
      ['player', '霜雪女王……守護者說的源頭，就是她嗎？']
    ]
  },
  {
    title: '第九章・雪原之心', type: 'killMap', map: 'snow', need: 8,
    summary: '登上霜雪高原，冰宮就在風雪盡頭，霧蝕的源頭近在咫尺。',
    objective: '在霜雪高原擊殺任意怪物 8 隻',
    reward: { exp: 20000, zeny: 15000, item: { name: '龍鱗鎧甲', type: 'armor', atk: 0, def: 45 } },
    intro: [
      ['narrator', '霜雪高原白雪皚皚，風雪中矗立著一座冰宮，黑霧如墨汁般從宮門溢出。'],
      ['player', '雪狼、冰晶精靈……全都被霧蝕控制了。女王到底發生了什麼事？'],
      ['mia', '（傳訊）傳說霜雪女王艾絲特是星核的守護者，三年前星核碎裂後就再沒人見過她清醒的樣子。'],
      ['player', '如果她是被霧蝕控制的……那就把她打醒。先清理雪原的怪物，開出一條路。']
    ],
    outro: [
      ['narrator', '雪原的黑霧散去大半，冰宮的大門緩緩開啟，寒氣撲面而來。'],
      ['queen', '（冰宮深處傳來冰冷的聲音）……誰，膽敢踏入我的領地……'],
      ['player', '艾絲特！我是來修復星核的。三年了，該醒過來了！'],
      ['queen', '星核……碎片……都是我的……誰也不許奪走……！']
    ]
  },
  {
    title: '第十章・霜雪女王', type: 'killDef', defId: 'snow_queen', map: 'snow', need: 1,
    summary: '被霧蝕控制的霜雪女王守著最後的碎片。這是決戰。（強烈建議組隊）',
    objective: '擊殺霜雪女王 1 隻（強烈建議組隊）',
    reward: { exp: 30000, zeny: 30000, potions: { orange: 15, blue: 15 }, item: { name: '霜雪女王卡片', type: 'card', atk: 15, def: 5 } },
    intro: [
      ['queen', '碎片是我的……星核是我的……霧蝕大人說，只要守住碎片，我就能永遠不失去任何東西……'],
      ['player', '艾絲特，霧蝕在利用你的悲傷！星核碎裂不是你的錯！'],
      ['queen', '閉嘴……！三年前我沒能守住星核，這一次，我誰都不會讓步！'],
      ['player', '那就讓我把你從霧蝕手裡搶回來。夥伴們，最後一戰了！']
    ],
    outro: [
      ['queen', '黑霧……散了？我的頭……好痛。這三年，我都做了什麼……'],
      ['player', '你清醒了，艾絲特。碎片的力量正在回應你，星核可以修復了。'],
      ['queen', '冒險者，謝謝你。讓我們一起，把碎片送回星核的懷抱吧。'],
      ['narrator', '星光自冰宮升起，灑遍艾爾蘭大陸。四季重新流轉，霧蝕如潮水般退去，怪物們的眼中恢復了清明。'],
      ['lia', '（傳訊）哼，別高興太早。還有一塊碎片下落不明，霧蝕也只是退散、沒有消失。……不過，先回小鎮慶祝吧，英雄。艾爾蘭的冒險，還將繼續——']
    ]
  }
];
function storyChapter() {
  if (!char || typeof char.storyStep !== 'number') return null;
  return STORY[char.storyStep] || null;
}
function storyObjectiveDone() {
  const ch = storyChapter();
  return !!ch && (char.storyCount || 0) >= ch.need;
}
function storyRewardText(r) {
  const parts = ['EXP ' + fmt(r.exp), 'Zeny ' + fmt(r.zeny)];
  const potionNames = { red: '紅色藥水', orange: '橙色藥水', blue: '藍色藥水' };
  if (r.potions) Object.keys(r.potions).forEach((k) => parts.push(potionNames[k] + ' ×' + r.potions[k]));
  if (r.item) parts.push('🎁 ' + r.item.name);
  return parts.join('、');
}
function updateStoryBadge() {
  const badge = $('storyBadge');
  if (!badge) return;
  const show = !!char && !!storyChapter() && (!char.storyIntroSeen || storyObjectiveDone());
  badge.classList.toggle('hidden', !show);
}
/* 對白播放：純 UI 覆蓋，不暫停遊戲邏輯 */
let storyDialogState = null;
function playStoryDialogue(lines, onDone) {
  if (!lines || !lines.length) { if (onDone) onDone(); return; }
  storyDialogState = { lines, idx: 0, onDone: onDone || null };
  $('storyDialog').classList.remove('hidden');
  renderStoryLine();
}
function renderStoryLine() {
  const st = storyDialogState;
  if (!st) return;
  const line = st.lines[st.idx];
  const speaker = STORY_SPEAKERS[line[0]] || STORY_SPEAKERS.narrator;
  $('storyName').textContent = speaker.emoji + ' ' + (line[0] === 'player' && char ? char.name : speaker.name);
  $('storyText').textContent = line[1];
  $('storyHint').textContent = st.idx >= st.lines.length - 1 ? '點擊關閉 ✕' : '點擊繼續 ▼（' + (st.idx + 1) + '/' + st.lines.length + '）';
  const cv = $('storyAvatar');
  const look = line[0] === 'player' && char
    ? { hairStyle: char.hairStyle, hairColor: char.hairColor, job: char.job, secondJob: char.secondJob }
    : speaker.look;
  const ctx = cv.getContext('2d');
  ctx.clearRect(0, 0, cv.width, cv.height);
  if (look) {
    cv.classList.remove('hidden'); $('storyEmoji').classList.add('hidden');
    drawCharacter(ctx, cv.width / 2, cv.height - 6, 0.95, Object.assign({ facing: 1, idle: performance.now() }, look));
  } else {
    cv.classList.add('hidden');
    const em = $('storyEmoji');
    em.textContent = speaker.emoji;
    em.classList.remove('hidden');
  }
}
function advanceStoryDialogue() {
  const st = storyDialogState;
  if (!st) return;
  st.idx++;
  if (st.idx >= st.lines.length) finishStoryDialogue();
  else renderStoryLine();
}
function finishStoryDialogue() {
  const st = storyDialogState;
  storyDialogState = null;
  $('storyDialog').classList.add('hidden');
  if (st && st.onDone) st.onDone();
}
if ($('storyDialog')) {
  $('storyDialog').addEventListener('click', advanceStoryDialogue);
  $('storySkip').addEventListener('click', (ev) => { ev.stopPropagation(); finishStoryDialogue(); });
}
function startStoryIntro() {
  const ch = storyChapter();
  if (!ch || char.storyIntroSeen) return;
  playStoryDialogue(ch.intro, () => {
    char.storyIntroSeen = true;
    if (ch.type === 'talk') char.storyCount = Math.max(char.storyCount || 0, ch.need);
    updateStoryBadge(); scheduleSave();
    if (!$('panelModal').classList.contains('hidden') && panelTab === 'quest') renderPanel();
    if (storyObjectiveDone()) toast('📖 主線目標達成！到任務面板完成章節');
  });
}
function grantStoryReward(ch) {
  const r = ch.reward;
  char.zeny += r.zeny;
  if (r.potions) Object.keys(r.potions).forEach((k) => { char.potions[k] = (char.potions[k] || 0) + r.potions[k]; });
  if (r.item) {
    const it = normalizeItem(JSON.parse(JSON.stringify(r.item)));
    if (it && !it.potion) char.inventory.push(it);
  }
  gainExp(r.exp);
  sfxFanfare();
  toast('📖 主線獎勵：' + storyRewardText(r));
  systemChat('📖 完成「' + ch.title + '」，獲得 ' + storyRewardText(r) + '。');
}
function completeStoryChapter() {
  const ch = storyChapter();
  if (!ch || !char.storyIntroSeen || !storyObjectiveDone()) return;
  playStoryDialogue(ch.outro, () => {
    grantStoryReward(ch);
    char.storyStep++;
    char.storyCount = 0;
    char.storyIntroSeen = false;
    const next = storyChapter();
    if (next) {
      toast('📖 新章節開啟：' + next.title);
      systemChat('📖 主線新章節「' + next.title + '」開啟，到任務面板觀看劇情。');
    } else {
      toast('🏆 主線故事完成！你是艾爾蘭的英雄！');
      systemChat('🏆 主線故事全部完成！星核修復，霧蝕退散。');
    }
    updateStoryBadge(); updateHud(); buildHotbar(); scheduleSave();
    if (!$('panelModal').classList.contains('hidden') && panelTab === 'quest') renderPanel();
  });
}
function storyKillProgress(def) {
  const ch = storyChapter();
  if (!ch || !def || ch.type === 'talk') return;
  if ((char.storyCount || 0) >= ch.need) return;
  const match = ch.type === 'killDef' ? def.id === ch.defId : def.map === ch.map;
  if (!match) return;
  char.storyCount = (char.storyCount || 0) + 1;
  if (char.storyCount >= ch.need) {
    toast('📖 主線目標達成！到任務面板完成章節');
    systemChat('📖 主線「' + ch.title + '」目標達成，可到任務面板完成章節。');
    updateStoryBadge();
  }
}
function panelStorySection() {
  let html = '<h3 class="section-title">📖 主線故事</h3>';
  const ch = storyChapter();
  if (!ch) {
    html += '<div class="list-row"><div class="grow"><b>🏆 主線已完成</b>' +
      '<div class="sub">星核修復，霧蝕退散。只是……還有一塊碎片下落不明，新的冒險或許即將開始。</div></div></div>' +
      '<div class="row"><button class="btn primary big" data-action="story-replay">🎬 回顧結局對白</button></div>';
    return html;
  }
  const cur = Math.min(char.storyCount || 0, ch.need);
  html += '<div class="list-row" style="border:2px solid #f0b64a"><div class="grow"><b>' + esc(ch.title) + '</b>' +
    '<div class="sub">' + esc(ch.summary) + '</div>' +
    '<div class="sub">🎯 目標：' + esc(ch.objective) + '</div>' +
    '<div class="progress"><div style="width:' + clamp(cur / ch.need * 100, 0, 100) + '%"></div></div>' +
    '<div class="sub">進度 ' + cur + ' / ' + ch.need + '　獎勵：' + esc(storyRewardText(ch.reward)) + '</div></div></div>';
  html += '<div class="row">';
  if (!char.storyIntroSeen) {
    html += '<button class="btn primary big" data-action="story-intro">▶ 開始劇情</button>';
  } else if (storyObjectiveDone()) {
    html += '<button class="btn primary big" data-action="story-complete">✅ 完成章節</button>';
  }
  if (ch.map && char.map !== ch.map) {
    html += '<button class="btn" data-action="travel" data-map="' + esc(ch.map) + '">前往' + esc(mapDef(ch.map).name) + '</button>';
  }
  html += '</div>';
  if (char.storyStep < STORY.length - 1) {
    html += '<p class="muted">後續章節：' + STORY.slice(char.storyStep + 1).map((s) => esc(s.title)).join(' → ') + '</p>';
  }
  return html;
}

/* ---------------- 系統面板 ---------------- */
const PANELS = [
  ['character', '🧑 角色'], ['bag', '🎒 背包'], ['shop', '🛒 商店'], ['refine', '🔨 精煉'],
  ['card', '🃏 卡片'], ['quest', '📜 任務'], ['warehouse', '🏦 倉庫'], ['map', '🗺️ 地圖'],
  ['party', '🤝 隊伍'], ['online', '👥 在線'], ['ranking', '🏆 排行'], ['settings', '⚙️ 設定']
];
let whTab = 'personal';
function openPanel(tab) {
  if (!char) return;
  sfxPanel();
  panelTab = tab === 'more' ? 'settings' : tab;
  $('panelModal').classList.remove('hidden');
  renderPanel();
}
function closePanel() { $('panelModal').classList.add('hidden'); }
$('panelClose').addEventListener('click', closePanel);
$('panelModal').addEventListener('click', (ev) => { if (ev.target === $('panelModal')) closePanel(); });
document.querySelectorAll('#sideMenu button[data-panel]').forEach((b) =>
  b.addEventListener('click', () => openPanel(b.dataset.panel)));

function renderPanel() {
  if (!char) return;
  calcDerived();
  const found = PANELS.find(([id]) => id === panelTab);
  $('panelTitle').textContent = found ? found[1] : '面板';
  $('panelTabs').innerHTML = PANELS.map(([id, label]) =>
    '<button data-tab="' + id + '" class="' + (id === panelTab ? 'sel' : '') + '">' + label + '</button>').join('');
  $('panelTabs').querySelectorAll('[data-tab]').forEach((b) =>
    b.addEventListener('click', () => { panelTab = b.dataset.tab; sfxClick(); renderPanel(); }));
  const body = $('panelBody');
  const renderers = {
    character: panelCharacter, bag: panelBag, shop: panelShop, refine: panelRefine,
    card: panelCard, quest: panelQuest, warehouse: panelWarehouse, map: panelMap,
    party: panelParty, online: panelOnline, ranking: panelRanking, settings: panelSettings
  };
  body.innerHTML = (renderers[panelTab] || panelCharacter)();
  bindPanelEvents(body);
}
function statParts(o) {
  const parts = [];
  if (o.atk) parts.push('ATK +' + o.atk);
  if (o.matk) parts.push('MATK +' + o.matk);
  if (o.def) parts.push('DEF +' + o.def);
  if (o.hp) parts.push('HP +' + o.hp);
  if (o.sp) parts.push('SP +' + o.sp);
  return parts;
}
function itemLabel(it) {
  const parts = statParts(it);
  if (it.card) parts.push('🃏 ' + it.card.name + (statParts(it.card).length ? ' ' + statParts(it.card).join(' ') : ''));
  return parts.join('　') || '—';
}
function itemName(it) {
  return (it.refine ? '+' + it.refine + ' ' : '') + it.name;
}
const STAT_LABELS = { str: 'STR 力量', agi: 'AGI 敏捷', vit: 'VIT 體力', int: 'INT 智力', dex: 'DEX 靈巧', luk: 'LUK 幸運' };

function panelCharacter() {
  const d = derived;
  let html = '<div class="list-row"><div class="grow"><b>' + esc(char.name) + '</b>' +
    '<span class="tag gold">' + jobIcon(char.job) + ' ' + esc(jobName(char)) + '</span>' +
    '<div class="sub">Lv.' + char.level + '（EXP ' + fmt(char.exp) + '/' + fmt(expNeed(char.level)) + '）　Job Lv.' + char.jobLevel +
    '（' + fmt(char.jobExp) + '/' + fmt(jobExpNeed(char.jobLevel)) + '）　擊殺 ' + fmt(char.kills) + '</div></div>' +
    '<div>💰 ' + fmt(char.zeny) + '</div></div>';
  if ((char.job === 'novice' && char.jobLevel >= 10) || (!char.secondJob && char.job !== 'novice' && char.jobLevel >= 20)) {
    html += '<div class="list-row" style="border:2px solid #f0b64a;background:rgba(240,182,74,.15)"><div class="grow"><b>🎉 可以轉職了！</b>' +
      '<div class="sub">往下捲到「轉職」區塊，選一個職業點「轉職」按鈕。</div></div></div>';
  }
  html += '<div class="stat-grid">' +
    [['HP', Math.ceil(char.hp) + '/' + d.maxHp], ['SP', Math.ceil(char.sp) + '/' + d.maxSp],
     ['ATK', d.atk], ['MATK', d.matk], ['DEF', d.def], ['暴擊率', d.crit.toFixed(0) + '%']]
      .map(([k, v]) => '<div class="stat-cell"><span>' + k + '</span><b>' + v + '</b></div>').join('') + '</div>';
  html += '<h3 class="section-title">六圍配點（剩餘點數：' + char.points + '）</h3><div class="stat-grid">';
  Object.keys(STAT_LABELS).forEach((k) => {
    html += '<div class="stat-cell"><span>' + STAT_LABELS[k] + '<br><span class="muted">有效 ' + d.eff[k] + '</span></span>' +
      '<b>' + char.stats[k] + '</b>' +
      (char.points > 0 ? '<button class="plus-btn" data-action="stat" data-k="' + k + '">＋</button>' : '') + '</div>';
  });
  html += '</div>';
  // 轉職
  html += '<h3 class="section-title">轉職</h3>';
  if (char.job === 'novice') {
    if (char.jobLevel >= 10) {
      html += '<p>Job Lv.10 達成！選擇你的職業：</p>';
      DATA.jobs.filter((j) => j.id !== 'novice').forEach((j) => {
        html += '<div class="list-row"><div class="grow"><b>' + jobIcon(j.id) + ' ' + esc(j.name) + '</b>' +
          '<span class="tag">二轉：' + esc(j.secondName || j.name) + '</span><div class="sub">' + esc(j.desc || '') + '</div></div>' +
          '<button class="btn primary" data-action="jobchange" data-job="' + esc(j.id) + '">轉職</button></div>';
      });
    } else html += '<p class="muted">Job Lv.10 可進行一轉（目前 Job Lv.' + char.jobLevel + '）。打怪累積 Job 經驗吧！</p>';
  } else if (!char.secondJob) {
    if (char.jobLevel >= 20) {
      html += '<div class="list-row"><div class="grow"><b>二轉：' + esc(jobDef(char.job).secondName || '') + '</b>' +
        '<div class="sub">職業加成翻倍，造型加上金色飾邊。</div></div>' +
        '<button class="btn primary" data-action="secondjob">進行二轉</button></div>';
    } else html += '<p class="muted">Job Lv.20 可二轉為「' + esc(jobDef(char.job).secondName || '') + '」（目前 Job Lv.' + char.jobLevel + '）。</p>';
  } else html += '<p>✨ 已完成二轉：<b>' + esc(jobName(char)) + '</b></p>';
  // 換髮型 / 髮色
  html += '<h3 class="section-title">造型（髮型 / 髮色隨時可換）</h3><div class="hair-grid">';
  HAIR_NAMES.forEach((name, i) => {
    html += '<button class="hair-opt' + (char.hairStyle === i ? ' sel' : '') + '" data-action="hair" data-i="' + i + '">' +
      '<canvas width="48" height="52" data-haircv="' + i + '"></canvas><span>' + name + '</span></button>';
  });
  html += '</div><div class="color-grid" style="margin-top:10px">';
  HAIR_COLORS.forEach((col) => {
    html += '<button class="color-opt' + (char.hairColor === col ? ' sel' : '') + '" style="background:' + col +
      '" data-action="haircolor" data-c="' + col + '" title="' + col + '"></button>';
  });
  html += '</div>';
  return html;
}

function panelBag() {
  let html = '<h3 class="section-title">裝備中（9 欄）</h3>';
  EQUIP_SLOTS.forEach(([slot, label]) => {
    const it = equippedItem(slot);
    html += '<div class="list-row"><div class="grow"><b>' + label + '：</b>' +
      (it ? esc(itemName(it)) + '<div class="sub">' + esc(itemLabel(it)) + '</div>' : '<span class="muted">未裝備</span>') + '</div>' +
      (it ? '<button class="btn" data-action="unequip" data-slot="' + slot + '">卸下</button>' : '') + '</div>';
  });
  html += '<h3 class="section-title">藥水</h3><div class="stat-grid">' +
    [['red', '🧪 紅色藥水（回復30%HP）'], ['orange', '🍊 橙色藥水（回復60%HP）'], ['blue', '🔵 藍色藥水（回復50%SP）']]
      .map(([k, label]) => '<div class="stat-cell"><span>' + label + '</span><b>×' + (char.potions[k] || 0) + '</b>' +
        '<button class="btn small" data-action="potion" data-k="' + k + '">使用</button></div>').join('') + '</div>';
  html += '<h3 class="section-title">背包（' + char.inventory.length + ' 件）</h3>';
  const sellableGear = char.inventory.filter((it) => EQUIP_TYPES.includes(it.type) && !isEquippedItem(it) && !(it.refine > 0) && !it.card);
  if (sellableGear.length)
    html += '<button class="btn" data-action="sellallgear">💰 賣出全部未裝備裝備（' + sellableGear.length + ' 件）</button>';
  if (!char.inventory.length) html += '<p class="muted">背包是空的。去商店買裝備，或打怪掉寶！</p>';
  // 同名同精煉同卡片的物品數量（供一鍵全賣）
  const sameKey = (it) => [it.name, it.refine || 0, it.card ? it.card.name : ''].join('|');
  const sameCounts = {};
  char.inventory.forEach((it) => {
    if (isEquippedItem(it)) return;
    sameCounts[sameKey(it)] = (sameCounts[sameKey(it)] || 0) + 1;
  });
  // 一樣的道具收在一起顯示 ×N（裝備中的單獨列）
  const shownKeys = new Set();
  char.inventory.forEach((it) => {
    const equipped = isEquippedItem(it);
    const count = equipped ? 1 : (sameCounts[sameKey(it)] || 1);
    if (!equipped) {
      if (shownKeys.has(sameKey(it))) return;
      shownKeys.add(sameKey(it));
    }
    html += '<div class="list-row"><div class="grow"><b>' + esc(itemName(it)) + (count > 1 ? ' ×' + count : '') + '</b>' +
      '<span class="tag">' + (SLOT_NAMES[it.type] || { card: '卡片', misc: '雜物' }[it.type] || it.type) + '</span>' +
      (equipped ? '<span class="tag gold">裝備中</span>' : '') +
      '<div class="sub">' + esc(itemLabel(it)) + '　售價 ' + fmt(sellPrice(it)) + ' Zeny</div></div>';
    if (EQUIP_TYPES.includes(it.type) && !equipped)
      html += '<button class="btn primary" data-action="equip" data-uid="' + it.uid + '">裝備</button>';
    if (it.type === 'card') html += '<button class="btn primary" data-action="gocard">🃏 去鑲嵌</button>';
    if (!equipped) html += '<button class="btn" data-action="sell" data-uid="' + it.uid + '">賣出</button>';
    if (!equipped && count > 1)
      html += '<button class="btn" data-action="sellall" data-uid="' + it.uid + '">全賣 ×' + count + '</button>';
    html += '</div>';
  });
  return html;
}
function sellPrice(it) {
  const shop = DATA.shop.find((s) => s.name === it.name);
  const base = shop ? shop.price * 0.4 : (it.type === 'card' ? 800 : 60 + ((it.atk || 0) + (it.matk || 0) + (it.def || 0)) * 8 + (it.hp || 0) * 0.5 + (it.sp || 0));
  return Math.round(base * (1 + (it.refine || 0) * 0.35));
}

function panelShop() {
  let html = '';
  if (xmasOn()) {
    const bells = char.inventory.filter((i) => i.name === '聖誕鈴鐺').length;
    html += '<div class="list-row"><div class="grow"><b>🎄 聖誕活動（到 12/28）</b><div class="sub">打怪掉聖誕鈴鐺（菁英/BOSS 必掉），集 10 個換聖誕帽 ATK+6 DEF+14 HP+120。目前持有 🔔 ×' + bells + '</div></div>' +
      '<button class="btn primary" data-action="xmas" ' + (bells < 10 ? 'disabled' : '') + '>兌換聖誕帽</button></div>';
  }
  html += '<p>💰 持有 Zeny：<b>' + fmt(char.zeny) + '</b>　<span class="muted">在任何地圖都能遠端購物（冒險者公會宅配）</span></p>';
  DATA.shop.forEach((s) => {
    const desc = s.type === 'potion'
      ? (s.healPct ? '回復 ' + s.healPct + '% HP' : '回復 ' + (s.spPct || 50) + '% SP')
      : statParts(s).join('　');
    html += '<div class="list-row"><div class="grow"><b>' +
      (s.type === 'potion' ? '🧪' : (SLOT_LABELS[s.type] || '🎒').split(' ')[0]) + ' ' + esc(s.name) + '</b>' +
      '<div class="sub">' + esc(desc) + '</div></div>' +
      '<div>💰 ' + fmt(s.price) + '</div>' +
      '<button class="btn primary" data-action="buy" data-id="' + esc(s.id) + '"' + (char.zeny < s.price ? ' disabled' : '') + '>購買</button></div>';
  });
  return html;
}

function refineCost(it) { return Math.round(150 * Math.pow((it.refine || 0) + 1, 1.7)); }
function refineRate(it) { return clamp(92 - (it.refine || 0) * 8, 18, 92); }
function panelRefine() {
  let html = '<p>💰 ' + fmt(char.zeny) + '　<span class="muted">精煉 +1～+10，每級提升裝備攻防 12%。失敗精煉等級 -1（裝備不會消失）。商人/鐵匠成功率 +10%。</span></p>';
  // 裝備中的排最前面（依欄位順序），方便直接衝裝
  const gear = char.inventory.filter((i) => EQUIP_TYPES.includes(i.type))
    .sort((a, b) => {
      const ea = isEquippedItem(a) ? EQUIP_TYPES.indexOf(a.type) : 99;
      const eb = isEquippedItem(b) ? EQUIP_TYPES.indexOf(b.type) : 99;
      return ea - eb;
    });
  if (!gear.length) html += '<p class="muted">沒有可精煉的裝備，先去商店買裝備。</p>';
  // 背包裡同名同精煉同卡片的裝備收成一格 ×N（裝備中的單獨列），精煉一次衝其中一件
  const refineGroups = [];
  const refineSeen = {};
  gear.forEach((it) => {
    if (isEquippedItem(it)) { refineGroups.push({ it, count: 1 }); return; }
    const key = [it.name, it.refine || 0, it.card ? it.card.name : ''].join('|');
    if (refineSeen[key]) refineSeen[key].count++;
    else { const g = { it, count: 1 }; refineSeen[key] = g; refineGroups.push(g); }
  });
  refineGroups.forEach(({ it, count }) => {
    const maxed = (it.refine || 0) >= 10;
    html += '<div class="list-row"><div class="grow"><b>' + esc(itemName(it)) + (count > 1 ? ' ×' + count : '') + '</b>' +
      '<span class="tag">' + (SLOT_NAMES[it.type] || it.type) + '</span>' +
      (isEquippedItem(it) ? '<span class="tag gold">裝備中</span>' : '') +
      '<div class="sub">' + esc(itemLabel(it)) + (maxed ? '　已達最高精煉' :
        '　成功率 ' + Math.min(98, refineRate(it) + (char.job === 'merchant' ? 10 : 0)) + '%　費用 ' + fmt(refineCost(it)) + ' Zeny') + '</div></div>' +
      '<button class="btn primary" data-action="refine" data-uid="' + it.uid + '"' +
      (maxed || char.zeny < refineCost(it) ? ' disabled' : '') + '>🔨 精煉</button></div>';
  });
  return html;
}

let selectedCardGearUid = null;
function panelCard() {
  const cards = char.inventory.filter((i) => i.type === 'card');
  const gears = [];
  EQUIP_SLOTS.forEach(([slot]) => { const it = equippedItem(slot); if (it) gears.push({ it, tag: '裝備中・' + SLOT_NAMES[slot], count: 1 }); });
  const gearSeen = {};
  char.inventory.filter((i) => EQUIP_TYPES.includes(i.type) && !isEquippedItem(i))
    .forEach((it) => {
      const key = [it.name, it.refine || 0, it.card ? it.card.name : ''].join('|');
      if (gearSeen[key]) gearSeen[key].count++;
      else { const g = { it, tag: '背包・' + (SLOT_NAMES[it.type] || ''), count: 1 }; gearSeen[key] = g; gears.push(g); }
    });
  const selected = gears.find(({ it }) => it.uid === selectedCardGearUid);
  if (!selected) {
    // 第一步：選裝備
    let html = '<p class="muted">先點一件裝備，再選要鑲的卡片。每件裝備可鑲 1 張，換卡時舊卡會回到背包。</p>';
    html += '<h3 class="section-title">① 選擇裝備</h3>';
    if (!gears.length) html += '<p class="muted">還沒有裝備，先去商店買或打怪掉落。</p>';
    gears.forEach(({ it, tag, count }) => {
      html += '<div class="list-row"><div class="grow"><b>' + esc(itemName(it)) + (count > 1 ? ' ×' + count : '') + '</b> <span class="tag">' + tag + '</span>' +
        '<div class="sub">' + (it.card ? '🃏 已鑲 ' + esc(it.card.name) + '（' + esc(itemLabel(it.card)) + '）' : '尚未鑲嵌卡片') + '</div></div>' +
        '<button class="btn primary" data-action="cardgear" data-gear="' + it.uid + '">選這件</button></div>';
    });
    return html;
  }
  // 第二步：選卡片
  const gear = selected.it;
  let html = '<button class="btn" data-action="cardback">← 返回選裝備</button>';
  html += '<h3 class="section-title">② 選擇卡片鑲嵌到「' + esc(itemName(gear)) + '」</h3>';
  html += '<p class="muted">' + (gear.card ? '目前鑲的是 🃏 ' + esc(gear.card.name) + '，換卡時舊卡會回到背包。' : '這件裝備還沒鑲卡。') + '</p>';
  if (gear.card) html += '<button class="btn" data-action="removecard" data-gear="' + gear.uid + '">取下目前卡片</button>';
  if (!cards.length) html += '<p class="muted">還沒有卡片，多打怪碰碰運氣！</p>';
  const cardPower = (c) => (c.atk || 0) + (c.matk || 0) + (c.def || 0) + (c.hp || 0) / 10 + (c.sp || 0) / 10;
  const cardGroups = {};
  cards.forEach((c) => {
    const g = cardGroups[c.name] || (cardGroups[c.name] = { best: c, count: 0 });
    g.count++;
    if (cardPower(c) > cardPower(g.best)) g.best = c;
  });
  Object.values(cardGroups).forEach(({ best: c, count }) => {
    html += '<div class="list-row"><div class="grow"><b>🃏 ' + esc(c.name) + (count > 1 ? ' ×' + count : '') + '</b>' +
      '<div class="sub">' + esc(itemLabel(c)) + (count > 1 ? '（用最強的一張）' : '') + '</div></div>' +
      '<button class="btn primary" data-action="embed" data-uid="' + c.uid + '" data-cardname="' + esc(c.name) + '" data-gear="' + gear.uid + '">鑲嵌這張</button></div>';
  });
  return html;
}

function newHuntQuest() {
  const pool = DATA.monsters.filter((d) => d.level <= char.level + 2 && !d.boss);
  const near = pool.filter((d) => d.level >= char.level - 8);
  const pick = (near.length ? near : pool)[randi(0, (near.length ? near : pool).length - 1)];
  if (!pick) return null;
  return { defId: pick.id, need: randi(8, 15), count: 0 };
}
function panelQuest() {
  let html = panelStorySection();
  html += '<h3 class="section-title">📜 討伐委託</h3>';
  if (!char.quest) {
    html += '<p class="muted">公會委託：討伐指定怪物（等級不超過你 +2），完成可領經驗與 Zeny。</p>' +
      '<button class="btn primary big" data-action="quest-accept">接取討伐委託</button>';
  } else {
    const def = monsterDef(char.quest.defId);
    const done = char.quest.count >= char.quest.need;
    html += '<div class="list-row"><div class="grow"><b>討伐 ' + esc(def ? def.name : char.quest.defId) + '（Lv.' + (def ? def.level : '?') + '）</b>' +
      '<div class="sub">出沒地點：' + esc(def ? mapDef(def.map).name : '—') + '　獎勵：EXP ' + fmt(questReward().exp) + '、Zeny ' + fmt(questReward().zeny) + '</div>' +
      '<div class="progress"><div style="width:' + clamp(char.quest.count / char.quest.need * 100, 0, 100) + '%"></div></div>' +
      '<div class="sub">進度 ' + char.quest.count + ' / ' + char.quest.need + '</div></div></div>' +
      '<div class="row">' +
      (done ? '<button class="btn primary big" data-action="quest-claim">🎁 領取獎勵</button>' : '') +
      (def ? '<button class="btn" data-action="travel" data-map="' + esc(def.map) + '">前往' + esc(mapDef(def.map).name) + '</button>' : '') +
      '<button class="btn" data-action="quest-abandon">放棄委託</button></div>';
  }
  html += '<h3 class="section-title">🗺️ 遠征任務鏈</h3>';
  const cp = chainProgress();
  if (!cp) {
    html += '<p>🏆 你已完成全部 7 章遠征，成為艾爾蘭的傳說！</p>';
  } else {
    html += '<div class="list-row"><div class="grow"><b>' + esc(cp.step.title) + '</b>' +
      '<div class="sub">' + esc(cp.step.desc) + '</div>' +
      '<div class="progress"><div style="width:' + clamp(cp.cur / cp.step.need * 100, 0, 100) + '%"></div></div>' +
      '<div class="sub">進度 ' + cp.cur + ' / ' + cp.step.need + '　獎勵 EXP ' + fmt(cp.step.exp) + '、Zeny ' + fmt(cp.step.zeny) + '</div></div></div>' +
      '<div class="row">' +
      (cp.done ? '<button class="btn primary big" data-action="chain-claim">🎁 領取章節獎勵</button>' : '') +
      (cp.step.map ? '<button class="btn" data-action="travel" data-map="' + esc(cp.step.map) + '">前往' + esc(mapDef(cp.step.map).name) + '</button>' : '') +
      '</div>';
    html += '<p class="muted">後續章節：' + CHAIN.slice(char.chainStep + 1).map((s) => esc(s.title)).join(' → ') + '</p>';
  }
  return html;
}
function questReward() {
  const def = char.quest ? monsterDef(char.quest.defId) : null;
  const lv = def ? def.level : char.level;
  return { exp: Math.round((def ? def.exp : 50) * (char.quest ? char.quest.need : 10) * 0.8 + lv * 10),
           zeny: Math.round((def ? def.zeny : 40) * (char.quest ? char.quest.need : 10) * 0.8 + lv * 8) };
}

function panelWarehouse() {
  const wh = whTab === 'personal' ? char.warehouse : save.sharedWarehouse;
  const cap = whTab === 'personal' ? 30 : 50;
  let html = '<div class="row" style="margin-bottom:10px">' +
    '<button class="btn' + (whTab === 'personal' ? ' primary' : '') + '" data-action="wh-tab" data-t="personal">個人倉庫（30格）</button>' +
    '<button class="btn' + (whTab === 'shared' ? ' primary' : '') + '" data-action="wh-tab" data-t="shared">共用倉庫（50格・全角色共用）</button></div>';
  html += '<div class="list-row"><div class="grow">身上 Zeny：<b>' + fmt(char.zeny) + '</b><br>倉庫 Zeny：<b>' + fmt(wh.zeny) + '</b></div>' +
    '<input type="number" id="whZenyAmt" min="1" placeholder="金額" style="width:110px">' +
    '<button class="btn" data-action="wh-zeny-in">存入</button>' +
    '<button class="btn" data-action="wh-zeny-out">領出</button></div>';
  // 同名同精煉同卡片收成一格 ×N（跟背包一樣）
  const stackKey = (it) => [it.name, it.refine || 0, it.card ? it.card.name : ''].join('|');
  const stackList = (items) => {
    const groups = {};
    items.forEach((it, idx) => {
      const g = groups[stackKey(it)] || (groups[stackKey(it)] = { it, idx, count: 0 });
      g.count++;
    });
    return Object.values(groups);
  };
  html += '<h3 class="section-title">倉庫物品（' + wh.items.length + '/' + cap + '）</h3>';
  if (!wh.items.length) html += '<p class="muted">倉庫是空的。</p>';
  stackList(wh.items).forEach(({ it, idx, count }) => {
    html += '<div class="list-row"><div class="grow"><b>' + esc(itemName(it)) + (count > 1 ? ' ×' + count : '') + '</b>' +
      '<div class="sub">' + esc(itemLabel(it)) + '</div></div>' +
      '<button class="btn primary" data-action="wh-out" data-i="' + idx + '">取出</button>' +
      (count > 1 ? '<button class="btn" data-action="wh-out-all" data-name="' + esc(it.name) + '" data-refine="' + (it.refine || 0) + '" data-card="' + esc(it.card ? it.card.name : '') + '">全部取出 ×' + count + '</button>' : '') +
      '</div>';
  });
  html += '<h3 class="section-title">背包物品（點存入放進倉庫）</h3>';
  const movable = char.inventory.filter((i) => !isEquippedItem(i));
  if (!movable.length) html += '<p class="muted">背包沒有可存入的物品（裝備中的不算）。</p>';
  stackList(movable).forEach(({ it, count }) => {
    html += '<div class="list-row"><div class="grow"><b>' + esc(itemName(it)) + (count > 1 ? ' ×' + count : '') + '</b>' +
      '<div class="sub">' + esc(itemLabel(it)) + '</div></div>' +
      '<button class="btn" data-action="wh-in" data-uid="' + it.uid + '">存入</button>' +
      (count > 1 ? '<button class="btn" data-action="wh-in-all" data-name="' + esc(it.name) + '" data-refine="' + (it.refine || 0) + '" data-card="' + esc(it.card ? it.card.name : '') + '">全部存入 ×' + count + '</button>' : '') +
      '</div>';
  });
  return html;
}

function panelMap() {
  let html = '<p class="muted">點選地圖即可傳送（免費）。注意怪物等級，別越級太多！</p>';
  DATA.maps.forEach((m) => {
    const here = m.id === char.map;
    const mobs = DATA.monsters.filter((d) => d.map === m.id);
    html += '<div class="list-row map-card' + (here ? ' current' : '') + '" data-action="travel" data-map="' + esc(m.id) + '">' +
      '<div class="grow"><b>' + ({ town: '🏘️', plains: '🌿', forest: '🌲', ruins: '🏛️', canyon: '🌋', snow: '❄️' }[themeKey(m)] || '📍') + ' ' + esc(m.name) + '</b>' +
      '<span class="tag">' + esc(m.levelRange || '') + '</span>' + (here ? '<span class="tag gold">目前位置</span>' : '') +
      '<div class="sub">' + esc(m.desc || '') + '</div>' +
      (mobs.length ? '<div class="sub">怪物：' + mobs.map((d) => esc(d.name) + ' Lv.' + d.level + (d.boss ? '👑' : '')).join('、') + '</div>' : '') +
      '</div>' + (here ? '' : '<button class="btn primary">傳送</button>') + '</div>';
  });
  return html;
}

/* ---------------- 職業等級排行 ----------------
   只在玩家打開排行面板時抓一次，不定時輪詢（伺服器另有 60 秒快取）。 */
let rankingState = 'idle'; // idle | loading | ok | error
let rankingRows = [];
async function loadRanking() {
  if (rankingState === 'loading') return;
  rankingState = 'loading';
  try {
    const res = await fetch('/api/ranking', {
      headers: token ? { Authorization: 'Bearer ' + token } : {},
    });
    if (!res.ok) throw new Error('http ' + res.status);
    const data = await res.json();
    rankingRows = Array.isArray(data.ranking) ? data.ranking : [];
    rankingState = 'ok';
  } catch (e) {
    rankingState = 'error';
  }
  if (panelTab === 'ranking' && !$('panelModal').classList.contains('hidden')) renderPanel();
}
function panelRanking() {
  if (rankingState === 'idle') loadRanking();
  let html = '<p class="muted">依 Job 等級排序（同 Job 等級比等級與經驗），前 50 名。</p>';
  if (rankingState === 'loading' || rankingState === 'idle') {
    return html + '<p>🏆 載入排行中…</p>';
  }
  if (rankingState === 'error') {
    return html + '<p>排行載入失敗，可能是伺服器剛喚醒。</p>' +
      '<button class="btn primary" id="rankingRetry">重新載入</button>';
  }
  if (!rankingRows.length) return html + '<p class="muted">目前還沒有角色上榜，打怪升級後再來看看吧！</p>';
  const medals = ['🥇', '🥈', '🥉'];
  rankingRows.forEach((r, i) => {
    const mine = r.mine === true || (!token && save && save.characters.some((c) => c && c.name === r.name));
    html += '<div class="list-row"' + (mine ? ' style="border:2px solid #f0b64a;background:rgba(240,182,74,.15)"' : '') + '>' +
      '<div style="min-width:2.6em;text-align:center;font-size:1.1rem">' + (medals[i] || ('#' + (r.rank || i + 1))) + '</div>' +
      '<div class="grow"><b>' + esc(r.name) + '</b>' + (mine ? '<span class="tag gold">你</span>' : '') +
      '<div class="sub">' + jobIcon(r.job) + ' ' + esc(r.jobName || '') + '　Lv.' + r.level + '</div></div>' +
      '<div style="text-align:right"><b>Job Lv.' + r.jobLevel + '</b></div></div>';
  });
  html += '<button class="btn" id="rankingRetry">🔄 重新整理排行</button>';
  return html;
}

function panelOnline() {
  let html = '<p>' + (wsOpen ? '🟢 已連線' : '🟠 離線/重連中（本地模式）') + '　同地圖玩家會顯示在畫面上（藍色名字）。</p>';
  html += '<div class="list-row"><div class="grow"><b>' + esc(char.name) + '</b> <span class="tag gold">你</span>' +
    '<div class="sub">Lv.' + char.level + ' ' + esc(jobName(char)) + '　📍 ' + esc(mapDef(char.map).name) + '</div></div></div>';
  if (!players.length) html += '<p class="muted">目前沒有其他玩家在線，邀請朋友一起來玩吧！</p>';
  players.forEach((p) => {
    const mate = isPartyMember(p.id);
    html += '<div class="list-row"><div class="grow"><b style="color:' + (mate ? '#7be495' : '#6db3ff') + '">' + esc(p.name) + '</b>' +
      (mate ? '<span class="tag party">隊友</span>' : (p.partyId ? '<span class="tag">已組隊</span>' : '')) +
      '<div class="sub">Lv.' + (p.level || 1) + ' ' + esc(jobName({ job: p.job, secondJob: p.secondJob })) +
      '　📍 ' + esc(mapDef(p.map).name) + '</div></div>' +
      (!mate && !p.partyId ? '<button class="btn small primary" data-action="party-invite" data-id="' + p.id + '">邀請組隊</button>' : '') +
      '</div>';
  });
  return html;
}

function panelParty() {
  let html = '';
  if (!wsOpen) html += '<p>🟠 目前離線/重連中，組隊需要連上伺服器。</p>';
  if (!party) {
    html += '<p>🤝 你還沒有隊伍。邀請在線玩家組隊（上限 5 人），同地圖隊友可分享 50% 經驗，還能用隊伍聊天。</p>';
    if (!players.length) html += '<p class="muted">目前沒有其他玩家在線，邀請朋友一起來玩吧！</p>';
    players.forEach((p) => {
      html += '<div class="list-row"><div class="grow"><b style="color:#6db3ff">' + esc(p.name) + '</b>' +
        (p.partyId ? '<span class="tag">已組隊</span>' : '') +
        '<div class="sub">Lv.' + (p.level || 1) + ' ' + esc(jobName({ job: p.job, secondJob: p.secondJob })) +
        '　📍 ' + esc(mapDef(p.map).name) + '</div></div>' +
        (p.partyId ? '' : '<button class="btn small primary" data-action="party-invite" data-id="' + p.id + '">邀請組隊</button>') +
        '</div>';
    });
    return html;
  }
  const iAmLeader = party.leaderId === playerId;
  html += '<h3 class="section-title">🤝 我的隊伍（' + party.members.length + '/5 人）</h3>';
  party.members.forEach((m) => {
    const pct = m.maxHp ? clamp(m.hp / m.maxHp * 100, 0, 100) : 0;
    const sameMap = m.map === char.map;
    html += '<div class="list-row"><div class="grow"><b style="color:#7be495">' +
      (party.leaderId === m.id ? '👑 ' : '') + esc(m.name) + '</b>' +
      (m.id === playerId ? '<span class="tag gold">你</span>' : '') +
      '<span class="tag' + (sameMap ? ' party' : '') + '">' + (sameMap ? '同地圖' : '不同地圖') + '</span>' +
      '<div class="sub">Lv.' + m.level + ' ' + esc(jobName({ job: m.job })) + '　📍 ' + esc(mapDef(m.map).name) +
      '　HP ' + m.hp + '/' + m.maxHp + '</div>' +
      '<div class="party-hp"><div style="width:' + pct + '%"></div></div></div>' +
      (iAmLeader && m.id !== playerId
        ? '<button class="btn small" data-action="party-kick" data-id="' + m.id + '" data-name="' + esc(m.name) + '">踢出</button>' : '') +
      '</div>';
  });
  html += '<p class="muted">同地圖隊友打怪時，非貢獻隊員可分享 50% 經驗（任務進度也算）。聊天可切換到「🤝 隊伍」頻道。</p>';
  if (party.members.length < 5) {
    const candidates = players.filter((p) => !isPartyMember(p.id) && !p.partyId);
    if (candidates.length) {
      html += '<h3 class="section-title">邀請更多玩家</h3>';
      candidates.forEach((p) => {
        html += '<div class="list-row"><div class="grow"><b style="color:#6db3ff">' + esc(p.name) + '</b>' +
          '<div class="sub">Lv.' + (p.level || 1) + ' ' + esc(jobName({ job: p.job, secondJob: p.secondJob })) +
          '　📍 ' + esc(mapDef(p.map).name) + '</div></div>' +
          '<button class="btn small primary" data-action="party-invite" data-id="' + p.id + '">邀請組隊</button></div>';
      });
    }
  }
  html += '<div class="row"><button class="btn" data-action="party-leave">離開隊伍</button></div>';
  return html;
}

function panelSettings() {
  const s = char.settings;
  let html = '<h3 class="section-title">🔊 音效與音樂</h3>' +
    '<div class="switch-row"><span>🔊 音效</span><input type="checkbox" id="setSfx"' + (soundSettings.sfx ? ' checked' : '') + '></div>' +
    '<div class="switch-row"><span>🎵 背景音樂</span><input type="checkbox" id="setMusic"' + (soundSettings.music ? ' checked' : '') + '></div>' +
    '<div class="switch-row"><span>音量 <b id="volLabel">' + Math.round(soundSettings.volume * 100) + '%</b></span></div>' +
    '<input type="range" id="setVolume" min="0" max="100" step="5" value="' + Math.round(soundSettings.volume * 100) + '">' +
    '<p class="muted">右側選單的 🔊 按鈕可快速全部靜音。音樂會依地圖變換風格。</p>';
  html += '<h3 class="section-title">🧪 自動喝藥</h3>';
  html += '<div class="switch-row"><span>HP ≤ <b id="hpPctLabel">' + s.autoHpPct + '%</b> 自動喝紅水（沒紅水喝橙水）</span></div>' +
    '<input type="range" id="setHpPct" min="10" max="95" step="5" value="' + s.autoHpPct + '">';
  html += '<div class="switch-row"><span>自動喝藍水</span><input type="checkbox" id="setAutoBlue"' + (s.autoBlue !== false ? ' checked' : '') + '></div>' +
    '<div class="switch-row"><span>SP ≤ <b id="spPctLabel">' + s.autoSpPct + '%</b> 自動喝藍水</span></div>' +
    '<input type="range" id="setSpPct" min="5" max="90" step="5" value="' + s.autoSpPct + '">';
  html += '<p class="muted">🤖 開著自動戰鬥離線（關掉網頁），伺服器會繼續幫你打怪，上限 8 小時，下次上線結算收益；藥水用完會自動回小鎮，不會死亡。</p>';
  html += '<h3 class="section-title">🎯 自動戰鬥指定怪物（不勾 = 全部，避開 MVP/精英與等級高於你 +4 的怪）</h3>';
  DATA.maps.forEach((m) => {
    const mobs = DATA.monsters.filter((d) => d.map === m.id);
    if (!mobs.length) return;
    html += '<p class="muted" style="margin:.6em 0 .2em">' + esc(m.name) + '</p>';
    mobs.forEach((d) => {
      html += '<label class="check-row"><input type="checkbox" data-target-monster="' + esc(d.id) + '"' +
        ((s.targetMonsters || []).includes(d.id) ? ' checked' : '') + '>' +
        '<span>' + esc(d.name) + ' Lv.' + d.level + (d.boss ? ' 👑MVP' : d.elite ? ' ⭐精英' : '') + (d.aggressive ? '（主動）' : '') + '</span></label>';
    });
  });
  html += '<h3 class="section-title">✨ 逐技能自動施放</h3>';
  const skills = mySkills();
  if (!skills.length) html += '<p class="muted">轉職後可學習技能。</p>';
  skills.forEach((sk) => {
    html += '<div class="switch-row"><span>' + (SKILL_ICONS[sk.type] || '✨') + ' ' + esc(sk.name) +
      ' <span class="muted">SP ' + sk.sp + (isMoneySkill(sk) ? '・消耗 Zeny，預設關' : '') + '</span></span>' +
      '<input type="checkbox" data-auto-skill="' + esc(sk.id) + '"' + (autoSkillEnabled(sk) ? ' checked' : '') + '></div>';
  });
  html += '<p class="muted">自動施放規則：治療技 HP≤60% 時放、增益交戰中補、範圍技怪聚集才放、保留 20% SP。自動喝藥只在自動戰鬥的野外觸發。</p>';
  html += '<h3 class="section-title">帳號</h3><div class="row">' +
    '<button class="btn" data-action="to-select">切換角色</button>' +
    '<button class="btn" data-action="logout">登出</button></div>' +
    '<p class="kbd-hint">電腦操作：WASD/方向鍵移動、空白鍵切換自動戰鬥。</p>';
  return html;
}

/* ---------------- 面板事件 ---------------- */
function travelTo(mapId) {
  if (!mapDef(mapId) || mapId === char.map) { closePanel(); return; }
  char.map = mapId;
  if (mapId === 'town') char.offlineAuto = null;
  else if (autoBattle) char.offlineAuto = { on: true, map: mapId, startedAt: Date.now() };
  char.x = WORLD().width / 2; char.y = WORLD().height / 2 + 120;
  targetMonsterId = null; manualTargetId = null; moveTarget = null; autoMoveSuppress = false; autoStandbyAt = 0;
  if (localMode) spawnLocalMonsters();
  sfxTeleport();
  setMusicTheme(themeKey(mapDef(mapId)));
  sendJoin(true); sendMove();
  closePanel(); updateHud(); scheduleSave();
  toast('傳送到' + mapDef(mapId).name);
  systemChat('📍 你來到了' + mapDef(mapId).name + '（' + (mapDef(mapId).levelRange || '') + '）');
}
function bindPanelEvents(body) {
  body.querySelectorAll('canvas[data-haircv]').forEach((cv) => {
    drawCharacter(cv.getContext('2d'), 24, 50, 0.62,
      { hairStyle: +cv.dataset.haircv, hairColor: char.hairColor, job: char.job });
  });
  const sfxToggleEl = body.querySelector('#setSfx');
  if (sfxToggleEl) sfxToggleEl.addEventListener('change', () => {
    soundSettings.sfx = sfxToggleEl.checked; applySoundSettings(); if (soundSettings.sfx) sfxClick();
  });
  const musicToggleEl = body.querySelector('#setMusic');
  if (musicToggleEl) musicToggleEl.addEventListener('change', () => {
    soundSettings.music = musicToggleEl.checked; applySoundSettings();
  });
  const volRange = body.querySelector('#setVolume');
  if (volRange) volRange.addEventListener('input', () => {
    soundSettings.volume = clamp(+volRange.value / 100, 0, 1);
    $('volLabel').textContent = volRange.value + '%';
    applySoundSettings();
  });
  const hpRange = body.querySelector('#setHpPct');
  if (hpRange) hpRange.addEventListener('input', () => {
    char.settings.autoHpPct = +hpRange.value;
    $('hpPctLabel').textContent = hpRange.value + '%';
    scheduleSave();
  });
  const spRange = body.querySelector('#setSpPct');
  if (spRange) spRange.addEventListener('input', () => {
    char.settings.autoSpPct = +spRange.value;
    $('spPctLabel').textContent = spRange.value + '%';
    scheduleSave();
  });
  const blueToggle = body.querySelector('#setAutoBlue');
  if (blueToggle) blueToggle.addEventListener('change', () => {
    char.settings.autoBlue = blueToggle.checked; scheduleSave();
  });
  body.querySelectorAll('[data-target-monster]').forEach((cb) => cb.addEventListener('change', () => {
    const set = new Set(char.settings.targetMonsters || []);
    if (cb.checked) set.add(cb.dataset.targetMonster); else set.delete(cb.dataset.targetMonster);
    char.settings.targetMonsters = Array.from(set);
    scheduleSave();
  }));
  body.querySelectorAll('[data-auto-skill]').forEach((cb) => cb.addEventListener('change', () => {
    char.settings.autoSkills = char.settings.autoSkills || {};
    char.settings.autoSkills[cb.dataset.autoSkill] = cb.checked;
    scheduleSave();
  }));
  const rankingRetryEl = body.querySelector('#rankingRetry');
  if (rankingRetryEl) rankingRetryEl.addEventListener('click', () => {
    rankingState = 'idle'; renderPanel();
  });
  body.querySelectorAll('[data-action]').forEach((el) => {
    el.addEventListener('click', (ev) => {
      ev.stopPropagation();
      handleAction(el.dataset, el);
    });
  });
}
function handleAction(d) {
  const findItem = (u) => char.inventory.find((i) => i.uid === u);
  switch (d.action) {
    case 'stat':
      if (char.points > 0) { char.points--; char.stats[d.k]++; calcDerived(); sendJoin(); }
      break;
    case 'jobchange': {
      if (char.job !== 'novice') { toast('你已經轉職過了，目前是' + jobName(char)); break; }
      if (char.jobLevel < 10) { toast('Job Lv.10 才能轉職，目前 Job Lv.' + char.jobLevel); break; }
      if (!confirm('確定要轉職成為「' + jobDef(d.job).name + '」嗎？轉職後 Job 等級會重置為 1。')) break;
      char.job = d.job; char.jobLevel = 1; char.jobExp = 0;
      calcDerived(); char.hp = derived.maxHp; char.sp = derived.maxSp;
      sfxFanfare();
      toast('🎉 轉職成為' + jobName(char) + '！');
      systemChat('🎉 恭喜轉職成為' + jobName(char) + '！技能已加入快捷列。');
      buildHotbar(); sendJoin(true);
      break;
    }
    case 'secondjob':
      if (!char.secondJob && char.jobLevel >= 20) {
        char.secondJob = true; calcDerived();
        char.hp = derived.maxHp; char.sp = derived.maxSp;
        sfxFanfare();
        toast('✨ 二轉完成：' + jobName(char) + '！');
        systemChat('✨ 二轉完成，成為' + jobName(char) + '！');
        sendJoin(true);
      }
      break;
    case 'hair': char.hairStyle = +d.i; sendJoin(true); break;
    case 'haircolor': char.hairColor = d.c; sendJoin(true); break;
    case 'equip': {
      const it = findItem(d.uid);
      if (it && EQUIP_TYPES.includes(it.type)) {
        char.equipped[it.type] = it.uid; calcDerived(); sendJoin(true);
        toast('裝備了' + itemName(it));
      }
      break;
    }
    case 'unequip': if (EQUIP_TYPES.includes(d.slot)) char.equipped[d.slot] = null; calcDerived(); sendJoin(true); break;
    case 'sell': {
      const it = findItem(d.uid);
      if (it && it.name === '聖誕鈴鐺' && xmasOn()) { toast('🔔 聖誕鈴鐺活動期間不能賣，集 10 個換聖誕帽'); break; }
      if (it && isEquippedItem(it)) { toast('裝備中的物品不能賣出，先卸下'); break; }
      if (it && confirm('賣出「' + itemName(it) + '」換取 ' + fmt(sellPrice(it)) + ' Zeny？')) {
        char.zeny += sellPrice(it);
        sfxCoin();
        char.inventory = char.inventory.filter((i) => i.uid !== d.uid);
      }
      break;
    }
    case 'sellall': {
      const it = findItem(d.uid);
      if (!it) break;
      if (it.name === '聖誕鈴鐺' && xmasOn()) { toast('🔔 聖誕鈴鐺活動期間不能賣，集 10 個換聖誕帽'); break; }
      const key = (x) => [x.name, x.refine || 0, x.card ? x.card.name : ''].join('|');
      const group = char.inventory.filter((x) => key(x) === key(it) && !isEquippedItem(x));
      const total = group.reduce((sum, x) => sum + sellPrice(x), 0);
      if (group.length > 1 && confirm('賣出全部 ' + group.length + ' 件「' + itemName(it) + '」，共換取 ' + fmt(total) + ' Zeny？')) {
        char.zeny += total;
        sfxCoin();
        const uids = new Set(group.map((x) => x.uid));
        char.inventory = char.inventory.filter((x) => !uids.has(x.uid));
        toast('賣出 ' + group.length + ' 件，獲得 ' + fmt(total) + ' Zeny');
      }
      break;
    }
    case 'sellallgear': {
      const group = char.inventory.filter((x) => EQUIP_TYPES.includes(x.type) && !isEquippedItem(x) && !(x.refine > 0) && !x.card);
      if (!group.length) break;
      const total = group.reduce((sum, x) => sum + sellPrice(x), 0);
      if (confirm('賣出全部 ' + group.length + ' 件未裝備的裝備（裝備中、精煉過、鑲卡的不會賣），共換取 ' + fmt(total) + ' Zeny？')) {
        char.zeny += total;
        sfxCoin();
        const uids = new Set(group.map((x) => x.uid));
        char.inventory = char.inventory.filter((x) => !uids.has(x.uid));
        toast('賣出 ' + group.length + ' 件裝備，獲得 ' + fmt(total) + ' Zeny');
      }
      break;
    }
    case 'gocard': openPanel('card'); break;
    case 'cardgear': selectedCardGearUid = d.gear; break;
    case 'cardback': selectedCardGearUid = null; break;
    case 'potion': usePotion(d.k, true); break;
    case 'xmas': {
      const bells = char.inventory.filter((i) => i.name === '聖誕鈴鐺');
      if (bells.length < 10) { toast('聖誕鈴鐺還不夠（' + bells.length + '/10）'); break; }
      const remove = new Set(bells.slice(0, 10).map((i) => i.uid));
      char.inventory = char.inventory.filter((i) => !remove.has(i.uid));
      char.inventory.push({ uid: uid(), name: '聖誕帽', type: 'helmet', atk: 6, matk: 0, def: 14, hp: 120, sp: 0, refine: 0, card: null });
      sfxItem(); toast('🎅 換到聖誕帽！到背包裝備吧'); systemChat('🎅 兌換成功：聖誕帽');
      break;
    }
    case 'buy': {
      const s = DATA.shop.find((x) => x.id === d.id);
      if (!s || char.zeny < s.price) break;
      char.zeny -= s.price;
      sfxCoin();
      if (s.type === 'potion') {
        const kind = potionKind(s.id + s.name, s.healPct, s.spPct);
        char.potions[kind]++;
        toast('買了' + s.name + '（持有 ×' + char.potions[kind] + '）');
      } else {
        char.inventory.push({ uid: uid(), name: s.name, type: s.type, atk: s.atk || 0, matk: s.matk || 0, def: s.def || 0, hp: s.hp || 0, sp: s.sp || 0, refine: 0, card: null });
        toast('買了' + s.name + '，到背包裝備吧');
      }
      buildHotbar();
      break;
    }
    case 'refine': {
      const it = findItem(d.uid);
      if (!it || (it.refine || 0) >= 10 || char.zeny < refineCost(it)) break;
      char.zeny -= refineCost(it);
      const rate = Math.min(98, refineRate(it) + (char.job === 'merchant' ? 10 : 0));
      if (Math.random() * 100 < rate) {
        it.refine = (it.refine || 0) + 1;
        sfxRefine(true);
        toast('🔨 精煉成功！' + itemName(it));
        systemChat('🔨 精煉成功：' + itemName(it));
      } else {
        it.refine = Math.max(0, (it.refine || 0) - 1);
        sfxRefine(false);
        toast('💥 精煉失敗，降為 +' + it.refine);
        systemChat('💥 精煉失敗：' + itemName(it));
      }
      calcDerived(); sendJoin(true);
      break;
    }
    case 'embed': {
      let card = findItem(d.uid);
      if (d.cardname && (!card || card.name !== d.cardname)) {
        const same = char.inventory.filter((i) => i.type === 'card' && i.name === d.cardname);
        const power = (x) => (x.atk || 0) + (x.matk || 0) + (x.def || 0) + (x.hp || 0) / 10 + (x.sp || 0) / 10;
        card = same.sort((a, b) => power(b) - power(a))[0] || card;
      }
      const gear = d.gear ? findItem(d.gear) : equippedItem(d.slot);
      if (!card || card.type !== 'card') break;
      if (!gear) { toast('先裝備' + (SLOT_NAMES[d.slot] || '裝備') + '再鑲嵌'); break; }
      if (gear.card) char.inventory.push({ uid: uid(), name: gear.card.name, type: 'card', atk: gear.card.atk || 0, matk: gear.card.matk || 0, def: gear.card.def || 0, hp: gear.card.hp || 0, sp: gear.card.sp || 0, refine: 0, card: null });
      gear.card = { name: card.name, atk: card.atk || 0, matk: card.matk || 0, def: card.def || 0, hp: card.hp || 0, sp: card.sp || 0 };
      char.inventory = char.inventory.filter((i) => i.uid !== card.uid);
      calcDerived(); sendJoin(true);
      toast('🃏 已將' + card.name + '鑲嵌到' + gear.name);
      break;
    }
    case 'removecard': {
      const gear = d.gear ? findItem(d.gear) : equippedItem(d.slot);
      if (gear && gear.card) {
        char.inventory.push({ uid: uid(), name: gear.card.name, type: 'card', atk: gear.card.atk || 0, matk: gear.card.matk || 0, def: gear.card.def || 0, hp: gear.card.hp || 0, sp: gear.card.sp || 0, refine: 0, card: null });
        gear.card = null; calcDerived(); sendJoin(true);
      }
      break;
    }
    case 'story-intro': startStoryIntro(); break;
    case 'story-complete': completeStoryChapter(); break;
    case 'story-replay': playStoryDialogue(STORY[STORY.length - 1].outro, null); break;
    case 'quest-accept': {
      char.quest = newHuntQuest();
      if (char.quest) {
        const def = monsterDef(char.quest.defId);
        toast('接取委託：討伐' + (def ? def.name : '') + ' ×' + char.quest.need);
      } else toast('目前沒有適合的委託');
      break;
    }
    case 'quest-abandon':
      if (confirm('放棄目前的討伐委託？')) char.quest = null;
      break;
    case 'quest-claim': {
      if (!char.quest || char.quest.count < char.quest.need) break;
      const r = questReward();
      char.zeny += r.zeny;
      char.potions.orange += 1;
      char.quest = null;
      gainExp(r.exp);
      sfxQuest();
      toast('🎁 委託獎勵：EXP +' + fmt(r.exp) + '、Zeny +' + fmt(r.zeny) + '、橙水 +1');
      break;
    }
    case 'chain-claim': {
      const cp = chainProgress();
      if (!cp || !cp.done) break;
      char.zeny += cp.step.zeny;
      char.chainStep++; char.chainCount = 0;
      gainExp(cp.step.exp);
      sfxQuest();
      toast('🏆 完成' + cp.step.title + '！');
      systemChat('🏆 完成遠征任務：' + cp.step.title);
      break;
    }
    case 'travel': travelTo(d.map); return; // travelTo 已關面板
    case 'party-invite':
      if (!wsSend({ type: 'party_invite', targetId: +d.id })) toast('目前離線，無法邀請組隊');
      break;
    case 'party-kick':
      if (confirm('確定要把「' + (d.name || '隊員') + '」踢出隊伍嗎？')) {
        wsSend({ type: 'party_kick', targetId: +d.id });
      }
      break;
    case 'party-leave':
      if (confirm('確定要離開隊伍嗎？')) wsSend({ type: 'party_leave' });
      break;
    case 'wh-tab': whTab = d.t; break;
    case 'wh-in': {
      const wh = whTab === 'personal' ? char.warehouse : save.sharedWarehouse;
      const cap = whTab === 'personal' ? 30 : 50;
      const it = findItem(d.uid);
      if (!it) break;
      if (isEquippedItem(it)) { toast('裝備中的物品不能存倉庫，先卸下'); break; }
      if (wh.items.length >= cap) { toast('倉庫已滿（' + cap + ' 格）'); break; }
      wh.items.push(it);
      char.inventory = char.inventory.filter((i) => i.uid !== d.uid);
      break;
    }
    case 'wh-out': {
      const wh = whTab === 'personal' ? char.warehouse : save.sharedWarehouse;
      const it = wh.items[+d.i];
      if (it) { char.inventory.push(it); wh.items.splice(+d.i, 1); }
      break;
    }
    case 'wh-in-all': case 'wh-out-all': {
      const wh = whTab === 'personal' ? char.warehouse : save.sharedWarehouse;
      const cap = whTab === 'personal' ? 30 : 50;
      const match = (it) => it.name === d.name && (it.refine || 0) === (+d.refine || 0) &&
        (it.card ? it.card.name : '') === (d.card || '');
      if (d.action === 'wh-in-all') {
        const group = char.inventory.filter((it) => match(it) && !isEquippedItem(it));
        const room = Math.max(0, cap - wh.items.length);
        if (!group.length) break;
        if (!room) { toast('倉庫已滿（' + cap + ' 格）'); break; }
        const moving = group.slice(0, room);
        const uids = new Set(moving.map((it) => it.uid));
        wh.items.push(...moving);
        char.inventory = char.inventory.filter((it) => !uids.has(it.uid));
        toast(moving.length < group.length
          ? '倉庫只剩 ' + room + ' 格，已存入 ' + moving.length + ' 件「' + d.name + '」'
          : '已全部存入 ' + moving.length + ' 件「' + d.name + '」');
      } else {
        const group = wh.items.filter(match);
        if (!group.length) break;
        char.inventory.push(...group);
        wh.items = wh.items.filter((it) => !match(it));
        toast('已全部取出 ' + group.length + ' 件「' + d.name + '」');
      }
      break;
    }
    case 'wh-zeny-in': case 'wh-zeny-out': {
      const wh = whTab === 'personal' ? char.warehouse : save.sharedWarehouse;
      const amt = Math.floor(+($('whZenyAmt') && $('whZenyAmt').value) || 0);
      if (amt <= 0) { toast('請輸入正確金額'); break; }
      if (d.action === 'wh-zeny-in') {
        if (amt > char.zeny) { toast('身上 Zeny 不足'); break; }
        char.zeny -= amt; wh.zeny += amt;
      } else {
        if (amt > wh.zeny) { toast('倉庫 Zeny 不足'); break; }
        wh.zeny -= amt; char.zeny += amt;
      }
      break;
    }
    case 'to-select':
      closePanel(); closeWs(); autoBattle = false; targetMonsterId = null; manualTargetId = null; autoMoveSuppress = false;
      char.lastSeen = Date.now(); scheduleSave();
      showScreen('selectScreen'); renderSlots();
      return;
    case 'logout':
      closePanel(); logout();
      return;
    default: break;
  }
  calcDerived(); updateHud(); scheduleSave();
  putSave(true); // 買賣/裝備/精煉等重要操作立即存檔，重新整理不遺失
  if (!$('panelModal').classList.contains('hidden')) renderPanel();
}

/* 通用按鈕點擊音（快捷列/自動/靜音有自己的音效，不重複） */
document.addEventListener('click', (ev) => {
  const b = ev.target.closest ? ev.target.closest('button') : null;
  if (!b || b.id === 'muteBtn' || b.id === 'autoBtn' || b.classList.contains('hot')) return;
  if (b.closest('#sideMenu') || b.closest('#panelTabs')) return; // 面板開啟/分頁已有音
  sfxClick();
});
const muteBtnEl = $('muteBtn');
if (muteBtnEl) {
  muteBtnEl.innerHTML = (soundSettings.muted ? '🔇' : '🔊') + '<span>音效</span>';
  muteBtnEl.addEventListener('click', () => {
    soundSettings.muted = !soundSettings.muted;
    ensureAudio();
    applySoundSettings();
    if (!soundSettings.muted) sfxClick();
    toast(soundSettings.muted ? '🔇 已靜音' : '🔊 音效開啟');
  });
}

/* ---------------- 啟動 ---------------- */
(async function boot() {
  setAuthMode('login');
  if (token && username) {
    $('authStatus').textContent = '偵測到登入狀態，載入中…';
    try {
      await enterSelect();
    } catch (e) {
      showScreen('authScreen');
      $('authStatus').textContent = '';
    }
  }
})();
