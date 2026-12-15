// Premios Naranja (cena de fin de año): cada uno vota desde su celular, sin usuario.
// Por categoría escribe hasta 3 nombres en orden (1º = 3 puntos, 2º = 2, 3º = 1).
// Martín maneja la pantalla del show con su clave de administrador.
import { authOf, json, body } from '../lib/auth.js';
import { cmd, getJSON, setJSON } from '../lib/db.js';

const SK = 'pn:state';
const VK = 'pn:votes';
const DEF_CATS = [
  { id: 'c1', name: 'La Naranja Mecánica', desc: 'El que más se la jugó.' },
  { id: 'c2', name: 'Naranja Invisible', desc: 'El más disimulado: ¿dónde está tu naranja?' },
  { id: 'c6', name: 'Media Naranja', desc: 'El mejor dúo o trío coordinado. Escribí los nombres juntos, por ejemplo "Emi y Maia" o "Emi, Maia y Tomi".' },
  { id: 'c9', name: 'Vitamina C del equipo', desc: 'El gran premio de la noche: el que le dio energía a todos este año.', gold: true },
];
const CATS_V = 5; // sube cuando cambian las categorías por defecto
const DEF_ROSTER = ['Agus', 'Ana', 'Anita', 'Edu', 'Eleo', 'Emanuel', 'Emi', 'Emma', 'Feli', 'Giani', 'Giuli', 'Isa', 'Juanma', 'Lolo', 'Maca', 'Maia', 'Maite', 'Marah', 'María', 'Martín', 'Martina', 'Martu', 'Mati', 'Meli', 'Nacho', 'Oreja', 'Paula', 'Pauli', 'Pela', 'Rodri', 'Rosita', 'Sole', 'Tomi', 'Vale', 'Valeria', 'Vicky'];

export const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
const clean = (s, n) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, n);

async function getState() {
  const s = (await getJSON(SK)) || {};
  // Categorías guardadas de una versión anterior: se reemplazan por las nuevas (los votos por id se conservan).
  const cats = s.cats && s.catsV === CATS_V ? s.cats : DEF_CATS;
  return { cats, catsV: CATS_V, roster: s.roster || DEF_ROSTER, open: !!s.open, res: s.res || {} };
}

// Ranking de una categoría: puntos 3/2/1; desempata quién tiene más primeros puestos y después más menciones.
export function tally(ballots, catId) {
  const m = new Map();
  for (const b of ballots) {
    const picks = Array.isArray(b?.[catId]) ? b[catId] : [];
    picks.slice(0, 3).forEach((name, i) => {
      const k = norm(name);
      if (!k) return;
      const e = m.get(k) || { pts: 0, first: 0, n: 0, spell: {} };
      e.pts += 3 - i; e.n += 1; if (i === 0) e.first += 1;
      e.spell[name] = (e.spell[name] || 0) + 1;
      m.set(k, e);
    });
  }
  return [...m.values()]
    .map((e) => ({ name: Object.entries(e.spell).sort((a, b) => b[1] - a[1])[0][0], pts: e.pts, first: e.first, n: e.n }))
    .sort((a, b) => b.pts - a.pts || b.first - a.first || b.n - a.n || a.name.localeCompare(b.name));
}

async function ballots() {
  const flat = (await cmd('HGETALL', VK)) || [];
  const out = [];
  for (let i = 0; i < flat.length; i += 2) { try { out.push(JSON.parse(flat[i + 1])); } catch {} }
  return out;
}

const pub = (s) => ({
  cats: s.cats.map(({ id, name, desc, gold }) => ({ id, name, desc, gold: !!gold })),
  roster: s.roster,
  open: s.open,
  won: Object.fromEntries(Object.entries(s.res).filter(([, r]) => r && r.win).map(([k, r]) => [k, r.win])),
});

export default async function handler(req, res) {
  try {
    const q = req.query || {};
    if (req.method === 'GET' && q.voter) {
      // El voto guardado de un celular, para mostrárselo y que lo pueda cambiar.
      const voter = String(q.voter);
      if (!/^[a-z0-9]{12,40}$/i.test(voter)) return json(res, 400, { error: 'Voto inválido.' });
      let ballot = {};
      try { ballot = JSON.parse((await cmd('HGET', VK, voter)) || '{}'); } catch {}
      res.setHeader('cache-control', 'no-store');
      return json(res, 200, { ballot });
    }
    if (req.method === 'GET' && !q.admin) {
      // Lo que ven los celulares. Se cachea 2 segundos para que 40 celulares no golpeen la base.
      const s = await getState();
      res.statusCode = 200;
      res.setHeader('content-type', 'application/json; charset=utf-8');
      res.setHeader('cache-control', 'public, max-age=0, s-maxage=2, stale-while-revalidate=2');
      return res.end(JSON.stringify(pub(s)));
    }
    const b = req.method === 'POST' ? await body(req) : {};
    if (req.method === 'POST' && b.action === 'vote') {
      const voter = String(b.voter || '');
      if (!/^[a-z0-9]{12,40}$/i.test(voter)) return json(res, 400, { error: 'Voto inválido.' });
      const s = await getState();
      if (!s.open) return json(res, 409, { error: 'La votación está cerrada.' });
      const prevRaw = await cmd('HGET', VK, voter);
      let prev = {};
      try { prev = prevRaw ? JSON.parse(prevRaw) : {}; } catch {}
      const next = {};
      for (const c of s.cats) {
        if (s.res[c.id]?.win) { if (prev[c.id]) next[c.id] = prev[c.id]; continue; } // ya entregado: no se cambia
        const raw = Array.isArray(b.ballot?.[c.id]) ? b.ballot[c.id] : [];
        const seen = new Set();
        const picks = [];
        for (const x of raw.slice(0, 3)) {
          const v = clean(x, 40);
          if (v && !seen.has(norm(v))) { seen.add(norm(v)); picks.push(v); }
        }
        if (picks.length) next[c.id] = picks;
      }
      await cmd('HSET', VK, voter, JSON.stringify(next));
      return json(res, 200, { ok: true, ballot: next });
    }

    const me = authOf(req);
    if (!me || me.role !== 'admin') return json(res, 403, { error: 'Solo para el administrador' });
    const s = await getState();
    if (req.method === 'GET') {
      const all = await ballots();
      const rank = Object.fromEntries(s.cats.map((c) => [c.id, tally(all, c.id)]));
      return json(res, 200, { ...s, voters: all.length, rank });
    }
    switch (b.action) {
      case 'save': {
        if (Array.isArray(b.cats) && b.cats.length) s.cats = b.cats.slice(0, 12).map((c, i) => ({ id: clean(c.id, 12) || 'c' + (i + 1), name: clean(c.name, 80), desc: clean(c.desc, 240), gold: !!c.gold }));
        if (Array.isArray(b.roster)) s.roster = [...new Set(b.roster.map((x) => clean(x, 40)).filter(Boolean))].slice(0, 200);
        break;
      }
      case 'open': s.open = !!b.open; break;
      case 'win': {
        const id = String(b.cat || '');
        if (!s.cats.some((c) => c.id === id)) return json(res, 400, { error: 'Categoría inexistente' });
        s.res[id] = { win: b.name ? clean(b.name, 40) : null };
        break;
      }
      case 'reset': s.res = {}; s.open = false; await cmd('DEL', VK); break;
      default: return json(res, 400, { error: 'Acción desconocida' });
    }
    await setJSON(SK, s);
    return json(res, 200, { ok: true });
  } catch (e) { return json(res, 500, { error: e.message }); }
}
