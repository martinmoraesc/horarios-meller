import { DEFAULT_CFG as cfg } from '../lib/defaults.js';
import * as R from '../public/rules.js';
function run(week, loc, names, order) {
  const entries = {};
  for (const n of order || names) {
    const p = cfg.people[n]; p.locs = p.locs;
    const days = R.autoFill(cfg, n, loc, week, entries, null);
    const e = { loc, days, status: 'confirmed' };
    const chk = R.checkConfirm(cfg, n, e, entries, null, week);
    entries[n] = e;
    console.log(n, R.hoursOf(days), chk.ok ? 'ok' : chk.errors[0]);
  }
  const g = R.gapsOf(cfg, loc, week, entries);
  console.log(week, loc, 'gap h', R.gapHours(g), g.map(x => `${R.DS[x.dow]} ${R.fmt(x.from)}-${R.fmt(x.to)} -${x.missing}`).join(' | '));
  return entries;
}
const lb = ['Edu','Emi','Maia','Martu','Agus','Tomi','Giani'];
run('2026-12-21','LB',lb);
run('2026-12-21','LB',lb,[...lb].reverse());
run('2026-12-07','LB',['Edu','Emi','Maia']);
run('2026-12-14','LB',['Edu','Emi','Maia','Martu','Agus','Tomi','Giani']);
run('2027-01-04','KUL',['Isa','Meli']);
run('2027-01-11','KUL',['Isa','Meli']);
run('2026-12-21','KUL',['Isa','Meli','Vicky']);
run('2026-11-16','LB',['Edu','Emi']);

// Etapa 14-25/12: viernes a domingo hasta las 22, lunes a jueves hasta las 19, libres entre lunes y miércoles.
{
  const reqs = R.weekReq(cfg, 'LB', '2026-12-14');
  const closes = reqs.map((r) => r.close).join(',');
  console.log(closes === '19,19,19,19,22,22,22' ? 'ok' : 'MAL', 'cierres de la semana del 14/12:', closes);
  const entries = run('2026-12-14', 'LB', ['Edu', 'Emi', 'Maia', 'Martu', 'Agus', 'Tomi']);
  const libres = Object.entries(entries).map(([n, e]) => [n, e.days.map((d, i) => (d ? null : i)).filter((i) => i !== null)]);
  console.log(libres.every(([n, l]) => l.every((i) => i <= 2)) ? 'ok' : 'MAL', 'libres:', libres.map(([n, l]) => n + ' ' + l.map((i) => R.DS[i]).join('/')).join(' | '));
  const bad = { loc: 'LB', days: [[10, 17], [10, 17], [10, 17], null, [10, 17], [13, 20], [13, 20]], status: 'confirmed' };
  const pc = R.personalCheck(cfg, 'Emi', bad, null, '2026-12-14');
  console.log(pc.soft.some((e) => e.startsWith('Jueves')) && !pc.hard.some((e) => e.startsWith('Jueves')) ? 'ok' : 'MAL', 'libre el jueves queda como aviso (no frena):', pc.soft.find((e) => e.startsWith('Jueves')));
}

{
  const e = { loc: 'LB', days: [[10, 18], null, [10, 12], [10, 18], [9, 19], [16, 24], null], status: 'confirmed' };
  const c = R.checkConfirm(cfg, 'Maia', e, {}, [16, 24], '2026-12-28');
  console.log(c.ok && c.errors.length === 0 ? 'ok' : 'MAL', 'sin trabas: dos libres, medio día y turno largo confirman igual; avisos:', c.soft.length);
}
