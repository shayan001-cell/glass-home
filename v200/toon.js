/* Moving cartoon backgrounds. Biscuit the pup and Mochi the cat are original characters drawn in code. The scenery is a still picture; only the two friends and a few small things move, so it stays light on the TV. */
var Toon = (function () {
  'use strict';
  var cv = document.getElementById('toon'), c = cv.getContext('2d'), INK = '#2b2340', id = '', t0 = 0, last = 0, big = 0, dirty = [], drawn = false;
  var PUP = { fur: '#fde9c9', patch: '#e8974a', scarf: '#17a398', belly: '#fff6e6' }, CAT = { fur: '#8f83dc', patch: '#6a5cc0', scarf: '#ffc53d', belly: '#d9d3fb', cat: 1 };
  /* what flutters about in each scene */
  var KIND = { k1: 'star', k2: 'fly', k3: 'glow', k4: 'leaf' };

  function path(x, f, fill, w) { x.beginPath(); f(x); if (fill) { x.fillStyle = fill; x.fill(); } if (w !== 0) { x.lineWidth = w || 5; x.strokeStyle = INK; x.stroke(); } }
  function oval(x, cx, cy, rx, ry, fill, rot, w) { path(x, function (q) { q.ellipse(cx, cy, rx, ry, rot || 0, 0, 7); }, fill, w); }
  function limb(x, x1, y1, x2, y2, col, w) { x.beginPath(); x.moveTo(x1, y1); x.lineTo(x2, y2); x.lineWidth = w + 9; x.strokeStyle = INK; x.stroke(); x.lineWidth = w; x.strokeStyle = col; x.stroke(); }
  function tail(x, P, bx, by, s) {
    x.beginPath(); x.moveTo(bx, by); if (P.cat) x.bezierCurveTo(bx - 34, by + 4, bx - 30 + s * 12, by - 46, bx - 54 + s * 18, by - 60); else x.quadraticCurveTo(bx - 26, by - 8, bx - 22 + s * 14, by - 34);
    x.lineWidth = P.cat ? 20 : 25; x.strokeStyle = INK; x.stroke(); x.lineWidth = P.cat ? 11 : 16; x.strokeStyle = P.cat ? P.fur : P.patch; x.stroke();
  }
  function head(x, P, hx, hy, o) {
    x.save(); x.translate(hx, hy); x.rotate(o.tilt || 0); var s = P.cat ? 1 : 0;
    /* ears */
    [[-20, -1, o.ear], [16, 1, -o.ear]].forEach(function (e) { x.save(); x.translate(e[0], -22); x.rotate(e[1] * .22 + (e[2] || 0)); path(x, function (q) { q.moveTo(-14, 8); q.quadraticCurveTo(s ? -11 : -15, -24, s ? 0 : 2, -33); q.quadraticCurveTo(s ? 11 : 17, -22, 14, 8); }, P.patch); path(x, function (q) { q.moveTo(-6, 4); q.quadraticCurveTo(-4, -14, 1, -20); q.quadraticCurveTo(7, -12, 6, 4); }, '#ffc9b8', 0); x.restore(); });
    oval(x, 0, 0, s ? 37 : 36, s ? 31 : 33, P.fur);
    if (s) { x.lineWidth = 5; x.strokeStyle = P.patch; x.beginPath(); [-9, 0, 9].forEach(function (k) { x.moveTo(k, -27); x.lineTo(k * .8, -17); }); x.stroke(); }
    else { x.save(); x.beginPath(); x.ellipse(0, 0, 33.5, 30.5, 0, 0, 7); x.clip(); oval(x, -24, -12, 21, 27, P.patch, .3, 0); x.restore(); }
    oval(x, 15, 11, s ? 15 : 19, s ? 10 : 13, P.belly, 0, 0);
    /* face */
    x.strokeStyle = INK; x.lineWidth = 4.5;
    if (o.shut) { x.beginPath(); x.arc(-3, -3, 6, .3, 2.84); x.moveTo(29, -1); x.arc(23, -3, 6, .3, 2.84); x.stroke(); }
    else { [-3, 23].forEach(function (k) { x.fillStyle = INK; x.beginPath(); x.ellipse(k, -4, 5, 7, 0, 0, 7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(k + 2, -7, 2.1, 0, 7); x.fill(); }); }
    x.fillStyle = s ? '#ff8f9c' : INK; x.beginPath(); x.ellipse(17, 5, s ? 4.5 : 7, s ? 3.4 : 5, 0, 0, 7); x.fill();
    x.lineWidth = 3.5; if (o.glad) { path(x, function (q) { q.moveTo(8, 13); q.quadraticCurveTo(17, 28, 26, 13); q.closePath(); }, '#ff7d86', 3.5); } else { x.beginPath(); x.arc(12, 11, 5, 0, 2.8); x.moveTo(27, 11); x.arc(22, 11, 5, 0, 2.8); x.stroke(); }
    x.fillStyle = 'rgba(255,120,120,.4)'; x.beginPath(); x.ellipse(-13, 8, 6, 4, 0, 0, 7); x.ellipse(32, 8, 3, 4, 0, 0, 7); x.fill();
    if (s) { x.lineWidth = 2.5; x.beginPath(); [[-17, 9, -34, 5], [-17, 13, -33, 15], [31, 9, 47, 5], [31, 13, 46, 15]].forEach(function (k) { x.moveTo(k[0], k[1]); x.lineTo(k[2], k[3]); }); x.stroke(); }
    x.restore();
  }
  function scarf(x, P, sx, sy, s) { path(x, function (q) { q.moveTo(sx - 8, sy + 4); q.quadraticCurveTo(sx - 30, sy + 8 + s * 8, sx - 44, sy + 2 + s * 14); q.lineTo(sx - 40, sy + 20 + s * 12); q.quadraticCurveTo(sx - 22, sy + 24, sx - 2, sy + 14); }, P.scarf, 4.5); oval(x, sx, sy, 25, 10, P.scarf, -.12, 4.5); }
  /* one pet, feet at 0,0, facing right */
  function pet(x, P, pose, T, o) {
    var w = Math.sin(T * 13), bob = 0, W = P.cat ? 1 : 0; x.lineJoin = x.lineCap = 'round';
    if (pose === 'walk' || pose === 'run') {
      var f = pose === 'run' ? 15 : 8, k = pose === 'run' ? 22 : 13, a = Math.sin(T * f), b = Math.cos(T * f); bob = Math.abs(a) * (pose === 'run' ? -9 : -4);
      limb(x, -24, -30 + bob, -24 - a * k, -7 - Math.max(0, b) * 9, P.patch, 12); limb(x, 26, -30 + bob, 26 + a * k, -7 - Math.max(0, -b) * 9, P.patch, 12); tail(x, P, -40, -56 + bob, Math.sin(T * (W ? 3 : 14)));
      oval(x, 0, -48 + bob, 46, 27, P.fur); x.save(); x.beginPath(); x.ellipse(0, -48 + bob, 43, 24, 0, 0, 7); x.clip(); oval(x, -16, -70 + bob, 32, 18, P.patch, 0, 0); oval(x, 4, -24 + bob, 36, 12, P.belly, 0, 0); x.restore();
      limb(x, -26, -30 + bob, -26 + a * k, -7 - Math.max(0, -b) * 9, P.fur, 13); limb(x, 24, -30 + bob, 24 - a * k, -7 - Math.max(0, b) * 9, P.fur, 13);
      scarf(x, P, 36, -66 + bob, Math.sin(T * 9)); head(x, P, 48, -94 + bob * 1.3, { ear: a * .1, glad: pose === 'run', tilt: a * .04 });
    } else if (pose === 'sleep') {
      var br = Math.sin(T * 1.6) * 2.5; tail(x, P, -46, -16, W ? Math.sin(T * .8) * .6 - .6 : -.8); oval(x, -4, -28 - br / 2, 54, 27 + br, P.fur); x.save(); x.beginPath(); x.ellipse(-4, -28 - br / 2, 51, 24 + br, 0, 0, 7); x.clip(); oval(x, -24, -50, 38, 18, P.patch, 0, 0); x.restore();
      limb(x, 22, -8, 52, -7, P.fur, 12); scarf(x, P, 32, -28, 0); head(x, P, 50, -36 - br * .6, { shut: 1, tilt: .16, ear: -.12 });
    } else {
      var up = pose === 'wave', g = pose === 'glad'; bob = g ? Math.abs(Math.sin(T * 7)) * -7 : Math.sin(T * 2) * -1.4; tail(x, P, -26, -18, Math.sin(T * (W ? 2 : g ? 15 : 8)));
      oval(x, -4, -46 + bob / 2, 33, 43, P.fur, .14); x.save(); x.beginPath(); x.ellipse(-4, -46 + bob / 2, 30, 40, .14, 0, 7); x.clip(); oval(x, -30, -56, 20, 40, P.patch, .1, 0); oval(x, 14, -40, 17, 34, P.belly, .1, 0); x.restore();
      oval(x, -14, -9, 23, 11, P.fur); limb(x, 8, -44, 10, -7, P.fur, 12); if (up) limb(x, 22, -56, 48 + w * 5, -88 + w * 5, P.fur, 12); else limb(x, 21, -44, 25, -7, P.fur, 12);
      scarf(x, P, 8, -80 + bob, Math.sin(T * 3) * .4); head(x, P, 17, -112 + bob, { ear: Math.sin(T * 1.3) > .96 ? .25 : 0, glad: g || up, shut: !g && T % 4.3 < .14, tilt: (o && o.look || 0) * -.2 });
    }
  }
  /* each friend follows a little script: seconds, pose, from, to (a step to the left turns them round) */
  var ACT = [
    [[4, 'walk', 740, 900], [4, 'sit', 900], [3, 'wave', 900], [1.3, 'run', 900, 1040], [3, 'glad', 1040], [1.8, 'run', 1040, 780], [5, 'sit', 780], [12, 'sleep', 780], [3, 'sit', 780], [5.4, 'walk', 780, 1010], [4, 'glad', 1010], [6, 'walk', 1010, 740]],
    [[9, 'sit', 1250], [4, 'wave', 1250], [13, 'sleep', 1250], [4, 'sit', 1250], [2, 'walk', 1250, 1210], [5, 'sit', 1210], [2, 'walk', 1210, 1250], [11, 'sleep', 1250]]
  ].map(function (L) { var n = 0; L.forEach(function (s) { s.at = n; n += s[0]; }); L.len = n; return L; });
  function where(L, T) { var m = T % L.len, i = L.length - 1; while (L[i].at > m) i--; var s = L[i], k = (m - s.at) / s[0], x = s[3] === undefined ? s[2] : s[2] + (s[3] - s[2]) * k, d = 1; for (var j = i; j >= 0; j--) if (L[j][3] !== undefined) { d = L[j][3] < L[j][2] ? -1 : 1; break; } if (L === ACT[1] && s[3] === undefined) d = -1; if (L === ACT[0] && s[1] !== 'walk' && s[1] !== 'run') d = 1; return { x: x, pose: s[1], d: d, k: k }; }
  function flit(x, kind, T) {
    x.lineJoin = x.lineCap = 'round';
    if (kind === 'fly') { var f = Math.abs(Math.sin(T * 11)) * .8 + .2; [-1, 1].forEach(function (s) { x.save(); x.scale(s * f, 1); oval(x, 13, -9, 13, 11, '#ff9f43', -.5, 3.5); oval(x, 10, 8, 9, 8, '#ffd166', .5, 3.5); x.restore(); }); limb(x, 0, -8, 0, 9, INK, 1); }
    else if (kind === 'leaf') { x.rotate(Math.sin(T * 2) * .9); path(x, function (q) { q.moveTo(0, -18); q.quadraticCurveTo(19, -4, 0, 18); q.quadraticCurveTo(-19, -4, 0, -18); }, '#f0672f', 4); x.lineWidth = 3; x.beginPath(); x.moveTo(0, -8); x.lineTo(0, 26); x.stroke(); }
    else { var p = 1 + Math.sin(T * 4) * .14; x.scale(p, p); x.fillStyle = kind === 'star' ? 'rgba(255,240,170,.22)' : 'rgba(255,214,120,.3)'; x.beginPath(); x.arc(0, 0, 34, 0, 7); x.fill(); path(x, function (q) { for (var i = 0; i < 10; i++) { var r = i % 2 ? 8 : 18, a = i * Math.PI / 5 - Math.PI / 2 + Math.sin(T) * .2; q[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } q.closePath(); }, '#ffe27a', 3.5); }
  }
  function draw(x, scene, T, z) {
    /* on the home screen they walk along the top of the glass cards; when the screen rests they step into the scene */
    var S = 1.2 + z * 1.25, gy = 374 + z * (scene === 'k3' ? 494 : 566), X = function (v) { return v + (760 + (v - 740) * 1.7 - v) * z; }, B = [];
    function put(P, a, phase) { var px = X(a.x); if (z > .05) { x.fillStyle = 'rgba(20,16,50,' + .2 * z + ')'; x.beginPath(); x.ellipse(px, gy, 62 * S, 9 * S, 0, 0, 7); x.fill(); } x.save(); x.translate(px, gy); x.scale(S * a.d, S); pet(x, P, a.pose, T + phase, a); x.restore(); B.push([px - 112 * S, gy - 178 * S, 224 * S, 194 * S]);
      if (a.pose === 'sleep') { x.fillStyle = '#fff'; for (var i = 0; i < 3; i++) { var q = (T * .45 + i / 3) % 1; x.globalAlpha = Math.sin(q * Math.PI) * .95; x.font = '700 ' + Math.round((15 + q * 17) * S) + 'px Inter, sans-serif'; x.fillText('z', px + a.d * (62 + q * 26) * S, gy - (74 + q * 74) * S); } x.globalAlpha = 1; } }
    var a = where(ACT[0], T), b = where(ACT[1], T), fx = 1020 + Math.sin(T * .31) * 170 + Math.sin(T * .9) * 40, fy = gy - (152 + Math.sin(T * 1.3) * 20 + Math.sin(T * .47) * 14) * S;
    a.look = Math.max(-1, Math.min(1, (fx - a.x) / 200)); put(CAT, b, 2); put(PUP, a, 0);
    x.save(); x.translate(X(fx), fy); x.scale(S * .9, S * .9); flit(x, KIND[scene], T); x.restore(); B.push([X(fx) - 45 * S, fy - 45 * S, 90 * S, 90 * S]); return B;
  }
  function wipe() { dirty.forEach(function (r) { c.clearRect(Math.floor(r[0]) - 4, Math.floor(r[1]) - 4, Math.ceil(r[2]) + 8, Math.ceil(r[3]) + 8); }); dirty = []; }
  return {
    is: function (i) { return !!KIND[i]; },
    set: function (i) { id = KIND[i] ? i : ''; cv.classList.toggle('on', !!id); document.getElementById('stage').classList.toggle('toon', !!id); },
    /* quiet: something else is on screen. rest: the menus have faded away */
    step: function (now, quiet, rest) {
      if (!id && !drawn) return; if (now - last < 32) return; var dt = Math.min(.1, (now - last) / 1000); last = now;
      if (quiet || !id) { if (drawn && (quiet || +getComputedStyle(cv).opacity < .02)) { wipe(); drawn = false; } if (quiet || !id) return; }
      t0 += dt; big += ((rest ? 1 : 0) - big) * Math.min(1, dt * 2.6); if (Math.abs((rest ? 1 : 0) - big) < .002) big = rest ? 1 : 0; wipe(); dirty = draw(c, id, t0, big); drawn = true;
    },
    /* a still of the friends in their scene, for the Wallpapers screen */
    still: function (i) { var s = document.createElement('canvas'), x = s.getContext('2d'); s.width = 480; s.height = 270; x.scale(.25, .25); draw(x, i, 8 + { k1: 0, k2: 1.5, k3: 12, k4: 4 }[i], 1); return s.toDataURL(); }
  };
})();
