/* Mode Drops — Game mode: four mini games */
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rand = (a, b) => a + Math.random() * (b - a);

  const C = { ink: '#05102B', ink2: '#0B1A44', ink3: '#12265E', blue: '#1F4BFF', cyan: '#3DE0FF', volt: '#C6FF3D', ice: '#EAF2FF', muted: '#8FA3D9' };
  const fd = (px) => `italic 900 ${px}px "Barlow Condensed", "Arial Narrow", sans-serif`;
  const fm = (px) => `700 ${px}px "JetBrains Mono", ui-monospace, monospace`;

  /* ================= Best scores ================= */
  const BEST_KEY = 'modeGamesBest';
  let best = {};
  try { best = JSON.parse(localStorage.getItem(BEST_KEY) || '{}'); } catch { best = {}; }
  const fmtScore = (g, s) => (s == null ? '—' : `${s}${g.short}`);
  function recordBest(g, score) {
    if (!(score > 0)) return false;
    const prev = best[g.id];
    const better = prev == null || (g.lower ? score < prev : score > prev);
    if (better) {
      best[g.id] = score;
      try { localStorage.setItem(BEST_KEY, JSON.stringify(best)); } catch {}
    }
    return better;
  }
  function paintBests() {
    $$('[data-best]').forEach((el) => { const g = GAMES[el.dataset.best]; el.textContent = fmtScore(g, best[g.id]); });
  }

  /* ================= Drawing helpers ================= */
  function rr(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function gem(ctx, x, y, s, o = {}) {
    ctx.save();
    ctx.translate(x, y);
    if (o.rot) ctx.rotate(o.rot);
    ctx.save();
    ctx.rotate(Math.PI / 4);
    const g = ctx.createLinearGradient(-s / 2, -s / 2, s / 2, s / 2);
    g.addColorStop(0, '#6b92ff'); g.addColorStop(0.5, '#2a56ff'); g.addColorStop(1, '#0f2fc9');
    if (o.glow) { ctx.shadowColor = 'rgba(61,224,255,.8)'; ctx.shadowBlur = o.glow; }
    ctx.fillStyle = g;
    rr(ctx, -s / 2, -s / 2, s, s, s * 0.26);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = 'rgba(255,255,255,.55)';
    ctx.beginPath(); ctx.ellipse(-s * 0.12, -s * 0.38, s * 0.16, s * 0.07, -0.3, 0, Math.PI * 2); ctx.fill();
    if (o.chev) {
      ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.lineWidth = s * 0.1;
      const c = s * 0.2;
      ctx.strokeStyle = '#fff';
      ctx.beginPath(); ctx.moveTo(-c, -c * 0.05); ctx.lineTo(0, -c * 0.85); ctx.lineTo(c, -c * 0.05); ctx.stroke();
      ctx.strokeStyle = C.volt;
      ctx.beginPath(); ctx.moveTo(-c, c * 0.8); ctx.lineTo(0, 0); ctx.lineTo(c, c * 0.8); ctx.stroke();
    }
    ctx.restore();
  }
  function backdrop(ctx, W, H) {
    ctx.fillStyle = C.ink; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(234,242,255,.045)'; ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = -H; x < W + H; x += 64) { ctx.moveTo(x, 0); ctx.lineTo(x + H, H); ctx.moveTo(x + H, 0); ctx.lineTo(x, H); }
    ctx.stroke();
  }
  function centerText(ctx, text, x, y, font, color, alpha = 1) {
    ctx.save(); ctx.globalAlpha = alpha; ctx.font = font; ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y); ctx.restore();
  }
  function tracked(ctx, text, x, y, px, color, align = 'center', alpha = 1) {
    ctx.save(); ctx.globalAlpha = alpha; ctx.font = fm(px); ctx.fillStyle = color; ctx.textBaseline = 'middle';
    if ('letterSpacing' in ctx) ctx.letterSpacing = `${px * 0.2}px`;
    ctx.textAlign = align; ctx.fillText(text.toUpperCase(), x, y); ctx.restore();
  }
  function burst(list, x, y, color, n = 10) {
    for (let i = 0; i < n; i++) {
      const a = rand(0, Math.PI * 2), sp = rand(80, 260);
      list.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 80, life: rand(0.35, 0.7), color });
    }
  }
  function drawParts(ctx, list, dt) {
    for (const p of list) {
      p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 500 * dt;
      ctx.globalAlpha = clamp(p.life * 2, 0, 1); ctx.fillStyle = p.color;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(Math.PI / 4); ctx.fillRect(-3, -3, 6, 6); ctx.restore();
    }
    ctx.globalAlpha = 1;
    return list.filter((p) => p.life > 0);
  }

  /* ================= Game 1: Clear Head (focus defense) ================= */
  const clearHead = {
    id: 'clear', name: 'Clear Head', kind: 'Focus', unit: 'points', short: '', lower: false,
    how: ['Distractions drift in toward your drop.', 'Tap them away before they hit. Every hit drains focus.', 'Tap a glowing Mode drop to blast the screen clear.'],
    keys: 'Tap or click',
    start(api) {
      Object.assign(this, { api, items: [], parts: [], rings: [], score: 0, focus: 1, t: 0, spawnT: 0.5, boostT: rand(6, 9), combo: 0, comboT: 0, msg: null, hitFlash: 0, shake: 0 });
      api.score('0');
      api.loop((dt) => this.update(dt));
    },
    geom() { const { W, H } = this.api; return { cx: W / 2, cy: H / 2, core: Math.min(W, H) * 0.08 + 26 }; },
    spawn(kind) {
      const { W, H } = this.api;
      const { cx, cy } = this.geom();
      const a = rand(0, Math.PI * 2);
      // start just outside the visible edge, wherever that is on this screen
      const R = Math.min(Math.abs((W / 2 + 34) / (Math.cos(a) || 1e-6)), Math.abs((H / 2 + 34) / (Math.sin(a) || 1e-6)));
      const diff = Math.min(1, this.t / 70);
      const base = (85 + diff * 115) * clamp(Math.min(W, H) / 520, 0.75, 1.3);
      const T = { zz: { r: 30, sp: 0.75 }, ping: { r: 21, sp: 1.3 }, buzz: { r: 22, sp: 1 }, drop: { r: 26, sp: 0.6 } }[kind];
      this.items.push({ kind, x: cx + Math.cos(a) * R, y: cy + Math.sin(a) * R, r: T.r, sp: base * T.sp * rand(0.9, 1.12), wob: rand(0, 6), age: 0 });
    },
    say(text, color) { this.msg = { text, t: 1.1, color }; },
    update(dt) {
      const { cx, cy, core } = this.geom();
      this.t += dt;
      const diff = Math.min(1, this.t / 70);
      this.spawnT -= dt;
      if (this.spawnT <= 0) {
        const roll = Math.random();
        this.spawn(roll < 0.4 ? 'ping' : roll < 0.75 ? 'zz' : 'buzz');
        // later on, sometimes send two at once
        if (diff > 0.4 && Math.random() < diff * 0.35) this.spawn(Math.random() < 0.5 ? 'ping' : 'zz');
        this.spawnT = rand(0.75, 1.05) * (1 - diff * 0.55);
      }
      this.boostT -= dt;
      if (this.boostT <= 0) { this.spawn('drop'); this.boostT = rand(10, 15); }
      if (this.comboT > 0) { this.comboT -= dt; if (this.comboT <= 0) this.combo = 0; }

      for (const it of this.items) {
        it.age += dt;
        const dx = cx - it.x, dy = cy - it.y, d = Math.hypot(dx, dy) || 1;
        let vx = (dx / d) * it.sp, vy = (dy / d) * it.sp;
        if (it.kind === 'buzz') { const w = Math.sin(it.age * 7 + it.wob) * 110; vx += (-dy / d) * w; vy += (dx / d) * w; }
        it.x += vx * dt; it.y += vy * dt;
        if (d < core + it.r * 0.4) {
          it.dead = true;
          if (it.kind === 'drop') { this.focus = Math.min(1, this.focus + 0.08); this.say('Absorbed.', C.cyan); }
          else {
            this.focus -= it.kind === 'zz' ? 0.2 : 0.15;
            this.hitFlash = 0.35; this.shake = 0.25; this.combo = 0;
            this.say(it.kind === 'zz' ? 'Zz…' : it.kind === 'ping' ? 'Pinged.' : 'Buzzed.', C.ice);
            burst(this.parts, it.x, it.y, C.muted, 8);
          }
        }
      }
      this.items = this.items.filter((i) => !i.dead);
      this.draw(dt);
      if (this.focus <= 0) {
        this.focus = 0;
        this.api.end(this.score, this.score >= 80 ? 'Clear head.' : this.score >= 30 ? 'Locked in.' : 'Lost focus.');
      }
    },
    clearOne(it, blast) { it.dead = true; this.score++; burst(this.parts, it.x, it.y, blast ? C.volt : C.cyan, blast ? 10 : 8); },
    down(e, p) {
      let hit = null, bd = Infinity;
      for (const it of this.items) {
        const d = Math.hypot(it.x - p.x, it.y - p.y);
        if (d < it.r + 24 && d < bd) { bd = d; hit = it; }
      }
      if (!hit) { this.rings.push({ x: p.x, y: p.y, r: 6, grow: 60, life: 0.25, color: '234,242,255' }); return; }
      if (hit.kind === 'drop') {
        hit.dead = true;
        const cleared = this.items.filter((i) => !i.dead && i.kind !== 'drop');
        cleared.forEach((i) => this.clearOne(i, true));
        this.focus = Math.min(1, this.focus + 0.2);
        this.rings.push({ x: hit.x, y: hit.y, r: 20, grow: 900, life: 0.7, color: '198,255,61', w: 6 });
        burst(this.parts, hit.x, hit.y, C.volt, 26);
        this.say(cleared.length ? `Mode drop! +${cleared.length}` : 'Mode drop!', C.volt);
      } else {
        this.clearOne(hit);
        this.combo++; this.comboT = 1.1;
        if (this.combo >= 3) { this.score++; if (this.combo % 3 === 0) this.say(`Combo ×${this.combo}`, C.cyan); }
        this.rings.push({ x: hit.x, y: hit.y, r: hit.r, grow: 140, life: 0.35, color: '61,224,255' });
      }
      this.items = this.items.filter((i) => !i.dead);
      this.api.score(String(this.score));
    },
    drawItem(ctx, it) {
      const { x, y, r } = it;
      if (it.kind === 'zz') {
        ctx.fillStyle = 'rgba(143,163,217,.55)';
        ctx.beginPath(); ctx.arc(x - r * 0.45, y + r * 0.15, r * 0.55, 0, 7); ctx.arc(x + r * 0.1, y - r * 0.25, r * 0.65, 0, 7); ctx.arc(x + r * 0.55, y + r * 0.2, r * 0.48, 0, 7); ctx.fill();
        centerText(ctx, 'Zz', x + 2, y + 2, fd(Math.round(r * 0.8)), C.ink);
      } else if (it.kind === 'ping') {
        const pulse = 1 + Math.sin(it.age * 10) * 0.06;
        ctx.fillStyle = C.ice; ctx.beginPath(); ctx.arc(x, y, r * pulse, 0, 7); ctx.fill();
        ctx.beginPath(); ctx.moveTo(x - r * 0.35, y + r * 0.75); ctx.lineTo(x - r * 0.75, y + r * 1.15); ctx.lineTo(x + r * 0.05, y + r * 0.9); ctx.fill();
        centerText(ctx, '!', x, y + 2, fd(Math.round(r * 1.3)), C.ink);
      } else if (it.kind === 'buzz') {
        const jig = Math.sin(it.age * 40) * 1.5;
        ctx.save(); ctx.translate(x + jig, y);
        ctx.fillStyle = C.ink3; ctx.strokeStyle = C.ice; ctx.lineWidth = 2.5;
        rr(ctx, -r * 0.6, -r, r * 1.2, r * 2, 7); ctx.fill(); ctx.stroke();
        ctx.fillStyle = C.ice;
        for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.arc(i * r * 0.28, 0, 2.6, 0, 7); ctx.fill(); }
        ctx.strokeStyle = 'rgba(234,242,255,.55)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(-r * 0.95, -r * 0.4); ctx.lineTo(-r * 0.95, r * 0.4); ctx.moveTo(r * 0.95, -r * 0.4); ctx.lineTo(r * 0.95, r * 0.4); ctx.stroke();
        ctx.restore();
      } else {
        const s = r * 1.7 * (1 + Math.sin(it.age * 6) * 0.08);
        gem(ctx, x, y, s, { chev: true, glow: 26 });
        tracked(ctx, 'Tap', x, y + r + 16, 9, C.volt);
      }
    },
    draw(dt) {
      const { ctx, W, H } = this.api;
      const { cx, cy, core } = this.geom();
      backdrop(ctx, W, H);
      ctx.save();
      if (this.shake > 0) { this.shake -= dt; ctx.translate(rand(-5, 5), rand(-5, 5)); }
      // calm field around the drop, fades as focus drops
      const field = ctx.createRadialGradient(cx, cy, core, cx, cy, core * 5);
      field.addColorStop(0, `rgba(31,75,255,${0.06 + this.focus * 0.14})`); field.addColorStop(1, 'rgba(31,75,255,0)');
      ctx.fillStyle = field; ctx.fillRect(0, 0, W, H);
      // focus ring
      const rr2 = core + 12;
      ctx.lineCap = 'round'; ctx.lineWidth = 8;
      ctx.strokeStyle = C.ink3; ctx.beginPath(); ctx.arc(cx, cy, rr2, 0, Math.PI * 2); ctx.stroke();
      const low = this.focus < 0.3 && Math.floor(performance.now() / 180) % 2;
      ctx.strokeStyle = low ? C.ice : this.focus > 0.6 ? C.volt : C.cyan;
      ctx.beginPath(); ctx.arc(cx, cy, rr2, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0.001, this.focus)); ctx.stroke();
      gem(ctx, cx, cy, core * 1.25, { chev: true, glow: 22 });
      // distractions
      for (const it of this.items) this.drawItem(ctx, it);
      // rings + particles
      for (const r of this.rings) {
        r.life -= dt; r.r += r.grow * dt;
        ctx.strokeStyle = `rgba(${r.color},${clamp(r.life * 2.4, 0, 1)})`; ctx.lineWidth = r.w || 3;
        ctx.beginPath(); ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2); ctx.stroke();
      }
      this.rings = this.rings.filter((r) => r.life > 0);
      this.parts = drawParts(ctx, this.parts, dt);
      ctx.restore();
      // HUD text
      tracked(ctx, 'Focus', cx, cy + rr2 + 22, 10, C.muted);
      if (this.combo >= 3) tracked(ctx, `Combo ×${this.combo}`, W / 2, 26, 11, C.cyan);
      if (this.t < 3.5) tracked(ctx, 'Tap the distractions', W / 2, cy - rr2 - 40, 12, C.ice, 'center', clamp(3.5 - this.t, 0, 1));
      if (this.msg && this.msg.t > 0) { this.msg.t -= dt; centerText(ctx, this.msg.text.toUpperCase(), W / 2, H * 0.16, fd(44), this.msg.color, clamp(this.msg.t * 1.6, 0, 1)); }
      if (this.hitFlash > 0) { this.hitFlash -= dt; ctx.fillStyle = `rgba(143,163,217,${this.hitFlash * 0.4})`; ctx.fillRect(0, 0, W, H); }
    },
  };

  /* ================= Game 2: Fill the Pouch (catch) ================= */
  const pouch = {
    id: 'pouch', name: 'Fill the Pouch', kind: 'Catch', unit: 'drops caught', short: '', lower: false,
    how: ['Slide the pouch to catch falling drops.', 'Dodge the grey Zz clouds.', 'Miss a drop or catch a Zz: lose a life. You have three.'],
    keys: 'Drag · move the mouse · or ← →',
    start(api) {
      Object.assign(this, { api, px: api.W / 2, tx: null, left: false, right: false, items: [], parts: [], score: 0, lives: 3, spawnT: 0.4, t: 0, flash: 0, msg: null });
      api.score('0');
      api.loop((dt) => this.update(dt));
    },
    say(text, color = C.ice) { this.msg = { text, t: 1.3, color }; },
    hurt(text) { this.lives--; this.flash = 0.4; this.say(text, C.ice); },
    update(dt) {
      const { W, H } = this.api;
      this.t += dt;
      const pw = clamp(W * 0.2, 84, 120), ph = 66, py = H - ph - 18;
      if (this.left !== this.right) { this.px += (this.right ? 1 : -1) * Math.max(460, W * 0.95) * dt; this.tx = null; }
      else if (this.tx != null) this.px += (this.tx - this.px) * Math.min(1, dt * 16);
      this.px = clamp(this.px, pw / 2 + 6, W - pw / 2 - 6);

      const diff = Math.min(1, this.t / 50);
      this.spawnT -= dt;
      if (this.spawnT <= 0) {
        const fog = this.t > 3 && Math.random() < 0.16 + diff * 0.18;
        const speed = (150 + diff * 230) * rand(0.85, 1.15) * clamp(H / 560, 0.8, 1.4);
        this.items.push({ x: rand(30, W - 30), y: -30, vy: speed, fog, r: fog ? 26 : 16, spin: rand(-2, 2), rot: 0 });
        this.spawnT = 0.8 - diff * 0.45;
      }
      for (const it of this.items) {
        it.y += it.vy * dt; it.rot += it.spin * dt;
        if (it.done) continue;
        const inX = Math.abs(it.x - this.px) < pw / 2 + it.r * 0.5;
        if (inX && it.y + it.r * 0.6 >= py && it.y < py + 26) {
          it.done = true;
          if (it.fog) this.hurt('Zz. Shake it off.');
          else {
            this.score++;
            burst(this.parts, it.x, py, this.score % 5 === 0 ? C.volt : C.cyan, 8);
            this.api.score(String(this.score));
            if (this.score === 30) this.say('Pouch full! Keep going.', C.volt);
            else if (this.score > 30 && this.score % 30 === 0) this.say(`${this.score / 30} pouches!`, C.volt);
          }
        } else if (it.y - it.r > H) {
          it.done = true;
          if (!it.fog) this.hurt('Missed one.');
        }
      }
      this.items = this.items.filter((i) => !i.done);
      this.draw(dt, pw, ph, py);
      if (this.lives <= 0) this.api.end(this.score, this.score >= 30 ? 'Pouch full.' : 'Out of lives.');
    },
    draw(dt, pw, ph, py) {
      const { ctx, W, H } = this.api;
      backdrop(ctx, W, H);
      // items
      for (const it of this.items) {
        if (it.fog) {
          ctx.fillStyle = 'rgba(143,163,217,.38)';
          ctx.beginPath(); ctx.arc(it.x - 12, it.y + 4, 15, 0, 7); ctx.arc(it.x + 4, it.y - 6, 18, 0, 7); ctx.arc(it.x + 16, it.y + 6, 13, 0, 7); ctx.fill();
          centerText(ctx, 'Zz', it.x + 2, it.y + 1, fd(22), C.ink);
        } else gem(ctx, it.x, it.y, it.r * 1.9, { rot: it.rot * 0.15 });
      }
      // pouch
      const x = this.px - pw / 2;
      ctx.save();
      ctx.shadowColor = 'rgba(31,75,255,.6)'; ctx.shadowBlur = 24;
      ctx.fillStyle = C.ink2; rr(ctx, x, py, pw, ph, 14); ctx.fill();
      ctx.restore();
      const fill = Math.min(1, (this.score % 30 || (this.score ? 30 : 0)) / 30);
      ctx.save(); rr(ctx, x, py, pw, ph, 14); ctx.clip();
      ctx.fillStyle = 'rgba(31,75,255,.55)'; ctx.fillRect(x, py + ph * (1 - fill), pw, ph * fill);
      ctx.restore();
      ctx.lineWidth = 3; ctx.strokeStyle = C.cyan; rr(ctx, x, py, pw, ph, 14); ctx.stroke();
      ctx.fillStyle = 'rgba(234,242,255,.25)'; ctx.fillRect(x + 8, py + 9, pw - 16, 3);
      centerText(ctx, 'MODE', this.px, py + ph * 0.52, fd(Math.round(pw * 0.26)), '#fff');
      tracked(ctx, `${Math.min(this.score, 30)}/30`, this.px, py + ph * 0.8, 9, C.ice, 'center', 0.8);
      // particles
      this.parts = drawParts(ctx, this.parts, dt);
      // lives
      for (let i = 0; i < 3; i++) {
        ctx.globalAlpha = i < this.lives ? 1 : 0.18;
        gem(ctx, W - 26 - i * 30, 26, 18);
      }
      ctx.globalAlpha = 1;
      if (this.t < 3.5) tracked(ctx, 'Catch the drops', W / 2, H * 0.4, 12, C.ice, 'center', clamp(3.5 - this.t, 0, 1));
      if (this.msg && this.msg.t > 0) { this.msg.t -= dt; centerText(ctx, this.msg.text.toUpperCase(), W / 2, H * 0.34, fd(44), this.msg.color, clamp(this.msg.t * 1.5, 0, 1)); }
      if (this.flash > 0) { this.flash -= dt; ctx.fillStyle = `rgba(234,242,255,${this.flash * 0.35})`; ctx.fillRect(0, 0, W, H); }
    },
    down(e, p) { this.tx = p.x; },
    move(e, p) { this.tx = p.x; },
    key(k, down) {
      if (k === 'ArrowLeft' || k === 'a') this.left = down;
      if (k === 'ArrowRight' || k === 'd') this.right = down;
    },
  };

  /* ================= Game 3: Lock In (timing) ================= */
  const lock = {
    id: 'lock', name: 'Lock In', kind: 'Timing', unit: 'points', short: '', lower: false,
    how: ['A drop slides back and forth.', 'Tap when it sits inside the Volt zone.', 'Dead center scores double. One miss ends it.'],
    keys: 'Tap · click · or Space',
    start(api) {
      Object.assign(this, { api, p: 0.05, dir: 1, speed: 0.55, c: 0.5, w: 0.26, score: 0, streak: 0, fb: null, pulse: 0, rings: [], parts: [], t: 0, missX: null });
      this.newZone();
      api.score('0');
      api.loop((dt) => this.update(dt));
    },
    newZone() {
      let c, tries = 0;
      do { c = rand(this.w / 2 + 0.03, 1 - this.w / 2 - 0.03); tries++; } while (Math.abs(c - this.p) < 0.25 && tries < 20);
      this.c = c;
    },
    geom() { const { W, H } = this.api; const x0 = Math.max(36, W * 0.08), x1 = W - x0; return { x0, x1, y: H * 0.55, len: x1 - x0 }; },
    update(dt) {
      this.t += dt;
      this.p += this.dir * this.speed * dt;
      if (this.p >= 1) { this.p = 1; this.dir = -1; }
      if (this.p <= 0) { this.p = 0; this.dir = 1; }
      this.pulse = Math.max(0, this.pulse - dt * 2.5);
      this.draw(dt);
    },
    press() {
      const d = Math.abs(this.p - this.c);
      const g = this.geom(), mx = g.x0 + this.p * g.len;
      if (d <= this.w / 2) {
        const perfect = d <= this.w * 0.14;
        this.score += perfect ? 2 : 1; this.streak++;
        this.fb = { text: perfect ? 'Perfect' : ['Locked', 'Dialed', 'Clean', 'Sharp'][this.streak % 4], t: 0.9, color: perfect ? C.volt : C.cyan };
        this.pulse = 1; this.rings.push({ x: mx, y: g.y, r: 20, life: 0.6 });
        burst(this.parts, mx, g.y, perfect ? C.volt : C.cyan, perfect ? 16 : 8);
        this.w = Math.max(0.05, this.w * 0.9);
        this.speed = Math.min(2.3, this.speed * 1.07);
        this.newZone();
        this.api.score(String(this.score));
      } else {
        this.missX = mx;
        this.draw(0);
        this.api.end(this.score, this.score >= 25 ? 'In the zone.' : this.score >= 10 ? 'Locked in.' : 'Lost focus.');
      }
    },
    draw(dt) {
      const { ctx, W, H } = this.api;
      const g = this.geom();
      backdrop(ctx, W, H);
      // focus vignette tightens as you score
      const tight = clamp(this.score / 30, 0, 1);
      const vg = ctx.createRadialGradient(W / 2, g.y, 40, W / 2, g.y, Math.max(W, H) * (0.9 - tight * 0.4));
      vg.addColorStop(0, 'rgba(31,75,255,.16)'); vg.addColorStop(1, 'rgba(5,16,43,0)');
      ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
      // track
      ctx.fillStyle = C.ink3; rr(ctx, g.x0, g.y - 9, g.len, 18, 9); ctx.fill();
      // zone
      const zx = g.x0 + (this.c - this.w / 2) * g.len, zw = this.w * g.len;
      ctx.save(); ctx.shadowColor = 'rgba(198,255,61,.7)'; ctx.shadowBlur = 18 + this.pulse * 20;
      ctx.fillStyle = C.volt; rr(ctx, zx, g.y - 14, zw, 28, 9); ctx.fill(); ctx.restore();
      ctx.fillStyle = 'rgba(5,16,43,.35)'; ctx.fillRect(g.x0 + this.c * g.len - 1.5, g.y - 14, 3, 28);
      // rings + marker
      for (const r of this.rings) { r.life -= dt; r.r += 160 * dt; ctx.strokeStyle = `rgba(61,224,255,${clamp(r.life * 1.6, 0, 1)})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(r.x, r.y, r.r, 0, 7); ctx.stroke(); }
      this.rings = this.rings.filter((r) => r.life > 0);
      const mx = this.missX ?? g.x0 + this.p * g.len;
      gem(ctx, mx, g.y, 40, { chev: true, glow: 18 });
      this.parts = drawParts(ctx, this.parts, dt);
      // text
      if (this.score === 0 && this.t < 6) tracked(ctx, 'Tap inside the Volt', W / 2, g.y + 64, 12, C.ice, 'center', 0.8);
      tracked(ctx, `Streak ${this.streak}`, W / 2, g.y - 110, 12, C.muted);
      if (this.fb && this.fb.t > 0) { this.fb.t -= dt; centerText(ctx, this.fb.text.toUpperCase(), W / 2, g.y - 64, fd(52 + (1 - this.fb.t) * 10), this.fb.color, clamp(this.fb.t * 1.6, 0, 1)); }
      if (this.missX != null) centerText(ctx, 'MISSED', W / 2, g.y - 64, fd(56), C.ice);
    },
    down() { this.press(); },
    key(k, down) { if (down && (k === ' ' || k === 'Enter')) this.press(); },
  };

  /* ================= Game 4: Step Up (climb) ================= */
  const climb = {
    id: 'climb', name: 'Step Up', kind: 'Climb', unit: 'steps', short: '', lower: false,
    how: ['The next step is left or right.', 'Tap that side to step up.', 'Every step refuels your drive. Wrong side or empty tank ends it.'],
    keys: 'Tap left / right side · or ← →',
    start(api) {
      Object.assign(this, { api, steps: [0], i: 0, cam: 0, px: api.W / 2, energy: 1, started: false, over: false, parts: [], msg: null, shake: 0, wrong: null });
      for (let k = 0; k < 60; k++) this.steps.push(Math.random() < 0.5 ? -1 : 1);
      api.score('0');
      api.loop((dt) => this.update(dt));
    },
    lay() { const { W, H } = this.api; return { stepH: clamp(H / 8.5, 52, 86), off: clamp(W * 0.18, 70, 150), base: H * 0.74 }; },
    stepPos(k, L) { const { W } = this.api; return { x: W / 2 + this.steps[k] * L.off, y: L.base - (k - this.cam) * L.stepH }; },
    move(side) {
      if (this.over) return;
      this.started = true;
      const next = this.steps[this.i + 1];
      if (side === next) {
        this.i++;
        this.energy = Math.min(1, this.energy + 0.085);
        this.api.score(String(this.i));
        const L = this.lay(), p = this.stepPos(this.i, L);
        burst(this.parts, p.x, p.y, this.i % 10 === 0 ? C.volt : C.cyan, this.i % 10 === 0 ? 14 : 5);
        if (this.i % 25 === 0) this.msg = { text: ['Climbing.', 'Full drive.', 'In the zone.', 'Top mode.'][Math.min(3, this.i / 25 - 1)], t: 1.3 };
        if (this.steps.length - this.i < 30) for (let k = 0; k < 40; k++) this.steps.push(Math.random() < 0.5 ? -1 : 1);
      } else {
        this.over = true; this.shake = 0.35; this.wrong = side;
        this.draw(0);
        this.api.end(this.i, 'Wrong step.');
      }
    },
    update(dt) {
      if (this.started && !this.over) {
        this.energy -= (0.2 + Math.min(0.55, this.i * 0.006)) * dt;
        if (this.energy <= 0) { this.energy = 0; this.over = true; this.draw(dt); this.api.end(this.i, 'Out of drive.'); return; }
      }
      this.cam += (this.i - this.cam) * Math.min(1, dt * 14);
      this.draw(dt);
    },
    draw(dt) {
      const { ctx, W, H } = this.api;
      const L = this.lay();
      backdrop(ctx, W, H);
      ctx.save();
      if (this.shake > 0) { this.shake -= dt; ctx.translate(rand(-6, 6), rand(-4, 4)); }
      // tap halves hint
      if (!this.started) {
        ctx.fillStyle = 'rgba(234,242,255,.04)'; ctx.fillRect(0, 0, W / 2 - 1, H);
        tracked(ctx, '◀ Left', W * 0.25, H - 28, 11, C.muted); tracked(ctx, 'Right ▶', W * 0.75, H - 28, 11, C.muted);
      }
      const from = Math.max(0, Math.floor(this.cam) - 3), to = Math.floor(this.cam + H / L.stepH + 2);
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      for (let k = to; k >= from; k--) {
        if (k >= this.steps.length) continue;
        const p = this.stepPos(k, L);
        if (p.y < -40 || p.y > H + 40) continue;
        const w = Math.min(70, L.off * 0.8), hgt = w * 0.32;
        let color = k < this.i ? 'rgba(234,242,255,.28)' : k === this.i + 1 ? C.cyan : k % 10 === 0 ? C.volt : C.ice;
        if (k > this.i + 1) ctx.globalAlpha = clamp(1 - (k - this.i - 1) * 0.08, 0.35, 1);
        ctx.strokeStyle = color; ctx.lineWidth = 9;
        if (k === this.i + 1) { ctx.shadowColor = 'rgba(61,224,255,.8)'; ctx.shadowBlur = 16; }
        ctx.beginPath(); ctx.moveTo(p.x - w / 2, p.y + hgt / 2); ctx.lineTo(p.x, p.y - hgt / 2); ctx.lineTo(p.x + w / 2, p.y + hgt / 2); ctx.stroke();
        ctx.shadowBlur = 0; ctx.globalAlpha = 1;
        if (k > 0 && k % 25 === 0) tracked(ctx, `${k}`, p.x + (this.steps[k] < 0 ? -w : w), p.y, 10, C.volt, this.steps[k] < 0 ? 'right' : 'left');
      }
      // player
      const cur = this.stepPos(this.i, L);
      this.px += (cur.x - this.px) * Math.min(1, (dt || 0.016) * 18);
      gem(ctx, this.px, cur.y - 30, 38, { chev: true, glow: 16 });
      if (this.wrong) centerText(ctx, '✕', W / 2 + this.wrong * L.off, cur.y - L.stepH, fd(60), C.ice);
      this.parts = drawParts(ctx, this.parts, dt);
      ctx.restore();
      // drive meter
      const mw = Math.min(320, W - 48), mx = (W - mw) / 2, my = 22;
      tracked(ctx, 'Drive', mx, my + 4, 10, C.muted, 'left');
      ctx.fillStyle = C.ink3; rr(ctx, mx + 56, my - 3, mw - 56, 14, 7); ctx.fill();
      const low = this.energy < 0.25;
      ctx.fillStyle = low && Math.floor(performance.now() / 160) % 2 ? C.ice : this.energy > 0.5 ? C.volt : C.cyan;
      rr(ctx, mx + 56, my - 3, Math.max(14, (mw - 56) * this.energy), 14, 7); ctx.fill();
      if (this.msg && this.msg.t > 0) { this.msg.t -= dt; centerText(ctx, this.msg.text.toUpperCase(), W / 2, H * 0.2, fd(46), C.volt, clamp(this.msg.t * 1.5, 0, 1)); }
    },
    down(e, p) { this.move(p.x < this.api.W / 2 ? -1 : 1); },
    key(k, down) {
      if (!down) return;
      if (k === 'ArrowLeft' || k === 'a') this.move(-1);
      if (k === 'ArrowRight' || k === 'd') this.move(1);
    },
  };

  // Deep-mode games live in games-pro.js and are built with the same drawing kit.
  const PRO = typeof window.MODE_PRO_GAMES === 'function'
    ? window.MODE_PRO_GAMES({ C, fd, fm, clamp, rand, rr, gem, backdrop, centerText, tracked, burst, drawParts })
    : {};
  const GAMES = { clear: clearHead, pouch, lock, climb, ...PRO };

  /* ================= Engine ================= */
  const dlg = $('#arcade');
  const stage = $('#stage');
  const canvas = $('#canvas');
  const ctx = canvas.getContext('2d');
  const domLayer = $('#domLayer');
  const overlay = $('#overlay');
  const hud = $('#hudScore');
  const pad = $('#pad');
  let W = 0, H = 0, game = null, running = false, raf = 0;

  // Shared held-input state for games that read controls each frame (pad / halves games)
  const input = { left: false, right: false, jump: false, fire: false, special: false };
  const resetInput = () => { Object.keys(input).forEach((k) => { input[k] = false; }); halfPointers.clear(); };
  const halfPointers = new Map();
  const DEFAULT_KEYMAP = { ArrowLeft: 'left', a: 'left', ArrowRight: 'right', d: 'right', ArrowUp: 'jump', w: 'jump', ' ': 'jump' };
  const PAD_LABEL = {
    left: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>',
    right: '<svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>',
    jump: '<span>Jump</span>',
    fire: '<span>Fire</span>',
    special: '<span>Mode</span>',
  };
  function setupPad(g) {
    pad.innerHTML = '';
    pad.classList.toggle('is-on', !!(g && g.pad));
    if (!g || !g.pad) return;
    const left = document.createElement('div'); left.className = 'pad__group';
    const right = document.createElement('div'); right.className = 'pad__group';
    g.pad.forEach((k) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = `pad__btn pad__btn--${k}`; b.innerHTML = PAD_LABEL[k];
      b.setAttribute('aria-label', k);
      const on = (e) => { e.preventDefault(); e.stopPropagation(); input[k] = true; b.classList.add('is-down'); try { b.setPointerCapture(e.pointerId); } catch {} };
      const off = (e) => { e.stopPropagation(); input[k] = false; b.classList.remove('is-down'); };
      b.addEventListener('pointerdown', on);
      ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((ev) => b.addEventListener(ev, off));
      b.addEventListener('contextmenu', (e) => e.preventDefault());
      (k === 'left' || k === 'right' ? left : right).appendChild(b);
    });
    pad.append(left, right);
  }

  function resize() {
    const r = stage.getBoundingClientRect();
    if (!r.width) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    W = r.width; H = r.height;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (game && !game.dom && !running) idle();
  }
  new ResizeObserver(resize).observe(stage);

  const api = {
    ctx, dom: domLayer, input,
    get W() { return W; }, get H() { return H; },
    score(t) { hud.textContent = t; },
    loop(fn) {
      let last = performance.now();
      const step = (now) => {
        if (!running) return;
        const dt = Math.min(0.05, (now - last) / 1000); last = now;
        fn(dt);
        if (running) raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    },
    end(score, reason) {
      if (!running) return;
      running = false; cancelAnimationFrame(raf);
      const g = game;
      setTimeout(() => {
        if (g !== game) return;
        g.stop && g.stop();
        const isBest = recordBest(g, score);
        paintBests();
        hud.textContent = fmtScore(g, score);
        showOver(g, score, reason, isBest);
      }, g.dom ? 0 : 650);
    },
  };

  function idle() {
    backdrop(ctx, W, H);
    if (game && !game.dom) gem(ctx, W / 2, H / 2, Math.min(W, H) * 0.22, { chev: true, glow: 30 });
  }

  function showIntro(g) {
    overlay.hidden = false;
    overlay.innerHTML = `
      <div class="ov">
        <p class="label label--volt">${g.kind}</p>
        <p class="display ov__title">${g.name}</p>
        <ul class="ov__how">${g.how.map((h, i) => `<li><b>${i + 1}</b><span>${h}</span></li>`).join('')}</ul>
        <p class="label ov__keys">${g.keys}</p>
        <div class="ov__row"><button class="btn btn--volt" data-act="play">Play</button></div>
        ${best[g.id] != null ? `<p class="label ov__best">Your best: ${fmtScore(g, best[g.id])}</p>` : ''}
      </div>`;
    $('[data-act="play"]', overlay).focus();
  }
  function showOver(g, score, reason, isBest) {
    overlay.hidden = false;
    overlay.innerHTML = `
      <div class="ov">
        <p class="label label--volt">${reason}</p>
        <p class="display ov__score">${score}</p>
        <p class="label ov__unit">${g.unit}</p>
        ${isBest ? '<p class="label ov__new">New best</p>' : `<p class="label ov__best">Best: ${fmtScore(g, best[g.id])}</p>`}
        <div class="ov__row">
          <button class="btn btn--volt" data-act="play">Play again</button>
          <button class="btn btn--ghost" data-act="menu">All games</button>
        </div>
        <a class="label ov__shop" href="product.html">Get the real drops →</a>
      </div>`;
    $('[data-act="play"]', overlay).focus();
  }
  overlay.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]');
    if (!b) return;
    if (b.dataset.act === 'play') play();
    if (b.dataset.act === 'menu') close();
  });
  // keep clicks on the overlay from reaching the game
  overlay.addEventListener('pointerdown', (e) => e.stopPropagation());

  function open(id) {
    game = GAMES[id];
    $('#gTitle').textContent = game.name;
    $('#gKind').textContent = game.kind;
    hud.textContent = best[game.id] != null ? `Best ${fmtScore(game, best[game.id])}` : '—';
    domLayer.className = 'arcade__dom';
    setupPad(game);
    if (!dlg.open) dlg.showModal();
    resize(); idle();
    showIntro(game);
  }
  function play() {
    overlay.hidden = true; overlay.innerHTML = '';
    hud.textContent = '0';
    resize(); // make sure the canvas matches the stage before the game reads W/H
    resetInput();
    running = true;
    stage.focus({ preventScroll: true });
    game.start(api);
  }
  function stopGame() {
    if (running) { running = false; cancelAnimationFrame(raf); }
    resetInput();
    if (game && game.stop) game.stop();
  }
  function close() { stopGame(); game = null; dlg.close(); }
  // Escape closes the dialog natively; the event can land after a quick reopen, so check it's still closed.
  dlg.addEventListener('close', () => { if (!dlg.open) { stopGame(); game = null; } });
  $('#gClose').addEventListener('click', close);
  dlg.addEventListener('click', (e) => { if (e.target === dlg) close(); });

  // Input → current game
  const local = (e) => { const r = stage.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  stage.tabIndex = -1;
  // iOS shows its magnifier / selection loupe on long presses unless the native touch is cancelled.
  // Pointer events still fire, so the game and touch pad keep working; the menu overlay keeps normal taps.
  const blockNativeTouch = (e) => { if (!e.target.closest('.arcade__overlay')) e.preventDefault(); };
  ['touchstart', 'touchmove', 'touchend'].forEach((ev) => stage.addEventListener(ev, blockNativeTouch, { passive: false }));
  stage.addEventListener('pointerdown', (e) => {
    if (!running) return;
    if (game.halves) {
      // hold the left or right half of the screen to steer
      e.preventDefault();
      const side = local(e).x < W / 2 ? 'left' : 'right';
      input[side] = true; halfPointers.set(e.pointerId, side);
      try { stage.setPointerCapture(e.pointerId); } catch {}
      return;
    }
    if (game.down) { e.preventDefault(); game.down(e, local(e)); }
  });
  const releaseHalf = (e) => {
    const side = halfPointers.get(e.pointerId);
    if (!side) return;
    halfPointers.delete(e.pointerId);
    if (![...halfPointers.values()].includes(side)) input[side] = false;
  };
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((ev) => stage.addEventListener(ev, releaseHalf));
  stage.addEventListener('pointermove', (e) => { if (running && game.move) game.move(e, local(e)); });
  stage.addEventListener('contextmenu', (e) => e.preventDefault());
  const GAME_KEYS = [' ', 'Enter', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'a', 'd', 'w'];
  const mapKey = (key) => { const m = game.keymap || DEFAULT_KEYMAP; return m[key] || m[key.toLowerCase()]; };
  addEventListener('keydown', (e) => {
    if (!dlg.open || !running) return;
    const held = (game.pad || game.halves) && mapKey(e.key);
    if (GAME_KEYS.includes(e.key) || held) e.preventDefault();
    if (held) { input[held] = true; return; }
    if (e.repeat) return;
    game.key && game.key(e.key, true);
  });
  addEventListener('keyup', (e) => {
    if (!dlg.open || !running) return;
    const held = (game.pad || game.halves) && mapKey(e.key);
    if (held) { input[held] = false; return; }
    if (game.key) game.key(e.key, false);
  });
  // leaving the tab ends any held input
  addEventListener('blur', () => { resetInput(); if (game === pouch) { pouch.left = pouch.right = false; } });

  /* ================= Hub ================= */
  $$('.gcard').forEach((card) => card.addEventListener('click', () => open(card.dataset.game)));
  $$('[data-play]').forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); open(b.dataset.play); }));
  paintBests();

  // Deep link: games.html#lock opens that game
  const hash = location.hash.slice(1);
  if (GAMES[hash]) document.fonts.ready.then(() => open(hash));
})();
