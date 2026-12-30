// Strona Parceli: niebo o prawdziwej porze dnia, ulica z domami, zrzuty z launchera,
// wieczór w domu 3D, pokaz nakładki i dane najnowszego wydania.
const $ = (id) => document.getElementById(id);
const RELEASES = 'https://github.com/VasstOFC/parcela-app/releases/';
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

// --- wydanie: link, wersja, rozmiar, lista zmian ---
fetch('latest.json', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : Promise.reject())).then((l) => {
  if (!String(l.url).startsWith(`${RELEASES}download/`)) return;
  for (const a of document.querySelectorAll('[data-dl]')) a.href = l.url;
  const mb = l.size / 1048576;
  const size = mb < 20 ? mb.toFixed(1).replace('.', ',') : Math.round(mb);
  $('ver').textContent = `Wersja ${l.version} dla Windows 10 i 11`;
  $('ver2').textContent = `Wersja ${l.version} · Windows 10 i 11, 64-bit · ${size} MB`;
  $('size').textContent = `${size} MB`;
  $('mb').textContent = `${Math.max(1, Math.round(mb))} MB`;
  if (Array.isArray(l.notes) && l.notes.length) {
    const date = new Date(`${l.date}T12:00`).toLocaleDateString('pl-PL', { day: 'numeric', month: 'long' });
    $('newsTitle').textContent = `Co nowego w wersji ${l.version} (${date})`;
    $('news').replaceChildren(...l.notes.slice(0, 6).map((n) => Object.assign(document.createElement('li'), { textContent: n })));
    $('newsBox').hidden = false;
  }
}).catch(() => {});

// ile razy pobrano (pokazujemy dopiero, gdy jest się czym pochwalić)
fetch('https://api.github.com/repos/VasstOFC/parcela-app/releases?per_page=100').then((r) => (r.ok ? r.json() : Promise.reject())).then((list) => {
  const n = list.flatMap((r) => r.assets || []).filter((a) => /\.exe$/i.test(a.name)).reduce((s, a) => s + (a.download_count || 0), 0);
  if (n >= 50) $('count').textContent = `pobrano ${n.toLocaleString('pl-PL')} razy`;
}).catch(() => {});

// --- górny pasek robi się jasny po zjechaniu z nieba ---
const topBar = $('top');
const onScroll = () => topBar.classList.toggle('solid', scrollY > innerHeight * 0.6);
addEventListener('scroll', onScroll, { passive: true });
onScroll();

// --- niebo i ulica ---
if (typeof Street !== 'undefined') {
  const t = Street.sky($('sky'));
  Street.sky($('sky2'));
  $('kicker').textContent = { Dobranoc: 'Dobranoc, ale w Simsach dopiero się zaczyna', 'Dzień dobry': 'Dzień dobry, sąsiedzie', 'Miłego popołudnia': 'Miłego popołudnia, sąsiedzie', 'Dobry wieczór': 'Dobry wieczór, sąsiedzie' }[t.word] || t.word;
  document.querySelector('meta[name=theme-color]').content = t.sky[0];

  const houses = [{ color: 0, lit: 1, seed: 3 }, { color: 2, lit: 3, seed: 5 }, { color: 1, lit: 1, seats: 4, seed: 8 }, { color: 4, lit: 0, seed: 11 }];
  const lane = $('lane');
  const draw = (i) => { lane.children[i].querySelector('.art').innerHTML = Street.house(houses[i]); };
  houses.forEach((h, i) => {
    const d = document.createElement('div');
    d.className = 'h';
    d.innerHTML = '<span class="bub"></span><div class="art"></div>';
    lane.append(d);
    draw(i);
  });
  // co chwilę ktoś puka i w domu zapala się kolejne światło
  const knocks = [[0, 'puk, puk!'], [1, 'wpuszczam!'], [3, 'stawiam dom'], [0, 'kto bierze kuchnię?'], [2, 'puk, puk!']];
  let k = 0;
  const knock = () => {
    const [i, text] = knocks[k++ % knocks.length];
    const bub = lane.children[i].querySelector('.bub');
    bub.textContent = text;
    bub.classList.add('on');
    setTimeout(() => {
      bub.classList.remove('on');
      const h = houses[i];
      h.lit = h.lit >= (h.seats || 8) ? 1 : h.lit + 1;
      draw(i);
    }, 1800);
  };
  if (!reduce) { setTimeout(knock, 1600); setInterval(knock, 3600); }
}

