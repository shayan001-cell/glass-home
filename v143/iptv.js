/* IPTV: connects to a provider by server login (Xtream style), playlist link or playlist file, then plays live channels.
   The login is kept only in this device's local storage. */
var IPTV = (function () {
  'use strict';
  function $(id) { return document.getElementById(id); }
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; }
  var KEY = 'tvIptv', src = null, groups = [], all = [], list = [], gi = 0, ci = 0, zone = 'g', mode = 'free', TABS = ['free', 'login', 'link', 'file'], artT = 0, waitT = 0, shown = null, fi = 0, playing = null, hls = null, full = false, job = 0, epgT = 0, bannerT = 0, ROWG = 83, ROWC = 83, SEE = 9;
  var video = $('vid');

  /* ── reading a provider ── */
  function base(s) { s = s.trim(); if (!/^https?:\/\//i.test(s)) s = 'http://' + s; return s.replace(/\/+$/, ''); }
  function get(url, json) {
    var late, wait = new Promise(function (_, no) { late = setTimeout(function () { no(new Error('time')); }, 45000); });
    return Promise.race([(TV.on ? TV.proxy(url) : fetch(url)).then(function (r) { if (!r.ok) throw new Error('http' + r.status); return json ? r.json() : r.text(); }), wait]).then(function (v) { clearTimeout(late); return v; }, function (e) { clearTimeout(late); throw e; });
  }
  function parse(text) {
    var out = [], cur = null;
    text.split(/\r?\n/).forEach(function (l) {
      l = l.trim();
      if (l.indexOf('#EXTINF') === 0) { var at = function (k) { var m = new RegExp(k + '="([^"]*)"').exec(l); return m ? m[1] : ''; }, q = l.lastIndexOf('"'), k = l.indexOf(',', q < 0 ? 0 : q); cur = { n: (k < 0 ? '' : l.slice(k + 1).trim()) || 'Channel', g: at('group-title') || 'Other', logo: at('tvg-logo') }; }
      else if (l && l[0] !== '#' && cur) { cur.url = l; out.push(cur); cur = null; }
    });
    return out;
  }
  function api(s, more) { return s.host + '/player_api.php?username=' + encodeURIComponent(s.user) + '&password=' + encodeURIComponent(s.pass) + (more || ''); }
  function login(s) {
    return get(api(s), true).then(function (a) {
      if (!a || !a.user_info || +a.user_info.auth !== 1) throw new Error('auth');
      if (a.user_info.status && a.user_info.status !== 'Active') throw new Error('status:' + a.user_info.status);
      s.until = +a.user_info.exp_date || 0;
      return Promise.all([get(api(s, '&action=get_live_categories'), true), get(api(s, '&action=get_live_streams'), true)]);
    }).then(function (r) {
      var names = {}; (r[0] || []).forEach(function (c) { names[c.category_id] = c.category_name; });
      return (r[1] || []).map(function (c) { return { n: c.name || 'Channel', g: names[c.category_id] || 'Other', logo: c.stream_icon || '', id: c.stream_id, url: s.host + '/live/' + encodeURIComponent(s.user) + '/' + encodeURIComponent(s.pass) + '/' + c.stream_id + '.m3u8' }; });
    });
  }
  function read(s) {
    if (s.kind === 'free') return FreeTV.open().then(function (r) { r.all.groups = r.groups; return r.all; });
    if (s.kind === 'login') return login(s);
    /* many "playlist links" are really a server login, which gives a better guide */
    var m = /^(https?:\/\/[^\/]+)\/get\.php\?(.*)$/i.exec(s.url), u = m && /(?:^|&)username=([^&]*)/.exec(m[2]), p = m && /(?:^|&)password=([^&]*)/.exec(m[2]), plain = function () { return get(s.url).then(parse); };
    if (u && p) { var x = { host: m[1], user: decodeURIComponent(u[1]), pass: decodeURIComponent(p[1]) }; return login(x).then(function (a) { s.host = x.host; s.user = x.user; s.pass = x.pass; s.until = x.until; return a; }, plain); }
    return plain();
  }
  function why(e) {
    var m = String(e && e.message || e);
    if (m === 'auth') return 'The server answered, but that username or password is not right.';
    if (m.indexOf('status:') === 0) return 'The server says this account is ' + m.slice(7).toLowerCase() + '. Check with your provider.';
    if (m === 'none') return 'Connected, but no live channels were found there.';
    if (m === 'time') return 'The server took too long to answer. Check the address and try again.';
    if (/^http\d/.test(m)) return 'The server refused the request (error ' + m.slice(4) + '). Check the address.';
    return TV.on ? 'No answer from that server. Check the address and its port.' : 'No answer from that server here. Check the address. Some providers block web browsers, so it can still work on the TV.';
  }
  function connect(s, quiet) {
    var me = ++job; say('Connecting…');
    return read(s).then(function (a) {
      if (me !== job) return; if (!a.length) throw new Error('none');
      src = s; use(a); if (s.kind !== 'file') try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} say('');
    }).catch(function (e) { if (me === job) { say(why(e)); if (quiet) fill(s); } });
  }
  function use(a) {
    var seen = {}, order = []; all = a; if (a.groups) { groups = a.groups; pick(0); zone = 'c'; return screen('browse'); } a.forEach(function (c) { if (!seen[c.g]) { seen[c.g] = []; order.push(c.g); } seen[c.g].push(c); });
    groups = [{ n: 'All channels', c: a }].concat(order.map(function (g) { return { n: g, c: seen[g] }; })); gi = ci = 0; list = a; zone = 'c'; screen('browse');
  }

  /* ── connect screen ── */
  function say(t) { $('ipMsg').textContent = t; }
  function screen(n) { $('ipConnect').style.display = n === 'connect' ? 'block' : 'none'; $('ipBrowse').style.display = n === 'browse' ? 'block' : 'none'; if (api.onscreen) api.onscreen(); if (n === 'browse') paint(); else focus(); }
  function browsing() { return $('ipBrowse').style.display === 'block'; }
  function fields() { return [].slice.call(document.querySelectorAll('#ipConnect .seg b, #ipForm .' + mode + ', #ipGo')); }
  function tab(m) { mode = m; TABS.forEach(function (k) { $('ipForm').classList.toggle(k, k === m); $('seg-' + k).classList.toggle('on', k === m); }); $('ipGo').textContent = m === 'file' ? 'Choose file' : m === 'free' ? 'Open free channels' : 'Connect'; $('ipHelp').textContent = m === 'free' ? 'Free channels from Canada, Pakistan and 28 more countries. The links come from iptv-org, a public community list. Some may be offline.' : 'Open an M3U playlist saved on this computer.'; say(''); }
  function focus() {
    var f = fields(); fi = Math.max(0, Math.min(fi, f.length - 1)); f.forEach(function (e, i) { e.classList.toggle('f', i === fi); });
    if (f[fi].tagName === 'INPUT') f[fi].focus(); else if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  }
  function fill(s) { tab(s.kind); if (s.kind === 'free') return; if (s.kind === 'login') { $('ipHost').value = s.host; $('ipUser').value = s.user; $('ipPass').value = s.pass; } else $('ipUrl').value = s.url || ''; }
  function go() {
    if (mode === 'free') return connect({ kind: 'free' });
    if (mode === 'file') { if (TV.on) return say('Files can\'t be opened on the TV. Use the server login or the playlist link.'); $('file').click(); return; }
    if (mode === 'link') { var u = $('ipUrl').value.trim(); if (!u) return say('Type or paste the playlist link first.'); connect({ kind: 'link', url: base(u) }); return; }
    var h = $('ipHost').value.trim(), n = $('ipUser').value.trim(), p = $('ipPass').value; if (!h || !n || !p) return say('Fill in the server address, username and password.');
    connect({ kind: 'login', host: base(h).replace(/\/(player_api|get)\.php.*$/i, '').replace(/\/c$/, ''), user: n, pass: p });
  }
  function connectKey(d) {
    var f = fields(), e = f[fi], T = TABS.length, seg = fi < T;
    if (d === 'back') return false;
    if (seg && (d === 'l' || d === 'r')) { fi = Math.max(0, Math.min(T - 1, fi + (d === 'l' ? -1 : 1))); tab(TABS[fi]); focus(); return true; }
    if (d === 'd') fi = seg ? T : fi + 1; else if (d === 'u') fi = fi === T ? TABS.indexOf(mode) : seg ? fi : fi - 1;
    else if (d === 'ok') { if (seg) fi = T; else if (e.id === 'ipGo') { go(); return true; } else fi++; }
    focus(); return true;
  }

  /* ── channel browser: only the rows on screen exist, so huge lists stay quick ── */
  function rows(box, data, at, h, on, make) {
    var top = Math.max(0, Math.min(at - 4, data.length - SEE)), inner = box.firstChild; inner.textContent = '';
    data.slice(top, top + SEE).forEach(function (x, k) { var i = top + k, r = make(x, i); r.style.top = k * h + 'px'; r.classList.toggle('sel', i === at); r.classList.toggle('f', on && i === at); inner.appendChild(r); });
  }
  function initials(n) { return n.replace(/^[A-Z]{2,3}\s*[:|\-]\s*/, '').replace(/[^A-Za-z0-9 ]/g, ' ').trim().split(/\s+/).slice(0, 2).map(function (w) { return w[0] || ''; }).join('').toUpperCase() || 'TV'; }
  function logo(c) { var l = el('div', 'logo', initials(c.n)); if (/^https?:/i.test(c.logo)) { var im = new Image(); im.onload = function () { l.textContent = ''; l.appendChild(im); }; im.src = c.logo; } return l; }
  function paint() {
    rows($('ipG'), groups, gi, ROWG, zone === 'g', function (g, i) { var r = el('div', 'grow'); r.appendChild(el('b', '', g.n)); r.appendChild(el('i', '', g.c.length || (g.cc ? '' : 0))); r.onclick = function () { zone = 'g'; pick(i); paint(); }; return r; });
    rows($('ipC'), list, ci, ROWC, zone === 'c', function (c, i) { var r = el('div', 'crow'); r.appendChild(logo(c)); var t = el('div', 'nm'); t.appendChild(el('b', '', c.n)); t.appendChild(el('i', '', c === playing ? (c.bad ? 'Offline right now' : 'Playing now') : c.bad ? 'Offline right now' : c.sub || c.g)); r.appendChild(t); r.onclick = function () { zone = 'c'; ci = i; play(); }; return r; });
    $('ipX').classList.toggle('f', zone === 'x');
    $('ipH').textContent = groups[gi].n; $('ipN').textContent = list.length ? (ci + 1) + ' of ' + list.length : ''; art(); $('ipHostname').textContent = src.kind === 'free' ? 'Free channels, from the public iptv-org list' : src.kind === 'file' ? src.name : (src.host || src.url).replace(/^https?:\/\//, '').replace(/[\/?].*$/, '') + (src.until ? '  ·  Active until ' + new Date(src.until * 1000).toLocaleDateString('en-CA', { year: 'numeric', month: 'short', day: 'numeric' }) : '');
  }
  /* another country's channels are read when its name has been highlighted for a moment */
  function pick(i) {
    gi = i; list = groups[gi].c; ci = 0; clearTimeout(waitT); var g = groups[i]; if (!g.cc || g.c.length) return;
    waitT = setTimeout(function () { if (!playing || playing.bad) state('Loading ' + g.n + '…'); FreeTV.country(g.cc).then(function (a) { g.c = a; if (groups[gi] === g) { list = a; if (!playing) state(''); paint(); } }, function () { if (groups[gi] === g) state('Couldn\u2019t load ' + g.n + '. Check the internet and try again.'); }); }, 500);
  }
  /* the wallpaper and the picture in the empty player follow the highlighted channel */
  function art() {
    if (playing && playing.bad && list[ci] !== playing) { playing = null; clearTimeout(slowT); drop(); state(''); } var c = playing && zone !== 'c' ? playing : list[ci]; if (!playing) preview(c); clearTimeout(artT); if (!c) return;
    artT = setTimeout(function () { if (browsing() && api.onart) { var css = api.onart(FreeTV.art(c)); if (!playing) $('ipArt').style.backgroundImage = css; } }, shown ? 450 : 0); shown = c;
  }
  function preview(c) {
    var b = $('ipArt').firstChild; b.textContent = ''; $('ipArt').style.display = c ? '' : 'none'; if (!c) return; state(''); b.appendChild(logo(c)); b.appendChild(el('b', '', c.n));
    $('ipName').textContent = c.sub || c.g; $('ipNow').textContent = c.n; $('ipNext').textContent = 'Press OK to watch';
  }
  function browseKey(d) {
    if (full) { if (d === 'back' || d === 'ok') setFull(false); else if (d === 'u' || d === 'd') { ci = (ci + (d === 'u' ? -1 : 1) + list.length) % list.length; play(true); } return true; }
    if (d === 'back') return false;
    if (d === 'l') { if (zone === 'x') zone = 'c'; else zone = 'g'; } else if (d === 'r') { zone = zone === 'g' && list.length ? 'c' : 'x'; }
    else if (d === 'ok') { if (zone === 'g') { if (list.length) zone = 'c'; } else if (zone === 'x') { stop(); fill(src.kind === 'file' ? { kind: 'file' } : src); fi = 0; screen('connect'); return true; } else if (list[ci] === playing) setFull(true); else play(); }
    else { var s = d === 'u' ? -1 : 1; if (zone === 'g') { if (groups[gi + s]) pick(gi + s); } else if (zone === 'c') { if (list[ci + s]) ci += s; } }
    paint(); return true;
  }

  /* ── playing ── */
  function state(t) { $('ipState').textContent = t; $('ipState').style.display = t ? 'block' : 'none'; }
  function drop() { if (hls) { hls.destroy(); hls = null; } video.removeAttribute('src'); video.load(); }
  function stop() { playing = null; clearTimeout(epgT); drop(); setFull(false); state('Pick a channel'); shown = null; $('ipNow').textContent = ''; $('ipNext').textContent = ''; $('ipName').textContent = ''; }
  function setFull(on) { full = on; $('tv').classList.toggle('full', on); if (on) banner(); }
  function banner() { $('ipBanner').classList.add('on'); clearTimeout(bannerT); bannerT = setTimeout(function () { $('ipBanner').classList.remove('on'); }, 4000); }
  /* raw .ts live links have an .m3u8 twin on the same servers, which players handle better */
  function hlsUrl(u) { var m = /^(https?:\/\/[^\/]+)\/(?:live\/)?([^\/?]+)\/([^\/?]+)\/(\d+)(?:\.ts)?$/i.exec(u); return m ? m[1] + '/live/' + m[2] + '/' + m[3] + '/' + m[4] + '.m3u8' : u; }
  function native(u, c) { video.src = u; var p = video.play(); if (p && p.catch) p.catch(function (e) { if (playing === c && e.name === 'NotAllowedError') state('Press OK to start'); }); }
  /* a free channel often has more than one link: when one fails or stays silent, try the next */
  var slowT = 0, stallT = 0, mark = 0;
  function another(c) { if (c !== playing || !c.urls || c.at + 1 >= c.urls.length || list[ci] !== c) return false; c.at++; play(false, true); return true; }
  function dead(c) { if (c !== playing || another(c)) return; clearTimeout(slowT); c.bad = true; state(c.urls ? 'This channel is offline right now, or blocked here. Try another one.' : 'This channel did not play here. It may be offline, or need the TV.'); paint(); }
  function play(keep, next) {
    var c = list[ci]; if (!c) return; if (c.off) { state('Free channels play on your TV. This preview can\u2019t reach them.'); $('ipArt').style.display = 'none'; return; }
    if (!next) c.at = 0; var u = c.urls ? c.urls[c.at] : hlsUrl(c.url), tv = /Tizen/i.test(navigator.userAgent), direct = /\.(mp4|webm|mkv)(\?|$)/i.test(u); drop(); playing = c; $('ipArt').style.display = 'none'; clearTimeout(slowT); clearTimeout(stallT); mark = 0; c.bad = false; state('Loading ' + c.n + '…');
    $('ipBName').textContent = c.n; $('ipBNow').textContent = c.g; $('ipName').textContent = c.sub || c.n; $('ipNow').textContent = c.sub ? c.n : c.g; $('ipNext').textContent = ''; guide(c);
    if (!tv && !direct && window.Hls && Hls.isSupported()) {
      var h = hls = new Hls({ startLevel: 0, maxBufferLength: 10, manifestLoadingTimeOut: 8000, manifestLoadingMaxRetry: 1, levelLoadingTimeOut: 8000, fragLoadingTimeOut: 12000 }), tries = 0; h.loadSource(u); h.attachMedia(video); h.on(Hls.Events.MANIFEST_PARSED, function () { var p = video.play(); if (p && p.catch) p.catch(function () {}); });
      h.on(Hls.Events.ERROR, function (_, e) { if (!e.fatal || h !== hls) return; if (e.type === Hls.ErrorTypes.MEDIA_ERROR && tries++ < 2) return h.recoverMediaError(); h.destroy(); hls = null; native(u, c); });
    } else native(u, c);
    slowT = setTimeout(function () { if (c === playing && !video.currentTime) { drop(); dead(c); } }, 8000); if (keep) banner(); paint();
  }
  video.addEventListener('playing', function () { clearTimeout(slowT); clearTimeout(stallT); state(''); });
  video.addEventListener('timeupdate', function () { if (video.currentTime > mark + 0.1) { clearTimeout(stallT); mark = video.currentTime; } });
  video.addEventListener('waiting', function () { if (!playing) return; state('Buffering…'); clearTimeout(stallT); mark = video.currentTime; stallT = setTimeout(function () { if (playing && video.currentTime <= mark + 0.1) { drop(); dead(playing); } }, 10000); });
  video.addEventListener('error', function () { if (playing && video.getAttribute('src')) dead(playing); });
  function text(b) { try { return decodeURIComponent(escape(atob(b || ''))); } catch (e) { return b || ''; } }
  function guide(c) {
    clearTimeout(epgT); if (!src.user || !c.id) return;
    get(api(src, '&action=get_short_epg&limit=2&stream_id=' + c.id), true).then(function (r) {
      if (c !== playing) return; var e = r && r.epg_listings || []; if (e[0]) $('ipNow').textContent = $('ipBNow').textContent = text(e[0].title);
      if (e[1]) { var t = new Date(e[1].start_timestamp * 1000), h = t.getHours(); $('ipNext').textContent = 'Next at ' + (h % 12 || 12) + ':' + ('0' + t.getMinutes()).slice(-2) + (h < 12 ? ' am' : ' pm') + ': ' + text(e[1].title); }
      epgT = setTimeout(function () { if (c === playing) guide(c); }, 300000);
    }).catch(function () {});
  }

  /* ── wiring ── */
  TABS.forEach(function (k, i) { $('seg-' + k).onclick = function () { fi = i; tab(k); focus(); }; });
  $('ipGo').onclick = function () { fi = fields().length - 1; focus(); go(); };
  $('ipForm').addEventListener('focusin', function (e) { var i = fields().indexOf(e.target); if (i >= 0 && i !== fi) { fi = i; fields().forEach(function (x, k) { x.classList.toggle('f', k === fi); }); } });
  $('ipX').onclick = function () { zone = 'x'; browseKey('ok'); };
  $('screen').onclick = function () { if (playing) setFull(!full); };
  $('file').onchange = function () {
    var f = this.files[0]; if (!f) return; var r = new FileReader();
    r.onload = function () { var a = parse(String(r.result)); if (!a.length) return say('No channels found in that file.'); src = { kind: 'file', name: f.name }; use(a); }; r.readAsText(f); this.value = '';
  };
  tab('free');
  return {
    hold: function () { if (!playing || video.paused) return ''; video.pause(); return playing.n; }, release: function () { if (playing) { var p = video.play(); if (p && p.catch) p.catch(function () { state('Press OK to start'); }); } },
    onscreen: function (f) { api.onscreen = f; }, onart: function (f) { api.onart = f; }, parse: parse, key: function (d) { return browsing() ? browseKey(d) : connectKey(d); }, close: function () { job++; clearTimeout(artT); clearTimeout(waitT); if (playing) stop(); if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); },
    open: function () { if (all.length) { screen('browse'); return; } fi = TABS.length; screen('connect'); var s = null; try { s = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {} if (!s || !s.kind) s = { kind: 'free' }; fill(s); focus(); connect(s, true); },
    state: function () { return { browse: browsing(), groups: groups.length, all: all.length, list: list.length, ci: ci, zone: zone, playing: playing && playing.n, full: full, t: video.currentTime, w: video.videoWidth, msg: $('ipMsg').textContent, fi: fi }; }
  };
})();
