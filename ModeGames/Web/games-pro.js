/* Mode Drops — Deep mode games. Loaded before games.js, which calls this with its drawing kit. */
window.MODE_PRO_GAMES = (K) => {
  const { C, fd, clamp, rand, rr, gem, centerText, tracked, burst, drawParts } = K;

  /* ================= Shared characters ================= */
  // The hero: a Mode drop with eyes and quick little feet. (x, y) = bottom center.
  function drawHero(ctx, x, y, s, o = {}) {
    const { face = 1, t = 0, run = false, air = false } = o;
    ctx.save();
    ctx.translate(x, y);
    const step = run && !air ? Math.sin(t * 18) * s * 0.12 : 0;
    ctx.fillStyle = C.ink;
    rr(ctx, -s * 0.32 + step, -s * 0.13, s * 0.26, s * 0.13, s * 0.06); ctx.fill();
    rr(ctx, s * 0.06 - step, -s * 0.13, s * 0.26, s * 0.13, s * 0.06); ctx.fill();
    const bob = run && !air ? Math.abs(Math.sin(t * 18)) * s * 0.05 : 0;
    ctx.translate(0, -s * 0.56 - bob);
    if (air) ctx.rotate(face * 0.12);
    gem(ctx, 0, 0, s * 0.72, { glow: 8 });
    const ex = face * s * 0.07;
    ctx.fillStyle = '#fff';
    for (const k of [-1, 1]) { ctx.beginPath(); ctx.ellipse(ex + k * s * 0.11, -s * 0.02, s * 0.075, s * 0.095, 0, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = C.ink;
    for (const k of [-1, 1]) { ctx.beginPath(); ctx.arc(ex + k * s * 0.11 + face * s * 0.025, -s * 0.0, s * 0.04, 0, Math.PI * 2); ctx.fill(); }
    // volt headband: the lower chevron of the mark
    ctx.strokeStyle = C.volt; ctx.lineWidth = s * 0.06; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(-s * 0.17, -s * 0.17); ctx.lineTo(0, -s * 0.28); ctx.lineTo(s * 0.17, -s * 0.17); ctx.stroke();
    ctx.restore();
  }

  // A Slump: a droopy, half-asleep blob. (x, y) = bottom center.
  function drawSlump(ctx, x, y, w, h, o = {}) {
    const { t = 0, face = 1, flash = 0, big = false } = o;
    const body = flash > 0 ? '#ffffff' : big ? '#55639a' : '#8FA3D9';
    const dark = big ? '#3a4677' : '#6577ad';
    const wob = Math.sin(t * 6 + x * 0.01) * w * 0.04;
    ctx.save();
    ctx.translate(x, y);
    ctx.strokeStyle = dark; ctx.lineWidth = w * 0.12; ctx.lineCap = 'round';
    for (const k of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(k * w * 0.42, -h * 0.5); ctx.lineTo(k * w * 0.58, -h * 0.16 + Math.sin(t * 5 + k) * 3); ctx.stroke();
    }
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.moveTo(-w / 2, 0);
    ctx.lineTo(-w / 2 + wob, -h * 0.55);
    ctx.quadraticCurveTo(-w / 2 + wob, -h, 0, -h);
    ctx.quadraticCurveTo(w / 2 + wob, -h, w / 2 + wob, -h * 0.55);
    ctx.lineTo(w / 2, 0);
    ctx.closePath(); ctx.fill();
    const ey = -h * 0.66, ex = face * w * 0.08;
    for (const k of [-1, 1]) {
      const cx = ex + k * w * 0.17, r = w * 0.11;
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(cx, ey, r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = C.ink; ctx.beginPath(); ctx.arc(cx + face * r * 0.2, ey + r * 0.35, r * 0.45, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = dark; ctx.beginPath(); ctx.arc(cx, ey, r * 1.05, Math.PI, 0); ctx.fill(); // heavy lids
      if (big) { ctx.strokeStyle = C.ink; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(cx - k * r, ey - r * 1.4); ctx.lineTo(cx + k * r * 0.6, ey - r * 0.9); ctx.stroke(); }
    }
    ctx.strokeStyle = C.ink; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(ex - w * 0.1, -h * 0.38); ctx.quadraticCurveTo(ex, -h * 0.44, ex + w * 0.1, -h * 0.38); ctx.stroke();
    centerText(ctx, 'z', w * 0.38, -h - 10 - Math.sin(t * 2 + x) * 4, fd(Math.round(h * 0.32)), C.ice, 0.55);
    ctx.restore();
  }

  // A Zz cloud with sleepy eyes. (x, y) = center.
  function drawZz(ctx, x, y, w, h, t = 0, flash = 0) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = flash > 0 ? '#ffffff' : '#8FA3D9';
    ctx.beginPath();
    ctx.arc(-w * 0.26, h * 0.12, h * 0.42, 0, Math.PI * 2);
    ctx.arc(w * 0.04, -h * 0.1, h * 0.55, 0, Math.PI * 2);
    ctx.arc(w * 0.3, h * 0.14, h * 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = C.ink; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
    for (const k of [-1, 1]) { ctx.beginPath(); ctx.arc(k * w * 0.13, h * 0.02, 4, 0.15, Math.PI - 0.15); ctx.stroke(); }
    centerText(ctx, 'z', w * 0.42, -h * 0.65 - Math.sin(t * 2) * 3, fd(14), C.ice, 0.6);
    ctx.restore();
  }

  // Side-view camera: fits 600 logical units of height, but zooms out on narrow (portrait) screens so
  // at least `minVW` units of the world stay visible, and lifts the scene above on-screen touch buttons.
  const coarse = () => !!(window.matchMedia && matchMedia('(pointer: coarse)').matches);
  function view(api, minVW) {
    const { W, H } = api;
    const padH = coarse() ? 104 : 0;
    const s = Math.min((H - padH) / 600, W / minVW);
    const oy = H - padH - 600 * s;
    return { s, oy, padH, VW: W / s, top: -oy / s };
  }

  /* ================= Game 5: Zone Runner (3D dodge runner) ================= */
  const PALETTES = [
    { front: '#c9d8f5', top: '#EAF2FF', side: '#8FA3D9', glow: 'rgba(31,75,255,', edge: null },
    { front: '#1F4BFF', top: '#6b92ff', side: '#1636b8', glow: 'rgba(61,224,255,', edge: null },
    { front: '#12265E', top: '#3DE0FF', side: '#0B1A44', glow: 'rgba(198,255,61,', edge: '#3DE0FF' },
  ];
  const runner = {
    id: 'runner', name: 'Zone Runner', kind: 'Runner', unit: 'meters', short: ' m', lower: false, halves: true,
    how: ['You fly forward on your own.', 'Steer left and right around the blocks.', 'Grab drops for +25 m. Every zone runs faster.'],
    keys: 'Hold the left or right side · or ← →',
    start(api) {
      Object.assign(this, { api, px: 0, vx: 0, speed: 11, dist: 0, objs: [], nextRow: 0, zone: 1, t: 0, flash: 0, crashed: false, msg: { text: 'Zone 1', t: 1.4, color: C.ice } });
      for (let dz = 26; dz < 85; dz += 8) this.row(dz, true);
      api.score('0 m');
      api.loop((dt) => this.update(dt));
    },
    // 0 at the start, 1 after ~1,800 m: drives density, spacing and speed together
    diff() { return clamp(this.dist / 1800, 0, 1); },
    row(dz, early) {
      // Aim the row at where the player will be when it arrives, not where they are now,
      // so holding one direction forever just steers you into blocks.
      const cx = this.px + this.vx * (dz / this.speed);
      const n = Math.round(rand(1, 2) + this.diff() * 3.5);
      for (let i = 0; i < n; i++) {
        let x = cx + rand(-15, 15);
        if (early && Math.abs(x - cx) < 2.5) x += (x >= cx ? 1 : -1) * 3;
        this.objs.push({ kind: 'cube', x, dz: dz + rand(-1, 1), s: rand(0.9, 1.3) });
      }
      // a blocker right on the predicted path; more often as it gets harder
      if (!early && Math.random() < 0.35 + this.diff() * 0.45) this.objs.push({ kind: 'cube', x: cx + rand(-0.8, 0.8), dz: dz + rand(-1, 1), s: rand(0.95, 1.25) });
      if (Math.random() < 0.35) this.objs.push({ kind: 'gem', x: cx + rand(-7, 7), dz: dz + 2.5, spin: rand(0, 6) });
    },
    update(dt) {
      const inp = this.api.input;
      this.t += dt;
      const dir = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
      const maxV = 6 + this.speed * 0.2;
      if (dir) this.vx = clamp(this.vx + dir * maxV * 5 * dt, -maxV, maxV);
      else this.vx *= Math.pow(0.002, dt);
      this.px += this.vx * dt;
      const adv = this.speed * dt;
      this.dist += adv;
      for (const o of this.objs) o.dz -= adv;
      this.nextRow -= adv;
      if (this.nextRow <= 0) { this.row(85); this.nextRow = 7.5 - this.diff() * 4.8; }
      for (const o of this.objs) {
        if (o.dead) continue;
        if (o.kind === 'cube') {
          if (Math.abs(o.dz) < o.s / 2 + 0.3 && Math.abs(o.x - this.px) < o.s / 2 + 0.32) { this.crash(); return; }
        } else if (Math.abs(o.dz) < 0.8 && Math.abs(o.x - this.px) < 0.85) {
          o.dead = true; this.dist += 25; this.flash = 0.15;
          this.msg = { text: '+25 m', t: 0.9, color: C.volt };
        }
      }
      this.objs = this.objs.filter((o) => !o.dead && o.dz > -3);
      const z = 1 + Math.floor(this.dist / 500);
      if (z !== this.zone) { this.zone = z; this.msg = { text: `Zone ${z}`, t: 1.6, color: C.cyan }; }
      // gentle ramp: 11 → 44 over ~4,400 m
      this.speed = Math.min(44, 11 + this.dist * 0.0075);
      this.api.score(`${Math.floor(this.dist)} m`);
      this.draw(dt);
    },
    crash() {
      this.crashed = true; this.flash = 0.7;
      this.draw(0);
      this.api.end(Math.floor(this.dist), this.zone >= 3 ? 'Deep in the zone.' : 'Crashed.');
    },
    draw(dt) {
      const { ctx, W, H } = this.api;
      const pal = PALETTES[(this.zone - 1) % PALETTES.length];
      const camH = 1.35, F = Math.min(H * 0.95, W * 1.1), back = Math.max(2.2, (camH * F) / (H * 0.5)), hz = H * 0.32;
      const X = (xw, d) => W / 2 + ((xw - this.px) * F) / d;
      const Y = (yw, d) => hz + ((camH - yw) * F) / d;
      const sky = ctx.createLinearGradient(0, 0, 0, hz);
      sky.addColorStop(0, C.ink); sky.addColorStop(1, pal.glow + '0.3)');
      ctx.fillStyle = C.ink; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = sky; ctx.fillRect(0, 0, W, hz);
      const gr = ctx.createLinearGradient(0, hz, 0, H);
      gr.addColorStop(0, '#0d1f55'); gr.addColorStop(1, C.ink);
      ctx.fillStyle = gr; ctx.fillRect(0, hz, W, H - hz);
      ctx.fillStyle = pal.glow + '0.9)'; ctx.fillRect(0, hz - 1, W, 2);
      // ground grid
      ctx.strokeStyle = 'rgba(234,242,255,.08)'; ctx.lineWidth = 1;
      ctx.beginPath();
      const off = this.dist % 4;
      for (let k = 0; k < 24; k++) { const d = k * 4 - off + back; if (d < 0.6) continue; const y = Y(0, d); ctx.moveTo(0, y); ctx.lineTo(W, y); }
      const base = Math.round(this.px / 2) * 2;
      for (let i = -30; i <= 30; i++) { const xw = base + i * 2; ctx.moveTo(X(xw, 0.8), Y(0, 0.8)); ctx.lineTo(X(xw, 95), Y(0, 95)); }
      ctx.stroke();
      // objects far to near, ship drawn in depth order
      const list = this.objs.slice().sort((a, b) => b.dz - a.dz);
      let shipDrawn = false;
      const ship = () => {
        shipDrawn = true;
        const size = (0.45 * F) / back, sx = W / 2, sy = Y(0.42, back);
        ctx.fillStyle = 'rgba(0,0,0,.35)';
        ctx.beginPath(); ctx.ellipse(sx, Y(0, back), size * 0.5, size * 0.12, 0, 0, Math.PI * 2); ctx.fill();
        gem(ctx, sx, sy, size, { chev: true, glow: 22, rot: (-this.vx / (6 + this.speed * 0.2)) * 0.45 });
      };
      for (const o of list) {
        if (!shipDrawn && o.dz < 0) ship();
        const dm = o.dz + back;
        if (dm < 0.9) continue;
        ctx.globalAlpha = clamp((92 - dm) / 30, 0, 1);
        if (o.kind === 'cube') this.cube(ctx, o, back, X, Y, pal);
        else gem(ctx, X(o.x, dm), Y(0.55 + Math.sin(this.t * 3 + o.spin) * 0.08, dm), (0.55 * F) / dm, { glow: 12, chev: dm < 30 });
        ctx.globalAlpha = 1;
      }
      if (!shipDrawn) ship();
      // speed streaks
      ctx.strokeStyle = 'rgba(234,242,255,.12)'; ctx.lineWidth = 2;
      for (let i = 0; i < 6; i++) {
        const a = ((this.t * this.speed * 0.08 + i / 6) % 1);
        const side = i % 2 ? 1 : -1, x = W / 2 + side * (W * 0.2 + a * W * 0.35), y = hz + a * (H - hz);
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + side * 14 * a, y + 30 * a); ctx.stroke();
      }
      if (this.t < 3) tracked(ctx, '◀ Hold a side to steer ▶', W / 2, H - 26, 11, C.ice, 'center', clamp(3 - this.t, 0, 1));
      if (this.msg && this.msg.t > 0) { this.msg.t -= dt; centerText(ctx, this.msg.text.toUpperCase(), W / 2, hz * 0.55, fd(46), this.msg.color, clamp(this.msg.t * 1.5, 0, 1)); }
      if (this.flash > 0) { this.flash -= dt; ctx.fillStyle = `rgba(234,242,255,${this.flash * 0.5})`; ctx.fillRect(0, 0, W, H); }
      if (this.crashed) centerText(ctx, 'CRASHED', W / 2, H * 0.5, fd(64), C.ink);
    },
    cube(ctx, o, back, X, Y, pal) {
      const h = o.s, xl = o.x - o.s / 2, xr = o.x + o.s / 2;
      const d1 = Math.max(0.6, o.dz + back - o.s / 2), d2 = o.dz + back + o.s / 2;
      const poly = (pts, fill) => {
        ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath();
        ctx.fillStyle = fill; ctx.fill();
        if (pal.edge) { ctx.strokeStyle = pal.edge; ctx.lineWidth = 1.5; ctx.stroke(); }
      };
      if (xr < this.px) poly([[X(xr, d1), Y(0, d1)], [X(xr, d1), Y(h, d1)], [X(xr, d2), Y(h, d2)], [X(xr, d2), Y(0, d2)]], pal.side);
      if (xl > this.px) poly([[X(xl, d1), Y(0, d1)], [X(xl, d1), Y(h, d1)], [X(xl, d2), Y(h, d2)], [X(xl, d2), Y(0, d2)]], pal.side);
      poly([[X(xl, d1), Y(h, d1)], [X(xr, d1), Y(h, d1)], [X(xr, d2), Y(h, d2)], [X(xl, d2), Y(h, d2)]], pal.top);
      poly([[X(xl, d1), Y(h, d1)], [X(xr, d1), Y(h, d1)], [X(xr, d1), Y(0, d1)], [X(xl, d1), Y(0, d1)]], pal.front);
    },
  };

  /* ================= Game 6: Slump Street (side-scrolling horde fighter) ================= */
  const fb = (px, w = 500) => `${w} ${px}px "Inter", system-ui, sans-serif`;
  function wrapText(ctx, text, x, y, maxW, lineH, font, color) {
    ctx.save(); ctx.font = font; ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const words = text.split(' '); let line = '', yy = y;
    for (const w of words) {
      const test = line ? `${line} ${w}` : w;
      if (ctx.measureText(test).width > maxW && line) { ctx.fillText(line, x, yy); line = w; yy += lineH; } else line = test;
    }
    if (line) ctx.fillText(line, x, yy);
    ctx.restore();
    return yy;
  }
  const BOOSTS = [
    { id: 'rate', name: 'Quick Fire', desc: 'Fire 25% faster.', max: 4 },
    { id: 'pierce', name: 'Pierce', desc: 'Shots pass through one more Slump.', max: 3 },
    { id: 'power', name: 'Heavy Drops', desc: 'Every shot hits harder.', max: 3 },
    { id: 'tank', name: 'Bigger Tank', desc: '+25 max drive and a full refill.', max: 3 },
    { id: 'feet', name: 'Quick Feet', desc: 'Move 15% faster.', max: 3 },
    { id: 'double', name: 'Double Jump', desc: 'Jump again in midair.', max: 1 },
    { id: 'magnet', name: 'Magnet', desc: 'More Mode drops, pulled your way.', max: 2 },
    { id: 'shield', name: 'Shield', desc: 'Block one hit every wave.', max: 1 },
    { id: 'charge', name: 'Fast Charge', desc: 'Mode meter fills 40% faster.', max: 2 },
  ];

  const street = {
    id: 'street', name: 'Slump Street', kind: 'Brawler', unit: 'slumps cleared', short: '', lower: false,
    pad: ['left', 'right', 'jump', 'fire', 'special'],
    keymap: { ArrowLeft: 'left', a: 'left', ArrowRight: 'right', d: 'right', ArrowUp: 'jump', w: 'jump', z: 'jump', k: 'jump', ' ': 'fire', x: 'fire', j: 'fire', e: 'special', q: 'special', Shift: 'special' },
    how: ['Hold the street against waves of Slumps from both sides.', 'Grab the Volt chevrons they drop. Five earns a boost after the wave. So does beating a Big Crash.', 'Fill the Mode meter, then hit Mode (E) to blast the street clear.'],
    keys: '← → move · ↑ jump · Space fire · E Mode blast',
    start(api) {
      const WW = 2400, G = 520;
      Object.assign(this, {
        api, WW, G, VW: 800, cam: WW / 2 - 400, state: 'fight',
        hero: { x: WW / 2, y: G, vx: 0, vy: 0, kx: 0, face: 1, hp: 100, inv: 0, ground: true, jumps: 0 },
        maxHp: 100, ups: Object.fromEntries(BOOSTS.map((b) => [b.id, 0])), shieldUp: false,
        shots: [], foes: [], puffs: [], loot: [], parts: [], rings: [],
        wave: 0, toSpawn: 0, spawnT: 0, clearT: 0, rapid: 0, fireT: 0, kills: 0, meter: 0, chips: 0, bought: 0, earned: false,
        t: 0, banner: null, shake: 0, prev: {}, moving: false, choices: [], sel: 0, pickT: 0, cards: [],
      });
      this.city = this.makeCity();
      this.nextWave();
      api.score('0');
      api.loop((dt) => this.update(dt));
    },
    makeCity() {
      const far = [], near = [];
      for (let x = 0; x < 2400;) { const w = rand(80, 160); far.push({ x, w, h: rand(150, 310) }); x += w + rand(6, 20); }
      for (let x = 0; x < 2400;) { const w = rand(100, 200); near.push({ x, w, h: rand(90, 210), seed: Math.floor(rand(0, 99)) }); x += w + rand(30, 80); }
      return { far, near };
    },
    nextWave() {
      this.wave++;
      this.boss = this.wave % 5 === 0;
      this.toSpawn = this.boss ? 3 + this.wave : 4 + this.wave * 3;
      this.spawnT = 1.4;
      this.bossSpawned = false;
      this.shieldUp = this.ups.shield > 0;
      if (this.wave > 1) this.hero.hp = Math.min(this.maxHp, this.hero.hp + 15);
      this.banner = this.boss ? { text: `Wave ${this.wave} · Big Crash`, t: 2.2, color: C.volt } : { text: `Wave ${this.wave}`, t: 1.8, color: C.ice };
    },
    edge(k) { return this.api.input[k] && !this.prev[k]; },
    // each boost bought with chevrons costs more than the last: 5, 10, 15, 20…
    boostCost() { return 5 + 5 * this.bought; },
    spawnFoe() {
      const side = Math.random() < 0.5 ? -1 : 1;
      const x = clamp(side < 0 ? this.cam - 80 : this.cam + this.VW + 80, -80, this.WW + 80);
      const r = Math.random();
      let f;
      if (this.wave >= 3 && r < 0.12 + this.wave * 0.02) f = { type: 'crash', w: 72, h: 88, hp: 8, sp: 42 + this.wave * 3, dmg: 30 };
      else if (this.wave >= 2 && r < 0.42) f = { type: 'zz', w: 56, h: 36, hp: 1, sp: 95 + this.wave * 4, dmg: 16, y0: this.G - rand(70, 140) };
      else f = { type: 'slump', w: 48, h: 58, hp: 3, sp: rand(55, 80) + this.wave * 5, dmg: 18 };
      Object.assign(f, { x, y: f.y0 || this.G, face: -side, flash: 0, ph: rand(0, 6), kb: 0, max: f.hp });
      this.foes.push(f);
    },
    spawnBoss() {
      const side = this.hero.x < this.WW / 2 ? 1 : -1;
      const hp = 50 + this.wave * 6;
      this.foes.push({ type: 'boss', w: 120, h: 140, hp, max: hp, sp: 36, dmg: 32, x: clamp(side > 0 ? this.cam + this.VW + 120 : this.cam - 120, -120, this.WW + 120), y: this.G, face: -side, flash: 0, ph: 0, kb: 0, puffT: 2.5 });
      this.bossSpawned = true;
    },
    openPick() {
      const pool = BOOSTS.filter((b) => this.ups[b.id] < b.max);
      this.choices = [];
      while (this.choices.length < 3 && pool.length) this.choices.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
      if (!this.choices.length) { this.nextWave(); return; }
      this.state = 'pick'; this.sel = 1 % this.choices.length; this.pickT = 0.6;
    },
    choose(i) {
      const b = this.choices[i];
      if (!b) return;
      this.ups[b.id]++;
      if (b.id === 'tank') { this.maxHp += 25; this.hero.hp = this.maxHp; }
      this.state = 'fight';
      this.nextWave();
      this.banner = { text: `${b.name}!`, t: 1.4, color: C.cyan };
    },
    hurt(dmg, dir) {
      const h = this.hero;
      if (h.inv > 0) return;
      if (this.shieldUp) { this.shieldUp = false; h.inv = 0.8; this.rings.push({ x: h.x, y: h.y - 30, r: 30, grow: 260, life: 0.4, color: '61,224,255' }); return; }
      h.hp -= dmg; h.inv = 0.8; h.kx = dir * 420; h.vy = Math.min(h.vy, -320); h.ground = false; this.shake = 0.25;
    },
    hitFoe(f, dmg, dir) {
      f.hp -= dmg; f.flash = 0.08; f.kb = dir * (f.type === 'boss' ? 40 : 170);
      if (f.hp > 0) return;
      f.dead = true;
      const big = f.type === 'boss';
      this.kills += big ? 10 : 1;
      this.meter = Math.min(1, this.meter + (big ? 0.5 : f.type === 'crash' ? 0.25 : f.type === 'zz' ? 0.08 : 0.1) * (1 + 0.4 * this.ups.charge));
      this.api.score(String(this.kills));
      burst(this.parts, f.x, f.y - f.h / 2, big || f.type === 'crash' ? C.volt : C.ice, big ? 40 : f.type === 'crash' ? 22 : 12);
      // Volt chevrons build toward a boost; Mode drops give triple shot and a refill
      const chipChance = f.type === "crash" ? 0.5 : f.type === "zz" ? 0.08 : 0.1;
      const lootChance = 0.08 + 0.06 * this.ups.magnet;
      if (big) {
        for (let i = -1; i <= 1; i++) this.loot.push({ type: 'mode', x: f.x + i * 60, y: this.G, t: 0 });
        this.earned = true;
        this.banner = { text: 'Crash down! Boost earned', t: 2, color: C.volt };
      } else {
        if (Math.random() < chipChance) this.loot.push({ type: 'chip', x: f.x, y: this.G, t: 0 });
        else if (Math.random() < lootChance) this.loot.push({ type: 'mode', x: f.x, y: this.G, t: 0 });
      }
    },
    blast() {
      const h = this.hero;
      this.meter = 0;
      this.rings.push({ x: h.x, y: h.y - 30, r: 20, grow: 1400, life: 0.7, color: '198,255,61', w: 8 });
      this.shake = 0.4;
      this.puffs = [];
      for (const f of this.foes) {
        if (f.dead || f.x < this.cam - 40 || f.x > this.cam + this.VW + 40) continue;
        this.hitFoe(f, f.type === 'boss' ? 14 : 99, Math.sign(f.x - h.x) || 1);
      }
      this.banner = { text: 'Mode blast!', t: 1.4, color: C.volt };
    },
    update(dt) {
      this.VW = view(this.api, 560).VW;
      const inp = this.api.input, h = this.hero;
      this.t += dt;
      if (this.state === 'pick') {
        this.pickT -= dt;
        if (this.pickT <= 0) {
          if (this.edge('left')) this.sel = (this.sel + this.choices.length - 1) % this.choices.length;
          if (this.edge('right')) this.sel = (this.sel + 1) % this.choices.length;
          if (this.edge('fire') || this.edge('jump')) this.choose(this.sel);
        }
        this.prev = { ...inp };
        this.draw(dt);
        return;
      }
      const dir = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
      this.moving = !!dir;
      h.vx = dir * 290 * (1 + 0.15 * this.ups.feet);
      if (dir) h.face = dir;
      h.kx *= Math.pow(0.02, dt);
      if (this.edge('jump') && (h.ground || h.jumps > 0)) {
        if (!h.ground) { h.jumps--; burst(this.parts, h.x, h.y, C.cyan, 6); }
        h.vy = -720; h.ground = false;
      }
      if (this.edge('special') && this.meter >= 1) this.blast();
      this.prev = { ...inp };
      h.vy += 2000 * dt; h.y += h.vy * dt; h.x += (h.vx + h.kx) * dt;
      if (h.y >= this.G) { h.y = this.G; h.vy = 0; h.ground = true; h.jumps = this.ups.double; }
      h.x = clamp(h.x, 24, this.WW - 24);
      h.inv = Math.max(0, h.inv - dt);
      this.rapid = Math.max(0, this.rapid - dt);

      this.fireT -= dt;
      if (inp.fire && this.fireT <= 0) {
        const y = h.y - 40, x = h.x + h.face * 26;
        (this.rapid > 0 ? [-150, 0, 150] : [0]).forEach((vy) => this.shots.push({ x, y, vx: h.face * 860, vy, life: 0.85, pierce: this.ups.pierce, hit: new Set() }));
        this.fireT = 0.2 * Math.pow(0.75, this.ups.rate) * (this.rapid > 0 ? 0.6 : 1);
      }
      for (const b of this.shots) { b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt; }

      // waves
      if (this.boss && !this.bossSpawned && this.toSpawn <= this.wave) { this.spawnBoss(); }
      if (this.toSpawn > 0) {
        this.spawnT -= dt;
        if (this.spawnT <= 0) { this.spawnFoe(); this.toSpawn--; this.spawnT = Math.max(0.35, 1.4 - this.wave * 0.1) * rand(0.7, 1.2); }
      } else if (!this.foes.length && (!this.boss || this.bossSpawned)) {
        if (this.clearT <= 0) { this.clearT = 1.3; this.banner = { text: `Wave ${this.wave} clear`, t: 1.4, color: C.volt }; }
        this.clearT -= dt;
        if (this.clearT <= 0) {
          this.clearT = 0;
          if (this.earned || this.chips >= this.boostCost()) {
            if (this.earned) this.earned = false; else { this.chips -= this.boostCost(); this.bought++; }
            this.openPick();
          } else this.nextWave();
        }
      }

      const dmg = 1 + this.ups.power;
      for (const f of this.foes) {
        f.flash = Math.max(0, f.flash - dt);
        const d = Math.sign(h.x - f.x) || 1;
        f.face = d;
        if (f.type === 'boss') {
          const dist = Math.abs(h.x - f.x);
          f.x += (d * (dist > 140 ? f.sp : f.sp * 0.4) + f.kb) * dt;
          f.puffT -= dt;
          if (f.puffT <= 0 && f.x > this.cam - 40 && f.x < this.cam + this.VW + 40) {
            f.puffT = Math.max(1.4, 2.8 - this.wave * 0.05);
            this.puffs.push({ x: f.x + d * 60, y: this.G, vx: d * 270, w: 46, h: 30, life: 6 });
          }
        } else {
          f.x += (d * f.sp + f.kb) * dt;
          if (f.type === 'zz') {
            // drift high, then swoop down to chest height when close
            f.base = f.base || f.y0;
            const goal = Math.abs(h.x - f.x) < 220 ? this.G - 34 : f.base;
            f.y0 += (goal - f.y0) * Math.min(1, dt * 1.6);
            f.y = f.y0 + Math.sin(this.t * 3 + f.ph) * 14;
          }
        }
        f.kb *= Math.pow(0.01, dt);
        for (const b of this.shots) {
          if (b.life <= 0 || f.dead || b.hit.has(f)) continue;
          if (Math.abs(b.x - f.x) < f.w / 2 + 6 && b.y > f.y - f.h - 6 && b.y < f.y + 6) {
            b.hit.add(f);
            if (b.pierce > 0) b.pierce--; else b.life = 0;
            burst(this.parts, b.x, b.y, C.cyan, 4);
            this.hitFoe(f, dmg, Math.sign(b.vx));
          }
        }
        if (!f.dead && Math.abs(f.x - h.x) < (f.w + 30) / 2 && h.y > f.y - f.h && h.y - 54 < f.y) this.hurt(f.dmg, -d);
      }
      this.foes = this.foes.filter((f) => !f.dead);
      for (const p of this.puffs) {
        p.x += p.vx * dt; p.life -= dt;
        for (const b of this.shots) if (b.life > 0 && Math.abs(b.x - p.x) < p.w / 2 && Math.abs(b.y - (p.y - p.h / 2)) < p.h) { b.life = 0; p.life = 0; burst(this.parts, p.x, p.y - 14, C.muted, 6); }
        if (p.life > 0 && Math.abs(p.x - h.x) < p.w / 2 + 12 && h.y > p.y - p.h + 4) { p.life = 0; this.hurt(18, Math.sign(p.vx)); }
      }
      this.puffs = this.puffs.filter((p) => p.life > 0);
      this.shots = this.shots.filter((b) => b.life > 0);
      const pull = this.ups.magnet;
      for (const l of this.loot) {
        l.t += dt;
        if (pull && Math.abs(l.x - h.x) < 180 + pull * 120) l.x += Math.sign(h.x - l.x) * (200 + pull * 120) * dt;
        if (!l.got && Math.abs(l.x - h.x) < 34 && h.y > this.G - 50) {
          l.got = true;
          if (l.type === 'chip') {
            this.chips++;
            const cost = this.boostCost();
            this.banner = this.chips === cost ? { text: "Boost ready · clear the wave", t: 1.8, color: C.volt } : { text: `Chevron ${this.chips}/${cost}`, t: 0.9, color: C.cyan };
            burst(this.parts, l.x, l.y - 16, C.volt, 10);
          } else {
            this.rapid = 7; h.hp = Math.min(this.maxHp, h.hp + 25);
            this.banner = { text: 'Full drive!', t: 1.3, color: C.volt };
            burst(this.parts, l.x, l.y - 20, C.volt, 16);
          }
        }
      }
      this.loot = this.loot.filter((l) => !l.got && l.t < (l.type === 'chip' ? 7 : 9));

      const target = this.WW > this.VW ? clamp(h.x - this.VW / 2, 0, this.WW - this.VW) : (this.WW - this.VW) / 2;
      this.cam += (target - this.cam) * Math.min(1, dt * 8);
      this.draw(dt);
      if (h.hp <= 0) { h.hp = 0; this.api.end(this.kills, `Slumped on wave ${this.wave}.`); }
    },
    down(e, p) {
      if (this.state !== 'pick' || this.pickT > 0) return;
      const v = view(this.api, 560), lx = p.x / v.s, ly = (p.y - v.oy) / v.s;
      this.cards.forEach((c, i) => { if (lx >= c.x && lx <= c.x + c.w && ly >= c.y && ly <= c.y + c.h) this.choose(i); });
    },
    key(k, down) {
      if (down && this.state === 'pick' && this.pickT <= 0 && ['1', '2', '3'].includes(k)) this.choose(Number(k) - 1);
    },
    draw(dt) {
      const { ctx, W, H } = this.api;
      const v = view(this.api, 560), s = v.s, VW = v.VW, G = this.G, h = this.hero;
      ctx.save();
      ctx.fillStyle = C.ink; ctx.fillRect(0, 0, W, H);
      if (v.padH) { ctx.fillStyle = '#0B1A44'; ctx.fillRect(0, H - v.padH, W, v.padH); }
      ctx.translate(0, v.oy);
      ctx.scale(s, s);
      if (this.shake > 0) { this.shake -= dt; ctx.translate(rand(-5, 5), rand(-4, 4)); }
      const sky = ctx.createLinearGradient(0, 0, 0, 600);
      const bossOn = this.foes.some((f) => f.type === 'boss');
      sky.addColorStop(0, C.ink); sky.addColorStop(0.8, bossOn ? '#2a1f6a' : '#10267a'); sky.addColorStop(1, C.ink);
      ctx.fillStyle = sky; ctx.fillRect(-10, v.top - 10, VW + 20, 620 - v.top);
      ctx.save(); ctx.translate(VW * 0.78 - this.cam * 0.05, 140); ctx.rotate(Math.PI / 4);
      ctx.strokeStyle = 'rgba(198,255,61,.2)'; ctx.lineWidth = 4; rr(ctx, -64, -64, 128, 128, 30); ctx.stroke(); ctx.restore();
      ctx.fillStyle = '#0B1A44';
      for (const b of this.city.far) { const x = b.x - this.cam * 0.35; if (x > VW || x + b.w < 0) continue; ctx.fillRect(x, G - b.h, b.w, b.h); }
      for (const b of this.city.near) {
        const x = b.x - this.cam * 0.6; if (x > VW || x + b.w < 0) continue;
        ctx.fillStyle = '#12265E'; ctx.fillRect(x, G - b.h, b.w, b.h);
        ctx.fillStyle = 'rgba(61,224,255,.35)';
        let j = 0;
        for (let wy = G - b.h + 14; wy < G - 24; wy += 22, j++) for (let i = 0, wx = x + 10; wx < x + b.w - 14; wx += 20, i++) if ((i * 7 + j * 13 + b.seed) % 5 < 2) ctx.fillRect(wx, wy, 8, 10);
      }
      ctx.fillStyle = '#0B1A44'; ctx.fillRect(-10, G, VW + 20, 100);
      ctx.fillStyle = 'rgba(234,242,255,.25)'; ctx.fillRect(-10, G, VW + 20, 3);
      ctx.fillStyle = 'rgba(234,242,255,.12)';
      for (let x = -(this.cam % 80); x < VW; x += 80) ctx.fillRect(x, G + 46, 40, 4);
      for (let lx = Math.floor(this.cam / 300) * 300; lx < this.cam + VW + 300; lx += 300) {
        const x = lx - this.cam;
        const glow = ctx.createRadialGradient(x + 22, G - 160, 4, x + 22, G - 160, 130);
        glow.addColorStop(0, 'rgba(61,224,255,.22)'); glow.addColorStop(1, 'rgba(61,224,255,0)');
        ctx.fillStyle = glow; ctx.fillRect(x - 110, G - 290, 260, 300);
        ctx.fillStyle = '#1a3170'; ctx.fillRect(x - 3, G - 170, 6, 170); ctx.fillRect(x - 3, G - 170, 30, 6);
        ctx.fillStyle = C.cyan; ctx.fillRect(x + 16, G - 165, 12, 4);
      }
      ctx.save();
      ctx.translate(-this.cam, 0);
      for (const l of this.loot) {
        const fade = l.t > (l.type === 'chip' ? 5 : 7) && Math.floor(l.t * 8) % 2 ? 0.35 : 1; // blink before vanishing
        ctx.globalAlpha = fade;
        if (l.type === 'chip') {
          const y = l.y - 20 - Math.sin(l.t * 5) * 5;
          ctx.save(); ctx.shadowColor = 'rgba(198,255,61,.9)'; ctx.shadowBlur = 16;
          ctx.strokeStyle = C.volt; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
          for (const dy of [0, 11]) { ctx.beginPath(); ctx.moveTo(l.x - 13, y + dy); ctx.lineTo(l.x, y - 11 + dy); ctx.lineTo(l.x + 13, y + dy); ctx.stroke(); }
          ctx.restore();
        } else gem(ctx, l.x, l.y - 22 - Math.sin(l.t * 4) * 5, 22, { chev: true, glow: 20 });
        ctx.globalAlpha = 1;
      }
      for (const p of this.puffs) drawZz(ctx, p.x, p.y - p.h / 2 - Math.abs(Math.sin(this.t * 10)) * 4, p.w, p.h, this.t);
      for (const f of this.foes) {
        if (f.type === 'zz') drawZz(ctx, f.x, f.y - f.h / 2, f.w, f.h, this.t + f.ph, f.flash);
        else drawSlump(ctx, f.x, f.y, f.w, f.h, { t: this.t + f.ph, face: f.face, flash: f.flash, big: f.type !== 'slump' });
        if (f.type === 'crash' && f.hp < f.max) { ctx.fillStyle = 'rgba(5,16,43,.6)'; ctx.fillRect(f.x - 24, f.y - f.h - 30, 48, 5); ctx.fillStyle = C.ice; ctx.fillRect(f.x - 24, f.y - f.h - 30, 48 * (f.hp / f.max), 5); }
      }
      if (this.shieldUp) { ctx.strokeStyle = 'rgba(61,224,255,.55)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(h.x, h.y - 30, 40 + Math.sin(this.t * 4) * 2, 0, Math.PI * 2); ctx.stroke(); }
      if (!(h.inv > 0 && Math.floor(this.t * 20) % 2)) drawHero(ctx, h.x, h.y, 58, { face: h.face, t: this.t, run: this.moving, air: !h.ground });
      for (const b of this.shots) {
        if (this.rapid > 0) { ctx.fillStyle = C.volt; ctx.beginPath(); ctx.arc(b.x, b.y, 5, 0, Math.PI * 2); ctx.fill(); }
        else gem(ctx, b.x, b.y, 12 + this.ups.power * 2, { glow: 10 });
      }
      for (const r of this.rings) {
        r.life -= dt; r.r += r.grow * dt;
        ctx.strokeStyle = `rgba(${r.color},${clamp(r.life * 2, 0, 1)})`; ctx.lineWidth = r.w || 3;
        ctx.beginPath(); ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2); ctx.stroke();
      }
      this.rings = this.rings.filter((r) => r.life > 0);
      this.parts = drawParts(ctx, this.parts, dt);
      ctx.restore();

      // HUD
      const barW = Math.min(260, 170 * (this.maxHp / 100));
      tracked(ctx, 'Drive', 16, v.top + 26, 10, C.muted, 'left');
      ctx.fillStyle = C.ink3; rr(ctx, 76, v.top + 19, barW, 14, 7); ctx.fill();
      const low = h.hp < 30 && Math.floor(this.t * 6) % 2;
      ctx.fillStyle = low ? C.ice : h.hp > this.maxHp / 2 ? C.volt : C.cyan;
      rr(ctx, 76, v.top + 19, Math.max(10, barW * (h.hp / this.maxHp)), 14, 7); ctx.fill();
      tracked(ctx, 'Mode', 16, v.top + 50, 10, C.muted, 'left');
      ctx.fillStyle = C.ink3; rr(ctx, 76, v.top + 44, 130, 12, 6); ctx.fill();
      const ready = this.meter >= 1;
      ctx.fillStyle = ready ? (Math.floor(this.t * 5) % 2 ? C.volt : C.ice) : C.blue;
      rr(ctx, 76, v.top + 44, Math.max(8, 130 * this.meter), 12, 6); ctx.fill();
      if (ready) tracked(ctx, 'Ready · E', 216, v.top + 50, 10, C.volt, 'left');
      // Boost progress: chevrons collected toward the next boost's price
      const cost = this.boostCost(), boostReady = this.chips >= cost || this.earned;
      tracked(ctx, 'Boost', 16, v.top + 74, 10, C.muted, 'left');
      ctx.fillStyle = C.ink3; rr(ctx, 76, v.top + 68, 130, 12, 6); ctx.fill();
      ctx.fillStyle = boostReady ? C.volt : C.cyan;
      rr(ctx, 76, v.top + 68, Math.max(8, 130 * Math.min(1, boostReady ? 1 : this.chips / cost)), 12, 6); ctx.fill();
      tracked(ctx, boostReady ? 'Ready · after wave' : `${this.chips}/${cost}`, 216, v.top + 75, 10, boostReady ? C.volt : C.ice, 'left');
      tracked(ctx, `Wave ${this.wave}`, VW - 16, v.top + 26, 11, C.ice, 'right');
      if (this.rapid > 0) tracked(ctx, `Triple shot ${Math.ceil(this.rapid)}`, VW - 16, v.top + 50, 10, C.volt, 'right');
      const boss = this.foes.find((f) => f.type === 'boss');
      if (boss) {
        const bw = Math.min(360, VW - 60), bx = (VW - bw) / 2, by = v.top + 84;
        tracked(ctx, 'Big Crash', VW / 2, by - 12, 10, C.ice);
        ctx.fillStyle = C.ink3; rr(ctx, bx, by, bw, 12, 6); ctx.fill();
        ctx.fillStyle = '#8FA3D9'; rr(ctx, bx, by, Math.max(8, bw * (boss.hp / boss.max)), 12, 6); ctx.fill();
      }
      if (this.banner && this.banner.t > 0) { this.banner.t -= dt; centerText(ctx, this.banner.text.toUpperCase(), VW / 2, 200, fd(50), this.banner.color, clamp(this.banner.t * 1.5, 0, 1)); }
      if (this.wave === 1 && this.t < 4) tracked(ctx, 'Move · jump · fire', VW / 2, 246, 11, C.ice, 'center', clamp(4 - this.t, 0, 1));
      if (this.state === 'pick') this.drawPick(ctx, v);
      ctx.restore();
    },
    drawPick(ctx, v) {
      const VW = v.VW;
      ctx.fillStyle = 'rgba(5,16,43,.78)'; ctx.fillRect(-10, v.top - 10, VW + 20, 800);
      centerText(ctx, 'PICK A BOOST', VW / 2, 120, fd(48), C.volt);
      const n = this.choices.length, gap = 14, cw = Math.min(176, (VW - 32 - (n - 1) * gap) / n), ch = 210;
      const x0 = (VW - (n * cw + (n - 1) * gap)) / 2, y0 = 165;
      this.cards = [];
      this.choices.forEach((b, i) => {
        const x = x0 + i * (cw + gap), sel = i === this.sel;
        ctx.fillStyle = sel ? C.ink3 : C.ink2; rr(ctx, x, y0, cw, ch, 16); ctx.fill();
        ctx.lineWidth = sel ? 3 : 1.5; ctx.strokeStyle = sel ? C.volt : 'rgba(234,242,255,.22)'; rr(ctx, x, y0, cw, ch, 16); ctx.stroke();
        tracked(ctx, String(i + 1), x + 16, y0 + 22, 10, C.muted, 'left');
        if (this.ups[b.id]) tracked(ctx, `Lv ${this.ups[b.id] + 1}`, x + cw - 14, y0 + 22, 10, C.cyan, 'right');
        gem(ctx, x + cw / 2, y0 + 62, 30, { chev: true, glow: sel ? 18 : 0 });
        const ny = wrapText(ctx, b.name.toUpperCase(), x + cw / 2, y0 + 108, cw - 20, 26, fd(26), '#fff');
        wrapText(ctx, b.desc, x + cw / 2, ny + 30, cw - 24, 18, fb(13), C.ice);
        this.cards.push({ x, y: y0, w: cw, h: ch });
      });
      tracked(ctx, '← → choose · Fire to pick · or tap a card', VW / 2, y0 + ch + 32, 10, C.muted);
    },
  };

  /* ================= Game 7: Higher Mode (endless bounce climber) ================= */
  const jumper = {
    id: 'jumper', name: 'Higher Mode', kind: 'Jumper', unit: 'meters up', short: ' m', lower: false, halves: true,
    how: ['You bounce on your own.', 'Steer left and right onto the next ledge. The edges wrap around.', 'Volt chevrons launch you. Zz clouds crumble. Stomp floating Slumps.'],
    keys: 'Hold the left or right side · or ← →',
    start(api) {
      const s = api.H / 600;
      this.PW = Math.min(api.W / s, 440);
      Object.assign(this, {
        api, hero: { x: this.PW / 2, y: 540, vx: 0, vy: -820, face: 1, squash: 0 },
        plats: [{ x: this.PW / 2, y: 560, w: 96, type: 'norm' }], foes: [], parts: [],
        camY: 0, top: 560, best: 0, t: 0, msg: null, dead: false,
      });
      this.fill();
      api.score('0 m');
      api.loop((dt) => this.update(dt));
    },
    fill() {
      while (this.top > this.camY - 320) {
        const height = (560 - this.top) / 10;
        const gap = rand(58, 74 + Math.min(100, height * 0.12));
        this.top -= gap;
        const w = Math.max(58, 86 - height * 0.02);
        const moving = height > 120 && Math.random() < Math.min(0.35, height / 2000);
        const p = { x: rand(w / 2 + 6, this.PW - w / 2 - 6), y: this.top, w, type: moving ? 'move' : 'norm', vx: moving ? rand(50, 90 + height * 0.05) * (Math.random() < 0.5 ? -1 : 1) : 0 };
        if (height > 20 && Math.random() < 0.08) p.spring = true;
        this.plats.push(p);
        if (height > 50 && Math.random() < 0.22) this.plats.push({ x: rand(40, this.PW - 40), y: this.top + gap / 2, w: 72, type: 'zz' });
        if (height > 220 && Math.random() < 0.06) { const x0 = rand(90, this.PW - 90); this.foes.push({ x: x0, x0, y: this.top - 80, ph: rand(0, 6) }); }
      }
    },
    update(dt) {
      const inp = this.api.input, h = this.hero;
      this.t += dt;
      const dir = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
      h.vx += (dir * 380 - h.vx) * Math.min(1, dt * 9);
      if (dir) h.face = dir;
      h.x += h.vx * dt;
      if (h.x < -18) h.x += this.PW + 36;
      if (h.x > this.PW + 18) h.x -= this.PW + 36;
      const prevB = h.y;
      h.vy += 1500 * dt; h.y += h.vy * dt;
      h.squash = Math.max(0, h.squash - dt * 4);
      for (const p of this.plats) {
        if (p.type === 'move') {
          p.x += p.vx * dt;
          if (p.x < p.w / 2 || p.x > this.PW - p.w / 2) { p.vx *= -1; p.x = clamp(p.x, p.w / 2, this.PW - p.w / 2); }
        }
        if (p.fall != null) { p.fall += 900 * dt; p.y += p.fall * dt; continue; }
        if (!this.dead && h.vy > 0 && prevB <= p.y && h.y >= p.y && Math.abs(h.x - p.x) < p.w / 2 + 12) {
          if (p.type === 'zz') { p.fall = 60; burst(this.parts, p.x, p.y, C.muted, 8); continue; }
          h.y = p.y; h.vy = p.spring ? -1350 : -820; h.squash = 1;
          if (p.spring) { this.msg = { text: 'Lift off!', t: 1, color: C.volt }; burst(this.parts, p.x, p.y, C.volt, 14); }
        }
      }
      for (const f of this.foes) {
        if (f.dead) { f.y += 600 * dt; continue; }
        f.x = f.x0 + Math.sin(this.t * 1.4 + f.ph) * 80;
        if (!this.dead && Math.abs(f.x - h.x) < 34 && h.y > f.y - 46 && h.y - 40 < f.y) {
          if (h.vy > 0 && prevB <= f.y - 26) {
            f.dead = true; h.vy = -950; burst(this.parts, f.x, f.y - 20, C.cyan, 14);
            this.msg = { text: 'Stomped.', t: 0.9, color: C.cyan };
          } else {
            this.dead = true; h.vy = Math.max(h.vy, 150);
            this.msg = { text: 'Slumped.', t: 2, color: C.ice };
          }
        }
      }
      if (h.y < this.camY + 240) this.camY = h.y - 240;
      this.best = Math.max(this.best, Math.floor((560 - h.y) / 10));
      this.api.score(`${this.best} m`);
      this.fill();
      this.plats = this.plats.filter((p) => p.y < this.camY + 700);
      this.foes = this.foes.filter((f) => f.y < this.camY + 700);
      this.draw(dt);
      if (h.y - 60 > this.camY + 600) this.api.end(this.best, this.dead ? 'Slumped.' : this.best >= 400 ? 'High mode.' : 'Fell.');
    },
    draw(dt) {
      const { ctx, W, H } = this.api;
      const s = H / 600, VW = W / s, ox = (VW - this.PW) / 2, h = this.hero;
      ctx.save();
      ctx.scale(s, s);
      const lift = clamp(this.best / 900, 0, 1);
      ctx.fillStyle = C.ink; ctx.fillRect(0, 0, VW, 600);
      const g = ctx.createLinearGradient(0, 0, 0, 600);
      g.addColorStop(0, `rgba(31,75,255,${0.08 + lift * 0.3})`); g.addColorStop(1, 'rgba(5,16,43,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, VW, 600);
      for (let i = 0; i < 46; i++) {
        const x = (i * 97.3) % VW, y = ((i * 173 - this.camY * 0.2) % 600 + 600) % 600;
        ctx.fillStyle = `rgba(234,242,255,${0.12 + (i % 4) * 0.06 + lift * 0.2})`;
        ctx.fillRect(x, y, i % 5 ? 2 : 3, i % 5 ? 2 : 3);
      }
      if (ox > 0) {
        ctx.fillStyle = 'rgba(5,16,43,.65)'; ctx.fillRect(0, 0, ox, 600); ctx.fillRect(ox + this.PW, 0, ox + 2, 600);
        ctx.fillStyle = 'rgba(234,242,255,.08)'; ctx.fillRect(ox - 1, 0, 1, 600); ctx.fillRect(ox + this.PW, 0, 1, 600);
      }
      ctx.save();
      ctx.beginPath(); ctx.rect(ox, 0, this.PW, 600); ctx.clip();
      ctx.translate(ox, -this.camY);
      // height markers every 100 m
      const mTop = Math.floor((560 - this.camY) / 1000) * 100 + 100;
      for (let m = mTop; m > mTop - 300; m -= 100) {
        if (m <= 0) continue;
        const y = 560 - m * 10;
        ctx.fillStyle = 'rgba(198,255,61,.25)';
        for (let x = 0; x < this.PW; x += 16) ctx.fillRect(x, y, 8, 2);
        tracked(ctx, `${m} m`, 8, y - 10, 10, C.volt, 'left', 0.7);
      }
      for (const p of this.plats) {
        if (p.y < this.camY - 30 || p.y > this.camY + 630) continue;
        if (p.type === 'zz') { drawZz(ctx, p.x, p.y + 8, p.w, 24, this.t); continue; }
        ctx.fillStyle = p.type === 'move' ? C.cyan : C.ice;
        rr(ctx, p.x - p.w / 2, p.y, p.w, 12, 6); ctx.fill();
        ctx.fillStyle = p.type === 'move' ? C.blue : 'rgba(61,224,255,.55)';
        ctx.fillRect(p.x - p.w / 2 + 6, p.y + 12, p.w - 12, 3);
        if (p.spring) {
          ctx.strokeStyle = C.volt; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
          for (const dy of [0, 9]) { ctx.beginPath(); ctx.moveTo(p.x - 12, p.y - 4 - dy); ctx.lineTo(p.x, p.y - 13 - dy); ctx.lineTo(p.x + 12, p.y - 4 - dy); ctx.stroke(); }
        }
      }
      for (const f of this.foes) {
        drawZz(ctx, f.x, f.y + 4, 54, 18, this.t);
        drawSlump(ctx, f.x, f.y, 38, 42, { t: this.t + f.ph, face: 1 });
      }
      ctx.save();
      ctx.translate(h.x, h.y); ctx.scale(1 + h.squash * 0.16, 1 - h.squash * 0.16); ctx.translate(-h.x, -h.y);
      drawHero(ctx, h.x, h.y, 46, { face: h.face, t: this.t, air: true });
      ctx.restore();
      this.parts = drawParts(ctx, this.parts, dt);
      ctx.restore();
      if (this.t < 3) tracked(ctx, '◀ Hold a side to steer ▶', VW / 2, 570, 11, C.ice, 'center', clamp(3 - this.t, 0, 1));
      if (this.msg && this.msg.t > 0) { this.msg.t -= dt; centerText(ctx, this.msg.text.toUpperCase(), VW / 2, 110, fd(48), this.msg.color, clamp(this.msg.t * 1.6, 0, 1)); }
      ctx.restore();
    },
  };
  /* ================= Game 8: Drop Quest (platformer, 5 levels) ================= */
  const T = 40, ROWS = 15, JUMP_V = -900, GRAV = 2100;
  // Levels are built from readable commands instead of raw tile strings.
  function build(w, make) {
    const g = Array.from({ length: ROWS }, () => Array(w).fill('.'));
    const set = (x, y, c) => { if (x >= 0 && x < w && y >= 0 && y < ROWS) g[y][x] = c; };
    const L = {
      set,
      ground(x0, x1, top = 13) { for (let x = x0; x <= x1; x++) for (let y = top; y < ROWS; y++) set(x, y, '#'); },
      row(x, y, n, c = 'B') { for (let i = 0; i < n; i++) set(x + i, y, c); },
      coins(x, y, n) { for (let i = 0; i < n; i++) set(x + i, y, 'o'); },
      spikes(x, n, y = 12) { for (let i = 0; i < n; i++) set(x + i, y, '^'); },
      // the finish: an 8-step staircase, a tall top step, then the flag pole 4 tiles on
      finale(x) {
        for (let i = 0; i < 8; i++) for (let y = 12 - i; y <= 12; y++) set(x + i, y, 'H');
        for (let y = 5; y <= 12; y++) set(x + 8, y, 'H');
        set(x + 12, 12, 'G');
      },
    };
    make(L);
    return g;
  }
  /* Legend
     tiles:    # ground · H hard block · B brick (big hero breaks it) · ? drop block · M Mode drop block
               S Volt star block · L extra-life block · J spring · o drop · V big Volt drop · ^ spikes
     entities: P start · G flag · k checkpoint · s Slump · h hopping Slump · z Zz cloud
               m moving platform · f crumbling cloud platform */
  const LEVELS = [
    {
      name: 'Warm-up', theme: 0, w: 150,
      make(L) {
        L.ground(0, 40); L.ground(44, 75); L.ground(79, 149);
        L.set(2, 12, 'P'); L.coins(7, 10, 3);
        L.set(12, 9, '?'); L.row(15, 9, 5); L.set(16, 9, 'M'); L.set(18, 9, '?'); L.set(17, 5, '?'); L.set(20, 6, 'V');
        L.set(23, 12, 's'); L.set(27, 12, 's');
        L.set(32, 12, 'J'); L.coins(31, 4, 3);
        L.coins(41, 9, 3);
        L.row(48, 9, 3); L.set(49, 9, '?'); L.set(51, 12, 's'); L.set(56, 12, 'h');
        L.set(60, 9, '?'); L.set(62, 9, 'S'); L.set(64, 9, '?');
        L.set(67, 12, 'k');
        L.set(70, 12, 'H'); L.row(71, 11, 2, 'H'); L.row(71, 12, 2, 'H'); L.set(73, 12, 'H'); L.set(71, 8, 'V');
        L.coins(76, 9, 3);
        L.row(84, 9, 4); L.set(85, 9, 'L'); L.set(86, 9, '?'); L.set(84, 12, 's'); L.set(90, 12, 's');
        L.set(95, 12, 'J'); L.set(95, 3, 'V');
        L.set(100, 12, 's'); L.set(104, 12, 'h'); L.coins(106, 10, 4);
        L.row(110, 9, 2); L.set(111, 9, '?');
        L.finale(120);
      },
    },
    {
      name: 'Rooftops', theme: 1, w: 175,
      make(L) {
        L.ground(0, 16); L.ground(19, 32, 11); L.ground(35, 46, 12); L.ground(49, 62, 10); L.ground(65, 76, 12);
        L.ground(79, 94, 11); L.ground(97, 108, 9); L.ground(111, 122, 12); L.ground(125, 174);
        L.set(2, 12, 'P'); L.coins(7, 10, 4); L.coins(17, 9, 2);
        L.row(23, 7, 4); L.set(24, 7, 'M'); L.set(26, 7, '?'); L.set(29, 10, 's');
        L.coins(33, 8, 2);
        L.set(40, 11, 'h'); L.set(44, 11, 'J'); L.set(44, 2, 'V');
        L.coins(47, 8, 2);
        L.row(51, 6, 5); L.set(53, 6, '?'); L.set(55, 6, '?'); L.coins(51, 5, 5); L.set(58, 9, 's');
        L.coins(63, 8, 2); L.set(68, 11, 'k'); L.set(72, 11, 's');
        L.coins(77, 8, 2);
        L.row(82, 7, 3); L.set(83, 7, 'S'); L.set(86, 4, 'V'); L.set(88, 10, 'h'); L.set(91, 10, 's');
        L.coins(95, 6, 2);
        L.coins(98, 6, 6); L.set(102, 8, 's'); L.set(105, 5, '?');
        L.coins(109, 8, 2); L.set(115, 11, 'h'); L.set(120, 11, 'J'); L.set(120, 2, 'V');
        L.row(131, 9, 3); L.set(132, 9, 'L'); L.set(129, 12, 's'); L.set(136, 12, 's');
        L.finale(145);
      },
    },
    {
      name: 'Night Shift', theme: 2, w: 180,
      make(L) {
        L.ground(0, 30); L.ground(38, 70); L.ground(81, 179); L.ground(94, 97, 11);
        L.set(2, 12, 'P'); L.coins(6, 10, 3);
        L.row(10, 9, 3); L.set(11, 9, 'M');
        L.spikes(16, 2); L.coins(16, 8, 2);
        L.set(21, 8, 'z'); L.set(26, 12, 's');
        L.set(33, 10, 'f');
        L.row(42, 9, 6); L.set(44, 9, '?'); L.set(46, 9, 'S'); L.coins(42, 8, 6); L.set(45, 5, 'V');
        L.set(50, 12, 's'); L.set(54, 12, 'h'); L.spikes(58, 2); L.set(62, 7, 'z'); L.set(66, 12, 's');
        L.set(68, 12, 'k');
        L.set(73, 11, 'f'); L.set(77, 10, 'f');
        L.spikes(86, 2); L.set(87, 7, 'V'); L.set(93, 6, 'z');
        L.spikes(98, 3); L.set(104, 12, 's'); L.set(108, 12, 's');
        L.row(110, 9, 4); L.set(111, 9, '?'); L.set(112, 5, 'L');
        L.set(125, 12, 'J'); L.set(125, 2, 'V');
        L.set(130, 12, 'h'); L.set(134, 8, 'z');
        L.finale(145);
      },
    },
    {
      name: 'Moving Parts', theme: 3, w: 185,
      make(L) {
        L.ground(0, 20); L.ground(31, 50); L.ground(62, 80); L.ground(94, 184);
        L.set(2, 12, 'P');
        L.row(8, 9, 3); L.set(9, 9, '?'); L.set(12, 9, 'M'); L.set(16, 12, 's');
        L.set(23, 11, 'm'); L.coins(22, 8, 6);
        L.set(34, 12, 'J'); L.set(34, 2, 'V'); L.set(38, 12, 's'); L.row(40, 9, 3); L.set(41, 9, '?'); L.set(46, 12, 'h');
        L.set(53, 11, 'm'); L.set(58, 10, 'm'); L.coins(54, 7, 5);
        L.set(65, 12, 'k'); L.set(70, 8, 'z'); L.spikes(74, 2); L.set(78, 12, 's');
        L.set(83, 11, 'm'); L.set(88, 9, 'f'); L.set(91, 10, 'm'); L.coins(84, 7, 3); L.set(88, 6, 'V');
        L.ground(100, 100, 12); L.ground(101, 101, 11); L.ground(102, 105, 10); L.ground(106, 106, 11); L.set(103, 9, 's');
        L.row(110, 9, 4); L.set(111, 9, 'S'); L.set(112, 9, '?'); L.set(116, 12, 'h'); L.set(120, 12, 's'); L.spikes(124, 2);
        L.set(130, 12, 'J'); L.set(130, 2, 'V'); L.set(134, 8, 'z'); L.set(140, 12, 's');
        L.row(144, 9, 3); L.set(145, 9, 'L');
        L.finale(152);
      },
    },
    {
      name: 'Peak Mode', theme: 4, w: 210,
      make(L) {
        L.ground(0, 18); L.ground(23, 40); L.ground(41, 41, 12); L.ground(42, 42, 11); L.ground(43, 43, 10); L.ground(44, 52, 9);
        L.ground(57, 62, 10); L.ground(66, 84); L.ground(99, 118);
        L.ground(119, 119, 12); L.ground(120, 120, 11); L.ground(121, 121, 10); L.ground(122, 122, 9); L.ground(123, 134, 8);
        L.ground(139, 148, 10); L.ground(152, 209);
        L.set(2, 12, 'P');
        L.row(6, 9, 4); L.set(7, 9, 'M'); L.set(12, 12, 's'); L.set(15, 12, 'h');
        L.coins(19, 9, 4);
        L.spikes(28, 2); L.set(33, 8, 'z'); L.row(34, 9, 3); L.set(35, 9, '?'); L.set(38, 12, 'h');
        L.set(48, 8, 's'); L.set(50, 5, 'V');
        L.coins(53, 6, 4); L.set(59, 6, 'z'); L.coins(63, 7, 3);
        L.set(68, 12, 'k'); L.set(72, 12, 's'); L.set(76, 12, 'h'); L.set(80, 12, 's'); L.row(74, 9, 4); L.set(75, 9, 'S');
        L.set(87, 11, 'm'); L.set(91, 9, 'f'); L.set(95, 10, 'm'); L.coins(88, 7, 3);
        L.spikes(104, 3); L.row(108, 8, 4); L.set(109, 8, '?'); L.set(110, 4, 'V'); L.set(114, 6, 'z'); L.set(116, 12, 's');
        L.set(126, 7, 's'); L.set(130, 7, 'h'); L.set(128, 4, 'z'); L.set(132, 4, 'L');
        L.coins(135, 6, 4); L.set(149, 9, 'f');
        L.set(156, 12, 's'); L.set(160, 12, 'h'); L.spikes(164, 2); L.set(168, 12, 'J'); L.set(168, 2, 'V'); L.set(172, 12, 's');
        L.finale(180);
      },
    },
  ];
  const QTHEMES = [
    { sky: ['#05102B', '#12265E'], ground: '#12265E', edge: '#EAF2FF', deco: 'lozenge' },
    { sky: ['#05102B', '#1a2f7a'], ground: '#0B1A44', edge: '#3DE0FF', deco: 'city' },
    { sky: ['#020814', '#0B1A44'], ground: '#0B1A44', edge: '#8FA3D9', deco: 'stars' },
    { sky: ['#05102B', '#1F4BFF'], ground: '#12265E', edge: '#EAF2FF', deco: 'lozenge' },
    { sky: ['#05102B', '#0f2a8a'], ground: '#12265E', edge: '#C6FF3D', deco: 'peaks' },
  ];
  const SOLID = { '#': 1, H: 1, B: 1, '?': 1, M: 1, S: 1, L: 1, u: 1 };
  const PRIZE = { '?': 1, M: 1, S: 1, L: 1 };

  const quest = {
    id: 'quest', name: 'Drop Quest', kind: 'Platformer', unit: 'points', short: '', lower: false,
    pad: ['left', 'right', 'jump'],
    keymap: { ArrowLeft: 'left', a: 'left', ArrowRight: 'right', d: 'right', ' ': 'jump', ArrowUp: 'jump', w: 'jump', z: 'jump', k: 'jump' },
    how: ['Five levels. Climb the stairs and jump for the flag: the higher you grab it, the more points.', 'Bump chevron blocks for drops and power-ups. Stomp Slumps from above.', 'Find the three big Volt drops hidden in every level.'],
    keys: '← → run · Space or ↑ jump (hold to jump higher)',
    start(api) {
      Object.assign(this, { api, score: 0, lives: 3, drops: 0, t: 0, parts: [], pops: [], VW: 800, big: false });
      this.load(0);
      api.score('0');
      api.loop((dt) => this.update(dt));
    },
    load(i) {
      const def = LEVELS[i];
      Object.assign(this, { def, level: i, grid: build(def.w, def.make), LW: def.w, foes: [], plats: [], items: [], springs: {}, flag: null, goal: 0, bumps: {}, cam: 0, state: 'play', volts: 0, pennant: 0 });
      for (let y = 0; y < ROWS; y++) for (let x = 0; x < def.w; x++) {
        const c = this.grid[y][x];
        const clear = () => { this.grid[y][x] = '.'; };
        if (c === 'P') { this.spawnAt = { x: x * T + 6, y: (y + 1) * T }; clear(); }
        else if (c === 's' || c === 'h') { this.foes.push({ type: c, x: x * T + 3, y: (y + 1) * T - 38, w: 34, h: 38, vx: -55, vy: 0, jT: rand(0.5, 1.4), alive: true }); clear(); }
        else if (c === 'z') { this.foes.push({ type: 'z', x0: x * T, y0: y * T + 6, x: x * T, y: y * T + 6, w: 44, h: 28, ph: x, alive: true }); clear(); }
        else if (c === 'm') { this.plats.push({ type: 'move', x0: x * T, x: x * T, y: y * T, w: 3 * T, h: 14, ph: x * 0.7, range: 2 * T, dx: 0 }); clear(); }
        else if (c === 'f') { this.plats.push({ type: 'fall', x0: x * T, x: x * T, y: y * T, y0: y * T, w: 3 * T, h: 16, dx: 0, timer: null, vy: 0 }); clear(); }
        else if (c === 'G') { this.goal = x * T + T / 2; this.houseX = this.goal + 4 * T; clear(); }
        else if (c === 'k') { this.flag = { x: x * T + T / 2, y: (y + 1) * T, reached: false }; clear(); }
      }
      this.respawn();
      this.banner = { text: `Level ${i + 1} · ${def.name}`, t: 2.2, color: C.volt };
    },
    respawn() {
      const sp = this.flag && this.flag.reached ? { x: this.flag.x - 14, y: this.flag.y } : this.spawnAt;
      const h = this.big ? 48 : 36;
      this.p = { x: sp.x, y: sp.y - h, w: 28, h, vx: 0, vy: 0, ground: false, face: 1, coyote: 0, buffer: 0, plat: null, inv: 1.2, star: 0 };
      for (const m of this.plats) if (m.type === 'fall') { m.y = m.y0; m.timer = null; m.vy = 0; }
      this.jumpWas = false;
      this.cam = clamp(this.p.x - this.VW * 0.4, 0, Math.max(0, this.LW * T - this.VW));
    },
    setBig(on) {
      const p = this.p;
      if (on === this.big) return;
      this.big = on;
      if (on) { p.y -= 12; p.h = 48; } else { p.y += 12; p.h = 36; }
    },
    solid(tx, ty) {
      if (tx < 0 || tx >= this.LW) return true;
      if (ty < 0 || ty >= ROWS) return false;
      return !!SOLID[this.grid[ty][tx]];
    },
    collideX(o) {
      const y0 = Math.floor(o.y / T), y1 = Math.floor((o.y + o.h - 1) / T);
      if (o.vx > 0) { const tx = Math.floor((o.x + o.w) / T); for (let ty = y0; ty <= y1; ty++) if (this.solid(tx, ty)) { o.x = tx * T - o.w; return true; } }
      else if (o.vx < 0) { const tx = Math.floor(o.x / T); for (let ty = y0; ty <= y1; ty++) if (this.solid(tx, ty)) { o.x = (tx + 1) * T; return true; } }
      return false;
    },
    collideY(o, isPlayer) {
      const x0 = Math.floor(o.x / T), x1 = Math.floor((o.x + o.w - 1) / T);
      o.ground = false;
      if (o.vy > 0) {
        const ty = Math.floor((o.y + o.h) / T);
        for (let tx = x0; tx <= x1; tx++) if (this.solid(tx, ty)) { o.y = ty * T - o.h; o.vy = 0; o.ground = true; return null; }
      } else if (o.vy < 0) {
        const ty = Math.floor(o.y / T);
        const hits = [];
        for (let tx = x0; tx <= x1; tx++) if (this.solid(tx, ty)) hits.push(tx);
        if (!hits.length) return null;
        // corner nudge: clipping a block edge by a few pixels slides you past it instead of bonking
        if (isPlayer && hits.length === 1) {
          const tx = hits[0];
          if (tx === x0 && (tx + 1) * T - o.x <= 9 && !this.solid(tx + 1, ty)) { o.x = (tx + 1) * T; return null; }
          if (tx === x1 && o.x + o.w - tx * T <= 9 && !this.solid(tx - 1, ty)) { o.x = tx * T - o.w; return null; }
        }
        const cx = Math.floor((o.x + o.w / 2) / T);
        o.y = (ty + 1) * T; o.vy = 0;
        return { tx: hits.includes(cx) ? cx : hits[0], ty };
      }
      return null;
    },
    pop(text, x, y, color = C.volt) { this.pops.push({ text, x, y, t: 1, color }); },
    addDrop(x, y) {
      this.drops++; this.score += 10;
      if (this.drops % 50 === 0) { this.lives++; this.pop('1UP', x, y - 20, C.cyan); }
    },
    spawnItem(type, tx, ty) { this.items.push({ type, x: tx * T + 6, y: ty * T, w: 28, h: 28, vx: 0, vy: 0, rise: 30, ground: false }); },
    bump(tx, ty) {
      const c = this.grid[ty][tx], cx = tx * T + T / 2;
      this.bumps[`${tx},${ty}`] = 0.2;
      if (PRIZE[c]) {
        this.grid[ty][tx] = 'u';
        if (c === '?') { this.addDrop(cx, ty * T); this.pop('+10', cx, ty * T - 6); burst(this.parts, cx, ty * T, C.cyan, 8); }
        else this.spawnItem(c === 'M' ? 'mode' : c === 'S' ? 'star' : 'life', tx, ty);
      } else if (c === 'B' && this.big) {
        this.grid[ty][tx] = '.'; this.score += 20;
        burst(this.parts, cx, ty * T + T / 2, C.blue, 14);
      }
      for (const e of this.foes) {
        if (e.alive && e.type !== 'z' && Math.abs(e.y + e.h - ty * T) < 3 && e.x + e.w > tx * T && e.x < (tx + 1) * T) this.stomp(e, false);
      }
    },
    stomp(e, bounce = true) {
      e.alive = false; this.score += 100;
      this.pop('+100', e.x + e.w / 2, e.y);
      burst(this.parts, e.x + e.w / 2, e.y + e.h / 2, C.cyan, 14);
      if (bounce) this.p.vy = this.api.input.jump ? -760 : -480;
    },
    hurt() {
      const p = this.p;
      if (p.inv > 0 || p.star > 0) return;
      if (this.big) { this.setBig(false); p.inv = 1.6; this.pop('Ouch', p.x + 14, p.y, C.ice); burst(this.parts, p.x + 14, p.y + 20, C.blue, 12); return; }
      this.die();
    },
    die() {
      this.lives--;
      this.setBig(false);
      this.state = 'dead'; this.deadT = 1.1;
      this.p.vy = -520; this.p.star = 0;
      burst(this.parts, this.p.x + 14, this.p.y + 18, C.ice, 14);
    },
    grabFlag() {
      const p = this.p, bottom = p.y + p.h;
      const pts = bottom <= 110 ? 2000 : bottom <= 200 ? 1000 : bottom <= 290 ? 500 : bottom <= 400 ? 200 : 100;
      this.score += pts;
      this.pop(`+${pts}`, this.goal + 30, p.y, pts >= 1000 ? C.volt : C.ice);
      if (pts === 2000) this.banner = { text: 'Top of the flag!', t: 2, color: C.volt };
      this.state = 'flag';
      p.x = this.goal - p.w + 2; p.vx = 0; p.vy = 0; p.face = 1;
      this.pennant = Math.max(2 * T + 4, Math.min(p.y, 11 * T));
      burst(this.parts, this.goal, p.y, C.volt, 20);
    },
    updatePlats(dt) {
      for (const m of this.plats) {
        if (m.type === 'move') { const nx = m.x0 + Math.sin(this.t * 0.9 + m.ph) * m.range; m.dx = nx - m.x; m.x = nx; }
        else if (m.timer != null) { m.timer -= dt; if (m.timer <= 0) { m.vy += 1400 * dt; m.y += m.vy * dt; } }
      }
    },
    updateItems(dt) {
      const p = this.p;
      for (const it of this.items) {
        if (it.rise > 0) { const d = Math.min(it.rise, 70 * dt); it.y -= d; it.rise -= d; if (it.rise <= 0) it.vx = it.type === 'star' ? 130 : 95; continue; }
        it.vy = Math.min(900, it.vy + GRAV * dt);
        const vx = it.vx; it.x += it.vx * dt; if (this.collideX(it)) it.vx = -vx;
        it.y += it.vy * dt; this.collideY(it);
        if (it.type === 'star' && it.ground) it.vy = -620;
        if (it.y > ROWS * T + 60) it.gone = true;
        if (this.state === 'play' && p.x < it.x + it.w && p.x + p.w > it.x && p.y < it.y + it.h && p.y + p.h > it.y) {
          it.gone = true;
          const cx = it.x + 14;
          if (it.type === 'mode') {
            if (this.big) { this.score += 1000; this.pop('+1000', cx, it.y); }
            else { this.setBig(true); this.score += 200; this.banner = { text: 'Big mode!', t: 1.4, color: C.cyan }; }
          } else if (it.type === 'star') { p.star = 9; this.banner = { text: 'Full drive!', t: 1.4, color: C.volt }; }
          else { this.lives++; this.pop('1UP', cx, it.y, C.cyan); }
          burst(this.parts, cx, it.y + 14, it.type === 'star' ? C.volt : C.cyan, 16);
        }
      }
      this.items = this.items.filter((i) => !i.gone);
    },
    update(dt) {
      this.VW = view(this.api, 520).VW;
      this.t += dt;
      for (const k in this.bumps) { this.bumps[k] -= dt; if (this.bumps[k] <= 0) delete this.bumps[k]; }
      for (const k in this.springs) { this.springs[k] -= dt; if (this.springs[k] <= 0) delete this.springs[k]; }
      this.updatePlats(dt);
      this.updateItems(dt);
      const p = this.p;

      if (this.state === 'dead') {
        this.deadT -= dt; p.vy += 1600 * dt; p.y += p.vy * dt;
        if (this.deadT <= 0) {
          if (this.lives <= 0) { this.draw(dt); this.api.end(this.score, `Made it to level ${this.level + 1}.`); return; }
          this.respawn(); this.state = 'play';
        }
        this.draw(dt); return;
      }
      if (this.state === 'flag') {
        p.y += 320 * dt; this.pennant = Math.min(11 * T, this.pennant + 320 * dt);
        if (p.y + p.h >= 13 * T) { p.y = 13 * T - p.h; this.state = 'walk'; p.x = this.goal + 4; }
        this.draw(dt); return;
      }
      if (this.state === 'walk') {
        p.x += 150 * dt; p.vx = 150; p.ground = true;
        if (p.x > this.houseX - 10) { this.state = 'clear'; this.clearT = 1.6; this.score += 200; this.banner = { text: this.level + 1 >= LEVELS.length ? 'Peak mode reached!' : 'Level clear!', t: 1.6, color: C.volt }; }
        this.draw(dt); return;
      }
      if (this.state === 'clear') {
        this.clearT -= dt;
        if (this.clearT <= 0) {
          if (this.level + 1 >= LEVELS.length) { this.draw(dt); this.api.end(this.score, 'All five levels cleared.'); return; }
          this.load(this.level + 1);
        }
        this.draw(dt); return;
      }

      const inp = this.api.input;
      p.inv = Math.max(0, p.inv - dt);
      p.star = Math.max(0, p.star - dt);
      const top = p.star > 0 ? 300 : 250;
      const dir = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
      if (dir) { p.vx = clamp(p.vx + dir * (p.ground ? 2000 : 1300) * dt, -top, top); p.face = dir; }
      else { const f = (p.ground ? 2400 : 600) * dt; p.vx = Math.abs(p.vx) <= f ? 0 : p.vx - Math.sign(p.vx) * f; }
      const pressed = inp.jump && !this.jumpWas;
      this.jumpWas = inp.jump;
      p.buffer = pressed ? 0.12 : p.buffer - dt;
      p.coyote = p.ground ? 0.09 : p.coyote - dt;
      if (p.buffer > 0 && p.coyote > 0) { p.vy = JUMP_V; p.buffer = 0; p.coyote = 0; p.ground = false; p.plat = null; }
      p.vy = Math.min(950, p.vy + (p.vy < 0 && !inp.jump ? GRAV * 2.2 : GRAV) * dt);

      if (p.plat) p.x += p.plat.dx;
      p.x += p.vx * dt;
      if (this.collideX(p)) p.vx = 0;
      const prevBottom = p.y + p.h;
      p.y += p.vy * dt;
      const head = this.collideY(p, true);
      p.plat = null;
      if (head) this.bump(head.tx, head.ty);
      if (p.vy >= 0) {
        for (const m of this.plats) {
          if (prevBottom <= m.y + 3 && p.y + p.h >= m.y && p.x + p.w > m.x + 2 && p.x < m.x + m.w - 2) {
            p.y = m.y - p.h; p.vy = 0; p.ground = true; p.plat = m;
            if (m.type === 'fall' && m.timer == null) m.timer = 0.5;
          }
        }
      }

      // tiles touched: drops, big Volt drops, springs, spikes
      const tx0 = Math.floor(p.x / T), tx1 = Math.floor((p.x + p.w - 1) / T);
      const ty0 = Math.floor(p.y / T), ty1 = Math.floor((p.y + p.h - 1) / T);
      for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) {
        if (ty < 0 || ty >= ROWS || tx < 0 || tx >= this.LW) continue;
        const c = this.grid[ty][tx], cx = tx * T + T / 2;
        if (c === 'o') { this.grid[ty][tx] = '.'; this.addDrop(cx, ty * T); burst(this.parts, cx, ty * T + T / 2, C.cyan, 6); }
        else if (c === 'V') {
          this.grid[ty][tx] = '.'; this.volts++; this.score += 500;
          this.pop('+500', cx, ty * T, C.volt); burst(this.parts, cx, ty * T + T / 2, C.volt, 20);
          if (this.volts === 3) this.banner = { text: 'All three Volt drops!', t: 1.8, color: C.volt };
        } else if (c === 'J' && p.vy >= 0 && prevBottom <= ty * T + T * 0.5 + 2 && p.y + p.h >= ty * T + T * 0.45) {
          p.y = ty * T + T * 0.45 - p.h; p.vy = inp.jump ? -1300 : -1150; p.ground = false;
          this.springs[`${tx},${ty}`] = 0.25; burst(this.parts, cx, ty * T + 20, C.volt, 8);
        } else if (c === '^' && p.y + p.h > ty * T + T * 0.55 && p.x + p.w - 7 > tx * T && p.x + 7 < (tx + 1) * T) { this.hurt(); if (this.state !== 'play') return; }
      }
      if (p.y > ROWS * T + 40) { this.die(); return; }

      for (const e of this.foes) {
        if (!e.alive) continue;
        if (e.type === 's' || e.type === 'h') {
          if (Math.abs(e.x - p.x) > this.VW + 160) continue; // asleep until on screen
          const evx = e.vx;
          e.vy = Math.min(e.vy + GRAV * dt, 900);
          e.x += e.vx * dt;
          if (this.collideX(e)) e.vx = -evx;
          e.y += e.vy * dt;
          this.collideY(e);
          if (e.ground) {
            if (e.type === 'h') { e.jT -= dt; if (e.jT <= 0) { e.vy = -640; e.jT = 1.3; } }
            const ahead = e.vx > 0 ? Math.floor((e.x + e.w + 1) / T) : Math.floor((e.x - 1) / T);
            if (e.type === 's' && !this.solid(ahead, Math.floor((e.y + e.h + 2) / T))) e.vx = -e.vx;
          }
          if (e.y > ROWS * T + 60) e.alive = false;
        } else {
          e.x = e.x0 + Math.sin(this.t * 0.8 + e.ph) * 60;
          e.y = e.y0 + Math.sin(this.t * 2.4 + e.ph) * 14;
        }
        if (p.x < e.x + e.w && p.x + p.w > e.x && p.y < e.y + e.h && p.y + p.h > e.y) {
          if (p.star > 0) this.stomp(e, false);
          else if (p.vy > 0 && prevBottom <= e.y + 14) this.stomp(e);
          else { this.hurt(); if (this.state !== 'play') return; }
        }
      }

      if (this.flag && !this.flag.reached && p.x >= this.flag.x - 10) { this.flag.reached = true; this.pop('Checkpoint', this.flag.x, this.flag.y - 90, C.cyan); }
      if (p.x + p.w >= this.goal - 3) this.grabFlag();
      this.api.score(String(this.score));
      const target = clamp(p.x + p.w / 2 - this.VW * 0.4, 0, Math.max(0, this.LW * T - this.VW));
      this.cam += (target - this.cam) * Math.min(1, dt * 10);
      this.draw(dt);
    },
    bg(ctx, VW, top = 0) {
      const th = QTHEMES[this.def.theme];
      const g = ctx.createLinearGradient(0, 0, 0, 600);
      g.addColorStop(0, th.sky[0]); g.addColorStop(1, th.sky[1]);
      ctx.fillStyle = g; ctx.fillRect(-10, top - 10, VW + 20, 600 - top);
      const cam = this.cam;
      if (th.deco === 'lozenge') {
        ctx.strokeStyle = 'rgba(234,242,255,.07)'; ctx.lineWidth = 4;
        for (let i = Math.floor((cam * 0.2) / 420) - 1; i < Math.floor((cam * 0.2 + VW) / 420) + 2; i++) {
          ctx.save(); ctx.translate(i * 420 - cam * 0.2 + 200, 170 + (Math.abs(i) % 2) * 70); ctx.rotate(Math.PI / 4);
          rr(ctx, -70, -70, 140, 140, 32); ctx.stroke(); ctx.restore();
        }
      } else if (th.deco === 'city') {
        for (let i = Math.floor((cam * 0.4) / 90) - 1; i < Math.floor((cam * 0.4 + VW) / 90) + 2; i++) {
          const hgt = 120 + (Math.abs(i * 53) % 7) * 30, x = i * 90 - cam * 0.4;
          ctx.fillStyle = 'rgba(31,75,255,.22)'; ctx.fillRect(x, 520 - hgt, 76, hgt);
          ctx.fillStyle = 'rgba(61,224,255,.25)';
          for (let wy = 520 - hgt + 14; wy < 500; wy += 24) if (Math.abs(i + wy) % 3 === 0) { ctx.fillRect(x + 12, wy, 8, 10); ctx.fillRect(x + 44, wy, 8, 10); }
        }
      } else if (th.deco === 'stars') {
        for (let i = 0; i < 70; i++) {
          const x = (((i * 137 - cam * 0.1) % (VW + 20)) + VW + 20) % (VW + 20), y = (i * 89) % 380;
          ctx.fillStyle = `rgba(234,242,255,${0.2 + (i % 5) * 0.12})`; ctx.fillRect(x, y, 2, 2);
        }
        ctx.fillStyle = 'rgba(61,224,255,.12)'; ctx.beginPath(); ctx.arc(VW * 0.8 - cam * 0.03, 110, 54, 0, Math.PI * 2); ctx.fill();
      } else if (th.deco === 'peaks') {
        for (let i = Math.floor((cam * 0.3) / 260) - 1; i < Math.floor((cam * 0.3 + VW) / 260) + 2; i++) {
          const x = i * 260 - cam * 0.3, hgt = 220 + (Math.abs(i * 41) % 5) * 40;
          ctx.fillStyle = 'rgba(31,75,255,.3)';
          ctx.beginPath(); ctx.moveTo(x - 30, 560); ctx.lineTo(x + 130, 560 - hgt); ctx.lineTo(x + 290, 560); ctx.fill();
          ctx.strokeStyle = 'rgba(198,255,61,.35)'; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.moveTo(x + 100, 560 - hgt + 36); ctx.lineTo(x + 130, 560 - hgt); ctx.lineTo(x + 160, 560 - hgt + 36); ctx.stroke();
        }
      }
    },
    voltGem(ctx, x, y, s, glow = 16) {
      ctx.save(); ctx.translate(x, y); ctx.rotate(Math.PI / 4);
      ctx.shadowColor = 'rgba(198,255,61,.85)'; ctx.shadowBlur = glow;
      ctx.fillStyle = C.volt; rr(ctx, -s / 2, -s / 2, s, s, s * 0.26); ctx.fill();
      ctx.restore();
      ctx.strokeStyle = C.ink; ctx.lineWidth = s * 0.1; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      for (const dy of [-s * 0.14, s * 0.12]) { ctx.beginPath(); ctx.moveTo(x - s * 0.2, y + dy + s * 0.1); ctx.lineTo(x, y + dy - s * 0.08); ctx.lineTo(x + s * 0.2, y + dy + s * 0.1); ctx.stroke(); }
    },
    tile(ctx, c, tx, ty) {
      const x = tx * T, y = ty * T, th = QTHEMES[this.def.theme];
      const b = this.bumps[`${tx},${ty}`] || 0, yo = b > 0 ? -Math.sin((b / 0.2) * Math.PI) * 8 : 0;
      if (c === '#') {
        ctx.fillStyle = th.ground; ctx.fillRect(x, y, T, T);
        if (!this.solid(tx, ty - 1)) { ctx.fillStyle = th.edge; ctx.fillRect(x, y, T, 4); }
        ctx.fillStyle = 'rgba(5,16,43,.35)'; ctx.fillRect(x + T - 2, y, 2, T);
        ctx.fillStyle = 'rgba(234,242,255,.05)'; ctx.fillRect(x + T / 2 - 2, y + T / 2 - 2, 4, 4);
      } else if (c === 'H') {
        ctx.fillStyle = '#1a3170'; rr(ctx, x + 1, y + 1, T - 2, T - 2, 5); ctx.fill();
        ctx.fillStyle = 'rgba(234,242,255,.16)'; ctx.fillRect(x + 4, y + 4, T - 8, 3);
        ctx.strokeStyle = 'rgba(5,16,43,.5)'; ctx.lineWidth = 2; rr(ctx, x + 7, y + 10, T - 14, T - 17, 4); ctx.stroke();
      } else if (c === 'B') {
        ctx.fillStyle = C.blue; rr(ctx, x + 1, y + 1 + yo, T - 2, T - 2, 6); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.22)'; ctx.fillRect(x + 6, y + 5 + yo, T - 12, 4);
        ctx.fillStyle = 'rgba(5,16,43,.25)'; ctx.fillRect(x + T / 2 - 1, y + 14 + yo, 2, T - 18);
      } else if (PRIZE[c]) {
        ctx.save(); ctx.shadowColor = 'rgba(198,255,61,.6)'; ctx.shadowBlur = 8 + Math.sin(this.t * 4) * 4;
        ctx.fillStyle = C.volt; rr(ctx, x + 1, y + 1 + yo, T - 2, T - 2, 6); ctx.fill(); ctx.restore();
        ctx.strokeStyle = C.ink; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        for (const dy of [0, 9]) { ctx.beginPath(); ctx.moveTo(x + 11, y + 22 + dy + yo); ctx.lineTo(x + 20, y + 13 + dy + yo); ctx.lineTo(x + 29, y + 22 + dy + yo); ctx.stroke(); }
      } else if (c === 'u') {
        ctx.fillStyle = C.ink3; rr(ctx, x + 1, y + 1 + yo, T - 2, T - 2, 6); ctx.fill();
        ctx.strokeStyle = 'rgba(234,242,255,.18)'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(x + 12, y + 24); ctx.lineTo(x + 20, y + 16); ctx.lineTo(x + 28, y + 24); ctx.stroke();
      } else if (c === '^') {
        ctx.fillStyle = '#8FA3D9';
        for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(x + i * 13 + 1, y + T); ctx.lineTo(x + i * 13 + 7.5, y + T * 0.45); ctx.lineTo(x + i * 13 + 14, y + T); ctx.fill(); }
      } else if (c === 'J') {
        const sq = this.springs[`${tx},${ty}`] ? 8 : 0;
        ctx.fillStyle = C.ink3; rr(ctx, x + 4, y + T - 10, T - 8, 10, 4); ctx.fill();
        ctx.strokeStyle = C.volt; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        for (const dy of [0, 9 - sq / 2]) { ctx.beginPath(); ctx.moveTo(x + 10, y + 26 - dy + sq); ctx.lineTo(x + 20, y + 18 - dy + sq); ctx.lineTo(x + 30, y + 26 - dy + sq); ctx.stroke(); }
      } else if (c === 'o') {
        ctx.save();
        ctx.translate(x + T / 2, y + T / 2 + Math.sin(this.t * 3 + tx) * 3);
        ctx.scale(Math.max(0.25, Math.abs(Math.cos(this.t * 3 + tx * 0.5))), 1);
        gem(ctx, 0, 0, 17, { glow: 8 });
        ctx.restore();
      } else if (c === 'V') {
        this.voltGem(ctx, x + T / 2, y + T / 2 + Math.sin(this.t * 2.5 + tx) * 4, 26, 20 + Math.sin(this.t * 5) * 6);
      }
    },
    drawFinish(ctx) {
      const g = this.goal, poleTop = 2 * T, base = 13 * T;
      // height markers
      [[110, '2000'], [200, '1000'], [290, '500'], [400, '200']].forEach(([y, label]) => tracked(ctx, label, g - 14, y, 9, 'rgba(234,242,255,.45)', 'right'));
      ctx.fillStyle = C.ice; ctx.fillRect(g - 3, poleTop, 6, base - poleTop);
      gem(ctx, g, poleTop - 8, 22, { glow: 12 });
      const py = this.state === 'play' ? poleTop + 6 : this.pennant;
      ctx.fillStyle = C.volt;
      ctx.beginPath(); ctx.moveTo(g - 3, py); ctx.lineTo(g - 58, py + 20); ctx.lineTo(g - 3, py + 40); ctx.fill();
      ctx.strokeStyle = C.ink; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.moveTo(g - 18, py + 12); ctx.lineTo(g - 27, py + 20); ctx.lineTo(g - 18, py + 28); ctx.stroke();
      // Mode HQ
      const hx = this.houseX, hw = 4 * T, hy = 8 * T;
      ctx.fillStyle = C.ink2; rr(ctx, hx - hw / 2, hy, hw, base - hy, 10); ctx.fill();
      ctx.strokeStyle = C.cyan; ctx.lineWidth = 3; rr(ctx, hx - hw / 2, hy, hw, base - hy, 10); ctx.stroke();
      gem(ctx, hx, hy - 6, 46, { chev: true, glow: 22 });
      centerText(ctx, 'MODE', hx, hy + 52, fd(30), '#fff');
      tracked(ctx, 'HQ', hx, hy + 78, 10, C.cyan);
      ctx.fillStyle = C.ink; rr(ctx, hx - 18, base - 62, 36, 62, 8); ctx.fill();
      ctx.strokeStyle = 'rgba(61,224,255,.6)'; ctx.lineWidth = 2; rr(ctx, hx - 18, base - 62, 36, 62, 8); ctx.stroke();
    },
    draw(dt) {
      const { ctx, W, H } = this.api;
      const v = view(this.api, 520), s = v.s, VW = v.VW, p = this.p;
      ctx.save();
      ctx.fillStyle = C.ink; ctx.fillRect(0, 0, W, H);
      ctx.translate(0, v.oy);
      ctx.scale(s, s);
      this.bg(ctx, VW, v.top);
      ctx.save();
      ctx.translate(-Math.round(this.cam), 0);
      const x0 = Math.max(0, Math.floor(this.cam / T) - 1), x1 = Math.min(this.LW - 1, Math.ceil((this.cam + VW) / T) + 1);
      if (this.houseX && this.houseX + 3 * T > this.cam && this.goal - 3 * T < this.cam + VW) this.drawFinish(ctx);
      for (let ty = 0; ty < ROWS; ty++) for (let tx = x0; tx <= x1; tx++) { const c = this.grid[ty][tx]; if (c !== '.') this.tile(ctx, c, tx, ty); }
      if (this.flag) {
        const f = this.flag;
        ctx.fillStyle = C.ice; ctx.fillRect(f.x - 2, f.y - 2 * T, 4, 2 * T);
        ctx.fillStyle = f.reached ? C.volt : C.muted;
        ctx.beginPath(); ctx.moveTo(f.x + 2, f.y - 2 * T); ctx.lineTo(f.x + 28, f.y - 2 * T + 10); ctx.lineTo(f.x + 2, f.y - 2 * T + 20); ctx.fill();
      }
      for (const m of this.plats) {
        if (m.type === 'move') { ctx.fillStyle = C.cyan; rr(ctx, m.x, m.y, m.w, m.h, 7); ctx.fill(); ctx.fillStyle = C.blue; ctx.fillRect(m.x + 6, m.y + m.h, m.w - 12, 4); }
        else { const jig = m.timer != null && m.timer > 0 ? rand(-2, 2) : 0; drawZz(ctx, m.x + m.w / 2 + jig, m.y + 12, m.w, 26, this.t); }
      }
      for (const it of this.items) {
        const cx = it.x + 14, cy = it.y + 14;
        if (it.type === 'mode') gem(ctx, cx, cy, 24, { chev: true, glow: 16 });
        else if (it.type === 'star') this.voltGem(ctx, cx, cy, 24, 24);
        else { gem(ctx, cx, cy, 24, { glow: 16 }); centerText(ctx, '+1', cx, cy + 1, fd(16), '#fff'); }
      }
      for (const e of this.foes) {
        if (!e.alive) continue;
        if (e.type === 'z') drawZz(ctx, e.x + e.w / 2, e.y + e.h / 2, e.w, e.h, this.t + e.ph);
        else {
          const stretch = e.type === 'h' && !e.ground ? 1.12 : 1;
          drawSlump(ctx, e.x + e.w / 2, e.y + e.h, e.w + 4, (e.h + 4) * stretch, { t: this.t + e.x * 0.01, face: Math.sign(e.vx) || -1, big: e.type === 'h' });
        }
      }
      const hidden = this.state === 'clear' || (p.inv > 0 && this.state === 'play' && Math.floor(this.t * 20) % 2);
      if (!hidden) {
        ctx.save();
        if (p.star > 0) { ctx.shadowColor = Math.floor(this.t * 12) % 2 ? C.volt : C.cyan; ctx.shadowBlur = 26; }
        const run = Math.abs(p.vx) > 20 && this.state !== 'flag';
        drawHero(ctx, p.x + p.w / 2, p.y + p.h, this.big ? 54 : 40, { face: p.face, t: this.t, run, air: !p.ground && this.state === 'play' });
        ctx.restore();
      }
      this.parts = drawParts(ctx, this.parts, dt);
      for (const q of this.pops) { q.t -= dt; q.y -= 40 * dt; centerText(ctx, q.text, q.x, q.y, fd(22), q.color, clamp(q.t * 2, 0, 1)); }
      this.pops = this.pops.filter((q) => q.t > 0);
      ctx.restore();
      // HUD
      tracked(ctx, `Level ${this.level + 1}/5 · ${this.def.name}`, 16, v.top + 24, 11, C.ice, 'left');
      gem(ctx, 24, v.top + 50, 12);
      tracked(ctx, `× ${this.drops}`, 38, v.top + 51, 11, C.ice, 'left');
      for (let i = 0; i < 3; i++) { ctx.globalAlpha = i < this.volts ? 1 : 0.22; this.voltGem(ctx, 104 + i * 22, v.top + 50, 12, 0); }
      ctx.globalAlpha = 1;
      const shown = Math.min(this.lives, 5);
      for (let i = 0; i < shown; i++) gem(ctx, VW - 22 - i * 24, v.top + 24, 14);
      if (this.lives > 5) tracked(ctx, `× ${this.lives}`, VW - 22 - 5 * 24 + 4, v.top + 25, 10, C.ice, 'right');
      if (p.star > 0) tracked(ctx, `Full drive ${Math.ceil(p.star)}`, VW - 16, v.top + 50, 10, C.volt, 'right');
      else if (this.big) tracked(ctx, 'Big mode', VW - 16, v.top + 50, 10, C.cyan, 'right');
      if (this.banner && this.banner.t > 0) { this.banner.t -= dt; centerText(ctx, this.banner.text.toUpperCase(), VW / 2, 150, fd(50), this.banner.color, clamp(this.banner.t * 1.4, 0, 1)); }
      ctx.restore();
    },
  };

  return { runner, street, jumper, quest };
};
