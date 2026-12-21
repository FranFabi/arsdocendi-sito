// Misura delle pagine del concorso docenti (Frank, 21/12/2026): cosa fanno i visitatori, per migliorare pagina,
// prova e inserzioni. Contatore nostro, come quello di Shoppazzo: niente servizi esterni, niente cookie, niente
// dati personali. Ogni passo è una richiesta a un'immagine di formazione.arsdocendi.it (pix/spacer.gif), che resta
// nel registro del server; la raccoglie e la legge scripts/concorso-docenti-misura.py del repository arsdocendi.
//   mp = pagina; v = visita (a caso, solo in memoria, passata nell'indirizzo ai link della prova e della cassa);
//   s, f, c = utm_content, utm_source, utm_campaign (l'inserzione); e = cosa è successo; d = secondi dall'arrivo;
//   z = punto della mappa di calore (blocco, x e y in millesimi del blocco); x = un numero (per esempio le giuste).
// Le altre pagine chiamano window.adMisura(evento, numero) per i loro passi (la prova: concorso-prova.js).
(function () {
  'use strict';
  var me = document.currentScript, PAGINA = (me && me.getAttribute('data-pagina')) || 'pagina';
  var DOVE = 'https://formazione.arsdocendi.it/pix/spacer.gif';
  var qui = new URLSearchParams(location.search);
  var v = /^[a-z0-9]{6,12}$/.test(qui.get('mv') || '') ? qui.get('mv') : Math.random().toString(36).slice(2, 10);
  var t0 = Date.now(), visto = {}, punti = 0;
  function corto(k) { return (qui.get(k) || '').slice(0, 40); }
  var base = '?mp=' + PAGINA + '&v=' + v + '&s=' + encodeURIComponent(corto('utm_content')) +
    '&f=' + encodeURIComponent(corto('utm_source')) + '&c=' + encodeURIComponent(corto('utm_campaign')) +
    (/^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? '&t=1' : '');  // le prove in locale non contano

  // Un evento si manda una volta sola per visita; i punti della mappa al massimo 300.
  function m(e, z, x) {
    if (z) { if (++punti > 300) return; } else { if (visto[e]) return; visto[e] = 1; }
    var u = DOVE + base + '&e=' + e + '&d=' + Math.round((Date.now() - t0) / 1000) +
      (z ? '&z=' + z : '') + (x !== undefined && x !== null ? '&x=' + encodeURIComponent(x) : '');
    try { fetch(u, {mode: 'no-cors', keepalive: true, cache: 'no-store', credentials: 'omit'}).catch(function () {}); }
    catch (err) { new Image().src = u; }
  }
  window.adMisura = function (e, x) { m(String(e).replace(/[^a-z0-9_]/gi, '').slice(0, 40), '', x); };

  // La visita continua sulla prova e sulla cassa con lo stesso numero: si aggiunge mv ai loro link al clic.
  document.addEventListener('click', function (ev) {
    var a = ev.target.closest && ev.target.closest('a[href]');
    if (!a || !/concorso-docenti-2027|formazione\.arsdocendi\.it\/local\/cassa/.test(a.href)) return;
    try { var u = new URL(a.href); u.searchParams.set('mv', v); a.href = u.toString(); } catch (err) {}
  }, true);

  // Mappa di calore: il punto si scrive come blocco della pagina + posizione dentro il blocco, così si ridisegna
  // su qualunque larghezza di schermo.
  var BLOCCHI = 'section, header, footer, .barra, .prova__schermo, main > div';
  function nome(b) {
    if (b.id) return b.id;
    if (b.tagName === 'SECTION' || b.tagName === 'HEADER' || b.tagName === 'FOOTER') return (b.className || b.tagName).split(' ')[0].toLowerCase();
    return (b.className || b.tagName).split(' ')[0].toLowerCase();
  }
  function punto(x, y) {
    var el = document.elementFromPoint(x, y), b = el && el.closest(BLOCCHI);
    if (!b) return '';
    var r = b.getBoundingClientRect();
    if (!r.width || !r.height) return '';
    return nome(b) + ',' + Math.round((x - r.left) / r.width * 1000) + ',' + Math.round((y - r.top) / r.height * 1000);
  }
  document.addEventListener('pointerdown', function (ev) { var p = punto(ev.clientX, ev.clientY); if (p) m('tocco', p); }, {passive: true});
  // dove si ferma lo schermo: ogni 3 secondi con la pagina davanti, il centro dello schermo
  setInterval(function () { if (!document.hidden) { var p = punto(innerWidth / 2, innerHeight / 2); if (p) m('sosta', p); } }, 3000);

  m('arrivo_' + (innerWidth < 760 ? 'telefono' : 'pc'));

  // Le sezioni, quando arrivano a metà schermo
  if ('IntersectionObserver' in window) {
    var oss = new IntersectionObserver(function (l) {
      l.forEach(function (x) { if (x.isIntersecting) m('vede_' + x.target.getAttribute('data-m')); });
    }, {rootMargin: '0px 0px -50% 0px'});
    Array.prototype.forEach.call(document.querySelectorAll('main section, body > section'), function (el) {
      el.setAttribute('data-m', nome(el)); oss.observe(el);
    });
  }
  // Quanto scende
  addEventListener('scroll', function () {
    var p = (scrollY + innerHeight) / document.documentElement.scrollHeight * 100;
    [25, 50, 75, 100].forEach(function (q) { if (p >= q - 2) m('scende_' + q); });
  }, {passive: true});
  // Quanto resta (solo il tempo con la pagina davanti)
  var attivo = 0;
  setInterval(function () {
    if (document.hidden) return;
    attivo += 5;
    [10, 30, 60, 120, 300, 600].forEach(function (q) { if (attivo >= q) m('resta_' + q); });
  }, 5000);

  // Cosa tocca: bottoni e link (con la sezione in cui stanno), moduli che si aprono, video
  function sezione(el) { var s = el.closest('section, header, footer, .barra'); return s ? nome(s) : 'altro'; }
  document.addEventListener('click', function (ev) {
    var t = ev.target.closest && ev.target.closest('a[href], button, summary');
    if (!t) return;
    if (t.tagName === 'SUMMARY') {
      var tutti = document.querySelectorAll('summary');
      return m('apre_' + sezione(t) + '_' + (Array.prototype.indexOf.call(tutti, t) + 1));
    }
    var h = t.getAttribute('href') || '', cosa = t.id || '';
    if (/local\/cassa/.test(h)) cosa = 'iscriviti';
    else if (/\/prova\/?/.test(h)) cosa = 'prova';
    else if (/youtu/.test(h)) cosa = 'youtube' + (t.getAttribute('data-spezzone') ? '_' + t.getAttribute('data-spezzone').replace('.', '') : '');
    else if (/condizioni/.test(h)) cosa = 'condizioni';
    else if (/concorso-docenti-2027\/?$|^\.\.\/?$/.test(h)) cosa = 'corso';
    else if (t.hasAttribute('data-rivedi-cookie')) cosa = 'cookie';
    else if (!cosa) cosa = t.tagName === 'BUTTON' ? 'bottone' : 'link';
    m('clic_' + cosa + '_' + sezione(t));
  });
  Array.prototype.forEach.call(document.querySelectorAll('video'), function (vd, i) {
    var n = 'video' + (i + 1);
    vd.addEventListener('play', function () { m(n + '_avvia'); });
    vd.addEventListener('timeupdate', function () {
      if (!vd.duration) return;
      var p = vd.currentTime / vd.duration * 100;
      [25, 50, 75, 95].forEach(function (q) { if (p >= q) m(n + '_' + q); });
    });
  });
  addEventListener('pagehide', function () { m('esce', '', attivo); });
})();
