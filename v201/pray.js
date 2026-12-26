/* Prayer times, worked out on this device from the city's position, plus the alert and azan.
   Sun position uses the standard low-precision almanac formulas; checked against the adhan library. */
var Pray = (function () {
  'use strict';
  function $(id) { return document.getElementById(id); }
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; }
  var NAMES = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'], DAY = 86400000, R = Math.PI / 180;
  /* dawn angle, night angle, or minutes after sunset */
  var METHODS = { isna: ['ISNA', 15, 15], karachi: ['Karachi', 18, 18], mwl: ['Muslim World League', 18, 17], makkah: ['Umm al-Qura', 18.5, 0, 90], egypt: ['Egypt', 19.5, 17.5] }, MK = Object.keys(METHODS);
  var BY = { CA: 'isna', US: 'isna', PK: 'karachi', IN: 'karachi', BD: 'karachi', AF: 'karachi', SA: 'makkah', EG: 'egypt' };
  var set = { mode: ['azan', 'azan', 'azan', 'azan', 'azan'], hanafi: false, method: '' };
  try { var old = JSON.parse(localStorage.getItem('tvPray') || 'null'); if (old && old.mode && old.mode.length === 5) set = old; } catch (e) {}
  function save() { try { localStorage.setItem('tvPray', JSON.stringify(set)); } catch (e) {} }

  /* ── the sums ── */
  function sun(ms) {
    var D = ms / DAY - 10957.5, g = (357.529 + .98560028 * D) * R, q = 280.459 + .98564736 * D, L = (q + 1.915 * Math.sin(g) + .02 * Math.sin(2 * g)) * R, e = (23.439 - 3.6e-7 * D) * R;
    var ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L)) / R / 15, eq = q / 15 - ra; eq -= 24 * Math.round(eq / 24); return { d: Math.asin(Math.sin(e) * Math.sin(L)), eq: eq };
  }
  function calc(lat, lon, day, method, hanafi) {
    var f = lat * R, M = METHODS[method], H = 3600000;
    /* side -1 before noon, 1 after; low is how far the sun is below the horizon */
    function at(side, low) {
      var t = day + (12 - lon / 15) * H, i, s, c;
      for (i = 0; i < 4; i++) {
        s = sun(t); if (!side) { t = day + (12 - s.eq - lon / 15) * H; continue; }
        var a = low === 'asr' ? -Math.atan(1 / ((hanafi ? 2 : 1) + Math.tan(Math.abs(f - s.d)))) : low * R;
        c = (-Math.sin(a) - Math.sin(f) * Math.sin(s.d)) / (Math.cos(f) * Math.cos(s.d)); if (c < -1 || c > 1) return NaN;
        t = day + (12 - s.eq - lon / 15 + side * Math.acos(c) / R / 15) * H;
      } return t;
    }
    var noon = at(0), rise = at(-1, .833), down = at(1, .833), night = DAY - (down - rise), fajr = at(-1, M[1]), isha = M[3] ? down + M[3] * 60000 : at(1, M[2]);
    /* far north or south the sky may never get fully dark: use a share of the night */
    if (!(rise - fajr < night / 2)) fajr = rise - night * M[1] / 60; if (!(isha - down < night / 2)) isha = down + night * (M[2] || 18) / 60;
    var r = function (t) { return Math.round(t / 60000) * 60000; };
    return { t: [r(fajr), r(noon + 60000), r(at(1, 'asr')), r(down), r(isha)], rise: r(rise) };
  }
  function method(p) { return set.method || BY[p.cc] || 'mwl'; }
  function parts(ms, tz) { var o = {}, f; try { f = new Intl.DateTimeFormat('en-US', { timeZone: tz, year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', hour12: false }); f.formatToParts(ms).forEach(function (x) { o[x.type] = +x.value; }); o.hour %= 24; } catch (e) { var d = new Date(ms); o = { year: d.getFullYear(), month: d.getMonth() + 1, day: d.getDate(), hour: d.getHours(), minute: d.getMinutes() }; } return o; }
  function hm(ms, bare) { var p = parts(ms, Info.place().tz), h = p.hour; return (h % 12 || 12) + ':' + ('0' + p.minute).slice(-2) + (bare ? '' : h < 12 ? ' am' : ' pm'); }
  var cache = {};
  function dayOf(shift) { var p = Info.place(), n = parts(Date.now(), p.tz), d = Date.UTC(n.year, n.month - 1, n.day) + shift * DAY, m = method(p), key = [p.lat, p.lon, d, m, set.hanafi].join(); if (!cache[key]) { cache = Object.keys(cache).length > 6 ? {} : cache; cache[key] = calc(p.lat, p.lon, d, m, set.hanafi); } return cache[key]; }
  function next() { var now = Date.now(), t = dayOf(0).t; for (var i = 0; i < 5; i++) if (t[i] > now) return { i: i, at: t[i] }; return { i: 0, at: dayOf(1).t[0], tomorrow: true }; }
  function left(ms) { var m = Math.ceil(ms / 60000), h = Math.floor(m / 60); return h ? 'in ' + h + ' h ' + (m % 60 ? m % 60 + ' min' : '') : 'in ' + m + ' min'; }

  /* ── the card beside the clock ── */
  function widget() {
    if (Info.place().unset) { $('pN').textContent = 'Prayer times'; $('pW').textContent = ''; $('pL').textContent = 'All five prayers, with an alert and azan'; $('pT').textContent = ''; $('pT').appendChild(el('span', 'ask', 'Set your city')); $('pBar').style.display = 'none'; return; }
    var n = next(), t = dayOf(n.tomorrow ? 1 : 0).t, box = $('pT'), now = Date.now(), from = n.i ? t[n.i - 1] : dayOf(n.tomorrow ? 0 : -1).t[4]; $('pBar').style.display = 'block'; $('pBar').firstChild.style.width = Math.max(2, Math.min(100, (now - from) / (n.at - from) * 100)) + '%'; $('pN').textContent = NAMES[n.i]; $('pW').textContent = hm(n.at); $('pL').textContent = left(n.at - now); box.textContent = '';
    NAMES.forEach(function (k, i) { var d = el('div', i === n.i ? 'nx' : t[i] <= now ? 'past' : ''); d.appendChild(el('i', '', k)); d.appendChild(el('b', '', hm(t[i], true))); box.appendChild(d); });
  }

  /* ── the full page ── */
  var zone = 0, ci = 0, bi = 0, MODE = { azan: 'Azan and alert', alert: 'Alert only', off: 'Off' }, BTN = ['pvTest', 'pvAsr', 'pvMeth', 'pvOwn', 'pvCity'];
  /* A plain status line on the Prayer screen: which build is loaded, the city, the next azan, whether the
     sound is allowed, and whether the TV's background helper is reachable. Lets us see a silent prayer's cause. */
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function tag(txt, good) { return '<span class="' + (good === true ? 'ok' : good === false ? 'bad' : '') + '">' + esc(txt) + '</span>'; }
  function diag() {
    var d = $('pvDiag'); if (!d) return; var un = Info.place().unset, p = Info.place();
    var sGood = /played fine|playing/.test(snd) ? true : /blocked|error/.test(snd) ? false : null;
    var vGood = svc === 'reachable' ? true : svc === 'not reachable' ? false : null;
    var h = 'Build <b>v' + esc(window.GH_BUILD || '?') + '</b> &nbsp;\u00b7&nbsp; City: ' + (un ? tag('not set \u2014 no azan until you set it', false) : '<b>' + esc(p.name) + '</b>');
    if (!un) { var n = next(); h += ' &nbsp;\u00b7&nbsp; Next azan: <b>' + esc(NAMES[n.i] + ' ' + hm(n.at)) + '</b> (' + esc(MODE[set.mode[n.i]]) + ')'; }
    h += '<br>Sound: ' + tag(snd, sGood) + ' &nbsp;\u00b7&nbsp; TV helper: ' + tag(svc, vGood) + ' &nbsp;\u00b7&nbsp; press <b>Test azan now</b> to hear it';
    d.innerHTML = h;
  }
  function page() {
    diag();
    if (Info.place().unset) return hooks.city(); var p = Info.place(), t = dayOf(0), n = next(), now = Date.now(), box = $('pvC'); $('pvP').textContent = p.name + '  ·  next is ' + NAMES[n.i] + ' ' + left(n.at - now); box.textContent = '';
    NAMES.forEach(function (k, i) {
      var c = el('div', 'glass pc' + (i === n.i ? ' nx' : '') + (zone === 0 && ci === i ? ' f' : '')); c.appendChild(el('b', '', k)); c.appendChild(el('u', '', hm(i === n.i ? n.at : t.t[i]))); c.appendChild(el('i', '', i === n.i ? left(n.at - now) : i ? '' : 'Sunrise ' + hm(t.rise))); c.appendChild(el('em', set.mode[i], MODE[set.mode[i]]));
      c.onclick = function () { zone = 0; ci = i; cycle(); }; box.appendChild(c);
    });
    $('pvAsr').textContent = 'Asr: ' + (set.hanafi ? 'Hanafi' : 'Standard'); $('pvMeth').textContent = 'Method: ' + METHODS[method(p)][0]; $('pvOwn').textContent = own ? 'Remove my azan' : 'Use my own azan';
    BTN.forEach(function (b, i) { $(b).classList.toggle('f', zone === 1 && bi === i); }); path(t); Glass.add();
  }
  function path(t) {
    var cv = $('pvS'), c = cv.getContext('2d'), w = cv.width, h = cv.height, p = Info.place(), mid = dayOf(0).t[1], a = mid - DAY / 2, now = Date.now(), H = 196;
    function alt(ms) { var s = sun(ms), hr = (ms % DAY) / 3600000 + s.eq + p.lon / 15 - 12; return Math.asin(Math.sin(p.lat * R) * Math.sin(s.d) + Math.cos(p.lat * R) * Math.cos(s.d) * Math.cos(hr * 15 * R)); }
    var top = alt(mid), X = function (ms) { return 40 + (ms - a) / DAY * (w - 80); }, Y = function (ms) { var v = alt(ms) / Math.max(.3, top); return H - (v > 0 ? v * 142 : 60 * Math.tanh(v * 142 / 60)); }, i, ms, g;
    c.clearRect(0, 0, w, h); c.save(); g = c.createLinearGradient(0, 50, 0, H); g.addColorStop(0, 'rgba(255,214,90,.5)'); g.addColorStop(1, 'rgba(255,140,90,.06)'); c.fillStyle = g; c.beginPath(); c.moveTo(X(t.rise), H); for (ms = t.rise; ms <= t.t[3]; ms += 300000) c.lineTo(X(ms), Y(ms)); c.lineTo(X(t.t[3]), H); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.3)'; c.lineWidth = 2; c.beginPath(); c.moveTo(20, H); c.lineTo(w - 20, H); c.stroke();
    g = c.createLinearGradient(X(a), 0, X(a + DAY), 0); [[0, '#7d8cff'], [.24, '#a98bff'], [.34, '#ffb36b'], [.5, '#ffe27a'], [.66, '#ff9a5c'], [.76, '#c98bff'], [1, '#7d8cff']].forEach(function (s) { g.addColorStop(s[0], s[1]); }); c.strokeStyle = g; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); for (i = 0; i <= 144; i++) { ms = a + i * 600000; c.lineTo(X(ms), Y(ms)); } c.stroke();
    c.textAlign = 'center'; c.font = '600 24px Inter, sans-serif'; t.t.forEach(function (x, k) { if (x < a || x > a + DAY) return; c.fillStyle = '#fff'; c.beginPath(); c.arc(X(x), Y(x), 9, 0, 7); c.fill(); c.fillText(NAMES[k], X(x), Y(x) + (Y(x) > H - 12 ? (k === 3 ? -24 : 40) : -24)); });
    if (now >= a && now <= a + DAY) { var x = X(now), y = Y(now), day = alt(now) > -.0145; g = c.createRadialGradient(x, y, 4, x, y, 56); g.addColorStop(0, day ? 'rgba(255,226,120,.95)' : 'rgba(200,214,255,.8)'); g.addColorStop(1, 'rgba(255,220,120,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, 56, 0, 7); c.fill(); c.fillStyle = day ? '#ffe58a' : '#e6ecff'; c.beginPath(); c.arc(x, y, 17, 0, 7); c.fill(); } c.restore();
  }
  function cycle() { var o = ['azan', 'alert', 'off']; set.mode[ci] = o[(o.indexOf(set.mode[ci]) + 1) % 3]; save(); page(); }
  function press(i) {
    zone = 1; bi = i; var b = BTN[i];
    if (b === 'pvTest') return testNow(); if (b === 'pvAsr') set.hanafi = !set.hanafi; if (b === 'pvMeth') set.method = MK[(MK.indexOf(method(Info.place())) + 1) % MK.length];
    if (b === 'pvOwn' && TV.on) return hooks.toast('Adding your own azan on the TV isn\u2019t ready yet'); if (b === 'pvOwn') { if (own) { drop(); } else return $('pvFile').click(); } if (b === 'pvCity') return hooks.city(); save(); widget(); page();
  }
  function move(d) {
    if (d === 'ok') return zone ? press(bi) : cycle(); if (d === 'd') zone = 1; if (d === 'u') zone = 0;
    if (d === 'l' || d === 'r') { var s = d === 'l' ? -1 : 1; if (zone) bi = Math.max(0, Math.min(BTN.length - 1, bi + s)); else ci = Math.max(0, Math.min(4, ci + s)); } page();
  }

  /* ── sound: the azan that ships with the app, or the viewer's own recording ── */
  var au = new Audio(), own = null; au.preload = 'none'; au.volume = 1; try { au.setAttribute('playsinline', ''); } catch (e) {}
  var kept = null;
  /* What the Prayer screen's status line reports, so a silent prayer on the TV can tell us why. */
  var snd = 'not tested yet', svc = TV.on ? 'checking' : 'n/a (not on the TV)';
  /* loaded whole beforehand, so it starts at once and doesn't depend on the network at prayer time */
  function keep() { if (/^http/.test(location.protocol) && !window.AZAN_DATA) fetch('../app/azan/azan.mp3').then(function (r) { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(function (b) { kept = URL.createObjectURL(new Blob([b], { type: 'audio/mpeg' })); }).catch(function () {}); }
  function src() { return own || window.AZAN_DATA || kept || '../app/azan/azan.mp3'; }
  function box(mode, f) { return new Promise(function (yes, no) { var r = indexedDB.open('tvAzan', 1); r.onupgradeneeded = function () { r.result.createObjectStore('a'); }; r.onerror = function () { no(r.error); }; r.onsuccess = function () { var t = r.result.transaction('a', mode), q = f(t.objectStore('a')); t.oncomplete = function () { yes(q.result); r.result.close(); }; t.onerror = t.onabort = function () { no(t.error); }; }; }); }
  function drop() { stop(); URL.revokeObjectURL(own); own = null; box('readwrite', function (s) { return s.delete('own'); }).catch(function () {}); hooks.toast('Your azan was removed'); }
  function pickOwn(file) {
    if (!file) return; var u = URL.createObjectURL(file), a = new Audio(); a.onerror = function () { URL.revokeObjectURL(u); hooks.toast('This browser can\'t play that sound file'); };
    a.onloadedmetadata = function () { own = u; page(); box('readwrite', function (s) { return s.put(file, 'own'); }).then(function () { hooks.toast('Your azan is saved on this device'); }, function () { hooks.toast('Your azan is set until you close this page'); }); }; a.src = u;
  }
  function stop() { au.pause(); au.removeAttribute('src'); }
  /* Some engines only let audio start after the viewer has pressed a key or clicked. We "unlock" the
     player on the first such gesture by playing a scrap of silence, so the azan can sound on its own later. */
  var primed = false;
  function prime() {
    if (primed) return; primed = true;
    try {
      au.muted = true; au.src = 'data:audio/wav;base64,UklGRjIAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQ4AAAAAAAAAAAAAAAAAAAAAAA==';
      var fin = function () { try { au.pause(); } catch (e) {} au.muted = false; au.removeAttribute('src'); };
      var p = au.play(); if (p && p.then) p.then(function () { fin(); if (snd === 'not tested yet') snd = 'ready'; }, function () { au.muted = false; au.removeAttribute('src'); }); else { setTimeout(fin, 0); if (snd === 'not tested yet') snd = 'ready'; }
    } catch (e) { au.muted = false; }
  }
  function sing() {
    state.sound = 'on'; snd = 'playing\u2026'; au.src = src(); au.currentTime = 0; diag();
    var p = au.play();
    if (p && p.then) p.then(function () { snd = 'playing\u2026'; diag(); }, function (e) { var na = e && e.name === 'NotAllowedError'; if (state) { state.sound = na ? 'wait' : 'none'; buttons(); } snd = na ? 'blocked until you press a key' : 'error: this TV would not play it'; diag(); });
  }
  au.onended = function () { snd = 'played fine'; diag(); if (state) { state.sound = 'done'; state.since = Date.now(); buttons(); } };
  au.onerror = function () { if (au.getAttribute('src')) { snd = 'error: this TV would not play it'; diag(); if (state) { state.sound = 'none'; buttons(); } } };

  /* ── the alert ── */
  var state = null, acts = [], ai = 0, seen = {}, hooks = {};
  try { seen = JSON.parse(localStorage.getItem('tvPraySeen') || '{}') || {}; } catch (e) {}
  function mark(k) { var c = Date.now() - 2 * DAY; seen[k] = Date.now(); Object.keys(seen).forEach(function (x) { if (seen[x] < c) delete seen[x]; }); try { localStorage.setItem('tvPraySeen', JSON.stringify(seen)); } catch (e) {} }
  function open(i, at, trial) { if (state) close(); state = { i: i, at: at, trial: trial, held: hooks.hold(), sound: '', since: Date.now() }; $('azan').classList.add('on'); if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); }
  function soon(i, at, trial) { open(i, at, trial); state.step = 'soon'; draw(); }
  function now(i, at) { if (!state) open(i, at); state.step = 'now'; state.since = Date.now(); if (!state.held) state.held = hooks.hold(); if (state.trial || set.mode[i] === 'azan') sing(); draw(); }
  function close() { var h = state && state.held; stop(); state = null; $('azan').classList.remove('on'); if (h) hooks.release(h.app); }
  function test() { soon(next().i, Date.now() + 6000, true); }
  /* Plays the azan straight away on a button press (a real gesture, so the sound is allowed), to prove it works. */
  function testNow() { prime(); if (state) close(); open(next().i, Date.now(), true); state.step = 'now'; state.since = Date.now(); sing(); draw(); }
  function draw() {
    var s = state, n = NAMES[s.i]; $('azan').className = 'fill on ' + s.step; $('azH').textContent = s.step === 'soon' ? 'Time to pray soon' : 'It\u2019s time to pray'; $('azN').textContent = n; count(); buttons(); Glass.place();
  }
  function count() { var s = Math.max(0, Math.ceil((state.at - Date.now()) / 1000)); $('azT').textContent = state.step === 'soon' ? Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2) : hm(state.trial ? Date.now() : state.at); }
  function buttons() {
    var s = state; if (!s) return; ai = 0; acts = s.step === 'soon' ? [[s.held ? 'Keep ' + s.held.verb + ' for now' : 'Close', function () { var x = state; if (!x.trial) { mark(x.at + 'a'); } close(); }], ['Skip this azan', function () { if (!state.trial) { mark(state.at + 'a'); mark(state.at + 'b'); } close(); }]]
      : s.sound === 'wait' ? [['Play the azan', function () { sing(); buttons(); }], ['Close', close]] : s.sound === 'on' ? [['Stop the azan', function () { stop(); state.sound = 'done'; state.since = Date.now(); buttons(); }], [s.held ? 'Continue ' + s.held.verb : 'Close', close]] : [[s.held ? 'Continue ' + s.held.verb : 'Close', close]];
    $('azP').textContent = (s.trial ? 'This is a preview. ' : '') + (s.held ? s.held.name + ' is paused.' : s.step === 'soon' ? (s.trial || set.mode[s.i] === 'azan' ? 'The azan will play when the time comes in.' : '') : s.sound === 'none' ? 'The azan sound couldn\u2019t play here.' : '');
    var b = $('azB'); b.textContent = ''; acts.forEach(function (a, i) { var e = el('div', 'btn' + (i ? '' : ' f'), a[0]); e.onclick = a[1]; b.appendChild(e); });
  }
  function key(d) { if (d === 'ok') acts[ai][1](); else if (d === 'back') { if (state.step === 'soon') acts[0][1](); else close(); } else if (d === 'l' || d === 'r') { ai = d === 'l' ? 0 : acts.length - 1; [].slice.call($('azB').children).forEach(function (e, i) { e.classList.toggle('f', i === ai); }); } }
  var shown = '';
  function tick() {
    var t = Date.now(), i, all = dayOf(0).t;
    if (!(state && state.trial) && !Info.place().unset) for (i = 0; i < 5; i++) {
      var d = all[i] - t, m = set.mode[i]; if (m === 'off') continue;
      if (d > 0 && d <= 60000 && !seen[all[i] + 'a']) { mark(all[i] + 'a'); soon(i, all[i]); }
      if (d <= 0 && d > -300000 && !seen[all[i] + 'b']) { mark(all[i] + 'b'); if (state && state.i !== i) close(); now(i, all[i]); }
    }
    if (state) { if (state.step === 'soon') { count(); if (state.trial && t >= state.at) now(state.i, state.at); } else if (!state.held && state.sound !== 'on' && state.sound !== 'wait' && t - state.since > 90000) close(); else if (state.sound === 'wait' && t - state.since > 300000 && !state.held) close(); }
    var k = Math.floor(t / 60000) + ''; if (k !== shown) { shown = k; widget(); if ($('pray').classList.contains('on')) page(); }
  }
  /* tells the TV's helper when to bring this screen forward, and learns what it covered */
  function ring() {
    if (!TV.on || Info.place().unset || document.hidden) return; var now = Date.now(), L = []; [0, 1].forEach(function (s) { dayOf(s).t.forEach(function (t, i) { if (set.mode[i] !== 'off' && t - 60000 > now) L.push(t - 60000); }); });
    TV.ask('/alarm?at=' + L.join()).then(function (r) { svc = 'reachable'; if (state && !state.held && !state.trial && r.last && now - r.fired < 120000) { state.held = { name: r.last, verb: 'watching', app: r.last }; buttons(); } if ($('pray').classList.contains('on')) diag(); }).catch(function () { svc = 'not reachable'; if ($('pray').classList.contains('on')) diag(); });
  }
  function start(h) {
    hooks = h; try { au.style.display = 'none'; document.body.appendChild(au); } catch (e) {} keep(); ring(); setInterval(ring, 8000);
    var once = function () { prime(); document.removeEventListener('keydown', once, true); document.removeEventListener('click', once, true); };
    document.addEventListener('keydown', once, true); document.addEventListener('click', once, true); document.addEventListener('visibilitychange', function () { if (!document.hidden) { tick(); ring(); } }); BTN.forEach(function (b, i) { $(b).onclick = function () { press(i); }; }); $('pvFile').onchange = function () { var f = this.files[0]; this.value = ''; pickOwn(f); };
    try { box('readonly', function (s) { return s.get('own'); }).then(function (f) { if (f) own = URL.createObjectURL(f); }, function () {}); } catch (e) {} tick(); setInterval(tick, 1000); Info.onchange(function () { shown = ''; tick(); });
  }
  return { start: start, active: function () { return !!state; }, key: key, move: move, page: page, calc: calc, times: function () { return dayOf(0); }, next: next, state: function () { return state && { step: state.step, i: state.i, sound: state.sound, held: state.held && state.held.name, playing: !au.paused }; } };
})();
