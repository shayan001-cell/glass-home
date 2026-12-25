// Front door. For now: a check of whether this screen can play the kind of live video a doorbell sends
// (WebRTC with H.264). It uses a made-up picture, contacts nobody and needs no sign-in.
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
  return { check: check, stop: function () { run++; } };
})();