// --- zrzuty ekranu z zakładkami ---
const SHOTS = {
  street: ['Ulica w Parceli: Twoja działka, domy znajomych i skrzynka na zaproszenia', 'Stawiasz dom na swojej działce albo pukasz do drzwi znajomego. Skrzynka przyjmie kod od kogoś spoza Twojej sieci.'],
  knock: ['Ktoś puka do drzwi i pyta, czy może wejść', 'Gdy ktoś zapuka, słyszysz dzwonek. Jedno kliknięcie i jest w środku, bez przepisywania kodów.'],
  room: ['Pokój: dom 3D z graczami, lista gotowości i czat', 'W pokoju widać, kto już jest, czy ma tę samą grę i zapis. Każdy krok do startu ma swój pasek postępu.'],
  card: ['Pocztówka z wieczoru: kto grał, jak długo, ile wiadomości', 'Po każdym wspólnym wieczorze dostajecie pocztówkę. Zbiera się z nich Wasza kronika.'],
  day: ['Ulica w Parceli w ciągu dnia', 'Za dnia ulica wygląda inaczej. Parcela pokazuje niebo takie, jakie jest naprawdę za oknem.'],
};
const tabs = [...document.querySelectorAll('[data-shot]')];
let shotTimer = null;
const showShot = (name, user) => {
  if (user) clearInterval(shotTimer);
  const img = $('shot');
  tabs.forEach((b) => b.setAttribute('aria-selected', String(b.dataset.shot === name)));
  img.classList.add('fade');
  const pre = new Image();
  pre.src = `assets/app-${name}.webp`;
  pre.onload = () => { img.src = pre.src; img.alt = SHOTS[name][0]; $('shotText').textContent = SHOTS[name][1]; img.classList.remove('fade'); };
};
tabs.forEach((b) => b.addEventListener('click', () => showShot(b.dataset.shot, true)));
if (!reduce) {
  let i = 0;
  const win = document.querySelector('.window');
  new IntersectionObserver(([e]) => {
    clearInterval(shotTimer);
    if (e.isIntersecting && !win.dataset.stopped) shotTimer = setInterval(() => showShot(tabs[++i % tabs.length].dataset.shot), 5500);
  }, { threshold: 0.5 }).observe(win);
  tabs.forEach((b) => b.addEventListener('click', () => { win.dataset.stopped = '1'; }));
}

// --- wieczór w domu 3D: przewijanie przesuwa godzinę ---
const PEOPLE = [['Ty', 0], ['Ola', 2], ['Kuba', 1], ['Zuza', 3], ['Michał', 4]];
const room = (n, ready) => ({ limit: 8, started: false, players: PEOPLE.slice(0, n).map(([name, color], i) => ({ id: i + 1, seat: i, name, color, ready, away: false })) });
const STEPS = [room(0), room(1), room(3), room(5, true), room(5), room(5)];
const LINES = { 2: [[2, 'hej, kto bierze kuchnię?'], [3, 'ja nie, ostatnio spłonęła']], 4: [[4, 'kto zjadł mój obiad?']], 5: [[1, 'do jutra!']] };
let house = null;
const sceneEl = $('scene');
const startHouse = () => {
  try { house = House3D.create(sceneEl); } catch { $('still').hidden = false; return; }
  const marks = [...document.querySelectorAll('.slip[data-step]')];
  let step = -1, hour = 0, timers = [];
  const look = () => {
    const eye = innerHeight * 0.6;
    const tops = marks.map((m) => m.getBoundingClientRect().top);
    let i = 0;
    while (i + 1 < marks.length && tops[i + 1] < eye) i++;
    const next = Math.min(i + 1, marks.length - 1);
    const part = next === i ? 0 : Math.max(0, Math.min(1, (eye - tops[i]) / (tops[next] - tops[i])));
    const h = Number(marks[i].dataset.hour) + (marks[next].dataset.hour - marks[i].dataset.hour) * part;
    if (Math.abs(h - hour) > 0.02) house.hour(hour = h);
    const s = Number(marks[i].dataset.step);
    if (s === step) return;
    const forward = s > step;
    step = s;
    house.update(STEPS[s]);
    timers.forEach(clearTimeout);
    timers = forward ? (LINES[s] || []).slice(0, innerWidth < 700 ? 1 : 2).map(([id, text], n) => setTimeout(() => house.say(id, text), 900 + n * 1900)) : [];
    if (s === 4 && forward) timers.push(setTimeout(() => { house.emote(2, 'dance'); house.emote(3, 'wave'); }, 700));
  };
  let queued = false;
  addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; look(); }); } }, { passive: true });
  addEventListener('resize', look);
  look();
};
// dom 3D ładujemy dopiero, gdy sekcja jest blisko: niebo na górze nie czeka na WebGL
new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); typeof House3D !== 'undefined' ? startHouse() : ($('still').hidden = false); } }, { rootMargin: '600px' }).observe($('wieczor'));

