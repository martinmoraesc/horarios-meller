// Configuración inicial: se guarda en la base la primera vez y después se edita desde el panel.
const wk = (open, close, mn, ideal = []) => ({ open, close, mn, ideal });
export const PERIODS_VERSION = 10;
export const DEFAULT_CFG = {
  periodsVersion: 10,
  locs: { LB: { name: 'La Barra' }, KUL: { name: 'Kul Store' } },
  rules: { minRest: 12, maxDay: 8, minShift: 4, maxDays: 6, minWeekendDays: 1, breakAfter: 7, breakHours: 1 },
  periods: [
    // Días especiales de las fiestas (van primero: mandan sobre la etapa general de esas fechas).
    ...['2026-12-24', '2026-12-31'].map((d) => ({ id: 'lb-' + d.slice(5), loc: 'LB', from: d, to: d, note: (d.endsWith('24') ? '24/12' : '31/12') + ': de 10 a 19',
      weekday: wk(10, 19, [[10, 13, 1], [13, 19, 2]]), weekend: wk(10, 19, [[10, 13, 1], [13, 19, 2]]) })),
    { id: 'lb-12-25', loc: 'LB', from: '2026-12-25', to: '2026-12-25', note: '25/12: de 15 a 22',
      weekday: wk(15, 22, [[15, 22, 2]], [[17, 22, 3]]), weekend: wk(15, 22, [[15, 22, 2]], [[17, 22, 3]]) },
    { id: 'lb-01-01', loc: 'LB', from: '2027-01-01', to: '2027-01-01', note: '1/1: abre a las 15, hasta las 00:00',
      weekday: wk(15, 24, [[15, 22, 2], [22, 24, 2]], [[17, 22, 3]]), weekend: wk(15, 24, [[15, 22, 2], [22, 24, 2]], [[17, 22, 3]]) },
    ...['2026-12-24', '2026-12-31'].map((d) => ({ id: 'kul-' + d.slice(5), loc: 'KUL', from: d, to: d, note: (d.endsWith('24') ? '24/12' : '31/12') + ': Kul de 10 a 20',
      weekday: wk(10, 20, [[10, 20, 1]], [[14, 20, 2]]), weekend: wk(10, 20, [[10, 20, 1]], [[14, 20, 2]]) })),
    ...['2026-12-25', '2027-01-01'].map((d) => ({ id: 'kul-' + d.slice(5), loc: 'KUL', from: d, to: d, note: (d.endsWith('25') ? '25/12' : '1/1') + ': Kul de 17 a 23',
      weekday: wk(17, 23, [[17, 23, 1]], [[17, 23, 2]]), weekend: wk(17, 23, [[17, 23, 1]], [[17, 23, 2]]) })),
    { id: 'lb-nov', loc: 'LB', from: '2026-11-01', to: '2026-11-30', note: 'Horario actual',
      weekday: wk(10, 19, [[10, 19, 1]]), weekend: wk(10, 19, [[10, 19, 1]]) },
    { id: 'lb-dic1', loc: 'LB', from: '2026-12-01', to: '2026-12-11', note: 'Fines de semana hasta las 21',
      weekday: wk(10, 19, [[10, 15, 1], [15, 18, 2], [18, 19, 1]]),
      weekend: wk(10, 21, [[10, 14, 1], [14, 21, 2]]) },
    { id: 'lb-dic2', loc: 'LB', from: '2026-12-12', to: '2026-12-13', note: 'Martu fija desde el domingo 13; fines de semana hasta las 21',
      weekday: wk(10, 19, [[10, 13, 1], [13, 19, 2]]),
      weekend: wk(10, 21, [[10, 13, 1], [13, 17, 2], [17, 19, 3], [19, 21, 2]]) },
    { id: 'lb-sem', loc: 'LB', from: '2026-12-14', to: '2026-12-20', note: 'Vie a dom hasta las 22, lun a jue hasta las 19; libres entre lunes y miércoles', offDays: [0, 1, 2],
      weekday: wk(10, 19, [[10, 13, 1], [13, 19, 2]]),
      friday: wk(10, 22, [[10, 13, 1], [13, 22, 2]]),
      weekend: wk(10, 22, [[10, 13, 1], [13, 17, 2], [17, 19, 3], [19, 22, 2]]) },
    { id: 'lb-22', loc: 'LB', from: '2026-12-21', to: '2026-12-24', note: 'Esta semana todos los días de 10 a 22',
      weekday: wk(10, 22, [[10, 13, 1], [13, 22, 2]]),
      weekend: wk(10, 22, [[10, 13, 1], [13, 17, 2], [17, 19, 3], [19, 22, 2]]) },
    { id: 'lb-full', loc: 'LB', from: '2026-12-26', to: '2027-01-06', note: 'Todos los días de 10 a 00:00. Del 26/12 al 6/1 lo ideal es trabajar de corrido (opcional): el séptimo día son horas extra', sevenOpt: true,
      weekday: wk(10, 24, [[10, 13, 2], [13, 17, 2], [17, 22, 3], [22, 24, 2]], [[17, 22, 4]]),
      weekend: wk(10, 24, [[10, 13, 2], [13, 17, 3], [17, 22, 4], [22, 24, 2]], [[17, 22, 5]]) },
    { id: 'lb-ene', loc: 'LB', from: '2027-01-07', to: '2027-01-17', note: 'Todos los días de 10 a 00:00, con día libre',
      weekday: wk(10, 24, [[10, 13, 2], [13, 17, 2], [17, 22, 3], [22, 24, 2]], [[17, 22, 4]]),
      weekend: wk(10, 24, [[10, 13, 2], [13, 17, 3], [17, 22, 4], [22, 24, 2]], [[17, 22, 5]]) },
    { id: 'kul-dic1', loc: 'KUL', from: '2026-12-01', to: '2026-12-14', note: 'Kul 10 a 21',
      weekday: wk(10, 21, [[10, 21, 1]], [[17, 21, 2]]), weekend: wk(10, 21, [[10, 21, 1]], [[14, 21, 2]]) },
    { id: 'kul-full', loc: 'KUL', from: '2026-12-15', to: '2027-02-15', note: 'Kul 10 a 23',
      weekday: wk(10, 23, [[10, 23, 1]], [[17, 23, 2]]), weekend: wk(10, 23, [[10, 23, 1]], [[14, 23, 2]]) },
  ],
  people: {
    Edu: { locs: ['LB'], hours: 44, maxEnd: 19, maxEndOn: { '2026-12-05': 21 } },
    Emi: { locs: ['LB'], hours: 44 },
    Maia: { locs: ['LB'], hours: 44, from: '2026-12-01' },
    Martu: { locs: ['LB'], hours: 42, from: '2026-12-13', extraDates: ['2026-12-05', '2026-12-06'], weekHours: { '2026-11-30': 8 } },
    Agus: { locs: ['LB'], hours: 42, from: '2026-12-16' },
    Tomi: { locs: ['LB'], hours: 42, from: '2026-12-16' },
    Giani: { locs: ['LB'], hours: 42, from: '2026-12-20' },
    Manu: { locs: ['LB'], hours: 42, from: '2026-12-26' },
    Isa: { locs: ['KUL'], hours: 39, from: '2026-12-07' },
    Meli: { locs: ['KUL'], hours: 39, from: '2026-12-07' },
    Vicky: { locs: ['KUL'], hours: 39, from: '2026-12-17' },
  },
};

