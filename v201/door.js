// Front door: the live doorbell on the TV, and before that a check of whether this screen can play the kind of live video a doorbell sends
// (WebRTC with H.264). The check uses a made-up picture, contacts nobody and needs no sign-in.
var Door = (function () {
  'use strict';
  var PC = window.RTCPeerConnection || window.webkitRTCPeerConnection, run = 0;
  // A made-up doorbell's offer: one H.264 Constrained Baseline picture, sent only.
  var FP = 'AB:CD:EF:01:23:45:67:89:AB:CD:EF:01:23:45:67:89:AB:CD:EF:01:23:45:67:89:AB:CD:EF:01:23:45:67:89';
  var OFFER = ['v=0', 'o=- 1 1 IN IP4 127.0.0.1', 's=-', 't=0 0', 'a=group:BUNDLE video', 'm=video 9 UDP/TLS/RTP/SAVPF 96', 'c=IN IP4 0.0.0.0', 'a=rtcp:9 IN IP4 0.0.0.0',
    'a=ice-ufrag:test', 'a=ice-pwd:testtesttesttesttesttest', 'a=fingerprint:sha-256 ' + FP, 'a=setup:actpass', 'a=mid:video', 'a=sendonly', 'a=rtcp-mux', 'a=rtpmap:96 H264/90000',
    'a=rtcp-fb:96 nack pli', 'a=fmtp:96 level-asymmetry-allowed=1;packetization-mode=1;profile-level-id=42e01f', 'a=ssrc:1001 cname:door', 'a=ssrc:1001 msid:door door0', ''].join('\r\n');

  function shut(p) { try { if (p) p.close(); } catch (e) {} }

  // yes(true) when the screen agrees to receive H.264
  function agrees(yes) {
    var p, over = false; function end(v) { if (!over) { over = true; shut(p); yes(v); } }
    setTimeout(function () { end(false); }, 5000);
    try {
      p = new PC({ iceServers: [] });
      p.setRemoteDescription({ type: 'offer', sdp: OFFER }).then(function () { return p.createAnswer(); }).then(function (a) {
        var m = /m=video (\d+)/.exec(a.sdp); end(!!m && m[1] !== '0' && /a=rtpmap:\d+ H264/i.test(a.sdp));
      }).catch(function () { end(false); });
    } catch (e) { end(false); }
  }

  // Sends a drawn picture from the page to itself; yes(codec) once it plays, or yes('') if it does not
  function plays(video, yes) {
    var a, b, cv = document.createElement('canvas'), g = cv.getContext('2d'), n = 0, over = false, t, s, codec = '';
    function end(v) { if (over) return; over = true; clearInterval(t); shut(a); shut(b); video.srcObject = null; yes(v); }
    cv.width = 640; cv.height = 360;
    t = setInterval(function () {
      g.fillStyle = 'hsl(' + n * 4 % 360 + ',70%,45%)'; g.fillRect(0, 0, 640, 360); g.fillStyle = '#fff'; g.fillRect(n * 8 % 600, 150, 40, 60);
      if (++n > 200) end(''); else if (video.videoWidth && video.currentTime > .6) end(codec || 'video');
    }, 50);
    try {
      s = cv.captureStream(20); a = new PC({ iceServers: [] }); b = new PC({ iceServers: [] });
      a.onicecandidate = function (e) { if (e.candidate) b.addIceCandidate(e.candidate).catch(function () {}); };
      b.onicecandidate = function (e) { if (e.candidate) a.addIceCandidate(e.candidate).catch(function () {}); };
      var show = function (st) { video.srcObject = st; var q = video.play(); if (q && q.catch) q.catch(function () {}); };
      if ('ontrack' in b) b.ontrack = function (e) { show(e.streams[0]); }; else b.onaddstream = function (e) { show(e.stream); };
      if (a.addTrack) a.addTrack(s.getVideoTracks()[0], s); else a.addStream(s);
      a.createOffer().then(function (o) { return a.setLocalDescription(o); }).then(function () { return b.setRemoteDescription(a.localDescription); })
        .then(function () { return b.createAnswer(); }).then(function (o) { return b.setLocalDescription(o); }).then(function () {
          var l = b.localDescription.sdp, pt = (/m=video \d+ \S+ (\d+)/.exec(l) || [])[1]; codec = (new RegExp('a=rtpmap:' + pt + ' (\\w+)').exec(l) || [])[1] || ''; return a.setRemoteDescription(b.localDescription);
        }).catch(function () { end(''); });
    } catch (e) { end(''); }
  }

  // say(line) is called with progress, then with the result
  function check(video, say) {
    var me = ++run; function tell(s, r) { if (me === run) say(s, r); }
    if (!PC || !window.WebSocket) return tell('Result C: this screen has no live video support.', 'C');
    tell('Checking whether this screen can play doorbell video…');
    agrees(function (h) {
      if (me !== run) return;
      plays(video, function (c) {
        if (h && c) tell('Result A: this screen can play doorbell video.', 'A');
        else if (h) tell('Result B: doorbell video should work, but the test picture did not play.', 'B');
        else tell('Result C: this screen does not accept doorbell video' + (c ? ' (it played ' + c + ')' : '') + '.', 'C');
      });
    });
  }

  /* ── the real doorbell, on the TV only: service.js signs in, this page plays the picture ── */
  function $(id) { return document.getElementById(id); }
  var WHY = {
    auth: 'That login was not accepted. Check the email and password.', verify: 'The service wants an extra check, such as a code, that the TV can\'t do yet.', busy: 'The doorbell service is busy. Try again in a minute.',
    strong: 'This login can control your alarm or locks, so it was not saved. Use a camera-only login.', unsure: 'I couldn\'t confirm that this login is camera-only, so it was not saved.', nocam: 'This login can\'t see a camera. Give it access to the doorbell first.',
    novideo: 'The doorbell gave no live picture. Check that it plays on the Telus website.', changed: 'The doorbell service has changed, so this needs an update.', strange: 'The doorbell service sent an unexpected address, so I stopped.', net: 'No answer from the doorbell service. Check the TV\'s internet.', none: ''
  };
  var KINDS = ['telus', 'alarm'], kind = 0, fi = 2, pane = '', pc = null, ws = null, timers = [], reason = '';
  function say(t) { $('doorSay').textContent = t; } function msg(t) { $('doMsg').textContent = t; }
  function later(f, ms) { timers.push(setTimeout(f, ms)); }
  function hang() { timers.forEach(clearTimeout); timers = []; shut(pc); pc = null; if (ws) { ws.onmessage = ws.onclose = ws.onerror = ws.onopen = null; try { ws.close(); } catch (e) {} ws = null; } var v = $('doorVid'); v.srcObject = null; v.classList.remove('live'); }
  function look(p) { pane = p; $('doorCard').style.display = p === 'setup' ? 'block' : 'none'; $('door').classList.toggle('signin', p === 'setup'); $('door').classList.toggle('real', p === 'live' || p === 'wait'); if (p !== 'setup' && document.activeElement && document.activeElement.blur) document.activeElement.blur(); }

  function fields() { return [$('do-telus'), $('do-alarm'), $('doUser'), $('doPass'), $('doGo')]; }
  function focus() { var f = fields(); f.forEach(function (e, i) { e.classList.toggle('f', i === fi); }); KINDS.forEach(function (k, i) { $('do-' + k).classList.toggle('on', i === kind); }); if (f[fi].tagName === 'INPUT') f[fi].focus(); else if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); }
  function setup(t) { hang(); look('setup'); fi = 2; msg(t || ''); focus(); }
  function submit() {
    var u = $('doUser').value.trim(), p = $('doPass').value, me = ++run; if (!u || !p) return msg('Type the email and password first.');
    msg('Signing in and checking what this login can do…');
    TV.door('login', { kind: KINDS[kind], user: u, pass: p }).then(function (r) { if (me !== run) return; if (!r.ok) return msg(WHY[r.why] || WHY.changed); $('doPass').value = ''; call(); }, function () { if (me === run) msg('The TV helper isn\'t running. Reopen this from TizenBrew.'); });
  }

  // Some screens refuse the picture only because of its profile label; this names the most widely accepted one
  function soften(sdp) { return sdp.replace(/profile-level-id=[0-9a-f]{6}/gi, 'profile-level-id=42e01f'); }
  function peer(w, got) {
    var p = new PC({ iceServers: w.ice || [] }), v = $('doorVid');
    function show(st) { v.srcObject = st; v.muted = true; var q = v.play(); if (q && q.catch) q.catch(function () {}); }
    if ('ontrack' in p) p.ontrack = function (e) { if (e.track.kind === 'video' || !v.srcObject) show(e.streams[0] || new MediaStream([e.track])); }; else p.onaddstream = function (e) { show(e.stream); };
    p.oniceconnectionstatechange = function () { if (p === pc && p.iceConnectionState === 'failed') got('failed'); };
    return p;
  }
  // take(offer) answers a doorbell's offer; ice(candidate) may come before it
  function talk(w, got, send) {
    var ready = false, queue = [];
    function add(c) { if (c && c.candidate) pc.addIceCandidate(new RTCIceCandidate({ candidate: c.candidate, sdpMid: c.sdpMid, sdpMLineIndex: c.sdpMLineIndex || 0 })).catch(function () {}); }
    function take(sdp, soft) {
      var p = pc; sdp = sdp.replace(/a=extmap-allow-mixed\r?\n/g, ''); /* a line older browsers stop at */
      p.setRemoteDescription({ type: 'offer', sdp: soft ? soften(sdp) : sdp }).then(function () { return p.createAnswer(); }).then(function (a) {
        if (p !== pc) return;
        if (/m=video 0 /.test(a.sdp)) { if (soft) return got('refused'); var cb = p.onicecandidate; shut(p); pc = peer(w, got); pc.onicecandidate = cb; return take(sdp, true); }
        ready = true; queue.forEach(add); queue = []; return p.setLocalDescription(a).then(function () { if (p === pc) send(p); });
      }).catch(function () { if (p === pc) got('refused'); });
    }
    return { take: take, ice: function (c) { if (ready) add(c); else queue.push(c); } };
  }
  function direct(w, got) {
    var from, t = talk(w, got, function (p) {
      var sent = false; function go() { if (sent || p !== pc) return; sent = true; ws.send(JSON.stringify({ to: from, sdp: { type: p.localDescription.type, sdp: p.localDescription.sdp } })); }
      if (p.iceGatheringState === 'complete') go(); else { p.onicegatheringstatechange = function () { if (p.iceGatheringState === 'complete') go(); }; later(go, 5000); }
    });
    ws = new WebSocket(w.url + '/' + w.token); ws.onopen = function () { ws.send('HELLO 2.0.1'); };
    ws.onmessage = function (m) {
      var d = String(m.data); if (d.indexOf('HELLO') === 0) return ws.send('START_SESSION ' + w.cam); if (d[0] !== '{') return; try { d = JSON.parse(d); } catch (e) { return; }
      if (d.sdp && d.sdp.type === 'offer') { from = d.from; t.take(d.sdp.sdp); } if (d.ice) t.ice(d.ice);
    };
  }
  function janus(w, got) {
    var ses = 0, han = 0, made = false, t;
    function send(o) { if (!ws || ws.readyState !== 1) return; o.transaction = Math.random().toString(36).slice(2); o.token = w.token; if (ses) o.session_id = ses; if (han) o.handle_id = han; ws.send(JSON.stringify(o)); }
    t = talk(w, got, function (p) { send({ janus: 'message', body: { request: 'start' }, jsep: { type: p.localDescription.type, sdp: p.localDescription.sdp } }); });
    pc.onicecandidate = function (e) { if (e.candidate && han) send({ janus: 'trickle', candidate: e.candidate }); };
    ws = new WebSocket(w.url, ['janus-protocol']); ws.onopen = function () { send({ janus: 'create' }); };
    ws.onmessage = function (m) {
      var d, x; try { d = JSON.parse(m.data); } catch (e) { return; } x = d.plugindata && d.plugindata.data || {};
      if (d.janus === 'success' && !ses) { ses = d.data.id; (function beat() { later(function () { send({ janus: 'keepalive' }); beat(); }, 25000); })(); return send({ janus: 'attach', plugin: 'janus.plugin.streaming' }); }
      if (d.janus === 'success' && !han) { han = d.data.id; return send({ janus: 'message', body: { request: 'create', type: 'rtp', media_uri: w.media, name: String(w.token || 'stream').split(',')[0] + '_Live', is_private: true, streaming_type: 'Live', video: true, videoport: 0, videopt: 126, videortpmap: 'H264/90000', timeout_seconds: 180, max_timeout_seconds: 900 } }); }
      if (d.janus === 'success' && !made && (x.stream && x.stream.id || x.id)) { made = true; return send({ janus: 'message', body: { request: 'watch', id: x.stream && x.stream.id || x.id, token: w.token, audio: true, video: true } }); }
      if (d.jsep) return t.take(d.jsep.sdp); if (d.candidate) return t.ice(d.candidate);
      if (d.janus === 'error' || d.janus === 'hangup' || d.janus === 'detached' || x.error) got('failed');
    };
  }
  // Tries each way the service offers until a picture moves
  function connect(ways, i, me) {
    hang(); if (i >= ways.length) return lost('No picture arrived (' + reason + '). Press OK to try again.');
    var v = $('doorVid'), done = false, from;
    function got(e) { if (done || me !== run) return; done = true; if (e) { reason = e; connect(ways, i + 1, me); } }
    pc = peer(ways[i], got);
    try { (ways[i].way === 'janus' ? janus : direct)(ways[i], got); } catch (e) { return got('failed'); }
    ws.onerror = ws.onclose = function () { got('closed'); };
    (function watch() { later(function () {
      if (me !== run) return; if (v.videoWidth && v.currentTime > 0) { from = v.currentTime; got(''); pane = 'live'; v.classList.add('live'); v.muted = false; if (v.paused) { v.muted = true; v.play().catch(function () {}); } say('Live. Press Back to leave.'); return still(from, 0); }
      watch();
    }, 250); })();
    function still(t, n) { later(function () { if (me !== run) return; if (v.currentTime !== t) return still(v.currentTime, 0); if (n > 4) return lost('The live view ended. Press OK to see it again.'); still(t, n + 1); }, 2000); }
    later(function () { got('slow'); }, 18000);
  }
  function lost(t) { hang(); look('wait'); pane = 'lost'; say(t); }
  function call() {
    var me = ++run; hang(); look('wait'); say('Calling your doorbell…');
    TV.door('live').then(function (r) {
      if (me !== run) return; if (r.ok) { $('doorName').textContent = r.name; return connect(r.ways, 0, me); }
      if (['none', 'auth', 'strong'].indexOf(r.why) >= 0) return setup(WHY[r.why]); lost((WHY[r.why] || WHY.changed) + ' Press OK to try again.');
    }, function () { if (me === run) lost('The TV helper isn\'t running. Reopen this from TizenBrew.'); });
  }
  function test() { look('test'); check($('doorVid'), function (s, r) { say(s + (r && TV.on ? ' Press OK to sign in.' : '')); $('doorVid').classList.toggle('on', !r); }); }

  function open() {
    if (!TV.on) return test(); var me = ++run; look('wait'); say('');
    TV.door('state').then(function (r) { if (me === run) { if (r.saved) call(); else test(); } }, function () { if (me === run) test(); });
  }
  function key(d) {
    if (d === 'back') { if (pane === 'setup') { run++; test(); return true; } return false; }
    if (pane === 'test') { if (d === 'ok' && TV.on) setup(); return true; }
    if (pane === 'lost') { if (d === 'ok') call(); else if (d === 'd') setup(); return true; }
    if (pane !== 'setup') return true;
    if (fi < 2 && (d === 'l' || d === 'r')) { fi = kind = d === 'l' ? 0 : 1; focus(); return true; }
    if (d === 'd') fi = fi < 2 ? 2 : Math.min(4, fi + 1); else if (d === 'u') fi = fi < 2 ? fi : fi === 2 ? kind : fi - 1; else if (d === 'ok') { if (fi === 4) { submit(); return true; } fi = fi < 2 ? 2 : fi + 1; }
    focus(); return true;
  }
  function tap(i) { fi = i; if (i < 2) kind = i; focus(); if (i === 4) submit(); }
  return { open: open, key: key, tap: tap, close: function () { run++; hang(); $('doPass').value = ''; look(''); $('doorVid').classList.remove('on'); }, state: function () { return { pane: pane, say: $('doorSay').textContent, msg: $('doMsg').textContent, w: $('doorVid').videoWidth, t: $('doorVid').currentTime }; } };
})();
