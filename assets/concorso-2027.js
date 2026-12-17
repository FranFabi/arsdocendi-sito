// Pagina di vendita «Concorso docenti 2027»: conto alla rovescia del prezzo di
// lancio, barra fissa, «Apri tutte le lezioni».
// Scadenza e prezzi NON stanno qui: si leggono dal <body>, dove li scrive
// componi.py prendendoli dalla testa di sorgenti/pagine/08-concorso-docenti-2027.html.
// Senza JavaScript la pagina resta intera: il prezzo di lancio è scritto con la
// sua data e ogni modulo si apre da solo (details).
(function () {
  'use strict';
  document.documentElement.classList.add('js');
  var corpo = document.body;
  var SCADENZA = new Date(corpo.getAttribute('data-scadenza')).getTime();
  var PREZZO_PIENO = corpo.getAttribute('data-prezzo-pieno');

  // Solo in locale, per provare la pagina: ?ora=2026-12-30T23:00:00Z finge un'altra data.
  var scarto = 0;
  if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) {
    var prova = new URLSearchParams(location.search).get('ora');
    var finta = prova ? new Date(prova).getTime() : NaN;
    if (!isNaN(finta)) scarto = finta - Date.now();
  }
  function due(n) { return (n < 10 ? '0' : '') + n; }
  function tutti(sel) { return Array.prototype.slice.call(document.querySelectorAll(sel)); }

  /* ---------- Il prezzo di lancio: vero, alla scadenza passa al prezzo pieno e non riparte ---------- */
  var blocchi = tutti('[data-conto-blocco]');
  var righe = tutti('[data-conto-riga]');
  var orologio = null;

  function finito() {
    tutti('[data-prezzo]').forEach(function (el) { el.textContent = PREZZO_PIENO; });
    tutti('.solo-lancio').forEach(function (el) { el.hidden = true; });
    tutti('.solo-pieno').forEach(function (el) { el.hidden = false; });
    if (orologio) clearInterval(orologio);
  }
  function batti() {
    var resta = Math.floor((SCADENZA - Date.now() - scarto) / 1000);
    if (!(resta > 0)) { finito(); return false; }
    var v = { g: Math.floor(resta / 86400), h: Math.floor(resta % 86400 / 3600), m: Math.floor(resta % 3600 / 60), s: resta % 60 };
    tutti('[data-conto]').forEach(function (el) { el.textContent = due(v[el.getAttribute('data-conto')]); });
    var riga = 'ancora ' + (v.g > 0 ? v.g + (v.g === 1 ? ' giorno ' : ' giorni ') : '') + due(v.h) + ':' + due(v.m) + ':' + due(v.s);
    righe.forEach(function (el) { el.textContent = riga; });
    return true;
  }
  if (!isNaN(SCADENZA)) {
    blocchi.forEach(function (el) { el.hidden = false; });
    if (batti()) orologio = setInterval(batti, 1000);
  }

  /* ---------- La barra fissa: dopo la prima schermata, via quando si vede l'offerta ---------- */
  var barra = document.getElementById('barra');
  var compra = document.querySelector('.primo .compra');
  var offerta = document.querySelector('.offerta .compra');
  if (barra && compra && offerta && 'IntersectionObserver' in window) {
    var vista = { a: true, b: false };
    var aggiorna = function () { barra.hidden = vista.a || vista.b; };
    new IntersectionObserver(function (v) { vista.a = v[0].isIntersecting; aggiorna(); }).observe(compra);
    new IntersectionObserver(function (v) { vista.b = v[0].isIntersecting; aggiorna(); }, { threshold: 0.3 }).observe(offerta);
  }

  /* ---------- Apri tutte le 42 lezioni ---------- */
  var tasto = document.getElementById('apri-tutte');
  var moduli = tutti('.modulo');
  if (tasto && moduli.length) {
    tasto.hidden = false;
    tasto.setAttribute('aria-expanded', 'false');
    tasto.addEventListener('click', function () {
      var apri = tasto.getAttribute('aria-expanded') !== 'true';
      moduli.forEach(function (m) { m.open = apri; });
      tasto.setAttribute('aria-expanded', apri ? 'true' : 'false');
      tasto.textContent = apri ? 'Chiudi le lezioni' : 'Apri tutte le 42 lezioni';
    });
  }

  /* Il pulsante giallo sopra ogni video: senza JavaScript restano i comandi del video */
  tutti('.schermo').forEach(function (s) {
    var f = s.querySelector('video');
    var via = document.createElement('button');
    via.type = 'button';
    via.className = 'schermo__via';
    via.textContent = s.getAttribute('data-invito');
    f.controls = false; /* i comandi compaiono quando parte: sotto il pulsante coprono la copertina */
    via.addEventListener('click', function () { f.play(); });
    f.addEventListener('play', function () { via.hidden = true; f.controls = true; });
    s.appendChild(via);
  });

  /* Un video alla volta */
  var filmati = tutti('video');
  filmati.forEach(function (f) {
    f.addEventListener('play', function () { filmati.forEach(function (g) { if (g !== f) g.pause(); }); });
  });
})();