// Cambios puntuales sobre la configuración que ya está guardada en la base (se aplican una sola vez).
export const MIGRATIONS = [
  { id: '2026-12-27-manu-lb', run(cfg) { cfg.people.Manu = cfg.people.Manu || { locs: ['LB'], hours: 42, from: '2026-12-26' }; } },
  { id: '2026-12-22-kul-desde-7-12', run(cfg) { for (const n of ['Isa', 'Meli']) if (cfg.people[n]) cfg.people[n].from = '2026-12-07'; } },
  {
    id: '2026-12-14-kul-isa-meli-vicky',
    run(cfg) {
      // Isa y Meli ya arrancaron en el Kul; Vicky entra el 17/12 con el mismo horario (6,5 h por día, 39 h).
      const P = cfg.people;
      for (const n of ['Isa', 'Meli']) if (P[n]) P[n].from = '2026-12-14';
      P.Vicky = P.Vicky || { locs: ['KUL'], hours: 39, from: '2026-12-17' };
    },
  },
  {
    id: '2026-12-14-giani-20-sin-nic',
    run(cfg) {
      // Nic no va a ir; Giani arranca el 20/12.
      delete cfg.people.Nic;
      if (cfg.pins) delete cfg.pins.Nic;
      if (cfg.people.Giani) cfg.people.Giani.from = '2026-12-20';
    },
  },
  {
    id: '2026-12-13-corte-desde-7h',
    run(cfg) {
      // Los turnos de hasta 7 h van corridos (ej. 17 a 00); el corte de 1 h queda para los más largos (10 a 19 = 8 h).
      if (!cfg.rules.breakAfter || cfg.rules.breakAfter === 6) cfg.rules.breakAfter = 7;
    },
  },
  {
    id: '2026-12-04-descanso',
    run(cfg) {
      // Los turnos de más de 6 h incluyen 1 h de descanso que no cuenta como trabajada.
      cfg.rules = { breakAfter: 6, breakHours: 1, ...cfg.rules };
    },
  },
  {
    id: '2026-12-01-equipo-y-pin',
    run(cfg) {
      const P = cfg.people;
      // Todos arrancan con PIN 0000 (lo pueden cambiar desde la web).
      cfg.pins = {};
      // Gala no va; en su lugar entra Nic. Giani se suma a La Barra.
      if (P.Gala) { P.Nic = P.Nic || { ...P.Gala }; delete P.Gala; }
      P.Nic = P.Nic || { locs: ['LB', 'KUL'], hours: 42, from: '2026-12-16' };
      P.Giani = P.Giani || { locs: ['LB'], hours: 42, from: '2026-12-16' };
      // Martu: sábado 5 y domingo 6 de 17 a 21, y fija desde el domingo 13.
      if (P.Martu) Object.assign(P.Martu, { from: '2026-12-13', extraDates: ['2026-12-05', '2026-12-06'], weekHours: { ...(P.Martu.weekHours || {}), '2026-11-30': 8 } });
      // Edu: el sábado 5 entra más tarde y cubre hasta las 21.
      if (P.Edu) P.Edu.maxEndOn = { ...(P.Edu.maxEndOn || {}), '2026-12-05': 21 };
      const lb2 = cfg.periods.find((p) => p.id === 'lb-dic2');
      if (lb2 && lb2.note === 'Se suma Martu; fines de semana hasta las 21') lb2.note = 'Martu fija desde el domingo 13; fines de semana hasta las 21';
    },
  },
];

