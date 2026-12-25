/* Six original arcade games on a 960x540 canvas.
   Written for the TV's 2017-era engine: ES6 only, glows are pre-drawn sprites, no shadowBlur in the loop.
   Each game: step(dt, k) with k = {l,r,u,d held; ok = pressed this frame}, draw(c), hud(), over, score. */
var Arcade = (function () {
  'use strict';
  var W = 960, H = 540, PI2 = Math.PI * 2;
  var sfx = function () {};
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function mk(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

  var glows = {};
  function glow(c, x, y, r, col, a) {
    var g = glows[col];
    if (!g) {
      g = glows[col] = mk(64, 64);
      var q = g.getContext('2d'), rg = q.createRadialGradient(32, 32, 0, 32, 32, 32);
      rg.addColorStop(0, col); rg.addColorStop(1, 'rgba(0,0,0,0)');
      q.globalAlpha = 0.9; q.fillStyle = rg; q.fillRect(0, 0, 64, 64);
    }
    c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = a === undefined ? 0.6 : a;
    c.drawImage(g, x - r, y - r, r * 2, r * 2); c.restore();
  }
  function sprite(rows, pal, s) {
    var c = mk(rows[0].length * s, rows.length * s), q = c.getContext('2d');
    rows.forEach(function (row, y) {
      for (var x = 0; x < row.length; x++) if (pal[row[x]]) { q.fillStyle = pal[row[x]]; q.fillRect(x * s, y * s, s, s); }
    });
    return c;
  }
  function poly(c, col, p) {
    c.fillStyle = col; c.beginPath(); c.moveTo(p[0], p[1]);
    for (var i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
    c.closePath(); c.fill();
  }

  /* particles shared by the games */
  function Bits() { this.a = []; }
  Bits.prototype.burst = function (x, y, cols, n, sp) {
    for (var i = 0; i < n && this.a.length < 260; i++) {
      var t = rnd(0, PI2), v = rnd(sp * 0.2, sp);
      this.a.push({ x: x, y: y, vx: Math.cos(t) * v, vy: Math.sin(t) * v, t: rnd(0.3, 0.9), m: 0.9, c: pick(cols), s: pick([3, 4, 6]) });
    }
  };
  Bits.prototype.step = function (dt, g) {
    this.a = this.a.filter(function (p) { p.t -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (g || 0) * dt; return p.t > 0; });
  };
  Bits.prototype.draw = function (c) {
    this.a.forEach(function (p) { c.globalAlpha = clamp(p.t / p.m * 1.6, 0, 1); c.fillStyle = p.c; c.fillRect(p.x - p.s / 2, p.y - p.s / 2, p.s, p.s); });
    c.globalAlpha = 1;
  };

  var ALIENS = [
    ['..a......a..', '...a....a...', '..aaaaaaaa..', '.aawaaaawaa.', 'aaaaaaaaaaaa', 'a.aaaaaaaa.a', 'a.a......a.a', '...aa..aa...'],
    ['....aaaa....', '.aaaaaaaaaa.', 'aaaaaaaaaaaa', 'aawwaaaawwaa', 'aaaaaaaaaaaa', '..aa.aa.aa..', '.aa.a..a.aa.', 'aa........aa'],
    ['.....aa.....', '....aaaa....', '...aaaaaa...', '..awwaawwa..', '..aaaaaaaa..', '....a..a....', '...a.aa.a...', '..a.a..a.a..']
  ];
  var ACOL = ['#ff4f8b', '#ffc23d', '#45e0ff'];
  var SHIP = ['......w......', '......w......', '.....wcw.....', '.....wcw.....', '....wwcww....', '....wwwww....', '.r..wbwbw..r.', '.w.wwbwbww.w.', '.wwwwwwwwwww.', 'wwwbwwwwwbwww', 'wwb..www..bww', 'w....r.r....w'];
  var SHIPPAL = { w: '#eef3ff', c: '#45e0ff', b: '#5b6cff', r: '#ff4f5e' };

  /* ───────────── Night Drive ───────────── */
  var SKY = null, HILLS = null, PALM = null, CARS = null;
  function carSprite(body, dark) {
    var c = mk(150, 84), q = c.getContext('2d');
    q.fillStyle = 'rgba(0,0,0,.55)'; q.beginPath(); q.ellipse(75, 77, 72, 7, 0, 0, PI2); q.fill();
    q.fillStyle = '#0b0912'; q.fillRect(12, 56, 26, 24); q.fillRect(112, 56, 26, 24);
    poly(q, dark, [34, 30, 46, 6, 104, 6, 116, 30]);
    poly(q, '#1a1430', [41, 28, 50, 10, 100, 10, 109, 28]);
    poly(q, 'rgba(255,170,210,.55)', [52, 26, 60, 11, 74, 11, 64, 26]);
    poly(q, body, [6, 36, 24, 28, 126, 28, 144, 36, 146, 62, 4, 62]);
    poly(q, dark, [4, 50, 146, 50, 142, 68, 8, 68]);
    q.fillStyle = '#14101f'; q.fillRect(14, 39, 122, 13);
    q.fillStyle = '#ff2b45'; q.fillRect(17, 41, 36, 9); q.fillRect(97, 41, 36, 9);
    q.fillStyle = '#ffb3a0'; q.fillRect(21, 43, 14, 3); q.fillRect(115, 43, 14, 3);
    q.fillStyle = '#f3e9ff'; q.fillRect(62, 54, 26, 9);
    q.fillStyle = 'rgba(255,255,255,.55)'; q.fillRect(26, 29, 98, 2);
    return c;
  }
  function driveArt() {
    if (SKY) return;
    SKY = mk(W, 300); var q = SKY.getContext('2d'), g = q.createLinearGradient(0, 0, 0, 300);
    g.addColorStop(0, '#0d0628'); g.addColorStop(0.45, '#47106b'); g.addColorStop(0.8, '#d02c7c'); g.addColorStop(1, '#ff9a5a');
    q.fillStyle = g; q.fillRect(0, 0, W, 300);
    for (var i = 0; i < 120; i++) { q.fillStyle = 'rgba(255,255,255,' + rnd(0.2, 0.9) + ')'; var z = Math.random() < 0.15 ? 3 : 2; q.fillRect(rnd(0, W), rnd(0, 130), z, z); }
    var sg = q.createRadialGradient(480, 190, 60, 480, 190, 260); sg.addColorStop(0, 'rgba(255,150,120,.7)'); sg.addColorStop(1, 'rgba(255,80,140,0)');
    q.fillStyle = sg; q.fillRect(200, 0, 560, 300);
    var sun = mk(240, 240), s = sun.getContext('2d'), h = s.createLinearGradient(0, 0, 0, 240);
    h.addColorStop(0, '#fff3a6'); h.addColorStop(0.45, '#ffb347'); h.addColorStop(1, '#ff3d81');
    s.fillStyle = h; s.beginPath(); s.arc(120, 120, 118, 0, PI2); s.fill();
    s.globalCompositeOperation = 'destination-out';
    for (i = 0; i < 7; i++) s.fillRect(0, 112 + i * 18, 240, 3 + i * 1.6);
    q.drawImage(sun, 360, 66);
    HILLS = mk(W * 2, 110); q = HILLS.getContext('2d');
    [['#5a1a74', 50, 34, 0], ['#2b0d4a', 74, 26, 9]].forEach(function (L) {
      q.fillStyle = L[0]; q.beginPath(); q.moveTo(0, 110);
      for (var x = 0; x <= W * 2; x += 24) {
        var t = x / (W * 2) * PI2;
        q.lineTo(x, L[1] - Math.abs(Math.sin(t * 7 + L[3])) * L[2] - Math.abs(Math.sin(t * 19 + L[3])) * L[2] * 0.5);
      }
      q.lineTo(W * 2, 110); q.fill();
    });
    PALM = mk(150, 240); q = PALM.getContext('2d');
    q.strokeStyle = '#1c0a33'; q.lineCap = 'round'; q.lineWidth = 10; q.beginPath(); q.moveTo(70, 240); q.quadraticCurveTo(62, 140, 80, 62); q.stroke();
    q.strokeStyle = '#ff5fa8'; q.lineWidth = 2; q.beginPath(); q.moveTo(75, 236); q.quadraticCurveTo(67, 140, 85, 64); q.stroke();
    [[4, 60], [14, 22], [50, 4], [104, 4], [142, 26], [148, 66], [30, 96], [126, 100]].forEach(function (p) {
      q.fillStyle = '#250d42'; q.beginPath(); q.moveTo(80, 60); q.quadraticCurveTo((80 + p[0]) / 2, p[1] - 22, p[0], p[1] + 14); q.quadraticCurveTo((80 + p[0]) / 2, p[1] + 12, 80, 60); q.fill();
      q.strokeStyle = '#25d7d0'; q.lineWidth = 1.5; q.beginPath(); q.moveTo(80, 60); q.quadraticCurveTo((80 + p[0]) / 2, p[1] - 22, p[0], p[1] + 14); q.stroke();
    });
    CARS = [carSprite('#ff3d6e', '#b01550'), carSprite('#26d4e0', '#0c7f9c'), carSprite('#ffc23d', '#c47413'), carSprite('#8b6bff', '#4a2fc0'), carSprite('#f3f0ff', '#a99cd6')];
  }
  function Drive(demo) {
    driveArt();
    this.demo = demo; this.score = 0; this.over = false; this.z = 0; this.x = 0; this.v = demo ? 7000 : 0;
    this.time = 45; this.next = 90000; this.nitro = 3; this.boost = 0; this.msg = ''; this.msgT = 0; this.sky = 0; this.shake = 0; this.passed = 0;
    this.cars = [];
    for (var i = 0; i < 14; i++) this.cars.push({ z: 6000 + i * 4200, x: pick([-0.62, 0, 0.62]), v: rnd(3000, 4600), k: 1 + i % 4 });
  }
  var SEG = 200, ROAD = 1900, CAM = 1000, DEPTH = 0.84;
  Drive.prototype.curve = function (i) { var a = Math.sin(i / 90) * 1.7 + Math.sin(i / 37) * 1.1; return i < 40 ? 0 : a * Math.min(1, (i - 40) / 120); };
  Drive.prototype.hill = function (i) { return Math.sin(i / 62) * 900 + Math.sin(i / 27) * 260; };
  Drive.prototype.step = function (dt, k) {
    var s = this;
    if (this.demo) {
      var t = 0, near = null;
      this.cars.forEach(function (o) { var d = o.z - s.z; if (d > 0 && d < 5200 && Math.abs(o.x - s.x) < 0.5 && (!near || d < near.z - s.z)) near = o; });
      if (near) t = near.x > 0.1 ? near.x - 0.75 : near.x + 0.75;
      k = { l: s.x > t + 0.05, r: s.x < t - 0.05, ok: false };
    }
    if (this.boost > 0) this.boost -= dt;
    if (k.ok && this.nitro > 0 && this.boost <= 0) { this.nitro--; this.boost = 2.2; sfx('boost'); }
    var top = this.boost > 0 ? 14500 : 10200, off = Math.abs(this.x) > 1.02;
    if (off) top = 4200;
    if (k.d) this.v -= 9000 * dt; else if (this.v < top) this.v += (this.boost > 0 ? 9000 : 3600) * dt; else this.v -= 5200 * dt;
    this.v = clamp(this.v, 0, 15000);
    var r = this.v / 10200, i = Math.floor(this.z / SEG);
    this.steer = (k.l ? -1 : 0) + (k.r ? 1 : 0);
    this.x += this.steer * dt * 2.1 * Math.min(1, r + 0.15) - this.curve(i) * r * r * dt * 0.34;
    this.x = clamp(this.x, -1.7, 1.7);
    this.z += this.v * dt; this.sky += this.curve(i) * r * dt * 60;
    this.score = Math.floor(this.z / 60) + this.passed * 50;
    if (this.shake > 0) this.shake -= dt;
    if (this.msgT > 0) this.msgT -= dt;
    this.cars.forEach(function (o) {
      o.z += o.v * dt;
      var d = o.z - s.z;
      if (d < -900) { s.passed++; o.z = s.z + rnd(26000, 58000); o.x = pick([-0.62, 0, 0.62]); }
      else if (d > 500 && d < 1050 && Math.abs(o.x - s.x) < 0.4 && s.v > o.v) {
        s.v = o.v * 0.45; o.z += 1100; s.shake = 0.35; s.boost = 0; if (!s.demo) sfx('hit');
      }
    });
    if (!this.demo) {
      this.time -= dt;
      if (this.z > this.next) { this.next += 105000; this.time = Math.min(60, this.time + 14); this.nitro = Math.min(3, this.nitro + 1); this.msg = 'CHECKPOINT'; this.msgT = 2; sfx('win'); }
      if (this.time <= 0) { this.time = 0; this.over = true; sfx('die'); }
    }
  };
  Drive.prototype.draw = function (c) {
    var base = Math.floor(this.z / SEG), frac = (this.z % SEG) / SEG, HZ = 268, i, n;
    c.save();
    if (this.shake > 0) c.translate(rnd(-7, 7), rnd(-5, 5));
    c.drawImage(SKY, -10, -10, W + 20, 310);
    var hx = ((-this.sky * 2) % (W * 2) + W * 2) % (W * 2);
    c.drawImage(HILLS, hx, HZ - 98); c.drawImage(HILLS, hx - W * 2, HZ - 98);
    c.fillStyle = '#150728'; c.fillRect(-10, HZ, W + 20, H);
    var y0 = this.hill(base) + (this.hill(base + 1) - this.hill(base)) * frac, camY = CAM + y0;
    var x = 0, dx = -this.curve(base) * frac, P = [], maxY = H;
    for (n = 0; n < 110; n++) {
      var z = (n + 1 - frac) * SEG, sc = DEPTH / z * 480;
      P.push({ s: sc, x: W / 2 + (x - this.x * ROAD) * sc, y: HZ + (camY - this.hill(base + n + 1)) * sc, w: ROAD * sc, i: base + n + 1, z: z });
      x += dx; dx += this.curve(base + n) * 2.6;
    }
    for (n = 1; n < P.length; n++) {
      var a = P[n - 1], b = P[n]; b.clip = maxY;
      if (n === 1) a.y = Math.max(a.y, H + 4);
      if (b.y >= maxY || b.y >= a.y) continue;
      var alt = Math.floor(b.i / 4) % 2;
      c.fillStyle = alt ? '#1d0a38' : '#170730'; c.fillRect(-10, b.y, W + 20, a.y - b.y + 1);
      if (b.i % 4 === 0) { c.fillStyle = 'rgba(255,70,170,' + (0.75 - n / 160) + ')'; c.fillRect(-10, b.y, W + 20, Math.max(1, b.s * 26)); }
      poly(c, alt ? '#ff4f9a' : '#fff2fa', [a.x - a.w * 1.09, a.y + 1, b.x - b.w * 1.09, b.y, b.x + b.w * 1.09, b.y, a.x + a.w * 1.09, a.y + 1]);
      poly(c, alt ? '#2b2342' : '#272040', [a.x - a.w, a.y + 1, b.x - b.w, b.y, b.x + b.w, b.y, a.x + a.w, a.y + 1]);
      if (alt) [-0.33, 0.33].forEach(function (l) {
        poly(c, '#5ff0ee', [a.x + a.w * (l - 0.015), a.y + 1, b.x + b.w * (l - 0.015), b.y, b.x + b.w * (l + 0.015), b.y, a.x + a.w * (l + 0.015), a.y + 1]);
      });
      maxY = b.y;
    }
    var self = this;
    for (n = P.length - 1; n > 1; n--) {
      var p = P[n];
      if (p.i % 9 === 0) {
        var ph = 5200 * p.s, pw = ph * 0.62, side = p.i % 18 === 0 ? -1 : 1;
        this.clip(c, PALM, p.x + side * p.w * 1.45 - pw * 0.5, p.y - ph, pw, ph, p.clip);
      }
      for (i = 0; i < this.cars.length; i++) {
        var o = this.cars[i];
        if (Math.floor(o.z / SEG) === p.i) {
          var cw = 780 * p.s, ch = cw * 0.56, cx = p.x + o.x * p.w;
          self.clip(c, CARS[o.k], cx - cw / 2, p.y - ch, cw, ch, p.clip);
        }
      }
    }
    var tilt = (this.steer || 0) * 5, bob = Math.sin(this.z / 170) * Math.min(1.6, this.v / 5000), cy = H - 116 + bob;
    glow(c, 480 - 62 + tilt, cy + 66, 46, '#ff2b55', 0.55); glow(c, 480 + 62 + tilt, cy + 66, 46, '#ff2b55', 0.55);
    if (this.boost > 0) {
      for (i = 0; i < 2; i++) { var fx = 440 + i * 80 + tilt; glow(c, fx, cy + 96, 54, '#3fd0ff', 0.9); c.fillStyle = '#d9fbff'; c.fillRect(fx - 5, cy + 88, 10, rnd(10, 26)); }
      c.strokeStyle = 'rgba(190,240,255,.5)'; c.lineWidth = 2;
      for (i = 0; i < 16; i++) { var t = rnd(0, PI2), q1 = rnd(300, 380), q2 = q1 + rnd(60, 200); c.beginPath(); c.moveTo(480 + Math.cos(t) * q1, 270 + Math.sin(t) * q1 * 0.7); c.lineTo(480 + Math.cos(t) * q2, 270 + Math.sin(t) * q2 * 0.7); c.stroke(); }
    }
    c.save(); c.translate(480 + tilt, cy + 60); c.rotate((this.steer || 0) * 0.03); c.drawImage(CARS[0], -98, -56, 196, 110); c.restore();
    c.restore();
  };
  Drive.prototype.clip = function (c, im, x, y, w, h, bottom) {
    if (y >= bottom || w < 2 || x > W || x + w < 0) return;
    var vis = Math.min(1, (bottom - y) / h);
    c.drawImage(im, 0, 0, im.width, Math.max(1, im.height * vis), x, y, w, h * vis);
  };
  Drive.prototype.hud = function () {
    return { a: ['Score', this.score], b: ['Time', Math.ceil(this.time)], c: ['Speed', Math.round(this.v / 48) + ' km/h'], d: ['Boost', this.nitro], warn: this.time < 10, msg: this.msgT > 0 ? this.msg : '' };
  };

  /* ───────────── Star Raid ───────────── */
  var SPACE = null, SHIPS = null, ALIENC = null;
  function starArt() {
    if (SPACE) return;
    SPACE = mk(W, H); var q = SPACE.getContext('2d'), g = q.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#03041a'); g.addColorStop(1, '#0b1546'); q.fillStyle = g; q.fillRect(0, 0, W, H);
    [[180, 120, 340, 'rgba(120,40,190,.5)'], [640, 60, 380, 'rgba(20,110,190,.45)'], [420, 420, 360, 'rgba(190,40,120,.28)']].forEach(function (n) {
      var r = q.createRadialGradient(n[0], n[1], 0, n[0], n[1], n[2]); r.addColorStop(0, n[3]); r.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = r; q.fillRect(0, 0, W, H);
    });
    var pr = q.createRadialGradient(735, 95, 20, 790, 150, 175); pr.addColorStop(0, '#ffd9a0'); pr.addColorStop(0.45, '#f0745a'); pr.addColorStop(0.85, '#6b1f5e'); pr.addColorStop(1, '#1a0b33');
    q.save(); q.beginPath(); q.arc(790, 150, 130, 0, PI2); q.clip(); q.fillStyle = pr; q.fillRect(640, 0, 320, 300);
    q.fillStyle = 'rgba(90,20,70,.28)'; [70, 118, 142, 190, 226].forEach(function (y, i) { q.fillRect(640, y, 320, 10 + (i % 3) * 7); }); q.restore();
    q.save(); q.translate(790, 150); q.rotate(-0.32); q.scale(1, 0.22);
    [[196, 16, 'rgba(255,214,170,.75)'], [172, 9, 'rgba(255,160,150,.6)'], [222, 6, 'rgba(180,150,255,.5)']].forEach(function (r) { q.strokeStyle = r[2]; q.lineWidth = r[1]; q.beginPath(); q.arc(0, 0, r[0], -0.12, Math.PI + 0.12); q.stroke(); });
    q.restore();
    SHIPS = sprite(SHIP, SHIPPAL, 5);
    ALIENC = ALIENS.map(function (a, i) { return sprite(a, { a: ACOL[i], w: '#ffffff' }, 4); });
  }
  function Raid(demo) {
    starArt();
    this.demo = demo; this.score = 0; this.lives = 3; this.over = false; this.x = 480; this.y = 470; this.cool = 0; this.t = 0; this.wave = 0;
    this.shots = []; this.foes = []; this.bolts = []; this.gems = []; this.bits = new Bits(); this.inv = 0; this.bombs = 2; this.flash = 0; this.power = 1; this.msg = ''; this.msgT = 0;
    this.stars = []; for (var i = 0; i < 90; i++) this.stars.push({ x: rnd(0, W), y: rnd(0, H), v: pick([30, 80, 190]) });
    this.spawn();
  }
  Raid.prototype.spawn = function () {
    this.wave++; this.msg = 'WAVE ' + this.wave; this.msgT = 1.6;
    var rows = Math.min(4, 2 + Math.floor(this.wave / 2)), i, j;
    for (j = 0; j < rows; j++) for (i = 0; i < 9; i++) this.foes.push({ hx: 150 + i * 82, hy: 74 + j * 52, x: i % 2 ? -80 - i * 40 : W + 80 + i * 40, y: -60 - j * 60, k: (j + this.wave) % 3, hp: j === 0 && this.wave > 2 ? 2 : 1, d: 0, dl: i * 0.05 + j * 0.2, hit: 0 });
  };
  Raid.prototype.boom = function (f) {
    this.bits.burst(f.x, f.y, [ACOL[f.k], '#ffffff', '#ffe08a'], 16, 260); this.score += f.d ? 150 : 80;
    if (Math.random() < 0.07) this.gems.push({ x: f.x, y: f.y });
    if (!this.demo) sfx('boom');
  };
  Raid.prototype.step = function (dt, k) {
    var s = this; this.t += dt; if (this.msgT > 0) this.msgT -= dt; if (this.flash > 0) this.flash -= dt * 2; if (this.inv > 0) this.inv -= dt;
    if (this.demo) {
      var tx = 480 + Math.sin(this.t * 0.9) * 300, dodge = 0;
      this.foes.forEach(function (f) { if (Math.abs(f.x - s.x) < 60) tx = f.x; });
      this.bolts.forEach(function (b) { if (b.y > s.y - 170 && Math.abs(b.x - s.x) < 40) dodge = b.x > s.x ? -1 : 1; });
      if (dodge) tx = s.x + dodge * 90;
      k = { l: tx < s.x - 8, r: tx > s.x + 8 };
    }
    this.vx = (k.r ? 1 : 0) - (k.l ? 1 : 0);
    this.x = clamp(this.x + this.vx * 430 * dt, 34, W - 34);
    this.y = clamp(this.y + ((k.d ? 1 : 0) - (k.u ? 1 : 0)) * 330 * dt, 270, 490);
    this.cool -= dt;
    if (this.cool <= 0) {
      this.cool = 0.17;
      for (var i = 0; i < this.power; i++) this.shots.push({ x: this.x + (i - (this.power - 1) / 2) * 22, y: this.y - 34 });
      if (!this.demo) sfx('shot');
    }
    if (k.ok && this.bombs > 0) { this.bombs--; this.flash = 1; sfx('boost'); this.foes.forEach(function (f) { if (f.y > 0) { s.boom(f); f.hp = 0; } }); this.bolts = []; }
    this.shots = this.shots.filter(function (b) { b.y -= 820 * dt; return b.y > -20 && !b.dead; });
    this.foes.forEach(function (f) {
      if (f.hit > 0) f.hit -= dt;
      if (f.dl > 0) { f.dl -= dt; return; }
      var gx = f.hx + Math.sin(s.t * 0.8) * 46, gy = f.hy + Math.sin(s.t * 1.6 + f.hx) * 7;
      if (f.d) { f.y += (230 + s.wave * 10) * dt; f.x += Math.sin(f.y / 46) * 210 * dt; if (f.y > H + 40) { f.y = -40; f.d = 0; } }
      else { f.x += (gx - f.x) * Math.min(1, dt * 3.4); f.y += (gy - f.y) * Math.min(1, dt * 3.4); if (Math.random() < dt * (0.018 + s.wave * 0.005)) f.d = 1; }
      if (f.y > 20 && f.y < 380 && Math.random() < dt * (0.05 + s.wave * 0.012)) s.bolts.push({ x: f.x, y: f.y + 16 });
      s.shots.forEach(function (b) {
        if (!b.dead && f.hp > 0 && Math.abs(b.x - f.x) < 26 && Math.abs(b.y - f.y) < 20) { b.dead = 1; f.hp--; f.hit = 0.08; if (f.hp <= 0) s.boom(f); }
      });
      if (f.hp > 0 && Math.abs(f.x - s.x) < 42 && Math.abs(f.y - s.y) < 34) { f.hp = 0; s.boom(f); s.hurt(); }
    });
    this.foes = this.foes.filter(function (f) { return f.hp > 0; });
    this.bolts = this.bolts.filter(function (b) {
      b.y += (270 + s.wave * 12) * dt;
      if (Math.abs(b.x - s.x) < 18 && Math.abs(b.y - s.y) < 26) { s.hurt(); return false; }
      return b.y < H + 20;
    });
    this.gems = this.gems.filter(function (g) {
      g.y += 130 * dt;
      if (Math.abs(g.x - s.x) < 44 && Math.abs(g.y - s.y) < 40) { s.power = Math.min(4, s.power + 1); s.score += 200; if (!s.demo) sfx('win'); return false; }
      return g.y < H + 20;
    });
    this.stars.forEach(function (o) { o.y += o.v * dt; if (o.y > H) { o.y = -4; o.x = rnd(0, W); } });
    this.bits.step(dt);
    if (!this.foes.length) this.spawn();
  };
  Raid.prototype.hurt = function () {
    if (this.inv > 0) return;
    this.bits.burst(this.x, this.y, ['#fff', '#45e0ff', '#ff4f5e'], 40, 380); this.inv = 2; this.power = Math.max(1, this.power - 1);
    if (this.demo) return;
    sfx('hit'); this.lives--; if (this.lives <= 0) { this.over = true; sfx('die'); }
  };
  Raid.prototype.draw = function (c) {
    c.drawImage(SPACE, 0, 0);
    this.stars.forEach(function (s) { c.fillStyle = s.v > 100 ? '#fff' : s.v > 50 ? '#9fb2ff' : '#54619c'; c.fillRect(s.x, s.y, 2, s.v > 100 ? 8 : 2); });
    this.shots.forEach(function (b) { glow(c, b.x, b.y, 18, '#36d6ff', 0.6); c.fillStyle = '#e8fdff'; c.fillRect(b.x - 2, b.y - 12, 4, 22); });
    this.bolts.forEach(function (b) { glow(c, b.x, b.y, 20, '#ff3d6e', 0.8); c.fillStyle = '#ffe1ea'; c.fillRect(b.x - 3, b.y - 7, 6, 14); });
    this.foes.forEach(function (f) { if (f.dl > 0) return; glow(c, f.x, f.y, 38, ACOL[f.k], 0.32); c.drawImage(ALIENC[f.k], f.x - 24, f.y - 16); if (f.hit > 0) { c.globalAlpha = 0.6; c.fillStyle = '#fff'; c.fillRect(f.x - 20, f.y - 12, 40, 24); c.globalAlpha = 1; } });
    var t = this.t;
    this.gems.forEach(function (g) { glow(c, g.x, g.y, 34, '#ffd23d', 0.8); poly(c, '#fff3bd', [g.x, g.y - 14, g.x + 11 * Math.abs(Math.cos(t * 5)) + 2, g.y, g.x, g.y + 14, g.x - 11 * Math.abs(Math.cos(t * 5)) - 2, g.y]); });
    if (!this.over && (this.inv <= 0 || Math.floor(this.inv * 12) % 2)) {
      glow(c, this.x, this.y + 34, 34 + rnd(0, 8), '#ff8a3d', 0.9); c.fillStyle = '#ffe9b8'; c.fillRect(this.x - 4, this.y + 28, 8, rnd(8, 20));
      c.save(); c.translate(this.x, this.y); c.transform(1, 0, (this.vx || 0) * -0.12, 1, 0, 0); c.drawImage(SHIPS, -32, -30); c.restore();
    }
    this.bits.draw(c);
    if (this.flash > 0) { c.globalAlpha = clamp(this.flash, 0, 1) * 0.85; c.fillStyle = '#d6f6ff'; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
  };
  Raid.prototype.hud = function () { return { a: ['Score', this.score], b: ['Wave', this.wave], c: ['Ships', this.lives], d: ['Bombs', this.bombs], msg: this.msgT > 0 ? this.msg : '' }; };

  /* ───────────── Brick Storm ───────────── */
  var LEVELS = [
    ['..rr....rr..', '.rrrr..rrrr.', 'rrwrrrrrrrrr', 'rrrrrrrrrrrr', '.pppppppppp.', '..pppppppp..', '...pppppp...', '....pppp....'],
    ['....yyyy....', '..yyyyyyyy..', '.yykyyyykyy.', '.yykyyyykyy.', 'yyyyyyyyyyyy', 'yoyyyyyyyyoy', '.yoooooooy..', '...yyyyyy...'],
    ['bbbbbbbbbbbb', 'b..cccccc..b', 'b.cwwwwwwc.b', 'bccwppppwccb', 'bccwppppwccb', 'b.cwwwwwwc.b', 'b..cccccc..b', 'bbbbbbbbbbbb'],
    ['g....gg....g', 'gg..gggg..gg', '.gggggggggg.', '.ggkggggkgg.', 'gggggggggggg', 'g.gggggggg.g', 'g.g......g.g', '...gg..gg...']
  ];
  var BC = { r: '#ff4d6d', p: '#c13bff', w: '#ffffff', y: '#ffcf33', o: '#ff7a2f', k: '#3b3570', b: '#3a7bff', c: '#2fe0e6', g: '#5df07a' };
  var BRICKBG = null;
  function brickArt() {
    if (BRICKBG) return;
    BRICKBG = mk(W, H); var q = BRICKBG.getContext('2d'), g = q.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#12063a'); g.addColorStop(0.6, '#2a0d5e'); g.addColorStop(1, '#04a0a8'); q.fillStyle = g; q.fillRect(0, 0, W, H);
    for (var y = -1; y < 13; y++) for (var x = -1; x < 22; x++) { var px = x * 48 + (y % 2) * 24, py = y * 46; q.fillStyle = 'rgba(255,255,255,' + ((x * 7 + y * 13) % 5 === 0 ? 0.055 : 0.018) + ')'; q.beginPath(); q.moveTo(px, py + 15); q.lineTo(px + 23, py); q.lineTo(px + 46, py + 15); q.lineTo(px + 46, py + 44); q.lineTo(px + 23, py + 58); q.lineTo(px, py + 44); q.fill(); }
  }
  function Brick(demo) {
    brickArt();
    this.demo = demo; this.score = 0; this.lives = 3; this.over = false; this.lv = 0; this.x = 480; this.w = 130; this.wide = 0; this.bits = new Bits(); this.shake = 0; this.combo = 0; this.msg = ''; this.msgT = 0; this.t = 0;
    this.load(); this.serve();
  }
  Brick.prototype.load = function () {
    var a = this.br = [];
    LEVELS[this.lv % LEVELS.length].forEach(function (r, y) { for (var x = 0; x < r.length; x++) if (r[x] !== '.') a.push({ x: 126 + x * 59, y: 58 + y * 27, c: BC[r[x]] }); });
    this.drops = []; this.msg = 'LEVEL ' + (this.lv + 1); this.msgT = 1.6;
  };
  Brick.prototype.serve = function () { this.balls = [{ x: this.x, y: 480, vx: 0, vy: 0, stuck: true, tr: [] }]; this.wait = 0; this.combo = 0; };
  Brick.prototype.step = function (dt, k) {
    var s = this, sp = 410 + this.lv * 24; this.t += dt; this.wait += dt; if (this.msgT > 0) this.msgT -= dt; if (this.shake > 0) this.shake -= dt;
    if (this.demo) {
      var b0 = this.balls[0]; this.balls.forEach(function (b) { if (b.vy > 0 && b.y > b0.y) b0 = b; });
      var tx = b0.x + Math.sin(this.t * 2.3) * 42; k = { l: tx < s.x - 10, r: tx > s.x + 10, ok: this.wait > 0.8 };
    }
    if (this.wide > 0) this.wide -= dt;
    this.w += ((this.wide > 0 ? 200 : 130) - this.w) * Math.min(1, dt * 8);
    this.x = clamp(this.x + ((k.r ? 1 : 0) - (k.l ? 1 : 0)) * 660 * dt, this.w / 2 + 10, W - this.w / 2 - 10);
    this.balls = this.balls.filter(function (b) {
      if (b.stuck) { b.x = s.x; b.y = 480; if (k.ok) { b.stuck = false; var a = rnd(-0.5, 0.5); b.vx = Math.sin(a) * sp; b.vy = -Math.cos(a) * sp; if (!s.demo) sfx('shot'); } return true; }
      b.tr.push(b.x, b.y); if (b.tr.length > 22) b.tr.splice(0, 2);
      b.x += b.vx * dt; b.y += b.vy * dt;
      if (b.x < 18) { b.x = 18; b.vx = Math.abs(b.vx); } if (b.x > W - 18) { b.x = W - 18; b.vx = -Math.abs(b.vx); } if (b.y < 18) { b.y = 18; b.vy = Math.abs(b.vy); }
      if (b.vy > 0 && b.y > 482 && b.y < 506 && Math.abs(b.x - s.x) < s.w / 2 + 9) {
        var t = clamp((b.x - s.x) / (s.w / 2), -1, 1) * 1.05; b.vx = Math.sin(t) * sp; b.vy = -Math.cos(t) * sp; b.y = 482; s.combo = 0; if (!s.demo) sfx('tick');
      }
      for (var i = 0; i < s.br.length; i++) {
        var q = s.br[i], ox = b.x - (q.x + 27), oy = b.y - (q.y + 11);
        if (Math.abs(ox) < 36 && Math.abs(oy) < 20) {
          if (36 - Math.abs(ox) < 20 - Math.abs(oy)) b.vx = Math.abs(b.vx) * (ox < 0 ? -1 : 1); else b.vy = Math.abs(b.vy) * (oy < 0 ? -1 : 1);
          s.br.splice(i, 1); s.combo++; s.score += 10 * Math.min(s.combo, 10); s.bits.burst(q.x + 27, q.y + 11, [q.c, '#fff'], 10, 230);
          if (Math.random() < 0.13) s.drops.push({ x: q.x + 27, y: q.y, k: pick(['m', 'w']) });
          if (!s.demo) sfx('brick', s.combo); break;
        }
      }
      return b.y < H + 20;
    });
    this.drops = this.drops.filter(function (d) {
      d.y += 170 * dt;
      if (d.y > 478 && d.y < 512 && Math.abs(d.x - s.x) < s.w / 2 + 18) {
        if (d.k === 'w') s.wide = 12; else { var b = s.balls[0]; if (b && !b.stuck) for (var i = -1; i < 2; i += 2) s.balls.push({ x: b.x, y: b.y, vx: Math.sin(i * 0.6) * sp, vy: -Math.cos(i * 0.6) * sp, tr: [] }); }
        s.score += 50; if (!s.demo) sfx('win'); return false;
      }
      return d.y < H + 20;
    });
    this.bits.step(dt, 420);
    if (!this.br.length) { this.lv++; this.load(); this.serve(); if (!this.demo) sfx('win'); }
    else if (!this.balls.length) {
      this.shake = 0.3; if (!this.demo) { this.lives--; sfx('hit'); }
      if (this.lives <= 0) { this.over = true; sfx('die'); } else this.serve();
    }
  };
  function brickBox(c, x, y, w, h, col) {
    c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(x + 3, y + 4, w, h); c.fillStyle = col; c.fillRect(x, y, w, h);
    c.fillStyle = 'rgba(255,255,255,.42)'; c.fillRect(x, y, w, h * 0.18); c.fillRect(x, y, h * 0.16, h); c.fillStyle = 'rgba(0,0,0,.26)'; c.fillRect(x, y + h * 0.82, w, h * 0.18); c.fillRect(x + w - h * 0.16, y, h * 0.16, h);
  }
  Brick.prototype.draw = function (c) {
    c.save(); if (this.shake > 0) c.translate(rnd(-6, 6), rnd(-6, 6));
    c.drawImage(BRICKBG, -8, -8, W + 16, H + 16);
    c.fillStyle = '#5ff0ee'; c.fillRect(4, 4, 4, H); c.fillRect(W - 8, 4, 4, H); c.fillRect(4, 4, W - 8, 4);
    this.br.forEach(function (b) { brickBox(c, b.x, b.y, 54, 22, b.c); });
    this.drops.forEach(function (d) { glow(c, d.x, d.y, 32, d.k === 'w' ? '#5df07a' : '#ffcf33', 0.8); c.fillStyle = d.k === 'w' ? '#5df07a' : '#ffcf33'; c.fillRect(d.x - 17, d.y - 9, 34, 18); c.fillStyle = '#1a0b3c'; if (d.k === 'w') c.fillRect(d.x - 11, d.y - 3, 22, 6); else { c.fillRect(d.x - 11, d.y - 3, 6, 6); c.fillRect(d.x - 3, d.y - 3, 6, 6); c.fillRect(d.x + 5, d.y - 3, 6, 6); } });
    this.balls.forEach(function (b) {
      for (var i = 0; i < b.tr.length; i += 2) { c.globalAlpha = i / b.tr.length * 0.5; c.fillStyle = '#ff8ad0'; var r = 3 + i / b.tr.length * 6; c.fillRect(b.tr[i] - r, b.tr[i + 1] - r, r * 2, r * 2); }
      c.globalAlpha = 1; glow(c, b.x, b.y, 34, '#ff7fd1', 0.7); c.fillStyle = '#fff'; c.beginPath(); c.arc(b.x, b.y, 9, 0, PI2); c.fill();
    });
    glow(c, this.x, 500, this.w * 0.62, '#2fe0e6', 0.45); brickBox(c, this.x - this.w / 2, 491, this.w, 17, '#e9f6ff'); c.fillStyle = '#ff4d6d'; c.fillRect(this.x - this.w / 2, 491, 16, 17); c.fillRect(this.x + this.w / 2 - 16, 491, 16, 17);
    this.bits.draw(c); c.restore();
  };
  Brick.prototype.hud = function () { return { a: ['Score', this.score], b: ['Level', this.lv + 1], c: ['Balls', this.lives], d: ['Combo', 'x' + Math.max(1, Math.min(this.combo, 10))], msg: this.msgT > 0 ? this.msg : this.balls.length && this.balls[0].stuck && !this.demo ? 'PRESS OK' : '' }; };

  /* ───────────── Neon Drop ───────────── */
  /* a falling-blocks puzzle: 12 columns by 17 rows, and rows cleared with a star also take out the row below */
  var CITY = null, CELL = 28, GX = 12, GY = 17, OY = 52;
  var SHAPES = [
    ['#2de2ff', [[-1, 0], [0, 0], [1, 0], [2, 0]]], ['#ffc53d', [[0, 0], [1, 0], [0, 1], [1, 1]]], ['#b36bff', [[-1, 0], [0, 0], [1, 0], [0, -1]]], ['#4dffa0', [[0, 0], [1, 0], [-1, 1], [0, 1]]],
    ['#ff4f7b', [[-1, 0], [0, 0], [0, 1], [1, 1]]], ['#5a83ff', [[-1, -1], [-1, 0], [0, 0], [1, 0]]], ['#ff8d3b', [[1, -1], [-1, 0], [0, 0], [1, 0]]]
  ];
  function cityArt() {
    if (CITY) return;
    CITY = mk(W, H); var q = CITY.getContext('2d'), g = q.createLinearGradient(0, 0, 0, H), i, x, y; g.addColorStop(0, '#070a26'); g.addColorStop(0.62, '#2b1162'); g.addColorStop(1, '#0b5f86'); q.fillStyle = g; q.fillRect(0, 0, W, H);
    for (i = 0; i < 80; i++) { q.fillStyle = 'rgba(255,255,255,' + rnd(0.15, 0.8) + ')'; q.fillRect(rnd(0, W), rnd(0, 260), 2, 2); }
    [['#1c1450', 0.55, 190], ['#0d0b30', 0.9, 130]].forEach(function (L, k) {
      for (x = -10; x < W; x += L[1] * 74) { var h = L[2] + rnd(-60, 90), w = L[1] * 70; q.fillStyle = L[0]; q.fillRect(x, H - h, w, h); for (y = H - h + 12; y < H; y += 15) for (i = 7; i < w - 8; i += 12) if (Math.random() < 0.3) { q.fillStyle = pick(['rgba(45,226,255,.5)', 'rgba(255,79,123,.5)', 'rgba(255,197,61,.45)']); q.fillRect(x + i, y, 5 + k, 6 + k); } }
    });
  }
  function gem(c, x, y, s, col, star) {
    c.fillStyle = col; c.fillRect(x + 1, y + 1, s - 2, s - 2); poly(c, 'rgba(255,255,255,.5)', [x + 1, y + 1, x + s - 1, y + 1, x + s * 0.74, y + s * 0.26, x + s * 0.26, y + s * 0.26]); poly(c, 'rgba(255,255,255,.2)', [x + 1, y + 1, x + s * 0.26, y + s * 0.26, x + s * 0.26, y + s * 0.74, x + 1, y + s - 1]);
    poly(c, 'rgba(0,0,0,.36)', [x + 1, y + s - 1, x + s * 0.26, y + s * 0.74, x + s * 0.74, y + s * 0.74, x + s - 1, y + s - 1]); poly(c, 'rgba(0,0,0,.2)', [x + s - 1, y + 1, x + s - 1, y + s - 1, x + s * 0.74, y + s * 0.74, x + s * 0.74, y + s * 0.26]);
    if (star) { var a = [], i; for (i = 0; i < 10; i++) { var r = s * (i % 2 ? 0.16 : 0.38); a.push(x + s / 2 + Math.sin(i * Math.PI / 5) * r, y + s / 2 - Math.cos(i * Math.PI / 5) * r); } poly(c, '#fff', a); }
  }
  function Drop(demo) {
    cityArt(); this.demo = demo; this.ox = demo ? 604 : 312; this.score = 0; this.over = false; this.lines = 0; this.lv = 1; this.bits = new Bits(); this.g = []; for (var y = 0; y < GY; y++) this.g.push(this.empty());
    this.bag = []; this.t = this.hold = this.flash = this.time = this.shake = 0; this.full = []; this.msg = ''; this.msgT = 0; this.nx = [this.deal(), this.deal(), this.deal()]; this.next();
    if (demo) for (y = GY - 4; y < GY; y++) for (var x = 0; x < GX; x++) if ((x * 7 + y * 3) % 5 && x !== 8) this.g[y][x] = { c: SHAPES[(x + y * 2) % 7][0] };
  }
  Drop.prototype.empty = function () { var r = []; for (var x = 0; x < GX; x++) r.push(null); return r; };
  /* every shape turns up once in each round of seven, so no long droughts */
  Drop.prototype.deal = function () { if (!this.bag.length) { this.bag = [0, 1, 2, 3, 4, 5, 6]; for (var i = 6; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), a = this.bag[i]; this.bag[i] = this.bag[j]; this.bag[j] = a; } } var k = this.bag.pop(); return { k: k, p: SHAPES[k][1].map(function (b) { return b.slice(); }), s: Math.random() < 0.2 ? Math.floor(rnd(0, 4)) : -1 }; };
  Drop.prototype.next = function () { this.c = this.nx.shift(); this.nx.push(this.deal()); this.x = 5; this.y = 1; this.t = 0; this.plan = null; if (!this.fits(this.c.p, 5, 1)) { if (this.demo) return Drop.call(this, true); this.over = true; sfx('die'); } };
  Drop.prototype.fits = function (p, x, y) { for (var i = 0; i < 4; i++) { var a = x + p[i][0], b = y + p[i][1]; if (a < 0 || a >= GX || b >= GY || b >= 0 && this.g[b][a]) return false; } return true; };
  function spun(p) { return p.map(function (b) { return [-b[1], b[0]]; }); }
  Drop.prototype.spin = function () {
    if (this.c.k === 1) return; var p = spun(this.c.p), T = [[0, 0], [-1, 0], [1, 0], [0, -1], [-2, 0], [2, 0]];
    for (var i = 0; i < T.length; i++) if (this.fits(p, this.x + T[i][0], this.y + T[i][1])) { this.c.p = p; this.x += T[i][0]; this.y += T[i][1]; if (!this.demo) sfx('nav'); return; }
  };
  Drop.prototype.move = function (d) { if (!this.fits(this.c.p, this.x + d, this.y)) return false; this.x += d; if (!this.demo) sfx('nav'); return true; };
  Drop.prototype.floor = function (p, x, y) { while (this.fits(p, x, y + 1)) y++; return y; };
  Drop.prototype.lock = function () {
    var s = this, c = this.c, top = false, y; c.p.forEach(function (b, i) { var r = s.y + b[1]; if (r < 0) top = true; else s.g[r][s.x + b[0]] = { c: SHAPES[c.k][0], s: i === c.s }; });
    if (top) { if (this.demo) return Drop.call(this, true); this.over = true; sfx('die'); return; }
    this.full = []; for (y = 0; y < GY; y++) if (this.g[y].every(function (v) { return v; })) this.full.push(y);
    if (!this.full.length) { if (!this.demo) sfx('tick'); return this.next(); }
    var n = this.full.length; this.star = false; this.full.slice().forEach(function (r) { if (s.g[r].some(function (v) { return v.s; })) { s.star = true; if (r + 1 < GY && s.full.indexOf(r + 1) < 0) s.full.push(r + 1); } });
    this.flash = 0.26; this.lines += this.full.length; this.score += [0, 100, 300, 600, 1000][n] * this.lv + (this.star ? 200 * this.lv : 0); this.shake = n > 2 || this.star ? 0.25 : 0; this.msg = this.star ? 'STAR BLAST' : n === 4 ? 'FOUR ROWS!' : ''; this.msgT = 0.9;
    this.full.forEach(function (r) { s.g[r].forEach(function (v, x) { if (v) s.bits.burst(s.ox + x * CELL + 14, OY + r * CELL + 14, [v.c, '#fff'], 5, 300); }); }); if (!this.demo) sfx(n > 2 || this.star ? 'win' : 'brick', n * 3);
    var lv = 1 + Math.floor(this.lines / 8); if (lv > this.lv) { this.lv = lv; if (!this.msg) this.msg = 'LEVEL ' + lv; }
  };
  /* the attract-mode player: tries every landing spot and keeps the flattest */
  Drop.prototype.think = function () {
    var s = this, best = -1e9, p = this.c.p, r, x;
    for (r = 0; r < 4; r++) { for (x = -1; x <= GX; x++) if (this.fits(p, x, 1)) {
      var y = this.floor(p, x, 1), v = 0, H0 = []; var at = {}; p.forEach(function (b) { at[(x + b[0]) + ',' + (y + b[1])] = 1; });
      for (var a = 0; a < GX; a++) { var h = 0, seen = false; for (var b = 0; b < GY; b++) { if (s.g[b][a] || at[a + ',' + b]) { if (!seen) { h = GY - b; seen = true; } } else if (seen) v -= 7; } H0.push(h); v -= h * 0.5; if (a) v -= Math.abs(h - H0[a - 1]) * 0.7; }
      for (b = 0; b < GY; b++) { var f = true; for (a = 0; a < GX; a++) if (!s.g[b][a] && !at[a + ',' + b]) { f = false; break; } if (f) v += 9; } if (v > best) { best = v; this.plan = { r: r, x: x }; } } p = spun(p); }
    if (!this.plan) this.plan = { r: 0, x: 5 }; this.wait = 0;
  };
  Drop.prototype.step = function (dt, k) {
    var s = this; this.time += dt; this.bits.step(dt, 500); if (this.msgT > 0) this.msgT -= dt; if (this.shake > 0) this.shake -= dt;
    if (this.flash > 0) { this.flash -= dt; if (this.flash <= 0) { this.g = this.g.filter(function (r, y) { return s.full.indexOf(y) < 0; }); while (this.g.length < GY) this.g.unshift(this.empty()); this.full = []; this.next(); } return; }
    if (this.demo) {
      if (!this.plan) this.think(); this.wait += dt; k = {}; if (this.wait > 0.11) { this.wait = 0; if (this.plan.r > 0) { this.plan.r--; this.spin(); } else if (this.x !== this.plan.x) { if (!this.move(this.x < this.plan.x ? 1 : -1)) this.plan.x = this.x; } else k.d = 1; } if (this.plan.r <= 0 && this.x === this.plan.x) k.d = 1;
    } else {
      if (k.pl) { this.move(-1); this.hold = -0.17; } if (k.pr) { this.move(1); this.hold = -0.17; }
      if (k.l !== k.r && (k.l || k.r)) { this.hold += dt; while (this.hold > 0.045) { this.hold -= 0.045; this.move(k.l ? -1 : 1); } }
      if (k.pu) this.spin();
      if (k.ok) { var y = this.floor(this.c.p, this.x, this.y); this.score += y - this.y; this.y = y; this.shake = 0.08; return this.lock(); }
    }
    var gap = Math.max(0.07, 0.72 * Math.pow(0.86, this.lv - 1)); if (k.d) gap = Math.min(gap, 0.045);
    /* a landed piece waits a moment, so it can still slide into place */
    var down = this.fits(this.c.p, this.x, this.y + 1); this.t += dt; if (this.t < (down ? gap : Math.max(gap, 0.38))) return; this.t = 0;
    if (down) this.y++; else this.lock();
  };
  Drop.prototype.draw = function (c) {
    var s = this, ox = this.ox, w = GX * CELL, h = GY * CELL, x, y; c.save(); c.drawImage(CITY, 0, 0); if (this.shake > 0) c.translate(rnd(-4, 4), rnd(-2, 6));
    c.fillStyle = 'rgba(5,6,24,.8)'; c.fillRect(ox, OY, w, h); c.fillStyle = 'rgba(255,255,255,.035)'; for (x = 0; x < GX; x += 2) c.fillRect(ox + x * CELL, OY, CELL, h);
    glow(c, ox, OY + h / 2, 150, '#2de2ff', 0.2); glow(c, ox + w, OY + h / 2, 150, '#ff4f7b', 0.2); c.fillStyle = '#2de2ff'; c.fillRect(ox - 4, OY, 4, h + 4); c.fillStyle = '#ff4f7b'; c.fillRect(ox + w, OY, 4, h + 4); c.fillStyle = '#b36bff'; c.fillRect(ox, OY + h, w, 4);
    this.g.forEach(function (r, y) { r.forEach(function (v, x) { if (v) gem(c, ox + x * CELL, OY + y * CELL, CELL, v.c, v.s); }); });
    if (this.flash > 0) { c.fillStyle = 'rgba(255,255,255,' + clamp(this.flash / 0.26, 0, 1) + ')'; this.full.forEach(function (r) { c.fillRect(ox, OY + r * CELL, w, CELL); }); }
    else if (!this.over) {
      var p = this.c.p, col = SHAPES[this.c.k][0], fy = this.floor(p, this.x, this.y); c.strokeStyle = col; c.lineWidth = 2; c.globalAlpha = 0.65; p.forEach(function (b) { if (fy + b[1] >= 0) c.strokeRect(ox + (s.x + b[0]) * CELL + 3, OY + (fy + b[1]) * CELL + 3, CELL - 6, CELL - 6); }); c.globalAlpha = 1;
      glow(c, ox + this.x * CELL + 14, OY + this.y * CELL + 14, 74, col, 0.45); p.forEach(function (b, i) { if (s.y + b[1] >= 0) gem(c, ox + (s.x + b[0]) * CELL, OY + (s.y + b[1]) * CELL, CELL, col, i === s.c.s); });
    }
    if (!this.demo) {
      c.fillStyle = 'rgba(5,6,24,.72)'; c.fillRect(690, OY + 30, 150, 316); c.fillStyle = '#fff'; c.font = '13px "Press Start 2P", monospace'; c.textAlign = 'center'; c.fillText('NEXT', 765, OY + 62);
      this.nx.forEach(function (n, k) { var z = k ? 18 : 24, a = 9, b = -9, d = 9, e = -9; n.p.forEach(function (q) { a = Math.min(a, q[0]); b = Math.max(b, q[0]); d = Math.min(d, q[1]); e = Math.max(e, q[1]); }); n.p.forEach(function (q, i) { gem(c, 765 + (q[0] - (a + b + 1) / 2) * z, OY + 120 + k * 92 + (q[1] - (d + e + 1) / 2) * z, z, SHAPES[n.k][0], i === n.s); }); });
      c.textAlign = 'left';
    }
    this.bits.draw(c); c.restore();
  };
  Drop.prototype.hud = function () { return { a: ['Score', this.score], b: ['Rows', this.lines], c: ['Level', this.lv], d: ['Next level', 8 - this.lines % 8 + ' rows'], msg: this.msgT > 0 ? this.msg : '' }; };

  /* ───────────── shared by the two side-scrolling games ───────────── */
  var T = 36, ROWS = 15;
  /* stages are built from hand-made pieces; a piece lists its rows from the bottom of the screen up */
  function stage(list) {
    var g = [], e = [], w = 0, y; for (y = 0; y < ROWS; y++) g.push([]);
    list.forEach(function (p) { var n = p[0].length; for (var y = 0; y < ROWS; y++) { var r = p[y - ROWS + p.length]; for (var x = 0; x < n; x++) { var ch = r ? r[x] : '.'; if ('#=BHC^'.indexOf(ch) >= 0) g[y].push(ch); else { g[y].push('.'); if (ch !== '.') e.push({ k: ch, x: (w + x + 0.5) * T, y: (y + 1) * T, x0: (w + x + 0.5) * T, y0: (y + 1) * T, d: -1, t: rnd(0, 2), vx: 0, vy: 0, w: 30, h: 34 }); } } } w += n; });
    return { g: g, w: w, e: e };
  }
  function tileAt(m, x, y) { var tx = Math.floor(x / T), ty = Math.floor(y / T); return tx < 0 || tx >= m.w ? '#' : ty < 0 || ty >= ROWS ? '.' : m.g[ty][tx]; }
  function hard(t) { return t === '#' || t === 'B' || t === 'H' || t === 'C'; }
  /* moves a body (x is its middle, y its feet) and stops it at walls, floors and ceilings */
  function shift(m, b, dt) {
    var nx = b.x + b.vx * dt, side = b.vx > 0 ? 1 : -1, y, ex = nx + side * b.w / 2; b.wall = b.on = false; b.bump = null;
    if (b.vx) for (y = b.y - b.h + 3; ; y += T / 2) { if (y > b.y - 3) y = b.y - 3; if (hard(tileAt(m, ex, y))) { b.wall = true; break; } if (y === b.y - 3) break; }
    if (!b.wall) b.x = nx;
    var ny = b.y + b.vy * dt, xs = [b.x - b.w / 2 + 4, b.x, b.x + b.w / 2 - 4], row, i;
    if (b.vy >= 0) { row = Math.floor(ny / T); for (i = 0; i < 3; i++) { var t = tileAt(m, xs[i], ny); if (hard(t) || t === '=' && b.y <= row * T + 1) { ny = row * T; b.vy = 0; b.on = true; break; } } }
    else for (i = 0; i < 3; i++) { var q = [1, 0, 2][i]; if (hard(tileAt(m, xs[q], ny - b.h))) { row = Math.floor((ny - b.h) / T); b.bump = [Math.floor(xs[q] / T), row]; ny = (row + 1) * T + b.h; b.vy = 0; break; } }
    b.y = ny;
  }
  function near(a, b, dx, dy) { return Math.abs(a.x - b.x) < dx && Math.abs((a.y - a.h / 2) - (b.y - b.h / 2)) < dy; }
  /* running and jumping; a jump keeps its speed, so it also works on a remote that sends one key at a time */
  function runner(p, k, dt, speed, jump) {
    var d = (k.r ? 1 : 0) - (k.l ? 1 : 0); p.since = d ? 0 : (p.since || 0) + dt; if (d) p.d = d; p.air = p.on ? 0 : (p.air || 0) + dt; p.want = jump ? 0.12 : Math.max(0, (p.want || 0) - dt);
    var go = d * speed; if (!d && !p.on) go = p.vx * 0.995; p.vx += (go - p.vx) * Math.min(1, dt * (p.on ? 14 : 9)); if (Math.abs(p.vx) < 4) p.vx = 0;
    var up = false; if (p.want > 0 && p.air < 0.09 && p.vy >= 0) { p.vy = -790; p.want = 0; p.air = 1; up = true; if (!d && p.since < 0.3) p.vx = p.d * speed; }
    p.vy = Math.min(860, p.vy + 2000 * dt); return up;
  }
  /* the attract-mode player, also used to prove that every stage can be finished */
  function scout(m, p, foes) {
    var f = Math.floor(p.y / T + 0.1) * T, a = p.x + 34, jump = false, gap = true, y; for (y = f + 4; y < H; y += T) if (tileAt(m, a, y) !== '.') gap = false;
    if (gap || p.wall || hard(tileAt(m, p.x + 46, p.y - 10)) || tileAt(m, p.x + 58, p.y - 10) === '^' || tileAt(m, p.x + 40, p.y - 10) === '^') jump = true;
    foes.forEach(function (e) { var dx = e.x - p.x; if (dx > 0 && dx < 100 && Math.abs(e.y - p.y) < 50) jump = true; });
    return { r: 1, l: 0, pu: jump && p.air === 0 };
  }
  var PAPER = {};
  /* sky, two rows of scenery that slide at different speeds, and the ground tiles for one look */
  function paper(id, o) {
    if (PAPER[id]) return PAPER[id]; var P = PAPER[id] = {}, c = P.sky = mk(W, H), q = c.getContext('2d'), g = q.createLinearGradient(0, 0, 0, H), i; o.sky.forEach(function (s, i) { g.addColorStop(i / (o.sky.length - 1), s); }); q.fillStyle = g; q.fillRect(0, 0, W, H);
    if (o.stars) for (i = 0; i < 90; i++) { q.fillStyle = 'rgba(255,255,255,' + rnd(0.2, 0.9) + ')'; q.fillRect(rnd(0, W), rnd(0, 300), 2, 2); }
    glow(q, o.sun[0], o.sun[1], o.sun[2] * 3, o.sun[3], 0.7); q.fillStyle = o.sun[4]; q.beginPath(); q.arc(o.sun[0], o.sun[1], o.sun[2], 0, PI2); q.fill();
    P.back = o.back.map(function (L) { var c = mk(W, H), q = c.getContext('2d'); L(q); return c; });
    P.tile = [0, 1].map(function (top) { var c = mk(T, T), q = c.getContext('2d'); o.tile(q, top); return c; }); P.o = o; return P;
  }
  function waves(col, y, a, n, dress) { return function (q) { q.fillStyle = col; q.beginPath(); q.moveTo(0, H); for (var x = 0; x <= W; x += 6) q.lineTo(x, y + Math.sin(x / W * PI2 * n) * a + Math.sin(x / W * PI2 * (n * 2 + 1) + 1) * a * 0.4); q.lineTo(W, H); q.fill(); if (dress) dress(q, function (x) { return y + Math.sin(x / W * PI2 * n) * a + Math.sin(x / W * PI2 * (n * 2 + 1) + 1) * a * 0.4; }); }; }
  function scene(c, P, m, cam) {
    c.drawImage(P.sky, 0, 0); P.back.forEach(function (b, i) { var x = -Math.floor(cam * (0.18 + i * 0.24) % W); c.drawImage(b, x, 0); c.drawImage(b, x + W, 0); });
    var a = Math.floor(cam / T), x, y; for (x = a; x < a + 28 && x < m.w; x++) if (x >= 0) for (y = 0; y < ROWS; y++) {
      var t = m.g[y][x], px = x * T - cam, py = y * T; if (t === '.') continue;
      if (t === '#') c.drawImage(P.tile[y && m.g[y - 1][x] === '#' ? 0 : 1], px, py);
      else if (t === '=') { c.fillStyle = P.o.plank[0]; c.fillRect(px, py, T, 12); c.fillStyle = P.o.plank[1]; c.fillRect(px, py, T, 4); c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(px + T - 2, py, 2, 12); }
      else if (t === '^') { poly(c, '#cfd8ee', [px, py + T, px + 9, py + 10, px + 18, py + T]); poly(c, '#eef3ff', [px + 18, py + T, px + 27, py + 10, px + 36, py + T]); poly(c, 'rgba(0,0,0,.25)', [px + 9, py + 10, px + 18, py + T, px + 11, py + T]); poly(c, 'rgba(0,0,0,.25)', [px + 27, py + 10, px + 36, py + T, px + 29, py + T]); }
      else crate(c, px, py, t === 'C');
    }
  }
  function crate(c, x, y, used) { c.fillStyle = used ? '#4a4460' : '#7a3f1d'; c.fillRect(x + 1, y + 1, T - 2, T - 2); c.fillStyle = used ? '#5d5778' : '#e8963a'; c.fillRect(x + 4, y + 4, T - 8, T - 8); if (!used) { c.fillStyle = '#ffcf7a'; c.fillRect(x + 4, y + 4, T - 8, 4); jewel(c, x + T / 2, y + T / 2 + 2, 9, '#7df6ff', '#e6ffff'); } }
  function jewel(c, x, y, r, a, b) { poly(c, a, [x, y - r, x + r * 0.8, y, x, y + r, x - r * 0.8, y]); poly(c, b, [x, y - r, x + r * 0.8, y, x, y]); }
  function blob(c, x, y, rx, ry, col, a) { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, a || 0, 0, PI2); c.fill(); }
  function fresh(n) { return { x: 90, y: 13 * T, w: 26, h: 44, vx: 0, vy: 0, d: 1, on: true, air: 0, hp: n, safe: 90, inv: 0 }; }

  /* ───────────── Fox Leap ───────────── */
  var FOXP = {
    a: ['....ooo.......', '..............', '##############', '##############'], b: ['....BBHB......', '..............', '..............', '..........e...', '##############', '##############'],
    c: ['....ooo.......', '..............', '..............', '####...#######', '####...#######'], d: ['..........oo..', '..........##..', '......##..##..', '...e..##..##..', '##############', '##############'],
    e: ['.....oooo.....', '.....====.....', '..............', '..........e...', '####....######', '####....######'], f: ['.....ooo......', '..............', '..............', '.....^^.....e.', '##############', '##############'],
    g: ['.......f......', '..ooo.....oo..', '..............', '......##......', '##############', '##############'], h: ['......ooooo...', '......=====...', '..............', '..............', '..............', '...S........e.', '##############', '##############'],
    i: ['.....o....o...', '..............', '....===...====', '##............', '##............'], j: ['..BB......BB..', '..............', '..............', '....e..^^..e..', '##############', '##############'],
    k: ['.......f......', '..............', '....oo........', '....==..==....', '###.......####', '###.......####'], z: ['..............', '..............', '..............', '.........G....', '##############', '##############']
  };
  var FOXS = ['abcdbehcfgz', 'acehidjbkfgcz', 'aifkjhicdgjkbiz'];
  function bushes(col) { return function (q, f) { for (var i = 0; i < 16; i++) { var x = (i + 0.5) / 16 * W; q.fillStyle = col; q.beginPath(); q.arc(x, f(x) + 8, 20 + i * 7 % 22, 0, PI2); if (i < 2) q.arc(x + W, f(x) + 8, 20 + i * 7 % 22, 0, PI2); if (i > 13) q.arc(x - W, f(x) + 8, 20 + i * 7 % 22, 0, PI2); q.fill(); } }; }
  function pines(col) { return function (q, f) { for (var i = 0; i < 18; i++) { var x = (i + 0.5) / 18 * W, y = f(x) + 14, h = 70 + i * 13 % 50; poly(q, col, [x - 22, y, x, y - h, x + 22, y]); poly(q, col, [x - 16, y - h * 0.4, x, y - h * 1.15, x + 16, y - h * 0.4]); } }; }
  function soil(a, b, cap, tip) { return function (q, top) { q.fillStyle = a; q.fillRect(0, 0, T, T); q.fillStyle = b; [[4, 8, 9, 5], [22, 18, 10, 6], [8, 26, 7, 5]].forEach(function (r) { q.fillRect(r[0], r[1] + (top ? 6 : 0), r[2], r[3]); }); if (top) { q.fillStyle = cap; q.fillRect(0, 0, T, 11); for (var x = 0; x < T; x += 9) poly(q, cap, [x, 10, x + 9, 10, x + 4.5, 18]); q.fillStyle = tip; q.fillRect(0, 0, T, 4); } }; }
  var FOXL = [
    { sky: ['#2aa7ff', '#8fdcff', '#fff3c9'], sun: [740, 120, 40, '#fff2a0', '#fffbe0'], back: [waves('#7fd0c4', 330, 40, 2), waves('#3fae7c', 410, 24, 3, bushes('#2f9569'))], tile: soil('#8a4f2b', '#a9683c', '#3fc45a', '#a5f26b'), plank: ['#a9683c', '#ffd58a'] },
    { sky: ['#5b2a86', '#ff6f61', '#ffd194'], sun: [690, 250, 62, '#ffd06b', '#fff0b8'], back: [waves('#a34a6d', 330, 50, 2), waves('#6d2f5e', 420, 28, 4, bushes('#5a2550'))], tile: soil('#7d3a2c', '#a5543a', '#ff9d3c', '#ffe08a'), plank: ['#8a4a3a', '#ffc27a'] },
    { sky: ['#0b1446', '#2f4f9e', '#a8d8ff'], stars: 1, sun: [720, 110, 34, '#dfe9ff', '#ffffff'], back: [waves('#5f86c9', 320, 46, 2), waves('#2d4f8e', 420, 22, 3, pines('#203f78'))], tile: soil('#3f5a94', '#5877b5', '#eaf6ff', '#ffffff'), plank: ['#5877b5', '#ffffff'] }
  ];
  function fox(c, x, y, d, run, air, s) {
    c.save(); c.translate(x, y); c.scale(d * s, s); var b = air ? 0 : Math.abs(Math.sin(run)) * 2, l = Math.sin(run) * 8; c.translate(0, -b);
    c.save(); c.translate(-10, -16); c.rotate(-0.5 + Math.sin(run * 0.7) * 0.18 + (air ? -0.4 : 0)); blob(c, -13, 0, 16, 7.5, '#f07a1c'); blob(c, -25, 0, 6.5, 5, '#fff6e8'); c.restore();
    c.strokeStyle = '#4a2413'; c.lineWidth = 6; c.lineCap = 'round'; [[-5, -l], [6, l]].forEach(function (g) { c.beginPath(); c.moveTo(g[0], -10); c.lineTo(g[0] + (air ? 6 : g[1]), -2 + b); c.stroke(); });
    blob(c, 0, -17, 13, 11, '#ff8a26'); blob(c, 5, -14, 7, 7, '#fff1dc'); poly(c, '#18b7c9', [-9, -27, 11, -27, 10, -21, -8, -21]); poly(c, '#0f8fa3', [-8, -26, -24 - Math.abs(l) * 0.4, -29 + l * 0.4, -21, -21, -8, -21]);
    poly(c, '#ff8a26', [-9, -42, -8, -56, 2, -46]); poly(c, '#ff8a26', [4, -46, 11, -57, 14, -42]); poly(c, '#4a2413', [-8, -50, -8, -56, -4, -51]); poly(c, '#4a2413', [9, -52, 11, -57, 12.5, -50]);
    blob(c, 3, -36, 14, 11.5, '#ff8a26'); blob(c, 12, -32, 9, 6, '#fff1dc'); blob(c, 20, -33.5, 2.8, 2.4, '#2a1209'); blob(c, 7, -38, 2.8, 3.8, '#2a1209'); blob(c, 8, -39.4, 1, 1.2, '#fff'); c.restore();
  }
  function Fox(demo) { this.demo = demo; this.score = 0; this.over = false; this.gems = 0; this.lv = 0; this.bits = new Bits(); this.time = 0; this.p = fresh(3); this.load(); }
  Fox.prototype.load = function () {
    var hp = this.p.hp; this.m = stage(FOXS[this.lv % 3].split('').map(function (k) { return FOXP[k]; })); this.P = paper('fox' + this.lv % 3, FOXL[this.lv % 3]); this.p = fresh(hp); this.cam = 0; this.run = 0; this.pop = []; this.msg = 'STAGE ' + (this.lv + 1); this.msgT = 1.6; this.done = 0;
  };
  Fox.prototype.hurt = function (fell) {
    var p = this.p; if (!fell && p.inv > 0) return; p.hp--; p.inv = 1.8; if (!this.demo) sfx('hit'); this.bits.burst(p.x, Math.min(p.y - 20, H - 30), ['#ff8a26', '#fff'], 16, 260);
    if (p.hp <= 0) { if (this.demo) p.hp = 3; else { this.over = true; sfx('die'); return; } } if (fell) { p.x = p.safe; p.y = p.safeY - 2; p.vx = p.vy = 0; } else { p.vy = -420; p.vx = -p.d * 200; }
  };
  Fox.prototype.step = function (dt, k) {
    var s = this, p = this.p, m = this.m; this.time += dt; this.bits.step(dt, 600); if (this.msgT > 0) this.msgT -= dt; if (p.inv > 0) p.inv -= dt; this.pop = this.pop.filter(function (o) { o.t -= dt; o.y -= 110 * dt; return o.t > 0; });
    if (this.done > 0) { this.done -= dt; if (this.done <= 0) { this.lv++; this.load(); } return; }
    if (this.demo) k = scout(m, p, m.e.filter(function (e) { return e.k === 'e' || e.k === 'f'; }));
    if (runner(p, k, dt, 275, k.pu || k.ok) && !this.demo) sfx('tick');
    shift(m, p, dt); this.run += Math.abs(p.vx) * dt * 0.055;
    if (p.on && Math.floor(p.y / T) < ROWS && hard(tileAt(m, p.x, p.y + 4)) && hard(tileAt(m, p.x - 30, p.y + 4)) && tileAt(m, p.x, p.y - 8) !== '^' && !p.inv) { p.safe = p.x - 12; p.safeY = p.y; } if (!p.safeY) p.safeY = 13 * T;
    if (p.bump) { var bx = p.bump[0], by = p.bump[1], t = m.g[by] && m.g[by][bx]; if (t === 'B' || t === 'H') { m.g[by][bx] = 'C'; this.pop.push({ k: t, x: (bx + 0.5) * T, y: by * T - 12, t: 0.6 }); if (t === 'H' && p.hp < 5) p.hp++; else this.gem(); this.score += 20; this.bits.burst((bx + 0.5) * T, by * T, ['#ffcf7a', '#fff'], 10, 200); if (!this.demo) sfx(t === 'H' ? 'win' : 'brick', 5); } }
    if (p.y > H + 60) return this.hurt(true);
    if (tileAt(m, p.x, p.y - 6) === '^') this.hurt();
    var fast = 58 + this.lv * 9;
    m.e = m.e.filter(function (e) {
      if (Math.abs(e.x - p.x) > 1100) return true; e.t += dt;
      if (e.k === 'o') { if (near(e, p, 30, 40)) { s.gem(); s.score += 10; s.bits.burst(e.x, e.y - 18, ['#7df6ff', '#fff'], 7, 160); if (!s.demo) sfx('brick', 6); return false; } return true; }
      if (e.k === 'S') { if (p.vy > 0 && near(e, p, 34, 36)) { p.vy = -1090; p.air = 1; e.sq = 0.3; if (!s.demo) sfx('boost'); } if (e.sq > 0) e.sq -= dt; return true; }
      if (e.k === 'G') { if (Math.abs(e.x - p.x) < 34 && Math.abs(e.y - p.y) < 90) { s.done = 1.5; s.score += 500 + p.hp * 100; s.msg = 'STAGE CLEAR'; s.msgT = 1.5; s.bits.burst(e.x, e.y - 50, ['#ffd23d', '#7df6ff', '#ff7fd1'], 60, 420); if (!s.demo) sfx('win'); } return true; }
      if (e.k === 'e') { e.vx = e.d * fast; e.vy = 200; shift(m, e, dt); if (e.wall || !hard(tileAt(m, e.x + e.d * 18, e.y + 6)) || tileAt(m, e.x + e.d * 18, e.y - 6) === '^') e.d = -e.d; }
      else { e.x = e.x0 + Math.sin(e.t * 1.3) * 90; e.y = e.y0 + 60 + Math.sin(e.t * 2.6) * 34; e.d = Math.cos(e.t * 1.3) > 0 ? 1 : -1; }
      if (near(e, p, 28, 36)) { if (p.vy > 60 && p.y - 16 < e.y - 8 && p.y < e.y + 4) { p.vy = -560; p.air = 1; s.score += 50; s.bits.burst(e.x, e.y - 14, ['#b36bff', '#fff', '#7dff8a'], 18, 280); if (!s.demo) sfx('boom'); return false; } s.hurt(); }
      return true;
    });
    this.cam = clamp(p.x - 380, 0, m.w * T - W);
  };
  Fox.prototype.gem = function () { this.gems++; if (this.gems % 30 === 0 && this.p.hp < 5) { this.p.hp++; if (!this.demo) sfx('win'); } };
  function bug(c, x, y, d, t) { c.save(); c.translate(x, y); c.scale(d, 1); c.strokeStyle = '#241046'; c.lineWidth = 4; c.lineCap = 'round'; [-9, 0, 9].forEach(function (a, i) { c.beginPath(); c.moveTo(a, -8); c.lineTo(a + Math.sin(t * 12 + i * 2) * 5, -1); c.stroke(); }); c.fillStyle = '#7b3df0'; c.beginPath(); c.arc(0, -8, 17, Math.PI, 0); c.fill(); c.fillStyle = '#b98cff'; c.beginPath(); c.arc(-4, -13, 7, Math.PI, 0); c.fill(); c.fillStyle = '#241046'; c.fillRect(-1, -25, 2, 17); blob(c, 15, -10, 7, 6, '#ffcf4a'); blob(c, 17, -11, 2, 2.6, '#241046'); c.restore(); }
  function moth(c, x, y, d, t) { var f = Math.sin(t * 16) * 14; poly(c, '#ff7fb8', [x, y - 18, x - 26, y - 26 - f, x - 20, y - 8]); poly(c, '#ff7fb8', [x, y - 18, x + 26, y - 26 - f, x + 20, y - 8]); blob(c, x, y - 17, 9, 11, '#5b1f52'); blob(c, x + d * 4, y - 20, 4, 4.5, '#fff'); blob(c, x + d * 5, y - 20, 1.8, 2.2, '#1a0a1a'); }
  Fox.prototype.draw = function (c) {
    var s = this, cam = this.cam, p = this.p; scene(c, this.P, this.m, cam);
    this.m.e.forEach(function (e) {
      var x = e.x - cam, y = e.y; if (x < -60 || x > W + 60) return;
      if (e.k === 'o') { glow(c, x, y - 18, 24, '#7df6ff', 0.5); jewel(c, x, y - 18 + Math.sin(e.t * 4 + e.x) * 3, 11, '#38cfe8', '#dcffff'); }
      else if (e.k === 'S') { var q = e.sq > 0 ? 10 : 0; c.fillStyle = '#5a2a7a'; c.fillRect(x - 5, y - 16 + q, 10, 16 - q); blob(c, x, y - 17 + q, 19, 8, '#ff5fa2'); blob(c, x - 6, y - 19 + q, 5, 2.6, '#ffd0e6'); }
      else if (e.k === 'G') { glow(c, x, y - 52, 110, '#ffd23d', 0.6 + Math.sin(s.time * 4) * 0.15); c.strokeStyle = '#ffe9a0'; c.lineWidth = 6; c.beginPath(); c.ellipse(x, y - 50, 27, 48, 0, 0, PI2); c.stroke(); for (var i = 0; i < 3; i++) { c.strokeStyle = ['#7df6ff', '#ff7fd1', '#fff'][i]; c.lineWidth = 3; c.beginPath(); c.ellipse(x, y - 50, 20 - i * 6, 38 - i * 11, 0, s.time * 3 + i * 2, s.time * 3 + i * 2 + 4); c.stroke(); } }
      else if (e.k === 'e') bug(c, x, y, e.d, e.t); else moth(c, x, y, e.d, e.t);
    });
    this.pop.forEach(function (o) { if (o.k === 'H') heart(c, o.x - cam, o.y, 13); else jewel(c, o.x - cam, o.y, 13, '#38cfe8', '#dcffff'); });
    if (!(p.inv > 0 && Math.floor(p.inv * 12) % 2) && !this.over && !this.done) fox(c, p.x - cam, p.y, p.d, this.run + (p.vx ? 0 : Math.sin(this.time * 3) * 0.1), !p.on, 1);
    c.save(); c.translate(-cam, 0); this.bits.draw(c); c.restore();
  };
  function heart(c, x, y, r) { c.fillStyle = '#ff4d6d'; c.beginPath(); c.arc(x - r * 0.45, y - r * 0.3, r * 0.52, 0, PI2); c.arc(x + r * 0.45, y - r * 0.3, r * 0.52, 0, PI2); c.fill(); poly(c, '#ff4d6d', [x - r * 0.93, y - r * 0.08, x + r * 0.93, y - r * 0.08, x, y + r]); }
  Fox.prototype.hud = function () { return { a: ['Score', this.score], b: ['Hearts', this.p.hp], c: ['Crystals', this.gems], d: ['Stage', this.lv + 1], warn: this.p.hp === 1, msg: this.msgT > 0 ? this.msg : '' }; };

  /* ───────────── Shadow Blade ───────────── */
  var NINP = {
    a: ['..............', '..............', '##############', '##############'], b: ['......s.......', '..............', '..............', '.........g....', '##############', '##############'],
    c: ['.......sa.....', '......====....', '..............', '...........g..', '##############', '##############'], d: ['..........a...', '.........###..', '.....##..###..', '.....##..###..', '##############', '##############'],
    e: ['.....s........', '..............', '..............', '....^^......g.', '##############', '##############'], f: ['....s.........', '..............', '..............', '..........g...', '####...#######', '####...#######'],
    g: ['.....a........', '....====......', '..............', '..g.......g...', '##############', '##############'], i: ['.......s......', '..............', '....===...====', '##............', '##............'],
    j: ['..............', '..............', '..............', '....a...g..g..', '##############', '##############'], z: ['..............', '..............', '..............', '..........M...', '##############', '##############'], y: ['..............', '..............', '##############', '##############']
  };
  var NINS = ['abcfbdegjyz', 'abicgfdejcgyz', 'adfgicjebigjcyz'];
  function roofs(col, lit) { return function (q, f) { for (var i = 0; i < 6; i++) { var x = (i + 0.5) / 6 * W, y = f(x) + 20, w = 58, h = 50 + i * 17 % 40; q.fillStyle = col; q.fillRect(x - w * 0.7, y - h, w * 1.4, h + 20); [0, 1].forEach(function (k) { var yy = y - h - k * 34, z = w - k * 18; poly(q, col, [x - z * 1.25, yy + 6, x - z * 0.55, yy - 22, x + z * 0.55, yy - 22, x + z * 1.25, yy + 6]); q.fillRect(x - z * 0.5, yy - 34, z, 14); }); q.fillStyle = lit; q.fillRect(x - 24, y - h + 16, 14, 18); q.fillRect(x + 10, y - h + 16, 14, 18); } }; }
  function canes(col) { return function (q) { for (var i = 0; i < 26; i++) { var x = (i + 0.5) / 26 * W + (i * 7 % 11); q.fillStyle = col; q.fillRect(x, 90 + i * 37 % 120, 8, H); for (var y = 130 + i * 37 % 120; y < H; y += 46) { q.fillStyle = 'rgba(0,0,0,.35)'; q.fillRect(x, y, 8, 3); if (i % 2) { q.fillStyle = col; poly(q, col, [x + 4, y, x + 34, y - 14, x + 26, y + 2]); } } } }; }
  function stone(a, b, cap) { return function (q, top) { q.fillStyle = a; q.fillRect(0, 0, T, T); q.fillStyle = b; q.fillRect(1, top ? 12 : 1, 20, top ? 10 : 16); q.fillRect(23, top ? 12 : 1, 12, top ? 10 : 16); q.fillRect(1, top ? 24 : 19, 9, top ? 11 : 16); q.fillRect(12, top ? 24 : 19, 23, top ? 11 : 16); if (top) { q.fillStyle = cap; q.fillRect(0, 0, T, 9); q.fillStyle = 'rgba(255,255,255,.35)'; q.fillRect(0, 0, T, 3); } }; }
  var NINL = [
    { sky: ['#050b2b', '#1c2d6b', '#5b5fa8'], stars: 1, sun: [700, 130, 58, '#cfdcff', '#f3f6ff'], back: [waves('#1a2558', 360, 34, 2, roofs('#141d49', '#ffcf6b')), canes('#0d2a3a')], tile: stone('#1b2140', '#343d68', '#6f7fb8'), plank: ['#6a2436', '#ff5a5f'] },
    { sky: ['#2a0a2e', '#a62a45', '#ffb36b'], sun: [690, 230, 74, '#ff8a4a', '#ffe0a8'], back: [waves('#6e1f43', 350, 40, 2), waves('#3f1233', 430, 18, 3, roofs('#33102b', '#ffd27a'))], tile: stone('#2c1428', '#55283f', '#c4553f'), plank: ['#7a2a2a', '#ffb347'] },
    { sky: ['#071d2b', '#0f5a63', '#9be3b8'], sun: [720, 120, 44, '#d8fff0', '#ffffff'], back: [waves('#1d6b68', 340, 46, 2, pines('#175a59')), waves('#0c3f47', 430, 18, 3, roofs('#0a343c', '#ffe08a'))], tile: stone('#12323a', '#265560', '#7fd6b0'), plank: ['#28505a', '#9be3b8'] }
  ];
  /* one figure for the hero, the guards and the captain, in different colours */
  function fighter(c, x, y, d, run, o) {
    var s = o.s || 1, l = o.air ? 9 : Math.sin(run) * 10; c.save(); c.translate(x, y); c.scale(d * s, s); c.lineCap = 'round'; c.strokeStyle = o.dark; c.lineWidth = 8; c.beginPath(); c.moveTo(-3, -20); c.lineTo(-3 - l, -3); c.stroke(); c.beginPath(); c.moveTo(3, -20); c.lineTo(3 + l, o.air ? -9 : -3); c.stroke();
    poly(c, o.body, [-10, -42, 10, -42, 8, -17, -8, -17]); c.fillStyle = o.sash; c.fillRect(-9, -26, 18, 5); if (o.tail) { poly(c, o.sash, [-6, -50, -30 - Math.abs(l), -54 + l * 0.4, -26, -46, -6, -45]); }
    blob(c, 1, -50, 10.5, 10.5, o.body); c.fillStyle = '#ffd9b0'; c.fillRect(1, -54, 10, 6); c.fillStyle = '#12101c'; c.fillRect(6, -53, 3, 4); c.fillStyle = o.sash; c.fillRect(-9, -58, 19, 4); if (o.horn) { poly(c, '#ffd23d', [-2, -60, -10, -76, 3, -61]); poly(c, '#ffd23d', [4, -60, 14, -76, 9, -59]); }
    if (o.bow) { c.strokeStyle = '#c98a4a'; c.lineWidth = 4; c.beginPath(); c.arc(8, -34, 18, -1.2, 1.2); c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = 1; c.beginPath(); c.moveTo(14.5, -51); c.lineTo(14.5, -17); c.stroke(); }
    else { var a = o.cut > 0 ? -1.5 + (1 - o.cut) * 2.6 : o.raise ? -1.7 : 0.5; c.strokeStyle = o.body; c.lineWidth = 7; c.beginPath(); c.moveTo(2, -37); c.lineTo(2 + Math.cos(a) * 13, -37 + Math.sin(a) * 13); c.stroke(); c.save(); c.translate(2 + Math.cos(a) * 13, -37 + Math.sin(a) * 13); c.rotate(a); c.fillStyle = '#ffd23d'; c.fillRect(-1, -4, 4, 8); poly(c, '#eef6ff', [3, -2.5, 34, -2, 39, 1, 3, 2.5]); c.restore(); if (o.cut > 0) { c.globalAlpha = o.cut; c.strokeStyle = '#d8f6ff'; c.lineWidth = 7; c.beginPath(); c.arc(4, -34, 44, -1.1, 0.9); c.stroke(); c.globalAlpha = 1; } }
    c.restore();
  }
  var HERO = { body: '#20254a', dark: '#141833', sash: '#ff3b57', tail: 1 }, GUARD = { body: '#8a4b2a', dark: '#4d2715', sash: '#ffcf4a' }, ARCHER = { body: '#2f7a5b', dark: '#1a4735', sash: '#eaffc2', bow: 1 }, BOSS = { body: '#7a1030', dark: '#3f0719', sash: '#ffd23d', horn: 1, s: 1.75 };
  function look(o, x) { var r = {}, k; for (k in o) r[k] = o[k]; for (k in x) r[k] = x[k]; return r; }
  function Ninja(demo) { this.demo = demo; this.score = 0; this.over = false; this.lv = 0; this.bits = new Bits(); this.time = 0; this.p = fresh(5); this.load(); }
  Ninja.prototype.load = function () { var hp = Math.min(6, this.p.hp + (this.lv ? 2 : 0)), f = this.lv; this.m = stage(NINS[this.lv % 3].split('').map(function (k) { return NINP[k]; })); this.m.e.forEach(function (e) { e.hp = e.k === 'M' ? 9 + f * 2 : 1; if (e.k === 'M') { e.w = 46; e.h = 96; } else if (e.k !== 's') e.h = 48; e.cool = 1; }); this.P = paper('nin' + this.lv % 3, NINL[this.lv % 3]); this.p = fresh(hp); this.p.h = 50; this.cam = this.run = this.cut = this.cool = this.puff = 0; this.smoke = 1; this.shots = []; this.done = 0; this.msg = 'STAGE ' + (this.lv + 1); this.msgT = 1.6; };
  Ninja.prototype.hurt = function (fell) {
    var p = this.p; if (!fell && p.inv > 0) return; p.hp--; p.inv = 1.4; if (!this.demo) sfx('hit'); this.bits.burst(p.x, Math.min(p.y - 26, H - 30), ['#ff3b57', '#fff'], 14, 260);
    if (p.hp <= 0) { if (this.demo) p.hp = 5; else { this.over = true; sfx('die'); return; } } if (fell) { p.x = p.safe; p.y = p.safeY - 2; p.vx = p.vy = 0; } else p.vx = -p.d * 220;
  };
  Ninja.prototype.strike = function (e, n) {
    e.hp -= n; e.hit = 0.16; this.bits.burst(e.x, e.y - e.h * 0.6, ['#fff', '#ffcf4a', '#ff3b57'], e.hp > 0 ? 8 : 24, 300); if (e.hp > 0) { if (!this.demo) sfx('tick'); return; }
    this.score += e.k === 'M' ? 1000 : 100; if (!this.demo) sfx('boom'); if (e.k === 'M') { this.done = 2; this.score += this.p.hp * 100; this.msg = 'STAGE CLEAR'; this.msgT = 2; this.bits.burst(e.x, e.y - 60, ['#ffd23d', '#ff3b57', '#fff'], 80, 460); if (!this.demo) sfx('win'); }
  };
  Ninja.prototype.step = function (dt, k) {
    var s = this, p = this.p, m = this.m; this.time += dt; this.bits.step(dt, 600); ['msgT', 'cut', 'cool', 'puff'].forEach(function (n) { if (s[n] > 0) s[n] = Math.max(0, s[n] - dt * (n === 'cut' ? 5 : 1)); }); p.inv = Math.max(0, p.inv - dt);
    if (this.done > 0) { this.done -= dt; if (this.done <= 0) { this.lv++; this.load(); } return; }
    var foes = m.e.filter(function (e) { return e.k !== 's'; }), ahead = null; foes.forEach(function (e) { var dx = (e.x - p.x) * p.d; if (dx > -10 && dx < 96 && Math.abs(e.y - p.y) < 70 && (!ahead || dx < Math.abs(ahead.x - p.x))) ahead = e; });
    if (this.demo) { k = scout(m, p, []); foes.forEach(function (e) { var dx = e.x - p.x; if (dx > 0 && dx < 430 && Math.abs(e.y - p.y) < 60) { k.ok = 1; if (dx < 170) k.r = 0; } if (e.k === 'M' && dx <= 0) { k.r = 0; k.l = dx < -60 ? 1 : p.d > 0 ? 1 : 0; k.ok = p.d < 0; } }); this.shots.forEach(function (a) { if (a.bad && a.x > p.x && a.x - p.x < 105 && Math.abs(a.y - p.y + 30) < 40 && p.air === 0) k.pu = 1; }); }
    if (runner(p, k, dt, 255, k.pu) && !this.demo) sfx('nav');
    shift(m, p, dt); this.run += Math.abs(p.vx) * dt * 0.05;
    if (p.on && hard(tileAt(m, p.x, p.y + 4)) && hard(tileAt(m, p.x - 30, p.y + 4)) && !p.inv) { p.safe = p.x - 12; p.safeY = p.y; } if (!p.safeY) p.safeY = 13 * T;
    if (p.y > H + 60) return this.hurt(true); if (tileAt(m, p.x, p.y - 6) === '^') this.hurt();
    /* OK slashes when somebody is close and throws a star when they are not */
    if (k.ok && this.cool <= 0) { this.cool = 0.24; if (ahead) { this.cut = 1; this.strike(ahead, 2); } else this.shots.push({ x: p.x + p.d * 20, y: p.y - 34, v: p.d * 640, t: 0.8 }); if (!this.demo) sfx('shot'); }
    if (k.pd && this.smoke > 0) { this.smoke--; this.puff = 0.7; p.inv = 1.6; foes.forEach(function (e) { if (Math.abs(e.x - p.x) < 560) s.strike(e, 4); }); this.shots = this.shots.filter(function (a) { return !a.bad; }); if (!this.demo) sfx('boost'); }
    this.shots = this.shots.filter(function (a) {
      a.t -= dt; a.x += a.v * dt; if (a.t <= 0 || hard(tileAt(m, a.x, a.y))) return false; if (a.bad) { if (Math.abs(a.x - p.x) < 18 && a.y > p.y - p.h && a.y < p.y) { s.hurt(); return false; } return true; }
      for (var i = 0; i < foes.length; i++) { var e = foes[i]; if (e.hp > 0 && Math.abs(a.x - e.x) < e.w / 2 + 8 && a.y > e.y - e.h && a.y < e.y) { s.strike(e, 1); return false; } } return true;
    });
    m.e = m.e.filter(function (e) {
      if (e.hp <= 0) return false; var dx = p.x - e.x; if (Math.abs(dx) > 640) return true; e.t += dt; if (e.hit > 0) e.hit -= dt; if (e.cool > 0) e.cool -= dt;
      if (e.k === 's') { if (near(e, p, 30, 46)) { s.score += 50; s.scrolls = (s.scrolls || 0) + 1; if (s.scrolls % 5 === 0) s.smoke++; s.bits.burst(e.x, e.y - 18, ['#ffe9b0', '#fff'], 9, 180); if (!s.demo) sfx('brick', 6); return false; } return true; }
      e.d = dx > 0 ? 1 : -1;
      if (e.k === 'g') { if (e.wind > 0) { e.wind -= dt; if (e.wind <= 0) { e.sw = 1; if (Math.abs(dx) < 62 && Math.abs(e.y - p.y) < 50) s.hurt(); e.cool = 1; } } else { if (e.sw > 0) e.sw -= dt * 4; e.vx = Math.abs(dx) > 48 && Math.abs(dx) < 430 && e.cool < 0.6 && hard(tileAt(m, e.x + e.d * 20, e.y + 6)) && tileAt(m, e.x + e.d * 24, e.y - 6) !== '^' ? e.d * (92 + s.lv * 12) : 0; e.vy = 200; shift(m, e, dt); e.run = (e.run || 0) + Math.abs(e.vx) * dt * 0.06; if (Math.abs(dx) < 56 && Math.abs(e.y - p.y) < 50 && e.cool <= 0) e.wind = 0.42; } }
      if (e.k === 'a' && e.cool <= 0 && Math.abs(dx) < 520) { e.cool = Math.max(1.3, 2.3 - s.lv * 0.2); s.shots.push({ x: e.x + e.d * 20, y: e.y - 34, v: e.d * 300, t: 2.4, bad: 1 }); }
      if (e.k === 'M') {
        if (e.wind > 0) { e.wind -= dt; if (e.wind <= 0) { e.sw = 1; e.cool = 1.5; if (Math.abs(dx) < 105 && p.y > e.y - 80) s.hurt(); else s.shots.push({ x: e.x + e.d * 40, y: e.y - 24, v: e.d * 330, t: 2.2, bad: 1, wave: 1 }); } }
        else { if (e.sw > 0) e.sw -= dt * 3; e.vx = Math.abs(dx) > 90 ? e.d * (70 + s.lv * 10) : 0; e.vy = 200; if (hard(tileAt(m, e.x + e.d * 34, e.y + 6))) shift(m, e, dt); e.run = (e.run || 0) + Math.abs(e.vx) * dt * 0.05; if (e.cool <= 0) e.wind = 0.6; }
      }
      return true;
    });
    this.cam = clamp(p.x - 360, 0, m.w * T - W);
    if (p.x > m.w * T - 30) p.x = m.w * T - 30;
  };
  Ninja.prototype.draw = function (c) {
    var s = this, cam = this.cam, p = this.p; scene(c, this.P, this.m, cam);
    this.m.e.forEach(function (e) {
      var x = e.x - cam, y = e.y; if (x < -90 || x > W + 90) return;
      if (e.k === 's') { var yy = y - 18 + Math.sin(e.t * 4) * 3; glow(c, x, yy, 26, '#ffd98a', 0.6); c.fillStyle = '#fff0c4'; c.fillRect(x - 9, yy - 6, 18, 12); c.fillStyle = '#c4384a'; c.fillRect(x - 12, yy - 8, 4, 16); c.fillRect(x + 8, yy - 8, 4, 16); return; }
      if (e.wind > 0) glow(c, x, y - e.h * 0.7, e.h, '#ff3b57', 0.55); fighter(c, x, y, e.d, e.run || 0, look(e.k === 'g' ? GUARD : e.k === 'a' ? ARCHER : BOSS, { cut: e.sw > 0 ? e.sw : 0, raise: e.wind > 0 })); if (e.hit > 0) glow(c, x, y - e.h / 2, e.h * 0.8, '#ffffff', 0.8);
      if (e.k === 'M') { c.fillStyle = 'rgba(0,0,0,.5)'; c.fillRect(x - 46, y - 150, 92, 9); c.fillStyle = '#ff3b57'; c.fillRect(x - 45, y - 149, 90 * Math.max(0, e.hp) / (9 + s.lv * 2), 7); }
    });
    this.shots.forEach(function (a) { var x = a.x - cam; if (a.wave) { glow(c, x, a.y, 46, '#ff7a3d', 0.9); c.strokeStyle = '#ffe0a8'; c.lineWidth = 6; c.beginPath(); c.arc(x - (a.v > 0 ? 16 : -16), a.y, 24, a.v > 0 ? -1 : 2.14, a.v > 0 ? 1 : 4.14); c.stroke(); } else if (a.bad) { c.fillStyle = '#d9a066'; c.fillRect(x - 16, a.y - 1.5, 32, 3); poly(c, '#fff', a.v > 0 ? [x + 14, a.y - 5, x + 24, a.y, x + 14, a.y + 5] : [x - 14, a.y - 5, x - 24, a.y, x - 14, a.y + 5]); } else { c.save(); c.translate(x, a.y); c.rotate(s.time * 26); poly(c, '#eef6ff', [0, -11, 3, -3, 11, 0, 3, 3, 0, 11, -3, 3, -11, 0, -3, -3]); blob(c, 0, 0, 2, 2, '#20254a'); c.restore(); } });
    if (!(p.inv > 0 && this.puff <= 0 && Math.floor(p.inv * 12) % 2) && !this.over) fighter(c, p.x - cam, p.y, p.d, this.run, look(HERO, { cut: this.cut, air: !p.on }));
    c.save(); c.translate(-cam, 0); this.bits.draw(c); c.restore();
    if (this.puff > 0) { for (var i = 0; i < 12; i++) { c.globalAlpha = this.puff * 0.9; blob(c, p.x - cam + Math.cos(i * 2.4) * (0.75 - this.puff) * 620, p.y - 40 + Math.sin(i * 1.7) * (0.75 - this.puff) * 200, 60 + (0.7 - this.puff) * 120, 50 + (0.7 - this.puff) * 90, i % 3 ? '#c9b8ff' : '#fff'); } c.globalAlpha = 1; }
  };
  Ninja.prototype.hud = function () { return { a: ['Score', this.score], b: ['Health', this.p.hp], c: ['Smoke', this.smoke], d: ['Stage', this.lv + 1], warn: this.p.hp === 1, msg: this.msgT > 0 ? this.msg : '' }; };

  /* ───────────── box art, 460x620 ───────────── */
  function title(q, lines, y, size, cols, edge) {
    q.textAlign = 'center'; q.lineJoin = 'round';
    lines.forEach(function (t, i) {
      var yy = y + i * size * 1.3; q.font = size + 'px "Press Start 2P", monospace';
      q.strokeStyle = edge; q.lineWidth = size * 0.36; q.strokeText(t, 230, yy + 5); q.fillStyle = edge; q.fillText(t, 230, yy + 7);
      var g = q.createLinearGradient(0, yy - size, 0, yy); g.addColorStop(0, cols[0]); g.addColorStop(0.5, cols[1]); g.addColorStop(0.52, cols[2]); g.addColorStop(1, cols[3]); q.fillStyle = g; q.fillText(t, 230, yy);
    });
  }
  function cover(id) {
    var c = mk(460, 620), q = c.getContext('2d'), i, g;
    if (id === 'drive') {
      driveArt(); g = q.createLinearGradient(0, 0, 0, 360); g.addColorStop(0, '#12062f'); g.addColorStop(0.5, '#6b1580'); g.addColorStop(1, '#ff7a5c'); q.fillStyle = g; q.fillRect(0, 0, 460, 620);
      q.drawImage(SKY, 345, 60, 270, 218, 70, 128, 320, 258); q.drawImage(HILLS, 100, 0, 500, 110, 0, 262, 460, 110);
      q.fillStyle = '#1a0833'; q.fillRect(0, 368, 460, 252);
      q.strokeStyle = '#ff46aa'; q.lineWidth = 2; for (i = 0; i < 9; i++) { var y = 370 + i * i * 4.2; q.beginPath(); q.moveTo(0, y); q.lineTo(460, y); q.stroke(); }
      for (i = -9; i < 10; i++) { q.beginPath(); q.moveTo(230 + i * 26, 368); q.lineTo(230 + i * 150, 620); q.stroke(); }
      poly(q, '#fff2fa', [214, 368, 246, 368, 560, 620, -100, 620]); poly(q, '#292143', [216, 368, 244, 368, 530, 620, -70, 620]);
      for (i = 0; i < 4; i++) { var a = 380 + i * i * 22, b = a + 12 + i * 12, wa = (a - 366) / 50, wb = (b - 366) / 50; poly(q, '#5ff0ee', [230 - wa, a, 230 + wa, a, 230 + wb, b, 230 - wb, b]); }
      q.drawImage(PALM, -46, 128, 200, 320); q.save(); q.translate(460, 0); q.scale(-1, 1); q.drawImage(PALM, -50, 158, 180, 290); q.restore();
      glow(q, 118, 520, 90, '#ff2b55', 0.8); glow(q, 342, 520, 90, '#ff2b55', 0.8); q.save(); q.translate(230, 510); q.rotate(-0.045); q.drawImage(CARS[0], -160, -90, 320, 180); q.restore();
      title(q, ['NIGHT', 'DRIVE'], 82, 52, ['#fff', '#ffd1ec', '#ff4fa0', '#ffb347'], '#1b0640');
    } else if (id === 'raid') {
      starArt(); q.drawImage(SPACE, 500, 0, 460, 540, 0, 0, 460, 620);
      for (i = 0; i < 70; i++) { q.fillStyle = 'rgba(255,255,255,' + rnd(0.2, 1) + ')'; q.fillRect(rnd(0, 460), rnd(0, 620), 3, 3); }
      [[70, 270, 0, 8], [340, 300, 1, 9], [196, 226, 2, 6]].forEach(function (a) { var s = sprite(ALIENS[a[2]], { a: ACOL[a[2]], w: '#fff' }, a[3]); glow(q, a[0] + s.width / 2, a[1] + s.height / 2, 90, ACOL[a[2]], 0.6); q.drawImage(s, a[0] - (a[0] > 300 ? 10 : 0), a[1]); });
      [[186, 380], [274, 380]].forEach(function (p) { glow(q, p[0], p[1] + 30, 50, '#36d6ff', 1); q.fillStyle = '#e8fdff'; q.fillRect(p[0] - 4, p[1] - 30, 8, 80); });
      glow(q, 230, 610, 150, '#ff8a3d', 1); q.drawImage(sprite(SHIP, SHIPPAL, 14), 139, 432);
      title(q, ['STAR', 'RAID'], 86, 60, ['#fff', '#bff3ff', '#2fa8ff', '#5b4dff'], '#060a33');
    } else if (id === 'brick') {
      brickArt(); q.drawImage(BRICKBG, 0, 0, 460, 540, 0, 0, 460, 620);
      LEVELS[0].forEach(function (r, y) { for (var x = 0; x < 12; x++) if (r[x] !== '.') { var ex = x > 7 && y > 3 ? (x - 7) * 7 : 0, ey = x > 7 && y > 3 ? (x - 7) * 9 : 0; brickBox(q, 34 + x * 33 + ex, 218 + y * 27 + ey, 30, 24, BC[r[x]]); } });
      for (i = 0; i < 12; i++) { q.globalAlpha = i / 14; q.fillStyle = '#ff8ad0'; q.beginPath(); q.arc(196 + i * 11, 548 - i * 9, 4 + i, 0, PI2); q.fill(); } q.globalAlpha = 1;
      glow(q, 330, 440, 110, '#ff7fd1', 0.9); q.fillStyle = '#fff'; q.beginPath(); q.arc(330, 440, 19, 0, PI2); q.fill();
      glow(q, 170, 578, 150, '#2fe0e6', 0.8); brickBox(q, 70, 562, 200, 28, '#e9f6ff'); q.fillStyle = '#ff4d6d'; q.fillRect(70, 562, 26, 28); q.fillRect(244, 562, 26, 28);
      title(q, ['BRICK', 'STORM'], 86, 52, ['#fff', '#fff3b8', '#ffcf33', '#ff7a2f'], '#1a0740');
    } else if (id === 'fox') {
      var A = paper('fox0', FOXL[0]); q.drawImage(A.sky, 440, 0, 400, 540, 0, 0, 460, 620); A.back.forEach(function (b, i) { q.drawImage(b, 100 + i * 90, 0, 400, 540, 0, 20, 460, 620); });
      [[0, 520, 3], [3, 560, 7]].forEach(function (r) { for (var x = r[0]; x < r[0] + r[2]; x++) for (var y = 0; y < 3; y++) q.drawImage(A.tile[y ? 0 : 1], x * 62, r[1] + y * 62, 62, 62); });
      q.save(); q.translate(290, 236); q.scale(1.7, 1.7); crate(q, 0, 0); crate(q, 36, 0); q.restore(); [[70, 440], [128, 390], [390, 470]].forEach(function (p) { glow(q, p[0], p[1], 50, '#7df6ff', 0.7); jewel(q, p[0], p[1], 23, '#38cfe8', '#dcffff'); });
      q.save(); q.translate(382, 562); q.scale(2, 2); bug(q, 0, 0, -1, 0.3); q.restore(); fox(q, 212, 478, 1, 1.2, true, 3.5); title(q, ['FOX', 'LEAP'], 90, 62, ['#fff', '#fff3b8', '#ffb02e', '#ff5a3d'], '#3a1408');
    } else if (id === 'ninja') {
      var N = paper('nin1', NINL[1]); q.drawImage(N.sky, 470, 0, 400, 540, 0, 0, 460, 620); N.back.forEach(function (b, i) { q.drawImage(b, 80 + i * 60, 0, 400, 540, 0, 10, 460, 620); }); for (i = 0; i < 8; i++) { q.drawImage(N.tile[1], i * 62, 548, 62, 62); q.drawImage(N.tile[0], i * 62, 610, 62, 62); }
      fighter(q, 366, 548, -1, 0.6, look(BOSS, { s: 3.1, raise: 1 })); fighter(q, 150, 470, 1, 1, look(HERO, { s: 3.7, air: 1, cut: 0.75 })); [[330, 214], [418, 262]].forEach(function (p, i) { q.save(); q.translate(p[0], p[1]); q.rotate(0.4 + i); q.scale(2.2, 2.2); poly(q, '#eef6ff', [0, -11, 3, -3, 11, 0, 3, 3, 0, 11, -3, 3, -11, 0, -3, -3]); q.restore(); });
      title(q, ['SHADOW', 'BLADE'], 86, 50, ['#fff', '#ffd6c9', '#ff4a4a', '#b3123c'], '#1c0514');
    } else {
      cityArt(); q.drawImage(CITY, 120, 0, 400, 540, 0, 0, 460, 620); q.fillStyle = 'rgba(5,6,24,.35)'; q.fillRect(0, 0, 460, 620); var B = 46;
      ['....4...6.', '1.44.2.666', '1144222.33', '55.4007733', '5177007744'].forEach(function (r, y) { for (var x = 0; x < 10; x++) if (r[x] !== '.') gem(q, x * B, 390 + y * B, B, SHAPES[+r[x] % 7][0], x === 5 && y === 1); });
      q.fillStyle = 'rgba(179,107,255,.2)'; q.fillRect(4 * B, 190, 3 * B, 200); glow(q, 5.5 * B, 250, 170, '#b36bff', 0.9); [[4, 0], [5, 0], [6, 0], [5, 1]].forEach(function (b, i) { gem(q, b[0] * B, 216 + b[1] * B, B, '#b36bff', i === 3); });
      title(q, ['NEON', 'DROP'], 88, 60, ['#fff', '#c9f7ff', '#2de2ff', '#b36bff'], '#080a2c');
    }
    return c;
  }

  return {
    list: [
      { id: 'drive', name: 'Night Drive', line: 'Race the sunset. Dodge traffic and reach each checkpoint before time runs out.', keys: 'Left and Right steer. Down brakes. OK fires a boost.', make: Drive },
      { id: 'raid', name: 'Star Raid', line: 'Hold off wave after wave. Your guns fire on their own, so just fly.', keys: 'Arrows fly. OK drops a bomb that clears the screen.', make: Raid },
      { id: 'brick', name: 'Brick Storm', line: 'Smash pixel pictures brick by brick. Catch drops for extra balls and a wider paddle.', keys: 'Left and Right move. OK launches the ball.', make: Brick },
      { id: 'drop', name: 'Neon Drop', line: 'Fit the falling blocks together and clear full rows. Clear a star to blast the row below too.', keys: 'Left and Right move. Up turns. Down speeds up. OK drops.', make: Drop },
      { id: 'fox', name: 'Fox Leap', line: 'Run, jump and bounce to the glowing gate. Hop on beetles and bump the crates for crystals.', keys: 'Left and Right run. Up or OK jumps.', make: Fox },
      { id: 'ninja', name: 'Shadow Blade', line: 'Fight across the rooftops, dodge the archers and beat the captain at the end of each stage.', keys: 'Left and Right run. Up jumps. OK attacks. Down throws smoke.', make: Ninja }
    ],
    cover: cover, sound: function (f) { sfx = f; }, W: W, H: H
  };
})();
