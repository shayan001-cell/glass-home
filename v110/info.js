/* Weather, news and markets.
   Weather: Open-Meteo (CC BY 4.0), live once a city is set and the page may reach it; sample numbers until then.
   News and markets: a real snapshot from 24 December 2026. On the TV the module's service refreshes the same shapes. */
var Info = (function () {
  'use strict';
  function $(id) { return document.getElementById(id); }
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; }

  var GN = 'Global News', TC = 'TechCrunch', ET = 'Express Tribune', AJ = 'Al Jazeera';
  var NEWS = {
    Canada: [['Ikea Canada says customers impacted by personal data breach', '2026-12-24T16:19:06Z', GN], ['Canadian astronaut Joshua Kutryk begins his 3rd spacewalk', '2026-12-24T16:15:08Z', GN], ['Air Canada plane hits parked Air New Zealand aircraft at Vancouver airport', '2026-12-24T14:01:14Z', GN], ["Canada's housing market under pressure from interest rate hikes in 2027", '2026-12-24T12:48:34Z', GN], ['Health Canada says these peptides sold online may have bacteria, fungus', '2026-12-24T16:21:23Z', GN]],
    World: [['UN fails to pick next secretary-general for the first time since 1961', '2026-12-24T14:21:14Z', GN], ['Russia strikes Ukraine hours before 2-day Christmas ceasefire takes effect', '2026-12-24T13:17:17Z', GN], ['U.S, China extending trade truce for 6 months after Trump meeting with Xi', '2026-12-24T13:33:33Z', GN], ['Saudi forces down missile, drones as Houthis claim hits on energy sites', '2026-12-24T04:36:40Z', AJ], ['3 dead, 3 injured in Texas warehouse collapse, police say', '2026-12-24T15:08:28Z', GN]],
    Tech: [['Tesla delivers its first Cybercab to a private customer', '2026-12-23T19:27:01Z', TC], ['SpaceX recovered Starship and its booster together for the first time', '2026-12-22T20:30:12Z', TC], ['Sale of Meta glasses banned in the Netherlands over privacy concerns', '2026-12-24T12:35:30Z', GN], ['FTC sues Roblox for allegedly deceiving parents about child safety', '2026-12-22T16:36:21Z', TC], ['Uber and WeRide expand self-driving vehicle partnership to London', '2026-12-22T17:21:13Z', TC]],
    AI: [["Sam Altman proposes a new federal agency, says AI safety 'requires the attention of the federal government'", '2026-12-23T22:19:38Z', TC], ['Inside Anthropic, AI agents run the show and humans try to catch up', '2026-12-23T18:51:10Z', TC], ['Cloudflare reports 3,000% jump in cyberattack response calls in December as AI hacking takes off', '2026-12-23T16:43:29Z', TC], ['Palo Alto Networks to acquire Terra Security to tackle AI security threats', '2026-12-23T18:12:10Z', TC], ['Cognition brings its AI coding agent Devin to iPhone and iPad', '2026-12-22T16:41:50Z', TC]],
    Pakistan: [['At least 27 killed, over 50 injured in suicide attack during funeral prayer in Khyber', '2026-12-24T07:05:21+05:00', ET], ["PM Shehbaz calls for national consensus on development agenda, urges nation to follow Quaid's principles", '2026-12-24T13:53:08+05:00', ET], ["Pakistan slams India's 'unwarranted' remarks on strikes against terrorist infrastructure in Afghanistan", '2026-12-24T12:07:41+05:00', ET], ["Naqvi defends JUI-F Haideri's arrest, asserts govt's 'right to act' against road blockades", '2026-12-24T09:20:37+05:00', ET], ['Senate unanimously adopts resolution marking 150th birth anniversary of Quaid-e-Azam', '2026-12-24T10:37:55+05:00', ET]]
  };
  var TABS = ['Top'].concat(Object.keys(NEWS)), tabAt = 0;
  NEWS.Top = [NEWS.World[0], NEWS.Canada[2], NEWS.World[1], NEWS.AI[0], NEWS.Pakistan[0]];
  /* name, value, change today in percent, note */
  var MARKET = { rows: [['Bitcoin', 48178.59, 2.09, 'US dollars, Dec 24, 6:30 am ET'], ['S&P 500', 7430.92, .71, 'Up 1.78% this week'], ['Dow Jones', 50539.15, .86, 'Up 1.95% this week'], ['Nasdaq', 25187.15, .63, 'Up 1.20% this week']],
    items: [['Wall Street ends higher on Christmas Eve on trade optimism, megacap gains', '2026-12-24', 'Reuters'], ['Chipmaker stocks pressured as U.S. tightens controls of exports to China', '2026-12-22T14:18:45Z', GN]] }, btcLive = false;

  /* ── weather data ── */
  var CODES = [[0, 'Clear', 'sun'], [1, 'Mostly clear', 'sun'], [2, 'Partly cloudy', 'part'], [3, 'Overcast', 'cloud'], [45, 'Fog', 'fog'], [48, 'Freezing fog', 'fog'], [51, 'Light drizzle', 'rain'], [53, 'Drizzle', 'rain'], [55, 'Heavy drizzle', 'rain'], [56, 'Freezing drizzle', 'rain'], [57, 'Freezing drizzle', 'rain'], [61, 'Light rain', 'rain'], [63, 'Rain', 'rain'], [65, 'Heavy rain', 'rain'], [66, 'Freezing rain', 'rain'], [67, 'Freezing rain', 'rain'], [71, 'Light snow', 'snow'], [73, 'Snow', 'snow'], [75, 'Heavy snow', 'snow'], [77, 'Snow grains', 'snow'], [80, 'Showers', 'rain'], [81, 'Showers', 'rain'], [82, 'Heavy showers', 'rain'], [85, 'Snow showers', 'snow'], [86, 'Heavy snow showers', 'snow'], [95, 'Thunderstorm', 'storm'], [96, 'Storm with hail', 'storm'], [99, 'Storm with hail', 'storm']];
  function code(c) { for (var i = 0; i < CODES.length; i++) if (CODES[i][0] === c) return CODES[i]; return [c, 'Cloudy', 'cloud']; }
  function hr(h) { return (h % 12 || 12) + (h < 12 ? ' am' : ' pm'); }
  function hm(s) { var h = +s.slice(11, 13); return (h % 12 || 12) + ':' + s.slice(14, 16) + (h < 12 ? ' am' : ' pm'); }
  function sample() {
    var now = new Date(), h0 = now.getHours(), T = [-4, -4, -5, -5, -6, -6, -7, -7, -8, -8, -8, -9, -9, -8, -7, -6, -5, -4, -3, -2, -2, -2, -3, -4], P = [55, 60, 70, 75, 70, 60, 45, 35, 25, 20, 15, 10, 5, 5, 5, 10, 10, 10, 15, 20, 20, 25, 25, 30], D = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], out = [];
    T.forEach(function (t, i) { var h = (h0 + i) % 24, day = h > 7 && h < 17; out.push({ h: h, t: t, pop: P[i], code: P[i] > 40 ? 71 : P[i] > 18 ? 3 : i > 11 ? 1 : 2, day: day }); });
    return { city: HOME.name, live: false, cur: { t: -4, feels: -11, code: 71, day: h0 > 7 && h0 < 17, hum: 82, wind: 22, gust: 38, dir: 310, press: 1009, vis: 6, uv: 1 }, hours: out, rise: '2026-12-24T07:49', set: '2026-12-24T16:45', time: h0 + now.getMinutes() / 60,
      days: [[71, -2, -9, 75], [2, -1, -8, 15], [3, 1, -5, 25], [73, 0, -6, 80], [85, -3, -11, 60], [0, -6, -14, 5], [1, -4, -12, 10]].map(function (d, i) { return { d: i ? D[(now.getDay() + i) % 7] : 'Today', code: d[0], hi: d[1], lo: d[2], pop: d[3] }; }) };
  }
  function shape(j, city) {
    var c = j.current, H = j.hourly, D = j.daily, s = 0, hours = [], names = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    while (s < H.time.length - 1 && H.time[s + 1] <= c.time) s++;
    for (var i = s; i < s + 24 && i < H.time.length; i++) hours.push({ h: +H.time[i].slice(11, 13), t: Math.round(H.temperature_2m[i]), pop: H.precipitation_probability[i] || 0, code: H.weather_code[i], day: !!H.is_day[i] });
    return { city: city, live: true, hours: hours, rise: D.sunrise[0], set: D.sunset[0], time: +c.time.slice(11, 13) + c.time.slice(14, 16) / 60,
      cur: { t: Math.round(c.temperature_2m), feels: Math.round(c.apparent_temperature), code: c.weather_code, day: !!c.is_day, hum: Math.round(c.relative_humidity_2m), wind: Math.round(c.wind_speed_10m), gust: Math.round(c.wind_gusts_10m), dir: c.wind_direction_10m, press: Math.round(c.pressure_msl), vis: Math.round(H.visibility[s] / 1000), uv: Math.round(H.uv_index[s]) },
      days: D.time.map(function (t, i) { var p = t.split('-'); return { d: i ? names[new Date(+p[0], p[1] - 1, +p[2]).getDay()] : 'Today', code: D.weather_code[i], hi: Math.round(D.temperature_2m_max[i]), lo: Math.round(D.temperature_2m_min[i]), pop: D.precipitation_probability_max[i] || 0 }; }) };
  }
  var HOME = { name: 'Set your city', lat: 0, lon: 0, tz: 'UTC', cc: '', unset: true }, W = sample(), place = null; try { place = JSON.parse(localStorage.getItem('tvCity') || 'null'); } catch (e) {} if (!place) place = HOME;
  function get(u) { return fetch(u).then(function (r) { if (!r.ok) throw new Error('http'); return r.json(); }); }
  function load() {
    return get('https://api.open-meteo.com/v1/forecast?latitude=' + place.lat + '&longitude=' + place.lon + '&timezone=auto&forecast_days=7&current=temperature_2m,apparent_temperature,weather_code,is_day,relative_humidity_2m,wind_speed_10m,wind_gusts_10m,wind_direction_10m,pressure_msl&hourly=temperature_2m,precipitation_probability,weather_code,is_day,visibility,uv_index&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset')
      .then(function (j) { W = shape(j, place.name); if (j.timezone && !place.tz) place.tz = j.timezone; render(); onchange.forEach(function (f) { f(); }); });
  }
  function setCity(name) {
    return get('https://geocoding-api.open-meteo.com/v1/search?count=20&name=' + encodeURIComponent(name.split(',')[0].trim())).then(function (j) {
      /* many towns share a name: "Paris, Texas" picks by region, otherwise the same country as now comes first */
      var L = j.results || [], q = (name.split(',')[1] || '').trim().toLowerCase(), hit = q ? L.filter(function (x) { return [x.admin1, x.country, x.country_code].some(function (v) { return v && v.toLowerCase().indexOf(q) === 0; }); }) : L.filter(function (x) { return x.country_code === place.cc; }), r = hit[0] || (q ? null : L[0]); if (!r) throw new Error('none');
      place = { name: r.name, lat: r.latitude, lon: r.longitude, tz: r.timezone, cc: r.country_code }; try { localStorage.setItem('tvCity', JSON.stringify(place)); } catch (e) {} W.city = place.name; W.live = false; render(); onchange.forEach(function (f) { f(); }); return load();
    });
  }

  function iconEl(cd, day) { var k = code(cd)[2], im = new Image(); if (!day) k = k === 'sun' ? 'moon' : k === 'part' ? 'partn' : k; im.src = WICON[k]; im.alt = ''; return im; }

  /* colour of a temperature, cold blue to hot red */
  var HEAT = [[-20, 92, 120, 255], [-8, 84, 178, 255], [2, 100, 214, 236], [10, 118, 222, 150], [18, 240, 214, 84], [26, 255, 159, 10], [36, 255, 69, 58]];
  function heat(t) { var i = 1; while (i < HEAT.length - 1 && t > HEAT[i][0]) i++; var a = HEAT[i - 1], b = HEAT[i], f = Math.max(0, Math.min(1, (t - a[0]) / (b[0] - a[0]))); return 'rgb(' + [1, 2, 3].map(function (k) { return Math.round(a[k] + (b[k] - a[k]) * f); }).join(',') + ')'; }

  /* the temperature line under the hourly columns */
  function curve(cv, list) {
    var c = cv.getContext('2d'), w = cv.width, h = cv.height, n = list.length, lo = 99, hi = -99, i; c.clearRect(0, 0, w, h);
    list.forEach(function (o) { lo = Math.min(lo, o.t); hi = Math.max(hi, o.t); });
    var gap = w / n, top = 82, bot = h - 40, X = function (i) { return gap * (i + 1); }, Y = function (t) { return bot - (t - lo) / Math.max(1, hi - lo) * (bot - top); }, g = c.createLinearGradient(0, bot, 0, top), f = c.createLinearGradient(0, top, 0, h);
    function trace() { c.moveTo(X(0), Y(list[0].t)); for (var k = 1; k < n; k++) { var mx = (X(k - 1) + X(k)) / 2; c.bezierCurveTo(mx, Y(list[k - 1].t), mx, Y(list[k].t), X(k), Y(list[k].t)); } }
    f.addColorStop(0, 'rgba(255,255,255,.28)'); f.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = f; c.beginPath(); trace(); c.lineTo(X(n - 1), h); c.lineTo(X(0), h); c.fill();
    g.addColorStop(0, heat(lo)); g.addColorStop(1, heat(hi)); c.strokeStyle = g; c.lineWidth = 9; c.lineJoin = c.lineCap = 'round'; c.beginPath(); trace(); c.stroke(); c.textAlign = 'center';
    for (i = 0; i < n; i += 2) { c.fillStyle = '#fff'; c.beginPath(); c.arc(X(i), Y(list[i].t), 9, 0, 7); c.fill(); c.font = '600 39px Inter, sans-serif'; c.fillText(list[i].t + '°', X(i) + 5, Y(list[i].t) - 26); }
  }

  /* ── drawing everything ── */
  function pct(v) { return (v >= 0 ? '+' : '−') + Math.abs(v).toFixed(2) + '%'; }
  /* stock levels are a dated snapshot: once that day has passed, show the date instead of a daily change */
  function old(i) { return i > 0 && Date.now() > Date.parse('2026-12-26T05:00:00Z') || !i && !btcLive && Date.now() > Date.parse('2026-12-26T05:00:00Z'); }
  function pillOf(m, i) { return old(i) ? el('em', 'pill was', 'Dec 24') : pill(m[2]); }
  function pill(v) { return el('em', 'pill' + (v < 0 ? ' dn' : ''), pct(v)); }
  function item(box, parts) { var d = el('div'); parts.forEach(function (p) { d.appendChild(p); }); box.appendChild(d); return d; }
  /* small dials for the detail tiles */
  function dial(kind, f, a) {
    var cv = document.createElement('canvas'), c = cv.getContext('2d'), k, A = Math.PI * .75, S = Math.PI * 1.5; cv.width = cv.height = 256; c.lineCap = 'round';
    if (kind === 'wind') {
      for (k = 0; k < 60; k++) { var q = k * Math.PI / 30, r = k % 15 ? 104 : 96; c.strokeStyle = 'rgba(255,255,255,' + (k % 15 ? .32 : .9) + ')'; c.lineWidth = 3; c.beginPath(); c.moveTo(128 + Math.sin(q) * r, 128 - Math.cos(q) * r); c.lineTo(128 + Math.sin(q) * 116, 128 - Math.cos(q) * 116); c.stroke(); }
      c.fillStyle = 'rgba(255,255,255,.85)'; c.font = '600 28px Inter, sans-serif'; c.textAlign = 'center'; [['N', 128, 66], ['E', 200, 138], ['S', 128, 210], ['W', 56, 138]].forEach(function (t) { c.fillText(t[0], t[1], t[2]); });
      c.translate(128, 128); c.rotate((f + 180) * Math.PI / 180); c.strokeStyle = c.fillStyle = '#fff'; c.lineWidth = 7; c.beginPath(); c.moveTo(0, 74); c.lineTo(0, -58); c.stroke(); c.beginPath(); c.moveTo(0, -88); c.lineTo(-17, -52); c.lineTo(17, -52); c.fill(); return cv;
    }
    if (kind === 'sun') {
      c.lineWidth = 8; c.strokeStyle = 'rgba(255,255,255,.28)'; c.beginPath(); c.arc(128, 168, 106, Math.PI, 0); c.stroke(); c.lineWidth = 3; c.beginPath(); c.moveTo(6, 168); c.lineTo(250, 168); c.stroke();
      if (f > 0) { c.lineWidth = 8; c.strokeStyle = '#ffd60a'; c.beginPath(); c.arc(128, 168, 106, Math.PI, Math.PI * (1 + Math.min(1, f))); c.stroke(); } if (f > 0 && f < 1) { c.fillStyle = '#fff'; c.beginPath(); c.arc(128 - Math.cos(Math.PI * f) * 106, 168 - Math.sin(Math.PI * f) * 106, 16, 0, 7); c.fill(); } return cv;
    }
    f = Math.max(0, Math.min(1, f)); c.lineWidth = 18; c.strokeStyle = 'rgba(255,255,255,.2)'; c.beginPath(); c.arc(128, 136, 100, A, A + S); c.stroke();
    var g = c.createLinearGradient(28, 0, 228, 0); a.forEach(function (x, i) { g.addColorStop(i / (a.length - 1), x); }); c.strokeStyle = g; c.beginPath(); c.arc(128, 136, 100, A, A + S * (kind === 'full' ? 1 : f)); c.stroke();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(128 + Math.cos(A + S * f) * 100, 136 + Math.sin(A + S * f) * 100, 17, 0, 7); c.fill(); return cv;
  }
  var onchange = [];
  function render() {
    var c = W.cur, k = code(c.code), d = W.days[0], b, hl = 'H:' + d.hi + '°\u2002L:' + d.lo + '°';
    b = $('wP'); b.textContent = W.city; if (!W.live) b.appendChild(el('small', '', 'Sample')); $('wT').textContent = c.t + '°';
    b = $('wC'); b.textContent = k[1]; b.appendChild(el('span', '', hl)); b.appendChild(el('span', '', 'Feels ' + c.feels + '°')); b = $('wI'); b.textContent = ''; b.appendChild(iconEl(c.code, c.day));
    b = $('wH'); b.textContent = ''; W.hours.slice(0, 7).forEach(function (o, i) { item(b, [el('i', '', i ? hr(o.h) : 'Now'), iconEl(o.code, o.day), el('b', '', o.t + '°')]); });
    b = $('wS'); b.textContent = ''; [['Wind', c.wind, 'km/h'], ['Humidity', c.hum, '%'], [c.t < 1 ? 'Snow' : 'Rain', W.hours[0].pop, '%'], ['UV index', c.uv, '']].forEach(function (s) { var v = el('b', '', s[1]); v.appendChild(el('small', '', s[2])); item(b, [el('i', '', s[0]), v]).className = ''; });
    /* full forecast */
    $('fP').textContent = W.city; $('fT').textContent = c.t + '°'; b = $('fC'); b.textContent = k[1]; b.appendChild(el('span', '', hl + '\u2002Feels like ' + c.feels + '°')); b = $('fI'); b.textContent = ''; b.appendChild(iconEl(c.code, c.day));
    b = $('fH'); b.textContent = ''; W.hours.forEach(function (o, i) { if (i % 2) return; item(b, [el('i', '', i ? hr(o.h) : 'Now'), iconEl(o.code, o.day), el('u', '', o.pop >= 20 ? o.pop + '%' : '')]); });
    $('fN').textContent = W.live ? 'Weather by Open-Meteo' : place.unset ? 'Type your city for live weather and prayer times.' : TV.on ? 'Live weather can\'t load right now.' : 'Sample weather. Live weather loads in the downloaded file.'; curve($('fL'), W.hours);
    var lo = 99, hi = -99, box = $('fD'); box.textContent = ''; W.days.forEach(function (x) { lo = Math.min(lo, x.lo); hi = Math.max(hi, x.hi); });
    var P = function (t) { return Math.max(0, Math.min(100, (t - lo) / Math.max(1, hi - lo) * 100)); };
    W.days.forEach(function (x, i) { var bar = el('div', 'range'), f = el('span'); f.style.left = P(x.lo) + '%'; f.style.right = 100 - P(x.hi) + '%'; f.style.background = 'linear-gradient(90deg,' + heat(x.lo) + ',' + heat(x.hi) + ')'; bar.appendChild(f); if (!i) { var m = el('em'); m.style.left = P(c.t) + '%'; bar.appendChild(m); } item(box, [el('b', '', x.d), iconEl(x.code, true), el('i', '', x.pop >= 20 ? x.pop + '%' : ''), el('u', 'lo', x.lo + '°'), bar, el('u', '', x.hi + '°')]).className = 'day'; });
    var a = +W.rise.slice(11, 13) + W.rise.slice(14, 16) / 60, z = +W.set.slice(11, 13) + W.set.slice(14, 16) / 60, down = W.time > z, uv = c.uv < 3 ? 'Low' : c.uv < 6 ? 'Moderate' : c.uv < 8 ? 'High' : 'Very high';
    box = $('fS'); box.textContent = '';
    [['Wind', c.wind, 'km/h', 'From the ' + compass(c.dir) + ', gusts ' + c.gust, dial('wind', c.dir)], [down ? 'Sunrise' : W.time < a ? 'Sunrise' : 'Sunset', hm(down || W.time < a ? W.rise : W.set), '', down || W.time < a ? 'Sunset ' + hm(W.set) : 'Sunrise ' + hm(W.rise), dial('sun', down ? 0 : (W.time - a) / (z - a))], ['UV index', c.uv, '', uv, dial('full', c.uv / 11, ['#34c759', '#ffd60a', '#ff9f0a', '#ff375f', '#bf5af2'])],
      ['Humidity', c.hum, '%', c.hum > 70 ? 'Damp air' : c.hum < 35 ? 'Dry air' : 'Comfortable', dial('part', c.hum / 100, ['#64d2ff', '#0a84ff'])], ['Visibility', c.vis, 'km', c.vis < 2 ? 'Poor' : c.vis < 10 ? 'Fair' : 'Clear', dial('part', c.vis / 20, ['#d6e4ff', '#ffffff'])], ['Pressure', c.press, 'hPa', c.press > 1020 ? 'High' : c.press < 1005 ? 'Low' : 'Average', dial('part', (c.press - 970) / 80, ['#c9b6ff', '#ffffff'])]
    ].forEach(function (s, i) { var v = el('b', '', s[1]); if (s[2]) v.appendChild(el('small', '', s[2])); var e = item(box, [el('i', '', s[0]), v, el('span', '', s[3]), s[4]]); e.className = 'glass box stat'; e.style.left = 80 + i % 3 * 396 + 'px'; e.style.top = (i > 2 ? 852 : 666) + 'px'; });
    if (window.Glass) Glass.add();
  }
  function compass(d) { return ['north', 'northeast', 'east', 'southeast', 'south', 'southwest', 'west', 'northwest'][Math.round(d / 45) % 8]; }
  function clock(iso) { if (iso.length === 10) return ''; var d = new Date(iso), h = d.getHours(); return (h % 12 || 12) + ':' + ('0' + d.getMinutes()).slice(-2) + (h < 12 ? ' am' : ' pm'); }
  function when(iso) { var p = iso.slice(0, 10).split('-'), d = iso.length === 10 ? new Date(+p[0], p[1] - 1, +p[2]) : new Date(iso), t = clock(iso); return d.toLocaleDateString('en-CA', { month: 'short', day: 'numeric' }) + (t ? ', ' + t : ''); }
  function story(n) { var s = el('div', 'story'); s.appendChild(el('b', '', n[0])); s.appendChild(el('i', '', n[2] + '  ·  ' + when(n[1]))); return s; }
  function money(v) { var p = v.toFixed(v >= 10000 ? 0 : 2).split('.'); return p[0].replace(/\B(?=(\d{3})+$)/g, ',') + (p[1] ? '.' + p[1] : ''); }
  function renderMarket() {
    var M = $('mI'), B = $('nM'); M.textContent = B.textContent = '';
    MARKET.rows.forEach(function (m, i) {
      var a = el('span', '', m[0].replace(' Jones', '')), n = el('div'), nb = el('b', '', m[0]), v = (i ? '' : '$') + money(m[1]);
      if (!i) { a.insertBefore(el('span', 'coin', '₿'), a.firstChild); nb.insertBefore(el('span', 'coin', '₿'), nb.firstChild); }
      item(M, [a, el('b', '', v), pillOf(m, i)]).className = 'q';
      n.appendChild(nb); n.appendChild(el('i', '', m[3])); item(B, [n, el('u', '', v), pillOf(m, i)]).className = 'stock';
    });
    $('nS').textContent = (fresh ? 'Stock numbers saved on December 24, 2026.' : 'News and stock numbers saved on December 24, 2026.') + (btcLive ? ' Bitcoin is live, powered by CoinGecko.' : ' Bitcoin price from Fortune.');
  }
  function btc() {
    return get('https://api.coingecko.com/api/v3/simple/price?ids=bitcoin&vs_currencies=usd&include_24hr_change=true').then(function (j) {
      var b = j.bitcoin; if (!b || !(b.usd > 0)) return; btcLive = true; MARKET.rows[0] = ['Bitcoin', b.usd, b.usd_24h_change || 0, 'US dollars, live, last 24 hours']; renderMarket();
    }).catch(function () {});
  }
  function tabs(box, on, click) { [].slice.call(box.querySelectorAll('b')).forEach(function (b) { box.removeChild(b); }); TABS.forEach(function (t, i) { var b = el('b', i === on ? 'on' : '', t); if (click) b.onclick = function (e) { e.stopPropagation(); click(i); }; box.appendChild(b); }); }
  function tab(i) { tabAt = (i + TABS.length) % TABS.length; tabs($('nT2'), tabAt, tab); var A = $('nA'); A.textContent = ''; NEWS[TABS[tabAt]].forEach(function (n) { A.appendChild(story(n)); }); }
  function renderNews() { var C = $('nB'); C.textContent = ''; MARKET.items.forEach(function (n) { C.appendChild(story(n)); }); renderMarket(); tab(0); }
  var ni = -1, KEYS = TABS.slice(1); function flip() {
    ni++; var k = KEYS[ni % KEYS.length], n = NEWS[k][Math.floor(ni / KEYS.length) % NEWS[k].length], L = [$('nT'), $('nW')]; L.forEach(function (e) { e.classList.add('out'); });
    setTimeout(function () { var B = $('nTabs'); B.textContent = ''; KEYS.forEach(function (t) { B.appendChild(el('b', t === k ? 'on' : '', t)); }); L[0].textContent = n[0]; L[1].textContent = n[2] + '  ·  ' + when(n[1]); L.forEach(function (e) { e.classList.remove('out'); }); var p = $('nP').firstChild; p.className = ''; p.offsetWidth; p.className = 'go'; }, 350);
  }
  $('cityForm').addEventListener('submit', function (e) {
    e.preventDefault(); var i = $('city'), v = i.value.trim(); if (!v) return; $('fN').textContent = 'Looking up ' + v + '…';
    setCity(v).then(function () { i.value = ''; i.blur(); }, function (x) { $('fN').textContent = x.message === 'none' ? 'No city found with that name. Check the spelling.' : TV.on ? 'Live weather can\'t load right now. Check the TV\'s internet and try again.' : 'Live weather can\'t load here. Try the downloaded file, opened in Chrome.'; });
  });
  /* on the TV the helper brings fresh headlines; a topic keeps its last ones if its feed is down */
  var fresh = 0;
  function pull() {
    if (!TV.on) return; TV.ask('/news').then(function (n) { var k = Object.keys(n).filter(function (x) { return NEWS[x] && n[x].length; }); if (!k.length) return; k.forEach(function (x) { NEWS[x] = n[x]; }); fresh = Date.now(); NEWS.Top = ['World', 'Canada', 'Tech', 'AI', 'Pakistan'].map(function (x) { return NEWS[x][0]; }); renderMarket(); tab(tabAt); }).catch(function () {});
  }
  function start() { render(); renderNews(); flip(); pull(); setInterval(pull, 900000); setInterval(flip, 8000); btc(); setInterval(btc, 120000); if (!place.unset) load().catch(function () {}); setInterval(function () { if (!place.unset) load().catch(function () {}); }, 900000); }
  return { onchange: function (f) { onchange.push(f); }, place: function () { return place || HOME; }, kind: function (c) { return code(c)[2]; }, start: start, redraw: render, tab: function (d) { tab(tabAt + d); }, openTab: function () { tab(1 + Math.max(0, ni) % KEYS.length); }, summary: function () { return W.city + ': ' + code(W.cur.code)[1].toLowerCase() + ', ' + W.cur.t + '°, feels like ' + W.cur.feels + '°.'; }, setCity: setCity, data: function () { return W; } };
})();
