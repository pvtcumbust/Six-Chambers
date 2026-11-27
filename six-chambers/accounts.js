'use strict';
/*
 * Accounts, coins, items and crates for Six Chambers. No dependencies.
 *
 * Storage (chosen from environment variables):
 *   UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN   a hosted Redis over HTTPS (works on free hosts)
 *   DATA_DIR                                            JSON files on disk (default ./data; needs a persistent disk on most hosts)
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const CAT = require('./public/catalog.js');

const NAME_RE = /^[A-Za-z0-9_]{3,16}$/;
const MIN_PASS = 8, MAX_PASS = 100;
const SESSION_MS = 30 * 24 * 3600 * 1000, MAX_SESSIONS = 5;
const DAILY_CAP = { solo: 10, online: 40 };     // rewarded wins per UTC day
const scrypt = function (pass, salt) {
  return new Promise(function (resolve, reject) {
    crypto.scrypt(pass, salt, 64, { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }, function (e, k) { e ? reject(e) : resolve(k); });
  });
};
const sha = function (s) { return crypto.createHash('sha256').update(s).digest('hex'); };
const today = function () { return new Date().toISOString().slice(0, 10); };

function fileStore(dir) {
  const users = path.join(dir, 'users');
  fs.mkdirSync(users, { recursive: true });
  const fp = function (key) { return path.join(users, key + '.json'); };
  return {
    kind: 'file (' + path.resolve(dir) + ')',
    get: async function (key) {
      try { return JSON.parse(await fs.promises.readFile(fp(key), 'utf8')); }
      catch (e) { if (e.code === 'ENOENT') return null; throw e; }
    },
    put: async function (key, obj) {
      const tmp = fp(key) + '.' + process.pid + '.tmp';
      await fs.promises.writeFile(tmp, JSON.stringify(obj));
      await fs.promises.rename(tmp, fp(key));
    },
    create: async function (key, obj) {
      try { await fs.promises.writeFile(fp(key), JSON.stringify(obj), { flag: 'wx' }); return true; }
      catch (e) { if (e.code === 'EEXIST') return false; throw e; }
    }
  };
}

function upstashStore(url, token) {
  const base = url.replace(/\/+$/, '');
  async function cmd(args) {
    const r = await fetch(base, { method: 'POST', headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' }, body: JSON.stringify(args) });
    const j = await r.json().catch(function () { return {}; });
    if (!r.ok || j.error) throw new Error('upstash: ' + (j.error || r.status));
    return j.result;
  }
  const k = function (key) { return 'six:user:' + key; };
  return {
    kind: 'upstash redis',
    get: async function (key) { const v = await cmd(['GET', k(key)]); return v ? JSON.parse(v) : null; },
    put: async function (key, obj) { await cmd(['SET', k(key), JSON.stringify(obj)]); },
    create: async function (key, obj) { return (await cmd(['SET', k(key), JSON.stringify(obj), 'NX'])) === 'OK'; }
  };
}

module.exports = function createAccounts(opts) {
  opts = opts || {};
  let store;
  try { store = (opts.upstashUrl && opts.upstashToken) ? upstashStore(opts.upstashUrl, opts.upstashToken) : fileStore(opts.dataDir || path.join(__dirname, 'data')); }
  catch (e) {   // e.g. the data folder isn't writable: keep the site up, and report loudly instead of crashing
    const fail = async function () { throw e; };
    store = { kind: 'UNAVAILABLE (' + e.message + ')', get: fail, put: fail, create: fail };
  }
  const log = opts.log || function () {};
  const cache = new Map();            // key -> user object
  const pendingNames = new Set();
  const writes = new Set();           // in-flight saves (flushed on shutdown)
  const loginFails = new Map();       // key or ip -> { n, until }
  const regLog = new Map();           // ip -> [timestamps]
  let hashing = 0, waiting = 0;

  async function withHash(fn) {         // limit concurrent scrypt so logins can't pin the CPU
    if (waiting > 30) return { err: 'busy' };
    waiting++;
    while (hashing >= 3) await new Promise(function (r) { setTimeout(r, 25); });
    waiting--; hashing++;
    try { return await fn(); } finally { hashing--; }
  }

  function evict() {
    if (cache.size < 3000) return;
    for (const [k, u] of cache) { if (!u._refs && !u._dirty) { cache.delete(k); if (cache.size < 2500) break; } }
  }
  function persisted(u) {
    return { v: 1, name: u.name, salt: u.salt, hash: u.hash, created: u.created, coins: u.coins, owned: u.owned, loadout: u.loadout, stats: u.stats, sessions: u.sessions, day: u.day, capSolo: u.capSolo, capOnline: u.capOnline };
  }
  function hydrate(key, d) {
    const u = Object.assign({ coins: 0, owned: [], loadout: { hat: null, acc: null, skin: CAT.DEFAULT_SKIN }, stats: { wins: 0, matches: 0, crates: 0 }, sessions: [], day: today(), capSolo: 0, capOnline: 0 }, d);
    u.key = key; u._refs = 0; u._w = Promise.resolve(); u._dirty = false;
    return u;
  }
  async function getUser(key) {
    if (cache.has(key)) return cache.get(key);
    const d = await store.get(key);
    if (!d) return null;
    if (cache.has(key)) return cache.get(key);
    const u = hydrate(key, d); evict(); cache.set(key, u); return u;
  }
  function save(u) {
    u._dirty = true;
    const p = u._w.then(function () { return store.put(u.key, persisted(u)); }).then(function () { u._dirty = false; }, function (e) { log('save failed for ' + u.key + ': ' + e.message); });
    u._w = p; writes.add(p); p.then(function () { writes.delete(p); });
    return p;
  }
  function throttled(keys) {
    const now = Date.now();
    for (const k of keys) { const f = loginFails.get(k); if (f && f.until > now) return true; }
    return false;
  }
  function noteFail(keys) {
    const now = Date.now();
    keys.forEach(function (k) {
      const f = loginFails.get(k) || { n: 0, until: 0 };
      if (f.until && f.until <= now) { f.n = 0; f.until = 0; }
      if (++f.n >= 8) { f.until = now + 15 * 60 * 1000; }
      loginFails.set(k, f);
    });
    if (loginFails.size > 5000) loginFails.clear();
  }
  function newSession(u) {
    const token = crypto.randomBytes(32).toString('hex'), now = Date.now();
    u.sessions = u.sessions.filter(function (s) { return s.exp > now; }).slice(-(MAX_SESSIONS - 1));
    u.sessions.push({ h: sha(token), exp: now + SESSION_MS });
    return token;
  }
  function rollDay(u) { const d = today(); if (u.day !== d) { u.day = d; u.capSolo = 0; u.capOnline = 0; } }

  function me(u) { rollDay(u); return { name: u.name, coins: u.coins, owned: u.owned.slice(), loadout: Object.assign({}, u.loadout), stats: Object.assign({}, u.stats) }; }
  function look(u) { return u ? { name: u.name, hat: u.loadout.hat, acc: u.loadout.acc, skin: u.loadout.skin || CAT.DEFAULT_SKIN } : null; }

  async function register(ip, name, pass) {
    name = typeof name === 'string' ? name.trim() : '';
    if (!NAME_RE.test(name)) return { err: 'bad_name' };
    if (typeof pass !== 'string' || pass.length < MIN_PASS || pass.length > MAX_PASS) return { err: 'bad_pass' };
    const now = Date.now(), recent = (regLog.get(ip) || []).filter(function (t) { return now - t < 3600 * 1000; });
    if (recent.length >= 5) return { err: 'too_many' };
    const key = name.toLowerCase();
    if (pendingNames.has(key) || cache.has(key)) return { err: 'taken' };
    pendingNames.add(key);
    try {
      const h = await withHash(async function () {
        const salt = crypto.randomBytes(16).toString('hex');
        return { salt: salt, hash: (await scrypt(pass, salt)).toString('hex') };
      });
      if (h.err) return h;
      const u = hydrate(key, { name: name, salt: h.salt, hash: h.hash, created: now });
      const token = newSession(u);
      if (!(await store.create(key, persisted(u)))) return { err: 'taken' };
      recent.push(now); regLog.set(ip, recent);
      evict(); cache.set(key, u);
      return { user: u, token: token };
    } finally { pendingNames.delete(key); }
  }
  async function login(ip, name, pass) {
    name = typeof name === 'string' ? name.trim() : '';
    const key = name.toLowerCase(), tk = ['n:' + key, 'i:' + ip];
    if (throttled(tk)) return { err: 'locked' };
    if (!NAME_RE.test(name) || typeof pass !== 'string' || pass.length > MAX_PASS) { noteFail(tk); return { err: 'denied' }; }
    const u = await getUser(key);
    const r = await withHash(async function () {
      // always hash, even for unknown names, so timing doesn't reveal which names exist
      const salt = u ? u.salt : '00'.repeat(16), got = await scrypt(pass, salt);
      return { ok: !!u && crypto.timingSafeEqual(got, Buffer.from(u.hash, 'hex')) };
    });
    if (r.err) return r;
    if (!r.ok) { noteFail(tk); return { err: 'denied' }; }
    loginFails.delete('n:' + key);
    const token = newSession(u); save(u);
    return { user: u, token: token };
  }
  async function resume(ip, name, token) {
    name = typeof name === 'string' ? name.trim() : '';
    const key = name.toLowerCase();
    if (!NAME_RE.test(name) || typeof token !== 'string' || token.length !== 64 || throttled(['i:' + ip])) return { err: 'denied' };
    const u = await getUser(key);
    const h = sha(token), now = Date.now();
    if (!u || !u.sessions.some(function (s) { return s.exp > now && crypto.timingSafeEqual(Buffer.from(s.h, 'hex'), Buffer.from(h, 'hex')); })) { noteFail(['i:' + ip]); return { err: 'denied' }; }
    return { user: u };
  }
  function logout(u, token) {
    if (!u || typeof token !== 'string') return;
    const h = sha(token); u.sessions = u.sessions.filter(function (s) { return s.h !== h; }); save(u);
  }

  function buy(u, id) {
    const it = CAT.byId[id];
    if (!it || it.admin || it.slot === 'skin' || !it.price) return { err: 'invalid' };
    if (u.owned.indexOf(id) >= 0) return { err: 'owned' };
    if (u.coins < it.price) return { err: 'poor' };
    u.coins -= it.price; u.owned.push(id); save(u); return { ok: true };
  }
  function pickDrop(crate) {
    let roll = crypto.randomInt(0, 10000), rarity = 'common';
    for (const r of CAT.RARITIES) { const w = crate.odds[r] || 0; if (roll < w) { rarity = r; break; } roll -= w; }
    const pool = CAT.items.filter(function (i) { return i.slot === 'skin' && !i.free && !i.admin && i.rarity === rarity; });
    return pool[crypto.randomInt(0, pool.length)];
  }
  function openCrate(u, crateId) {
    const cr = CAT.crateById[crateId];
    if (!cr) return { err: 'invalid' };
    if (u.coins < cr.price) return { err: 'poor' };
    u.coins -= cr.price;
    const it = pickDrop(cr), dupe = u.owned.indexOf(it.id) >= 0;
    let refund = 0;
    if (dupe) { refund = CAT.REFUND[it.rarity]; u.coins += refund; } else u.owned.push(it.id);
    u.stats.crates++; save(u);
    return { ok: true, drop: { id: it.id, dupe: dupe, refund: refund } };
  }
  function equip(u, slot, id) {
    if (CAT.SLOTS.indexOf(slot) < 0) return { err: 'invalid' };
    if (id === null || id === undefined) id = slot === 'skin' ? CAT.DEFAULT_SKIN : null;
    if (id !== null) {
      const it = CAT.byId[id];
      if (!it || it.slot !== slot) return { err: 'invalid' };
      if (!it.free && u.owned.indexOf(id) < 0) return { err: 'not_owned' };
    }
    u.loadout[slot] = id; save(u); return { ok: true };
  }
  function recordMatch(u, won, category) {
    rollDay(u); u.stats.matches++;
    let awarded = 0, capped = false;
    if (won) {
      u.stats.wins++;
      const field = category === 'online' ? 'capOnline' : 'capSolo';
      if (u[field] < DAILY_CAP[category]) { u[field]++; awarded = CAT.WIN_COINS; u.coins += awarded; } else capped = true;
    }
    save(u); return { awarded: awarded, capped: capped };
  }
  async function selfTest() {
    try {
      const k = 'selftest-probe', stamp = String(Date.now());      // '-' can never be in a username, so this can't collide
      await store.put(k, { probe: stamp });
      const back = await store.get(k);
      if (!back || back.probe !== stamp) throw new Error('wrote a value but could not read it back');
      return { ok: true, kind: store.kind };
    } catch (e) { return { ok: false, kind: store.kind, err: e.message }; }
  }
  async function adminGrant(name, amount) {
    const u = await getUser(String(name || '').trim().toLowerCase());
    amount = Math.trunc(Number(amount));
    if (!u) return { err: 'no_user' };
    if (!isFinite(amount) || Math.abs(amount) > 100000) return { err: 'invalid' };
    u.coins = Math.max(0, u.coins + amount); save(u); return { user: u };
  }
  async function adminSetPass(name, pass) {
    const u = await getUser(String(name || '').trim().toLowerCase());
    if (!u) return { err: 'no_user' };
    if (typeof pass !== 'string' || pass.length < MIN_PASS || pass.length > MAX_PASS) return { err: 'bad_pass' };
    const h = await withHash(async function () { const salt = crypto.randomBytes(16).toString('hex'); return { salt: salt, hash: (await scrypt(pass, salt)).toString('hex') }; });
    if (h.err) return h;
    u.salt = h.salt; u.hash = h.hash; u.sessions = []; loginFails.delete('n:' + u.key); save(u); return { user: u };
  }
  function flush(ms) {
    return Promise.race([Promise.all(Array.from(writes)), new Promise(function (r) { setTimeout(r, ms || 4000); })]);
  }

  // give or take any catalog item (admin items can only ever arrive this way)
  async function adminGiveItem(name, itemId, take) {
    const u = await getUser(String(name || '').trim().toLowerCase());
    if (!u) return { err: 'no_user' };
    const it = CAT.byId[String(itemId || '')];
    if (!it || it.free) return { err: 'invalid' };
    const at = u.owned.indexOf(it.id);
    if (take) {
      if (at < 0) return { err: 'not_owned' };
      u.owned.splice(at, 1);
      if (u.loadout[it.slot] === it.id) u.loadout[it.slot] = it.slot === 'skin' ? CAT.DEFAULT_SKIN : null;
    } else {
      if (at >= 0) return { err: 'owned' };
      u.owned.push(it.id);
    }
    save(u); return { user: u, item: it };
  }
  return { selfTest: selfTest, adminGrant: adminGrant, adminGiveItem: adminGiveItem, adminSetPass: adminSetPass, store: store, register: register, login: login, resume: resume, logout: logout, me: me, look: look, buy: buy, openCrate: openCrate, equip: equip, recordMatch: recordMatch, flush: flush, attach: function (u) { u._refs++; }, detach: function (u) { u._refs = Math.max(0, u._refs - 1); }, save: save, getUser: getUser };
};
