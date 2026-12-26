/* The bridge to the TV: talks to service.js, which TizenBrew runs beside this page. Does nothing on a computer. */
var TV = (function () {
  'use strict';
  var on = /Tizen/i.test(navigator.userAgent) || /[?&]tv=1/.test(location.search), BASE = 'http://127.0.0.1:8198';
  function call(path) { return fetch(BASE + path, { headers: { 'X-TVHome': '1' } }); }
  function ask(path) { return call(path).then(function (r) { return r.json(); }); }
  return {
    on: on, ask: ask,
    /* the front door: the login goes to the TV's helper only */
    door: function (what, data) { return fetch(BASE + '/door/' + what, { method: 'POST', headers: { 'X-TVHome': '1' }, body: JSON.stringify(data || {}) }).then(function (r) { return r.json(); }); },
    open: function (name) { return ask('/open?app=' + encodeURIComponent(name)); },
    /* the TV's helper fetches what a web page is not allowed to read directly */
    proxy: function (url) { return call('/fetch?u=' + encodeURIComponent(url)); }
  };
})();
