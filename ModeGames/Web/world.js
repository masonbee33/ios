/* Droplings — a tiny Mode Drops world that keeps going.
   Sections: utils · clock · save · audio · layout · droplings · scenery · powers · fishing · visitors · secrets · UI · loop */
(() => {
  'use strict';
  const D = window.WD;
  const C = { ink: '#05102B', ink2: '#0B1A44', ink3: '#12265E', blue: '#1F4BFF', cyan: '#3DE0FF', volt: '#C6FF3D', ice: '#EAF2FF', muted: '#8FA3D9', white: '#FFFFFF' };
  const FD = (px) => `italic 900 ${px}px "Barlow Condensed", "Arial Narrow", sans-serif`;
  const FB = (px, w = 600) => `${w} ${px}px "Inter", system-ui, sans-serif`;
  const FM = (px) => `700 ${px}px "JetBrains Mono", ui-monospace, monospace`;
  const $ = (s, el = document) => el.querySelector(s);
  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const params = new URLSearchParams(location.search); // ?hour=22&month=12&fullmoon for local testing

  /* ================= Clock: real time, seasons, moon ================= */
  const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const smooth = (e0, e1, x) => { const t = clamp((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); };
  let CK = null;
  function readClock() {
    const d = new Date();
    let h = d.getHours() + d.getMinutes() / 60;
    if (params.has('hour')) h = Number(params.get('hour'));
    let m = d.getMonth();
    if (params.has('month')) m = Number(params.get('month')) - 1;
    const date = d.getDate();
    const season = [11, 0, 1].includes(m) ? 'winter' : [2, 3, 4].includes(m) ? 'spring' : [5, 6, 7].includes(m) ? 'summer' : 'fall';
    const dayness = smooth(5.5, 7.5, h) * (1 - smooth(18, 20, h));
    const synodic = 29.530588853, ref = Date.UTC(2000, 0, 6, 18, 14);
    const phase = ((((Date.now() - ref) / 86400000) % synodic) + synodic) % synodic / synodic;
    const full = params.has('fullmoon') || Math.abs(phase - 0.5) < 0.034;
    CK = {
      h, m, date, season, dayness, night: dayness < 0.3, phase, full,
      oct: m === 9, dec: m === 11, newyear: (m === 11 && date === 31) || (m === 0 && date === 1), valentine: m === 1 && date === 14,
    };
    return CK;
  }
  readClock();

  /* ================= Save ================= */
  const KEY = 'modeDroplings.v1';
  function fresh() {
    return {
      v: 1, created: Date.now(), sparks: 40, crystals: 0, earned: 0,
      tools: { hand: 1, drop: 1 }, built: {}, hats: {}, drops: [], stats: {}, ach: {}, seenAch: 0,
      fish: {}, lore: 0, flowers: 0, snow: { key: '', xs: [] }, days: {}, flags: {},
      daily: { date: '', streak: 0, lastClaim: '', claimed: false, quests: [] },
      lastSeen: Date.now(), sound: true, tool: 'hand', tips: {}, nextId: 1,
    };
  }
  let S;
  try { S = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { S = null; }
  if (!S || S.v !== 1) S = fresh();
  S = Object.assign(fresh(), S);
  const save = () => { S.lastSeen = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };
  setInterval(save, 5000);
  addEventListener('pagehide', save);
  document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
  const stat = (k) => S.stats[k] || 0;

  /* ================= Audio (tiny synth, starts after first touch) ================= */
  let AC = null;
  function audio() {
    if (!S.sound) return null;
    if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } }
    if (AC.state === 'suspended') AC.resume().catch(() => {});
    return AC;
  }
  function tone(freq, dur, type = 'sine', vol = 0.12, slide = 1, delay = 0) {
    const a = audio(); if (!a) return;
    const t = a.currentTime + delay;
    const o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide !== 1) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq * slide), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + dur + 0.05);
  }
  function noise(dur, vol = 0.1, freq = 1200, delay = 0) {
    const a = audio(); if (!a) return;
    const t = a.currentTime + delay, n = Math.floor(a.sampleRate * dur);
    const buf = a.createBuffer(1, n, a.sampleRate), ch = buf.getChannelData(0);
    for (let i = 0; i < n; i++) ch[i] = Math.random() * 2 - 1;
    const src = a.createBufferSource(); src.buffer = buf;
    const f = a.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = freq;
    const g = a.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(a.destination); src.start(t);
  }
  const SFX = {
    poke: () => tone(rand(520, 700), 0.12, 'triangle', 0.12, 1.6),
    giggle: () => { for (let i = 0; i < 4; i++) tone(700 + i * 90, 0.07, 'square', 0.035, 1.25, i * 0.07); },
    whee: () => tone(380, 0.45, 'sine', 0.08, 3),
    land: () => tone(170, 0.12, 'sine', 0.12, 0.5),
    bonk: () => { tone(220, 0.12, 'square', 0.06, 0.4); noise(0.1, 0.06, 800); },
    splash: () => noise(0.5, 0.14, 900),
    zap: () => { noise(0.3, 0.18, 5000); tone(90, 0.35, 'sawtooth', 0.07, 0.5); },
    thunder: () => noise(1.2, 0.16, 260, 0.08),
    pop: () => tone(900 + rand(-100, 200), 0.06, 'sine', 0.1, 2),
    eat: () => { tone(320, 0.07, 'square', 0.05, 0.8); tone(260, 0.07, 'square', 0.05, 0.8, 0.09); },
    coin: () => { tone(880, 0.08, 'square', 0.04); tone(1320, 0.14, 'square', 0.04, 1, 0.07); },
    boing: () => tone(190, 0.3, 'sine', 0.13, 2.6),
    firework: () => { tone(260, 0.55, 'sine', 0.04, 4); noise(0.7, 0.12, 2400, 0.5); },
    secret: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.16, 'triangle', 0.08, 1, i * 0.09)),
    level: () => [392, 523, 659, 784, 1047].forEach((f, i) => tone(f, 0.18, 'square', 0.05, 1, i * 0.08)),
    whoosh: () => noise(0.8, 0.08, 600),
    fish: () => { tone(600, 0.1, 'triangle', 0.08, 1.5); tone(900, 0.12, 'triangle', 0.08, 1.3, 0.1); },
    snore: () => tone(110, 0.5, 'sine', 0.03, 0.7),
    launch: () => { noise(2.5, 0.16, 700); tone(80, 2.5, 'sawtooth', 0.05, 3); },
  };
  // party music: a little arpeggio loop
  let musicT = 0, musicStep = 0;
  const MUSIC = [523, 659, 784, 659, 587, 740, 880, 740];

  /* ================= Canvas + layout ================= */
  const canvas = $('#wCanvas'), ctx = canvas.getContext('2d'), stageEl = $('#wStage');
  let W = 0, H = 0, sc = 1, LW = 600, LH = 640, GY = 420, PL = 30, PR = 570, DPR = 1;
  function layout() {
    const r = stageEl.getBoundingClientRect();
    if (!r.width) return;
    W = r.width; H = r.height; DPR = Math.min(2, window.devicePixelRatio || 1);
    sc = H / 640; if (W / sc < 600) sc = W / 600;
    LW = W / sc; LH = H / sc;
    const pw = Math.min(LW * 0.9, 1040);
    PL = (LW - pw) / 2; PR = PL + pw;
    // tall phone screens: sit the island a little above center instead of near the bottom
    GY = LH > 760 ? LH * 0.6 : Math.max(LH * 0.64, LH - 250);
    canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
    for (const d of DR) { if (d.state !== 'home' && d.state !== 'space') { d.x = clamp(d.x || rand(PL + 40, PR - 40), PL + 16, PR - 16); if (d.state !== 'air' && d.state !== 'held') d.y = GY; } }
  }
  const PWd = () => PR - PL;
  const SX = (f) => PL + PWd() * f;
  const SPOT = {
    tree: () => SX(0.08), pond: () => SX(0.25), pondW: () => Math.min(PWd() * 0.13, 130),
    tramp: () => SX(0.39), hq: () => SX(0.6), mailbox: () => SX(0.6) - 62, fire: () => SX(0.76), stage: () => SX(0.905),
  };
  const onIsland = (x) => x > PL + 4 && x < PR - 4;

  /* ================= Droplings ================= */
  const VARIANTS = [
    ['#6b92ff', '#2a56ff', '#0f2fc9'], ['#9af2ff', '#3DE0FF', '#0f8fb0'], ['#5470d8', '#1a36a8', '#0b1d6e'],
    ['#ffffff', '#cfdcf7', '#8fa3d9'], ['#ecffad', '#C6FF3D', '#7aa612'],
  ];
  const usedNames = () => new Set(S.drops.map((p) => p.name));
  function newDroplingData() {
    const used = usedNames();
    const pool = D.NAMES.filter((n) => !used.has(n));
    const r = Math.random();
    return { id: S.nextId++, name: pool.length ? pick(pool) : `Drop ${S.nextId}`, v: r < 0.08 ? 4 : r < 0.3 ? 1 : r < 0.45 ? 2 : r < 0.55 ? 3 : 0, hat: '', born: Date.now(), xp: 0, happy: 75 };
  }
  const DR = [];
  function spawn(p, entrance) {
    const d = {
      p, x: rand(PL + 60, PR - 60), y: GY, vx: 0, vy: 0, rot: 0, vr: 0, state: 'idle', t: rand(0.5, 2.5), face: Math.random() < 0.5 ? -1 : 1,
      tx: null, then: null, bubble: null, pokeN: 0, wet: 0, charged: 0, hyper: 0, dizzy: 0, held: false, stackOn: null,
      hatOff: false, blink: rand(1, 4), anim: rand(0, 10), fishT: 0, bite: 0, squash: 0, sleepy: 0,
    };
    if (entrance) { d.state = 'chute'; d.y = -40; d.x = rand(PL + 80, PR - 80); }
    DR.push(d);
    return d;
  }
  if (!S.drops.length) for (let i = 0; i < 3; i++) S.drops.push(newDroplingData());
  S.drops.forEach((p) => spawn(p));

  const say = (d, text, t = 1.8) => { d.bubble = { text: text.replace('{name}', d.p.name), t }; };
  const sayLine = (d, kind, t) => say(d, pick(D.LINES[kind]), t);
  const levelOf = (xp) => 1 + Math.floor(Math.sqrt(xp / 12));
  function gainXP(d, n, happy = 0) {
    const before = levelOf(d.p.xp);
    d.p.xp += n; d.p.happy = clamp(d.p.happy + happy, 0, 100);
    if (levelOf(d.p.xp) > before) { say(d, `Level ${levelOf(d.p.xp)}!`, 2.2); earn(5, d.x, d.y - 70); burst(d.x, d.y - 30, C.volt, 12); }
  }
  const isAsleep = (d) => d.state === 'sleep' || d.state === 'home';
  const isFree = (d) => !['held', 'air', 'chute', 'balloon', 'space', 'home', 'rocket', 'stack', 'swim'].includes(d.state);

  /* ================= Particles, floats, items ================= */
  const parts = [], floats = [], items = [], clouds = [], bolts = [], bubbles = [], rockets = [], beams = [];
  function burst(x, y, color, n = 10, speed = 220) {
    for (let i = 0; i < n; i++) { const a = rand(0, Math.PI * 2), v = rand(speed * 0.3, speed); parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, life: rand(0.4, 0.9), color, g: 420, size: rand(3, 6) }); }
  }
  const floatText = (text, x, y, color = C.cyan) => floats.push({ text, x, y, t: 1.4, color });

  /* ================= Currency, levels, toasts ================= */
  const worldLevel = (e = S.earned) => 1 + Math.floor(Math.sqrt(e / 40));
  const levelStart = (L) => (L - 1) * (L - 1) * 40;
  function earn(n, x, y) {
    if (!n) return;
    const before = worldLevel();
    S.sparks += n; S.earned += Math.max(0, n);
    if (x != null) floatText(`+${n}`, x, y, C.cyan);
    bumpChip('#wSparks');
    if (worldLevel() > before) { SFX.level(); toast(`World level ${worldLevel()}`, 'New things in the shop.', true); if (worldLevel() >= 10) unlock('level10'); }
    hud();
  }
  function bumpChip(sel) { const el = $(sel).parentElement; el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }
  const toastsEl = $('#wToasts');
  function toast(title, sub = '', secret = false) {
    const el = document.createElement('div');
    el.className = `w-toast${secret ? ' w-toast--secret' : ''}`;
    el.innerHTML = `<div><b></b><small></small></div>`;
    el.querySelector('b').textContent = title; el.querySelector('small').textContent = sub;
    toastsEl.appendChild(el);
    while (toastsEl.children.length > 3) toastsEl.firstChild.remove();
    setTimeout(() => { el.classList.add('is-out'); setTimeout(() => el.remove(), 400); }, 3200);
  }

  /* ================= Secrets + stats + quests ================= */
  const ACH = Object.fromEntries(D.ACH.map((a) => [a.id, a]));
  function unlock(id) {
    if (S.ach[id] || !ACH[id]) return;
    S.ach[id] = Date.now();
    const a = ACH[id];
    SFX.secret();
    toast(`Secret: ${a.name}`, `${a.desc} +${a.reward}`, true);
    earn(a.reward);
    $('#wJournalDot').hidden = false;
    const hatFor = { garden: 'flower', boots: 'boot', space: 'antenna', sleepall: 'halo' }[id];
    if (hatFor) giveHat(hatFor);
    if (Object.keys(S.hats).length >= 6) unlock('hats');
    save();
  }
  function giveHat(id) {
    if (S.hats[id]) return;
    S.hats[id] = Date.now();
    const h = D.HATS.find((x) => x.id === id);
    toast(`New hat: ${h ? h.name : id}`, 'Hold a Dropling to put it on.');
    if (Object.keys(S.hats).length >= 6) unlock('hats');
  }
  function bump(k, n = 1) {
    S.stats[k] = stat(k) + n;
    const s = stat(k);
    if (k === 'poke') { if (s >= 1) unlock('hello'); if (s >= 100) unlock('poke100'); if (s >= 1000) unlock('poke1000'); }
    if (k === 'snack' && s >= 25) unlock('snacks25');
    if (k === 'zapDropling' && s >= 10) unlock('charged');
    if (k === 'fish' && s >= 10) unlock('fish10');
    if (k === 'fireworkNight' && s >= 25) unlock('lights');
    if (k === 'dropEat') unlock('switched');
    if (k === 'tickle') unlock('tickle');
    if (k === 'splash') unlock('splash');
    if (k === 'stack2') unlock('totem');
    if (k === 'stack3') unlock('tower');
    checkQuests();
  }

  /* ---------- Daily gift + quests ---------- */
  function rollDaily() {
    const today = dayKey();
    if (S.daily.date === today) return;
    const pool = D.QUESTS.filter((q) => (!q.tool || S.tools[q.tool]) && (!q.building || S.built[q.building]));
    const qs = [];
    while (qs.length < 3 && pool.length) qs.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
    S.daily.date = today;
    S.daily.claimed = false;
    S.daily.quests = qs.map((q) => ({ id: q.id, base: stat(q.stat), done: false, claimed: false }));
  }
  function questDef(id) { return D.QUESTS.find((q) => q.id === id); }
  function questProgress(q) { const d = questDef(q.id); return Math.min(d.n, stat(d.stat) - q.base); }
  function checkQuests() {
    for (const q of S.daily.quests) {
      if (q.done) continue;
      const d = questDef(q.id);
      if (questProgress(q) >= d.n) { q.done = true; toast('Daily quest done', `${d.text}. Claim it in Daily.`); dots(); }
    }
  }
  function claimGift() {
    if (S.daily.claimed) return;
    const yesterday = dayKey(new Date(Date.now() - 86400000));
    S.daily.streak = S.daily.lastClaim === yesterday ? S.daily.streak + 1 : 1;
    S.daily.lastClaim = dayKey();
    S.daily.claimed = true;
    const amt = 20 + 10 * Math.min(S.daily.streak, 10);
    earn(amt);
    SFX.coin();
    toast(`Daily gift +${amt}`, `${S.daily.streak}-day streak`);
    if (S.daily.streak >= 7) unlock('streak7');
    if (S.daily.streak >= 30) unlock('streak30');
    save(); dots();
  }
  function dots() {
    $('#wDailyDot').hidden = S.daily.claimed && !S.daily.quests.some((q) => q.done && !q.claimed);
  }

  /* ================= Island state ================= */
  const W8 = {
    rain: 0, snowing: 0, rainTotal: 0, rainbow: 0, lowG: 0, party: 0, disco: 0, wind: 0, windDir: 0,
    sunTaps: 0, moonTaps: 0, signTaps: 0, signFlip: 0, fallsTaps: 0, moonWink: 0, treeGlow: 0, treeShake: 0, treeCool: 0,
    sky: null, idle: 0, tagFired: false, eventT: rand(45, 80), shake: 0, fishing: null, flowerT: 0, snowT: 0, telescope: null,
    rocket: null, slump: null, balloon: null, comet: null, plane: null, fallsGlow: 0, passiveT: 60, keys: '',
  };

  /* ================= Drawing helpers ================= */
  function rrc(c, x, y, w, h, r) {
    if (w < 0) { x += w; w = -w; }
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    c.beginPath(); c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  }
  const rr = (x, y, w, h, r) => rrc(ctx, x, y, w, h, r);
  function gemShape(c, x, y, s, cols, glow = 0, rot = 0) {
    c.save(); c.translate(x, y); c.rotate(rot + Math.PI / 4);
    const g = c.createLinearGradient(-s / 2, -s / 2, s / 2, s / 2);
    g.addColorStop(0, cols[0]); g.addColorStop(0.5, cols[1]); g.addColorStop(1, cols[2]);
    if (glow) { c.shadowColor = 'rgba(61,224,255,.8)'; c.shadowBlur = glow; }
    c.fillStyle = g;
    const r = Math.min(s * 0.27, s / 2);
    c.beginPath(); c.moveTo(-s / 2 + r, -s / 2); c.arcTo(s / 2, -s / 2, s / 2, s / 2, r); c.arcTo(s / 2, s / 2, -s / 2, s / 2, r); c.arcTo(-s / 2, s / 2, -s / 2, -s / 2, r); c.arcTo(-s / 2, -s / 2, s / 2, -s / 2, r); c.fill();
    c.restore();
  }
  function chevrons(c, x, y, s, top = '#fff', low = C.volt) {
    c.save(); c.lineCap = 'round'; c.lineJoin = 'round'; c.lineWidth = s * 0.1;
    const k = s * 0.2;
    c.strokeStyle = top; c.beginPath(); c.moveTo(x - k, y - k * 0.05); c.lineTo(x, y - k * 0.85); c.lineTo(x + k, y - k * 0.05); c.stroke();
    c.strokeStyle = low; c.beginPath(); c.moveTo(x - k, y + k * 0.8); c.lineTo(x, y); c.lineTo(x + k, y + k * 0.8); c.stroke();
    c.restore();
  }
  function textC(text, x, y, font, color, alpha = 1, align = 'center') {
    ctx.save(); ctx.globalAlpha = alpha; ctx.font = font; ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillText(text, x, y); ctx.restore();
  }
  function bubbleBox(text, x, y) {
    ctx.save(); ctx.font = FB(12, 600);
    const w = Math.min(160, ctx.measureText(text).width + 18), h = 24;
    const bx = clamp(x - w / 2, 4, LW - w - 4), by = y - h;
    ctx.fillStyle = C.ice; rr(bx, by, w, h, 12); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x - 5, by + h - 1); ctx.lineTo(x, by + h + 6); ctx.lineTo(x + 5, by + h - 1); ctx.fill();
    ctx.fillStyle = C.ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, bx + w / 2, by + h / 2 + 1, w - 10);
    ctx.restore();
  }

  /* ---------- Hats ---------- */
  function drawHat(c, id, s, face, t) {
    // origin: top of the head
    c.save();
    c.lineCap = 'round'; c.lineJoin = 'round';
    switch (id) {
      case 'cap':
        c.fillStyle = C.cyan; c.beginPath(); c.arc(0, s * 0.1, s * 0.26, Math.PI, 0); c.fill();
        c.fillStyle = '#119ec0'; rrc(c, face > 0 ? 0 : -s * 0.42, s * 0.06, s * 0.42, s * 0.08, 3); c.fill();
        break;
      case 'beanie':
        c.fillStyle = C.volt; c.beginPath(); c.arc(0, s * 0.12, s * 0.27, Math.PI, 0); c.fill();
        c.fillStyle = '#9ccc1f'; c.fillRect(-s * 0.28, s * 0.08, s * 0.56, s * 0.08);
        c.fillStyle = C.ice; c.beginPath(); c.arc(0, -s * 0.18, s * 0.08, 0, Math.PI * 2); c.fill();
        break;
      case 'party':
        c.fillStyle = C.cyan; c.beginPath(); c.moveTo(-s * 0.18, s * 0.12); c.lineTo(0, -s * 0.42); c.lineTo(s * 0.18, s * 0.12); c.fill();
        c.strokeStyle = C.volt; c.lineWidth = s * 0.05; c.beginPath(); c.moveTo(-s * 0.1, -s * 0.05); c.lineTo(s * 0.08, -s * 0.12); c.stroke();
        c.fillStyle = C.volt; c.beginPath(); c.arc(0, -s * 0.44, s * 0.07, 0, Math.PI * 2); c.fill();
        break;
      case 'band':
        c.strokeStyle = C.volt; c.lineWidth = s * 0.08;
        c.beginPath(); c.moveTo(-s * 0.2, s * 0.34); c.lineTo(0, s * 0.2); c.lineTo(s * 0.2, s * 0.34); c.stroke();
        break;
      case 'chef':
        c.fillStyle = '#fff'; c.fillRect(-s * 0.18, -s * 0.05, s * 0.36, s * 0.18);
        c.beginPath(); c.arc(-s * 0.12, -s * 0.1, s * 0.14, 0, Math.PI * 2); c.arc(s * 0.12, -s * 0.1, s * 0.14, 0, Math.PI * 2); c.arc(0, -s * 0.2, s * 0.15, 0, Math.PI * 2); c.fill();
        break;
      case 'top':
        c.fillStyle = C.ink; c.fillRect(-s * 0.3, s * 0.06, s * 0.6, s * 0.07); c.fillRect(-s * 0.18, -s * 0.36, s * 0.36, s * 0.44);
        c.fillStyle = C.cyan; c.fillRect(-s * 0.18, -s * 0.02, s * 0.36, s * 0.06);
        break;
      case 'crown':
        c.fillStyle = C.volt; c.shadowColor = 'rgba(198,255,61,.8)'; c.shadowBlur = 8;
        c.beginPath(); c.moveTo(-s * 0.22, s * 0.12); c.lineTo(-s * 0.22, -s * 0.12); c.lineTo(-s * 0.1, 0); c.lineTo(0, -s * 0.2); c.lineTo(s * 0.1, 0); c.lineTo(s * 0.22, -s * 0.12); c.lineTo(s * 0.22, s * 0.12); c.fill();
        break;
      case 'flower':
        c.translate(face * s * 0.16, s * 0.06);
        c.fillStyle = C.ice; for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; c.beginPath(); c.arc(Math.cos(a) * s * 0.08, Math.sin(a) * s * 0.08, s * 0.07, 0, Math.PI * 2); c.fill(); }
        c.fillStyle = C.volt; c.beginPath(); c.arc(0, 0, s * 0.06, 0, Math.PI * 2); c.fill();
        break;
      case 'leaf':
        c.rotate(face * 0.5); c.fillStyle = '#2fd1a8'; c.beginPath(); c.ellipse(0, -s * 0.06, s * 0.08, s * 0.2, 0, 0, Math.PI * 2); c.fill();
        c.strokeStyle = '#13836a'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(0, s * 0.12); c.lineTo(0, -s * 0.24); c.stroke();
        break;
      case 'boot':
        c.fillStyle = '#3a4a7a'; rrc(c, -s * 0.12, -s * 0.34, s * 0.22, s * 0.42, 5); c.fill(); rrc(c, face > 0 ? -s * 0.12 : -s * 0.28, -s * 0.02, s * 0.4, s * 0.12, 5); c.fill();
        break;
      case 'antenna': {
        const wob = Math.sin(t * 6) * s * 0.06;
        c.strokeStyle = C.ice; c.lineWidth = 2; c.beginPath(); c.moveTo(0, s * 0.1); c.lineTo(wob, -s * 0.3); c.stroke();
        c.fillStyle = C.volt; c.beginPath(); c.arc(wob, -s * 0.34, s * 0.08, 0, Math.PI * 2); c.fill();
        break;
      }
      case 'halo':
        c.strokeStyle = C.volt; c.lineWidth = 3; c.shadowColor = 'rgba(198,255,61,.9)'; c.shadowBlur = 10;
        c.beginPath(); c.ellipse(0, -s * 0.16 + Math.sin(t * 3) * 2, s * 0.22, s * 0.07, 0, 0, Math.PI * 2); c.stroke();
        break;
      default: break;
    }
    c.restore();
  }

  /* ---------- A Dropling ---------- */
  // (x, y) = feet. Expression comes from state.
  function drawDropling(c, d, x, y, s = 42, opts = {}) {
    const t = opts.t ?? perfT;
    const slumped = d.p.happy < 22 && !d.hyper;
    let cols = VARIANTS[d.p.v] || VARIANTS[0];
    if (slumped) cols = ['#b6c0dc', '#8f9cc0', '#5f6b90'];
    const moving = opts.moving;
    c.save();
    c.translate(x, y);
    // feet
    const step = moving ? Math.sin(t * (d.hyper ? 30 : 16)) * s * 0.12 : 0;
    c.fillStyle = C.ink;
    c.beginPath(); c.ellipse(-s * 0.16 + step, -s * 0.05, s * 0.13, s * 0.06, 0, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.ellipse(s * 0.16 - step, -s * 0.05, s * 0.13, s * 0.06, 0, 0, Math.PI * 2); c.fill();
    const bob = moving ? Math.abs(Math.sin(t * (d.hyper ? 30 : 16))) * s * 0.05 : Math.sin(t * 2 + d.anim) * s * 0.012;
    const sq = 1 + (d.squash || 0) * 0.25;
    c.translate(0, -s * 0.56 - bob);
    c.rotate(d.rot || 0);
    c.scale(sq, 1 / sq);
    // aura
    if (d.charged > 0) {
      c.strokeStyle = C.volt; c.lineWidth = 2;
      for (let i = 0; i < 6; i++) { const a = t * 6 + i; const r1 = s * 0.6, r2 = s * (0.75 + Math.random() * 0.15); c.beginPath(); c.moveTo(Math.cos(a) * r1, Math.sin(a) * r1); c.lineTo(Math.cos(a + 0.2) * r2, Math.sin(a + 0.2) * r2); c.stroke(); }
    }
    gemShape(c, 0, 0, s * 0.72, cols, d.hyper > 0 ? 22 : opts.glow || 0);
    // shine
    c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.ellipse(-s * 0.1, -s * 0.33, s * 0.12, s * 0.05, -0.3, 0, Math.PI * 2); c.fill();
    // face
    const face = d.face || 1, ex = face * s * 0.07, ey = -s * 0.02;
    const asleep = d.state === 'sleep' || d.state === 'home';
    const blinking = d.blink < 0.12;
    c.strokeStyle = C.ink; c.fillStyle = '#fff'; c.lineWidth = s * 0.05; c.lineCap = 'round';
    if (d.dizzy > 0) {
      for (const k of [-1, 1]) { c.beginPath(); for (let a = 0; a < 9; a += 0.4) { const r = a * s * 0.012; c.lineTo(ex + k * s * 0.11 + Math.cos(a + t * 8) * r, ey + Math.sin(a + t * 8) * r); } c.stroke(); }
    } else if (asleep || blinking || d.state === 'laugh') {
      for (const k of [-1, 1]) { c.beginPath(); c.arc(ex + k * s * 0.11, ey + (d.state === 'laugh' ? s * 0.03 : 0), s * 0.06, d.state === 'laugh' ? Math.PI * 1.15 : 0.2, d.state === 'laugh' ? Math.PI * 1.85 : Math.PI - 0.2); c.stroke(); }
    } else {
      for (const k of [-1, 1]) { c.beginPath(); c.ellipse(ex + k * s * 0.11, ey, s * 0.075, s * 0.095, 0, 0, Math.PI * 2); c.fill(); }
      c.fillStyle = C.ink;
      const look = d.look != null ? d.look : face * s * 0.025;
      for (const k of [-1, 1]) { c.beginPath(); c.arc(ex + k * s * 0.11 + look, ey + (d.lookY || 0), s * 0.04, 0, Math.PI * 2); c.fill(); }
      if (d.grumpy > 0) { c.beginPath(); c.moveTo(ex - s * 0.2, ey - s * 0.13); c.lineTo(ex - s * 0.05, ey - s * 0.08); c.moveTo(ex + s * 0.2, ey - s * 0.13); c.lineTo(ex + s * 0.05, ey - s * 0.08); c.stroke(); }
    }
    // mouth
    c.strokeStyle = C.ink; c.lineWidth = s * 0.045;
    const my = ey + s * 0.16;
    if (d.state === 'laugh' || d.hyper > 0 || opts.happy) { c.fillStyle = C.ink; c.beginPath(); c.arc(ex, my - s * 0.02, s * 0.07, 0, Math.PI); c.fill(); }
    else if (d.state === 'air' || d.state === 'held' || opts.surprised) { c.beginPath(); c.arc(ex, my, s * 0.035, 0, Math.PI * 2); c.stroke(); }
    else if (asleep) { c.beginPath(); c.moveTo(ex - s * 0.04, my); c.lineTo(ex + s * 0.04, my); c.stroke(); }
    else if (d.grumpy > 0 || slumped) { c.beginPath(); c.arc(ex, my + s * 0.05, s * 0.06, Math.PI * 1.15, Math.PI * 1.85); c.stroke(); }
    else { c.beginPath(); c.arc(ex, my - s * 0.03, s * 0.06, 0.25, Math.PI - 0.25); c.stroke(); }
    // hat
    if (d.p.hat && !d.hatOff) { c.save(); c.translate(0, -s * 0.5); drawHat(c, d.p.hat, s, face, t); c.restore(); }
    else if (opts.birthday) { c.save(); c.translate(0, -s * 0.5); drawHat(c, 'party', s, face, t); c.restore(); }
    c.restore();
    // wet drips
    if (d.wet > 0) { c.fillStyle = 'rgba(61,224,255,.8)'; for (let i = 0; i < 2; i++) { const dy = ((t * 40 + i * 13) % 26); c.beginPath(); c.arc(x + (i ? 10 : -12), y - s * 0.4 + dy, 2, 0, Math.PI * 2); c.fill(); } }
    if (asleep && d.state === 'sleep') textC('z', x + 14, y - s * 1.25 - ((t * 12) % 14), FD(14), C.ice, 0.7);
  }

  /* ================= AI ================= */
  function setState(d, state, t = rand(1.5, 4)) { d.state = state; d.t = t; }
  function goTo(d, x, then, speed) { d.tx = clamp(x, PL + 14, PR - 14); d.then = then; d.state = 'walk'; d.t = 20; d.speed = speed; }
  function nearest(x, filter = isFree) {
    let best = null, bd = Infinity;
    for (const d of DR) { if (!filter(d)) continue; const dd = Math.abs(d.x - x); if (dd < bd) { bd = dd; best = d; } }
    return best;
  }
  function think(d) {
    const ck = CK;
    if (d.wet > 0 && W8.rain <= 0 && Math.random() < 0.3) { setState(d, 'shake', 0.8); return; }
    if (W8.party > 0) { goTo(d, SPOT.stage() + rand(-80, 30), 'dance'); return; }
    if (W8.rain > 0 && Math.random() < 0.45) { setState(d, 'dance', rand(2, 4)); if (Math.random() < 0.4) sayLine(d, 'rain'); return; }
    if (W8.snowing > 0 && Math.random() < 0.3) { sayLine(d, 'cold'); }
    if (ck.night) {
      if (S.built.campfire && Math.random() < 0.7) { goTo(d, SPOT.fire() + rand(-60, 60), 'sitfire'); return; }
      if (Math.random() < 0.55) { goTo(d, SPOT.hq(), 'home'); return; }
      if (Math.random() < 0.3) { setState(d, 'lookup', rand(3, 6)); if (Math.random() < 0.4) sayLine(d, 'night'); return; }
    }
    if (d.p.happy < 22 && Math.random() < 0.5) { setState(d, 'sit', rand(3, 6)); if (Math.random() < 0.5) say(d, 'Meh.'); return; }
    const r = Math.random();
    if (r < 0.32) { goTo(d, d.x + rand(-180, 180), 'idle'); return; }
    if (r < 0.44) { setState(d, 'sit', rand(2, 5)); return; }
    if (r < 0.54 && S.built.trampoline) { goTo(d, SPOT.tramp() + rand(-14, 14), 'bounce'); return; }
    if (r < 0.6 && S.built.swing && !DR.some((o) => o.state === 'swing')) { goTo(d, SPOT.tree() + 30, 'swing'); return; }
    if (r < 0.7) {
      const o = DR.find((o) => o !== d && isFree(o) && !isAsleep(o) && Math.abs(o.x - d.x) < 220);
      if (o) { goTo(d, o.x + (d.x < o.x ? -34 : 34), 'chat'); d.chatWith = o; return; }
    }
    if (r < 0.78) { setState(d, 'lookup', rand(2, 4)); return; }
    if (r < 0.84) { sayLine(d, 'idle'); setState(d, 'idle', rand(2, 4)); return; }
    setState(d, 'idle', rand(1, 3));
  }
  function arrive(d) {
    const then = d.then; d.then = null; d.speed = null;
    switch (then) {
      case 'dance': setState(d, 'dance', W8.party > 0 ? W8.party : rand(3, 5)); break;
      case 'sitfire': setState(d, 'sitfire', rand(8, 16)); d.face = Math.sign(SPOT.fire() - d.x) || 1; break;
      case 'home': setState(d, 'home', rand(20, 60)); break;
      case 'bounce': if (S.built.trampoline) { setState(d, 'bounce', rand(3, 6)); } else think(d); break;
      case 'swing': setState(d, 'swing', rand(5, 10)); break;
      case 'chat': {
        const o = d.chatWith;
        if (o && isFree(o) && !isAsleep(o)) { setState(d, 'chat', 3); setState(o, 'chat', 3); d.face = Math.sign(o.x - d.x) || 1; o.face = -d.face; sayLine(d, 'chat'); setTimeout(() => o.state === 'chat' && sayLine(o, 'chat'), 900); }
        else think(d);
        break;
      }
      case 'eat': {
        const it = d.food;
        if (it && !it.gone && Math.abs(it.x - d.x) < 30) eatItem(d, it); else setState(d, 'idle', 0.5);
        break;
      }
      case 'fish': startFishing(d); break;
      case 'fetchHat': if (d.hatItem && !d.hatItem.gone) { d.hatItem.gone = true; d.hatOff = false; say(d, 'Got it.'); } setState(d, 'idle', 1); break;
      case 'look': setState(d, 'lookup', 3); sayLine(d, 'wow'); break;
      case 'build': setState(d, 'build', 4); break;
      default: setState(d, 'idle', rand(1, 3));
    }
  }

  function updateDropling(d, dt) {
    d.anim += dt; d.blink -= dt; if (d.blink < 0) d.blink = rand(2.5, 5.5);
    if (d.bubble) { d.bubble.t -= dt; if (d.bubble.t <= 0) d.bubble = null; }
    d.pokeN = Math.max(0, d.pokeN - dt * 0.8);
    d.grumpy = Math.max(0, (d.grumpy || 0) - dt);
    d.squash = Math.max(0, d.squash - dt * 4);
    if (d.wet > 0) d.wet -= dt;
    if (d.dizzy > 0) { d.dizzy -= dt; if (d.dizzy <= 0 && d.state === 'dizzy') setState(d, 'idle', 0.5); }
    if (d.hyper > 0) { d.hyper -= dt; if (Math.random() < 0.5) parts.push({ x: d.x + rand(-10, 10), y: d.y - rand(10, 40), vx: rand(-20, 20), vy: rand(-40, 0), life: 0.4, color: C.volt, g: 0, size: 3 }); }
    if (d.charged > 0) { d.charged -= dt; }
    const lowG = W8.lowG > 0;
    // wind pushes grounded Droplings
    if (W8.wind > 0 && isFree(d) && d.state !== 'home') {
      if (Math.random() < dt * 3) { d.state = 'air'; d.vx = W8.windDir * rand(200, 380); d.vy = -rand(120, 300); d.vr = W8.windDir * rand(3, 8); }
    }
    switch (d.state) {
      case 'held': break;
      case 'air': {
        const g = lowG ? 140 : 1500;
        const prevY = d.y;
        d.vy += g * dt; if (lowG) d.vy = Math.min(d.vy, 60);
        d.vx *= Math.pow(lowG ? 0.6 : 0.85, dt);
        d.x += d.vx * dt; d.y += d.vy * dt; d.rot += d.vr * dt;
        if (W8.wind > 0) d.vx += W8.windDir * 260 * dt;
        // space
        if (d.y < -260 && d.vy < 0) { d.state = 'space'; d.t = 3.5; bump('space'); unlock('space'); SFX.whoosh(); break; }
        // land on another Dropling's head
        if (d.vy > 0) {
          for (const o of DR) {
            if (o === d || !(onGroundish(o) || o.state === 'stack') || o.stackUp) continue;
            const head = o.y - 44;
            if (Math.abs(d.x - o.x) < 20 && prevY <= head + 4 && d.y >= head) { stackOnto(d, o); break; }
          }
          if (d.state === 'stack') break;
        }
        // ground
        if (d.vy > 0 && d.y >= GY && prevY <= GY + 6 && onIsland(d.x)) landing(d);
        else if (d.y > LH + 80) { rescue(d); }
        break;
      }
      case 'stack': {
        const o = d.stackOn;
        if (!o || !(onGroundish(o) || o.state === 'stack') || Math.random() < dt * 0.04) { unstack(d); d.state = 'air'; d.vy = -150; d.vx = rand(-60, 60); break; }
        d.x = o.x; d.y = o.y - 44; d.face = o.face; d.rot = Math.sin(perfT * 3 + d.anim) * 0.05;
        break;
      }
      case 'space':
        d.t -= dt;
        if (d.t <= 0) {
          d.state = 'air'; d.x = clamp(d.x, PL + 60, PR - 60); d.y = -60; d.vy = 200; d.vx = 0; d.vr = 2;
          // one moon rock a day from space trips, so crystals stay special
          if (S.days.space !== dayKey()) { S.days.space = dayKey(); d.moonRock = true; } else d.spaceNote = true;
        }
        break;
      case 'chute': case 'balloon': {
        const tgt = GY;
        if (d.state === 'chute') { d.y += 70 * dt; d.x += Math.sin(perfT * 1.5 + d.anim) * 20 * dt; }
        else { d.y -= 60 * dt; d.x += Math.sin(perfT + d.anim) * 10 * dt; }
        if ((d.state === 'chute' && d.y >= tgt) || (d.state === 'balloon' && d.y <= tgt - 60)) {
          if (d.state === 'balloon') { d.state = 'air'; d.vy = 0; d.vx = 0; d.y = tgt - 60; say(d, 'I\'m back.'); }
          else { d.y = tgt; setState(d, 'idle', 1.5); if (d.hello) { sayLine(d, 'hello', 2.6); d.hello = false; } }
        }
        break;
      }
      case 'swim':
        d.t -= dt; d.y = GY + 6 + Math.sin(perfT * 3) * 2;
        d.x += Math.sign(d.swimTo - d.x) * 30 * dt;
        if (Math.abs(d.x - d.swimTo) < 4 || d.t <= 0) { d.y = GY; d.state = 'shake'; d.t = 0.9; }
        break;
      case 'shake':
        d.t -= dt; d.rot = Math.sin(perfT * 40) * 0.15;
        if (d.t <= 0) { d.rot = 0; d.wet = 0; setState(d, 'idle', 0.5); }
        break;
      case 'walk': {
        const sp = d.speed || (d.hyper > 0 ? 190 : d.charged > 0 ? 150 : d.p.hat === 'band' ? 70 : 52) * (d.p.happy < 22 ? 0.6 : 1);
        const dir = Math.sign(d.tx - d.x); d.face = dir || d.face;
        d.x += dir * sp * dt; d.t -= dt;
        if (Math.abs(d.tx - d.x) < 4 || d.t <= 0) { d.x = d.tx; arrive(d); }
        break;
      }
      case 'home':
        d.t -= dt;
        if (d.t <= 0 && (!CK.night || Math.random() < 0.15)) { d.state = 'idle'; d.t = 1; d.x = SPOT.hq() + rand(-10, 10); }
        else if (d.t <= 0) d.t = rand(20, 60);
        break;
      case 'sleep':
        d.t -= dt; if (Math.random() < dt * 0.3) SFX.snore();
        if (d.t <= 0) { setState(d, 'idle', 1); say(d, 'Good nap.'); }
        break;
      case 'bounce':
        d.t -= dt; d.y = GY - Math.abs(Math.sin(perfT * 4 + d.anim)) * 70; d.x += (SPOT.tramp() - d.x) * dt * 3;
        if (Math.abs(Math.sin(perfT * 4 + d.anim)) < 0.08) d.squash = 0.6;
        if (d.t <= 0 || !S.built.trampoline) { d.y = GY; setState(d, 'idle', 1); }
        break;
      case 'swing': {
        d.t -= dt;
        // pivot on the branch, 60 units of rope
        const tx = SPOT.tree() + 34, ang = Math.sin(perfT * 2.2) * 0.7;
        d.x = tx + Math.sin(ang) * 60; d.y = GY - 104 + Math.cos(ang) * 60; d.rot = ang * 0.5;
        if (d.t <= 0 || !S.built.swing) { d.rot = 0; d.state = 'air'; d.vy = -100; d.vx = 80; }
        break;
      }
      case 'dance':
        d.t -= dt; d.rot = Math.sin(perfT * 9 + d.anim) * 0.25; d.y = GY - Math.abs(Math.sin(perfT * 9 + d.anim)) * 10;
        if (Math.random() < dt * 0.4) d.face *= -1;
        if (d.t <= 0) { d.rot = 0; d.y = GY; setState(d, 'idle', 0.5); }
        break;
      case 'laugh':
        d.t -= dt; d.rot = Math.sin(perfT * 30) * 0.1;
        if (d.t <= 0) { d.rot = 0; setState(d, d.held ? 'held' : 'idle', 0.5); }
        break;
      case 'fish': updateFishing(d, dt); break;
      case 'build':
        d.t -= dt; d.rot = Math.sin(perfT * 12) * 0.1;
        if (d.t <= 0) { d.rot = 0; buildSnowman(d.x + d.face * 30); setState(d, 'idle', 1); say(d, 'Snow buddy!'); }
        break;
      case 'tag': {
        d.t -= dt;
        const o = d.chase;
        if (!o || d.t <= 0 || !isFree(o)) { setState(d, 'idle', 1); break; }
        const dir = Math.sign(o.x - d.x); d.face = dir; d.x += dir * 120 * dt;
        if (Math.abs(o.x - d.x) < 20) { say(d, 'Tag!'); o.chase = d; o.state = 'tag'; o.t = rand(4, 7); d.state = 'flee'; d.t = 2; d.fleeDir = -dir; }
        break;
      }
      case 'flee':
        d.t -= dt; d.face = d.fleeDir; d.x = clamp(d.x + d.fleeDir * 110 * dt, PL + 20, PR - 20);
        if (d.t <= 0) setState(d, 'idle', 1);
        break;
      default: {
        // idle-type states: idle, sit, lookup, chat, sitfire, dizzy
        d.t -= dt;
        if (d.hyper > 0 && d.state !== 'dizzy') { goTo(d, rand(PL + 30, PR - 30), 'idle'); if (Math.random() < 0.3) { d.state = 'air'; d.vy = -520; d.vr = d.face * 12; d.vx = d.face * 120; } break; }
        if (d.charged > 0 && d.state !== 'dizzy') { goTo(d, d.x + rand(-160, 160), 'idle', 160); break; }
        if (d.state === 'sitfire' && Math.random() < dt * 0.05) sayLine(d, pick(['chat', 'night']));
        if (d.t <= 0 && d.state !== 'dizzy') think(d);
      }
    }
    // bubbles: Droplings pop bubbles that drift near them
    if (bubbles.length && isFree(d) && !isAsleep(d)) {
      for (const b of bubbles) {
        if (b.gone) continue;
        if (Math.abs(b.x - d.x) < 24 && Math.abs(b.y - (d.y - 30)) < 30) { popBubble(b); gainXP(d, 1, 1); }
        else if (d.state !== 'air' && Math.abs(b.x - d.x) < 60 && b.y > d.y - 130 && b.y < d.y - 50 && Math.random() < dt * 2) { d.state = 'air'; d.vy = -560; d.vx = (b.x - d.x) * 2; d.vr = 0; }
      }
    }
    // charged Droplings zap whoever they touch
    if (d.charged > 0) for (const o of DR) if (o !== d && o.charged <= 0 && isFree(o) && Math.abs(o.x - d.x) < 22 && Math.abs(o.y - d.y) < 30) { chargeUp(o); }
    // moon rock delivery
    if (d.moonRock && d.state !== 'air' && d.state !== 'space') { d.moonRock = false; S.crystals++; bumpChip('#wCrys'); say(d, 'Moon rock!', 2.4); floatText('+1 crystal', d.x, d.y - 70, C.volt); hud(); }
    if (d.spaceNote && d.state !== 'air' && d.state !== 'space') { d.spaceNote = false; say(d, 'Space was nice. No rocks today.', 2.4); }
    // a hat that blew away for good comes back
    if (d.hatOff && (!d.hatItem || d.hatItem.gone) && d.state !== 'walk') { d.hatOff = false; d.hatItem = null; }
  }
  const onGroundish = (o) => ['idle', 'sit', 'lookup', 'chat', 'sitfire', 'dizzy', 'sleep'].includes(o.state) && Math.abs(o.y - GY) < 3;
  function stackOnto(d, o) {
    d.state = 'stack'; d.stackOn = o; o.stackUp = d; d.vx = 0; d.vy = 0; d.rot = 0;
    SFX.boing(); burst(d.x, d.y, C.cyan, 6);
    let h = 1, c = d; while (c.stackOn) { h++; c = c.stackOn; }
    say(d, h >= 3 ? 'Tower!' : 'Hi down there.');
    if (h >= 2) bump('stack2');
    if (h >= 3) bump('stack3');
  }
  function unstack(d) { if (d.stackOn) { d.stackOn.stackUp = null; d.stackOn = null; } if (d.stackUp) { const u = d.stackUp; d.stackUp = null; u.stackOn = null; u.state = 'air'; u.vy = -100; u.vx = rand(-60, 60); } }
  function landing(d) {
    const speed = d.vy;
    d.y = GY; d.vy = 0; d.rot = 0; d.vr = 0;
    const px = SPOT.pond(), pw = SPOT.pondW();
    if (Math.abs(d.x - px) < pw / 2 - 6) {
      d.wet = 8; SFX.splash(); burst(d.x, GY, C.cyan, 16, 260);
      if (speed > 250) { bump('splash'); say(d, 'Splash!'); }
      d.state = 'swim'; d.t = 4; d.swimTo = d.x < px ? px - pw / 2 - 12 : px + pw / 2 + 12;
      return;
    }
    if (S.built.trampoline && Math.abs(d.x - SPOT.tramp()) < 34 && speed > 120) {
      d.state = 'air'; d.vy = -clamp(speed * 1.05, 650, 1350); d.vr = rand(-6, 6); d.squash = 1; SFX.boing(); bump('bounce');
      if (d.vy < -1200) say(d, 'Liftoff!');
      return;
    }
    d.squash = clamp(speed / 900, 0.2, 1);
    if (speed > 980 && W8.lowG <= 0) { d.state = 'dizzy'; d.dizzy = 2.2; d.t = 2.2; sayLine(d, 'hard'); SFX.bonk(); W8.shake = 0.2; }
    else { SFX.land(); if (speed > 500) sayLine(d, 'land'); setState(d, 'idle', rand(0.6, 1.4)); }
    // landed on someone (bonk)
    for (const o of DR) if (o !== d && Math.abs(o.x - d.x) < 26 && isFree(o) && o.state !== 'air' && speed > 600) { say(o, 'Bonk!'); o.squash = 1; SFX.bonk(); }
  }
  function rescue(d) {
    d.state = 'balloon'; d.x = clamp(d.x, PL + 60, PR - 60); d.y = LH + 40; d.vx = 0; d.vy = 0; d.rot = 0; d.vr = 0;
    bump('edge'); unlock('flyer');
  }
  function chargeUp(d) {
    d.charged = 5; d.hyper = 0; bump('zapDropling'); gainXP(d, 2, 2); say(d, 'Bzzt!'); burst(d.x, d.y - 30, C.volt, 10);
  }
  function switchOn(d) {
    d.hyper = 8; d.p.happy = Math.max(d.p.happy, 85); gainXP(d, 4, 10); sayLine(d, 'hyper', 2.2); bump('dropEat'); burst(d.x, d.y - 30, C.volt, 18); SFX.coin();
  }

  /* ================= Items: snacks, Mode drops, fruit, crystals, gifts, hats ================= */
  function dropItem(kind, x, y = -30) { const it = { kind, x, y, vy: 0, gone: false, t: 0, landed: false }; items.push(it); return it; }
  function updateItems(dt) {
    for (const it of items) {
      if (it.gone) continue;
      it.t += dt;
      if (!it.landed) {
        it.vy += (W8.lowG > 0 ? 120 : 900) * dt; it.y += it.vy * dt;
        if (it.kind === 'hat') it.x += (it.vx || 0) * dt;
        if (it.y >= GY - 6 && onIsland(it.x)) {
          it.y = GY - 6; it.landed = true; it.vy = 0;
          if (it.kind === 'drop' || it.kind === 'snack' || it.kind === 'fruit' || it.kind === 'gold') callEater(it);
          if (it.kind === 'gift') openGift(it);
          if (it.kind === 'crystal') { burst(it.x, it.y, C.volt, 12); }
        } else if (it.y > LH + 60) it.gone = true;
      } else if ((it.kind === 'snack' || it.kind === 'drop' || it.kind === 'fruit' || it.kind === 'gold') && it.t > 20) it.gone = true;
      // a visiting Slump eats Mode drops that land near it
      if (it.kind === 'drop' && it.landed && W8.slump && !W8.slump.done && Math.abs(W8.slump.x - it.x) < 50) { it.gone = true; convertSlump(); }
    }
    for (let i = items.length - 1; i >= 0; i--) if (items[i].gone) items.splice(i, 1);
  }
  function callEater(it) {
    const d = nearest(it.x, (o) => isFree(o) && !isAsleep(o) && o.state !== 'dizzy');
    if (!d) return;
    d.food = it; goTo(d, it.x, 'eat', it.kind === 'drop' ? 120 : 90);
  }
  function eatItem(d, it) {
    it.gone = true; d.face = Math.sign(it.x - d.x) || d.face; SFX.eat();
    if (it.kind === 'drop') { switchOn(d); }
    else if (it.kind === 'gold') { sayLine(d, 'eat'); d.p.happy = 100; gainXP(d, 10, 0); earn(20, d.x, d.y - 70); burst(d.x, d.y - 30, C.volt, 16); }
    else { sayLine(d, 'eat'); gainXP(d, 2, 8); bump('snack'); if (Math.random() < 0.5) earn(1, d.x, d.y - 60); }
    setState(d, 'idle', 1.2);
  }
  function drawItem(it) {
    const bob = it.landed ? Math.sin(perfT * 3 + it.x) * 2 : 0;
    const x = it.x, y = it.y + bob;
    if (it.kind === 'drop') { gemShape(ctx, x, y - 10, 18, VARIANTS[0], 16); chevrons(ctx, x, y - 10, 18); }
    else if (it.kind === 'snack' || it.kind === 'fruit') { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y - 8, 8, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = C.cyan; ctx.lineWidth = 2.5; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(x, y - 8, 6, i * 2.1 + perfT, i * 2.1 + perfT + 0.9); ctx.stroke(); } }
    else if (it.kind === 'gold') { ctx.save(); ctx.shadowColor = 'rgba(198,255,61,.9)'; ctx.shadowBlur = 14; ctx.fillStyle = C.volt; ctx.beginPath(); ctx.arc(x, y - 8, 9, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
    else if (it.kind === 'crystal') { ctx.save(); ctx.shadowColor = 'rgba(198,255,61,.9)'; ctx.shadowBlur = 16; ctx.translate(x, y - 12 - Math.abs(Math.sin(perfT * 3)) * 4); ctx.rotate(Math.PI / 4); ctx.fillStyle = C.volt; rr(-8, -8, 16, 16, 4); ctx.fill(); ctx.restore(); }
    else if (it.kind === 'gift') { ctx.fillStyle = C.cyan; rr(x - 12, y - 22, 24, 20, 4); ctx.fill(); ctx.fillStyle = C.volt; ctx.fillRect(x - 2, y - 22, 4, 20); ctx.fillRect(x - 12, y - 14, 24, 4); }
    else if (it.kind === 'hat') { ctx.save(); ctx.translate(x, y - 8); ctx.rotate(it.landed ? 0.3 : perfT * 6); drawHat(ctx, it.hat, 40, 1, perfT); ctx.restore(); }
  }

  /* ================= Fishing ================= */
  function tapPond() {
    if (W8.fishing) { reel(); return; }
    const d = nearest(SPOT.pond(), (o) => isFree(o) && !isAsleep(o) && o.state !== 'dizzy');
    if (!d) return;
    const px = SPOT.pond(), pw = SPOT.pondW();
    const side = d.x < px ? -1 : 1;
    goTo(d, px + side * (pw / 2 + 10), 'fish');
    W8.fishing = { d, phase: 'walk' };
    say(d, 'Gone fishing.');
  }
  function startFishing(d) {
    if (!W8.fishing || W8.fishing.d !== d) { setState(d, 'idle', 1); return; }
    d.state = 'fish'; d.face = Math.sign(SPOT.pond() - d.x) || 1;
    W8.fishing.phase = 'wait'; W8.fishing.t = rand(2.5, 7); W8.fishing.tries = 0;
  }
  function updateFishing(d, dt) {
    const f = W8.fishing;
    if (!f || f.d !== d) { setState(d, 'idle', 1); return; }
    f.t -= dt;
    if (f.phase === 'wait' && f.t <= 0) { f.phase = 'bite'; f.t = 1.4; say(d, '!', 1.4); SFX.pop(); }
    else if (f.phase === 'bite' && f.t <= 0) {
      f.tries++;
      if (f.tries >= 2) { say(d, 'It got away.'); W8.fishing = null; setState(d, 'idle', 1); }
      else { f.phase = 'wait'; f.t = rand(2, 5); say(d, 'So close.'); }
    }
  }
  function reel() {
    const f = W8.fishing;
    if (!f || f.phase === 'walk') return;
    const d = f.d;
    if (f.phase !== 'bite') { say(d, 'Shh. Wait for it.'); return; }
    W8.fishing = null;
    const fish = rollFish();
    catchFish(d, fish);
    setState(d, 'idle', 1.5);
  }
  function rollFish() {
    const ok = D.FISH.filter((f) => !f.when || (f.when === 'night' && CK.night) || (f.when === 'fullmoon' && CK.full && CK.night) || (f.when === 'winter' && CK.season === 'winter'));
    const total = ok.reduce((s, f) => s + f.weight, 0);
    let r = Math.random() * total;
    for (const f of ok) { r -= f.weight; if (r <= 0) return f; }
    return ok[0];
  }
  function catchFish(d, f) {
    const first = !S.fish[f.id];
    S.fish[f.id] = (S.fish[f.id] || 0) + 1;
    bump('fish'); gainXP(d, 3, 5); SFX.fish();
    W8.catchShow = { f, x: d.x + d.face * 20, y: d.y - 90, t: 2.4 };
    sayLine(d, 'fish');
    earn(f.sparks, d.x, d.y - 70);
    if (first) toast(`New catch: ${f.name}`, f.note);
    if (f.id === 'golden') unlock('golden');
    if (f.id === 'boot' && S.fish.boot >= 3) unlock('boots');
    if (f.id === 'mint') { d.p.happy = clamp(d.p.happy + 10, 0, 100); }
    if (f.id === 'hat') {
      // the leaf first, then any regular hat you don't have yet
      const pool = D.HATS.filter((h) => !S.hats[h.id] && !h.crystals && (!h.secret || h.id === 'leaf'));
      if (pool.length) giveHat(pool.some((h) => h.id === 'leaf') ? 'leaf' : pick(pool).id); else earn(20);
    }
    if (f.id === 'bottle') {
      if (S.lore < D.LORE.length) { S.lore++; toast(`Message ${S.lore} of ${D.LORE.length}`, D.LORE[S.lore - 1]); if (S.lore >= D.LORE.length) unlock('lore'); }
      else earn(15);
    }
  }
  function drawFishIcon(c, id, x, y, s) {
    c.save(); c.translate(x, y);
    const body = (col, fin = col) => {
      c.fillStyle = col; c.beginPath(); c.ellipse(0, 0, s * 0.36, s * 0.2, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = fin; c.beginPath(); c.moveTo(s * 0.3, 0); c.lineTo(s * 0.5, -s * 0.16); c.lineTo(s * 0.5, s * 0.16); c.fill();
      c.fillStyle = '#fff'; c.beginPath(); c.arc(-s * 0.2, -s * 0.04, s * 0.05, 0, Math.PI * 2); c.fill();
      c.fillStyle = C.ink; c.beginPath(); c.arc(-s * 0.2, -s * 0.04, s * 0.025, 0, Math.PI * 2); c.fill();
    };
    switch (id) {
      case 'minnow': body(C.blue); break;
      case 'guppy': body(C.cyan, '#119ec0'); break;
      case 'puffer': c.fillStyle = '#6b92ff'; c.beginPath(); c.arc(0, 0, s * 0.3, 0, Math.PI * 2); c.fill(); c.strokeStyle = C.ice; c.lineWidth = 2; for (let i = 0; i < 8; i++) { const a = i * 0.785; c.beginPath(); c.moveTo(Math.cos(a) * s * 0.3, Math.sin(a) * s * 0.3); c.lineTo(Math.cos(a) * s * 0.4, Math.sin(a) * s * 0.4); c.stroke(); } break;
      case 'chevron': c.fillStyle = '#ff9a8a'; rrc(c, -s * 0.25, -s * 0.12, s * 0.5, s * 0.28, 8); c.fill(); chevrons(c, 0, -s * 0.02, s * 0.6, C.ink, C.ink); break;
      case 'eel': c.strokeStyle = C.volt; c.lineWidth = s * 0.14; c.lineCap = 'round'; c.beginPath(); c.moveTo(-s * 0.4, 0); c.bezierCurveTo(-s * 0.15, -s * 0.25, s * 0.15, s * 0.25, s * 0.4, 0); c.stroke(); break;
      case 'mint': c.fillStyle = '#fff'; c.beginPath(); c.arc(0, 0, s * 0.26, 0, Math.PI * 2); c.fill(); c.strokeStyle = C.cyan; c.lineWidth = 3; for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(0, 0, s * 0.18, i * 2.1, i * 2.1 + 0.9); c.stroke(); } break;
      case 'boot': c.fillStyle = '#3a4a7a'; rrc(c, -s * 0.15, -s * 0.35, s * 0.24, s * 0.5, 4); c.fill(); rrc(c, -s * 0.15, 0, s * 0.45, s * 0.16, 5); c.fill(); break;
      case 'bottle': c.fillStyle = 'rgba(61,224,255,.6)'; rrc(c, -s * 0.15, -s * 0.2, s * 0.3, s * 0.45, 6); c.fill(); c.fillRect(-s * 0.06, -s * 0.36, s * 0.12, s * 0.18); c.fillStyle = C.ice; c.fillRect(-s * 0.08, -s * 0.05, s * 0.16, s * 0.12); break;
      case 'hat': drawHat(c, 'cap', s * 1.3, 1, 0); break;
      case 'star': c.fillStyle = C.ice; c.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? s * 0.15 : s * 0.36, a = i * Math.PI / 5 - Math.PI / 2; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.fill(); break;
      case 'moon': body('#f2f6ff', C.muted); c.fillStyle = 'rgba(143,163,217,.6)'; c.beginPath(); c.arc(s * 0.05, s * 0.04, s * 0.05, 0, Math.PI * 2); c.fill(); break;
      case 'frost': body('#cfe8ff', C.ice); break;
      case 'golden': c.shadowColor = 'rgba(198,255,61,.9)'; c.shadowBlur = 12; body(C.volt, '#9ccc1f'); break;
      case 'pouch': c.fillStyle = C.ink; rrc(c, -s * 0.22, -s * 0.28, s * 0.44, s * 0.56, 6); c.fill(); gemShape(c, 0, 0, s * 0.22, VARIANTS[0]); break;
      default: body(C.blue);
    }
    c.restore();
  }

  /* ================= Powers ================= */
  const TOOL = Object.fromEntries(D.TOOLS.map((t) => [t.id, t]));
  const ownsTool = (id) => !!S.tools[id] || (id === 'snow' && CK.season === 'winter');
  const cool = {};
  function useTool(id, p) {
    const now = perfT;
    const cd = { drop: 1.2, snack: 0.8, rain: 3, zap: 0.8, zz: 2, fireworks: 0.25, gravity: 8, meteor: 20, bubbles: 1.5, snow: 4 }[id] || 0;
    if (cool[id] && now < cool[id]) return;
    cool[id] = now + cd;
    const x = clamp(p.x, 10, LW - 10);
    switch (id) {
      case 'drop': dropItem('drop', clamp(x, PL + 20, PR - 20)); SFX.whoosh(); tip('drop'); break;
      case 'snack': dropItem('snack', clamp(x, PL + 20, PR - 20)); SFX.pop(); break;
      case 'rain': clouds.push({ kind: 'rain', x, y: rand(70, 120), life: 9, t: 0 }); bump('rain'); SFX.thunder(); break;
      case 'snow': clouds.push({ kind: 'snow', x, y: rand(70, 120), life: 12, t: 0 }); break;
      case 'zz': clouds.push({ kind: 'zz', x, y: Math.min(p.y, GY - 120), life: 2.5, t: 0 }); napAround(x); break;
      case 'zap': zapAt(x, p.y); break;
      case 'fireworks': launchFirework(x, Math.min(p.y, GY - 80)); break;
      case 'bubbles': bubbles.push({ emitter: true, x, y: Math.min(p.y, GY - 10), life: 4, t: 0 }); break;
      case 'gravity': W8.lowG = 7; for (const d of DR) if (isFree(d) && !isAsleep(d)) { unstack(d); d.state = 'air'; d.vy = -rand(120, 220); d.vr = rand(-2, 2); } toast('Low gravity', 'Everything floats for a bit.'); setTimeout(() => { if (DR.length > 1 && DR.every((d) => d.state === 'air' || d.state === 'home')) unlock('zerog'); }, 1500); break;
      case 'meteor': callMeteor(clamp(x, PL + 40, PR - 40)); break;
      default: break;
    }
  }
  function napAround(x) {
    let n = 0;
    for (const d of DR) if (isFree(d) && Math.abs(d.x - x) < 160) { unstack(d); setState(d, 'sleep', rand(12, 18)); d.hyper = 0; d.charged = 0; n++; }
    if (n) bump('nap');
    setTimeout(checkAllAsleep, 300);
  }
  function checkAllAsleep() { if (DR.length >= 2 && DR.every(isAsleep)) unlock('sleepall'); }
  function zapAt(x, y) {
    SFX.zap(); bump('zap'); W8.shake = 0.15;
    // pick a strike target
    let hitY = GY, target = null;
    const d = DR.filter((o) => o.state !== 'home' && o.state !== 'space' && Math.abs(o.x - x) < 30 && Math.abs(o.y - 25 - y) < 60)[0];
    if (d) { target = 'dropling'; hitY = d.y - 30; x = d.x; }
    else if (Math.abs(x - SPOT.tree()) < 40 && y < GY && y > GY - 170) { target = 'tree'; hitY = GY - 130; x = SPOT.tree(); }
    else if (Math.abs(x - SPOT.pond()) < SPOT.pondW() / 2) { target = 'pond'; hitY = GY + 2; }
    else if (W8.slump && Math.abs(W8.slump.x - x) < 40) { target = 'slump'; hitY = GY - 30; x = W8.slump.x; }
    const pts = []; let px = x + rand(-30, 30), py = -20;
    while (py < hitY) { pts.push([px, py]); py += rand(20, 40); px += rand(-18, 18); }
    pts.push([x, hitY]);
    bolts.push({ pts, t: 0.35 });
    burst(x, hitY, C.volt, 14, 240);
    if (target === 'dropling') { unstack(d); if (d.state === 'sleep' || d.state === 'home') say(d, 'I\'m awake!'); d.state = 'air'; d.vy = -420; d.vr = rand(-8, 8); chargeUp(d); }
    else if (target === 'tree') {
      W8.treeGlow = 5; unlock('rod');
      if (S.days.gold !== dayKey()) { S.days.gold = dayKey(); dropItem('gold', SPOT.tree() + rand(-30, 30), GY - 140); toast('Golden peppermint', 'Once a day, the tree gives one up.'); }
    } else if (target === 'pond') {
      unlock('shock'); SFX.splash();
      for (let i = 0; i < 3; i++) parts.push({ x: x + rand(-20, 20), y: GY, vx: rand(-80, 80), vy: rand(-420, -300), life: 1.2, color: C.cyan, g: 900, size: 7, fish: true });
      if (Math.random() < 0.4) earn(8, x, GY - 60);
    } else if (target === 'slump') { W8.slump.zapped = 2; say2(W8.slump, 'ZZT. Still tired.'); }
    // zapping near the stage starts a disco
    if (S.built.stage && Math.abs(x - SPOT.stage()) < 60) startParty();
  }
  function launchFirework(x, y) {
    rockets.push({ x, y: GY - 10, ty: y, vy: -620, trail: [] }); SFX.firework(); bump('firework');
    if (CK.night) bump('fireworkNight');
  }
  function explode(r) {
    const cols = [C.cyan, C.volt, C.ice, '#6b92ff'];
    const col = pick(cols), col2 = pick(cols);
    const n = 46, sp = rand(160, 260);
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; parts.push({ x: r.x, y: r.y, vx: Math.cos(a) * sp * rand(0.8, 1), vy: Math.sin(a) * sp * rand(0.8, 1), life: rand(1, 1.6), color: i % 2 ? col : col2, g: 120, size: 3, glow: true }); }
    // every so often a firework draws the Mode mark
    if (Math.random() < 0.12) { for (let i = 0; i < 24; i++) { const k = (i / 24) * Math.PI * 2; parts.push({ x: r.x + Math.cos(k) * 40, y: r.y + Math.sin(k) * 40, vx: Math.cos(k + 0.785) * 30, vy: Math.sin(k + 0.785) * 30, life: 1.6, color: C.volt, g: 20, size: 4, glow: true }); } }
    for (const d of DR) if (!isAsleep(d) && isFree(d) && Math.random() < 0.3) say(d, pick(['Ooh!', 'Aah!', 'Whoa!']));
  }
  function callMeteor(x) {
    const today = dayKey();
    if (!S.days.meteor || S.days.meteor.date !== today) S.days.meteor = { date: today, n: 0 };
    W8.meteorFX = { x0: x + 400, y0: -100, x, y: GY, t: 0, dur: 1.1, crystal: S.days.meteor.n < 3 };
    SFX.whoosh();
  }
  function startParty() {
    if (!S.built.stage) return;
    W8.party = 18; W8.disco = 18; bump('party');
    if (W8.rain > 0) unlock('raindance');
    toast('Dance party', 'Everyone to the stage.');
    for (const d of DR) if (isFree(d) && !isAsleep(d)) { goTo(d, SPOT.stage() + rand(-90, 30), 'dance'); if (Math.random() < 0.4) sayLine(d, 'party'); }
  }
  function buildSnowman(x) {
    const key = `${new Date().getFullYear()}-${CK.season}`;
    if (S.snow.key !== key) S.snow = { key, xs: [] };
    if (S.snow.xs.length < 8) S.snow.xs.push(clamp((x - PL) / PWd(), 0.03, 0.97));
    unlock('snowday');
  }

  /* ================= Visitors ================= */
  function say2(v, text) { v.bubble = { text, t: 2 }; }
  function scheduleEvent(dt) {
    W8.eventT -= dt;
    if (W8.eventT > 0) return;
    W8.eventT = rand(110, 240);
    const opts = ['balloon', 'plane'];
    if (!W8.slump) opts.push('slump', 'slump');
    if (CK.night && !W8.comet) opts.push('comet', 'comet');
    const k = pick(opts);
    if (k === 'balloon' && !W8.balloon) W8.balloon = { x: -40, y: rand(80, 160), vx: rand(28, 40) };
    if (k === 'plane' && !W8.plane) W8.plane = { x: LW + 40, y: rand(90, 170), vx: -rand(70, 100) };
    if (k === 'slump') W8.slump = { x: Math.random() < 0.5 ? PL - 30 : PR + 30, y: GY, dir: 0, pokes: 0, t: 60, done: false, bubble: null };
    if (k === 'comet') W8.comet = { x: LW + 60, y: rand(30, 110), vx: -rand(260, 340), vy: rand(30, 60) };
  }
  function updateVisitors(dt) {
    const s = W8.slump;
    if (s) {
      s.t -= dt;
      if (s.bubble) { s.bubble.t -= dt; if (s.bubble.t <= 0) s.bubble = null; }
      if (s.done) { s.y -= 50 * dt; s.x += 40 * dt; if (s.y < -80) W8.slump = null; }
      else {
        const mid = (PL + PR) / 2 + (s.x < (PL + PR) / 2 ? -80 : 80);
        if (s.t > 0 && Math.abs(s.x - mid) > 4) s.x += Math.sign(mid - s.x) * 22 * dt;
        if (s.t <= 0) { s.x += (s.x < (PL + PR) / 2 ? -1 : 1) * 30 * dt; if (s.x < PL - 60 || s.x > PR + 60) W8.slump = null; }
        // sleepiness spreads
        for (const d of DR) if (isFree(d) && !isAsleep(d) && Math.abs(d.x - s.x) < 90 && Math.random() < dt * 0.08) { say(d, '*yawn*'); if (Math.random() < 0.3) setState(d, 'sleep', 6); }
        if (!s.greeted) { s.greeted = true; say2(s, 'So… sleepy…'); toast('A Slump wandered in', 'It just needs a lift. Try a Mode Drop.'); }
      }
    }
    const b = W8.balloon;
    if (b) { b.x += b.vx * dt; b.y += Math.sin(perfT + b.x * 0.01) * 6 * dt; if (b.x > LW + 60) W8.balloon = null; }
    const pl = W8.plane;
    if (pl) { pl.x += pl.vx * dt; pl.y += Math.sin(perfT * 2) * 10 * dt; if (pl.x < -60) W8.plane = null; }
    const c = W8.comet;
    if (c) { c.x += c.vx * dt; c.y += c.vy * dt; if (c.x < -100) W8.comet = null; }
  }
  function convertSlump() {
    const s = W8.slump; if (!s || s.done) return;
    s.done = true; s.converted = true; say2(s, 'I feel… switched on!');
    unlock('whisper'); earn(40, s.x, s.y - 80); burst(s.x, s.y - 30, C.volt, 24); SFX.secret();
    for (const d of DR) if (!isAsleep(d) && isFree(d)) say(d, pick(['Yay!', 'Welcome!', 'Nice!']));
  }
  function pokeSlump() {
    const s = W8.slump; if (!s || s.done) return;
    s.pokes++; SFX.poke();
    say2(s, ['Five more minutes.', 'Huh?', 'Mmmh.', 'Zzz…', 'Okay, okay.'][Math.min(s.pokes - 1, 4)]);
    if (s.pokes >= 5) { s.done = true; s.sleepy = true; earn(10, s.x, s.y - 80); toast('The Slump drifted off', 'Try a Mode Drop next time.'); }
  }
  function openGift(it) {
    it.gone = true; burst(it.x, it.y, C.cyan, 16); SFX.coin();
    const hatPool = D.HATS.filter((h) => !S.hats[h.id] && h.cost);
    if (hatPool.length && Math.random() < 0.18) giveHat(pick(hatPool).id);
    else earn(Math.round(rand(20, 60)), it.x, it.y - 30);
    unlock('gift'); bump('gift');
  }

  /* ================= Secrets from typing and taps ================= */
  const KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
  let konamiI = 0;
  addEventListener('keydown', (e) => {
    if (e.target && e.target.closest && e.target.closest('input, dialog')) return;
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    konamiI = k === KONAMI[konamiI] ? konamiI + 1 : k === KONAMI[0] ? 1 : 0;
    if (konamiI === KONAMI.length) { konamiI = 0; W8.disco = 15; unlock('konami'); for (const d of DR) if (isFree(d)) setState(d, 'dance', 10); }
    if (e.key.length === 1) {
      W8.keys = (W8.keys + k).slice(-24);
      if (W8.keys.endsWith('mode')) { unlock('word'); for (const d of DR) if (!isAsleep(d)) say(d, 'Enter your mode!', 2.5); }
      for (const d of DR) { const n = d.p.name.toLowerCase(); if (W8.keys.endsWith(n)) { say(d, 'That\'s me!', 2); d.state = 'air'; d.vy = -380; d.vr = 0; W8.keys = ''; } }
    }
  });

  /* ================= Input ================= */
  let ptr = null;
  const toWorld = (e) => { const r = canvas.getBoundingClientRect(); return { x: (e.clientX - r.left) / sc, y: (e.clientY - r.top) / sc }; };
  function hitDropling(p) {
    let best = null;
    for (const d of DR) {
      if (d.state === 'home' || d.state === 'space' || d.state === 'rocket') continue;
      if (Math.abs(p.x - d.x) < 30 && p.y < d.y + 12 && p.y > d.y - 60) { if (!best || d.y < best.y) best = d; }
    }
    return best;
  }
  canvas.addEventListener('pointerdown', (e) => {
    audio(); W8.idle = 0;
    const p = toWorld(e);
    try { canvas.setPointerCapture(e.pointerId); } catch {}
    if (W8.telescope) { tapSky(p); return; }
    const tool = S.tool;
    if (tool === 'hand') {
      const d = hitDropling(p);
      if (d) {
        ptr = { kind: 'drop', d, sx: p.x, sy: p.y, x: p.x, y: p.y, hist: [{ x: p.x, y: p.y, t: perfT }], dragging: false, flips: [], lastDir: 0 };
        ptr.long = setTimeout(() => { if (ptr && ptr.d === d && !ptr.dragging) { ptr = null; openCard(d); } }, 480);
        return;
      }
      ptr = { kind: 'scene', sx: p.x, sy: p.y, x: p.x, y: p.y };
      return;
    }
    if (tool === 'wind') { ptr = { kind: 'wind', sx: p.x, sy: p.y, x: p.x, y: p.y }; return; }
    // tapping visitors works with any power
    if (tapVisitor(p)) return;
    useTool(tool, p);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!ptr) return;
    const p = toWorld(e);
    ptr.x = p.x; ptr.y = p.y;
    if (ptr.kind !== 'drop') return;
    const d = ptr.d;
    if (!ptr.dragging && Math.hypot(p.x - ptr.sx, p.y - ptr.sy) > 7) {
      ptr.dragging = true; clearTimeout(ptr.long);
      unstack(d); if (W8.fishing && W8.fishing.d === d) W8.fishing = null;
      d.state = 'held'; d.held = true; d.rot = 0; canvas.classList.add('is-grabbing');
      if (Math.random() < 0.3) say(d, pick(['Whoa!', 'Hey!', 'Up we go.']));
      tip('fling', true);
    }
    if (ptr.dragging) {
      d.x = p.x; d.y = p.y + 26;
      ptr.hist.push({ x: p.x, y: p.y, t: perfT }); if (ptr.hist.length > 8) ptr.hist.shift();
      // tickle: quick side-to-side wiggles while holding
      const dx = p.x - (ptr.px ?? p.x); ptr.px = p.x;
      const dir = Math.abs(dx) > 1.5 ? Math.sign(dx) : 0;
      if (dir && dir !== ptr.lastDir) { ptr.flips.push(perfT); ptr.lastDir = dir; }
      ptr.flips = ptr.flips.filter((t) => perfT - t < 0.9);
      if (ptr.flips.length >= 6 && (!d.tickleT || perfT - d.tickleT > 2)) {
        d.tickleT = perfT; ptr.flips = []; sayLine(d, 'tickle'); SFX.giggle(); gainXP(d, 2, 4); bump('tickle'); d.squash = 0.8;
      }
    }
  });
  function endPtr(e) {
    if (!ptr) return;
    const p = toWorld(e);
    const P = ptr; ptr = null;
    canvas.classList.remove('is-grabbing');
    clearTimeout(P.long);
    if (P.kind === 'drop') {
      const d = P.d; d.held = false;
      if (P.dragging) {
        const h = P.hist, a = h[0], b = h[h.length - 1], dt = Math.max(0.016, b.t - a.t);
        d.vx = clamp((b.x - a.x) / dt, -1800, 1800); d.vy = clamp((b.y - a.y) / dt, -2200, 1800);
        d.vr = d.vx * 0.01; d.state = 'air';
        const speed = Math.hypot(d.vx, d.vy);
        if (speed > 500) { bump('fling'); sayLine(d, 'fling'); SFX.whee(); gainXP(d, 1, 1); }
      } else poke(d);
      return;
    }
    if (P.kind === 'wind') {
      const dx = p.x - P.sx, dy = p.y - P.sy, len = Math.hypot(dx, dy);
      if (len > 30) gust(Math.sign(dx) || 1, clamp(len / 300, 0.4, 1.4));
      return;
    }
    if (P.kind === 'scene' && Math.hypot(p.x - P.sx, p.y - P.sy) < 10) tapScene(p);
  }
  canvas.addEventListener('pointerup', endPtr);
  canvas.addEventListener('pointercancel', endPtr);
  // iOS: stop the long-press magnifier and page bounce while playing
  ['touchstart', 'touchmove', 'touchend'].forEach((ev) => canvas.addEventListener(ev, (e) => e.preventDefault(), { passive: false }));
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  function poke(d) {
    W8.idle = 0;
    if (d.state === 'sleep') { setState(d, 'idle', 1); say(d, pick(['Five more minutes.', 'Huh? I\'m up.', 'Was napping.'])); d.grumpy = 1.5; SFX.poke(); return; }
    if (d.state === 'fish' && W8.fishing && W8.fishing.d === d) { reel(); return; }
    d.pokeN += 1; SFX.poke(); bump('poke'); tip('poke', true);
    if (stat('poke') % 3 === 0) earn(1, d.x, d.y - 60);
    gainXP(d, 1, 1);
    if (d.pokeN > 13) { d.state = 'dizzy'; d.dizzy = 3; d.t = 3; d.pokeN = 0; say(d, '@_@'); unlock('dizzy'); return; }
    if (d.pokeN > 8) { d.grumpy = 2; sayLine(d, 'grumpy'); }
    else if (Math.random() < 0.6) sayLine(d, 'poke');
    if (isFree(d) && d.state !== 'dizzy') {
      d.state = 'air'; d.vy = -rand(220, 320); d.vx = 0; d.vr = Math.random() < 0.08 ? d.face * 14 : 0; d.squash = 0.6;
    }
  }
  function gust(dir, power) {
    W8.wind = 1.4 * power; W8.windDir = dir; SFX.whoosh(); bump('wind');
    for (const d of DR) {
      if (!isFree(d) || isAsleep(d)) continue;
      unstack(d);
      d.state = 'air'; d.vx = dir * rand(260, 480) * power; d.vy = -rand(150, 380) * power; d.vr = dir * rand(4, 10);
      if (d.p.hat && !d.hatOff && Math.random() < 0.35 * power) {
        d.hatOff = true;
        const it = dropItem('hat', d.x, d.y - 50); it.hat = d.p.hat; it.vx = dir * 200 * power; it.vy = -300;
        d.hatItem = it; setTimeout(() => { if (isFree(d) && !it.gone) goTo(d, it.x, 'fetchHat'); }, 1500);
        say(d, 'My hat!');
      }
    }
    for (let i = 0; i < 30; i++) parts.push({ x: dir > 0 ? rand(-40, LW * 0.3) : rand(LW * 0.7, LW + 40), y: rand(40, GY), vx: dir * rand(400, 700), vy: rand(-30, 30), life: rand(0.5, 1), color: 'rgba(234,242,255,.6)', g: 0, size: 2, streak: true });
  }
  function tapVisitor(p) {
    const b = W8.balloon;
    if (b && Math.hypot(p.x - b.x, p.y - b.y) < 30) { W8.balloon = null; SFX.pop(); const it = dropItem('gift', b.x, b.y + 30); it.vy = 0; return true; }
    const pl = W8.plane;
    if (pl && Math.hypot(p.x - pl.x, p.y - pl.y) < 30) {
      W8.plane = null; SFX.pop(); earn(12, pl.x, pl.y);
      toast('Paper plane', pick(['"Stay sharp out there." Mode HQ', '"Drop in. Switch on." Mode HQ', '"Calm focus. Full drive." Mode HQ', '"Dialed in, on demand." Mode HQ']));
      return true;
    }
    const c = W8.comet;
    if (c && Math.hypot(p.x - c.x, p.y - c.y) < 40) { W8.comet = null; S.crystals++; bumpChip('#wCrys'); unlock('comet'); bump('comet'); burst(p.x, p.y, C.volt, 20); SFX.secret(); toast('You caught a comet', '+1 Volt crystal'); hud(); return true; }
    const s = W8.slump;
    if (s && !s.done && Math.abs(p.x - s.x) < 34 && p.y > s.y - 80 && p.y < s.y + 6) { pokeSlump(); return true; }
    for (const it of items) if (it.kind === 'crystal' && it.landed && !it.gone && Math.hypot(p.x - it.x, p.y - (it.y - 12)) < 26) { it.gone = true; S.crystals++; bumpChip('#wCrys'); SFX.coin(); floatText('+1 crystal', it.x, it.y - 40, C.volt); hud(); return true; }
    for (const bb of bubbles) if (!bb.emitter && !bb.gone && Math.hypot(p.x - bb.x, p.y - bb.y) < bb.r + 8) { popBubble(bb); return true; }
    return false;
  }
  function tapScene(p) {
    if (tapVisitor(p)) return;
    const ck = CK;
    // sun / moon
    const cel = celestial();
    if (cel.sun && Math.hypot(p.x - cel.sun.x, p.y - cel.sun.y) < 40) {
      W8.sunTaps++; SFX.pop();
      if (W8.sunTaps >= 10 && !S.flags.shades) { S.flags.shades = true; unlock('shades'); toast('The sun put on shades', 'Too bright.'); }
      return;
    }
    if (cel.moon && Math.hypot(p.x - cel.moon.x, p.y - cel.moon.y) < 34) {
      W8.moonTaps++; SFX.pop();
      if (W8.moonTaps % 7 === 0) { W8.moonWink = 1.2; unlock('moonwink'); }
      return;
    }
    const hq = SPOT.hq();
    if (Math.abs(p.x - hq) < 34 && p.y > GY - 118 && p.y < GY - 82) {
      W8.signTaps++; SFX.pop();
      if (W8.signTaps % 5 === 0) { W8.signFlip = 3; unlock('edom'); }
      return;
    }
    if (S.built.telescope && Math.abs(p.x - (hq + 44)) < 22 && p.y > GY - 150 && p.y < GY - 112) { openTelescope(); return; }
    if (Math.abs(p.x - SPOT.mailbox()) < 16 && p.y > GY - 46 && p.y < GY) { openPanel('daily'); return; }
    const tx = SPOT.tree();
    if (Math.abs(p.x - tx) < 50 && p.y > GY - 175 && p.y < GY) {
      W8.treeShake = 0.6; SFX.whoosh();
      if (perfT > W8.treeCool) { W8.treeCool = perfT + 15; dropItem('fruit', tx + rand(-30, 30), GY - 130); }
      return;
    }
    const px = SPOT.pond(), pw = SPOT.pondW();
    if (Math.abs(p.x - px) < pw / 2 + 6 && Math.abs(p.y - GY) < 22) { tapPond(); tip('pond', true); return; }
    // waterfall: the stream runs off the left edge
    if (p.x > PL - 26 && p.x < PL + 14 && p.y > GY && p.y < GY + 170) {
      W8.fallsTaps++; SFX.splash();
      if (W8.fallsTaps % 3 === 0) {
        W8.fallsGlow = 3; unlock('falls');
        if (S.days.falls !== dayKey()) { S.days.falls = dayKey(); earn(25, PL + 20, GY + 60); toast('Hidden cave', 'A little stash of Sparks. It refills daily.'); }
      }
      return;
    }
    if (S.built.campfire && Math.abs(p.x - SPOT.fire()) < 26 && p.y > GY - 50 && p.y < GY + 6) {
      const d = nearest(SPOT.fire(), (o) => isFree(o) && !isAsleep(o));
      bump('marshmallow'); earn(2, SPOT.fire(), GY - 60); burst(SPOT.fire(), GY - 30, C.volt, 8);
      if (d) { say(d, pick(['Toasty.', 'Perfect.', 'Mmm, warm mint.'])); gainXP(d, 1, 3); }
      return;
    }
    if (S.built.stage && Math.abs(p.x - SPOT.stage()) < 56 && p.y > GY - 70 && p.y < GY + 6) { startParty(); return; }
    if (S.built.rocket && rocketHit(p)) { launchRocket(); return; }
    if (S.built.trampoline && Math.abs(p.x - SPOT.tramp()) < 38 && p.y > GY - 30 && p.y < GY + 6) { SFX.boing(); return; }
  }

  /* ---------- Telescope ---------- */
  const CONSTELLATIONS = [
    { name: 'The Lozenge', secret: true, stars: [[0.5, 0.2], [0.62, 0.35], [0.5, 0.5], [0.38, 0.35], [0.45, 0.33], [0.5, 0.28], [0.55, 0.33], [0.45, 0.41], [0.5, 0.36], [0.55, 0.41]], lines: [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [7, 8], [8, 9]] },
    { name: 'The Pouch', stars: [[0.15, 0.2], [0.28, 0.2], [0.3, 0.42], [0.13, 0.42]], lines: [[0, 1], [1, 2], [2, 3], [3, 0]] },
    { name: 'The Runner', stars: [[0.75, 0.6], [0.8, 0.5], [0.86, 0.56], [0.9, 0.45], [0.78, 0.7]], lines: [[0, 1], [1, 2], [2, 3], [0, 4]] },
    { name: 'The Spring', stars: [[0.2, 0.7], [0.26, 0.62], [0.32, 0.7], [0.38, 0.62], [0.44, 0.7]], lines: [[0, 1], [1, 2], [2, 3], [3, 4]] },
  ];
  function openTelescope() {
    if (!CK.night) { const d = nearest(SPOT.hq()); if (d) say(d, 'Come back after dark.'); toast('Telescope', 'Stars come out after dark.'); return; }
    W8.telescope = { found: {}, t: 0 };
    if (S.days.scope !== dayKey()) { S.days.scope = dayKey(); earn(10); }
  }
  function tapSky(p) {
    const T = W8.telescope;
    const box = scopeBox();
    if (Math.hypot(p.x - (box.x + box.w - 22), p.y - (box.y + 22)) < 22 || p.x < box.x || p.x > box.x + box.w || p.y < box.y || p.y > box.y + box.h) { W8.telescope = null; return; }
    for (const c of CONSTELLATIONS) {
      const cx = c.stars.reduce((s, q) => s + q[0], 0) / c.stars.length, cy = c.stars.reduce((s, q) => s + q[1], 0) / c.stars.length;
      if (Math.hypot(p.x - (box.x + cx * box.w), p.y - (box.y + cy * box.h)) < box.w * 0.12) {
        T.found[c.name] = 1; SFX.pop();
        if (c.secret) unlock('stargazer');
        toast(c.name, c.secret ? 'A drop with two chevrons. Of course.' : 'Found a constellation.');
      }
    }
  }
  const scopeBox = () => { const w = Math.min(LW - 40, 560), h = Math.min(GY - 30, 340); return { x: (LW - w) / 2, y: 16, w, h }; };

  /* ---------- Rocket ---------- */
  const rocketPos = () => ({ x: Math.min(PR + 10, LW - 40), y: GY + 120 });
  const rocketHit = (p) => { const r = rocketPos(); return Math.abs(p.x - r.x) < 26 && p.y > r.y - 80 && p.y < r.y + 10; };
  function launchRocket() {
    if (W8.rocket) return;
    if (S.days.rocket === dayKey()) { toast('Rocket is refueling', 'One launch a day. Back tomorrow.'); return; }
    const d = nearest(PR, (o) => isFree(o) && !isAsleep(o));
    if (!d) return;
    S.days.rocket = dayKey();
    d.state = 'rocket'; unstack(d);
    W8.rocket = { d, t: 0, y: 0, phase: 'count' };
    toast('3… 2… 1…', `${d.p.name} is going up.`);
  }
  function updateRocket(dt) {
    const R = W8.rocket; if (!R) return;
    R.t += dt;
    if (R.phase === 'count' && R.t > 3) { R.phase = 'up'; SFX.launch(); W8.shake = 0.6; }
    if (R.phase === 'up') { R.y -= (200 + R.t * 220) * dt; if (R.y < -(GY + 300)) { R.phase = 'away'; R.t = 0; } }
    if (R.phase === 'away' && R.t > 12) {
      R.phase = 'done'; R.y = 0;
      const d = R.d; d.state = 'chute'; d.x = clamp(rocketPos().x - 120, PL + 40, PR - 40); d.y = -40; d.moonRock = true;
      unlock('liftoff'); bump('rocket'); W8.rocket = null;
      toast(`${d.p.name} is back`, 'And brought a moon rock.');
    }
  }

  /* ---------- Bubbles ---------- */
  function popBubble(b) { b.gone = true; SFX.pop(); bump('bubblePop'); burst(b.x, b.y, 'rgba(234,242,255,.8)', 5, 90); }

  /* ================= Sky + scenery ================= */
  function skyColors() {
    const k = CK.dayness, dusk = Math.max(0, 1 - Math.abs(CK.h - 19) / 1.4, 1 - Math.abs(CK.h - 6.5) / 1.2) * 0.8;
    const top = mix(['#05102B', '#2d5cff'], k), bot = mix(['#0B1A44', '#9cc0ff'], k);
    return { top, bot, dusk };
  }
  function mix(cs, t) {
    const a = hex(cs[0]), b = hex(cs[1]);
    return `rgb(${Math.round(lerp(a[0], b[0], t))},${Math.round(lerp(a[1], b[1], t))},${Math.round(lerp(a[2], b[2], t))})`;
  }
  const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  function celestial() {
    const h = CK.h, out = {};
    if (h >= 5.5 && h <= 20) { const f = (h - 5.5) / 14.5; out.sun = { x: lerp(LW * 0.08, LW * 0.92, f), y: GY - 80 - Math.sin(f * Math.PI) * (GY - 140) }; }
    const hn = h < 12 ? h + 24 : h;
    if (hn >= 18 && hn <= 31) { const f = (hn - 18) / 13; out.moon = { x: lerp(LW * 0.92, LW * 0.08, f), y: GY - 80 - Math.sin(f * Math.PI) * (GY - 140) }; }
    return out;
  }
  const STARS = Array.from({ length: 90 }, (_, i) => ({ x: (i * 0.618034 + 0.05) % 1, y: ((i * 0.7548777 + 0.1) % 1) * 0.62, s: (i % 3) + 1, tw: i }));
  function drawSky() {
    const col = skyColors();
    const g = ctx.createLinearGradient(0, 0, 0, GY + 200);
    g.addColorStop(0, W8.disco > 0 ? `hsl(${(perfT * 80) % 360},70%,22%)` : col.top);
    g.addColorStop(1, col.bot);
    ctx.fillStyle = g; ctx.fillRect(0, 0, LW, LH);
    if (col.dusk > 0) { const dg = ctx.createLinearGradient(0, GY - 260, 0, GY + 40); dg.addColorStop(0, 'rgba(61,224,255,0)'); dg.addColorStop(1, `rgba(198,255,61,${col.dusk * 0.22})`); ctx.fillStyle = dg; ctx.fillRect(0, 0, LW, LH); }
    const night = 1 - CK.dayness;
    if (night > 0.05) {
      for (const s of STARS) { ctx.globalAlpha = night * (0.4 + 0.6 * Math.abs(Math.sin(perfT * 1.3 + s.tw))); ctx.fillStyle = C.ice; ctx.fillRect(s.x * LW, s.y * GY, s.s, s.s); }
      ctx.globalAlpha = 1;
    }
    const cel = celestial();
    if (cel.sun) {
      const { x, y } = cel.sun;
      const glow = ctx.createRadialGradient(x, y, 10, x, y, 90); glow.addColorStop(0, 'rgba(255,255,255,.5)'); glow.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = glow; ctx.fillRect(x - 90, y - 90, 180, 180);
      ctx.fillStyle = '#fffbe6'; ctx.beginPath(); ctx.arc(x, y, 26, 0, Math.PI * 2); ctx.fill();
      if (S.flags.shades) { ctx.fillStyle = C.ink; rr(x - 20, y - 8, 17, 10, 4); ctx.fill(); rr(x + 3, y - 8, 17, 10, 4); ctx.fill(); ctx.fillRect(x - 3, y - 6, 6, 3); ctx.strokeStyle = C.ink; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y + 6, 8, 0.3, Math.PI - 0.3); ctx.stroke(); }
    }
    if (cel.moon) {
      const { x, y } = cel.moon, r = 20;
      ctx.save(); ctx.shadowColor = 'rgba(234,242,255,.6)'; ctx.shadowBlur = 20; ctx.fillStyle = '#eef3ff'; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      // phase shadow
      // phase: a sky-colored disc slides across. Waxing lights the right side, waning the left.
      const ph = CK.phase;
      if (!CK.full && Math.abs(ph - 0.5) > 0.03) {
        const waxing = ph < 0.5, off = r * 2 * (waxing ? ph / 0.5 : (1 - ph) / 0.5);
        ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.clip();
        ctx.fillStyle = col.top; ctx.beginPath(); ctx.arc(waxing ? x - off : x + off, y, r * 1.02, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      }
      if (W8.moonWink > 0) { ctx.strokeStyle = C.ink; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - 9, y - 3); ctx.lineTo(x - 3, y - 3); ctx.stroke(); ctx.fillStyle = C.ink; ctx.beginPath(); ctx.arc(x + 6, y - 3, 2.5, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.arc(x, y + 6, 6, 0.3, Math.PI - 0.3); ctx.stroke(); }
    }
    // rainbow
    if (W8.rainbow > 0) {
      const a = Math.min(1, W8.rainbow / 2) * 0.55, cx = (PL + PR) / 2;
      [C.volt, C.cyan, '#6b92ff', C.ice].forEach((c, i) => { ctx.strokeStyle = c; ctx.globalAlpha = a; ctx.lineWidth = 12; ctx.beginPath(); ctx.arc(cx, GY + 40, PWd() * 0.42 - i * 12, Math.PI, 0); ctx.stroke(); });
      ctx.globalAlpha = 1;
    }
    // comet, balloon, plane
    const c = W8.comet;
    if (c) {
      const tg = ctx.createLinearGradient(c.x, c.y, c.x + 140, c.y - 30); tg.addColorStop(0, 'rgba(234,242,255,.9)'); tg.addColorStop(1, 'rgba(234,242,255,0)');
      ctx.strokeStyle = tg; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(c.x, c.y); ctx.lineTo(c.x + 140, c.y - 30); ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(c.x, c.y, 5, 0, Math.PI * 2); ctx.fill();
    }
    const b = W8.balloon;
    if (b) {
      ctx.strokeStyle = 'rgba(234,242,255,.6)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(b.x, b.y + 18); ctx.lineTo(b.x, b.y + 40); ctx.stroke();
      ctx.fillStyle = C.cyan; ctx.beginPath(); ctx.ellipse(b.x, b.y, 16, 20, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = C.volt; rr(b.x - 10, b.y + 40, 20, 16, 3); ctx.fill(); ctx.fillStyle = C.cyan; ctx.fillRect(b.x - 2, b.y + 40, 4, 16);
    }
    const pl = W8.plane;
    if (pl) { ctx.fillStyle = C.ice; ctx.beginPath(); ctx.moveTo(pl.x - 18, pl.y); ctx.lineTo(pl.x + 16, pl.y - 8); ctx.lineTo(pl.x + 10, pl.y + 6); ctx.fill(); ctx.fillStyle = C.muted; ctx.beginPath(); ctx.moveTo(pl.x - 18, pl.y); ctx.lineTo(pl.x + 10, pl.y + 6); ctx.lineTo(pl.x + 4, pl.y + 10); ctx.fill(); }
  }
  // seeded pseudo-random so the island decorations stay put
  const seeded = (i) => { const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x); };
  function drawIsland() {
    const pw = PWd(), cx = (PL + PR) / 2;
    // soft glow under the island
    const glow = ctx.createRadialGradient(cx, GY + 120, 20, cx, GY + 120, pw * 0.6);
    glow.addColorStop(0, 'rgba(31,75,255,.35)'); glow.addColorStop(1, 'rgba(31,75,255,0)');
    ctx.fillStyle = glow; ctx.fillRect(PL - 100, GY - 40, pw + 200, LH - GY + 40);
    // underside: half a lozenge pointing down
    const depth = Math.min(LH - GY - 30, pw * 0.34);
    ctx.fillStyle = '#12265E';
    ctx.beginPath(); ctx.moveTo(PL, GY + 8); ctx.lineTo(PR, GY + 8); ctx.quadraticCurveTo(PR - pw * 0.06, GY + depth * 0.35, cx + pw * 0.08, GY + depth * 0.92); ctx.quadraticCurveTo(cx, GY + depth * 1.04, cx - pw * 0.08, GY + depth * 0.92); ctx.quadraticCurveTo(PL + pw * 0.06, GY + depth * 0.35, PL, GY + 8); ctx.fill();
    ctx.fillStyle = '#0B1A44';
    ctx.beginPath(); ctx.moveTo(cx - pw * 0.2, GY + depth * 0.4); ctx.lineTo(cx + pw * 0.24, GY + depth * 0.36); ctx.quadraticCurveTo(cx + pw * 0.06, GY + depth * 0.8, cx, GY + depth); ctx.quadraticCurveTo(cx - pw * 0.08, GY + depth * 0.7, cx - pw * 0.2, GY + depth * 0.4); ctx.fill();
    // crystals glinting in the rock
    for (let i = 0; i < 6; i++) { const x = cx + (seeded(i) - 0.5) * pw * 0.5, y = GY + 30 + seeded(i + 9) * depth * 0.5; ctx.save(); ctx.translate(x, y); ctx.rotate(Math.PI / 4); ctx.fillStyle = `rgba(61,224,255,${0.25 + 0.2 * Math.sin(perfT * 2 + i)})`; ctx.fillRect(-4, -4, 8, 8); ctx.restore(); }
    // floating mini rocks
    for (let i = 0; i < 3; i++) { const x = PL + pw * (0.15 + i * 0.35), y = GY + depth * 0.7 + Math.sin(perfT * 0.8 + i) * 6 + i * 14; ctx.fillStyle = '#12265E'; ctx.beginPath(); ctx.moveTo(x - 16, y); ctx.lineTo(x + 16, y); ctx.lineTo(x, y + 18); ctx.fill(); }
    // waterfall from the left edge
    const fx = PL + 6;
    const wg = ctx.createLinearGradient(0, GY, 0, GY + 200); wg.addColorStop(0, 'rgba(61,224,255,.85)'); wg.addColorStop(1, 'rgba(61,224,255,0)');
    ctx.fillStyle = wg; ctx.fillRect(fx - 9, GY + 4, 14, 190);
    ctx.strokeStyle = 'rgba(234,242,255,.6)'; ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) { const y = GY + ((perfT * 120 + i * 60) % 180); ctx.beginPath(); ctx.moveTo(fx - 6 + i * 4, y); ctx.lineTo(fx - 6 + i * 4, y + 16); ctx.stroke(); }
    if (W8.fallsGlow > 0) { ctx.fillStyle = `rgba(198,255,61,${W8.fallsGlow / 3 * 0.6})`; ctx.beginPath(); ctx.ellipse(fx + 10, GY + 60, 18, 26, 0, 0, Math.PI * 2); ctx.fill(); }
    // top surface
    const tg = ctx.createLinearGradient(0, GY - 6, 0, GY + 26);
    tg.addColorStop(0, CK.season === 'winter' ? '#eef3ff' : '#2fd1c4'); tg.addColorStop(0.3, CK.season === 'winter' ? '#cfdcf7' : '#1aa6b8'); tg.addColorStop(1, '#1F4BFF');
    ctx.fillStyle = tg; rr(PL - 6, GY - 4, pw + 12, 30, 14); ctx.fill();
    // stream from pond to the edge
    ctx.fillStyle = 'rgba(61,224,255,.9)'; rr(PL, GY - 2, SPOT.pond() - PL - SPOT.pondW() / 2 + 8, 6, 3); ctx.fill();
    // grass tufts
    ctx.strokeStyle = CK.season === 'winter' ? 'rgba(234,242,255,.8)' : 'rgba(198,255,61,.55)'; ctx.lineWidth = 2;
    for (let i = 0; i < pw / 22; i++) { const x = PL + 8 + i * 22 + seeded(i) * 10; if (Math.abs(x - SPOT.pond()) < SPOT.pondW() / 2 + 6) continue; ctx.beginPath(); ctx.moveTo(x, GY - 2); ctx.lineTo(x - 3, GY - 9); ctx.moveTo(x + 3, GY - 2); ctx.lineTo(x + 5, GY - 8); ctx.stroke(); }
    // flowers grown by rain
    for (let i = 0; i < Math.min(S.flowers, 60); i++) {
      const x = PL + 14 + seeded(i + 40) * (pw - 28);
      if (Math.abs(x - SPOT.pond()) < SPOT.pondW() / 2 + 8 || Math.abs(x - SPOT.hq()) < 50) continue;
      const sway = Math.sin(perfT * 1.6 + i) * 1.5;
      ctx.strokeStyle = '#2fd1a8'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x, GY - 2); ctx.lineTo(x + sway, GY - 12); ctx.stroke();
      ctx.fillStyle = [C.ice, C.volt, C.cyan, '#ff9a8a'][i % 4]; ctx.beginPath(); ctx.arc(x + sway, GY - 13, 3, 0, Math.PI * 2); ctx.fill();
    }
    // pond
    const px = SPOT.pond(), pwid = SPOT.pondW();
    ctx.fillStyle = "#0B1A44"; ctx.beginPath(); ctx.ellipse(px, GY + 3, pwid / 2 + 4, 13, 0, 0, Math.PI * 2); ctx.fill();
    const pg = ctx.createLinearGradient(0, GY - 8, 0, GY + 14); pg.addColorStop(0, "#3DE0FF"); pg.addColorStop(1, "#1F4BFF");
    ctx.fillStyle = pg; ctx.beginPath(); ctx.ellipse(px, GY + 2, pwid / 2, 10, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "rgba(234,242,255,.6)"; ctx.fillRect(px - pwid * 0.2 + Math.sin(perfT) * 6, GY - 1, pwid * 0.18, 2); ctx.fillRect(px + pwid * 0.08 + Math.sin(perfT * 1.3) * 5, GY + 4, pwid * 0.12, 2);
    // a fish jumps now and then
    const fj = (perfT * 0.37) % 7; if (fj < 0.6) { const a = fj / 0.6; ctx.save(); ctx.translate(px - pwid * 0.15 + a * pwid * 0.3, GY - Math.sin(a * Math.PI) * 26); ctx.rotate(-0.8 + a * 1.6); drawFishIcon(ctx, "minnow", 0, 0, 20); ctx.restore(); }
  }
  function drawTree() {
    const x = SPOT.tree(), shake = W8.treeShake > 0 ? Math.sin(perfT * 50) * 3 * W8.treeShake : 0;
    ctx.fillStyle = '#3a4677'; rr(x - 7, GY - 90, 14, 92, 6); ctx.fill();
    ctx.strokeStyle = '#3a4677'; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x, GY - 76); ctx.lineTo(x + 34, GY - 104); ctx.stroke();
    const seasonCols = { spring: ['#2fd1c4', '#1aa6b8', '#ffd6e0'], summer: ['#2fd1c4', '#13a39a', '#C6FF3D'], fall: ['#C6FF3D', '#9ccc1f', '#2fd1c4'], winter: ['#eef3ff', '#cfdcf7', '#8fa3d9'] }[CK.season];
    const glow = W8.treeGlow > 0;
    ctx.save(); if (glow) { ctx.shadowColor = 'rgba(198,255,61,.9)'; ctx.shadowBlur = 26; }
    [[-26, -120, 34], [22, -128, 36], [-4, -152, 38], [-36, -146, 26], [34, -150, 26]].forEach(([dx, dy, r], i) => { ctx.fillStyle = glow ? C.volt : seasonCols[i % 2]; ctx.beginPath(); ctx.arc(x + dx + shake, GY + dy, r, 0, Math.PI * 2); ctx.fill(); });
    ctx.restore();
    if (CK.season === 'spring') for (let i = 0; i < 8; i++) { ctx.fillStyle = seasonCols[2]; ctx.beginPath(); ctx.arc(x - 40 + seeded(i) * 80, GY - 170 + seeded(i + 3) * 70, 3, 0, Math.PI * 2); ctx.fill(); }
    // peppermint fruit
    ctx.fillStyle = '#fff'; [[-18, -116], [20, -136], [6, -160]].forEach(([dx, dy]) => { ctx.beginPath(); ctx.arc(x + dx + shake, GY + dy, 5, 0, Math.PI * 2); ctx.fill(); });
    if (S.built.swing && !DR.some((d) => d.state === 'swing')) {
      ctx.strokeStyle = C.ice; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x + 24, GY - 98); ctx.lineTo(x + 24, GY - 42); ctx.moveTo(x + 44, GY - 106); ctx.lineTo(x + 44, GY - 42); ctx.stroke();
      ctx.fillStyle = C.volt; rr(x + 20, GY - 44, 28, 5, 2); ctx.fill();
    }
  }
  function drawSwingRopes(d) {
    const x = SPOT.tree();
    ctx.strokeStyle = C.ice; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x + 24, GY - 98); ctx.lineTo(d.x - 10, d.y - 30); ctx.moveTo(x + 44, GY - 106); ctx.lineTo(d.x + 10, d.y - 30); ctx.stroke();
  }
  function drawHQ() {
    const x = SPOT.hq(), w = 96, h = 78, top = GY - h;
    ctx.fillStyle = C.ink2; rr(x - w / 2, top, w, h + 4, 10); ctx.fill();
    ctx.strokeStyle = C.cyan; ctx.lineWidth = 2.5; rr(x - w / 2, top, w, h + 4, 10); ctx.stroke();
    // sign
    ctx.fillStyle = C.ink; rr(x - 34, top - 34, 68, 28, 8); ctx.fill();
    gemShape(ctx, x - 22, top - 20, 12, VARIANTS[0]); chevrons(ctx, x - 22, top - 20, 12);
    textC(W8.signFlip > 0 ? 'EDOM' : 'MODE', x + 6, top - 19, FD(20), W8.signFlip > 0 ? C.volt : '#fff');
    // windows: lit at night, Zz if someone is home
    const lit = CK.night;
    [[-30, 18], [14, 18]].forEach(([dx, dy]) => { ctx.fillStyle = lit ? 'rgba(198,255,61,.85)' : 'rgba(61,224,255,.35)'; rr(x + dx, top + dy, 16, 14, 3); ctx.fill(); });
    const home = DR.filter((d) => d.state === 'home').length;
    if (home) textC('z'.repeat(Math.min(3, home)), x + 26, top + 6 - ((perfT * 10) % 10), FD(14), C.ice, 0.8);
    ctx.fillStyle = C.ink; rr(x - 11, GY - 34, 22, 36, 6); ctx.fill();
    // seasonal touches
    if (CK.dec || CK.newyear) for (let i = 0; i < 9; i++) { ctx.fillStyle = (Math.floor(perfT * 2) + i) % 2 ? C.volt : C.cyan; ctx.beginPath(); ctx.arc(x - w / 2 + 6 + i * 10.5, top + 2 + Math.sin(i) * 2, 3, 0, Math.PI * 2); ctx.fill(); }
    if (CK.oct) { ctx.fillStyle = '#ff9a3d'; ctx.beginPath(); ctx.ellipse(x + 34, GY - 9, 11, 9, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = C.ink; ctx.beginPath(); ctx.moveTo(x + 29, GY - 11); ctx.lineTo(x + 32, GY - 14); ctx.lineTo(x + 34, GY - 11); ctx.fill(); ctx.beginPath(); ctx.moveTo(x + 36, GY - 11); ctx.lineTo(x + 39, GY - 14); ctx.lineTo(x + 41, GY - 11); ctx.fill(); }
    if (CK.valentine) for (let i = 0; i < 3; i++) textC('♥', x - 30 + i * 30, top - 46 - ((perfT * 20 + i * 20) % 30), FB(14), '#ff9a8a', 0.8);
    // telescope on the roof
    if (S.built.telescope) {
      ctx.save(); ctx.translate(x + 42, top - 6); ctx.rotate(-0.6 + Math.sin(perfT * 0.3) * 0.08);
      ctx.fillStyle = C.ice; rr(-4, -26, 12, 30, 4); ctx.fill(); ctx.fillStyle = C.cyan; ctx.fillRect(-5, -28, 14, 5);
      ctx.restore(); ctx.strokeStyle = C.ice; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x + 38, top); ctx.lineTo(x + 42, top - 8); ctx.lineTo(x + 46, top); ctx.stroke();
    }
    // mailbox (daily gift)
    const mx = SPOT.mailbox();
    ctx.fillStyle = '#3a4677'; ctx.fillRect(mx - 2, GY - 24, 4, 24);
    ctx.fillStyle = C.cyan; rr(mx - 11, GY - 40, 22, 16, 6); ctx.fill();
    if (!S.daily.claimed) { ctx.fillStyle = C.volt; ctx.fillRect(mx + 9, GY - 50 + Math.sin(perfT * 4) * 2, 3, 14); ctx.fillRect(mx + 9, GY - 50 + Math.sin(perfT * 4) * 2, 10, 6); }
  }
  function drawBuildings() {
    if (S.built.trampoline) {
      const x = SPOT.tramp(), sag = DR.some((d) => d.state === 'bounce' && d.y > GY - 10) ? 5 : 0;
      ctx.strokeStyle = C.ice; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(x - 30, GY); ctx.lineTo(x - 26, GY - 16); ctx.moveTo(x + 30, GY); ctx.lineTo(x + 26, GY - 16); ctx.stroke();
      ctx.strokeStyle = C.volt; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x - 32, GY - 16); ctx.quadraticCurveTo(x, GY - 16 + sag * 2, x + 32, GY - 16); ctx.stroke();
    }
    if (S.built.campfire) {
      const x = SPOT.fire();
      ctx.fillStyle = '#3a4677'; rr(x - 16, GY - 6, 32, 6, 3); ctx.fill();
      if (CK.night || W8.party > 0 || true) {
        for (let i = 0; i < 3; i++) { const fl = 14 + Math.sin(perfT * 9 + i * 2) * 4; ctx.fillStyle = [C.volt, C.cyan, '#fff'][i]; ctx.beginPath(); ctx.moveTo(x - 8 + i * 8 - 6, GY - 6); ctx.quadraticCurveTo(x - 8 + i * 8, GY - 6 - fl * 1.6, x - 8 + i * 8 + 6, GY - 6); ctx.fill(); }
        if (CK.night) { const fg = ctx.createRadialGradient(x, GY - 14, 4, x, GY - 14, 120); fg.addColorStop(0, 'rgba(198,255,61,.18)'); fg.addColorStop(1, 'rgba(198,255,61,0)'); ctx.fillStyle = fg; ctx.fillRect(x - 120, GY - 134, 240, 150); }
      }
    }
    if (S.built.stage) {
      const x = SPOT.stage();
      ctx.fillStyle = C.ink2; rr(x - 52, GY - 22, 104, 24, 6); ctx.fill();
      ctx.strokeStyle = C.cyan; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - 50, GY - 22); ctx.lineTo(x - 50, GY - 74); ctx.lineTo(x + 50, GY - 74); ctx.lineTo(x + 50, GY - 22); ctx.stroke();
      for (let i = 0; i < 5; i++) { ctx.fillStyle = W8.party > 0 ? [C.volt, C.cyan, '#fff', '#6b92ff', C.volt][(i + Math.floor(perfT * 6)) % 5] : 'rgba(234,242,255,.3)'; ctx.beginPath(); ctx.arc(x - 40 + i * 20, GY - 74, 4, 0, Math.PI * 2); ctx.fill(); }
      if (W8.party > 0) {
        for (let i = 0; i < 3; i++) { const a = Math.sin(perfT * 2 + i * 2) * 0.6; ctx.save(); ctx.translate(x - 30 + i * 30, GY - 74); ctx.rotate(a); const bg = ctx.createLinearGradient(0, 0, 0, 200); bg.addColorStop(0, `rgba(${i === 1 ? '198,255,61' : '61,224,255'},.35)`); bg.addColorStop(1, 'rgba(61,224,255,0)'); ctx.fillStyle = bg; ctx.beginPath(); ctx.moveTo(-4, 0); ctx.lineTo(-40, 200); ctx.lineTo(40, 200); ctx.lineTo(4, 0); ctx.fill(); ctx.restore(); }
      }
    }
    if (S.built.rocket) {
      const r = rocketPos(), R = W8.rocket, y = r.y + (R ? R.y : 0);
      ctx.fillStyle = '#12265E'; ctx.beginPath(); ctx.moveTo(r.x - 34, r.y + 8); ctx.lineTo(r.x + 34, r.y + 8); ctx.lineTo(r.x, r.y + 40); ctx.fill();
      ctx.fillStyle = C.ice; rr(r.x - 12, y - 64, 24, 58, 10); ctx.fill();
      ctx.fillStyle = C.blue; ctx.beginPath(); ctx.moveTo(r.x - 12, y - 52); ctx.quadraticCurveTo(r.x, y - 86, r.x + 12, y - 52); ctx.fill();
      ctx.fillStyle = C.cyan; ctx.beginPath(); ctx.arc(r.x, y - 40, 5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = C.blue; ctx.beginPath(); ctx.moveTo(r.x - 12, y - 18); ctx.lineTo(r.x - 22, y - 2); ctx.lineTo(r.x - 12, y - 6); ctx.fill(); ctx.beginPath(); ctx.moveTo(r.x + 12, y - 18); ctx.lineTo(r.x + 22, y - 2); ctx.lineTo(r.x + 12, y - 6); ctx.fill();
      if (R && R.phase === 'up') { for (let i = 0; i < 3; i++) { ctx.fillStyle = [C.volt, C.cyan, '#fff'][i]; ctx.beginPath(); ctx.moveTo(r.x - 8 + i * 2, y - 6); ctx.lineTo(r.x, y + 20 + Math.random() * 20); ctx.lineTo(r.x + 8 - i * 2, y - 6); ctx.fill(); } }
      if (R && R.phase === 'count') textC(String(Math.max(1, 3 - Math.floor(R.t))), r.x, y - 110, FD(36), C.volt);
    }
    // snowmen of the season
    const key = `${new Date().getFullYear()}-${CK.season}`;
    if (S.snow.key === key) for (const f of S.snow.xs) {
      const x = PL + f * PWd();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, GY - 12, 12, 0, Math.PI * 2); ctx.arc(x, GY - 30, 9, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = C.ink; ctx.beginPath(); ctx.arc(x - 3, GY - 32, 1.5, 0, Math.PI * 2); ctx.arc(x + 3, GY - 32, 1.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = C.volt; ctx.beginPath(); ctx.moveTo(x, GY - 29); ctx.lineTo(x + 8, GY - 28); ctx.lineTo(x, GY - 27); ctx.fill();
    }
  }
  function drawSlump(s) {
    const x = s.x, y = s.y, w = 46, h = 56, t = perfT;
    ctx.save();
    if (s.done && !s.converted) { ctx.fillStyle = 'rgba(143,163,217,.6)'; ctx.beginPath(); ctx.ellipse(x, y + 6, 40, 12, 0, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = s.converted ? C.cyan : '#8FA3D9';
    const wob = Math.sin(t * 4) * 2;
    ctx.beginPath(); ctx.moveTo(x - w / 2, y); ctx.lineTo(x - w / 2 + wob, y - h * 0.55); ctx.quadraticCurveTo(x - w / 2 + wob, y - h, x, y - h); ctx.quadraticCurveTo(x + w / 2 + wob, y - h, x + w / 2 + wob, y - h * 0.55); ctx.lineTo(x + w / 2, y); ctx.fill();
    for (const k of [-1, 1]) {
      const ex = x + k * 9, ey = y - h * 0.64;
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ex, ey, 5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = C.ink; ctx.beginPath(); ctx.arc(ex, ey + (s.converted ? 0 : 2), 2.4, 0, Math.PI * 2); ctx.fill();
      if (!s.converted) { ctx.fillStyle = '#6577ad'; ctx.beginPath(); ctx.arc(ex, ey, 5.4, Math.PI, 0); ctx.fill(); }
    }
    ctx.strokeStyle = C.ink; ctx.lineWidth = 2;
    ctx.beginPath(); if (s.converted) ctx.arc(x, y - h * 0.42, 6, 0.2, Math.PI - 0.2); else { ctx.moveTo(x - 5, y - h * 0.38); ctx.lineTo(x + 5, y - h * 0.38); } ctx.stroke();
    if (!s.converted) textC('z', x + 20, y - h - 8 - ((t * 10) % 12), FD(14), C.ice, 0.6);
    ctx.restore();
    if (s.bubble) bubbleBox(s.bubble.text, x, y - h - 12);
  }

  /* ================= Weather + effects update/draw ================= */
  function updateWeather(dt) {
    let raining = false, snowing = false;
    for (const c of clouds) {
      c.t += dt; c.life -= dt; c.x += Math.sin(c.t * 0.5) * 8 * dt + W8.windDir * W8.wind * 60 * dt;
      if (c.kind === 'rain' && c.life > 0) {
        raining = true;
        for (let i = 0; i < 3; i++) parts.push({ x: c.x + rand(-50, 50), y: c.y + 14, vx: W8.wind * W8.windDir * 80, vy: rand(500, 650), life: 1, color: 'rgba(61,224,255,.7)', g: 0, size: 2, rain: true });
        for (const d of DR) if (Math.abs(d.x - c.x) < 60 && d.state !== 'home') d.wet = Math.max(d.wet, 4);
        if (onIsland(c.x)) { W8.flowerT += dt; if (W8.flowerT > 3) { W8.flowerT = 0; if (S.flowers < 60) { S.flowers++; if (S.flowers >= 25) unlock('garden'); } } }
      }
      if (c.kind === 'snow' && c.life > 0) {
        snowing = true;
        for (let i = 0; i < 2; i++) parts.push({ x: c.x + rand(-70, 70), y: c.y + 14, vx: rand(-20, 20), vy: rand(50, 90), life: 4, color: '#fff', g: 0, size: rand(2, 4), snow: true });
        W8.snowT += dt;
        if (W8.snowT > 6) { W8.snowT = 0; const d = nearest(c.x, (o) => isFree(o) && !isAsleep(o)); if (d) goTo(d, c.x + rand(-40, 40), 'build'); }
      }
    }
    for (let i = clouds.length - 1; i >= 0; i--) if (clouds[i].life <= -1.5) clouds.splice(i, 1);
    if (raining) W8.rainTotal += dt;
    if (W8.rain > 0 && !raining && W8.rainTotal > 3 && CK.dayness > 0.5 && Math.random() < 0.6) { W8.rainbow = 10; unlock('rainbow'); W8.rainTotal = 0; }
    W8.rain = raining ? 1 : 0; W8.snowing = snowing ? 1 : 0;
    // natural snowfall in winter
    if (CK.season === 'winter' && Math.random() < dt * 3) parts.push({ x: rand(0, LW), y: -10, vx: rand(-10, 10), vy: rand(30, 50), life: 14, color: 'rgba(255,255,255,.8)', g: 0, size: rand(1.5, 3), snow: true });
    if (CK.season === 'fall' && Math.random() < dt * 0.8) parts.push({ x: SPOT.tree() + rand(-40, 40), y: GY - 150, vx: rand(-20, 30), vy: rand(20, 40), life: 6, color: pick([C.volt, '#2fd1c4']), g: 0, size: 4, leaf: true });
    if (CK.season === 'summer' && CK.night && Math.random() < dt * 2) parts.push({ x: rand(PL, PR), y: GY - rand(10, 80), vx: rand(-15, 15), vy: rand(-15, 15), life: 3, color: C.volt, g: 0, size: 2.5, glow: true });
    // bubbles
    for (const b of bubbles) {
      if (b.emitter) { b.life -= dt; if (Math.random() < dt * 8) bubbles.push({ x: b.x + rand(-6, 6), y: b.y, r: rand(6, 13), vy: -rand(30, 60), ph: rand(0, 6) }); if (b.life <= 0) b.gone = true; continue; }
      b.y += b.vy * dt; b.x += Math.sin(perfT * 2 + b.ph) * 20 * dt + W8.windDir * W8.wind * 80 * dt;
      if (b.y < -20) b.gone = true;
    }
    for (let i = bubbles.length - 1; i >= 0; i--) if (bubbles[i].gone) bubbles.splice(i, 1);
    // fireworks
    for (const r of rockets) { r.y += r.vy * dt; r.trail.push([r.x, r.y]); if (r.trail.length > 10) r.trail.shift(); if (r.y <= r.ty) { r.done = true; explode(r); } }
    for (let i = rockets.length - 1; i >= 0; i--) if (rockets[i].done) rockets.splice(i, 1);
    for (const b of bolts) b.t -= dt;
    for (let i = bolts.length - 1; i >= 0; i--) if (bolts[i].t <= 0) bolts.splice(i, 1);
    // meteor
    const m = W8.meteorFX;
    if (m) {
      m.t += dt;
      if (m.t >= m.dur) {
        W8.meteorFX = null; W8.shake = 0.5; SFX.thunder(); burst(m.x, GY, C.volt, 30, 320); burst(m.x, GY, C.cyan, 20, 200);
        if (m.crystal) { S.days.meteor.n++; dropItem('crystal', m.x, GY - 40).vy = -200; }
        for (const d of DR) if (isFree(d) && !isAsleep(d)) { if (Math.abs(d.x - m.x) < 80) { d.state = 'air'; d.vy = -300; d.vx = Math.sign(d.x - m.x) * 200; d.vr = 3; } else if (Math.random() < 0.6) goTo(d, m.x + rand(-70, 70), 'look'); }
        if (Math.abs(m.x - SPOT.pond()) < SPOT.pondW() / 2) { for (let i = 0; i < 20; i++) parts.push({ x: m.x + rand(-30, 30), y: GY, vx: rand(-60, 60), vy: rand(-200, -80), life: 1.5, color: 'rgba(234,242,255,.6)', g: -40, size: 8 }); }
        bump('meteor');
      }
    }
  }
  function drawEffects() {
    for (const c of clouds) {
      const a = clamp(Math.min(c.t * 2, c.life + 1.5), 0, 1);
      ctx.globalAlpha = a;
      if (c.kind === 'zz') { ctx.fillStyle = '#8FA3D9'; drawCloudShape(c.x, c.y, 70); textC('Zz', c.x, c.y + 2, FD(22), C.ink); }
      else { ctx.fillStyle = c.kind === 'snow' ? '#dfe8fb' : '#5f6b90'; drawCloudShape(c.x, c.y, 110); }
      ctx.globalAlpha = 1;
    }
    for (const b of bubbles) {
      if (b.emitter) continue;
      ctx.strokeStyle = 'rgba(234,242,255,.75)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = 'rgba(61,224,255,.12)'; ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.beginPath(); ctx.arc(b.x - b.r * 0.35, b.y - b.r * 0.35, b.r * 0.18, 0, Math.PI * 2); ctx.fill();
    }
    for (const r of rockets) { ctx.strokeStyle = 'rgba(234,242,255,.7)'; ctx.lineWidth = 2; ctx.beginPath(); r.trail.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke(); }
    for (const b of bolts) {
      ctx.save(); ctx.shadowColor = 'rgba(198,255,61,1)'; ctx.shadowBlur = 18; ctx.strokeStyle = b.t > 0.2 ? '#fff' : C.volt; ctx.lineWidth = 4;
      ctx.beginPath(); b.pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke(); ctx.restore();
    }
    const m = W8.meteorFX;
    if (m) {
      const f = m.t / m.dur, x = lerp(m.x0, m.x, f), y = lerp(m.y0, m.y, f);
      const g = ctx.createLinearGradient(x, y, x + 120, y - 140); g.addColorStop(0, 'rgba(198,255,61,.95)'); g.addColorStop(1, 'rgba(198,255,61,0)');
      ctx.strokeStyle = g; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 120, y - 140); ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y, 9, 0, Math.PI * 2); ctx.fill();
    }
  }
  function drawCloudShape(x, y, w) {
    ctx.beginPath(); ctx.arc(x - w * 0.28, y + 4, w * 0.22, 0, Math.PI * 2); ctx.arc(x, y - 8, w * 0.3, 0, Math.PI * 2); ctx.arc(x + w * 0.3, y + 4, w * 0.2, 0, Math.PI * 2); ctx.rect(x - w * 0.3, y, w * 0.6, w * 0.18); ctx.fill();
  }
  function updateParts(dt) {
    for (const p of parts) {
      p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.g || 0) * dt;
      if (p.snow || p.leaf) { p.x += Math.sin(perfT * 2 + p.y * 0.05) * 20 * dt; if (p.y > GY - 2 && onIsland(p.x)) p.life = Math.min(p.life, 0.3); }
      if (p.rain && p.y > GY - 2 && onIsland(p.x)) { p.life = 0; if (Math.random() < 0.08) parts.push({ x: p.x, y: GY - 2, vx: rand(-40, 40), vy: -rand(60, 110), life: 0.3, color: 'rgba(61,224,255,.7)', g: 600, size: 2 }); }
    }
    for (let i = parts.length - 1; i >= 0; i--) if (parts[i].life <= 0) parts.splice(i, 1);
    if (parts.length > 900) parts.splice(0, parts.length - 900);
  }
  function drawParts() {
    for (const p of parts) {
      ctx.globalAlpha = clamp(p.life * 2, 0, 1);
      if (p.rain) { ctx.strokeStyle = p.color; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + p.vx * 0.02, p.y + 10); ctx.stroke(); continue; }
      if (p.streak) { ctx.strokeStyle = p.color; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 0.05, p.y); ctx.stroke(); continue; }
      if (p.fish) { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(Math.atan2(p.vy, p.vx)); drawFishIcon(ctx, 'minnow', 0, 0, 26); ctx.restore(); continue; }
      ctx.fillStyle = p.color;
      if (p.glow) { ctx.save(); ctx.shadowColor = p.color; ctx.shadowBlur = 8; ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
      else if (p.leaf) { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(perfT * 3 + p.x); ctx.beginPath(); ctx.ellipse(0, 0, 4, 2, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
      else { ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill(); }
    }
    ctx.globalAlpha = 1;
  }

  /* ================= Telescope view ================= */
  function drawTelescope() {
    const T = W8.telescope; if (!T) return;
    T.t += 1 / 60;
    ctx.fillStyle = 'rgba(2,8,24,.75)'; ctx.fillRect(0, 0, LW, LH);
    const b = scopeBox();
    ctx.save(); rr(b.x, b.y, b.w, b.h, 26); ctx.clip();
    const g = ctx.createRadialGradient(b.x + b.w / 2, b.y + b.h / 2, 10, b.x + b.w / 2, b.y + b.h / 2, b.w * 0.7); g.addColorStop(0, '#0f2470'); g.addColorStop(1, C.ink);
    ctx.fillStyle = g; ctx.fillRect(b.x, b.y, b.w, b.h);
    for (let i = 0; i < 140; i++) { ctx.fillStyle = `rgba(234,242,255,${0.2 + seeded(i + 200) * 0.5})`; ctx.fillRect(b.x + seeded(i) * b.w, b.y + seeded(i + 99) * b.h, 1.5, 1.5); }
    for (const c of CONSTELLATIONS) {
      const found = T.found[c.name];
      ctx.strokeStyle = found ? (c.secret ? C.volt : C.cyan) : 'rgba(234,242,255,.0)'; ctx.lineWidth = 2;
      for (const [a, z] of c.lines) { ctx.beginPath(); ctx.moveTo(b.x + c.stars[a][0] * b.w, b.y + c.stars[a][1] * b.h); ctx.lineTo(b.x + c.stars[z][0] * b.w, b.y + c.stars[z][1] * b.h); ctx.stroke(); }
      for (const [sx, sy] of c.stars) { ctx.save(); ctx.shadowColor = '#fff'; ctx.shadowBlur = 8; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(b.x + sx * b.w, b.y + sy * b.h, 2.6 + Math.sin(perfT * 2 + sx * 9) * 0.6, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
      if (found) { const cx = c.stars.reduce((s, q) => s + q[0], 0) / c.stars.length; const cy = Math.max(...c.stars.map((q) => q[1])); textC(c.name.toUpperCase(), b.x + cx * b.w, b.y + cy * b.h + 18, FM(10), c.secret ? C.volt : C.cyan); }
    }
    ctx.restore();
    ctx.strokeStyle = C.cyan; ctx.lineWidth = 3; rr(b.x, b.y, b.w, b.h, 26); ctx.stroke();
    textC('✕', b.x + b.w - 22, b.y + 22, FB(18), C.ice);
    textC('TAP A STAR PATTERN', b.x + b.w / 2, b.y + b.h - 16, FM(10), C.muted);
  }

  /* ================= Card (Dropling details) ================= */
  const cardEl = $('#wCard');
  function openCard(d) {
    tip('card', true);
    const p = d.p, lvl = levelOf(p.xp), next = 12 * lvl * lvl, prev = 12 * (lvl - 1) * (lvl - 1);
    const owned = D.HATS.filter((h) => S.hats[h.id]);
    const born = new Date(p.born);
    cardEl.innerHTML = `
      <div class="w-card__head"><canvas width="128" height="128"></canvas>
        <div class="w-card__name"><span class="display"></span><span class="label">Level ${lvl} · Born ${born.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</span></div></div>
      <div class="w-card__stats">
        <span>Mood <b>${moodWord(p.happy)}</b></span><div class="w-bar"><i style="width:${p.happy}%"></i></div>
        <span>XP <b>${p.xp - prev} / ${next - prev}</b></span><div class="w-bar"><i style="width:${clamp(((p.xp - prev) / (next - prev)) * 100, 0, 100)}%"></i></div>
      </div>
      <label class="w-field"><span class="label label--muted">Name</span><input id="wName" maxlength="12" autocomplete="off"></label>
      <div class="w-field"><span class="label label--muted">Hat</span><div class="w-hats">${['', ...owned.map((h) => h.id)].map((id) => `<button class="w-hat${p.hat === id ? ' is-on' : ''}" data-hat="${id}">${id ? D.HATS.find((h) => h.id === id).name : 'None'}</button>`).join('')}</div>
        ${owned.length ? '' : '<small class="w-note">Get hats in the shop, from gift balloons and from fishing.</small>'}</div>
      <div class="w-card__row"><button class="w-buy" data-act="pat">Pat</button><button class="w-buy w-danger" data-act="close">Done</button></div>`;
    cardEl.querySelector('.display').textContent = p.name;
    const inp = cardEl.querySelector('#wName'); inp.value = p.name;
    const c2 = cardEl.querySelector('canvas').getContext('2d'); c2.scale(2, 2);
    const drawMini = () => { c2.clearRect(0, 0, 64, 64); drawDropling(c2, { ...d, state: 'idle', rot: 0, squash: 0, bubble: null, dizzy: 0, held: false, blink: 9 }, 32, 58, 46, { t: perfT, happy: true }); };
    drawMini();
    cardEl.hidden = false;
    cardEl.onclick = (e) => {
      const hb = e.target.closest('[data-hat]');
      if (hb) { p.hat = hb.dataset.hat; d.hatOff = false; cardEl.querySelectorAll('.w-hat').forEach((b) => b.classList.toggle('is-on', b === hb)); drawMini(); save(); return; }
      const a = e.target.closest('[data-act]');
      if (!a) return;
      if (a.dataset.act === 'pat') { gainXP(d, 1, 4); say(d, pick(['Thanks.', 'Nice.', 'Good vibes.', ':)'])); SFX.giggle(); bump('pat'); }
      if (a.dataset.act === 'close') closeCard(d);
    };
    inp.onchange = inp.onblur = () => renameDropling(d, inp.value);
    inp.onkeydown = (e) => { if (e.key === 'Enter') { inp.blur(); } };
    cardEl._d = d;
  }
  function renameDropling(d, v) {
    const name = v.trim().slice(0, 12);
    if (!name || name === d.p.name) return;
    d.p.name = name;
    cardEl.querySelector('.display').textContent = name;
    if (name.toLowerCase() === 'mode') { unlock('namesake'); say(d, 'Enter your mode.'); } else say(d, `${name}. I like it.`);
    save();
  }
  function closeCard(d) { const inp = cardEl.querySelector('#wName'); if (inp && d) renameDropling(d, inp.value); cardEl.hidden = true; }
  const moodWord = (h) => (h > 80 ? 'Switched on' : h > 55 ? 'Good' : h > 30 ? 'Okay' : 'Slumping');

  /* ================= Panels: Daily, Shop, Journal, Settings ================= */
  const panel = $('#wPanel'), panelBody = $('#wPanelBody'), panelTabs = $('#wTabs');
  let panelKind = '', panelTab = '';
  document.querySelectorAll('[data-panel]').forEach((b) => b.addEventListener('click', () => openPanel(b.dataset.panel)));
  $('#wPanelClose').addEventListener('click', () => panel.close());
  panel.addEventListener('click', (e) => { if (e.target === panel) panel.close(); });
  function openPanel(kind, tab) {
    panelKind = kind;
    const tabs = { shop: ['Powers', 'Places', 'Hats', 'Droplings'], journal: ['Secrets', 'Fishbook', 'Droplings', 'Messages'] }[kind] || [];
    panelTab = tab || tabs[0] || '';
    $('#wPanelTitle').textContent = { daily: 'Daily', shop: 'Shop', journal: 'Journal', settings: 'Settings' }[kind];
    panelTabs.innerHTML = tabs.map((t) => `<button class="w-tab${t === panelTab ? ' is-on' : ''}" data-tab="${t}">${t}</button>`).join('');
    renderPanel();
    if (!panel.open) panel.showModal();
    if (kind === 'journal') { $('#wJournalDot').hidden = true; S.seenAch = Object.keys(S.ach).length; }
  }
  panelTabs.addEventListener('click', (e) => { const b = e.target.closest('[data-tab]'); if (!b) return; panelTab = b.dataset.tab; panelTabs.querySelectorAll('.w-tab').forEach((x) => x.classList.toggle('is-on', x === b)); renderPanel(); });
  const sparkTxt = (n) => `${n} ✦`;
  function renderPanel() {
    const L = worldLevel();
    let html = '';
    if (panelKind === 'daily') {
      const filled = S.daily.streak ? ((S.daily.streak - 1) % 7) + 1 : 0;
      const streakDots = Array.from({ length: 7 }, (_, i) => `<i style="display:inline-block;width:12px;height:12px;border-radius:3px;transform:rotate(45deg);margin:0 5px;background:${i < filled ? 'var(--volt)' : 'var(--ink-3)'}"></i>`).join('');
      html += `<div class="w-big"><span class="label label--muted">Daily gift</span><span class="display">${S.daily.claimed ? 'Claimed' : `+${20 + 10 * Math.min((S.daily.lastClaim === dayKey(new Date(Date.now() - 86400000)) ? S.daily.streak + 1 : 1), 10)} ✦`}</span>
        <div>${streakDots}</div><small class="w-note">${S.daily.streak ? `${S.daily.streak}-day streak. ` : ''}Come back every day. Bigger gifts the longer your streak.</small>
        <button class="w-buy w-buy--volt" data-act="gift" ${S.daily.claimed ? 'disabled' : ''}>${S.daily.claimed ? 'See you tomorrow' : 'Open gift'}</button></div>`;
      html += `<p class="w-note">Today's quests</p>`;
      for (const q of S.daily.quests) {
        const d = questDef(q.id), pr = questProgress(q);
        html += `<div class="w-row${q.done && !q.claimed ? ' is-new' : ''}"><div class="w-row__ico">${toolIcon(d.tool || (d.stat === 'fish' ? 'fish' : 'hand'))}</div>
          <div class="w-row__txt"><b>${d.text}</b><small>${Math.min(pr, d.n)} / ${d.n} · +${d.reward} ✦</small><div class="w-bar"><i style="width:${(Math.min(pr, d.n) / d.n) * 100}%"></i></div></div>
          ${q.claimed ? '<span class="w-owned">Done</span>' : `<button class="w-buy" data-act="quest" data-id="${q.id}" ${q.done ? '' : 'disabled'}>Claim</button>`}</div>`;
      }
      html += `<p class="w-note">New quests every day at midnight.</p>`;
    }
    if (panelKind === 'shop') {
      html += `<p class="w-note">World level ${L}. Earn Sparks by playing; level up to unlock more.</p>`;
      if (panelTab === 'Powers') for (const t of D.TOOLS) {
        if (t.id === 'hand') continue;
        const own = ownsTool(t.id), locked = L < t.level;
        html += row(toolIcon(t.id), t.name, t.seasonal === 'winter' && CK.season === 'winter' ? `${t.desc}` : t.desc, own ? '<span class="w-owned">Owned</span>' : buyBtn('tool', t.id, t.cost, 0, locked, t.level), locked);
      }
      if (panelTab === 'Places') for (const b of D.BUILDINGS) {
        const own = !!S.built[b.id], locked = L < b.level;
        html += row(placeIcon(b.id), b.name, b.desc, own ? '<span class="w-owned">Built</span>' : buyBtn('build', b.id, b.cost, b.crystals || 0, locked, b.level), locked);
      }
      if (panelTab === 'Hats') for (const h of D.HATS) {
        const own = !!S.hats[h.id];
        html += row(hatIcon(h.id), h.name, h.secret ? (own ? 'Found.' : `Secret: ${h.secret.toLowerCase()}.`) : 'Wear it with style.', own ? '<span class="w-owned">Owned</span>' : h.secret ? '<span class="w-owned" style="color:var(--muted)">Find it</span>' : buyBtn('hat', h.id, h.cost || 0, h.crystals || 0, false, 1));
      }
      if (panelTab === 'Droplings') {
        const n = DR.length, cost = inviteCost();
        html += row(dropIcon(), 'Invite a Dropling', n >= 12 ? 'The island is full. Twelve is plenty.' : `A new friend parachutes in. You have ${n} of 12.`, n >= 12 ? '<span class="w-owned">Full</span>' : buyBtn('invite', 'x', cost, 0, false, 1));
      }
    }
    if (panelKind === 'journal') {
      if (panelTab === 'Secrets') {
        const found = D.ACH.filter((a) => S.ach[a.id]).length;
        html += `<p class="w-note">${found} of ${D.ACH.length} found.</p><div class="w-grid">`;
        for (const a of D.ACH) html += S.ach[a.id] ? `<div class="w-tile is-found"><b>${a.name}</b><small>${a.desc}</small></div>` : `<div class="w-tile"><b>???</b><small>${a.hint}</small></div>`;
        html += '</div>';
      }
      if (panelTab === 'Fishbook') {
        const found = D.FISH.filter((f) => S.fish[f.id]).length;
        html += `<p class="w-note">${found} of ${D.FISH.length} caught. Tap the pond to fish, then tap again when you see the !</p><div class="w-grid">`;
        for (const f of D.FISH) html += S.fish[f.id] ? `<div class="w-tile is-found"><canvas data-fish="${f.id}" width="88" height="56" style="width:44px;height:28px"></canvas><b>${f.name}</b><small>${f.note}</small><span class="w-count">× ${S.fish[f.id]}</span></div>` : `<div class="w-tile"><b>???</b><small>${f.when === 'night' ? 'Bites after dark.' : f.when === 'fullmoon' ? 'Bites under a full moon.' : f.when === 'winter' ? 'Bites in winter.' : 'Keep fishing.'}</small></div>`;
        html += '</div>';
      }
      if (panelTab === 'Droplings') {
        for (const d of DR) html += row(dropIcon(d), d.p.name, `Level ${levelOf(d.p.xp)} · ${moodWord(d.p.happy)} · here since ${new Date(d.p.born).toLocaleDateString()}`, '');
        html += `<p class="w-note">Hold still on a Dropling to rename it or change its hat.</p>`;
      }
      if (panelTab === 'Messages') {
        if (!S.lore) html += `<p class="w-note">No messages yet. Bottles turn up when you fish.</p>`;
        for (let i = 0; i < S.lore; i++) html += `<div class="w-lore"><b>Message ${i + 1}</b>${D.LORE[i]}</div>`;
        if (S.lore && S.lore < D.LORE.length) html += `<p class="w-note">${D.LORE.length - S.lore} more out there.</p>`;
      }
    }
    if (panelKind === 'settings') {
      html += row(toolIcon('hand'), 'Sound', 'Little bleeps and bloops.', `<button class="w-buy" data-act="sound">${S.sound ? 'On' : 'Off'}</button>`);
      html += row(dropIcon(), 'Your island', `Started ${new Date(S.created).toLocaleDateString()}. ${stat('poke')} pokes, ${stat('fling')} flings, ${stat('fish')} catches, ${Object.keys(S.ach).length} secrets.`, '');
      html += `<p class="w-note">Your island saves on this device. Clearing browser data resets it.</p>`;
      html += row(toolIcon('zap'), 'Start over', 'Wipes this island for good.', `<button class="w-buy w-danger" data-act="reset">${W8.confirmReset ? 'Tap again to confirm' : 'Reset'}</button>`);
    }
    panelBody.innerHTML = html;
    panelBody.querySelectorAll('canvas[data-fish]').forEach((cv) => { const c2 = cv.getContext('2d'); c2.scale(2, 2); drawFishIcon(c2, cv.dataset.fish, 22, 14, 34); });
    panelBody.querySelectorAll('canvas[data-drop]').forEach((cv) => { const c2 = cv.getContext('2d'); c2.scale(2, 2); const d = DR.find((x) => String(x.p.id) === cv.dataset.drop) || { p: { v: 0, hat: '', happy: 80 }, face: 1 }; drawDropling(c2, { ...d, state: 'idle', rot: 0, squash: 0, blink: 9, dizzy: 0 }, 26, 48, 38, { t: 0, happy: true }); });
    panelBody.querySelectorAll('canvas[data-hat]').forEach((cv) => { const c2 = cv.getContext('2d'); c2.scale(2, 2); c2.translate(26, 34); drawHat(c2, cv.dataset.hat, 60, 1, 0); });
    panelBody.querySelectorAll('canvas[data-place]').forEach((cv) => drawPlaceIcon(cv));
  }
  function row(icon, title, desc, action, locked) { return `<div class="w-row${locked ? ' is-locked' : ''}"><div class="w-row__ico">${icon}</div><div class="w-row__txt"><b>${title}</b><small>${desc}</small></div>${action}</div>`; }
  function buyBtn(kind, id, cost, crys, locked, level) {
    if (locked) return `<button class="w-buy" disabled>Level ${level}</button>`;
    const can = S.sparks >= cost && S.crystals >= crys;
    const label = [cost ? `${cost} ✦` : '', crys ? `${crys} ◆` : ''].filter(Boolean).join(' + ') || 'Free';
    return `<button class="w-buy" data-buy="${kind}" data-id="${id}" ${can ? '' : 'disabled'}>${label}</button>`;
  }
  const inviteCost = () => Math.round(80 * Math.pow(DR.length, 1.35) / 10) * 10;
  const dropIcon = (d) => `<canvas data-drop="${d ? d.p.id : ''}" width="104" height="104" style="width:52px;height:52px"></canvas>`;
  const hatIcon = (id) => `<canvas data-hat="${id}" width="104" height="104" style="width:52px;height:52px"></canvas>`;
  const placeIcon = (id) => `<canvas data-place="${id}" width="104" height="104" style="width:52px;height:52px"></canvas>`;
  function drawPlaceIcon(cv) {
    const c2 = cv.getContext('2d'); c2.scale(2, 2); c2.translate(26, 40); c2.lineCap = 'round'; c2.lineJoin = 'round';
    switch (cv.dataset.place) {
      case 'trampoline': c2.strokeStyle = C.ice; c2.lineWidth = 3; c2.beginPath(); c2.moveTo(-18, 4); c2.lineTo(-15, -8); c2.moveTo(18, 4); c2.lineTo(15, -8); c2.stroke(); c2.strokeStyle = C.volt; c2.lineWidth = 4; c2.beginPath(); c2.moveTo(-20, -8); c2.quadraticCurveTo(0, -2, 20, -8); c2.stroke(); break;
      case 'swing': c2.strokeStyle = C.ice; c2.lineWidth = 2; c2.beginPath(); c2.moveTo(-10, -30); c2.lineTo(-10, 0); c2.moveTo(10, -30); c2.lineTo(10, 0); c2.stroke(); c2.fillStyle = C.volt; c2.fillRect(-14, -1, 28, 5); break;
      case 'campfire': for (let i = 0; i < 3; i++) { c2.fillStyle = [C.volt, C.cyan, '#fff'][i]; c2.beginPath(); c2.moveTo(-14 + i * 9, 2); c2.quadraticCurveTo(-8 + i * 9, -26 + i * 4, -2 + i * 9, 2); c2.fill(); } break;
      case 'stage': c2.fillStyle = C.ink2; c2.fillRect(-22, -6, 44, 10); c2.strokeStyle = C.cyan; c2.lineWidth = 2; c2.strokeRect(-22, -28, 44, 22); for (let i = 0; i < 3; i++) { c2.fillStyle = [C.volt, C.cyan, '#fff'][i]; c2.beginPath(); c2.arc(-12 + i * 12, -28, 3, 0, Math.PI * 2); c2.fill(); } break;
      case 'telescope': c2.rotate(-0.6); c2.fillStyle = C.ice; c2.fillRect(-4, -28, 10, 30); c2.fillStyle = C.cyan; c2.fillRect(-5, -30, 12, 5); break;
      case 'rocket': c2.fillStyle = C.ice; c2.fillRect(-7, -30, 14, 30); c2.fillStyle = C.blue; c2.beginPath(); c2.moveTo(-7, -26); c2.quadraticCurveTo(0, -44, 7, -26); c2.fill(); c2.fillStyle = C.volt; c2.beginPath(); c2.moveTo(-5, 0); c2.lineTo(0, 10); c2.lineTo(5, 0); c2.fill(); break;
      default: break;
    }
  }
  panelBody.addEventListener('click', (e) => {
    const b = e.target.closest('[data-buy],[data-act]');
    if (!b || b.disabled) return;
    if (b.dataset.act === 'gift') { claimGift(); renderPanel(); return; }
    if (b.dataset.act === 'quest') {
      const q = S.daily.quests.find((x) => x.id === b.dataset.id);
      if (q && q.done && !q.claimed) { q.claimed = true; earn(questDef(q.id).reward); SFX.coin(); save(); dots(); renderPanel(); }
      return;
    }
    if (b.dataset.act === 'sound') { S.sound = !S.sound; save(); renderPanel(); return; }
    if (b.dataset.act === 'reset') {
      if (!W8.confirmReset) { W8.confirmReset = true; renderPanel(); setTimeout(() => { W8.confirmReset = false; }, 4000); return; }
      try { localStorage.removeItem(KEY); } catch {}
      location.reload(); return;
    }
    const kind = b.dataset.buy, id = b.dataset.id;
    if (kind === 'tool') { const t = TOOL[id]; if (spend(t.cost, 0)) { S.tools[id] = 1; toast(`${t.name} unlocked`, t.desc); selectTool(id); buildTools(); } }
    if (kind === 'build') { const d = D.BUILDINGS.find((x) => x.id === id); if (spend(d.cost, d.crystals || 0)) { S.built[id] = 1; toast(`${d.name} built`, d.desc); burst(SPOT.hq(), GY - 40, C.volt, 20); } }
    if (kind === 'hat') { const h = D.HATS.find((x) => x.id === id); if (spend(h.cost || 0, h.crystals || 0)) giveHat(id); }
    if (kind === 'invite') { const cost = inviteCost(); if (DR.length < 12 && spend(cost, 0)) { const p = newDroplingData(); S.drops.push(p); const d = spawn(p, true); d.hello = true; if (DR.length >= 12) unlock('full'); toast(`${p.name} is on the way`, 'Look up.'); } }
    save(); renderPanel();
  });
  function spend(sp, cr) {
    if (S.sparks < sp || S.crystals < cr) return false;
    S.sparks -= sp; S.crystals -= cr; SFX.coin(); hud(); return true;
  }

  /* ================= Toolbar ================= */
  const TOOL_SVG = {
    hand: '<path d="M9 12V5.5a1.5 1.5 0 0 1 3 0V11m0-1.5a1.5 1.5 0 0 1 3 0V11m0-.5a1.5 1.5 0 0 1 3 0V15a6 6 0 0 1-6 6h-.6a5 5 0 0 1-4-2l-3-4a1.5 1.5 0 0 1 2.3-1.9L9 15" fill="none" stroke="#EAF2FF" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
    drop: '<rect x="6" y="6" width="12" height="12" rx="3.5" transform="rotate(45 12 12)" fill="#1F4BFF"/><path d="M9 12.5l3-2.5 3 2.5" stroke="#fff" stroke-width="1.8" fill="none" stroke-linecap="round"/><path d="M9 15.5l3-2.5 3 2.5" stroke="#C6FF3D" stroke-width="1.8" fill="none" stroke-linecap="round"/>',
    snack: '<circle cx="12" cy="12" r="7" fill="#fff"/><path d="M12 6a6 6 0 0 1 5 3M17 15a6 6 0 0 1-5 3M7 15a6 6 0 0 1 0-6" stroke="#3DE0FF" stroke-width="2.2" fill="none" stroke-linecap="round"/>',
    rain: '<path d="M6 14a4 4 0 0 1 1-7.9A5 5 0 0 1 16.6 7 3.5 3.5 0 0 1 17 14z" fill="#8FA3D9"/><path d="M8 17l-1 3M12 17l-1 3M16 17l-1 3" stroke="#3DE0FF" stroke-width="1.8" stroke-linecap="round"/>',
    bubbles: '<circle cx="9" cy="14" r="5" fill="none" stroke="#EAF2FF" stroke-width="1.6"/><circle cx="16" cy="8" r="3.5" fill="none" stroke="#3DE0FF" stroke-width="1.6"/><circle cx="17" cy="16" r="2" fill="none" stroke="#EAF2FF" stroke-width="1.4"/>',
    zap: '<path d="M13 2L5 13h6l-1 9 8-11h-6z" fill="#C6FF3D"/>',
    wind: '<path d="M3 9h11a3 3 0 1 0-3-3M3 14h15a3 3 0 1 1-3 3M3 19h7" stroke="#EAF2FF" stroke-width="1.8" fill="none" stroke-linecap="round"/>',
    zz: '<path d="M6 14a4 4 0 0 1 1-7.9A5 5 0 0 1 16.6 7 3.5 3.5 0 0 1 17 14z" fill="#8FA3D9"/><text x="12" y="13" text-anchor="middle" font-size="7" font-weight="900" font-style="italic" fill="#05102B" font-family="Barlow Condensed">Zz</text>',
    snow: '<path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9" stroke="#EAF2FF" stroke-width="1.8" stroke-linecap="round"/>',
    fireworks: '<path d="M12 12l-6-6M12 12l7-5M12 12l-7 4M12 12l5 6M12 12V3M12 12l1 9" stroke="#C6FF3D" stroke-width="1.6" stroke-linecap="round"/><circle cx="12" cy="12" r="2" fill="#3DE0FF"/>',
    gravity: '<circle cx="12" cy="9" r="4" fill="#3DE0FF"/><path d="M6 18c2-2 10-2 12 0M8 21c1.5-1 6.5-1 8 0" stroke="#EAF2FF" stroke-width="1.6" fill="none" stroke-linecap="round"/>',
    meteor: '<circle cx="9" cy="15" r="4" fill="#C6FF3D"/><path d="M12 12l8-8M14 15l6-4M10 10l4-7" stroke="#EAF2FF" stroke-width="1.6" stroke-linecap="round"/>',
    fish: '<path d="M4 12c3-5 10-5 13 0-3 5-10 5-13 0z" fill="#3DE0FF"/><path d="M17 12l4-3v6z" fill="#3DE0FF"/><circle cx="8" cy="11" r="1.2" fill="#05102B"/>',
    more: '<path d="M12 5v14M5 12h14" stroke="#EAF2FF" stroke-width="2" stroke-linecap="round"/>',
  };
  const toolIcon = (id) => `<svg viewBox="0 0 24 24" aria-hidden="true">${TOOL_SVG[id] || TOOL_SVG.hand}</svg>`;
  const toolsEl = $('#wTools');
  function buildTools() {
    const own = D.TOOLS.filter((t) => ownsTool(t.id));
    toolsEl.innerHTML = own.map((t) => `<button class="w-tool${S.tool === t.id ? ' is-on' : ''}" data-tool="${t.id}" aria-pressed="${S.tool === t.id}">${toolIcon(t.id)}<span>${t.name}</span></button>`).join('')
      + `<button class="w-tool w-tool--more" data-more>${toolIcon('more')}<span>More</span></button>`;
  }
  toolsEl.addEventListener('click', (e) => {
    if (e.target.closest('[data-more]')) { openPanel('shop', 'Powers'); return; }
    const b = e.target.closest('[data-tool]'); if (!b) return;
    selectTool(b.dataset.tool);
  });
  function selectTool(id) {
    S.tool = id; tip('tools', true);
    toolsEl.querySelectorAll('.w-tool').forEach((b) => { const on = b.dataset.tool === id; b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', String(on)); });
    const t = TOOL[id]; if (t) showHint(t.desc, 3.5);
  }

  /* ================= Hints for new players ================= */
  const hintEl = $('#wHint');
  let hintT = 0;
  function showHint(text, t = 4) { hintEl.textContent = text; hintEl.classList.add('is-on'); hintT = t; }
  const TIPS = [
    ['poke', 'Tap a Dropling to poke it.'],
    ['fling', 'Drag a Dropling and let go to fling it.'],
    ['tools', 'Pick a power below. Try a Mode Drop.'],
    ['drop', 'Tap anywhere to drop it in.'],
    ['pond', 'Tap the pond to go fishing.'],
    ['card', 'Hold still on a Dropling to see its card.'],
  ];
  function tip(id, done) { if (done) S.tips[id] = 1; }
  let tipT = 2;
  function updateTips(dt) {
    hintT -= dt; if (hintT <= 0) hintEl.classList.remove('is-on');
    tipT -= dt;
    if (tipT > 0) return;
    tipT = 9;
    const next = TIPS.find(([id]) => !S.tips[id] && (id !== 'drop' || S.tool === 'drop'));
    if (next) showHint(next[1], 6);
  }

  /* ================= HUD ================= */
  function hud() {
    $('#wSparks').textContent = S.sparks;
    $('#wCrys').textContent = S.crystals;
    const L = worldLevel(), a = levelStart(L), b = levelStart(L + 1);
    $('#wLevel').textContent = `Level ${L}`;
    $('#wLvlChip').textContent = `L${L}`;
    $('#wXp').style.width = `${clamp(((S.earned - a) / (b - a)) * 100, 0, 100)}%`;
  }

  /* ================= Visits: away earnings, time-based secrets ================= */
  function onVisit() {
    readClock();
    const away = (Date.now() - (S.lastSeen || Date.now())) / 1000;
    if (away > 120) {
      const mins = Math.min(away, 8 * 3600) / 60;
      const rate = 0.25 + Object.keys(S.built).length * 0.08 + DR.length * 0.04;
      const amt = Math.floor(mins * rate);
      if (amt > 0) { earn(amt); setTimeout(() => toast(`While you were away`, `Your Droplings made ${amt} Sparks.`), 600); }
      const hours = away / 3600;
      for (const p of S.drops) p.happy = clamp(p.happy - hours * 1.5, 15, 100);
    }
    const h = CK.h;
    if (h < 4) unlock('owl');
    if (h >= 5 && h < 7) unlock('bird');
    if (CK.full && CK.night) { unlock('moon'); setTimeout(() => DR.forEach((d) => !isAsleep(d) && say(d, 'Awoooo!', 2.4)), 1200); }
    if (CK.oct) unlock('spooky');
    if (DR.length >= 12) unlock('full');
    // birthdays: the anniversary of the day a Dropling arrived
    const now = new Date();
    for (const d of DR) { const b = new Date(d.p.born); if (b.getMonth() === now.getMonth() && b.getDate() === now.getDate() && now.getFullYear() > b.getFullYear()) { d.birthday = true; setTimeout(() => say(d, 'It\'s my birthday!', 3), 2000); } }
    rollDaily(); dots(); hud();
  }

  /* ================= Main loop ================= */
  let perfT = 0, last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now; perfT += dt;
    if (Math.floor(perfT) !== Math.floor(perfT - dt)) { readClock(); if (S.daily.date !== dayKey()) { rollDaily(); dots(); } }
    update(dt);
    draw();
    requestAnimationFrame(frame);
  }
  function update(dt) {
    W8.idle += dt;
    if (W8.idle > 120 && !W8.tagFired && DR.length >= 2) {
      W8.tagFired = true; unlock('tag');
      const [a, b] = DR.filter((d) => isFree(d) && !isAsleep(d));
      if (a && b) { a.chase = b; a.state = 'tag'; a.t = 8; say(a, 'Tag! You\'re it.'); }
    }
    if (W8.idle < 1) W8.tagFired = false;
    // fishing ends if the angler got picked up, flung or distracted
    const F = W8.fishing;
    if (F && ((F.phase === 'walk' && F.d.state !== 'walk') || (F.phase !== 'walk' && F.d.state !== 'fish'))) { if (!(F.phase === 'walk' && F.d.state === 'fish')) W8.fishing = null; }
    ['lowG', 'party', 'disco', 'wind', 'rainbow', 'signFlip', 'moonWink', 'treeGlow', 'treeShake', 'fallsGlow', 'shake'].forEach((k) => { W8[k] = Math.max(0, W8[k] - dt); });
    if (W8.party > 0) { musicT -= dt; if (musicT <= 0) { musicT = 0.18; tone(MUSIC[musicStep++ % MUSIC.length], 0.16, 'square', 0.03); } }
    for (const d of DR) updateDropling(d, dt);
    updateItems(dt); updateWeather(dt); updateParts(dt); updateVisitors(dt); updateRocket(dt); scheduleEvent(dt); updateTips(dt);
    for (const f of floats) { f.t -= dt; f.y -= 30 * dt; }
    for (let i = floats.length - 1; i >= 0; i--) if (floats[i].t <= 0) floats.splice(i, 1);
    if (W8.catchShow) { W8.catchShow.t -= dt; W8.catchShow.y -= 12 * dt; if (W8.catchShow.t <= 0) W8.catchShow = null; }
    // a gentle trickle of Sparks while you play
    W8.passiveT -= dt;
    if (W8.passiveT <= 0) { W8.passiveT = 60; const avg = DR.reduce((s, d) => s + d.p.happy, 0) / DR.length; earn(Math.max(1, Math.round(1 + Object.keys(S.built).length * 0.5 + avg / 50)), SPOT.hq(), GY - 120); }
    if (Math.random() < dt * 0.02) checkAllAsleep();
  }
  function draw() {
    ctx.setTransform(DPR * sc, 0, 0, DPR * sc, 0, 0);
    ctx.save();
    if (W8.shake > 0) ctx.translate(rand(-4, 4) * W8.shake * 4, rand(-3, 3) * W8.shake * 4);
    drawSky();
    drawIsland();
    drawTree();
    // night dims the land; lights (windows, fire, glows) are drawn after
    const dim = (1 - CK.dayness) * 0.38;
    if (dim > 0.02) { ctx.fillStyle = `rgba(5,16,43,${dim})`; ctx.fillRect(0, GY - 200, LW, LH); }
    drawHQ();
    drawBuildings();
    if (W8.slump) drawSlump(W8.slump);
    for (const it of items) drawItem(it);
    // Droplings, back to front
    const order = DR.filter((d) => d.state !== 'home' && d.state !== 'space' && d.state !== 'rocket').sort((a, b) => a.y - b.y);
    for (const d of order) {
      if (d.state === 'swing') drawSwingRopes(d);
      if (d.state === 'chute' || d.state === 'balloon') {
        const top = d.y - 110;
        if (d.state === 'chute') { ctx.fillStyle = C.cyan; ctx.beginPath(); ctx.arc(d.x, top + 20, 34, Math.PI, 0); ctx.fill(); ctx.fillStyle = C.volt; ctx.beginPath(); ctx.arc(d.x, top + 20, 34, Math.PI * 1.4, Math.PI * 1.6); ctx.lineTo(d.x, top + 20); ctx.fill(); }
        else { ctx.fillStyle = C.volt; ctx.beginPath(); ctx.ellipse(d.x, top + 6, 18, 22, 0, 0, Math.PI * 2); ctx.fill(); }
        ctx.strokeStyle = 'rgba(234,242,255,.7)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(d.x - 20, top + 22); ctx.lineTo(d.x - 6, d.y - 50); ctx.moveTo(d.x + 20, top + 22); ctx.lineTo(d.x + 6, d.y - 50); ctx.stroke();
      }
      if (d.state === 'fish' && W8.fishing && W8.fishing.d === d) {
        const tip = { x: d.x + d.face * 40, y: d.y - 64 }, bob = { x: SPOT.pond() + (d.x < SPOT.pond() ? -1 : 1) * -SPOT.pondW() * 0.18, y: GY + (W8.fishing.phase === 'bite' ? 4 + Math.sin(perfT * 30) * 2 : 0) };
        ctx.strokeStyle = '#3a4677'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(d.x + d.face * 8, d.y - 26); ctx.lineTo(tip.x, tip.y); ctx.stroke();
        ctx.strokeStyle = 'rgba(234,242,255,.7)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(tip.x, tip.y); ctx.quadraticCurveTo((tip.x + bob.x) / 2, tip.y + 20, bob.x, bob.y); ctx.stroke();
        ctx.fillStyle = W8.fishing.phase === 'bite' ? C.volt : '#ff9a8a'; ctx.beginPath(); ctx.arc(bob.x, bob.y - 2, 4, 0, Math.PI * 2); ctx.fill();
      }
      const moving = d.state === 'walk' || d.state === 'tag' || d.state === 'flee';
      drawDropling(ctx, d, d.x, d.y, 42, { moving, birthday: d.birthday });
      if (d.bubble) bubbleBox(d.bubble.text, d.x, d.y - 60);
    }
    if (W8.catchShow) { const c = W8.catchShow; ctx.save(); ctx.globalAlpha = clamp(c.t, 0, 1); ctx.fillStyle = 'rgba(5,16,43,.75)'; rr(c.x - 50, c.y - 26, 100, 50, 12); ctx.fill(); drawFishIcon(ctx, c.f.id, c.x, c.y - 6, 40); textC(c.f.name, c.x, c.y + 16, FB(10), C.ice); ctx.restore(); }
    drawEffects();
    drawParts();
    for (const f of floats) textC(f.text, f.x, f.y, FD(20), f.color, clamp(f.t, 0, 1));
    ctx.restore();
    drawTelescope();
  }

  /* ================= Boot ================= */
  layout();
  for (const d of DR) { d.x = rand(PL + 60, PR - 60); d.y = GY; }
  new ResizeObserver(() => layout()).observe(stageEl);
  buildTools();
  if (!ownsTool(S.tool)) S.tool = 'hand';
  selectTool(S.tool); hintEl.classList.remove('is-on');
  onVisit();
  if (CK.night && !S.built.campfire) for (const d of DR) if (Math.random() < 0.5) { d.state = 'home'; d.t = rand(10, 40); }
  requestAnimationFrame((t) => { last = t; requestAnimationFrame(frame); });
  // for the tutorial tips and debugging in the console
  window.Droplings = { save: () => save(), state: () => S };
})();
