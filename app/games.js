/* Four original arcade games on a 960x540 canvas.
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

  /* ───────────── Jungle Serpent ───────────── */
  var JUNGLE = null, CELL = 36, GX = 24, GY = 13, OX = 48, OY = 50;
  function leaf(q, x, y, a, l, col, rib) {
    q.save(); q.translate(x, y); q.rotate(a); q.fillStyle = col; q.beginPath(); q.moveTo(0, 0); q.quadraticCurveTo(l * 0.5, -l * 0.34, l, 0); q.quadraticCurveTo(l * 0.5, l * 0.34, 0, 0); q.fill();
    q.strokeStyle = rib; q.lineWidth = 2; q.beginPath(); q.moveTo(0, 0); q.lineTo(l * 0.92, 0); q.stroke(); q.restore();
  }
  function foliage(q, w, h, n) {
    for (var i = 0; i < n; i++) {
      var e = i % 4, x = e < 2 ? (i / n) * w * 1.02 : e === 2 ? -8 : w + 8, y = e === 0 ? -8 : e === 1 ? h + 8 : (i / n) * h;
      var a = Math.atan2(h / 2 - y, w / 2 - x) + rnd(-0.8, 0.8);
      leaf(q, x, y, a, rnd(50, 104), pick(['#0a4a35', '#0e6a45', '#13874f', '#07382d']), 'rgba(160,255,170,.22)');
    }
  }
  function snakeArt() {
    if (JUNGLE) return;
    JUNGLE = mk(W, H); var q = JUNGLE.getContext('2d'); q.fillStyle = '#04241f'; q.fillRect(0, 0, W, H); foliage(q, W, H, 130);
    for (var y = 0; y < GY; y++) for (var x = 0; x < GX; x++) { q.fillStyle = (x + y) % 2 ? '#0d3f38' : '#0a372f'; q.fillRect(OX + x * CELL, OY + y * CELL, CELL, CELL); }
    q.strokeStyle = '#f2c14e'; q.lineWidth = 4; q.strokeRect(OX - 4, OY - 4, GX * CELL + 8, GY * CELL + 8);
    var g = q.createRadialGradient(480, 270, 90, 480, 270, 560); g.addColorStop(0, 'rgba(90,255,190,.16)'); g.addColorStop(1, 'rgba(0,10,10,.5)'); q.fillStyle = g; q.fillRect(0, 0, W, H);
  }
  function Snake(demo) {
    snakeArt();
    this.demo = demo; this.score = 0; this.over = false; this.s = []; for (var i = 0; i < (demo ? 14 : 5); i++) this.s.push([11 - i < 0 ? 0 : 11 - i, i > 11 ? 6 + i - 11 : 6]);
    this.dir = [1, 0]; this.q = []; this.t = 0; this.f = 0; this.bits = new Bits(); this.gold = null; this.ate = 0; this.time = 0; this.place();
  }
  Snake.prototype.free = function (x, y) { return x >= 0 && y >= 0 && x < GX && y < GY && !this.s.some(function (p, i, a) { return i < a.length - 1 && p[0] === x && p[1] === y; }); };
  Snake.prototype.cell = function () { var x, y, n = 0; do { x = Math.floor(rnd(0, GX)); y = Math.floor(rnd(0, GY)); } while (!this.free(x, y) && n++ < 900); return [x, y]; };
  Snake.prototype.place = function () { this.food = this.cell(); };
  Snake.prototype.turn = function (d) { var l = this.q.length ? this.q[this.q.length - 1] : this.dir; if (this.q.length < 3 && (l[0] !== -d[0] || l[1] !== -d[1]) && (l[0] !== d[0] || l[1] !== d[1])) this.q.push(d); };
  Snake.prototype.space = function (x, y) {
    var seen = {}, st = [[x, y]], n = 0, s = this;
    while (st.length && n < 70) { var p = st.pop(), k = p[0] + ',' + p[1]; if (seen[k] || !s.free(p[0], p[1])) continue; seen[k] = 1; n++; st.push([p[0] + 1, p[1]], [p[0] - 1, p[1]], [p[0], p[1] + 1], [p[0], p[1] - 1]); }
    return n;
  };
  Snake.prototype.step = function (dt, k) {
    var s = this; this.time += dt; this.bits.step(dt);
    if (this.gold) { this.gold[2] -= dt; if (this.gold[2] <= 0) this.gold = null; }
    if (k && !this.demo) { if (k.pl) this.turn([-1, 0]); if (k.pr) this.turn([1, 0]); if (k.pu) this.turn([0, -1]); if (k.pd) this.turn([0, 1]); }
    this.t += dt; var gap = Math.max(0.072, 0.135 - this.ate * 0.0018); this.f = Math.min(1, this.t / gap); if (this.t < gap) return; this.t -= gap; this.f = this.t / gap;
    var h = this.s[0];
    if (this.demo) {
      var best = -1e9, bd = this.dir;
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) {
        var x = h[0] + d[0], y = h[1] + d[1]; if (!s.free(x, y)) return;
        var v = Math.min(60, s.space(x, y)) * 4 - Math.abs(x - s.food[0]) - Math.abs(y - s.food[1]); if (v > best) { best = v; bd = d; }
      });
      this.dir = bd; if (best < 0 && best > -1e8 || this.s.length > 46) { this.s.length = 14; }
    } else if (this.q.length) this.dir = this.q.shift();
    var nx = h[0] + this.dir[0], ny = h[1] + this.dir[1];
    if (!this.free(nx, ny)) { if (this.demo) { Snake.call(this, true); return; } this.over = true; sfx('die'); this.bits.burst(OX + h[0] * CELL + 18, OY + h[1] * CELL + 18, ['#ffcf4a', '#ff7a2f', '#fff'], 50, 380); return; }
    this.s.unshift([nx, ny]); this.tail = null;
    var px = OX + nx * CELL + 18, py = OY + ny * CELL + 18;
    if (nx === this.food[0] && ny === this.food[1]) { this.ate++; this.score += 10; this.place(); this.bits.burst(px, py, ['#ff4d6d', '#ffd1d9', '#7dff8a'], 18, 240); if (!this.demo) sfx('brick', this.ate % 9); if (this.ate % 5 === 0) { var g = this.cell(); this.gold = [g[0], g[1], 7]; } }
    else this.tail = this.s.pop();
    if (this.gold && nx === this.gold[0] && ny === this.gold[1]) { this.score += 50; this.gold = null; this.bits.burst(px, py, ['#ffd23d', '#fff'], 34, 320); if (!this.demo) sfx('win'); }
  };
  Snake.prototype.draw = function (c) {
    c.drawImage(JUNGLE, 0, 0);
    var s = this.s, f = this.f, pts = [], i, t = this.time;
    function P(p) { return [OX + p[0] * CELL + 18, OY + p[1] * CELL + 18]; }
    for (i = 0; i < s.length; i++) { var a = P(s[i]), b = P(s[i + 1] || this.tail || s[i]); pts.push([b[0] + (a[0] - b[0]) * f, b[1] + (a[1] - b[1]) * f]); }
    var fr = P(this.food), pu = 1 + Math.sin(t * 6) * 0.08;
    glow(c, fr[0], fr[1], 40, '#ff4d6d', 0.55); c.fillStyle = '#d81e46'; c.beginPath(); c.arc(fr[0], fr[1] + 2, 13 * pu, 0, PI2); c.fill(); c.fillStyle = '#ff6f88'; c.beginPath(); c.arc(fr[0] - 4, fr[1] - 2, 6, 0, PI2); c.fill(); leaf(c, fr[0], fr[1] - 10, -0.7, 16, '#7dff8a', '#1c7a3a');
    if (this.gold) { var g = P(this.gold); glow(c, g[0], g[1], 54, '#ffd23d', 0.8); poly(c, '#ffe88a', [g[0], g[1] - 15, g[0] + 13, g[1], g[0], g[1] + 15, g[0] - 13, g[1]]); poly(c, '#fff9da', [g[0], g[1] - 15, g[0] + 13, g[1], g[0], g[1]]); }
    c.lineCap = c.lineJoin = 'round';
    [[34, 'rgba(0,0,0,.35)', 4], [30, '#b3480f', 0], [24, '#ff8a1f', 0]].forEach(function (L) { c.strokeStyle = L[1]; c.lineWidth = L[0]; c.beginPath(); c.moveTo(pts[0][0] + L[2], pts[0][1] + L[2]); for (var j = 1; j < pts.length; j++) c.lineTo(pts[j][0] + L[2], pts[j][1] + L[2]); c.stroke(); });
    for (i = 1; i < pts.length; i++) { c.fillStyle = i % 2 ? '#ffd45c' : '#5b1d08'; var p = pts[i], z = i % 2 ? 7 : 5; poly(c, c.fillStyle, [p[0], p[1] - z, p[0] + z, p[1], p[0], p[1] + z, p[0] - z, p[1]]); }
    var h = pts[0], d = this.dir, n = [-d[1], d[0]];
    c.fillStyle = '#ff9a2e'; c.beginPath(); c.arc(h[0], h[1], 18, 0, PI2); c.fill(); c.beginPath(); c.arc(h[0] + d[0] * 9, h[1] + d[1] * 9, 13, 0, PI2); c.fill();
    if (Math.sin(t * 5) > 0.3) { c.strokeStyle = '#ff2f55'; c.lineWidth = 3; c.beginPath(); c.moveTo(h[0] + d[0] * 20, h[1] + d[1] * 20); c.lineTo(h[0] + d[0] * 32, h[1] + d[1] * 32); c.stroke(); }
    [-1, 1].forEach(function (e) { var x = h[0] + d[0] * 4 + n[0] * 9 * e, y = h[1] + d[1] * 4 + n[1] * 9 * e; c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, 6, 0, PI2); c.fill(); c.fillStyle = '#1a0a05'; c.beginPath(); c.arc(x + d[0] * 2, y + d[1] * 2, 3, 0, PI2); c.fill(); });
    this.bits.draw(c);
  };
  Snake.prototype.hud = function () { return { a: ['Score', this.score], b: ['Length', this.s.length], c: ['Fruit', this.ate], d: ['Golden', this.gold ? Math.ceil(this.gold[2]) + 's' : 'soon'], msg: '' }; };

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
    } else {
      g = q.createRadialGradient(230, 380, 20, 230, 360, 420); g.addColorStop(0, '#1f8f63'); g.addColorStop(1, '#03201c'); q.fillStyle = g; q.fillRect(0, 0, 460, 620); foliage(q, 460, 620, 84);
      q.fillStyle = 'rgba(3,32,28,.55)'; q.fillRect(0, 0, 460, 190);
      q.lineCap = 'round'; var path = function (o) { q.beginPath(); q.moveTo(70 + o, 660 + o); q.bezierCurveTo(20 + o, 500 + o, 430 + o, 600 + o, 380 + o, 480 + o); q.bezierCurveTo(340 + o, 390 + o, 90 + o, 480 + o, 110 + o, 360 + o); q.bezierCurveTo(124 + o, 280 + o, 230 + o, 300 + o, 268 + o, 296 + o); };
      [[72, 'rgba(0,0,0,.35)', 9], [66, '#b3480f', 0], [54, '#ff8a1f', 0]].forEach(function (L) { q.strokeStyle = L[1]; q.lineWidth = L[0]; path(L[2]); q.stroke(); });
      q.strokeStyle = '#ffd45c'; q.lineWidth = 20; q.setLineDash([2, 38]); path(0); q.stroke(); q.strokeStyle = '#5b1d08'; q.lineWidth = 11; q.setLineDash([2, 38]); q.lineDashOffset = 20; path(0); q.stroke(); q.setLineDash([]);
      q.fillStyle = '#ff9a2e'; q.beginPath(); q.ellipse(286, 292, 58, 44, 0.05, 0, PI2); q.fill(); q.strokeStyle = '#ff2f55'; q.lineWidth = 6; q.beginPath(); q.moveTo(342, 298); q.quadraticCurveTo(366, 294, 378, 310); q.stroke();
      [[290, 268], [298, 312]].forEach(function (e) { q.fillStyle = '#fff'; q.beginPath(); q.arc(e[0], e[1], 14, 0, PI2); q.fill(); q.fillStyle = '#1a0a05'; q.beginPath(); q.arc(e[0] + 5, e[1], 7, 0, PI2); q.fill(); });
      glow(q, 402, 372, 70, '#ff4d6d', 0.8); q.fillStyle = '#d81e46'; q.beginPath(); q.arc(402, 372, 28, 0, PI2); q.fill(); q.fillStyle = '#ff6f88'; q.beginPath(); q.arc(393, 363, 12, 0, PI2); q.fill(); leaf(q, 402, 346, -0.8, 38, '#7dff8a', '#1c7a3a');
      title(q, ['JUNGLE', 'SERPENT'], 84, 44, ['#fff', '#eaffc2', '#a7f05a', '#2fc46a'], '#04261f');
    }
    return c;
  }

  return {
    list: [
      { id: 'drive', name: 'Night Drive', line: 'Race the sunset. Dodge traffic and reach each checkpoint before time runs out.', keys: 'Left and Right steer. Down brakes. OK fires a boost.', make: Drive },
      { id: 'raid', name: 'Star Raid', line: 'Hold off wave after wave. Your guns fire on their own, so just fly.', keys: 'Arrows fly. OK drops a bomb that clears the screen.', make: Raid },
      { id: 'brick', name: 'Brick Storm', line: 'Smash pixel pictures brick by brick. Catch drops for extra balls and a wider paddle.', keys: 'Left and Right move. OK launches the ball.', make: Brick },
      { id: 'snake', name: 'Jungle Serpent', line: 'Eat, grow and never bite your own tail. Grab the golden gem before it fades.', keys: 'Arrows turn. Walls and your tail end the run.', make: Snake }
    ],
    cover: cover, sound: function (f) { sfx = f; }, W: W, H: H
  };
})();
