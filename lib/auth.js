import crypto from 'node:crypto';
import { cmd, getJSON, setJSON, hsetJSON, logEvent } from './db.js';
import { DEFAULT_CFG, PERIODS_VERSION, MIGRATIONS, DATA_IMPORTS, UNLOCKS } from './defaults.js';

const SECRET = process.env.APP_SECRET || 'dev-secret-cambiar';
const b64 = (b) => Buffer.from(b).toString('base64url');
const mac = (s) => crypto.createHmac('sha256', SECRET).update(s).digest('base64url');

// Clave del link de solo lectura para los jefes (Juanma y Feli). Cambiar 'v1' invalida los links viejos.
export const jefesKey = () => mac('jefes-v1');
export const hashPin = (name, pin) => crypto.createHash('sha256').update(`${SECRET}:${name}:${pin}`).digest('hex');
export function sign(payload, days = 45) {
  const body = b64(JSON.stringify({ ...payload, exp: Date.now() + days * 864e5 }));
  return body + '.' + mac(body);
}
export function verify(tok) {
  if (!tok || !tok.includes('.')) return null;
  const [body, sig] = tok.split('.');
  const good = mac(body);
  if (sig.length !== good.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(good))) return null;
  const p = JSON.parse(Buffer.from(body, 'base64url').toString());
  return p.exp > Date.now() ? p : null;
}
export function authOf(req, allowViewer = false) {
  const h = req.headers.authorization || '';
  const p = verify(h.startsWith('Bearer ') ? h.slice(7) : req.query?.token);
  // Los usuarios de solo lectura (Juanma, Feli) solo sirven para /api/jefes.
  return p && p.role === 'viewer' && !allowViewer ? null : p;
}
export async function getCfg() {
  let cfg = await getJSON('cfg');
  if (!cfg) { cfg = { ...structuredClone(DEFAULT_CFG), pins: {}, applied: MIGRATIONS.map((m) => m.id) }; await setJSON('cfg', cfg); return cfg; }
  let changed = false;
  if ((cfg.periodsVersion || 1) < PERIODS_VERSION) {
    // Actualización de etapas definida en el código (horarios de temporada nuevos).
    cfg.periods = DEFAULT_CFG.periods; cfg.periodsVersion = PERIODS_VERSION; changed = true;
  }
  // Cambios puntuales de equipo o PIN definidos en el código; cada uno se aplica una sola vez.
  cfg.applied = cfg.applied || [];
  for (const m of MIGRATIONS) if (!cfg.applied.includes(m.id)) { m.run(cfg); cfg.applied.push(m.id); changed = true; }
  for (const im of DATA_IMPORTS) {
    if (cfg.applied.includes(im.id)) continue;
    const skipped = [];
    for (const [week, name, days, status] of im.rows) {
      const raw = await cmd('HGET', 'week:' + week, name);
      const cur = raw ? JSON.parse(raw) : null;
      if (cur && cur.days && cur.days.some(Boolean) && !cur.imported) { skipped.push(name + ' ' + week); continue; }
      const now = new Date().toISOString();
      await hsetJSON('week:' + week, name, { loc: im.loc, days, status, forced: false, imported: true, updatedAt: now, confirmedAt: status === 'draft' ? null : now });
    }
    await logEvent({ type: 'import', name: 'planilla', by: 'sistema', week: im.rows[0][0], loc: im.loc, note: skipped.length ? 'No se pisó: ' + skipped.join(', ') : 'ok' });
    cfg.applied.push(im.id); changed = true;
  }
  for (const u of UNLOCKS) {
    if (cfg.applied.includes(u.id)) continue;
    const opened = [];
    for (const name of Object.keys(cfg.people)) {
      const raw = await cmd('HGET', 'week:' + u.week, name);
      const cur = raw ? JSON.parse(raw) : null;
      if (!cur || cur.status !== 'locked' || (u.loc && cur.loc !== u.loc)) continue;
      await hsetJSON('week:' + u.week, name, { ...cur, status: 'draft', updatedAt: new Date().toISOString() });
      opened.push(name);
    }
    await logEvent({ type: 'reopen', name: opened.join(', ') || '-', by: 'sistema', week: u.week, loc: u.loc, note: 'Semana reabierta para que la confirmen' });
    cfg.applied.push(u.id); changed = true;
  }
  if (changed) await setJSON('cfg', cfg);
  return cfg;
}
// PIN inicial de todos: 0000. Cada uno lo puede cambiar desde la web ("Cambiar PIN").
export const DEFAULT_PIN = '0000';
export const pinOk = (cfg, name, pin) => (cfg.pins[name] ? safeEq(hashPin(name, String(pin)), cfg.pins[name]) : String(pin) === DEFAULT_PIN);
export const usesDefaultPin = (cfg, name) => !cfg.pins[name];
export const publicCfg = (cfg) => { const { pins, adminHash, teamHash, viewerPins, ...rest } = cfg; return rest; };
export const adminHashOf = (pin) => hashPin('__admin__', String(pin));
export const validAdminPin = (p) => typeof p === 'string' && p.length >= 6 && p.length <= 64;
export const validStaffPin = (p) => /^\d{4}$/.test(String(p));
export const safeEq = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && crypto.timingSafeEqual(x, y); };
export async function throttle(key) {
  const n = await cmd('INCR', 'fail:' + key);
  if (n === 1) await cmd('EXPIRE', 'fail:' + key, 900);
  return n;
}
export const clearThrottle = (key) => cmd('DEL', 'fail:' + key);
export const json = (res, code, obj) => { res.statusCode = code; res.setHeader('content-type', 'application/json; charset=utf-8'); res.setHeader('cache-control', 'no-store'); res.end(JSON.stringify(obj)); };
export async function body(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') return JSON.parse(req.body || '{}');
  const chunks = [];
  for await (const c of req) chunks.push(c);
  return JSON.parse(Buffer.concat(chunks).toString() || '{}');
}
