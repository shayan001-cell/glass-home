(function () {
  'use strict';
  function $(id) { return document.getElementById(id); }
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; }
  var stage = $('stage'), cv = $('game'), cx = cv.getContext('2d');

  /* ── content ── */
  var PHOTOS = {
    '01': 'Pier at sunset. Unsplash', '02': 'Bridge at night. Tony Webster, Unsplash', '03': 'Grand Canyon. Jad Limcaco, Unsplash', '04': 'Glass tiles. Ricardo Gomez Angel, Unsplash', '05': 'Half Dome, Yosemite. Pexels', '06': 'Glass facade. Ferdinand Stohr, Unsplash',
    '07': 'Still lake. Sean Afnan, Unsplash', '08': 'Earth at night. NASA', '09': 'Yosemite Valley. Aniket Doele, Unsplash', '10': 'Ferns. Unsplash', '11': 'Sand dunes. Jared Evans, Unsplash', '12': 'Nebula. NASA',
    c1: 'Orange supercar. Kevin Bhagat, Unsplash', c2: 'Matte black in Monaco. Flavien, Unsplash', c3: 'Red supercar. Yuvraj Singh, Unsplash', c4: 'Black coupe. Lance Asper, Unsplash', c5: 'Rainy street. Jack Lucas Smith, Unsplash', c6: 'In the garage. Stefano Romanello, Unsplash', c7: 'Red Mercedes. H\u00e5kon Sata\u00f8en, Unsplash', c8: 'Grey coupe. Aaron Huber, Unsplash',
    n1: 'Toronto at night. Roberto Nickson, Unsplash', n2: 'New York at dusk. Jonas Brief, Unsplash', n3: 'Blue skyline. Diane Picchiottino, Unsplash',
    d1: 'Road to the peak. Nathan Anderson, Unsplash', d2: 'Evening drive. Thyler Voss, Unsplash', d3: 'Alpine pass. Edoardo Cuoghi, Unsplash', d4: 'Canyon at sunset. Chris Saran, Unsplash', d5: 'Cliff road. Ahmet Y\u00fcksek, Unsplash', d6: 'Hairpin from above. Karsten Winegeart, Unsplash',
    h1: 'Rooftop pool at dusk. Aalo Lens, Unsplash', h2: 'Marina Bay, Singapore. Jack Brind, Unsplash', h3: 'Santorini lights. James Ting, Unsplash', h4: 'Santorini sunset. Xiaoqian Shen, Unsplash', h5: 'Glass villa at night. Arthur Baudry, Unsplash', h6: 'Pool house. Salman Saqib, Unsplash', h7: 'Dubai at night. ZQ Lee, Unsplash', h8: 'Dubai at sunrise. David Rodrigo, Unsplash',
    v1: 'Badshahi Mosque, Lahore. Haris Khan, Unsplash', v2: 'Badshahi minaret. Nouman Younas, Unsplash', v3: 'Hunza Valley. Sabeer Darr, Unsplash', v4: 'City lights from above. Tahamie Farooqui, Unsplash', v5: 'Vancouver. Anthony Maw, Unsplash', v6: 'Montreal at dusk. Marc-Olivier Jodoin, Unsplash', v7: 'Parliament Hill, Ottawa. Benoit Debaix, Unsplash', v8: 'Canadian flag, Ottawa. Jason Hafso, Unsplash', v9: 'Calgary at night. Ahmed Zalabany, Unsplash', va: 'Stadium at night. Mario Klassen, Unsplash', vb: 'Match day. Vienna Reyes, Unsplash', vc: 'Cinema light. Rafi Mohammed, Unsplash', vd: 'Red cinema seats. Felix Mooneeram, Unsplash', ve: 'Concert crowd. Yvette de Wit, Unsplash', vf: 'Stage lights. Nainoa Shizuru, Unsplash', vg: 'Sheikh Zayed Grand Mosque. David Rodrigo, Unsplash', vh: 'Tower Bridge, London. Charles Postiaux, Unsplash', vi: 'Taj Mahal. Rowan Heuvel, Unsplash', vj: 'Fresh cooking. Maarten van den Heuvel, Unsplash', vk: 'Quiet church. John Towner, Unsplash',
    k1: 'Biscuit and Mochi: snowy night', k2: 'Biscuit and Mochi: balloon day', k3: 'Biscuit and Mochi: city rooftop', k4: 'Biscuit and Mochi: fall park',
    w1: 'Lakeside cabin. Ian Keefe, Unsplash', w2: 'Snowy forest road. Krists Luhaers, Unsplash', w3: 'Alpine village at night. Berny Steiner, Unsplash', w4: 'Yosemite in snow. jms, Unsplash',
    p1: 'Cherry blossom. Mark Tegethoff, Unsplash', p2: 'Spring woodland. Uran Wang, Unsplash', p3: 'Wildflower meadow. Joel Holland, Unsplash', p4: 'Golden poppies. Sergey Shmidt, Unsplash',
    s1: 'Golden hour beach. Sean Oulashin, Unsplash', s2: 'Summer sunset. Wojciech Wyszkowski, Unsplash', s3: 'Path to the beach. Khachik Simonian, Unsplash', s4: 'Birds over the sea. Frank McKenna, Unsplash',
    a1: 'Golden aspens. Thomas Morse, Unsplash', a2: 'Larch forest. Federica Galli, Unsplash', a3: 'Misty autumn lake. Ryan Liu, Unsplash', a4: 'Sunlit forest. Johannes Plenio, Unsplash'
  };
  /* background collections; "mine" holds wallpapers the viewer adds, kept only on this device */
  var SEASON = { winter: ['w1', 'w2', 'w3', 'w4'], spring: ['p1', 'p2', 'p3', 'p4'], summer: ['s1', 's2', 's3', 's4'], fall: ['a1', 'a2', 'a3', 'a4'] };
  var SETS = [{ id: 'season', n: 'Season', p: [] }, { id: 'toon', n: 'Cartoons', p: ['k1', 'k2', 'k3', 'k4'] }, { id: 'places', n: 'Modern places', p: ['h1', 'h5', 'h7', 'h3', 'h2', 'h6', 'h8', 'h4'] }, { id: 'nature', n: 'Nature, space', p: ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12'] }, { id: 'cars', n: 'Cars', p: ['d1', 'c1', 'd4', 'c2', 'd3', 'c3', 'd5', 'c4', 'd2', 'c5', 'd6', 'c6', 'c7', 'c8'] }, { id: 'city', n: 'City nights', p: ['n1', 'n2', 'n3'] }, { id: 'mine', n: 'My wallpapers', p: [] }], MY = SETS[SETS.length - 1], MINE = {}, OFF = {};
  try { OFF = JSON.parse(localStorage.getItem('tvSetsOff') || '{}') || {}; } catch (e) {}
  /* TVs draw web pages at 1920x1080 */
  var DIR = '../app/photos/';
  function pic(id) { return MINE[id] ? MINE[id] : window.PHOTO_DATA ? PHOTO_DATA[id] : DIR + id + '.jpg'; }
  var APPS = [
    { n: 'IPTV', bg: 'linear-gradient(150deg,#8b6bff,#4a35d6)', ic: 'tv', go: 'tv' },
    { n: 'Netflix', bg: '#0c0c0e', m: 'netflix', c: '#e50914' },
    { n: 'YouTube', bg: '#f4f4f4', m: 'youtube', c: '#ff0033' },
    { n: 'Prime Video', bg: '#0f79af', m: 'primevideo', c: '#fff', big: 1 },
    { n: 'Disney+', bg: '#0b2a6f', t: 'Disney+' },
    { n: 'Crave', bg: '#0a8fd6', t: 'crave' },
    { n: 'Spotify', bg: '#121212', m: 'spotify', c: '#1ed760' },
    { n: 'Front door', bg: 'linear-gradient(150deg,#ffb45c,#e2701c)', ic: 'door', go: 'door' },
    { n: 'All apps', bg: 'rgba(255,255,255,.2)', ic: 'grid', go: 'all' }
  ];
  var MORE = APPS.slice(1, 7).concat([
    { n: 'Apple TV', bg: '#0c0c0e', m: 'appletv', c: '#fff', big: 1 }, { n: 'CBC Gem', bg: '#d3202c', m: 'cbc', c: '#fff' }, { n: 'Paramount+', bg: '#0b5cff', m: 'paramountplus', c: '#fff' }, { n: 'Plex', bg: '#1f2326', m: 'plex', c: '#ebaf00' },
    { n: 'Twitch', bg: '#9146ff', m: 'twitch', c: '#fff' }, { n: 'Crunchyroll', bg: '#ff5e00', m: 'crunchyroll', c: '#fff' }, { n: 'DAZN', bg: '#f8f8f5', m: 'dazn', c: '#0c161c' }, { n: 'Tubi', bg: '#7408ff', m: 'tubi', c: '#ffff13', big: 1 }, { n: 'Jellyfin', bg: '#1b1330', m: 'jellyfin', c: '#00a4dc' }, { n: 'Prayer times', bg: 'rgba(255,255,255,.2)', ic: 'pray', go: 'pray' }, { n: 'Wallpapers', bg: 'rgba(255,255,255,.2)', ic: 'pic', go: 'wall' }
  ]);
  var ICONS = {
    pray: 'M4 21V11c0-4 8-4 8-9 0 5 8 5 8 9v10zM10 21v-4a2 2 0 0 1 4 0v4',
    pic: 'M3 4h18v16H3zM3 16l5-5 4 4 3-3 6 6M15.5 8.5h.01',
    tv: 'M3 5h18v12H3zM8 21h8M7 1l5 4 5-4', door: 'M6 22V3h12v19M3 22h18M14 12v2M9 7h6', grid: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z'
  };
  function mark(a) {
    var ns = 'http://www.w3.org/2000/svg';
    if (a.t) { var b = el('b', '', a.t); return b; }
    var s = document.createElementNS(ns, 'svg'), p = document.createElementNS(ns, 'path'); s.setAttribute('viewBox', '0 0 24 24');
    if (a.big) { s.style.width = s.style.height = '104px'; }
    if (a.ic) { p.setAttribute('d', ICONS[a.ic]); p.setAttribute('fill', 'none'); p.setAttribute('stroke', '#fff'); p.setAttribute('stroke-width', '1.9'); p.setAttribute('stroke-linejoin', 'round'); p.setAttribute('stroke-linecap', 'round'); }
    else { p.setAttribute('d', MARKS[a.m]); p.setAttribute('fill', a.c); }
    s.appendChild(p); return s;
  }
  function tile(a) { var t = el('div', 'tile'); t.style.background = a.bg; t.appendChild(mark(a)); t.appendChild(el('span', '', a.n)); return t; }

  /* ── state ── */
  var view = 'home', row = 0, col = [0, 0], G = Arcade.list, demo = null, demoId = -1, game = null, gi = 0, paused = false, over = false, pb = 0;
  var best = {}; try { best = JSON.parse(localStorage.getItem('arcadeBest') || '{}') || {}; } catch (e) {}
  var appEls = APPS.map(function (a, i) { var t = tile(a); t.onclick = function () { press(function () { row = 0; col[0] = i; paint(); ok(); }); }; $('apps').appendChild(t); return t; });
  var gridEls = MORE.map(function (a, i) { var t = tile(a); t.onclick = function () { gc = i; paintGrid(); ok(); }; $('grid').appendChild(t); return t; }), gc = 0, covEls = [];
  function press(f) { wake(); f(); }

  /* ── home ── */
  /* the background moves on every five minutes; the frosted panels follow it */
  var ORDER = [], EVERY = 300000, at = 0, due = 0, busy = false, front = $('pa'), back = $('pb');
  /* every third picture belongs to the season; the other collections take turns in between */
  function order() {
    var a = [], s = OFF.season ? [] : SEASON[Live.season()]; SETS[0].p = SEASON[Live.season()]; SETS[0].n = Live.name();
    SETS.slice(1).forEach(function (s, k) { if (OFF[s.id]) return; var p = s.id === 'toon' ? s.p.concat(s.p) : s.p; p.forEach(function (id, i) { a.push([(i + .5) / p.length + k * .001, id]); }); });
    a.sort(function (x, y) { return x[0] - y[0]; }); a = a.map(function (x) { return x[1]; });
    if (!a.length) ORDER = s.length ? s.slice() : SEASON[Live.season()].slice(); else { ORDER = []; a.forEach(function (id, i) { if (s.length && i % 2 === 0) ORDER.push(s[i / 2 % s.length]); ORDER.push(id); }); }
  }
  /* a season picture appears more than once, so look for the spot nearest to where we are */
  function spot(id) { var b = -1; ORDER.forEach(function (x, i) { if (x === id && (b < 0 || Math.abs(i - at) < Math.abs(b - at))) b = i; }); return b; }
  order(); try { var was = (localStorage.getItem('tvPhoto') || '').split('@'); at = +was[1] || 0; at = Math.max(0, spot(was[0])); } catch (e) {}
  /* gives every glass panel its softened slice of the photo, lined up with where it sits on screen */
  var Glass = window.Glass = {
    list: [], blur: '',
    add: function () {
      Glass.list = Glass.list.filter(function (p) { return stage.contains(p.e); });
      [].slice.call(stage.querySelectorAll('.glass')).forEach(function (e) {
        if (e.firstChild && e.firstChild.className === 'g g1') return; var g = [1, 2, 3].map(function (n) { return el('div', 'g g' + n); });
        [g[2], g[1], g[0]].forEach(function (x) { e.insertBefore(x, e.firstChild); }); g[0].style.backgroundImage = Glass.blur; Glass.list.push({ e: e, a: g[0], b: g[1] });
      }); Glass.place();
    },
    place: function () {
      Glass.list.forEach(function (p) { var e = p.e, x = 0, y = 0, w = e.offsetWidth, h = e.offsetHeight; if (!w) return; for (var o = e; o && o !== stage; o = o.offsetParent) { x += o.offsetLeft; y += o.offsetTop; } p.a.style.backgroundPosition = p.b.style.backgroundPosition = Math.round(w / 2 - (x + w / 2) * 1.04) + 'px ' + Math.round(h / 2 - (y + h / 2) * 1.04) + 'px'; });
    },
    set: function (blur, first) {
      Glass.blur = blur; Glass.list.forEach(function (p) { if (first) p.a.style.backgroundImage = blur; else { p.b.style.backgroundImage = blur; p.e.classList.add('mix'); } });
      if (!first) setTimeout(function () { Glass.list.forEach(function (p) { p.a.style.backgroundImage = Glass.blur; p.e.classList.remove('mix'); }); }, stage.classList.contains('quick') ? 900 : 2600);
    }
  };
  /* the highlight colour comes from the photo itself: its strongest colour, brightened so it reads on glass */
  function accent(id) {
    var im = new Image(); im.onload = function () {
      try {
        var c = document.createElement('canvas'), q = c.getContext('2d'), B = [], i, d, best; c.width = 32; c.height = 18; q.drawImage(im, 0, 0, 32, 18); d = q.getImageData(0, 0, 32, 18).data; for (i = 0; i < 12; i++) B.push([0, 0]);
        for (i = 0; i < d.length; i += 4) { var r = d[i], g = d[i + 1], b = d[i + 2], M = Math.max(r, g, b), m = Math.min(r, g, b), k = M - m; if (k < 14) continue; var hue = (M === r ? (g - b) / k + 6 : M === g ? (b - r) / k + 2 : (r - g) / k + 4) * 60 % 360, n = B[Math.floor(hue / 30) % 12]; n[0] += k * k; n[1] += hue * k * k; }
        best = B.slice().sort(function (x, y) { return y[0] - x[0]; })[0]; if (shownId === id) stage.style.setProperty('--acc', best[0] > 9000 ? 'hsl(' + Math.round(best[1] / best[0]) + ',92%,72%)' : '#cfe4ff');
      } catch (e) {}
    }; im.src = GLASS[id];
  }
  var shownId = '';
  function photo(id, first) {
    shownId = id;    var im = new Image(); busy = true;
    im.onerror = function () { busy = false; };
    im.onload = function () {
      var blur = 'url(' + GLASS[id] + ')';
      back.style.backgroundImage = 'url(' + pic(id) + ')'; back.classList.toggle('flat', Toon.is(id)); Toon.set(id); back.classList.add('on'); front.classList.remove('on'); var t = front; front = back; back = t; $('credit').textContent = PHOTOS[id];
      Glass.set(blur, first); accent(id); setTimeout(function () { busy = false; }, stage.classList.contains('quick') ? 1000 : 2700);
    };
    im.src = pic(id); due = Date.now() + EVERY; try { var nx = (at + 1) % ORDER.length; localStorage.setItem('tvPhoto', ORDER[nx] + '@' + nx); } catch (e) {}
  }
  function reorder(show) { var now = shownId; order(); var i = spot(show || now); if (i >= 0 && !show) { at = i; return; } at = Math.max(0, i); if (ORDER[at] !== now) (function go() { if (busy) return setTimeout(go, 300); photo(ORDER[at]); })(); }
  /* while IPTV is open the background belongs to the highlighted channel; closing it brings the rotation back */
  var artId = '', artT = 0;
  function backdrop(id) {
    artId = id; clearTimeout(artT); var to = id || ORDER[at]; if (busy) { artT = setTimeout(function () { backdrop(artId); }, 200); return css(id); } if (shownId !== to) photo(to); return css(id);
    function css(i) { return i ? (Toon.is(i) ? 'url(' + Toon.still(i) + '), ' : '') + 'url(' + pic(i) + ')' : ''; }
  }
  function nextPhoto() { if (busy) return; at = (at + 1) % ORDER.length; photo(ORDER[at]); }
  function hero(h, p, s) {
    var e = $('hero'); e.classList.add('swap'); e.children[0].textContent = h; e.children[1].textContent = p; e.children[2].textContent = s || '';
    e.offsetWidth; e.classList.remove('swap');
  }
  var TOP = [['mk', 'news'], ['nw', 'news'], ['weather', 'forecast'], ['pr', 'pray']], tc = 0;
  function paint() {
    TOP.forEach(function (t, i) { $(t[0]).classList.toggle('f', row === -1 && i === tc); });
    appEls.forEach(function (e, i) { e.classList.toggle('f', row === 0 && i === col[0]); });
    covEls.forEach(function (e, i) { e.classList.toggle('f', row === 1 && i === col[1]); });
    stage.classList.toggle('arcade', row === 1);
    if (row === 1) { var g = G[col[1]]; hero(g.name, g.line, g.keys + (best[g.id] ? '  Your best: ' + best[g.id] : '')); if (demoId !== col[1]) { demo = new g.make(true); demoId = col[1]; for (var i = 0; i < 90; i++) demo.step(1 / 60, {}); } }
  }
  function paintGrid() { gridEls.forEach(function (e, i) { e.classList.toggle('f', i === gc); }); }

  /* ── doorbell sample picture ── */
  function porch() {
    var q = $('porch').getContext('2d'), g = q.createLinearGradient(0, 0, 0, 620), i; g.addColorStop(0, '#16274a'); g.addColorStop(1, '#f08a5d'); q.fillStyle = g; q.fillRect(0, 0, 1920, 1080);
    q.fillStyle = '#2c3157'; for (i = 0; i < 6; i++) { var x = i * 350 - 60, h = 170 + (i % 3) * 46; q.fillRect(x, 620 - h, 300, h); q.beginPath(); q.moveTo(x - 24, 620 - h); q.lineTo(x + 150, 620 - h - 110); q.lineTo(x + 324, 620 - h); q.fill(); }
    q.fillStyle = '#ffd98a'; for (i = 0; i < 6; i++) { q.fillRect(i * 350 - 10, 530, 44, 52); q.fillRect(i * 350 + 150, 530, 44, 52); }
    q.fillStyle = '#3d4152'; q.fillRect(0, 620, 1920, 70); q.fillStyle = '#2f5d46'; q.fillRect(0, 690, 1920, 390);
    q.fillStyle = '#a9a2a0'; q.beginPath(); q.moveTo(880, 690); q.lineTo(1040, 690); q.lineTo(1460, 1080); q.lineTo(460, 1080); q.fill();
    q.fillStyle = 'rgba(0,0,0,.28)'; q.beginPath(); q.ellipse(985, 1000, 220, 34, 0, 0, 7); q.fill();
    q.fillStyle = '#1f2947'; q.fillRect(905, 790, 66, 210); q.fillRect(989, 790, 66, 210); q.fillStyle = '#12131c'; q.fillRect(890, 984, 82, 30); q.fillRect(988, 984, 82, 30);
    q.fillStyle = '#d9822b'; q.beginPath(); q.moveTo(880, 830); q.quadraticCurveTo(862, 520, 980, 512); q.quadraticCurveTo(1098, 520, 1080, 830); q.fill(); q.fillStyle = '#f5a14b'; q.fillRect(880, 610, 200, 20);
    q.fillStyle = '#c98d68'; q.beginPath(); q.arc(980, 440, 70, 0, 7); q.fill(); q.fillStyle = '#243a78'; q.beginPath(); q.arc(980, 420, 76, Math.PI, 0); q.fill(); q.fillRect(900, 412, 160, 18);
    q.fillStyle = '#221a18'; q.beginPath(); q.arc(956, 448, 7, 0, 7); q.arc(1006, 448, 7, 0, 7); q.fill(); q.strokeStyle = '#7b4631'; q.lineWidth = 6; q.beginPath(); q.arc(981, 464, 24, .3, 2.8); q.stroke();
    q.fillStyle = '#b8793f'; q.fillRect(850, 660, 260, 176); q.fillStyle = '#d39a5c'; q.fillRect(850, 660, 260, 34); q.fillStyle = '#ecd3a4'; q.fillRect(960, 660, 40, 176); q.fillStyle = '#c98d68'; q.beginPath(); q.arc(850, 760, 26, 0, 7); q.arc(1110, 760, 26, 0, 7); q.fill();
    g = q.createRadialGradient(960, 540, 520, 960, 540, 1120); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.9)'); q.fillStyle = g; q.fillRect(0, 0, 1920, 1080);
  }

  /* ── views ── */
  function show(v) {
    var was = view; view = v; stage.classList.toggle('over', v !== 'home'); ['all', 'tv', 'door', 'forecast', 'news', 'wall', 'pray'].forEach(function (id) { $(id).classList.toggle('on', id === v); });
    if (was === 'tv' && v !== 'tv') { IPTV.close(); if (artId) backdrop(''); } stage.classList.toggle('quick', v === 'tv'); if (v === 'home') paint(); if (v === 'all') paintGrid(); if (v === 'tv') IPTV.open(); if (v === 'wall') Wall.paint(); if (v === 'pray') Pray.page(); Glass.place(); if (v === 'door' && !porch.done) { porch(); porch.done = 1; } if (was === 'door' && v !== 'door') Door.close(); if (v === 'door') Door.open();
  }
  var tt; function toast(m) { $('toast').firstChild.textContent = m; $('toast').classList.add('on'); clearTimeout(tt); tt = setTimeout(function () { $('toast').classList.remove('on'); }, 3000); }

  /* ── wallpapers: choose collections and add your own pictures ── */
  var Wall = (function () {
    var at = 0, els = [], stills = {}, db = null, keep = true, BTN = ['wAdd', 'wSea', 'wFx'];
    function open() {
      return db || (db = new Promise(function (yes, no) { var r = indexedDB.open('tvWallpapers', 1); r.onupgradeneeded = function () { r.result.createObjectStore('p', { autoIncrement: true }); }; r.onsuccess = function () { yes(r.result); }; r.onerror = function () { no(r.error); }; }));
    }
    function store(mode, f) { return open().then(function (d) { return new Promise(function (yes, no) { var t = d.transaction('p', mode), out = f(t.objectStore('p')); t.oncomplete = function () { yes(out && out.result); }; t.onerror = t.onabort = function () { no(t.error); }; }); }); }
    function use(k, rec) { var id = 'm' + k; MINE[id] = URL.createObjectURL(rec.blob); GLASS[id] = rec.blur; PHOTOS[id] = 'My wallpaper'; MY.p.push(id); return id; }
    function load() { open().then(function (d) { d.transaction('p').objectStore('p').openCursor().onsuccess = function (e) { var c = e.target.result; if (c) { use(c.key, c.value); c.continue(); } else if (MY.p.length) { reorder(); paint(); } }; }).catch(function () { keep = false; }); }
    /* fills a 16:9 frame up to 4K, and makes the soft copy the glass panels need */
    function read(file) {
      return new Promise(function (yes, no) {
        var u = URL.createObjectURL(file), im = new Image(); im.onerror = function () { URL.revokeObjectURL(u); no(new Error('picture')); };
        im.onload = function () {
          var W = im.naturalWidth, H = im.naturalHeight, w = Math.min(W, H * 16 / 9), h = w * 9 / 16, x = (W - w) / 2, y = (H - h) * .4, c = document.createElement('canvas'), s = document.createElement('canvas'), t = document.createElement('canvas');
          c.width = Math.min(3840, Math.round(w)); c.height = Math.round(c.width * 9 / 16); c.getContext('2d').drawImage(im, x, y, w, h, 0, 0, c.width, c.height); URL.revokeObjectURL(u);
          s.width = 80; s.height = 45; s.getContext('2d').drawImage(c, 0, 0, 80, 45); t.width = 320; t.height = 180; var q = t.getContext('2d'); q.filter = 'blur(5px) saturate(1.35)'; q.imageSmoothingQuality = 'high'; q.drawImage(s, -10, -6, 340, 192);
          c.toBlob(function (b) { if (b) yes({ blob: b, blur: t.toDataURL('image/jpeg', .85), small: W < 1920 }); else no(new Error('picture')); }, 'image/jpeg', .9);
        }; im.src = u;
      });
    }
    function add(files) {
      var list = [].slice.call(files), good = 0, small = 0, first = null, chain = Promise.resolve(); if (!list.length) return; toast('Adding ' + list.length + (list.length > 1 ? ' pictures…' : ' picture…'));
      list.forEach(function (f, n) {
        chain = chain.then(function () { return read(f); }).then(function (r) { if (r.small) small++; return store('readwrite', function (s) { return s.add({ blob: r.blob, blur: r.blur }); }).catch(function () { keep = false; return 'x' + Date.now() + n; }).then(function (k) { var id = use(k, r); first = first || id; good++; }); }).catch(function () {});
      });
      chain.then(function () { if (!good) return toast('Those files are not pictures this browser can open'); delete OFF.mine; save(); reorder(first); paint(); toast(good + (good > 1 ? ' wallpapers' : ' wallpaper') + ' added' + (keep ? '' : ' until you close this page') + (small ? '. ' + small + ' may look soft on a big screen' : '')); });
    }
    function pickFile() { if (TV.on) return toast('Adding pictures on the TV isn\u2019t ready yet'); $('wFile').click(); }
    function save() { try { localStorage.setItem('tvSetsOff', JSON.stringify(OFF)); } catch (e) {} }
    function clear() {
      var old = MY.p, showing = !!MINE[shownId]; MY.p = []; order(); store('readwrite', function (s) { return s.clear(); }).catch(function () {});
      if (showing) reorder(ORDER[0]); else reorder(); setTimeout(function () { old.forEach(function (id) { URL.revokeObjectURL(MINE[id]); delete MINE[id]; }); }, 4000); at = SETS.length; paint(); toast('Your wallpapers were removed');
    }
    function paint() {
      var box = $('wGrid'); box.textContent = ''; els = [];
      SETS.forEach(function (s, i) {
        var on = !OFF[s.id] && s.p.length, d = el('div', 'set' + (on ? ' on' : '')), pics = el('div', 'pics'); s.p.slice(0, 4).forEach(function (id) { var p = el('div'); p.style.backgroundImage = (Toon.is(id) ? 'url(' + (stills[id] || (stills[id] = Toon.still(id))) + '), ' : '') + 'url(' + (MINE[id] || (window.PHOTO_DATA ? PHOTO_DATA[id] : 'photos/' + id + '.jpg')) + ')'; pics.appendChild(p); });
        if (!s.p.length) pics.appendChild(el('p', '', 'Add Marvel, DC or any pictures you like.')); d.appendChild(pics); d.appendChild(el('b', '', s.n)); d.appendChild(el('i', '', s.p.length ? s.p.length + (s.p.length > 1 ? ' pictures' : ' picture') : 'Empty')); d.appendChild(el('u', '', on ? 'On' : 'Off')); d.onclick = function () { at = i; ok(); }; box.appendChild(d); els.push(d);
      });
      BTN.forEach(function (b) { els.push($(b)); }); $('wSea').textContent = 'Season: ' + Live.label(); $('wFx').textContent = 'Live effects: ' + (Live.on() ? 'On' : 'Off'); $('wDel').style.display = MY.p.length ? '' : 'none'; if (MY.p.length) els.push($('wDel')); at = Math.min(at, els.length - 1); els.concat([$('wDel')]).forEach(function (e) { e.classList.toggle('f', e === els[at]); });
    }
    function ok() {
      var s = SETS[at], b = els[at]; if (!s) { if (b.id === 'wAdd') return pickFile(); if (b.id === 'wDel') return clear(); if (b.id === 'wFx') Live.toggle(); if (b.id === 'wSea') { Live.cycle(); order(); reorder(OFF.season ? null : SETS[0].p[0]); tick(); } return paint(); }
      if (!s.p.length) return pickFile();
      if (!OFF[s.id] && SETS.filter(function (x) { return x.p.length && !OFF[x.id]; }).length === 1) { paint(); return toast('Keep at least one collection on'); }
      if (OFF[s.id]) delete OFF[s.id]; else OFF[s.id] = 1; save(); reorder(OFF[s.id] ? null : s.p[0]); paint();
    }
    function move(d) { var n = SETS.length; if (d === 'l' && at && at !== n) at--; else if (d === 'r' && at !== n - 1 && at < els.length - 1) at++; else if (d === 'd' && at < n) at = n; else if (d === 'u' && at >= n) at = 0; paint(); }
    $('wFile').onchange = function () { var f = [].slice.call(this.files); this.value = ''; add(f); }; BTN.concat(['wDel']).forEach(function (b) { $(b).onclick = function () { at = els.indexOf($(b)); ok(); }; });
    /* pictures can also be dropped anywhere on the page */
    document.addEventListener('dragover', function (e) { e.preventDefault(); }); document.addEventListener('drop', function (e) { e.preventDefault(); if (e.dataTransfer && e.dataTransfer.files.length) add(e.dataTransfer.files); });
    return { ok: ok, move: move, paint: paint, load: load };
  })();

  /* ── playing ── */
  var acts = [], bi = 0;
  function panel(h, p, list) {
    var b = $('panel').querySelector('.btns'); $('panel').children[0].textContent = h; $('panel').children[1].textContent = p; b.textContent = ''; acts = list; bi = 0;
    list.forEach(function (a, i) { var e = el('div', 'btn' + (i ? '' : ' f'), a[0]); e.onclick = function () { bi = i; a[1](); }; b.appendChild(e); }); $('panel').classList.add('on');
  }
  function start(i) { gi = i; game = new G[i].make(false); paused = over = false; pb = best[G[i].id] || 0; view = 'game'; hudOld = ''; $('panel').classList.remove('on'); stage.classList.add('play'); held = {}; hit = {}; }
  function leave() { game = null; view = 'home'; stage.classList.remove('play'); $('panel').classList.remove('on'); paint(); }
  function resume() { paused = false; held = {}; hit = {}; $('panel').classList.remove('on'); }
  function pause() { if (over) return leave(); if (paused) return resume(); paused = true; panel('Paused', G[gi].keys, [['Keep playing', resume], ['Quit game', leave]]); }
  function finish() {
    over = true; var s = game.score, id = G[gi].id, rec = s > pb;
    if (rec) { best[id] = s; try { localStorage.setItem('arcadeBest', JSON.stringify(best)); } catch (e) {} }
    setTimeout(function () { if (over && game) panel(rec ? 'New best!' : 'Game over', 'Score ' + s + (rec ? '' : '   Best ' + pb), [['Play again', function () { start(gi); }], ['Back home', leave]]); }, 700);
  }
  var hudOld = '';
  function hud() {
    var h = game.hud(), key = JSON.stringify(h); if (key === hudOld) return; hudOld = key;
    [['ha', h.a], ['hb', h.b], ['hc', h.c], ['hd', h.d]].forEach(function (r) { var e = $(r[0]); e.textContent = ''; e.appendChild(el('i', '', r[1][0])); e.appendChild(document.createTextNode(r[1][1])); });
    $('hb').className = 's' + (h.warn ? ' warn' : ''); $('msg').textContent = h.msg || '';
  }

  /* ── sound ── */
  var ac = null, last = {};
  function unlock() { if (!ac) try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} if (ac && ac.state === 'suspended') ac.resume(); }
  function tone(type, f1, f2, d, v, at) { var o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + (at || 0); o.type = type; o.frequency.setValueAtTime(f1, t); o.frequency.exponentialRampToValueAtTime(f2, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + d); }
  function sfx(n, x) {
    if (!ac) return; var t = ac.currentTime; if (last[n] && t - last[n] < 0.04) return; last[n] = t;
    if (n === 'nav') tone('sine', 620, 520, .05, .05); if (n === 'tick') tone('square', 330, 260, .06, .05); if (n === 'shot') tone('square', 900, 260, .08, .022); if (n === 'brick') tone('square', 380 + (x || 0) * 45, 500 + (x || 0) * 45, .09, .05);
    if (n === 'boom') { tone('sawtooth', 220, 40, .22, .08); tone('square', 120, 30, .2, .05); } if (n === 'hit') tone('sawtooth', 160, 35, .4, .14); if (n === 'boost') tone('sawtooth', 120, 900, .5, .07);
    if (n === 'win') [523, 659, 784, 1047].forEach(function (f, i) { tone('square', f, f, .11, .05, i * .08); }); if (n === 'die') [440, 370, 294, 196].forEach(function (f, i) { tone('square', f, f * .97, .2, .07, i * .17); });
  }
  Arcade.sound(sfx);

  /* ── input: keyboard, TV remote, controller, touch ── */
  var held = {}, hit = {}, idleAt = Date.now();
  function wake() { idleAt = Date.now(); if (stage.classList.contains('idle')) { stage.classList.remove('idle'); return true; } return false; }
  function ok() {
    if (view === 'home') { if (row === -1) { if (tc === 1) Info.openTab(); return show(TOP[tc][1]); } if (row === 1) return start(col[1]); var a = APPS[col[0]]; return a.go ? show(a.go) : openApp(a.n); }
    if (view === 'all') return MORE[gc].go ? show(MORE[gc].go) : openApp(MORE[gc].n);
    if (view === 'wall') return Wall.ok();
    if (view === 'forecast') $('city').focus();
  }
  function down(d) {
    unlock(); if (wake()) return; if (Pray.active()) { sfx('nav'); return Pray.key(d); }
    if (view === 'game' && !paused && !over) { if (d === 'back') return pause(); if (!held[d]) hit[d] = 1; held[d] = 1; return; }
    if (view === 'game') {
      if (!$('panel').classList.contains('on')) return;
      if (d === 'l' || d === 'r') { bi = d === 'l' ? 0 : acts.length - 1; var b = $('panel').querySelectorAll('.btn'); for (var i = 0; i < b.length; i++) b[i].classList.toggle('f', i === bi); sfx('nav'); }
      else if (d === 'ok') acts[bi][1](); else if (d === 'back') { if (over) leave(); else resume(); } return;
    }
    if (view === 'tv' && IPTV.key(d)) return; if (view === 'door' && Door.key(d)) return;
    if (d === 'ok') return view === 'pray' ? Pray.move(d) : ok();
    if (d === 'back') { if (view === 'wall') show('all'); else if (view !== 'home') show('home'); else if (row === 1) { row = 0; paint(); } else stage.classList.add('idle'); return; } /* Back on the home screen clears the menus to show the whole picture; any button brings them back */
    sfx('nav');
    if (view === 'home') {
      if (row === -1) { var to = { u: [-1, 0, 0, 0], d: [2, 9, 9, 9], l: [-1, 2, 3, -1], r: [-1, -1, 1, 2] }[d][tc]; if (to < 0) return; if (to === 9) row = 0; else tc = to; }
      else if (d === 'd') { if (row) return; row = 1; } else if (d === 'u') { if (!row) { row = -1; tc = col[0] > 5 ? 1 : col[0] > 2 ? 2 : 3; } else row = 0; }
      else { var n = row ? G.length : APPS.length, c = col[row] + (d === 'l' ? -1 : 1); if (c < 0 || c >= n) return; col[row] = c; }
      paint();
    } else if (view === 'all') { var t = gc + { l: -1, r: 1, u: -7, d: 7 }[d]; if (t >= 0 && t < MORE.length) { gc = t; paintGrid(); } }
    else if (view === 'wall') Wall.move(d); else if (view === 'pray') Pray.move(d);
    else if (view === 'news' && (d === 'l' || d === 'r')) Info.tab(d === 'l' ? -1 : 1);
  }
  function openApp(n) {
    if (!TV.on) return toast('On your TV this opens ' + n); toast('Opening ' + n + '\u2026');
    TV.open(n).then(function (r) { if (!r.ok) toast(r.why === 'missing' ? n + ' isn\u2019t installed on this TV' : n + ' didn\u2019t open. Try it from Samsung\u2019s Home.'); }, function () { toast('The TV helper isn\u2019t running. Reopen this from TizenBrew.'); });
  }
  function up(d) { held[d] = 0; }
  var KEYS = { 37: 'l', 38: 'u', 39: 'r', 40: 'd', 13: 'ok', 32: 'ok', 27: 'back', 8: 'back', 10009: 'back', 427: 'u', 428: 'd' };
  document.addEventListener('keydown', function (e) { var d = KEYS[e.keyCode]; if (e.target.tagName === 'INPUT' && !Pray.active()) { if (view === 'tv' || view === 'door') { var t = { 38: 'u', 40: 'd', 13: 'ok', 65376: 'ok', 27: 'back', 10009: 'back' }[e.keyCode]; if (t) { e.preventDefault(); if (e.repeat && t === 'ok') return; down(t); } return; } if (e.keyCode === 65376) { e.preventDefault(); return document.querySelector('#cityForm button').click(); } if (e.keyCode === 27 || e.keyCode === 10009) { e.preventDefault(); e.target.blur(); }; return; } if (!d) return; e.preventDefault(); if (e.repeat && (d === 'ok' || d === 'back')) return; down(d); });
  document.addEventListener('keyup', function (e) { var d = KEYS[e.keyCode]; if (d) up(d); });
  window.addEventListener('blur', function () { held = {}; if (view === 'game' && !paused && !over) pause(); });

  var pad = {}, padT = {}, seen = false;
  function pads(now) {
    var list; try { list = navigator.getGamepads ? navigator.getGamepads() : []; } catch (e) { return; }
    var s = {}, any = false;
    for (var i = 0; i < list.length; i++) {
      var p = list[i]; if (!p || !p.connected) continue; any = true;
      var B = function (n) { return p.buttons[n] && p.buttons[n].pressed; }, x = p.axes[0] || 0, y = p.axes[1] || 0;
      s.l = s.l || B(14) || x < -0.5; s.r = s.r || B(15) || x > 0.5; s.u = s.u || B(12) || y < -0.5; s.d = s.d || B(13) || y > 0.5; s.ok = s.ok || B(0); s.back = s.back || B(1) || B(9);
    }
    if (any && !seen) { toast('Controller connected'); wake(); } seen = any;
    ['l', 'r', 'u', 'd', 'ok', 'back'].forEach(function (d) {
      if (s[d] && !pad[d]) { padT[d] = now + 420; down(d); }
      else if (s[d] && now > padT[d] && view !== 'game' && d !== 'ok' && d !== 'back') { padT[d] = now + 130; down(d); }
      else if (!s[d] && pad[d]) up(d);
      pad[d] = s[d];
    });
  }
  cv.addEventListener('pointerdown', function (e) { if (view !== 'game' || paused || over) return; var r = cv.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height, d = x < .33 ? 'l' : x > .67 ? 'r' : y < .33 ? 'u' : y > .67 ? 'd' : 'ok'; cv.d = d; down(d); });
  window.addEventListener('pointerup', function () { if (cv.d) { up(cv.d); cv.d = null; } });
  ['lines', 'shade', 'hud'].forEach(function (i) { $(i).style.pointerEvents = 'none'; });
  $('porch').onclick = function () { show('home'); }; ['do-telus', 'do-alarm', 'doUser', 'doPass', 'doGo'].forEach(function (id, i) { $(id).onclick = function () { Door.tap(i); }; });

  /* ── loop ── */
  var prev = 0, acc = 0;
  function frame(now) {
    requestAnimationFrame(frame); pads(now); Live.step(now, view === 'game' || row === 1 && view === 'home' || view === 'door' || $('tv').classList.contains('full')); Toon.step(now, view !== 'home' || row === 1, stage.classList.contains('idle'));
    var dt = Math.min(0.05, (now - prev) / 1000 || 0); prev = now;
    var g = view === 'game' ? game : row === 1 && view === 'home' ? demo : null; if (!g) return;
    if (!(view === 'game' && paused)) {
      acc += dt;
      while (acc >= 1 / 60) {
        acc -= 1 / 60;
        if (view === 'game') { if (!over) { g.step(1 / 60, { l: held.l, r: held.r, u: held.u, d: held.d, ok: hit.ok, pl: hit.l, pr: hit.r, pu: hit.u, pd: hit.d }); hit = {}; if (g.over) finish(); } else if (g.bits) g.bits.step(1 / 60, 0); }
        else g.step(1 / 60, {});
      }
    }
    g.draw(cx); if (view === 'game') hud();
  }
  function tick() {
    var d = new Date(), h = d.getHours(), t = $('time'); t.textContent = (h % 12 || 12) + ':' + ('0' + d.getMinutes()).slice(-2); t.appendChild(el('small', '', h < 12 ? 'am' : 'pm'));
    $('date').textContent = d.toLocaleDateString('en-CA', { weekday: 'long', month: 'long', day: 'numeric' }) + '  \u00b7  ' + Live.name(); Live.plan();
    if (due && Date.now() >= due && view !== 'game' && !artId) nextPhoto();
  }
  function fit() { var w = window.innerWidth, h = window.innerHeight, s = Math.min(w / 1920, h / 1080); stage.style.transform = 'translate(' + (w - 1920 * s) / 2 + 'px,' + (h - 1080 * s) / 2 + 'px) scale(' + s + ')'; }
  window.addEventListener('resize', fit); fit(); tick(); setInterval(tick, 5000);
  function covers() { G.forEach(function (g, i) { var d = el('div', 'cover'); d.appendChild(Arcade.cover(g.id)); d.appendChild(el('span', '', best[g.id] ? 'Best ' + best[g.id] : '')); d.onclick = function () { wake(); if (row === 1 && col[1] === i) ok(); else { row = 1; col[1] = i; paint(); } }; $('covers').appendChild(d); covEls.push(d); }); paint(); }
  TOP.forEach(function (t, i) { $(t[0]).onclick = function () { wake(); row = -1; tc = i; paint(); ok(); }; });
  IPTV.onscreen(Glass.place); IPTV.onart(backdrop);
  Info.onchange(function () { Live.plan(); if (SETS[0].p !== SEASON[Live.season()]) reorder(); tick(); });
  /* the prayer alert pauses whatever this app is playing, and starts it again afterwards */
  var stopped = '';
  function hold() {
    if (view === 'game' && !paused && !over) { paused = true; held = {}; hit = {}; stopped = 'game'; return { name: G[gi].name, verb: 'playing' }; }
    var n = view === 'tv' ? IPTV.hold() : ''; if (n) { stopped = 'tv'; return { name: n, verb: 'watching' }; } return null;
  }
  function release(app) { if (app) return openApp(app); var s = stopped; stopped = ''; if (s === 'game' && view === 'game') resume(); if (s === 'tv') IPTV.release(); }
  if (TV.on) $('hint').style.display = 'none';
  Glass.add(); Wall.load(); photo(ORDER[at], true); Info.start(); Pray.start({ hold: hold, release: release, toast: toast, city: function () { show('forecast'); $('city').focus(); } }); paint(); requestAnimationFrame(frame);
  if (document.fonts && document.fonts.load) document.fonts.load('600 24px Inter').then(Info.redraw, function () {});
  if (document.fonts && document.fonts.load) document.fonts.load('40px "Press Start 2P"').then(covers, covers); else covers();
  window.TVHome = { start: start, next: nextPhoto, order: function () { return ORDER.slice(); }, shown: function () { return shownId; }, state: function () { return { view: view, row: row, over: over, paused: paused, score: game && game.score, tc: tc }; }, game: function () { return game; }, parse: IPTV.parse, iptv: IPTV.state };
})();
