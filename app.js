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
    inventory: [], equipped: { weapon: null, armor: null },
    potions: { red: 10, orange: 0, blue: 5 },
    settings: { autoHpPct: 80, autoSpPct: 30, autoBlue: true, targetMonsters: [], autoSkills: {} },
    quest: null, chainStep: 0, chainCount: 0,
    warehouse: { items: [], zeny: 0 }, lastSeen: Date.now(), kills: 0
  };
}
function normalizeSave(s) {
  if (!s || typeof s !== 'object') s = {};
  if (!Array.isArray(s.characters)) s.characters = [];
  s.characters = s.characters.slice(0, 6).map((c) => (c ? Object.assign(newCharacter(c.name || '冒險者', 0, HAIR_COLORS[1]), c) : null));
  while (s.characters.length < 6) s.characters.push(null);
  s.characters.forEach((c) => {
    if (!c) return;
    c.stats = Object.assign({ str: 5, agi: 5, vit: 5, int: 5, dex: 5, luk: 5 }, c.stats || {});
    c.potions = Object.assign({ red: 0, orange: 0, blue: 0 }, c.potions || {});
    c.settings = Object.assign({ autoHpPct: 80, autoSpPct: 30, autoBlue: true, targetMonsters: [], autoSkills: {} }, c.settings || {});
    c.equipped = Object.assign({ weapon: null, armor: null }, c.equipped || {});
    c.warehouse = Object.assign({ items: [], zeny: 0 }, c.warehouse || {});
    if (!Array.isArray(c.inventory)) c.inventory = [];
    if (!Array.isArray(c.warehouse.items)) c.warehouse.items = [];
  });
  if (typeof s.activeSlot !== 'number' || s.activeSlot < 0 || s.activeSlot > 5) s.activeSlot = 0;
  s.sharedWarehouse = Object.assign({ items: [], zeny: 0 }, s.sharedWarehouse || {});
  if (!Array.isArray(s.sharedWarehouse.items)) s.sharedWarehouse.items = [];
  s.version = 1;
  return s;
}
function scheduleSave() {
  if (!save || !token) return;
  if (char) char.lastSeen = Date.now();
  clearTimeout(saveTimer);
  saveTimer = setTimeout(putSave, 800);
}
async function putSave() {
  if (!save || !token) return;
  try {
    await fetch('/api/save', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
      body: JSON.stringify({ save }), keepalive: true
    });
  } catch (e) { /* 離線時下次變更再存 */ }
}
window.addEventListener('beforeunload', () => { if (char) { char.lastSeen = Date.now(); putSave(); } });

/* ---------------- 屬性推導 ---------------- */
function equippedItem(slot) {
  if (!char || !char.equipped[slot]) return null;
  return char.inventory.find((i) => i.uid === char.equipped[slot]) || null;
}
function itemAtk(it) {
  if (!it) return 0;
  let v = (it.atk || 0) * (1 + (it.refine || 0) * 0.12);
  if (it.card && it.card.atk) v += it.card.atk;
  return Math.round(v);
}
function itemDef(it) {
  if (!it) return 0;
  let v = (it.def || 0) * (1 + (it.refine || 0) * 0.12);
  if (it.card && it.card.def) v += it.card.def;
  return Math.round(v);
}
function calcDerived() {
  if (!char) return null;
  const st = char.stats, bonus = jobDef(char.job).statBonus || {};
  const g = (k) => (st[k] || 0) + (bonus[k] || 0) * (char.secondJob ? 2 : 1);
  const weapon = equippedItem('weapon'), armor = equippedItem('armor');
  const buffMul = Date.now() < buffUntil ? 1.2 : 1;
  const maxHp = Math.round(120 + char.level * 22 + g('vit') * 14 + ((char.job === 'swordsman' || char.job === 'swordman') ? char.level * 8 : 0));
  const maxSp = Math.round(50 + char.level * 7 + g('int') * 9);
  const atk = Math.round((12 + g('str') * 2.2 + g('dex') * 0.6 + char.level * 1.5 + itemAtk(weapon)) * buffMul);
  const matk = Math.round((12 + g('int') * 2.8 + char.level * 1.5 + itemAtk(weapon) * 0.6) * buffMul);
  const def = Math.round((g('vit') * 0.7 + itemDef(armor) + itemDef(weapon) * 0.2) * buffMul);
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
  const { ok, status, data } = await apiFetch('/api/save', { headers: { Authorization: 'Bearer ' + token } }, onSlow);
  if (status === 401) throw new Error('登入已過期，請重新登入');
  if (!ok) throw new Error((data && data.error) || '讀取存檔失敗');
  save = normalizeSave(data ? data.save : null);
}

