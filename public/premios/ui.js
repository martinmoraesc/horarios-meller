// Piezas compartidas de los Premios Naranja: la naranja dibujada, papel picado y redoble.
export const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

let fid = 0;
export function fruit(g, cls = '') {
  const id = 'f' + ++fid;
  const a = g ? ['#fff6c9', '#f2c14e', '#a87412'] : ['#ffb064', '#ff6a00', '#c23d00'];
  const leaf = g ? ['#e7c35a', '#a8811d'] : ['#2f9440', '#1d6a2a'];
  return `<svg viewBox="0 0 200 222" class="fruit ${cls}" aria-hidden="true">
 <defs><radialGradient id="${id}b" cx="36%" cy="32%" r="75%"><stop offset="0" stop-color="${a[0]}"/><stop offset=".5" stop-color="${a[1]}"/><stop offset="1" stop-color="${a[2]}"/></radialGradient>
 <pattern id="${id}p" width="10" height="10" patternUnits="userSpaceOnUse"><circle cx="2.5" cy="2.5" r="1.1" fill="${a[2]}" opacity=".35"/><circle cx="7.5" cy="7" r=".8" fill="${a[2]}" opacity=".25"/></pattern>
 <clipPath id="${id}c"><circle cx="100" cy="122" r="82"/></clipPath></defs>
 <ellipse cx="108" cy="212" rx="64" ry="9" fill="#000" opacity=".45"/>
 <circle cx="100" cy="122" r="82" fill="url(#${id}b)"/>
 <g clip-path="url(#${id}c)"><circle cx="100" cy="122" r="82" fill="url(#${id}p)"/><circle cx="168" cy="196" r="104" fill="${a[2]}" opacity=".32"/></g>
 <ellipse cx="68" cy="84" rx="24" ry="13" transform="rotate(-38 68 84)" fill="#fff" opacity="${g ? 0.7 : 0.42}"/>
 ${g ? '<ellipse cx="132" cy="150" rx="10" ry="5" transform="rotate(-38 132 150)" fill="#fff" opacity=".35"/>' : ''}
 <circle cx="101" cy="42" r="5" fill="${a[2]}"/>
 <path d="M101 42c-1-10 1-18 7-25" stroke="#5b3a18" stroke-width="5" fill="none" stroke-linecap="round"/>
 <path d="M106 32c14-20 42-25 60-14-14 21-42 27-60 14z" fill="${leaf[0]}"/>
 <path d="M106 32c19-8 38-11 58-13" stroke="${leaf[1]}" stroke-width="2.4" fill="none" stroke-linecap="round"/>
 </svg>`;
}

let raf = 0;
export function confetti(cv, g, ms = 6500) {
  if (reduce || !cv) return;
  cv.hidden = false;
  const dpr = Math.min(2, devicePixelRatio || 1);
  cv.width = innerWidth * dpr; cv.height = innerHeight * dpr;
  const x = cv.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0);
  const cols = g ? ['#f2c14e', '#fff0b3', '#c9931f', '#ffffff'] : ['#140800', '#ffffff', '#ffb064', '#2f9440'];
  const parts = Array.from({ length: 160 }, () => ({ x: Math.random() * innerWidth, y: -20 - Math.random() * innerHeight * 0.6, vx: (Math.random() - 0.5) * 2.4, vy: 2 + Math.random() * 3.5, r: 4 + Math.random() * 7, a: Math.random() * 6, va: (Math.random() - 0.5) * 0.25, c: cols[Math.floor(Math.random() * cols.length)], s: Math.random() < 0.35 }));
  const t0 = performance.now();
  const step = (t) => {
    x.clearRect(0, 0, innerWidth, innerHeight);
    for (const p of parts) {
      p.x += p.vx; p.y += p.vy; p.a += p.va; p.vy += 0.03;
      x.save(); x.translate(p.x, p.y); x.rotate(p.a); x.fillStyle = p.c;
      if (p.s) { x.beginPath(); x.arc(0, 0, p.r, 0, Math.PI); x.fill(); } else x.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2);
      x.restore();
    }
    if (t - t0 < ms) raf = requestAnimationFrame(step); else stopConfetti(cv);
  };
  cancelAnimationFrame(raf); raf = requestAnimationFrame(step);
}
export function stopConfetti(cv) { cancelAnimationFrame(raf); if (cv) cv.hidden = true; }

let AC = null, NB = null;
function hit(c, t, vol, dur, freq, type = 'bandpass') {
  const s = c.createBufferSource(); s.buffer = NB;
  const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = 0.9;
  const g = c.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  s.connect(f); f.connect(g); g.connect(c.destination); s.start(t, Math.random() * 0.3); s.stop(t + dur + 0.05);
}
export function drumroll(sec) {
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)(); AC.resume?.();
    const c = AC;
    if (!NB) { NB = c.createBuffer(1, c.sampleRate, c.sampleRate); const d = NB.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    const t0 = c.currentTime + 0.05; let t = t0;
    while (t < t0 + sec) { const p = (t - t0) / sec; hit(c, t, 0.18 + 0.4 * p, 0.08, 700 + 300 * p); t += 0.075 - 0.035 * p; }
    hit(c, t0 + sec, 1, 1.8, 6000, 'highpass'); hit(c, t0 + sec, 0.9, 0.5, 110, 'lowpass');
  } catch {}
}
