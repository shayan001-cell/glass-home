/* Seasons and living weather: falling snow, rain, leaves, blossom, sunlight and fireflies, drawn over the photo and behind the glass. */
var Live = (function () {
  'use strict';
  var cv = document.getElementById('fx'), c = cv.getContext('2d'), W = cv.width, H = cv.height, stage = document.getElementById('stage'), sky = document.getElementById('sky');
  var NAMES = { winter: 'Winter', spring: 'Spring', summer: 'Summer', fall: 'Fall' }, KEYS = Object.keys(NAMES), pick = '', on = true, bits = [], kinds = [], key = '', S = {}, last = 0, sunny = false, night = false;
  try { pick = localStorage.getItem('tvSeason') || ''; on = localStorage.getItem('tvLive') !== 'off'; } catch (e) {} if (!NAMES[pick]) pick = '';
  /* solstice and equinox dates, flipped south of the equator */
  function real() { var d = new Date(), k = (d.getMonth() + 1) * 100 + d.getDate(), i = k >= 1221 || k < 320 ? 0 : k < 621 ? 1 : k < 922 ? 2 : 3; if (Info.place().lat < 0) i = (i + 2) % 4; return KEYS[i]; }
  function season() { return pick || real(); }
  function sprite(w, h, f) { var s = document.createElement('canvas'); s.width = w; s.height = h; f(s.getContext('2d')); return s; }
  function dot(r, a, b) { return sprite(r * 2, r * 2, function (x) { var g = x.createRadialGradient(r, r, 0, r, r, r); g.addColorStop(0, a); g.addColorStop(.35, a); g.addColorStop(1, b); x.fillStyle = g; x.fillRect(0, 0, r * 2, r * 2); }); }
  function leaf(a, b) { return sprite(64, 64, function (x) { var g = x.createLinearGradient(8, 8, 56, 56); g.addColorStop(0, a); g.addColorStop(1, b); x.translate(32, 32); x.rotate(.78); x.fillStyle = g; x.beginPath(); x.moveTo(0, -28); x.bezierCurveTo(20, -16, 18, 12, 0, 24); x.bezierCurveTo(-18, 12, -20, -16, 0, -28); x.fill(); x.strokeStyle = 'rgba(90,30,0,.45)'; x.lineWidth = 1.6; x.beginPath(); x.moveTo(0, -24); x.lineTo(0, 31); [-10, 0, 10].forEach(function (y) { x.moveTo(0, y + 6); x.lineTo(10, y - 3); x.moveTo(0, y + 6); x.lineTo(-10, y - 3); }); x.stroke(); }); }
  function petal(a, b) { return sprite(48, 48, function (x) { var g = x.createRadialGradient(24, 40, 2, 24, 22, 26); g.addColorStop(0, b); g.addColorStop(1, a); x.fillStyle = g; x.beginPath(); x.moveTo(24, 44); x.bezierCurveTo(2, 30, 6, 6, 19, 6); x.quadraticCurveTo(23, 7, 24, 12); x.quadraticCurveTo(25, 7, 29, 6); x.bezierCurveTo(42, 6, 46, 30, 24, 44); x.fill(); }); }
  function art() {
    S.snow = [dot(24, 'rgba(255,255,255,.95)', 'rgba(255,255,255,0)')]; S.leaf = [leaf('#ffb13b', '#d9481c'), leaf('#f2622e', '#9c2412'), leaf('#ffd257', '#d98a1c'), leaf('#c9402a', '#7a1d10')]; S.petal = [petal('#ffe3ee', '#ff9ec4'), petal('#fff2f7', '#ffb7d2'), petal('#ffd3e4', '#f783b0')];
    S.fly = [dot(24, 'rgba(255,240,140,.95)', 'rgba(190,255,90,0)')]; S.mote = [dot(24, 'rgba(255,244,200,.8)', 'rgba(255,226,150,0)')]; S.fog = [dot(200, 'rgba(255,255,255,.1)', 'rgba(255,255,255,0)')];
  }
  function R(a, b) { return a + Math.random() * (b - a); }
  function make(k, n) {
    while (n--) { var z = Math.pow(Math.random(), 1.6), b = { k: k, x: R(0, W), y: R(-40, H), z: z, a: R(0, 7), w: R(.5, 1.5), i: Math.floor(R(0, S[k] ? S[k].length : 1)) };
      if (k === 'snow') { b.s = 5 + z * 24; b.v = 24 + z * 74; b.o = z > .75 ? .5 : .5 + z * .5; } if (k === 'leaf') { b.s = 16 + z * 30; b.v = 34 + z * 50; b.o = .95; } if (k === 'petal') { b.s = 9 + z * 20; b.v = 24 + z * 40; b.o = .9; }
      if (k === 'fly') { b.s = 10 + z * 20; b.v = 0; b.y = R(H * .25, H); } if (k === 'mote') { b.s = 5 + z * 18; b.v = -7 - z * 9; b.o = .5; } if (k === 'rain') { b.v = 620 + z * 460; b.o = .13 + z * .24; b.l = 16 + z * 26; } if (k === 'fog') { b.s = R(420, 760); b.v = 0; b.y = R(H * .2, H); b.o = .8; } bits.push(b); }
  }
  /* real weather wins; on calm days the season sets the mood */
  function plan() {
    var w = Info.data(), k = Info.kind(w.cur.code), cd = w.cur.code, s = season(), h = new Date().getHours(), L = [], auto = !pick && w.live; night = pick ? false : w.live ? !w.cur.day : h < 6 || h > 19; sunny = false;
    if (auto && k === 'snow') L.push(['snow', cd === 75 || cd === 86 ? 110 : cd === 73 ? 85 : 60]); else if (auto && (k === 'rain' || k === 'storm')) { L.push(['rain', /^(65|82|95|96|99)$/.test(cd) ? 130 : cd < 60 ? 50 : 90]); if (s === 'fall') L.push(['leaf', 7]); }
    else { if (auto && k === 'fog') L.push(['fog', 9]); if (s === 'winter') L.push(['snow', 34]); if (s === 'fall') L.push(['leaf', 20]); if (s === 'spring') L.push(['petal', 30]); if (s === 'summer') { if (night) L.push(['fly', 26]); else { L.push(['mote', 22]); sunny = !auto || k === 'sun' || k === 'part'; } } }
    var nk = JSON.stringify([L, s, night, on]); if (nk === key) return; key = nk; bits = []; kinds = L.map(function (x) { return x[0]; }); if (!S.snow) art(); L.forEach(function (x) { make(x[0], x[1]); }); KEYS.forEach(function (x) { stage.classList.toggle(x, x === s); });
    sky.className = 'fill ' + (h < 5 || h > 20 ? 'night' : h < 9 ? 'dawn' : h < 16 ? 'day' : h < 19 ? 'dusk' : 'night'); if (!on) c.clearRect(0, 0, W, H);
  }
  function step(t, quiet) {
    if (!on || quiet) { if (last) { c.clearRect(0, 0, W, H); last = 0; } return; } if (t - last < 30) return; var dt = Math.min(.06, (t - last) / 1000), T = t / 1000, wind = Math.sin(T * .13) * 16 + 10, i, b; last = t; c.clearRect(0, 0, W, H);
    if (sunny) { c.save(); c.globalCompositeOperation = 'lighter'; for (i = 0; i < 5; i++) { var q = .42 + i * .2 + Math.sin(T * .09 + i * 2) * .05, g = c.createLinearGradient(0, 0, Math.cos(q) * 900, Math.sin(q) * 900); g.addColorStop(0, 'rgba(255,222,140,' + (.2 + .06 * Math.sin(T * .3 + i)) + ')'); g.addColorStop(1, 'rgba(255,210,120,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(-40, -40); c.lineTo(Math.cos(q - .05) * 1500, Math.sin(q - .05) * 1500); c.lineTo(Math.cos(q + .05) * 1500, Math.sin(q + .05) * 1500); c.fill(); } c.restore(); }
    for (i = 0; i < bits.length; i++) {
      b = bits[i]; b.y += b.v * dt;
      if (b.k === 'rain') { b.x += 90 * dt; if (b.y > H + 40) { b.y = -40; b.x = R(-80, W); } c.strokeStyle = 'rgba(214,232,255,' + b.o + ')'; c.lineWidth = 1 + b.z * 1.1; c.beginPath(); c.moveTo(b.x, b.y); c.lineTo(b.x - b.l * .12, b.y - b.l); c.stroke(); continue; }
      if (b.k === 'fog') b.x += (10 + b.w * 8) * dt; else if (b.k === 'fly') { b.x += Math.cos(T * b.w * .5 + b.a) * 16 * dt; b.y += Math.sin(T * b.w * .7 + b.a * 2) * 14 * dt; } else b.x += (wind * (.4 + b.z) + Math.sin(T * b.w + b.a) * (b.k === 'snow' ? 14 : 34)) * dt;
      var m = b.k === 'fog' ? b.s : 50; if (b.y > H + m) { b.y = -m; b.x = R(-60, W); } if (b.y < -m - 1) { b.y = H + m; b.x = R(0, W); } if (b.x > W + m) b.x = -m; if (b.x < -m - 1) b.x = W + m;
      c.globalAlpha = b.k === 'fly' ? Math.max(0, Math.sin(T * b.w * 1.4 + b.a)) * .95 : b.o; var im = S[b.k][b.i];
      if (b.k === 'leaf' || b.k === 'petal') { c.setTransform(1, 0, 0, 1, b.x, b.y); c.rotate(b.a + T * b.w * .7); c.scale(Math.cos(T * b.w * 1.3 + b.a) * .75 + .25 || .1, 1); c.drawImage(im, -b.s / 2, -b.s / 2, b.s, b.s); c.setTransform(1, 0, 0, 1, 0, 0); } else c.drawImage(im, b.x - b.s / 2, b.y - b.s / 2, b.s, b.s);
    } c.globalAlpha = 1;
  }
  return { plan: plan, step: step, season: season, name: function () { return NAMES[season()]; }, label: function () { return pick ? NAMES[pick] : 'Automatic'; }, on: function () { return on; }, kinds: function () { return on ? kinds : []; },
    toggle: function () { on = !on; try { localStorage.setItem('tvLive', on ? 'on' : 'off'); } catch (e) {} plan(); }, cycle: function () { var o = [''].concat(KEYS); pick = o[(o.indexOf(pick) + 1) % 5]; try { localStorage.setItem('tvSeason', pick); } catch (e) {} plan(); } };
})();