// Cargas de horarios hechas desde el código (por ejemplo, la planilla del Kul), una sola vez cada una.
// No pisan una semana que la persona ya haya cargado por su cuenta en la app.
const A = [10, 16.5], P = [14.5, 21], N = [16.5, 23], M = [13.5, 20], F = [17, 23];
export const DATA_IMPORTS = [{
  id: '2026-12-22-kul-planilla',
  loc: 'KUL',
  rows: [
    ['2026-12-07', 'Meli', [A, A, A, A, A, A, P], 'locked'],
    ['2026-12-07', 'Isa', [P, P, P, P, P, P, A], 'locked'],
    ['2026-12-14', 'Meli', [A, A, null, P, P, P, P], 'locked'],
    ['2026-12-14', 'Isa', [P, P, null, A, A, P, A], 'locked'],
    ['2026-12-14', 'Vicky', [null, null, null, P, P, A, P], 'locked'],
    ['2026-12-21', 'Meli', [A, A, N, M, F, A, N], 'confirmed'],
    ['2026-12-21', 'Isa', [P, N, A, M, F, N, A], 'confirmed'],
    ['2026-12-21', 'Vicky', [P, N, N, A, null, N, null], 'confirmed'],
    ['2026-12-28', 'Isa', [null, null, null, [10, 20], null, A, null], 'draft'],
    ['2026-12-28', 'Meli', [null, null, null, M, null, null, null], 'draft'],
    ['2026-12-28', 'Vicky', [null, null, null, null, F, null, A], 'draft'],
  ],
}];

// Reaperturas de semanas cerradas, una sola vez cada una: las que estén "cerrada" pasan a borrador (se mantienen los horarios cargados).
export const UNLOCKS = [
  { id: '2026-12-30-kul-reabre-14-12', week: '2026-12-14', loc: 'KUL' },
];

