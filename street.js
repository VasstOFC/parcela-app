// Ulica: niebo o tej porze dnia, co jest naprawdę za oknem, domy znajomych z tej samej sieci i Twoja działka.
// Wszystko rysowane na bieżąco w SVG, bez obrazków z internetu.
const Street = (() => {
  const NS = 'http://www.w3.org/2000/svg';
  const ROOF = ['#f2a93b', '#e8604f', '#3d8fd6', '#37a08a', '#9b6ad6', '#d6589a', '#7a8a2e', '#5b6b8c'];
  const WALL = ['#fff3dc', '#ffe3dc', '#e2efff', '#dcf4ee', '#efe4ff', '#ffe3f1', '#eef2d8', '#e6eaf3'];

  // pora dnia: [od godziny, kolory nieba od góry do dołu, czy świecą latarnie, napis]
  const TIMES = [
    [0, ['#0b1230', '#18224a', '#2b3566'], true, 'Dobranoc'],
    [5, ['#2a3566', '#8c6f9c', '#f3b48c'], true, 'Dzień dobry'],
    [7, ['#5f9fe0', '#9cc7f0', '#dceefa'], false, 'Dzień dobry'],
    [12, ['#4f94de', '#8fc0f0', '#d7ecfb'], false, 'Miłego popołudnia'],
    [17, ['#3d4f8f', '#b97c8c', '#f6b584'], true, 'Dobry wieczór'],
    [20, ['#121a3d', '#28346a', '#4b4f86'], true, 'Dobry wieczór'],
    [23, ['#0b1230', '#18224a', '#2b3566'], true, 'Dobranoc'],
  ];
  const now = () => new Date();
  function time(d = now()) {
    const hour = d.getHours() + d.getMinutes() / 60;
    let t = TIMES[0];
    for (const x of TIMES) if (hour >= x[0]) t = x;
    return { hour, sky: t[1], lamps: t[2], word: t[3], night: t[2] && (hour >= 20 || hour < 5) };
  }

  // stały „los”: gwiazdy i okna nie skaczą przy każdym rysowaniu
  function rnd(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

  function sky(el) {
    const t = time();
    const w = 1600, hgt = 900;
    const r = rnd(7);
    // słońce albo księżyc po łuku: 6–20 słońce, w nocy księżyc
    const day = t.hour >= 6 && t.hour < 20;
    const f = day ? (t.hour - 6) / 14 : ((t.hour + 24 - 20) % 24) / 10;
    const cx = 620 + f * (w - 1240), cy = 330 - Math.sin(f * Math.PI) * 230;
    const stars = t.night || t.hour < 6 ? Array.from({ length: 90 }, () => `<circle cx="${(r() * w).toFixed(0)}" cy="${(r() * 520).toFixed(0)}" r="${(r() * 1.4 + 0.4).toFixed(1)}" fill="#fff" opacity="${(r() * 0.6 + 0.3).toFixed(2)}"/>`).join('') : '';
    const orb = day
      ? `<circle cx="${cx}" cy="${cy}" r="70" fill="#fff4c9" opacity=".25"/><circle cx="${cx}" cy="${cy}" r="42" fill="#ffe28a"/>`
      : `<circle cx="${cx}" cy="${cy}" r="34" fill="#f4f1de"/><circle cx="${cx + 13}" cy="${cy - 9}" r="30" fill="${t.sky[0]}"/>`;
    const hill = (y, amp, col, seed) => {
      const q = rnd(seed); let d = `M0 ${hgt} L0 ${y}`;
      for (let x = 0; x <= w; x += 200) d += ` Q${x + 100} ${y - amp * (0.5 + q())} ${x + 200} ${y}`;
      return `<path d="${d} L${w} ${hgt}Z" fill="${col}"/>`;
    };
    const dark = t.night || t.hour < 6;
    const clouds = !dark ? [0, 1, 2, 3].map((i) => { const x = (r() * w), y = 80 + r() * 200; return `<g opacity=".8" fill="#fff"><ellipse cx="${x}" cy="${y}" rx="90" ry="22"/><ellipse cx="${x + 50}" cy="${y - 14}" rx="54" ry="24"/><ellipse cx="${x - 40}" cy="${y - 8}" rx="40" ry="18"/></g>`; }).join('') : '';
    el.innerHTML = `<svg viewBox="0 0 ${w} ${hgt}" preserveAspectRatio="xMidYMax slice" xmlns="${NS}">
      <defs><linearGradient id="skyg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${t.sky[0]}"/><stop offset=".6" stop-color="${t.sky[1]}"/><stop offset="1" stop-color="${t.sky[2]}"/></linearGradient></defs>
      <rect width="${w}" height="${hgt}" fill="url(#skyg)"/>${stars}${orb}${clouds}
      ${hill(560, 90, dark ? '#1d2a4f' : '#7fae8a', 3)}${hill(640, 70, dark ? '#16213f' : '#5f9a6d', 9)}${hill(720, 40, dark ? '#111a33' : '#4b8459', 13)}
    </svg>`;
    document.body.classList.toggle('streetnight', !!t.lamps);
    return t;
  }

  // Domek: dach w kolorze gospodarza, okna = miejsca w domu, świecą zajęte.
  function house({ color = 0, lit = 0, seats = 8, ghost = false, open = true, seed = 1 }) {
    const roof = ROOF[color % 8], wall = WALL[color % 8];
    const cols = 4, rows = Math.ceil(Math.min(8, seats) / cols);
    const win = [];
    for (let i = 0; i < Math.min(8, seats); i++) {
      const x = 46 + (i % cols) * 44, y = 118 + Math.floor(i / cols) * 46;
      const on = i < lit;
      win.push(`<rect x="${x}" y="${y}" width="28" height="30" rx="4" fill="${on ? '#ffd36e' : '#3a4266'}" ${on ? 'filter="url(#glow)"' : ''}/><path d="M${x + 14} ${y}V${y + 30}M${x} ${y + 15}H${x + 28}" stroke="${wall}" stroke-width="2.5"/>`);
    }
    const r = rnd(seed);
    const bushes = [0, 1, 2].map((i) => `<circle cx="${20 + i * 12 + r() * 6}" cy="${232 - r() * 6}" r="${11 + r() * 5}" fill="#4f9a5f"/>`).join('')
      + [0, 1].map((i) => `<circle cx="${215 + i * 14}" cy="${232 - r() * 6}" r="${10 + r() * 5}" fill="#5aa86a"/>`).join('');
    if (ghost) {
      return `<svg viewBox="0 0 260 250" xmlns="${NS}" class="houseart" aria-hidden="true">
        <path d="M40 104 L130 36 L220 104 V236 H40 Z" fill="none" stroke="currentColor" stroke-width="3" stroke-dasharray="10 9" opacity=".75"/>
        <rect x="112" y="178" width="36" height="58" rx="4" fill="none" stroke="currentColor" stroke-width="3" stroke-dasharray="8 7" opacity=".75"/>
        <rect x="186" y="186" width="6" height="50" fill="#8a5a33"/><rect x="164" y="170" width="52" height="26" rx="3" fill="#f7e2b0" stroke="#8a5a33" stroke-width="2"/>
        <path d="M172 183h36" stroke="#8a5a33" stroke-width="3" stroke-linecap="round"/>${bushes}</svg>`;
    }
    const h2 = 100 + rows * 46, top = 236 - h2;
    return `<svg viewBox="0 0 260 250" xmlns="${NS}" class="houseart" aria-hidden="true">
      <defs><filter id="glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>
      <rect x="168" y="${top - 52}" width="20" height="46" fill="#8f5c4a"/>
      <rect x="30" y="${top}" width="200" height="${h2}" rx="6" fill="${wall}"/>
      <path d="M16 ${top + 10} L130 ${top - 62} L244 ${top + 10} Z" fill="${roof}"/>
      ${win.join('')}
      <rect x="112" y="${236 - 58}" width="36" height="58" rx="5" fill="${open ? '#8a5a33' : '#5e3d24'}"/><circle cx="141" cy="${236 - 28}" r="2.6" fill="#ffd36e"/>
      ${open ? `<circle cx="104" cy="${236 - 66}" r="5" fill="#ffd36e" filter="url(#glow)"/>` : ''}${bushes}
    </svg>`;
  }

  return { sky, house, time, ROOF };
})();
