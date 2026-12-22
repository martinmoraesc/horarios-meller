import { getCfg, publicCfg, jefesKey, safeEq, json, body, authOf, sign, hashPin, throttle, clearThrottle, validStaffPin, DEFAULT_PIN } from '../lib/auth.js';
import { hgetall, setJSON, logEvent } from '../lib/db.js';
import { isMonday, mondayOf, todayUY } from '../public/rules.js';

// Vista de solo lectura para Juanma y Feli.
// Se entra con usuario (Juanma / Feli) + PIN de 4 números, o con el link viejo (?k=...).
export const VIEWERS = ['Juanma', 'Feli'];
const viewerPinOk = (cfg, name, pin) => {
  const h = (cfg.viewerPins || {})[name];
  return h ? safeEq(hashPin('viewer:' + name, String(pin)), h) : String(pin) === DEFAULT_PIN;
};

export default async function handler(req, res) {
  try {
    const cfg = await getCfg();
    if (req.method === 'POST') {
      const b = await body(req);
      const name = String(b.name || '');
      if (!VIEWERS.includes(name)) return json(res, 404, { error: 'Usuario no encontrado.' });
      if ((await throttle('viewer:' + name)) > 8) return json(res, 429, { error: 'Demasiados intentos. Probá en 15 minutos.' });
      if (!viewerPinOk(cfg, name, b.pin)) return json(res, 401, { error: 'PIN incorrecto.' });
      const isDefault = !(cfg.viewerPins || {})[name];
      if (isDefault || b.newPin) {
        // Primera vez (PIN 0000): tiene que elegir su PIN antes de entrar.
        if (!b.newPin) return json(res, 200, { needPin: true });
        if (!validStaffPin(b.newPin) || String(b.newPin) === DEFAULT_PIN) return json(res, 400, { error: 'Elegí un PIN de 4 números (que no sea 0000).' });
        cfg.viewerPins = { ...(cfg.viewerPins || {}), [name]: hashPin('viewer:' + name, String(b.newPin)) };
        await setJSON('cfg', cfg);
        await logEvent({ type: 'viewer-pin', name, by: name });
      }
      await clearThrottle('viewer:' + name);
      return json(res, 200, { token: sign({ role: 'viewer', name }, 90), name });
    }
    const who = authOf(req, true);
    const okUser = who && (who.role === 'viewer' || who.role === 'admin');
    if (!okUser && !safeEq(String(req.query?.k || ''), jefesKey())) return json(res, 403, { error: 'Entrá con tu usuario y PIN.', login: true });
    const today = todayUY();
    const week = req.query?.week || mondayOf(today);
    if (!isMonday(week)) return json(res, 400, { error: 'La semana tiene que empezar un lunes.' });
    const pub = publicCfg(cfg);
    const entries = await hgetall('week:' + week);
    const extras = Object.values(await hgetall('extra:' + week)).filter((x) => x.status !== 'rechazada')
      .map(({ name, loc, date, from, to, hours, status, reason }) => ({ name, loc, date, from, to, hours, status, reason }))
      .sort((a, b) => (a.date + a.from).localeCompare(b.date + b.from));
    const { applied, viewerPins, ...rest } = pub;
    json(res, 200, { week, today, cfg: rest, entries, extras, me: okUser ? who.name : null });
  } catch (e) { json(res, 500, { error: e.message }); }
}
