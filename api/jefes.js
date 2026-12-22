import { getCfg, publicCfg, jefesKey, safeEq, json } from '../lib/auth.js';
import { hgetall } from '../lib/db.js';
import { isMonday, mondayOf, todayUY } from '../public/rules.js';

// Vista de solo lectura para Juanma y Feli: se entra con el link que copia Martín desde el panel (?k=...).
export default async function handler(req, res) {
  try {
    if (!safeEq(String(req.query?.k || ''), jefesKey())) return json(res, 403, { error: 'Link inválido. Pedile a Martín el link nuevo.' });
    const today = todayUY();
    const week = req.query?.week || mondayOf(today);
    if (!isMonday(week)) return json(res, 400, { error: 'La semana tiene que empezar un lunes.' });
    const cfg = publicCfg(await getCfg());
    const entries = await hgetall('week:' + week);
    const extras = Object.values(await hgetall('extra:' + week)).filter((x) => x.status !== 'rechazada')
      .map(({ name, loc, date, from, to, hours, status, reason }) => ({ name, loc, date, from, to, hours, status, reason }))
      .sort((a, b) => (a.date + a.from).localeCompare(b.date + b.from));
    const { applied, ...rest } = cfg;
    json(res, 200, { week, today, cfg: rest, entries, extras });
  } catch (e) { json(res, 500, { error: e.message }); }
}