/* ---------------- 紙娃娃繪製 ---------------- */
/* 以 (x,y) 為腳底中心，s 為縮放（1 ≈ 64px 高） */
function drawCharacter(ctx, x, y, s, opts) {
  const o = Object.assign({ hairStyle: 0, hairColor: HAIR_COLORS[1], job: 'novice', facing: 1, walk: 0, secondJob: false }, opts || {});
  const f = o.facing >= 0 ? 1 : -1;
  const bob = Math.abs(Math.sin(o.walk)) * 3 * s;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(f * s, s);
  // 影子
  ctx.fillStyle = 'rgba(0,0,0,.25)';
  ctx.beginPath(); ctx.ellipse(0, 2, 16, 5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.translate(0, -bob);
  const legSwing = Math.sin(o.walk) * 7;
  // 腿
  ctx.strokeStyle = '#4a3a5a'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-5, -22); ctx.lineTo(-5 + legSwing, -2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(5, -22); ctx.lineTo(5 - legSwing, -2); ctx.stroke();
  // 鞋
  ctx.fillStyle = '#5a3a22';
  ctx.beginPath(); ctx.ellipse(-5 + legSwing + 2, -2, 6, 3.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(5 - legSwing + 2, -2, 6, 3.5, 0, 0, Math.PI * 2); ctx.fill();
  // 身體（職業配色上衣）
  const body = jobColor(o.job);
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(-12, -24); ctx.lineTo(-10, -46); ctx.quadraticCurveTo(0, -52, 10, -46);
  ctx.lineTo(12, -24); ctx.quadraticCurveTo(0, -19, -12, -24); ctx.fill();
  // 腰帶與領口
  ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.fillRect(-11, -28, 22, 4);
  ctx.fillStyle = o.secondJob ? '#ffd97a' : 'rgba(255,255,255,.75)';
  ctx.beginPath(); ctx.moveTo(-5, -48); ctx.lineTo(5, -48); ctx.lineTo(0, -40); ctx.fill();
  if (o.secondJob) { ctx.fillStyle = '#ffd97a'; ctx.fillRect(-11, -46, 22, 3); }
  // 手臂
  ctx.strokeStyle = body; ctx.lineWidth = 6.5;
  ctx.beginPath(); ctx.moveTo(-10, -44); ctx.lineTo(-15, -30 + legSwing * 0.5); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(10, -44); ctx.lineTo(16, -32 - legSwing * 0.5); ctx.stroke();
  ctx.fillStyle = '#ffd9b3';
  ctx.beginPath(); ctx.arc(-15, -29 + legSwing * 0.5, 3.6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(16, -31 - legSwing * 0.5, 3.6, 0, Math.PI * 2); ctx.fill();
  // 武器（依職業）
  drawWeapon(ctx, o.job);
  // 頭
  ctx.fillStyle = '#ffd9b3';
  ctx.beginPath(); ctx.arc(0, -60, 13, 0, Math.PI * 2); ctx.fill();
  // 眼睛與嘴
  ctx.fillStyle = '#2b2118';
  ctx.beginPath(); ctx.arc(4.5, -60, 1.7, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(-3.5, -60, 1.7, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#a86a4a'; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.arc(0.5, -54, 3, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  ctx.fillStyle = 'rgba(240,140,140,.5)';
  ctx.beginPath(); ctx.ellipse(8, -55, 3, 2, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(-8, -55, 3, 2, 0, 0, Math.PI * 2); ctx.fill();
  // 髮型
  drawHair(ctx, o.hairStyle | 0, o.hairColor);
  ctx.restore();
}
function drawWeapon(ctx, job) {
  ctx.save(); ctx.translate(17, -32); ctx.rotate(0.5);
  if (job === 'swordsman' || job === 'swordman') {
    ctx.strokeStyle = '#cfd8e6'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(4, -26); ctx.stroke();
    ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-4, -4); ctx.lineTo(5, -2); ctx.stroke();
  } else if (job === 'mage' || job === 'acolyte') {
    ctx.strokeStyle = '#7a4a22'; ctx.lineWidth = 3.5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 6); ctx.lineTo(2, -26); ctx.stroke();
    ctx.fillStyle = job === 'mage' ? '#9a6bff' : '#ffe27a';
    ctx.beginPath(); ctx.arc(2, -30, 5.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.8)';
    ctx.beginPath(); ctx.arc(0.5, -32, 2, 0, Math.PI * 2); ctx.fill();
  } else if (job === 'archer') {
    ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(2, -10, 16, -Math.PI * 0.62, Math.PI * 0.62); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(2 + 16 * Math.cos(-Math.PI * 0.62), -10 + 16 * Math.sin(-Math.PI * 0.62));
    ctx.lineTo(2 + 16 * Math.cos(Math.PI * 0.62), -10 + 16 * Math.sin(Math.PI * 0.62)); ctx.stroke();
  } else if (job === 'thief') {
    ctx.strokeStyle = '#cfd8e6'; ctx.lineWidth = 3.5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(7, -14); ctx.stroke();
  } else if (job === 'merchant') {
    ctx.fillStyle = '#c98f3d';
    ctx.beginPath(); ctx.ellipse(3, -8, 8, 10, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffd97a'; ctx.font = 'bold 10px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('$', 3, -4);
  }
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
function drawMonster(ctx, x, y, def, t, hurtFlash) {
  const size = def.size || 26;
  const s = size / 26;
  const hop = def.shape === 'blob' || def.shape === 'fly' ? Math.abs(Math.sin(t / 280 + x * 0.05)) * 5 : Math.sin(t / 350 + x * 0.03) * 1.6;
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = 'rgba(0,0,0,.25)';
  ctx.beginPath(); ctx.ellipse(0, 3, size * 0.75, size * 0.24, 0, 0, Math.PI * 2); ctx.fill();
  ctx.translate(0, -hop); ctx.scale(s, s);
  const col = hurtFlash ? '#ffffff' : (def.color || '#9a9a9a');
  ctx.fillStyle = col; ctx.strokeStyle = col; ctx.lineCap = 'round';
  const shape = { bird: 'fly', insect: 'fly', tree: 'plant', golem: 'biped', humanoid: 'biped', mushroom: 'blob', spider: 'beast' }[def.shape] || def.shape || 'blob';
  if (shape === 'blob') {
    const sq = 1 + Math.sin(t / 200 + x) * 0.06;
    ctx.beginPath(); ctx.ellipse(0, -14, 19 * sq, 15 / sq, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.45)';
    ctx.beginPath(); ctx.ellipse(-7, -22, 6, 4, -0.5, 0, Math.PI * 2); ctx.fill();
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
    ctx.beginPath(); ctx.arc(0, -62, 12, 0, Math.PI * 2); ctx.fill();
    if (def.boss || def.elite) {
      ctx.fillStyle = '#ffd97a';
      ctx.beginPath(); ctx.moveTo(-9, -70); ctx.lineTo(-9, -80); ctx.lineTo(-4, -73); ctx.lineTo(0, -82);
      ctx.lineTo(4, -73); ctx.lineTo(9, -80); ctx.lineTo(9, -70); ctx.fill();
    }
  }
  // 眼睛（主動怪紅眼）
  ctx.fillStyle = def.aggressive ? '#ff2b2b' : '#22262e';
  const ey = shape === 'blob' ? -16 : shape === 'fly' ? -22 : shape === 'beast' ? -30 : shape === 'plant' ? -44 : shape === 'dragon' ? -56 : -63;
  const ex = shape === 'beast' ? 23 : 5;
  ctx.beginPath(); ctx.arc(ex - 5, ey, 2.1, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(ex + 5, ey, 2.1, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

/* ---------------- 畫面切換 ---------------- */
function showScreen(id) {
  ['authScreen', 'selectScreen', 'gameScreen'].forEach((s) => $(s).classList.toggle('hidden', s !== id));
  inGame = id === 'gameScreen';
  if (inGame) resizeCanvas();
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
    save = normalizeSave(null);
    $('selectStatus').textContent = '⚠️ 存檔讀取失敗，先以本機新存檔顯示：' + e.message;
  }
  $('selectUser').textContent = '👤 ' + username;
  showScreen('selectScreen');
  renderSlots();
}
function logout() {
  token = ''; username = ''; save = null; char = null;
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
  party = null; renderPartyFrames(); hidePartyInvite();
  $('autoBtn').classList.remove('on');
  showScreen('gameScreen');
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
$('offlineOk').addEventListener('click', () => $('offlineModal').classList.add('hidden'));

let toastTimer = null;
function toast(text) {
  const el = $('toast');
  el.textContent = text; el.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add('hidden'), 2600);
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
    if (!silent) systemChat('🎉 Job 等級提升至 ' + char.jobLevel + '！');
    if (char.job === 'novice' && char.jobLevel >= 10) toast('Job Lv.10！到「角色」面板轉職吧');
    if (!char.secondJob && char.job !== 'novice' && char.jobLevel >= 20) toast('Job Lv.20！可進行二轉');
  }
  calcDerived();
  if (leveled) {
    char.hp = derived.maxHp; char.sp = derived.maxSp;
    addFloater(char.x, char.y - 95, 'LEVEL UP! Lv.' + char.level, '#ffd97a', 24);
    systemChat('🎉 升級！現在是 Lv.' + char.level + '，獲得 3 點屬性點數。');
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
    let next = null;
    if (oldTarget && char) {
      let bestD = Infinity;
      monsters.filter((m) => m.defId === oldTarget.defId && m.map === char.map && m.hp > 0).forEach((m) => {
        const d = Math.hypot(m.x - char.x, m.y - char.y);
        if (d < bestD) { bestD = d; next = m; }
      });
    }
    targetMonsterId = next ? next.id : null;
    if (manualTargetId && manualTargetId !== targetMonsterId) manualTargetId = targetMonsterId;
  }
}
function handleWs(msg) {
  switch (msg.type) {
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
      if (m) m.hurtAt = performance.now(); // 與 drawWorld 的 rAF 時鐘一致
      break;
    }
    case 'reward': onReward(msg.exp || 0, msg.zeny || 0, msg.item || null, msg.monsterName || '', !!msg.partyShare);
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
    if (shop && shop.type !== 'potion') return { uid: uid(), name: shop.name, type: shop.type, atk: shop.atk || 0, def: shop.def || 0, refine: 0, card: null };
    if (/卡/.test(item)) return { uid: uid(), name: item, type: 'card', atk: randi(3, 10), def: randi(0, 5), refine: 0, card: null };
    if (/藥水|葡萄汁/.test(item)) return { potion: potionKind(item) };
    return { uid: uid(), name: item, type: 'misc', atk: 0, def: 0, refine: 0, card: null };
  }
  if (typeof item === 'object') {
    if (item.type === 'potion' || /藥水/.test(item.name || '')) {
      return { potion: potionKind((item.name || '') + (item.id || ''), item.healPct, item.spPct) };
    }
    return {
      uid: item.uid || uid(), name: item.name || '未知物品',
      type: item.type || (/卡/.test(item.name || '') ? 'card' : 'misc'),
      atk: item.atk || 0, def: item.def || 0, refine: item.refine || 0, card: item.card || null
    };
  }
  return null;
}
function onReward(exp, zeny, item, monsterName, partyShare) {
  if (!char) return;
  if (!partyShare) char.kills = (char.kills || 0) + 1;
  char.zeny += zeny;
  if (exp > 0) addFloater(char.x, char.y - 88, (partyShare ? '🤝 +' : '+') + exp + ' EXP', partyShare ? '#7be495' : '#ffe27a', 16);
  if (zeny > 0) addFloater(char.x, char.y - 70, '+' + zeny + ' Zeny', '#ffd97a', 14);
  gainExp(exp);
  const it = normalizeItem(item);
  if (it && it.potion) { char.potions[it.potion]++; systemChat('🎁 獲得藥水 ×1'); }
  else if (it) { char.inventory.push(it); systemChat('🎁 獲得物品：' + it.name); toast('獲得 ' + it.name + '！'); }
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
  if (targetMonsterId && !monsters.some((m) => m.id === targetMonsterId && m.hp > 0)) targetMonsterId = null;
  updateHud(); buildHotbar(); scheduleSave();
  if (!$('panelModal').classList.contains('hidden') && panelTab === 'quest') renderPanel();
}
function onDamage(amount, monsterName) {
  if (!char || char.hp <= 0) return;
  const reduced = Math.max(1, Math.round(amount * 100 / (100 + derived.def * 2.2)));
  char.hp -= reduced;
  addFloater(char.x + rand(-10, 10), char.y - 82, '-' + reduced, '#ff6b6b', 19);
  if (char.hp <= 0) {
    char.hp = 0;
    autoBattle = false; autoMoveSuppress = false; targetMonsterId = null; manualTargetId = null; moveTarget = null;
    $('autoBtn').classList.remove('on');
    toast('你被' + monsterName + '擊倒了…回到小鎮復活');
    systemChat('💀 你被' + monsterName + '擊倒，回到' + mapDef('town').name + '復活。');
    setTimeout(() => {
      char.map = 'town'; char.x = 800; char.y = 650;
      calcDerived(); char.hp = derived.maxHp; char.sp = derived.maxSp;
      targetMonsterId = null; manualTargetId = null; moveTarget = null; autoBattle = false; autoMoveSuppress = false;
      $('autoBtn').classList.remove('on');
      if (localMode) spawnLocalMonsters();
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
  if (chatChannel === 'party' && !party) { toast('你還沒有隊伍，先邀請朋友組隊吧！'); return; }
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
  dpr = Math.min(window.devicePixelRatio || 1, 2);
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
  // 地面棋盤格
  const tile = 100;
  for (let gx = Math.floor(camera.x / tile) * tile; gx < camera.x + viewW + tile; gx += tile) {
    for (let gy = Math.floor(camera.y / tile) * tile; gy < camera.y + viewH + tile; gy += tile) {
      if (((gx / tile) + (gy / tile)) % 2 === 0) { ctx.fillStyle = theme.ground; ctx.fillRect(gx, gy, tile, tile); }
    }
  }
  // 中央道路
  ctx.fillStyle = theme.path;
  ctx.globalAlpha = 0.55;
  ctx.fillRect(0, WORLD().height / 2 - 45, WORLD().width, 90);
  ctx.fillRect(WORLD().width / 2 - 45, 0, 90, WORLD().height);
  ctx.globalAlpha = 1;
  // 世界邊界
  ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, WORLD().width - 6, WORLD().height - 6);
  // 裝飾
  decorations(char.map).forEach((d) => {
    if (d.x < camera.x - 80 || d.x > camera.x + viewW + 80 || d.y < camera.y - 80 || d.y > camera.y + viewH + 80) return;
    drawDeco(d, themeKey(mapDef(char.map)), theme, now);
  });
  if (themeKey(mapDef(char.map)) === 'town') drawTown(now);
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
  drawMinimap();
}
function drawDeco(d, themeName, theme, now) {
  ctx.save(); ctx.translate(d.x, d.y);
  if (themeName === 'forest' || (themeName === 'plains' && d.kind === 0)) {
    // 樹
    ctx.fillStyle = '#6a4a2b'; ctx.fillRect(-4, -16, 8, 18);
    ctx.fillStyle = themeName === 'forest' ? '#2e5c34' : '#4d9440';
    ctx.beginPath(); ctx.arc(0, -34, 22 + d.r * 10, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(-14, -22, 14, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(14, -22, 14, 0, Math.PI * 2); ctx.fill();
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
      ctx.strokeStyle = '#4a4238'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -42); ctx.stroke();
      ctx.fillStyle = '#ffe9a0'; ctx.beginPath(); ctx.arc(0, -47, 6, 0, Math.PI * 2); ctx.fill();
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
function drawTown(now) {
  const houses = [
    { x: 330, y: 380, c: '#b03a2e', label: '道具店' }, { x: 1270, y: 380, c: '#3a6fd8', label: '武器店' },
    { x: 330, y: 820, c: '#3f8a4d', label: '旅館' }, { x: 1270, y: 820, c: '#7a4fd0', label: '倉庫' },
    { x: 800, y: 300, c: '#c98f3d', label: '冒險者公會' }
  ];
  houses.forEach((h) => {
    ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.beginPath(); ctx.ellipse(h.x, h.y + 62, 95, 16, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f2e6cc'; ctx.fillRect(h.x - 80, h.y - 30, 160, 92);
    ctx.fillStyle = h.c;
    ctx.beginPath(); ctx.moveTo(h.x - 95, h.y - 28); ctx.lineTo(h.x, h.y - 92); ctx.lineTo(h.x + 95, h.y - 28); ctx.fill();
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
  ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(x - w / 2, y, w, 6);
  ctx.fillStyle = color; ctx.fillRect(x - w / 2 + 1, y + 1, (w - 2) * clamp(pct, 0, 1), 4);
}
function drawMonsterEntity(m, now) {
  const def = monsterDef(m.defId) || { name: m.defId, level: '?', color: '#999', size: 26, shape: 'blob' };
  if (m.id === targetMonsterId) {
    ctx.strokeStyle = 'rgba(255,80,80,.9)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(m.x, m.y + 3, (def.size || 26) * 1.05, (def.size || 26) * 0.38, 0, 0, Math.PI * 2); ctx.stroke();
  }
  drawMonster(ctx, m.x, m.y, def, now, m.hurtAt && now - m.hurtAt < 130);
  const topY = m.y - (def.size || 26) * 2.15 - 16;
  const label = (def.boss ? '👑MVP ' : def.elite ? '⭐精英 ' : '') + def.name + ' Lv.' + def.level;
  nameTag(m.x, topY, label, def.boss ? '#ffd93d' : def.aggressive ? '#ff7b7b' : '#ffffff');
  hpBar(m.x, topY + 6, Math.max(46, (def.size || 26) * 1.7), m.maxHp ? m.hp / m.maxHp : 1, def.boss ? '#ffb02e' : '#e83a3a');
}
function drawPlayerEntity(p, now, isMe) {
  const walk = isMe && moving ? walkPhase : 0;
  drawCharacter(ctx, p.x, p.y, 1, {
    hairStyle: p.hairStyle || 0, hairColor: p.hairColor || HAIR_COLORS[1],
    job: p.job || 'novice', facing: isMe ? facing : 1, walk, secondJob: !!p.secondJob
  });
  nameTag(p.x, p.y - 92, (isMe ? '▼ ' : '') + p.name,
    isMe ? '#ffe27a' : (isPartyMember(p.id) ? '#7be495' : '#6db3ff'),
    'Lv.' + (p.level || 1) + ' ' + jobName({ job: p.job, secondJob: p.secondJob }));
  if (p.maxHp) hpBar(p.x, p.y - 76, 48, p.hp / p.maxHp, '#3fae4d');
  const b = bubbles[p.name];
  if (b && Date.now() < b.until) drawBubble(p.x, p.y - 112, b.text);
}
function drawNpc(n, now) {
  drawCharacter(ctx, n.x, n.y, 1, { hairStyle: n.hairStyle, hairColor: n.hairColor, job: n.job, walk: Math.sin(now / 900 + n.x) * 0.4 });
  nameTag(n.x, n.y - 92, n.name, '#a8e6a1', 'NPC');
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
  floaters.push({ x, y, text, color: color || '#fff', size: size || 18, at: performance.now() });
  if (floaters.length > 40) floaters.shift();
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
  $('autoBtn').classList.toggle('on', autoBattle);
  autoStandbyAt = 0;
  if (autoBattle) {
    moveTarget = null; autoMoveSuppress = false;
    const wanted = (char && char.settings.targetMonsters) || [];
    const names = wanted.map((id) => { const d = monsterDef(id); return d ? d.name : id; });
    toast(names.length ? '🤖 自動戰鬥開啟：只打「' + names.join('、') + '」' : '🤖 自動戰鬥開啟');
  } else {
    targetMonsterId = null; manualTargetId = null; autoMoveSuppress = false;
    toast('自動戰鬥關閉');
  }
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
  if ((char.potions[kind] || 0) <= 0) { if (manual) toast('沒有這種藥水了，去商店買吧'); return false; }
  if (kind === 'blue') {
    if (char.sp >= derived.maxSp) { if (manual) toast('SP 已滿'); return false; }
    char.sp = clamp(char.sp + derived.maxSp * 0.5, 0, derived.maxSp);
    addFloater(char.x, char.y - 88, '+SP', '#6db3ff', 16);
  } else {
    if (char.hp >= derived.maxHp) { if (manual) toast('HP 已滿'); return false; }
    const pct = kind === 'orange' ? 0.6 : 0.3;
    const heal = Math.round(derived.maxHp * pct);
    char.hp = clamp(char.hp + heal, 0, derived.maxHp);
    addFloater(char.x, char.y - 88, '+' + heal, '#7be495', 18);
  }
  char.potions[kind]--;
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
  if (now < (skillCooldowns[skill.id] || 0)) { if (manual) toast(skill.name + ' 冷卻中'); return false; }
  if (char.sp < skill.sp) { if (manual) toast('SP 不足'); return false; }
  if (isMoneySkill(skill) && char.zeny < (skill.zenyCost || 0)) { if (manual) toast('Zeny 不足，無法使用金錢攻擊'); return false; }
  if (skill.type === 'heal') {
    if (char.hp >= derived.maxHp * 0.98) { if (manual) toast('HP 已滿'); return false; }
    const heal = Math.round(derived.maxHp * (char.job === 'acolyte' ? 0.45 : 0.22) + derived.matk * 1.2);
    char.hp = clamp(char.hp + heal, 0, derived.maxHp);
    addFloater(char.x, char.y - 92, '💚 +' + heal, '#7be495', 20);
  } else if (skill.type === 'buff') {
    buffUntil = now + 30000;
    calcDerived();
    addFloater(char.x, char.y - 92, '🌟 ' + skill.name + '!', '#ffe27a', 19);
    systemChat('🌟 施放' + skill.name + '，30 秒內攻擊與防禦提升 20%。');
    sendJoin(true);
  } else { /* attack / aoe */
    const target = currentTarget() || nearestMonster(derived.range + 160);
    if (!target) { if (manual) toast('附近沒有目標，先點選一隻怪物'); return false; }
    targetMonsterId = target.id;
    const dist = Math.hypot(target.x - char.x, target.y - char.y);
    const range = skill.range || derived.range;
    if (dist > range + 30) { if (manual) toast('距離太遠，走近一點'); if (!autoBattle) moveTarget = { x: target.x, y: target.y }; return false; }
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
  victims.forEach((v) => {
    v.hp -= dmg; v.hurtAt = performance.now();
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
  if (def.boss || def.elite) return false;
  if (def.level > char.level + 4) return false;
  return true;
}
function autoPickTarget() {
  const wanted = char.settings.targetMonsters || [];
  let best = null, bestScore = Infinity;
  monsters.forEach((m) => {
    if (!autoTargetValid(m)) return;
    const def = monsterDef(m.defId);
    const d = Math.hypot(m.x - char.x, m.y - char.y);
    // 評分選怪（越低越好）：距離為主，等級差懲罰，避免跑去打過高等級怪；
    // 等級太低經驗差也略扣分；殘血的怪優先收尾。
    let score = d + (m.hp / Math.max(1, m.maxHp)) * 30;
    if (!wanted.length) {
      const diff = def.level - char.level;
      if (diff > 0) score += diff * 160;
      else if (diff < -6) score += (-diff - 6) * 30;
    }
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
    if (t) { targetMonsterId = t.id; autoStandbyAt = 0; updateHud(); }
    else if (now - autoStandbyAt > 15000) {
      autoStandbyAt = now;
      const wanted = char.settings.targetMonsters || [];
      if (themeKey(mapDef(char.map)) === 'town') systemChat('🤖 自動戰鬥待命：小鎮沒有怪物，傳送到野外地圖就會開始打怪。');
      else if (wanted.length) {
        const names = wanted.map((id) => { const d = monsterDef(id); return d ? d.name : id; }).join('、');
        systemChat('🤖 自動戰鬥待命：目前地圖沒有指定怪物「' + names + '」，不會改打其他怪。');
      } else systemChat('🤖 自動戰鬥待命：附近沒有適合的怪物（避開 MVP/精英與等級過高者）。');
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

/* ---------------- 系統面板 ---------------- */
const PANELS = [
  ['character', '🧑 角色'], ['bag', '🎒 背包'], ['shop', '🛒 商店'], ['refine', '🔨 精煉'],
  ['card', '🃏 卡片'], ['quest', '📜 任務'], ['warehouse', '🏦 倉庫'], ['map', '🗺️ 地圖'],
  ['party', '🤝 隊伍'], ['online', '👥 在線'], ['settings', '⚙️ 設定']
];
let whTab = 'personal';
function openPanel(tab) {
  if (!char) return;
  panelTab = tab === 'more' ? 'settings' : tab;
  $('panelModal').classList.remove('hidden');
  renderPanel();
}
function closePanel() { $('panelModal').classList.add('hidden'); }
$('panelClose').addEventListener('click', closePanel);
$('panelModal').addEventListener('click', (ev) => { if (ev.target === $('panelModal')) closePanel(); });
document.querySelectorAll('#sideMenu button').forEach((b) =>
  b.addEventListener('click', () => openPanel(b.dataset.panel)));

function renderPanel() {
  if (!char) return;
  calcDerived();
  const found = PANELS.find(([id]) => id === panelTab);
  $('panelTitle').textContent = found ? found[1] : '面板';
  $('panelTabs').innerHTML = PANELS.map(([id, label]) =>
    '<button data-tab="' + id + '" class="' + (id === panelTab ? 'sel' : '') + '">' + label + '</button>').join('');
  $('panelTabs').querySelectorAll('[data-tab]').forEach((b) =>
    b.addEventListener('click', () => { panelTab = b.dataset.tab; renderPanel(); }));
  const body = $('panelBody');
  const renderers = {
    character: panelCharacter, bag: panelBag, shop: panelShop, refine: panelRefine,
    card: panelCard, quest: panelQuest, warehouse: panelWarehouse, map: panelMap,
    party: panelParty, online: panelOnline, settings: panelSettings
  };
  body.innerHTML = (renderers[panelTab] || panelCharacter)();
  bindPanelEvents(body);
}
function itemLabel(it) {
  const parts = [];
  if (it.atk) parts.push('ATK +' + it.atk);
  if (it.def) parts.push('DEF +' + it.def);
  if (it.card) parts.push('🃏 ' + it.card.name + (it.card.atk ? ' ATK+' + it.card.atk : '') + (it.card.def ? ' DEF+' + it.card.def : ''));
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
  let html = '<h3 class="section-title">裝備中</h3>';
  [['weapon', '⚔️ 武器'], ['armor', '🛡️ 防具']].forEach(([slot, label]) => {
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
  if (!char.inventory.length) html += '<p class="muted">背包是空的。去商店買裝備，或打怪掉寶！</p>';
  char.inventory.forEach((it) => {
    const equipped = char.equipped.weapon === it.uid || char.equipped.armor === it.uid;
    html += '<div class="list-row"><div class="grow"><b>' + esc(itemName(it)) + '</b>' +
      '<span class="tag">' + ({ weapon: '武器', armor: '防具', card: '卡片', misc: '雜物' }[it.type] || it.type) + '</span>' +
      (equipped ? '<span class="tag gold">裝備中</span>' : '') +
      '<div class="sub">' + esc(itemLabel(it)) + '　售價 ' + fmt(sellPrice(it)) + ' Zeny</div></div>';
    if ((it.type === 'weapon' || it.type === 'armor') && !equipped)
      html += '<button class="btn primary" data-action="equip" data-uid="' + it.uid + '">裝備</button>';
    if (!equipped) html += '<button class="btn" data-action="sell" data-uid="' + it.uid + '">賣出</button>';
    html += '</div>';
  });
  return html;
}
function sellPrice(it) {
  const shop = DATA.shop.find((s) => s.name === it.name);
  const base = shop ? shop.price * 0.4 : (it.type === 'card' ? 800 : 60);
  return Math.round(base * (1 + (it.refine || 0) * 0.35));
}

function panelShop() {
  let html = '<p>💰 持有 Zeny：<b>' + fmt(char.zeny) + '</b>　<span class="muted">在任何地圖都能遠端購物（冒險者公會宅配）</span></p>';
  DATA.shop.forEach((s) => {
    const desc = s.type === 'potion'
      ? (s.healPct ? '回復 ' + s.healPct + '% HP' : '回復 ' + (s.spPct || 50) + '% SP')
      : (s.atk ? 'ATK +' + s.atk : '') + (s.def ? 'DEF +' + s.def : '');
    html += '<div class="list-row"><div class="grow"><b>' +
      (s.type === 'potion' ? '🧪' : s.type === 'weapon' ? '⚔️' : '🛡️') + ' ' + esc(s.name) + '</b>' +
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
  const gear = char.inventory.filter((i) => i.type === 'weapon' || i.type === 'armor');
  if (!gear.length) html += '<p class="muted">沒有可精煉的裝備，先去商店買武器或防具。</p>';
  gear.forEach((it) => {
    const maxed = (it.refine || 0) >= 10;
    html += '<div class="list-row"><div class="grow"><b>' + esc(itemName(it)) + '</b>' +
      '<div class="sub">' + esc(itemLabel(it)) + (maxed ? '　已達最高精煉' :
        '　成功率 ' + Math.min(98, refineRate(it) + (char.job === 'merchant' ? 10 : 0)) + '%　費用 ' + fmt(refineCost(it)) + ' Zeny') + '</div></div>' +
      '<button class="btn primary" data-action="refine" data-uid="' + it.uid + '"' +
      (maxed || char.zeny < refineCost(it) ? ' disabled' : '') + '>🔨 精煉</button></div>';
  });
  return html;
}

function panelCard() {
  let html = '<p class="muted">打怪有機會掉落卡片，鑲嵌到裝備中可獲得額外攻防加成。每件裝備可鑲嵌 1 張，換卡時舊卡會回到背包。</p>';
  html += '<h3 class="section-title">裝備鑲嵌狀態</h3>';
  [['weapon', '⚔️ 武器'], ['armor', '🛡️ 防具']].forEach(([slot, label]) => {
    const it = equippedItem(slot);
    html += '<div class="list-row"><div class="grow"><b>' + label + '：</b>' +
      (it ? esc(itemName(it)) + '<div class="sub">' + (it.card ? '🃏 ' + esc(it.card.name) + '（' + esc(itemLabel({ atk: it.card.atk, def: it.card.def })) + '）' : '尚未鑲嵌卡片') + '</div>'
          : '<span class="muted">未裝備（先到背包裝備）</span>') + '</div>' +
      (it && it.card ? '<button class="btn" data-action="removecard" data-slot="' + slot + '">取下卡片</button>' : '') + '</div>';
  });
  html += '<h3 class="section-title">持有的卡片</h3>';
  const cards = char.inventory.filter((i) => i.type === 'card');
  if (!cards.length) html += '<p class="muted">還沒有卡片，多打怪碰碰運氣！</p>';
  cards.forEach((c) => {
    html += '<div class="list-row"><div class="grow"><b>🃏 ' + esc(c.name) + '</b>' +
      '<div class="sub">' + esc(itemLabel(c)) + '</div></div>' +
      '<button class="btn primary" data-action="embed" data-uid="' + c.uid + '" data-slot="weapon">鑲嵌武器</button>' +
      '<button class="btn" data-action="embed" data-uid="' + c.uid + '" data-slot="armor">鑲嵌防具</button></div>';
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
  let html = '<h3 class="section-title">📜 討伐委託</h3>';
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
  html += '<h3 class="section-title">倉庫物品（' + wh.items.length + '/' + cap + '）</h3>';
  if (!wh.items.length) html += '<p class="muted">倉庫是空的。</p>';
  wh.items.forEach((it, idx) => {
    html += '<div class="list-row"><div class="grow"><b>' + esc(itemName(it)) + '</b>' +
      '<div class="sub">' + esc(itemLabel(it)) + '</div></div>' +
      '<button class="btn primary" data-action="wh-out" data-i="' + idx + '">取出</button></div>';
  });
  html += '<h3 class="section-title">背包物品（點存入放進倉庫）</h3>';
  const movable = char.inventory.filter((i) => char.equipped.weapon !== i.uid && char.equipped.armor !== i.uid);
  if (!movable.length) html += '<p class="muted">背包沒有可存入的物品（裝備中的不算）。</p>';
  movable.forEach((it) => {
    html += '<div class="list-row"><div class="grow"><b>' + esc(itemName(it)) + '</b>' +
      '<div class="sub">' + esc(itemLabel(it)) + '</div></div>' +
      '<button class="btn" data-action="wh-in" data-uid="' + it.uid + '">存入</button></div>';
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
  let html = '<h3 class="section-title">🧪 自動喝藥</h3>';
  html += '<div class="switch-row"><span>HP ≤ <b id="hpPctLabel">' + s.autoHpPct + '%</b> 自動喝紅水（沒紅水喝橙水）</span></div>' +
    '<input type="range" id="setHpPct" min="10" max="95" step="5" value="' + s.autoHpPct + '">';
  html += '<div class="switch-row"><span>自動喝藍水</span><input type="checkbox" id="setAutoBlue"' + (s.autoBlue !== false ? ' checked' : '') + '></div>' +
    '<div class="switch-row"><span>SP ≤ <b id="spPctLabel">' + s.autoSpPct + '%</b> 自動喝藍水</span></div>' +
    '<input type="range" id="setSpPct" min="5" max="90" step="5" value="' + s.autoSpPct + '">';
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
  char.x = WORLD().width / 2; char.y = WORLD().height / 2 + 120;
  targetMonsterId = null; manualTargetId = null; moveTarget = null; autoMoveSuppress = false; autoStandbyAt = 0;
  if (localMode) spawnLocalMonsters();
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
      if (char.job !== 'novice' || char.jobLevel < 10) break;
      char.job = d.job; char.jobLevel = 1; char.jobExp = 0;
      calcDerived(); char.hp = derived.maxHp; char.sp = derived.maxSp;
      toast('🎉 轉職成為' + jobName(char) + '！');
      systemChat('🎉 恭喜轉職成為' + jobName(char) + '！技能已加入快捷列。');
      buildHotbar(); sendJoin(true);
      break;
    }
    case 'secondjob':
      if (!char.secondJob && char.jobLevel >= 20) {
        char.secondJob = true; calcDerived();
        char.hp = derived.maxHp; char.sp = derived.maxSp;
        toast('✨ 二轉完成：' + jobName(char) + '！');
        systemChat('✨ 二轉完成，成為' + jobName(char) + '！');
        sendJoin(true);
      }
      break;
    case 'hair': char.hairStyle = +d.i; sendJoin(true); break;
    case 'haircolor': char.hairColor = d.c; sendJoin(true); break;
    case 'equip': {
      const it = findItem(d.uid);
      if (it && (it.type === 'weapon' || it.type === 'armor')) {
        char.equipped[it.type] = it.uid; calcDerived(); sendJoin(true);
        toast('裝備了' + itemName(it));
      }
      break;
    }
    case 'unequip': char.equipped[d.slot] = null; calcDerived(); sendJoin(true); break;
    case 'sell': {
      const it = findItem(d.uid);
      if (it && confirm('賣出「' + itemName(it) + '」換取 ' + fmt(sellPrice(it)) + ' Zeny？')) {
        char.zeny += sellPrice(it);
        char.inventory = char.inventory.filter((i) => i.uid !== d.uid);
      }
      break;
    }
    case 'potion': usePotion(d.k, true); break;
    case 'buy': {
      const s = DATA.shop.find((x) => x.id === d.id);
      if (!s || char.zeny < s.price) break;
      char.zeny -= s.price;
      if (s.type === 'potion') {
        const kind = potionKind(s.id + s.name, s.healPct, s.spPct);
        char.potions[kind]++;
        toast('買了' + s.name + '（持有 ×' + char.potions[kind] + '）');
      } else {
        char.inventory.push({ uid: uid(), name: s.name, type: s.type, atk: s.atk || 0, def: s.def || 0, refine: 0, card: null });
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
        toast('🔨 精煉成功！' + itemName(it));
        systemChat('🔨 精煉成功：' + itemName(it));
      } else {
        it.refine = Math.max(0, (it.refine || 0) - 1);
        toast('💥 精煉失敗，降為 +' + it.refine);
        systemChat('💥 精煉失敗：' + itemName(it));
      }
      calcDerived(); sendJoin(true);
      break;
    }
    case 'embed': {
      const card = findItem(d.uid);
      const gear = equippedItem(d.slot);
      if (!card || card.type !== 'card') break;
      if (!gear) { toast('先裝備' + (d.slot === 'weapon' ? '武器' : '防具') + '再鑲嵌'); break; }
      if (gear.card) char.inventory.push({ uid: uid(), name: gear.card.name, type: 'card', atk: gear.card.atk || 0, def: gear.card.def || 0, refine: 0, card: null });
      gear.card = { name: card.name, atk: card.atk || 0, def: card.def || 0 };
      char.inventory = char.inventory.filter((i) => i.uid !== d.uid);
      calcDerived(); sendJoin(true);
      toast('🃏 已將' + card.name + '鑲嵌到' + gear.name);
      break;
    }
    case 'removecard': {
      const gear = equippedItem(d.slot);
      if (gear && gear.card) {
        char.inventory.push({ uid: uid(), name: gear.card.name, type: 'card', atk: gear.card.atk || 0, def: gear.card.def || 0, refine: 0, card: null });
        gear.card = null; calcDerived(); sendJoin(true);
      }
      break;
    }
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
      toast('🎁 委託獎勵：EXP +' + fmt(r.exp) + '、Zeny +' + fmt(r.zeny) + '、橙水 +1');
      break;
    }
    case 'chain-claim': {
      const cp = chainProgress();
      if (!cp || !cp.done) break;
      char.zeny += cp.step.zeny;
      char.chainStep++; char.chainCount = 0;
      gainExp(cp.step.exp);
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
  if (!$('panelModal').classList.contains('hidden')) renderPanel();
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
