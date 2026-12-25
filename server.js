'use strict';

/**
 * 《艾爾蘭物語》公開線上版伺服器（原創實作）。
 *
 * 單一 Node 服務同時提供：
 *   - 靜態檔案 public/（SPA fallback 到 index.html）
 *   - HTTP API：帳號註冊/登入、存檔讀寫、健康檢查、遊戲資料
 *   - WebSocket（/ws）：多人 presence、伺服器權威怪物、世界聊天
 *
 * 資料庫：有 DATABASE_URL 時使用 Postgres（Neon），
 *         否則使用本機 JSON 檔（DATA_FILE 或 data/db.json）fallback。
 */

const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { WebSocketServer, WebSocket } = require('ws');
const data = require('./data');

const PORT = Number(process.env.PORT) || 3000;
const PUBLIC_DIR = __dirname; // 扁平版：前端檔案與 server.js 同層，方便網頁上傳
const PUBLIC_FILES = new Set(['/index.html', '/app.js', '/style.css', '/bgm.mp3']);
let BGM_BUFFER = null;
try { BGM_BUFFER = Buffer.from(fs.readFileSync(path.join(PUBLIC_DIR, 'bgm.b64'), 'utf8'), 'base64'); } catch (e) { /* 無主題曲檔案時 /bgm.mp3 回 404 */ }
let MONSTERS_BUFFER = null;
try { MONSTERS_BUFFER = Buffer.from(fs.readFileSync(path.join(PUBLIC_DIR, 'monsters.b64'), 'utf8'), 'base64'); } catch (e) { /* 無怪物圖時前端用繪製造型 */ }
const SAVE_MAX_BYTES = 512 * 1024;
const BODY_MAX_BYTES = SAVE_MAX_BYTES + 64 * 1024;
const TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const CHAT_HISTORY_MAX = 50;
const ATTACK_RANGE_TOLERANCE = 70; // 快照/位置同步延遲容忍，避免貼身攻擊被誤判太遠
const MIN_ATTACK_INTERVAL_MS = 300; // 普攻最小間隔（前端攻速下限 380ms）

let sessionSecret = process.env.SESSION_SECRET;
if (!sessionSecret) {
  sessionSecret = crypto.randomBytes(32).toString('hex');
  console.warn('[warn] 未設定 SESSION_SECRET，已產生隨機密鑰；伺服器重啟後所有 token 將失效。正式環境請設定 SESSION_SECRET。');
}

// ---------------------------------------------------------------------------
// 資料庫層
// ---------------------------------------------------------------------------

const usePostgres = Boolean(process.env.DATABASE_URL);
let pgPool = null;

// 本機 JSON fallback 的狀態
const dataFile = process.env.DATA_FILE
  ? path.resolve(process.env.DATA_FILE)
  : path.join(__dirname, 'data', 'db.json');
let localDb = { nextUserId: 1, users: [], saves: {} };

function loadLocalDb() {
  try {
    const raw = fs.readFileSync(dataFile, 'utf8');
    const parsed = JSON.parse(raw);
    if (parsed && Array.isArray(parsed.users)) {
      localDb = {
        nextUserId: Number(parsed.nextUserId) || parsed.users.length + 1,
        users: parsed.users,
        saves: parsed.saves && typeof parsed.saves === 'object' ? parsed.saves : {},
      };
    }
  } catch (err) {
    if (err.code !== 'ENOENT') {
      console.warn(`[warn] 本機資料庫讀取失敗（${err.message}），以空資料庫啟動。`);
    }
  }
}

function persistLocalDb() {
  // 原子寫入：先寫暫存檔再 rename，避免寫到一半當機損壞資料。
  fs.mkdirSync(path.dirname(dataFile), { recursive: true });
  const tmp = `${dataFile}.tmp-${process.pid}`;
  fs.writeFileSync(tmp, JSON.stringify(localDb));
  fs.renameSync(tmp, dataFile);
}