// --- pokaz nakładki: karteczki przyklejają się i odpadają ---
const NOTES = [
  { c: 'c2', who: 'Ola', text: 'hej, kto bierze kuchnię?' },
  { c: 'join', text: 'Kuba dołącza do domu' },
  { c: 'c1', who: 'Kuba', text: 'ja nie, ostatnio spłonęła' },
  { c: 'big', html: '<b>Pauza: wczytało się 2 z 3</b>Czekamy na: Kuba<br>Zapis: Rodzina Nowaków' },
  { c: 'c0', who: 'Zuza', text: 'ja wezmę, mam gotowanie na 6' },
  { c: 'join', text: 'Pauza zwolniona, gracie!' },
  { c: 'c2', who: 'Ola', text: 'ktoś zamówił pizzę za 400 simoleonów?' },
];
const notes = $('notes');
let n = 0;
const slap = () => {
  const d = NOTES[n++ % NOTES.length];
  const el = document.createElement('div');
  el.className = `note ${d.c}`;
  el.style.setProperty('--r', `${(Math.random() * 5 - 2.5).toFixed(1)}deg`);
  if (d.html) el.innerHTML = d.html;
  else { if (d.who) el.append(Object.assign(document.createElement('b'), { textContent: d.who })); el.append(d.text); }
  notes.prepend(el);
  while (notes.children.length > 3) notes.lastElementChild.remove();
  setTimeout(() => { el.classList.add('fall'); setTimeout(() => el.remove(), 650); }, 6200);
};
let noteTimer = null;
new IntersectionObserver(([e]) => {
  clearInterval(noteTimer);
  if (e.isIntersecting) { if (!notes.children.length) slap(); if (!reduce) noteTimer = setInterval(slap, 2400); }
}, { threshold: 0.3 }).observe($('door'));

// --- sekcje wjeżdżają łagodnie ---
if (!reduce && 'IntersectionObserver' in window) {
  const els = document.querySelectorAll('.facts, .show .head, .window, .fridge .text, .door, .grid .head, .cards li, .steps li, .col, .faq details, .state .head, .steps .head, .faq .head');
  const io = new IntersectionObserver((list) => list.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.12 });
  els.forEach((el, i) => { el.classList.add('rise'); el.style.transitionDelay = `${(i % 4) * 60}ms`; io.observe(el); });
}

// --- pytania: odpowiedź rozsuwa się i zsuwa płynnie, zamiast wskakiwać ---
for (const d of document.querySelectorAll('.faq details')) {
  const sum = d.querySelector('summary');
  const ans = d.querySelector('.ans');
  let anim = null;
  sum.addEventListener('click', (e) => {
    if (reduce || !ans.animate) return;
    e.preventDefault();
    const from = `${d.offsetHeight}px`;
    anim?.cancel();
    if (d.open && !d.classList.contains('opening')) {
      // zamykanie: wysokość do samego pytania, potem zdejmujemy open
      d.classList.add('closing');
      const to = `${sum.offsetHeight}px`;
      anim = d.animate({ height: [from, to] }, { duration: 300, easing: 'cubic-bezier(.4,0,.2,1)' });
      anim.onfinish = () => { d.open = false; d.classList.remove('closing'); anim = null; };
      anim.oncancel = () => d.classList.remove('closing');
    } else {
      d.classList.remove('closing');
      d.open = true;
      d.classList.add('opening');
      const to = `${sum.offsetHeight + ans.offsetHeight}px`;
      anim = d.animate({ height: [from, to] }, { duration: 380, easing: 'cubic-bezier(.2,.8,.2,1)' });
      anim.onfinish = () => { d.classList.remove('opening'); anim = null; };
      anim.oncancel = () => d.classList.remove('opening');
    }
  });
}
