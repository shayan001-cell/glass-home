/* Free channels: reads iptv-org's public country lists (https://github.com/iptv-org/iptv) live, tidies them, and picks a backdrop for each channel.
   iptv/<cc>.js holds only names, categories and logo addresses, so no stream links are kept with this page. */
var FREEDB, FreeTV = (function () {
  'use strict';
  var RAW = 'https://raw.githubusercontent.com/iptv-org/iptv/master/streams/', DB = {}, DAY = 43200000;
  var NAMES = { ca: 'Canada', pk: 'Pakistan', us: 'United States', uk: 'United Kingdom', 'in': 'India', ae: 'UAE', sa: 'Saudi Arabia', qa: 'Qatar', tr: 'Turkey', fr: 'France', de: 'Germany', es: 'Spain', it: 'Italy', pt: 'Portugal', nl: 'Netherlands', br: 'Brazil', mx: 'Mexico', au: 'Australia', nz: 'New Zealand', ie: 'Ireland', jp: 'Japan', kr: 'South Korea', cn: 'China', id: 'Indonesia', my: 'Malaysia', ph: 'Philippines', za: 'South Africa', eg: 'Egypt', af: 'Afghanistan', bd: 'Bangladesh' };
  var KINDS = [['News', 'news business weather legislative'], ['Entertainment', 'entertainment general series comedy classic culture lifestyle woman interactive public animation'], ['Movies', 'movies'], ['Kids and family', 'kids family'], ['Sports', 'sports auto'], ['Music', 'music relax'], ['Faith', 'religious'], ['Learning and nature', 'documentary education science travel outdoor cooking']], KIND = {};
  KINDS.forEach(function (k) { k[1].split(' ').forEach(function (c) { KIND[c] = k[0]; }); });
  FREEDB = function (cc, files, list) { DB[cc] = { files: files, list: list }; };

  function meta(cc) {
    if (DB[cc]) return Promise.resolve(DB[cc]);
    return new Promise(function (yes, no) { var s = document.createElement('script'); s.src = 'iptv/' + cc + '.js'; s.onload = function () { if (DB[cc]) yes(DB[cc]); else no(new Error('list')); }; s.onerror = function () { no(new Error('list')); }; document.head.appendChild(s); });
  }
  function ask(url) {
    var late, web = function () { return fetch(url).then(text); }, text = function (r) { if (!r.ok) throw new Error('http' + r.status); return r.text(); };
    return Promise.race([TV.on ? TV.proxy(url).then(text).catch(web) : web(), new Promise(function (_, no) { late = setTimeout(function () { no(new Error('time')); }, 20000); })]).then(function (t) { clearTimeout(late); return t; }, function (e) { clearTimeout(late); throw e; });
  }
  /* a list is read again after 12 hours; an older copy still opens when the internet is slow */
  function file(f) {
    var k = 'tvFree:' + f, old = null; try { old = JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) {}
    if (old && Date.now() - old.at < DAY) return Promise.resolve(old.t);
    return ask(RAW + f + '.m3u').then(function (t) { if (t.indexOf('#EXTM3U') !== 0) throw new Error('none'); if (/^(ca|pk)/.test(f)) try { localStorage.setItem(k, JSON.stringify({ at: Date.now(), t: t })); } catch (e) {} return t; }, function (e) { if (old) return old.t; throw e; });
  }
  function kind(n, cat) { return /\bkids\b|nick jr/i.test(n) ? 'Kids and family' : (!cat || cat === 'general') && /\bnews\b|cp24/i.test(n) ? 'News' : KIND[cat] || 'Entertainment'; }
  function tidy(cc, text, trusted, list, by, out) {
    var cur = null;
    text.split(/\r?\n/).forEach(function (l) {
      l = l.trim(); var m;
      if (l.indexOf('#EXTINF') === 0) { m = /tvg-id="([^"@]*)/.exec(l); cur = { id: m ? m[1] : '', n: l.slice(l.lastIndexOf('",') + 2).trim(), ref: /http-referrer/i.test(l) }; }
      else if (/^#EXTVLCOPT:http-referrer/i.test(l) && cur) cur.ref = true;
      else if (l && l[0] !== '#' && cur) {
        var c = cur, d = list[c.id], away = /\[Geo-blocked\]/i.test(c.n) && cc !== 'ca', part = /\[Not 24\/7\]/i.test(c.n), size = +(/\((\d+)[pi]\)/.exec(c.n) || [0, 0])[1], name = c.n.replace(/\s*(\(\d+[pi]\)|\[[^\]]*\])/g, '').trim(); cur = null;
        /* left out: unnamed servers at bare addresses, links that need another site's page, places that refuse Canada, and channels the list does not describe */
        if (!name || c.ref || away || /^https?:\/\/(\d+\.){3}\d+/.test(l) || /cammonitorplus|youtube\.com|\.mpd(\?|$)/i.test(l) || c.id && !d || !c.id && !trusted && cc !== 'ca' || /\b(xxx|adult|porn|18\+)/i.test(name)) return;
        var key = name.toLowerCase(), have = by[key]; if (have) { if (have.urls.indexOf(l) < 0) { if (size > have.size) { have.urls.unshift(l); have.size = size; } else have.urls.push(l); } return; }
        var cat = d ? d[1] : ''; have = by[key] = { n: name, cat: cat, cc: cc, g: kind(name, cat), logo: d ? d[2] : '', urls: [l], size: size, part: part, show: trusted }; out.push(have);
      }
    });
  }
  /* the big broadcasters come first, then the country's other channels, then the single-show channels */
  function rank(c) { return /^(cbc|ctv|citynews|cp24|cpac|global news|tva|ici|knowledge|tvo|24 news|92 news|7 news|ary|aaj|abb takk|dunya|express|geo|harpal|hum|samaa|bol|ptv|bbc|itv|channel 4|al jazeera)\b/i.test(c.n) ? 0 : c.show ? 2 : 1; }
  function country(cc) {
    return meta(cc).then(function (d) {
      return Promise.all(d.files.map(function (f) { return file(f).catch(function () { return ''; }); })).then(function (t) {
        var out = [], by = {}; t.forEach(function (x, i) { if (x) tidy(cc, x, d.files[i] !== cc, d.list, by, out); });
        if (!out.length) out = Object.keys(d.list).map(function (id) { var x = d.list[id]; return { n: x[0], cat: x[1], cc: cc, g: kind(x[0], x[1]), logo: x[2], urls: [], off: true }; });
        out.forEach(function (c) { c.url = c.urls[0] || ''; c.sub = NAMES[cc] + ' · ' + c.g + (c.part ? ' · not always on air' : ''); }); return out.sort(function (a, b) { var x = rank(a) - rank(b); return x ? x : a.n.toLowerCase() < b.n.toLowerCase() ? -1 : 1; });
      });
    });
  }
  /* Canada and Pakistan open straight away, sorted by kind too; the other countries load when chosen */
  function open() {
    return Promise.all([country('ca'), country('pk')]).then(function (r) {
      var all = r[0].concat(r[1]), G = [{ n: 'Canada', c: r[0] }, { n: 'Pakistan', c: r[1] }]; KINDS.forEach(function (k) { var c = all.filter(function (x) { return x.g === k[0]; }); if (c.length) G.push({ n: k[0], c: c }); });
      Object.keys(NAMES).slice(2).forEach(function (cc) { G.push({ n: NAMES[cc], c: [], cc: cc }); }); return { all: all, groups: G };
    });
  }

  /* ── backdrops: the place in the channel's name first, then what it shows, then its country ── */
  var PLACE = [[/toronto|cp24|ontario|chch/i, 'n1'], [/vancouver|british|\bbc\b|kamloops|yukon|okanagan/i, 'v5'], [/montr|qu[eé]b|t[eé]l[eé]|canal |savoir|noovo|\bici\b/i, 'v6'], [/calgary|alberta|edmonton|heartland/i, 'v9'], [/ottawa|cpac|assembl|parliament|legislat/i, 'v7'], [/karachi|sindh/i, 'v4'], [/lahore|punjab|city 4/i, 'v1'], [/khyber|kashmir|discover pakistan|pashto|kay2/i, 'v3'], [/dubai/i, 'h7'], [/abu dhabi|quran|makkah|madina|madani|azan|islam|masjid/i, 'vg'], [/new york/i, 'n2'], [/london|bbc|sky /i, 'vh'], [/singapore/i, 'h2']];
  var SHOWS = { sports: 'va vb', auto: 'd4 c1 d3', movies: 'vc vd', music: 've vf', relax: '07 09 s1', kids: 'k2 k1 k4 k3', animation: 'k2 k4', family: 'k3 k1', cooking: 'vj', documentary: '08 05 03 12', science: '12 08', education: '08 12', outdoor: '09 d1 05', travel: 'h3 h4 d5 11', weather: '07 s2 w2', business: 'h2 n3 h8', series: 'vd h5 n3', comedy: 'vf vc', classic: 'vd vc', entertainment: 'vf h1 vc h5', lifestyle: 'h6 h1 h5', culture: 'h3 vf h8' };
  var LAND = { ca: 'v8 n1 v7 v5', pk: 'v1 v3 v2', us: 'n2 03 05', uk: 'vh', 'in': 'vi', ae: 'h7 h8 vg', sa: 'vg 11', qa: 'h8 11', tr: 'vg h3', eg: '11', af: 'v3', au: 's1 s2', nz: '09 07' }, MUSLIM = 'pk ae sa qa tr eg af bd id my';
  function backdrop(c) {
    var i, h = 0, s; for (i = 0; i < c.n.length; i++) h = (h * 31 + c.n.charCodeAt(i)) % 9973; function one(x) { x = x.split(' '); return x[h % x.length]; }
    if (c.cat === 'legislative') return c.cc === 'ca' ? 'v7' : one(LAND[c.cc] || '08'); if (/^(sports|movies|music|kids|animation|cooking|auto)$/.test(c.cat)) return one(SHOWS[c.cat]);
    for (i = 0; i < PLACE.length; i++) if (PLACE[i][0].test(c.n)) return PLACE[i][1];
    if (c.cat === 'religious') { if (/god|jesus|christ|church|catholic|joshua|jeremiah|isaac|salt|grace|gospel|bible|shine star|amazing disc/i.test(c.n)) return 'vk'; return MUSLIM.indexOf(c.cc || '-') >= 0 ? 'vg' : '07'; }
    if (!c.cat || /^(series|entertainment)$/.test(c.cat)) for (i = 0; i < TITLE.length; i++) if (TITLE[i][0].test(c.n)) return one(TITLE[i][1]);
    if (/\bkids\b/i.test(c.n)) return one(SHOWS.kids); s = SHOWS[c.cat] || (c.show && !/news/i.test(c.n) ? SHOWS.entertainment : ''); return one(s || LAND[c.cc] || '08 n3 h8');
  }
  /* themed channels without a category say what they are in their title */
  var TITLE = [[/christmas|holiday|heart(ies|land)/i, 'w1 w3 w2'], [/crime|fbi|ncis|forensic|detective|police|cheaters|mission|walker|matlock|perry mason|murder/i, 'n3 c5 n2'], [/western|rawhide|bonanza|wyatt|earp/i, '03 11'], [/\bcars?\b|gear|monster jam|auto/i, 'd4 c1 d3'], [/sci-?fi|stargate|x-files|outer limits|doctor who|andromeda|space|cityscapes|stargaze/i, '12 08'], [/horror|haunt|ghost|paranormal|unsolved|thriller/i, 'c5 v2'], [/naturescape|nature|river|turtle|hannah|\bdogs?\b|\bpets?\b|tuna|green noise|planet/i, '09 10 07 05'], [/baywatch|surf|bondi|beach|survivor|island/i, 's1 s4 s3'], [/reno|house|home|property|hgtv|fixer|flipper/i, 'h5 h6 h1'], [/stingray|music|radio|mtv|concert|karaoke|hits/i, 've vf'], [/kitchen|cook|chef|dine|food/i, 'vj'], [/ufc|wrestl|fight|sport|darts|poker|snooker|fifa|\bnba|\bnhl|tsn|dazn|cricket/i, 'va vb'], [/movie|cinema|film/i, 'vc vd'], [/romance|love|drama/i, 's2 h4'], [/max & ruby|dora|kids|junior|turtles/i, 'k2 k3'], [/history|warfare|marvels|discovery/i, '08 03']];
  /* for a viewer's own provider, the group and channel names say what it is */
  function guess(c) {
    if (c.cc) return c; var t = c.g + ' ' + c.n, R = [['kids', /kids|cartoon|junior|baby/i], ['sports', /sport|cricket|football|soccer|nhl|nba|hockey|racing|tsn/i], ['movies', /movie|cinema|film|vod/i], ['music', /music|radio|mtv/i], ['religious', /islam|quran|relig|faith|gospel/i], ['documentary', /docu|discovery|nature|history|geographic|science/i], ['cooking', /food|cook/i], ['news', /news/i], ['entertainment', /entertain|drama|series/i]], L = [['pk', /pakistan|\bpk\b|urdu/i], ['ca', /canad|\bca\b/i], ['in', /india|hindi/i], ['uk', /\buk\b|british/i], ['us', /usa|\bus\b|americ/i], ['ae', /arab|uae/i], ['tr', /turk/i]];
    return { n: c.n, cat: (R.filter(function (r) { return r[1].test(t); })[0] || [''])[0], cc: (L.filter(function (r) { return r[1].test(t); })[0] || [''])[0] };
  }
  return { open: open, country: country, art: function (c) { return backdrop(guess(c)); } };
})();
