// Dane wydania, paski do odrywania i dom, w którym w miarę przewijania mija wieczór.
const $ = (id) => document.getElementById(id);
const RELEASES = 'https://github.com/VasstOFC/parcela-app/releases/';
let link = `${RELEASES}latest`;

fetch('latest.json', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : Promise.reject())).then((l) => {
  if (!String(l.url).startsWith(`${RELEASES}download/`)) return;
  link = l.url;
  for (const a of document.querySelectorAll('[data-dl]')) a.href = link;
  $('ver').textContent = `aktualne, wersja ${l.version}`;
  $('size').textContent = `, ${l.size < 20 * 1048576 ? (l.size / 1048576).toFixed(1).replace('.', ',') : Math.round(l.size / 1048576)} MB`;
  const date = new Date(`${l.date}T12:00`).toLocaleDateString('pl-PL', { day: 'numeric', month: 'long' });
  $('newsTitle').textContent = `Wersja ${l.version} z ${date}`;
  $('news').replaceChildren(...l.notes.map((n) => Object.assign(document.createElement('li'), { textContent: n })));
}).catch(() => {});

// Osiem pasków jak osiem miejsc. Dwa ktoś już oderwał. To ozdobne kopie przycisku, więc czytniki ekranu je pomijają.
for (let i = 0; i < 8; i++) {
  const a = document.createElement('a');
  a.dataset.dl = '';
  a.href = link;
  a.tabIndex = -1;
  if (i === 2 || i === 5) a.className = 'gone';
  const b = document.createElement('b');
  b.textContent = 'Parcela';
  a.append(b, 'vasstofc.github.io');
  a.addEventListener('click', () => setTimeout(() => a.classList.add('torn'), 0));
  $('strips').append(a);
}

const PEOPLE = [['Ty', 0], ['Ola', 4], ['Kuba', 2], ['Zuza', 5], ['Michał', 3]];
const room = (n, ready) => ({ limit: 8, started: false, players: PEOPLE.slice(0, n).map(([name, color], i) => ({ id: i + 1, seat: i, name, color, ready, away: false })) });
const STEPS = [room(0), room(1), room(4), room(5, true), room(5), room(5)];
const LINES = { 2: [[2, 'hej, kto bierze kuchnię?'], [3, 'ja nie, ostatnio spłonęła']], 4: [[4, 'kto zjadł mój obiad?']] };

let house = null;
try { house = House3D.create($('scene')); } catch { $('still').hidden = false; }
if (house) {
  const marks = [...document.querySelectorAll('[data-step]')];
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
}