async function initDb() {
  if (!usePostgres) {
    loadLocalDb();
    console.log(`[db] 使用本機 JSON 資料庫：${dataFile}`);
    return;
  }
  const { Pool } = require('pg');
  const connectionString = process.env.DATABASE_URL;
  const needsSsl =
    /sslmode=require/i.test(connectionString) || /neon\.tech/i.test(connectionString);
  pgPool = new Pool({
    connectionString,
    ssl: needsSsl ? { rejectUnauthorized: false } : undefined,
  });
  await pgPool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      username TEXT UNIQUE NOT NULL,
      pass_hash TEXT NOT NULL,
      salt TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    CREATE TABLE IF NOT EXISTS saves (
      user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      data JSONB NOT NULL,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
  `);
  console.log('[db] 使用 Postgres 資料庫（DATABASE_URL）。');
}

// 回傳 { id, username, pass_hash, salt } 或 null
async function findUserByName(username) {
  if (pgPool) {
    const { rows } = await pgPool.query(
      'SELECT id, username, pass_hash, salt FROM users WHERE username = $1',
      [username],
    );
    return rows[0] || null;
  }
  return localDb.users.find((u) => u.username === username) || null;
}

// 成功回傳新使用者；帳號重複回傳 null
async function createUser(username, passHash, salt) {
  if (pgPool) {
    try {
      const { rows } = await pgPool.query(
        'INSERT INTO users (username, pass_hash, salt) VALUES ($1, $2, $3) RETURNING id, username',
        [username, passHash, salt],
      );
      return rows[0];
    } catch (err) {
      if (err.code === '23505') return null; // unique_violation
      throw err;
    }
  }
  if (localDb.users.some((u) => u.username === username)) return null;
  const user = {
    id: localDb.nextUserId++,
    username,
    pass_hash: passHash,
    salt,
    created_at: new Date().toISOString(),
  };
  localDb.users.push(user);
  persistLocalDb();
  return user;
}

async function countUsers() {
  if (pgPool) {
    const { rows } = await pgPool.query('SELECT COUNT(*)::int AS n FROM users');
    return rows[0] ? rows[0].n : 0;
  }
  return localDb.users.length;
}

async function getSave(userId) {
  if (pgPool) {
    const { rows } = await pgPool.query('SELECT data FROM saves WHERE user_id = $1', [userId]);
    return rows[0] ? rows[0].data : null;
  }
  const entry = localDb.saves[String(userId)];
  return entry ? entry.data : null;
}

async function getAllSaves() {
  if (pgPool) {
    const { rows } = await pgPool.query('SELECT user_id, data FROM saves');
    return rows.map((r) => ({ userId: r.user_id, save: r.data }));
  }
  return Object.entries(localDb.saves).map(([userId, e]) => ({ userId: Number(userId), save: e.data }));
}

// ---------------------------------------------------------------------------
// 職業等級排行：依 Job 等級排序，記憶體快取 60 秒，避免多人開面板重複查 DB
// ---------------------------------------------------------------------------

const RANKING_CACHE_MS = 60 * 1000;
const RANKING_LIMIT = 50;
let rankingCache = { at: 0, rows: null };

function rankingJobName(c) {
  const job = (data.jobs || []).find((j) => j.id === c.job);
  if (!job) return '初心者';
  return c.secondJob && job.secondName ? job.secondName : job.name;
}

function buildRanking(allSaves) {
  const rows = [];
  for (const entry of allSaves || []) {
    const save = entry && entry.save;
    if (!save || !Array.isArray(save.characters)) continue;
    for (const c of save.characters) {
      if (!c || typeof c.name !== 'string' || !c.name.trim()) continue;
      const num = (v, d) => (Number.isFinite(Number(v)) ? Number(v) : d);
      rows.push({
        userId: entry.userId,
        name: c.name.trim().slice(0, 24),
        job: typeof c.job === 'string' ? c.job : 'novice',
        jobName: rankingJobName(c),
        level: Math.max(1, Math.floor(num(c.level, 1))),
        jobLevel: Math.max(1, Math.floor(num(c.jobLevel, 1))),
        exp: Math.max(0, num(c.exp, 0)),
        jobExp: Math.max(0, num(c.jobExp, 0)),
      });
    }
  }
  rows.sort((a, b) =>
    b.jobLevel - a.jobLevel ||
    b.level - a.level ||
    b.jobExp - a.jobExp ||
    b.exp - a.exp ||
    a.name.localeCompare(b.name, 'zh-Hant'));
  return rows.slice(0, RANKING_LIMIT);
}

async function getRanking() {
  const now = Date.now();
  if (rankingCache.rows && now - rankingCache.at < RANKING_CACHE_MS) return rankingCache.rows;
  const rows = buildRanking(await getAllSaves());
  rankingCache = { at: now, rows };
  return rows;
}

async function putSave(userId, save) {
  if (pgPool) {
    await pgPool.query(
      `INSERT INTO saves (user_id, data, updated_at) VALUES ($1, $2::jsonb, now())
       ON CONFLICT (user_id) DO UPDATE SET data = EXCLUDED.data, updated_at = now()`,
      [userId, JSON.stringify(save)],
    );
    return;
  }
  localDb.saves[String(userId)] = { data: save, updated_at: new Date().toISOString() };
  persistLocalDb();
}

// ---------------------------------------------------------------------------
// 密碼與 Token
// ---------------------------------------------------------------------------

function hashPassword(password, salt) {
  return new Promise((resolve, reject) => {
    crypto.scrypt(password, salt, 64, (err, derived) => {
      if (err) reject(err);
      else resolve(derived.toString('hex'));
    });
  });
}

async function verifyPassword(password, user) {
  const hash = await hashPassword(password, user.salt);
  const a = Buffer.from(hash, 'hex');
  const b = Buffer.from(user.pass_hash, 'hex');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function base64url(buf) {
  return Buffer.from(buf).toString('base64url');
}

function signToken(user) {
  const payload = {
    sub: user.id,
    username: user.username,
    exp: Date.now() + TOKEN_TTL_MS,
  };
  const body = base64url(JSON.stringify(payload));
  const sig = crypto.createHmac('sha256', sessionSecret).update(body).digest();
  return `${body}.${base64url(sig)}`;
}

// 成功回傳 payload，失敗回傳 null
function verifyToken(token) {
  if (typeof token !== 'string') return null;
  const dot = token.indexOf('.');
  if (dot <= 0) return null;
  const body = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  const expected = base64url(crypto.createHmac('sha256', sessionSecret).update(body).digest());
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (!payload || typeof payload.sub !== 'number' || !payload.exp || payload.exp < Date.now()) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------
// HTTP 輔助
// ---------------------------------------------------------------------------

function sendJson(res, status, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store',
  });
  res.end(body);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > BODY_MAX_BYTES) {
        const err = new Error('payload too large');
        err.status = 413;
        reject(err);
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (total === 0) return resolve({});
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch {
        const err = new Error('invalid json');
        err.status = 400;
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

function authFromRequest(req) {
  const header = req.headers.authorization || '';
  const match = /^Bearer\s+(.+)$/i.exec(header);
  return match ? verifyToken(match[1].trim()) : null;
}

function validateCredentials(body) {
  const username = typeof body.username === 'string' ? body.username.trim() : '';
  const password = typeof body.password === 'string' ? body.password : '';
  if (username.length < 2 || username.length > 20 || /\s/.test(username)) {
    return { error: '使用者名稱需為 2-20 個字元，且不可包含空白。' };
  }
  if (password.length < 6) {
    return { error: '密碼至少需要 6 個字元。' };
  }
  return { username, password };
}

async function handleApi(req, res, url) {
  const { pathname } = url;

  if (req.method === 'GET' && pathname === '/api/health') {
    return sendJson(res, 200, { ok: true, db: usePostgres ? 'postgres' : 'local' });
  }

  if (req.method === 'GET' && pathname === '/api/stats') {
    // 只回傳總人數，不含任何個人資料
    let online = 0;
    for (const pl of players.values()) if (pl.joined) online++;
    return sendJson(res, 200, { registeredUsers: await countUsers(), onlineNow: online });
  }

  if (req.method === 'GET' && pathname === '/api/ranking') {
    // 只回角色名/職業/等級，不含帳號名稱；帶 token 時標記自己的角色
    const auth = authFromRequest(req);
    const rows = await getRanking();
    return sendJson(res, 200, {
      ranking: rows.map((r, i) => ({
        rank: i + 1,
        name: r.name,
        job: r.job,
        jobName: r.jobName,
        level: r.level,
        jobLevel: r.jobLevel,
        mine: Boolean(auth && auth.sub === r.userId),
      })),
    });
  }

  if (req.method === 'GET' && pathname === '/api/data') {
    return sendJson(res, 200, data);
  }

  if (req.method === 'POST' && pathname === '/api/register') {
    const body = await readJsonBody(req);
    const { username, password, error } = validateCredentials(body);
    if (error) return sendJson(res, 400, { error });
    if (await findUserByName(username)) {
      return sendJson(res, 409, { error: '此使用者名稱已被註冊。' });
    }
    const salt = crypto.randomBytes(16).toString('hex');
    const passHash = await hashPassword(password, salt);
    const user = await createUser(username, passHash, salt);
    if (!user) return sendJson(res, 409, { error: '此使用者名稱已被註冊。' });
    return sendJson(res, 201, { token: signToken(user), username: user.username });
  }

  if (req.method === 'POST' && pathname === '/api/login') {
    const body = await readJsonBody(req);
    const { username, password, error } = validateCredentials(body);
    if (error) return sendJson(res, 400, { error });
    const user = await findUserByName(username);
    if (!user) {
      // 仍跑一次雜湊，避免以回應時間推測帳號是否存在。
      await hashPassword(password, '00000000000000000000000000000000');
      return sendJson(res, 401, { error: '帳號或密碼錯誤。' });
    }
    if (!(await verifyPassword(password, user))) {
      return sendJson(res, 401, { error: '帳號或密碼錯誤。' });
    }
    return sendJson(res, 200, { token: signToken(user), username: user.username });
  }

  if (pathname === '/api/save' && (req.method === 'GET' || req.method === 'PUT')) {
    const auth = authFromRequest(req);
    if (!auth) return sendJson(res, 401, { error: '未登入或 token 已過期。' });
    if (req.method === 'GET') {
      const save = await getSave(auth.sub);
      // 離線自動打怪結算：套用收益並存回，savedAt 更新避免本機舊備份覆蓋結算結果
      if (save && settleOfflineAuto(save, Date.now())) {
        save.savedAt = Date.now();
        await putSave(auth.sub, save);
      }
      return sendJson(res, 200, { save });
    }
    const body = await readJsonBody(req);
    if (!body || typeof body.save !== 'object' || body.save === null || Array.isArray(body.save)) {
      return sendJson(res, 400, { error: 'save 必須是物件。' });
    }
    if (Buffer.byteLength(JSON.stringify(body.save)) > SAVE_MAX_BYTES) {
      return sendJson(res, 413, { error: '存檔過大（上限 512KB）。' });
    }
    // 防進度回溯：舊分頁/舊裝置的存檔不能覆蓋伺服器較新的進度（含掛機結算）
    const existing = await getSave(auth.sub);
    if (existing && typeof body.baseSavedAt === 'number' && (existing.savedAt || 0) > body.baseSavedAt + 1000) {
      return sendJson(res, 409, { error: '伺服器上有較新的進度', save: existing });
    }
    await putSave(auth.sub, body.save);
    return sendJson(res, 200, { ok: true });
  }

  return sendJson(res, 404, { error: 'not found' });
}

// ---------------------------------------------------------------------------
// 靜態檔案（public/，SPA fallback）
// ---------------------------------------------------------------------------

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.mp3': 'audio/mpeg',
};

function serveStatic(req, res, url) {
  let pathname;
  try {
    pathname = decodeURIComponent(url.pathname);
  } catch {
    res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('bad request');
  }
  if (pathname === '/monsters.webp') {
    if (!MONSTERS_BUFFER) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('not found'); }
    res.writeHead(200, { 'Content-Type': 'image/webp', 'Content-Length': MONSTERS_BUFFER.length, 'Cache-Control': 'public, max-age=86400' });
    return res.end(req.method === 'HEAD' ? undefined : MONSTERS_BUFFER);
  }
  if (pathname === '/bgm.mp3') {
    if (!BGM_BUFFER) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('not found'); }
    const total = BGM_BUFFER.length;
    const range = req.headers.range && /^bytes=(\d*)-(\d*)$/.exec(req.headers.range);
    if (range && (range[1] || range[2])) {
      let start = range[1] ? parseInt(range[1], 10) : 0;
      let end = range[2] ? parseInt(range[2], 10) : total - 1;
      if (!range[1]) { start = Math.max(0, total - parseInt(range[2], 10)); end = total - 1; }
      end = Math.min(end, total - 1);
      if (start > end || start >= total) {
        res.writeHead(416, { 'Content-Range': 'bytes */' + total }); return res.end();
      }
      res.writeHead(206, {
        'Content-Type': 'audio/mpeg', 'Content-Length': end - start + 1,
        'Content-Range': 'bytes ' + start + '-' + end + '/' + total,
        'Accept-Ranges': 'bytes', 'Cache-Control': 'public, max-age=86400',
      });
      return res.end(req.method === 'HEAD' ? undefined : BGM_BUFFER.subarray(start, end + 1));
    }
    res.writeHead(200, {
      'Content-Type': 'audio/mpeg', 'Content-Length': total,
      'Accept-Ranges': 'bytes', 'Cache-Control': 'public, max-age=86400',
    });
    return res.end(req.method === 'HEAD' ? undefined : BGM_BUFFER);
  }
  if (pathname === '/') pathname = '/index.html';
  if (!PUBLIC_FILES.has(pathname)) pathname = '/index.html'; // 只公開前端三檔，其餘走 SPA fallback

  const filePath = path.normalize(path.join(PUBLIC_DIR, pathname));
  if (!filePath.startsWith(PUBLIC_DIR + path.sep) && filePath !== PUBLIC_DIR) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('forbidden');
  }

  fs.stat(filePath, (err, stat) => {
    if (!err && stat.isFile()) {
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, {
        'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
        'Content-Length': stat.size,
        'Cache-Control': 'no-cache', // 遊戲更新頻繁，前端檔案不快取，避免玩家用到舊版 JS
      });
      if (req.method === 'HEAD') return res.end();
      return fs.createReadStream(filePath).pipe(res);
    }
    // SPA fallback：非 API 的 GET 一律回 index.html
    const indexPath = path.join(PUBLIC_DIR, 'index.html');
    fs.stat(indexPath, (indexErr, indexStat) => {
      if (indexErr) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        return res.end('not found（前端檔案尚未部署）');
      }
      res.writeHead(200, {
        'Content-Type': MIME_TYPES['.html'],
        'Content-Length': indexStat.size,
        'Cache-Control': 'no-cache',
      });
      if (req.method === 'HEAD') return res.end();
      return fs.createReadStream(indexPath).pipe(res);
    });
  });
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname.startsWith('/api/')) {
    handleApi(req, res, url).catch((err) => {
      console.error('[api error]', err);
      if (!res.headersSent) {
        sendJson(res, err.status || 500, { error: err.status ? err.message : '伺服器錯誤。' });
      } else {
        res.end();
      }
    });
    return;
  }
  if (req.method === 'GET' || req.method === 'HEAD') {
    serveStatic(req, res, url);
    return;
  }
  res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('method not allowed');
});

// ---------------------------------------------------------------------------
// 伺服器權威怪物與多人狀態
// ---------------------------------------------------------------------------

const monsterDefs = new Map(data.monsters.map((m) => [m.id, m]));
const skillDefs = new Map(data.skills.map((s) => [s.id, s]));
const mapIds = new Set(data.maps.map((m) => m.id));

function randomPos() {
  const margin = 80;
  return {
    x: Math.round(margin + Math.random() * (data.world.width - margin * 2)),
    y: Math.round(margin + Math.random() * (data.world.height - margin * 2)),
  };
}

// 怪物實例：一般怪每種 6 隻、菁英 1 隻、MVP(boss) 1 隻
const monsters = [];
for (const def of data.monsters) {
  const count = def.boss || def.elite ? 1 : 6;
  for (let i = 0; i < count; i++) {
    const pos = randomPos();
    monsters.push({
      id: `${def.id}-${i + 1}`,
      defId: def.id,
      def,
      map: def.map,
      x: pos.x,
      y: pos.y,
      hp: def.hp,
      maxHp: def.hp,
      alive: true,
      respawnAt: 0,
      lastAttackAt: 0,
      targetPlayerId: null, // 被攻擊後反擊的對象（小蜜蜂等非主動怪靠這個）
      contributions: new Map(), // playerId -> { damage, ws, name }
      homeX: pos.x,
      homeY: pos.y,
      wanderX: pos.x,
      wanderY: pos.y,
      nextWanderAt: 0,
    });
  }
}
const monstersById = new Map(monsters.map((m) => [m.id, m]));

const players = new Map(); // ws -> player
let nextPlayerId = 1;

// 組隊（記憶體狀態，伺服器重啟即解散）：上限 5 人，邀請 30 秒過期
const PARTY_MAX = 5;
const PARTY_INVITE_TTL_MS = 30000;
const parties = new Map(); // partyId -> { id, leaderId, members:Set<playerId> }
let nextPartyId = 1;
const chatHistory = []; // { from, text, at }，保留最近 50 則

function monsterSnapshot(mapId) {
  return monsters
    .filter((m) => m.alive && (!mapId || m.map === mapId))
    .map((m) => ({ id: m.id, defId: m.defId, map: m.map, x: Math.round(m.x), y: Math.round(m.y), hp: m.hp, maxHp: m.maxHp }));
}

function presenceOf(player) {
  return {
    id: player.id,
    name: player.name,
    level: player.level,
    job: player.job,
    hairStyle: player.hairStyle,
    hairColor: player.hairColor,
    map: player.map,
    x: Math.round(player.x),
    y: Math.round(player.y),
    hp: player.hp,
    maxHp: player.maxHp,
    partyId: player.partyId || null,
  };
}

function presenceList() {
  return [...players.values()].filter((p) => p.joined).map(presenceOf);
}

function send(ws, obj) {
  if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(obj));
}

function broadcast(obj, filter) {
  const text = JSON.stringify(obj);
  for (const [ws, player] of players) {
    if (!player.joined) continue;
    if (filter && !filter(player)) continue;
    if (ws.readyState === WebSocket.OPEN) ws.send(text);
  }
}

function broadcastPresence() {
  broadcast({ type: 'presence', players: presenceList() });
}

function broadcastMonsters() {
  // 只送玩家所在的地圖：流量大減，才能把廣播間隔縮到 250ms 讓追怪更平滑
  for (const [ws, player] of players) {
    if (!player.joined || ws.readyState !== WebSocket.OPEN) continue;
    send(ws, { type: 'monsters', monsters: monsterSnapshot(player.map) });
  }
}

let presenceTimer = null;
let lastPartyBroadcastAt = 0;
function schedulePresenceBroadcast() {
  // move 訊息很頻繁，合併到每 100ms 最多廣播一次
  if (presenceTimer) return;
  presenceTimer = setTimeout(() => {
    presenceTimer = null;
    broadcastPresence();
    // 隊員 HP/地圖/位置跟著 presence 更新，但 party_update 最多每秒送一次
    const now = Date.now();
    if (parties.size && now - lastPartyBroadcastAt >= 1000) {
      lastPartyBroadcastAt = now;
      for (const party of parties.values()) sendPartyUpdate(party);
    }
  }, 100);
}

// ---------------------------------------------------------------------------
// 組隊
// ---------------------------------------------------------------------------
function partyOf(player) {
  return player && player.partyId ? parties.get(player.partyId) || null : null;
}
function partyPayload(party) {
  if (!party) return null;
  const members = [];
  for (const id of party.members) {
    const found = playerById(id);
    if (!found || !found.player.joined) continue;
    const m = found.player;
    members.push({
      id: m.id, name: m.name, level: m.level, job: m.job, map: m.map,
      hp: Math.round(m.hp), maxHp: m.maxHp, x: Math.round(m.x), y: Math.round(m.y),
    });
  }
  return { id: party.id, leaderId: party.leaderId, members };
}
function sendPartyUpdate(party) {
  if (!party) return;
  const payload = partyPayload(party);
  for (const id of party.members) {
    const found = playerById(id);
    if (found) send(found.ws, { type: 'party_update', party: payload });
  }
}
function sendSystem(ws, text) { send(ws, { type: 'system', text }); }

// 離隊核心邏輯（主動離開/被踢/斷線共用）：隊長轉移、剩 1 人解散。
// 離開者本人的提示訊息由呼叫端負責（斷線時不用送）。
function leaveParty(player) {
  const party = partyOf(player);
  player.partyId = null;
  if (!party) return null;
  const wasLeader = party.leaderId === player.id;
  party.members.delete(player.id);
  if (party.members.size <= 1) {
    // 剩 0 或 1 人：解散，剩下那位收到通知與 party:null
    parties.delete(party.id);
    for (const id of party.members) {
      const found = playerById(id);
      if (found) {
        found.player.partyId = null;
        sendSystem(found.ws, '🤝 隊伍人數不足，隊伍已解散。');
        send(found.ws, { type: 'party_update', party: null });
      }
    }
    return null;
  }
  if (wasLeader) {
    party.leaderId = party.members.values().next().value; // 最早加入者接任
    const leader = playerById(party.leaderId);
    for (const id of party.members) {
      const found = playerById(id);
      if (found) sendSystem(found.ws, `👑 隊長離隊，由 ${leader ? leader.player.name : '隊員'} 接任隊長。`);
    }
  }
  sendPartyUpdate(party);
  return party;
}

function clampNumber(value, min, max, fallback) {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

function sanitizeCharacter(character, fallbackName) {
  const c = character && typeof character === 'object' ? character : {};
  const maxHp = clampNumber(c.maxHp, 1, 1000000, 100);
  return {
    name: (typeof c.name === 'string' && c.name.trim() ? c.name.trim() : fallbackName).slice(0, 20),
    level: Math.round(clampNumber(c.level, 1, 999, 1)),
    job: typeof c.job === 'string' ? c.job.slice(0, 32) : 'novice',
    hairStyle: c.hairStyle === undefined ? 0 : c.hairStyle,
    hairColor: c.hairColor === undefined ? '#000000' : c.hairColor,
    map: mapIds.has(c.map) ? c.map : 'town',
    x: clampNumber(c.x, 0, data.world.width, data.world.width / 2),
    y: clampNumber(c.y, 0, data.world.height, data.world.height / 2),
    hp: clampNumber(c.hp, 0, maxHp, maxHp),
    maxHp,
    range: clampNumber(c.range, 60, 320, 90),
    atk: clampNumber(c.atk, 0, 100000, 10),
    matk: clampNumber(c.matk, 0, 100000, 0),
    def: clampNumber(c.def, 0, 100000, 0),
  };
}

const XMAS_END = Date.parse('2026-12-28T23:59:59+08:00');
const xmasOn = () => Date.now() <= XMAS_END;
const rollBell = (def) => (xmasOn() && (def.boss || def.elite || Math.random() < 0.15)) ? 1 : 0;
function rollDrop(def) {
  // 卡片與裝備各自獨立判定；同一次只掉一件，卡片優先。
  if (Math.random() < (def.cardChance || 0)) {
    const stats = ['atk', 'matk', 'def', 'maxHp'];
    const stat = stats[Math.floor(Math.random() * stats.length)];
    const amount = stat === 'maxHp' ? def.level * 2 + 10 : Math.ceil(def.level / 5) + 2;
    return { name: `${def.name}卡片`, type: 'card', stat, amount };
  }
  if (def.drop && Math.random() < (def.dropChance || 0)) {
    return { name: def.drop.name, type: def.drop.type, atk: def.drop.atk || 0, matk: def.drop.matk || 0, def: def.drop.def || 0, hp: def.drop.hp || 0, sp: def.drop.sp || 0 };
  }
  return null;
}


// ---------------------------------------------------------------------------
// 伺服器離線自動打怪結算
// Render 免費版閒置會休眠，無法整夜 tick；改為玩家回來讀存檔（GET /api/save）
// 時，依離線時長與角色能力在伺服器模擬擊殺並直接套用到存檔，附結算報告。
// 客戶端開著自動戰鬥時會持續 heartbeat 更新 offlineAuto.startedAt（約等於離線時刻），
// 結算後清除旗標確保只領一次；存檔本為客戶端回報，偽造 startedAt 屬既知防作弊限制。
// ---------------------------------------------------------------------------
const OFFLINE_AUTO_MAX_SEC = 8 * 3600;
const OFFLINE_AUTO_MIN_SEC = 60;
const OFFLINE_INVENTORY_CAP = 60;
// 與前端 CHAIN / STORY 目標一致（只複刻進度推進需要的欄位）
const OFFLINE_CHAIN = [
  { type: 'kill', map: 'plains', need: 5 }, { type: 'kill', map: 'forest', need: 8 },
  { type: 'kill', map: 'ruins', need: 8 }, { type: 'level', need: 20 },
  { type: 'kill', map: 'canyon', need: 10 }, { type: 'kill', map: 'snow', need: 10 },
  { type: 'boss', need: 1 },
];
const OFFLINE_STORY = [
  { type: 'talk', need: 1 }, { type: 'killMap', map: 'plains', need: 5 },
  { type: 'killDef', defId: 'bee', need: 3 }, { type: 'killMap', map: 'forest', need: 8 },
  { type: 'killDef', defId: 'venom_spider', need: 3 }, { type: 'killMap', map: 'ruins', need: 8 },
  { type: 'killDef', defId: 'ruin_guardian', need: 1 }, { type: 'killMap', map: 'canyon', need: 8 },
  { type: 'killMap', map: 'snow', need: 8 }, { type: 'killDef', defId: 'snow_queen', need: 1 },
];
const expNeedSim = (lv) => Math.round(60 * Math.pow(lv, 1.55));
const jobExpNeedSim = (lv) => Math.round(40 * Math.pow(lv, 1.45));
const clampSim = (v, a, b) => Math.max(a, Math.min(b, v));
const numSim = (v, def) => (typeof v === 'number' && Number.isFinite(v) ? v : def);

// 比照前端 calcDerived（不含 buff；前端 job statBonus 未套用到六圍，這裡同步）
function derivedFromChar(c) {
  const st = Object.assign({ str: 5, agi: 5, vit: 5, int: 5, dex: 5, luk: 5 }, c.stats || {});
  const inv = Array.isArray(c.inventory) ? c.inventory : [];
  const eq = c.equipped || {};
  // 9 欄裝備全加總（比照前端 calcDerived / equippedStatSum）
  const EQUIP_SLOTS = ['weapon', 'helmet', 'armor', 'shield', 'shoes', 'cape', 'gloves', 'ring', 'necklace'];
  const itemStat = (it, key) => (it ? Math.round((it[key] || 0) * (1 + (it.refine || 0) * 0.12) + (it.card && it.card[key] ? it.card[key] : 0)) : 0);
  const equippedItems = EQUIP_SLOTS.map((slot) => inv.find((i) => i && i.uid === eq[slot]) || null);
  const statSum = (key) => equippedItems.reduce((sum, it) => sum + itemStat(it, key), 0);
  const weapon = equippedItems[0];
  const level = Math.max(1, Math.floor(numSim(c.level, 1)));
  const maxHp = Math.round(120 + level * 22 + st.vit * 14 + ((c.job === 'swordsman' || c.job === 'swordman') ? level * 8 : 0) + statSum('hp'));
  const maxSp = Math.round(50 + level * 7 + st.int * 9 + statSum('sp'));
  const atk = Math.round(12 + (c.job === 'archer' ? st.dex * 2.2 + st.str * 0.6 : st.str * 2.2 + st.dex * 0.6) + level * 1.5 + statSum('atk'));
  const matk = Math.round(12 + st.int * 2.8 + level * 1.5 + statSum('matk') + itemStat(weapon, 'atk') * 0.6);
  const def = Math.round(st.vit * 0.7 + statSum('def'));
  const range = (c.job === 'archer' || c.job === 'mage') ? 260 : 78;
  const atkInterval = clampSim(950 - st.agi * 12, 380, 950);
  return { maxHp, maxSp, atk, matk, def, range, atkInterval };
}

function gainExpSim(c, amount) {
  c.exp = numSim(c.exp, 0) + amount;
  c.jobExp = numSim(c.jobExp, 0) + Math.round(amount * 0.7);
  c.level = Math.max(1, Math.floor(numSim(c.level, 1)));
  c.jobLevel = Math.max(1, Math.floor(numSim(c.jobLevel, 1)));
  let leveled = false;
  while (c.exp >= expNeedSim(c.level)) {
    c.exp -= expNeedSim(c.level);
    c.level++; c.points = numSim(c.points, 0) + 3; leveled = true;
  }
  while (c.jobLevel < 50 && c.jobExp >= jobExpNeedSim(c.jobLevel)) {
    c.jobExp -= jobExpNeedSim(c.jobLevel);
    c.jobLevel++;
  }
  return leveled;
}

function questProgressSim(c, def) {
  if (c.quest && def && c.quest.defId === def.id && c.quest.count < c.quest.need) c.quest.count++;
  const step = OFFLINE_CHAIN[c.chainStep || 0];
  if (step && def) {
    if (step.type === 'kill' && def.map === step.map && (c.chainCount || 0) < step.need) c.chainCount = (c.chainCount || 0) + 1;
    if (step.type === 'boss' && (def.boss || def.elite) && (c.chainCount || 0) < step.need) c.chainCount = (c.chainCount || 0) + 1;
  }
  const ch = OFFLINE_STORY[c.storyStep || 0];
  if (ch && def && ch.type !== 'talk' && (c.storyCount || 0) < ch.need) {
    const match = ch.type === 'killDef' ? def.id === ch.defId : def.map === ch.map;
    if (match) c.storyCount = (c.storyCount || 0) + 1;
  }
}

function simulateOfflineAuto(c, now, opts) {
  opts = opts || {};
  const flag = c.offlineAuto;
  if (!flag || !flag.on) return null;
  const startedAt = numSim(flag.startedAt, 0);
  // 異常時間（未來/無效）直接清除旗標，不給收益也不留報告
  if (!startedAt || startedAt > now + 60000) { c.offlineAuto = null; return null; }
  const elapsedSec = Math.floor((now - startedAt) / 1000);
  if (elapsedSec < (opts.minSec != null ? opts.minSec : OFFLINE_AUTO_MIN_SEC)) return null; // 太短先不結算，旗標保留
  c.offlineAuto = null; // 先清除，確保只結算一次
  const alreadySec = numSim(flag.totalSec, 0);
  const cappedSec = Math.min(elapsedSec, Math.max(0, OFFLINE_AUTO_MAX_SEC - alreadySec));
  const map = typeof flag.map === 'string' ? flag.map : c.map;
  const report = {
    minutes: 0, kills: 0, exp: 0, zeny: 0, items: [], potionsUsed: 0,
    leveledFrom: Math.max(1, Math.floor(numSim(c.level, 1))),
    leveledTo: Math.max(1, Math.floor(numSim(c.level, 1))),
    stoppedReason: null, map,
  };
  if (map === 'town' || !data.maps.some((m) => m.id === map)) {
    report.minutes = Math.round(cappedSec / 60);
    report.stoppedReason = '小鎮沒有怪物，離線期間沒有打怪收益';
    c.offlineReport = report;
    return report;
  }
  c.settings = Object.assign({ autoHpPct: 80, targetMonsters: [] }, c.settings || {});
  c.potions = Object.assign({ red: 0, orange: 0, blue: 0 }, c.potions || {});
  if (!Array.isArray(c.inventory)) c.inventory = [];
  let derived = derivedFromChar(c);
  c.hp = clampSim(numSim(c.hp, derived.maxHp), 1, derived.maxHp);
  c.sp = clampSim(numSim(c.sp, derived.maxSp), 0, derived.maxSp);
  const wanted = Array.isArray(c.settings.targetMonsters) ? c.settings.targetMonsters : [];
  const autoHpPct = clampSim(numSim(c.settings.autoHpPct, 80), 10, 95);
  let remaining = cappedSec;
  let overflowDrops = 0;

  const drinkPotion = () => {
    if (c.potions.red > 0) { c.potions.red--; c.hp = clampSim(c.hp + derived.maxHp * 0.3, 0, derived.maxHp); }
    else if (c.potions.orange > 0) { c.potions.orange--; c.hp = clampSim(c.hp + derived.maxHp * 0.6, 0, derived.maxHp); }
    else return false;
    report.potionsUsed++;
    return true;
  };
  const drinkUntilSafe = () => {
    let guard = 0;
    while (c.hp / derived.maxHp * 100 <= autoHpPct && guard++ < 10) {
      if (!drinkPotion()) break;
    }
  };

  while (remaining > 0 && report.kills < 20000) {
    const eligible = data.monsters.filter((d) => d.map === map && (wanted.length
      ? wanted.includes(d.id)
      : true)); // 未指定獵物：全部怪都打
    if (!eligible.length) { report.stoppedReason = '目前地圖沒有適合自動戰鬥的怪物'; break; }
    const def = eligible[Math.floor(Math.random() * eligible.length)];
    // DPS：普攻傷害（伺服器減免公式 + 暴擊期望 1.06）× 自動技能係數 1.1 ÷ 攻速間隔
    const base = (c.job === 'mage' || c.job === 'acolyte') ? derived.matk : derived.atk;
    const dps = Math.max(1, base * 1.06 * 1.1 * 100 / (100 + (def.def || 0))) / (derived.atkInterval / 1000);
    const killTime = def.hp / dps + 2; // +2 秒移動找怪
    if (killTime > remaining) break;
    // 受傷估算：怪物每 1.2 秒打一下（遠程職業被近身機會低，乘 0.3）
    const hits = Math.max(0, Math.floor(killTime / 1.2)) * (derived.range > 100 ? 0.3 : 1);
    const dmgTaken = Math.max(1, Math.round(def.atk * 100 / (100 + derived.def * 2.2))) * hits;
    drinkUntilSafe();
    if (c.hp - dmgTaken <= 0) {
      // 打不過就先喝藥，藥喝完還是不行就停下回小鎮，絕不死亡
      let guard = 0;
      while (c.hp - dmgTaken <= 0 && guard++ < 10 && drinkPotion()) { /* 繼續喝 */ }
      if (c.hp - dmgTaken <= 0) {
        report.stoppedReason = '藥水不足，自動回小鎮休息';
        c.map = 'town'; c.x = 800; c.y = 650;
        break;
      }
    }
    remaining -= killTime;
    c.hp -= dmgTaken;
    report.kills++;
    c.kills = numSim(c.kills, 0) + 1;
    report.exp += def.exp;
    report.zeny += def.zeny;
    c.zeny = numSim(c.zeny, 0) + def.zeny;
    if (gainExpSim(c, def.exp)) {
      derived = derivedFromChar(c);
      c.hp = derived.maxHp; c.sp = derived.maxSp; // 升級回滿（與前端一致）
    }
    questProgressSim(c, def);
    if (rollBell(def)) {
      if (c.inventory.length < OFFLINE_INVENTORY_CAP) {
        c.inventory.push({ uid: 'u' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8), name: '聖誕鈴鐺', type: 'event', atk: 0, matk: 0, def: 0, hp: 0, sp: 0, refine: 0, card: null });
        report.items.push('聖誕鈴鐺');
      } else { overflowDrops++; c.zeny += 50; report.zeny += 50; }
    }
    const drop = rollDrop(def);
    if (drop) {
      if (c.inventory.length < OFFLINE_INVENTORY_CAP) {
        const item = drop.type === 'card'
          ? { uid: 'u' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8), name: drop.name, type: 'card',
              atk: drop.stat === 'atk' ? drop.amount : 0,
              matk: drop.stat === 'matk' ? drop.amount : 0,
              def: drop.stat === 'def' ? drop.amount : 0,
              hp: drop.stat === 'maxHp' ? drop.amount : 0,
              sp: 0, refine: 0, card: null }
          : { uid: 'u' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8), name: drop.name, type: drop.type,
              atk: drop.atk || 0, matk: drop.matk || 0, def: drop.def || 0, hp: drop.hp || 0, sp: drop.sp || 0, refine: 0, card: null };
        c.inventory.push(item);
        report.items.push(item.name);
      } else {
        overflowDrops++;
        c.zeny += 50; report.zeny += 50; // 背包滿改折 Zeny
      }
    }
    drinkUntilSafe();
    if (c.potions.red <= 0 && c.potions.orange <= 0 && c.hp / derived.maxHp < 0.25) {
      report.stoppedReason = '藥水用完，自動回小鎮休息';
      c.map = 'town'; c.x = 800; c.y = 650;
      break;
    }
  }
  if (overflowDrops > 0) {
    report.stoppedReason = (report.stoppedReason ? report.stoppedReason + '；' : '') +
      '背包已滿，' + overflowDrops + ' 件掉落改折 Zeny';
  }
  report.minutes = Math.round((cappedSec - remaining) / 60);
  report.leveledTo = c.level;
  c.lastSeen = now;
  const prev = (c.offlineReport && typeof c.offlineReport === 'object') ? c.offlineReport : null;
  if (prev && opts.mergeReport) {
    report.minutes += prev.minutes || 0;
    report.kills += prev.kills || 0;
    report.exp += prev.exp || 0;
    report.zeny += prev.zeny || 0;
    report.potionsUsed += prev.potionsUsed || 0;
    report.items = (prev.items || []).concat(report.items).slice(-60);
    report.leveledFrom = prev.leveledFrom != null ? prev.leveledFrom : report.leveledFrom;
  }
  c.offlineReport = report;
  // 伺服器持續掛機：沒停下原因且未滿 8 小時就續掛，下一分鐘再結算一段
  if (opts.keepGoing && c.map !== 'town' && alreadySec + cappedSec < OFFLINE_AUTO_MAX_SEC &&
      !(report.stoppedReason && /藥水|沒有適合/.test(report.stoppedReason))) {
    c.offlineAuto = { on: true, map, startedAt: now, totalSec: alreadySec + cappedSec };
  }
  return report;
}

// 結算存檔內所有角色的離線自動打怪；有變更回傳 true
function settleOfflineAuto(save, now) {
  if (!save || !Array.isArray(save.characters)) return false;
  let changed = false;
  save.characters.forEach((c) => {
    // mergeReport：伺服器每分鐘已累積的報告不能被最後一段結算蓋掉；
    // 已有累積報告時，最後不足 1 分鐘的尾段也一併結算，避免切回畫面時被 heartbeat 洗掉
    if (c && simulateOfflineAuto(c, now, { mergeReport: true, minSec: c.offlineReport ? 20 : undefined })) changed = true;
  });
  return changed;
}

function killMonster(monster) {
  const def = monster.def;
  monster.alive = false;
  monster.hp = 0;
  monster.respawnAt = Date.now() + (def.boss ? 120000 : def.elite ? 60000 : 5000);
  monster.targetPlayerId = null;

  const contributorEntries = [...monster.contributions.entries()]; // [playerId, {damage,ws,name}]
  const contributors = contributorEntries.map(([, c]) => c);
  const totalDamage = contributors.reduce((sum, c) => sum + c.damage, 0) || 1;
  const killerNames = [];
  for (const c of contributors) {
    killerNames.push(c.name);
    // 所有貢獻者得全額經驗；Zeny 依傷害比例；掉落各自獨立判定。
    send(c.ws, {
      type: 'reward',
      exp: def.exp,
      zeny: Math.max(0, Math.round((def.zeny * c.damage) / totalDamage)),
      item: rollDrop(def),
      bell: rollBell(def),
      monsterName: def.name,
    });
  }
  // 組隊經驗分享：貢獻者的同隊隊員（同地圖、存活、非貢獻者）得 50% 經驗，
  // 每人只領一次；附 partyShare 讓前端任務進度也能計算。
  const contributorIds = new Set(contributorEntries.map(([id]) => id));
  const sharedTo = new Set();
  for (const [contributorId] of contributorEntries) {
    const found = playerById(contributorId);
    const party = found ? partyOf(found.player) : null;
    if (!party) continue;
    for (const memberId of party.members) {
      if (contributorIds.has(memberId) || sharedTo.has(memberId)) continue;
      const member = playerById(memberId);
      if (!member || !member.player.joined) continue;
      if (member.player.map !== monster.map || member.player.hp <= 0) continue;
      sharedTo.add(memberId);
      send(member.ws, {
        type: 'reward',
        exp: Math.round(def.exp * 0.5),
        zeny: 0,
        item: null,
        monsterName: def.name,
        partyShare: true,
      });
    }
  }
  monster.contributions.clear();

  if (def.boss || def.elite) {
    const who = killerNames.length ? `（由 ${killerNames.join('、')} 擊殺）` : '';
    const text = def.boss
      ? `⚔️ MVP「${def.name}」已被擊敗！${who}`
      : `⚔️ 菁英「${def.name}」已被擊敗！${who}`;
    broadcast({ type: 'system', text });
  }
  broadcastMonsters();
}

function handleAttack(ws, player, msg) {
  const monster = monstersById.get(msg.monsterId);
  if (!monster || !monster.alive) return;
  if (monster.map !== player.map) return;

  const skill = msg.skillId ? skillDefs.get(msg.skillId) : null;
  if (msg.skillId && !skill) return;
  if (skill && (skill.type === 'heal' || skill.type === 'buff')) return;

  const now = Date.now();
  if (skill) {
    const cdMs = skill.cooldown > 100 ? skill.cooldown : (skill.cooldown || 3) * 1000;
    if (now - (player.skillLastAt[skill.id] || 0) < cdMs) return;
  } else if (now - player.lastAttackAt < MIN_ATTACK_INTERVAL_MS) return;
  const range = Math.max(player.range || 90, skill ? skill.range || 0 : 0) + ATTACK_RANGE_TOLERANCE;
  const dist = Math.hypot(monster.x - player.x, monster.y - player.y);
  if (dist > range) return;
  player.lastAttackAt = now;
  if (skill) player.skillLastAt[skill.id] = now;

  const baseStat = skill && skill.magic ? player.matk || player.atk : player.atk || 10;
  const multiplier = skill ? skill.multiplier || 1 : 1;
  const critChance = skill && skill.id === 'deadly_strike' ? 0.3 : 0.12;
  const crit = Math.random() < critChance;
  const raw = baseStat * multiplier * (0.9 + Math.random() * 0.2);
  const mitigated = raw * (100 / (100 + (monster.def.def || 0)));
  const damage = Math.max(1, Math.round(mitigated * (crit ? 1.5 : 1)));

  monster.hp = Math.max(0, monster.hp - damage);
  const prev = monster.contributions.get(player.id);
  monster.contributions.set(player.id, {
    damage: (prev ? prev.damage : 0) + damage,
    ws,
    name: player.name,
  });
  // 被攻擊後反擊攻擊者（小蜜蜂 aggressive:false 也靠這個）
  monster.targetPlayerId = player.id;

  broadcast(
    {
      type: 'hit',
      monsterId: monster.id,
      damage,
      crit,
      skillId: skill ? skill.id : null,
      playerId: player.id,
      x: Math.round(monster.x),
      y: Math.round(monster.y),
    },
    (p) => p.map === monster.map,
  );

  if (monster.hp <= 0) {
    killMonster(monster);
  } else {
    broadcastMonsters();
  }
}

// ---------------------------------------------------------------------------
// WebSocket
// ---------------------------------------------------------------------------

const wss = new WebSocketServer({ server, path: '/ws' });

wss.on('connection', (ws, req) => {
  const url = new URL(req.url, 'http://localhost');
  const auth = verifyToken(url.searchParams.get('token') || '');
  if (!auth) {
    ws.close(4001, 'unauthorized');
    return;
  }

  const player = {
    id: nextPlayerId++,
    userId: auth.sub,
    username: auth.username,
    joined: false,
    name: auth.username,
    level: 1,
    job: 'novice',
    hairStyle: 0,
    hairColor: '#000000',
    map: 'town',
    x: data.world.width / 2,
    y: data.world.height / 2,
    hp: 100,
    maxHp: 100,
    range: 90,
    lastAttackAt: 0,
    skillLastAt: {},
    atk: 10,
    matk: 0,
    def: 0,
    partyId: null,
    partyInvites: new Map(), // fromId -> expiresAt（同一人重複邀請覆蓋）
  };
  // 一個帳號只能登入一個角色：新連線進來，舊連線踢下線
  for (const [oldWs, oldPlayer] of players) {
    if (oldPlayer.userId === player.userId) {
      send(oldWs, { type: 'kicked', reason: '此帳號已在其他裝置登入' });
      try { oldWs.close(4002, 'duplicate-login'); } catch (e) { /* noop */ }
      players.delete(oldWs);
    }
  }
  players.set(ws, player);

  ws.on('message', (raw) => {
    let msg;
    try {
      msg = JSON.parse(raw.toString());
    } catch {
      return;
    }
    if (!msg || typeof msg.type !== 'string') return;

    switch (msg.type) {
      case 'ping':
        send(ws, { type: 'pong' });
        break;

      case 'join': {
        Object.assign(player, sanitizeCharacter(msg.character, player.username));
        const firstJoin = !player.joined;
        player.joined = true;
        send(ws, {
          type: 'welcome',
          playerId: player.id,
          players: presenceList(),
          monsters: monsterSnapshot(player.map),
          chat: chatHistory.slice(-CHAT_HISTORY_MAX),
          party: partyPayload(partyOf(player)),
        });
        if (partyOf(player)) sendPartyUpdate(partyOf(player));
        if (firstJoin) {
          broadcast({ type: 'system', text: `${player.name} 進入了艾爾蘭大陸。` }, (p) => p.id !== player.id);
        }
        broadcastPresence();
        break;
      }

      case 'move': {
        if (!player.joined) return;
        player.x = clampNumber(msg.x, 0, data.world.width, player.x);
        player.y = clampNumber(msg.y, 0, data.world.height, player.y);
        if (mapIds.has(msg.map)) player.map = msg.map;
        if (msg.maxHp !== undefined) player.maxHp = clampNumber(msg.maxHp, 1, 1000000, player.maxHp);
        if (msg.hp !== undefined) player.hp = clampNumber(msg.hp, 0, player.maxHp, player.hp);
        schedulePresenceBroadcast();
        break;
      }

      case 'attack':
        if (!player.joined) return;
        handleAttack(ws, player, msg);
        break;

      case 'chat': {
        if (!player.joined) return;
        const text = typeof msg.text === 'string' ? msg.text.trim().slice(0, 200) : '';
        if (!text) return;
        if (msg.channel === 'party') {
          const party = partyOf(player);
          if (!party) { sendSystem(ws, '🤝 你還沒有隊伍，先邀請朋友組隊吧！'); break; }
          const entry = { from: player.name, text, at: Date.now(), channel: 'party' };
          for (const id of party.members) {
            const found = playerById(id);
            if (found) send(found.ws, { type: 'chat', ...entry });
          }
          break;
        }
        const entry = { from: player.name, text, at: Date.now(), channel: 'world' };
        chatHistory.push(entry);
        if (chatHistory.length > CHAT_HISTORY_MAX) {
          chatHistory.splice(0, chatHistory.length - CHAT_HISTORY_MAX);
        }
        broadcast({ type: 'chat', ...entry });
        break;
      }

      case 'party_invite': {
        if (!player.joined) return;
        const target = playerById(Number(msg.targetId));
        if (!target || !target.player.joined) { sendSystem(ws, '🤝 對方不在線，無法邀請。'); break; }
        if (target.player.id === player.id) { sendSystem(ws, '🤝 不能邀請自己組隊。'); break; }
        if (target.player.partyId) { sendSystem(ws, `🤝 ${target.player.name} 已經有隊伍了。`); break; }
        const myParty = partyOf(player);
        if (myParty && myParty.members.size >= PARTY_MAX) { sendSystem(ws, `🤝 隊伍已滿（上限 ${PARTY_MAX} 人）。`); break; }
        target.player.partyInvites.set(player.id, Date.now() + PARTY_INVITE_TTL_MS);
        send(target.ws, {
          type: 'party_invite', fromId: player.id, fromName: player.name,
          level: player.level, job: player.job, expiresInMs: PARTY_INVITE_TTL_MS,
        });
        sendSystem(ws, `🤝 已邀請 ${target.player.name} 加入隊伍，等待對方回應…`);
        break;
      }

      case 'party_accept': {
        if (!player.joined) return;
        const fromId = Number(msg.fromId);
        const expiresAt = player.partyInvites.get(fromId);
        player.partyInvites.delete(fromId);
        if (!expiresAt || Date.now() > expiresAt) { sendSystem(ws, '🤝 這個組隊邀請已過期。'); break; }
        const inviter = playerById(fromId);
        if (!inviter || !inviter.player.joined) { sendSystem(ws, '🤝 邀請者已離線。'); break; }
        if (player.partyId) { sendSystem(ws, '🤝 你已經有隊伍了。'); break; }
        let party = partyOf(inviter.player);
        if (party && party.members.size >= PARTY_MAX) { sendSystem(ws, `🤝 對方隊伍已滿（上限 ${PARTY_MAX} 人）。`); break; }
        if (!party) {
          party = { id: nextPartyId++, leaderId: inviter.player.id, members: new Set([inviter.player.id]) };
          parties.set(party.id, party);
          inviter.player.partyId = party.id;
        }
        party.members.add(player.id);
        player.partyId = party.id;
        player.partyInvites.clear();
        for (const id of party.members) {
          const found = playerById(id);
          if (found) sendSystem(found.ws, `🤝 ${player.name} 加入了隊伍！（${party.members.size}/${PARTY_MAX} 人）`);
        }
        sendPartyUpdate(party);
        broadcastPresence();
        break;
      }

      case 'party_decline': {
        const fromId = Number(msg.fromId);
        player.partyInvites.delete(fromId);
        const inviter = playerById(fromId);
        if (inviter && inviter.player.joined) sendSystem(inviter.ws, `🤝 ${player.name} 拒絕了組隊邀請。`);
        break;
      }

      case 'party_leave': {
        if (!player.joined) return;
        const party = partyOf(player);
        if (!party) { sendSystem(ws, '🤝 你目前沒有隊伍。'); break; }
        leaveParty(player);
        sendSystem(ws, '🤝 你已離開隊伍。');
        send(ws, { type: 'party_update', party: null });
        if (parties.has(party.id)) {
          for (const id of party.members) {
            const found = playerById(id);
            if (found) sendSystem(found.ws, `🤝 ${player.name} 離開了隊伍。`);
          }
        }
        broadcastPresence();
        break;
      }

      case 'party_kick': {
        if (!player.joined) return;
        const party = partyOf(player);
        if (!party) { sendSystem(ws, '🤝 你目前沒有隊伍。'); break; }
        if (party.leaderId !== player.id) { sendSystem(ws, '🤝 只有隊長可以踢人。'); break; }
        const target = playerById(Number(msg.targetId));
        if (!target || target.player.id === player.id || !party.members.has(target.player.id)) {
          sendSystem(ws, '🤝 找不到這位隊員。'); break;
        }
        leaveParty(target.player);
        sendSystem(target.ws, '🤝 你已被隊長移出隊伍。');
        send(target.ws, { type: 'party_update', party: null });
        if (parties.has(party.id)) {
          for (const id of party.members) {
            const found = playerById(id);
            if (found) sendSystem(found.ws, `🤝 ${target.player.name} 已被移出隊伍。`);
          }
        }
        broadcastPresence();
        break;
      }

      default:
        break;
    }
  });

  const cleanup = () => {
    if (!players.has(ws)) return;
    leaveParty(player); // 斷線自動離隊（隊長轉移/人數不足解散）
    players.delete(ws);
    for (const monster of monsters) {
      if (monster.targetPlayerId === player.id) monster.targetPlayerId = null;
    }
    if (player.joined) broadcastPresence();
  };
  ws.on('close', cleanup);
  ws.on('error', cleanup);
});

// ---------------------------------------------------------------------------
// 怪物 AI 與定期廣播
// ---------------------------------------------------------------------------

const AI_TICK_MS = 250;
const MONSTER_ATTACK_INTERVAL_MS = 1200;
const AGGRO_RANGE = 360;
const LEASH_RANGE = 560;

function nearestPlayer(monster, maxDist) {
  let best = null;
  let bestDist = maxDist;
  for (const player of players.values()) {
    if (!player.joined || player.map !== monster.map || player.hp <= 0) continue;
    const dist = Math.hypot(player.x - monster.x, player.y - monster.y);
    if (dist < bestDist) {
      best = player;
      bestDist = dist;
    }
  }
  return best ? { player: best, dist: bestDist } : null;
}

function playerById(id) {
  for (const [ws, player] of players) {
    if (player.id === id) return { ws, player };
  }
  return null;
}

function moveToward(monster, tx, ty, speedPxPerSec, dtSec, stopDist) {
  const dx = tx - monster.x;
  const dy = ty - monster.y;
  const dist = Math.hypot(dx, dy);
  if (dist <= stopDist || dist === 0) return dist;
  const step = Math.min(speedPxPerSec * dtSec, dist - stopDist);
  monster.x += (dx / dist) * step;
  monster.y += (dy / dist) * step;
  monster.x = clampNumber(monster.x, 20, data.world.width - 20, monster.x);
  monster.y = clampNumber(monster.y, 20, data.world.height - 20, monster.y);
  return Math.hypot(tx - monster.x, ty - monster.y);
}

let lastAiAt = Date.now();
function aiTick() {
  const now = Date.now();
  const dtSec = Math.min(1, (now - lastAiAt) / 1000);
  lastAiAt = now;

  for (const monster of monsters) {
    if (!monster.alive) {
      if (now >= monster.respawnAt) {
        const pos = randomPos();
        monster.x = pos.x;
        monster.y = pos.y;
        monster.homeX = pos.x;
        monster.homeY = pos.y;
        monster.wanderX = pos.x;
        monster.wanderY = pos.y;
        monster.hp = monster.maxHp;
        monster.alive = true;
        monster.targetPlayerId = null;
        monster.contributions.clear();
      }
      continue;
    }

    const def = monster.def;
    const attackRange = 44 + (def.size || 24) / 2;
    const chaseSpeed = def.boss ? 46 : def.elite ? 56 : 72;

    // 決定追擊目標：
    // - 主動怪：追最近的玩家（AGGRO_RANGE 內）
    // - 非主動怪（小蜜蜂）：只反擊曾攻擊牠的玩家
    let target = null;
    // 先黏住既有仇恨目標（被打的反擊對象/正在追的玩家），
    // 不因另一個玩家稍微靠近就每 tick 換目標來回跑。
    if (monster.targetPlayerId != null) {
      const found = playerById(monster.targetPlayerId);
      const distTo = found ? Math.hypot(found.player.x - monster.x, found.player.y - monster.y) : Infinity;
      if (found && found.player.joined && found.player.map === monster.map && found.player.hp > 0 && distTo <= LEASH_RANGE) {
        target = found.player;
      } else {
        // 脫戰：玩家離開地圖/死亡/跑太遠就清仇恨與舊貢獻，不會隔很久回來又被追
        monster.contributions.delete(monster.targetPlayerId);
        monster.targetPlayerId = null;
      }
    }
    if (!target && def.aggressive) {
      const found = nearestPlayer(monster, AGGRO_RANGE);
      if (found) { target = found.player; monster.targetPlayerId = found.player.id; }
    }

    if (target) {
      const dist = moveToward(monster, target.x, target.y, chaseSpeed, dtSec, attackRange * 0.8);
      if (dist <= attackRange && now - monster.lastAttackAt >= MONSTER_ATTACK_INTERVAL_MS) {
        monster.lastAttackAt = now;
        const raw = def.atk * (0.9 + Math.random() * 0.2);
        const amount = Math.max(1, Math.round(raw * (100 / (100 + (target.def || 0)))));
        target.hp = Math.max(0, target.hp - amount);
        if (target.hp <= 0) {
          for (const m of monsters) if (m.targetPlayerId === target.id) m.targetPlayerId = null;
        }
        const found = playerById(target.id);
        if (found) send(found.ws, { type: 'damage', amount, monsterName: def.name });
        schedulePresenceBroadcast();
      }
    } else if (Math.hypot(monster.homeX - monster.x, monster.homeY - monster.y) > 280) {
      // 被追出太遠/漂移太遠：回出生點附近，不整張地圖亂跑
      moveToward(monster, monster.homeX, monster.homeY, 85, dtSec, 10);
    } else {
      // 閒置時在出生點附近緩慢遊蕩
      if (now >= monster.nextWanderAt) {
        monster.nextWanderAt = now + 3000 + Math.random() * 4000;
        monster.wanderX = clampNumber(monster.homeX + (Math.random() - 0.5) * 440, 60, data.world.width - 60, monster.x);
        monster.wanderY = clampNumber(monster.homeY + (Math.random() - 0.5) * 440, 60, data.world.height - 60, monster.y);
      }
      moveToward(monster, monster.wanderX, monster.wanderY, 22, dtSec, 4);
    }
  }
}

// 伺服器持續掛機：每分鐘替離線（或切到背景、心跳停止）的自動戰鬥角色結算一段收益，
// 經驗/金幣/掉落直接進存檔；玩家回來時看到累積報告。伺服器休眠期間則於下次登入一次結算。
let offlineTickRunning = false;
async function offlineAutoTick() {
  if (offlineTickRunning) return;
  offlineTickRunning = true;
  try {
    const now = Date.now();
    const onlineIds = new Set();
    for (const pl of players.values()) if (pl.joined) onlineIds.add(pl.userId);
    const all = await getAllSaves();
    for (const { userId, save } of all) {
      if (!save || !Array.isArray(save.characters)) continue;
      let changed = false;
      for (const c of save.characters) {
        if (!c || !c.offlineAuto || !c.offlineAuto.on) continue;
        // 玩家還連著（包含切到背景的分頁）就不在背景結算，避免結算 based on 舊存檔、
        // 玩家回來同步時把剛打到的進度蓋回去。切回畫面時由 GET /api/save 結算；
        // 關掉頁面（連線斷開）才由 tick 持續結算。
        if (onlineIds.has(userId)) continue;
        if (simulateOfflineAuto(c, now, { minSec: 15, keepGoing: true, mergeReport: true })) changed = true;
      }
      if (changed) { save.savedAt = now; await putSave(userId, save); }
    }
  } catch (e) { console.error('[offline-tick]', e.message); }
  offlineTickRunning = false;
}
setInterval(offlineAutoTick, 10 * 60 * 1000).unref(); // 10 分鐘一次，避免燒資料庫免費額度
setInterval(aiTick, AI_TICK_MS).unref();
setInterval(broadcastMonsters, 250).unref(); // 與 AI tick 同步，配合前端插值追怪不跳

// ---------------------------------------------------------------------------
// 啟動
// ---------------------------------------------------------------------------

initDb()
  .then(() => {
    server.listen(PORT, '0.0.0.0', () => {
      console.log(`《艾爾蘭物語》伺服器已啟動：http://localhost:${PORT}（db: ${usePostgres ? 'postgres' : 'local'}）`);
    });
  })
  .catch((err) => {
    console.error('[fatal] 資料庫初始化失敗，伺服器未啟動：', err);
    process.exit(1);
  });
