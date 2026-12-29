// Cichutka muzyka w tle, grana na żywo w przeglądarce (bez plików audio): miękkie akordy,
// kilka dźwięków jak z pozytywki i delikatny szum. Przeglądarka pozwala grać dopiero po
// pierwszym kliknięciu, więc startuje wtedy sama, chyba że ktoś ją wcześniej wyłączył.
(() => {
  const btn = document.getElementById('music');
  const word = document.getElementById('musicWord');
  const KEY = 'parcela-muzyka';
  const VOLUME = 0.07;
  let want = true;
  try { want = localStorage.getItem(KEY) !== 'off'; } catch {}
  let ctx = null, master = null, timer = null, playing = false;

  const hz = (m) => 440 * 2 ** ((m - 69) / 12);
  // Fmaj9, Em7, Dm9, Cmaj7: spokojny, letni wieczór
  const CHORDS = [[53, 57, 60, 64, 67], [52, 55, 59, 62], [50, 53, 57, 60, 64], [48, 52, 55, 59]];
  const BASS = [41, 40, 38, 36];
  const SCALE = [72, 74, 76, 79, 81, 84];
  const BEAT = 60 / 68;

  function setup() {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = 0;
    const tone = ctx.createBiquadFilter();
    tone.type = 'lowpass';
    tone.frequency.value = 2200;
    // pogłos z krótkiego, wygasającego szumu
    const verb = ctx.createConvolver();
    const len = ctx.sampleRate * 2.6;
    const ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3; }
    verb.buffer = ir;
    const wet = ctx.createGain();
    wet.gain.value = 0.35;
    master.connect(tone);
    tone.connect(ctx.destination);
    tone.connect(verb);
    verb.connect(wet);
    wet.connect(ctx.destination);
    // bardzo cichy szum jak z płyty
    const noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const nd = noise.getChannelData(0);
    for (let i = 0; i < nd.length; i++) nd[i] = Math.random() < 0.0006 ? (Math.random() * 2 - 1) * 0.6 : (Math.random() * 2 - 1) * 0.012;
    const src = ctx.createBufferSource();
    src.buffer = noise;
    src.loop = true;
    const ng = ctx.createGain();
    ng.gain.value = 0.25;
    src.connect(ng);
    ng.connect(master);
    src.start();
  }

  function voice(freq, at, dur, { type = 'sine', gain = 0.1, attack = 0.02, detune = 0 } = {}) {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.value = freq;
    o.detune.value = detune;
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(gain, at + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    o.connect(g);
    g.connect(master);
    o.start(at);
    o.stop(at + dur + 0.05);
  }

  let bar = 0, next = 0;
  function schedule() {
    while (next < ctx.currentTime + 1.5) {
      const ch = CHORDS[Math.floor(bar / 2) % CHORDS.length];
      if (bar % 2 === 0) {
        const len = BEAT * 8;
        for (const m of ch) {
          voice(hz(m), next, len, { type: 'triangle', gain: 0.022, attack: 1.4, detune: -6 });
          voice(hz(m), next, len, { type: 'sine', gain: 0.03, attack: 1.2, detune: 5 });
        }
        voice(hz(BASS[Math.floor(bar / 2) % BASS.length]), next, len * 0.9, { gain: 0.07, attack: 0.3 });
      }
      for (let b = 0; b < 4; b++) {
        if (Math.random() < 0.42) {
          const at = next + b * BEAT + (Math.random() < 0.3 ? BEAT / 2 : 0);
          const m = SCALE[Math.floor(Math.random() * SCALE.length)];
          voice(hz(m), at, 1.6, { gain: 0.045, attack: 0.005 });
          voice(hz(m) * 2, at, 0.6, { gain: 0.012, attack: 0.005 });
        }
      }
      next += BEAT * 4;
      bar++;
    }
  }

  function show() {
    btn.setAttribute('aria-pressed', String(playing));
    word.textContent = playing ? 'Muzyka gra' : 'Muzyka';
    btn.title = playing ? 'Wyłącz muzykę' : 'Włącz cichą muzykę';
  }

  function play() {
    if (playing) return;
    if (!ctx) setup();
    ctx.resume();
    next = Math.max(next, ctx.currentTime + 0.1);
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setValueAtTime(master.gain.value, ctx.currentTime);
    master.gain.linearRampToValueAtTime(VOLUME, ctx.currentTime + 4);
    schedule();
    timer = setInterval(schedule, 400);
    playing = true;
    show();
  }

  function stop() {
    if (!playing) return;
    playing = false;
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setValueAtTime(master.gain.value, ctx.currentTime);
    master.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.8);
    clearInterval(timer);
    setTimeout(() => { if (!playing) ctx.suspend(); }, 900);
    show();
  }

  btn.addEventListener('click', () => {
    want = !playing;
    try { localStorage.setItem(KEY, want ? 'on' : 'off'); } catch {}
    want ? play() : stop();
  });
  // pierwsze kliknięcie gdziekolwiek na stronie włącza muzykę (jeśli nie była wyłączona)
  const first = (e) => {
    removeEventListener('pointerdown', first, true);
    removeEventListener('keydown', first, true);
    if (want && !btn.contains(e.target)) play();
  };
  addEventListener('pointerdown', first, true);
  addEventListener('keydown', first, true);
  // karta w tle: cisza
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.hidden) ctx.suspend(); else if (playing) ctx.resume();
  });
  show();
})();
