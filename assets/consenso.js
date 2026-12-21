// Contatori di Google (Analytics, Ads, YouTube) e di Meta sulle pagine del corso concorso docenti,
// con il riquadro dei cookie (piano-lancio.md §6, Linee guida del Garante del 10/06/2021, §§ 6 e 7).
// Lo usano le pagine del sito (prova, vendita) e la cassa su formazione.arsdocendi.it, che lo carica da qui:
// gli identificativi stanno in questo file e in nessun altro.
//
// Regole: niente si conta prima del sì; la X chiude senza accettare; chi rifiuta non rivede il riquadro per
// sei mesi; la scelta sta in un cookie tecnico su .arsdocendi.it, così vale anche sulla cassa.
// L'etichetta della campagna (utm_*) e il codice sconto (?codice=) non usano cookie: viaggiano nei collegamenti verso la cassa.
//
// Le pagine segnalano i passi con: window.adPasso('prova_finita'), ('clic_iscriviti'), ('cassa_aperta'),
// ('pagamento', {valore: 169, ordine: '…'}).
//
// Ogni evento del pixel di Meta porta un identificativo, e una copia con lo stesso identificativo parte verso
// il server (local/cassa/evento.php), che la manda a Meta: Meta tiene il primo e scarta il doppione.
// Il pagamento non si copia: lo manda la cassa, con il numero d'ordine PayPal come identificativo
// (formazione/contenuti/concorso-docenti/tracciamento.md, nel repository arsdocendi).
(function () {
  'use strict';
  var GA = 'G-NQ66C3CM8L';      // Google Analytics 4, proprietà arsdocendi.it
  var ADS = 'AW-756371357';     // tag di Google Ads (D263): in Ads sono principali solo le sue conversioni, così non si contano due volte
  var ADS_CONV = {prova_finita: '3mZ_CMzWxtEdEJ2f1egC', clic_iscriviti: 'wFOOCMnWxtEdEJ2f1egC', pagamento: 'GSqpCPW9xNEdEJ2f1egC'};
  var META = '1113318001764733';  // pixel di Meta, dataset «Ars Docendi»
  var GIORNI = 182;
  var INFORMATIVA = 'https://formazione.arsdocendi.it/admin/tool/policy/viewall.php';
  var locale = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  var nessuno = !GA && !ADS && !META;
  var SERVER = (locale ? 'https://localhost:8443' : 'https://formazione.arsdocendi.it') + '/local/cassa/evento.php';

  /* ---------- L'etichetta della campagna, fino alla cassa ---------- */
  var qui = new URLSearchParams(location.search), etichetta = new URLSearchParams();
  ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'fbclid', 'codice'].forEach(function (k) { if (qui.get(k)) etichetta.set(k, qui.get(k)); });
  function porta(a) {
    if (!etichetta.toString() || !/concorso-docenti-2027|local\/cassa/.test(a.href)) return;
    var u = new URL(a.href, location.href);
    etichetta.forEach(function (v, k) { if (!u.searchParams.has(k)) u.searchParams.set(k, v); });
    a.href = u.toString();
  }
  document.addEventListener('DOMContentLoaded', function () {
    Array.prototype.forEach.call(document.querySelectorAll('a[href]'), porta);
  });

  /* ---------- La scelta ---------- */
  function leggi() { var m = document.cookie.match(/(?:^|; )ad_consenso=([^;]*)/); return m ? decodeURIComponent(m[1]) : null; }
  function scrivi(v) {
    var dominio = /arsdocendi\.it$/.test(location.hostname) ? '; domain=.arsdocendi.it' : '';
    document.cookie = 'ad_consenso=' + encodeURIComponent(v) + '; max-age=' + GIORNI * 86400 + '; path=/; SameSite=Lax' + dominio + (location.protocol === 'https:' ? '; Secure' : '');
  }
  // «g» = statistiche e pubblicità di Google, «m» = Meta; «no» = niente.
  function scelta() { var v = leggi(); return v === null ? null : {g: /g/.test(v), m: /m/.test(v)}; }

  /* ---------- I contatori, solo dopo il sì ---------- */
  var coda = [], acceso = {g: false, m: false};
  function carica(src) { var s = document.createElement('script'); s.async = true; s.src = src; document.head.appendChild(s); return s; }

  /* ---------- Meta: identificativo di ogni evento e copia dal server ---------- */
  function nuovoId() { return 'ad.' + Date.now() + '.' + Math.random().toString(36).slice(2, 10); }
  function cookie(nome) { var m = document.cookie.match(new RegExp('(?:^|; )' + nome + '=([^;]*)')); return m ? m[1] : undefined; }
  // La copia parte solo dopo che lo script del pixel è caricato (onload + 300 ms, al massimo 4 secondi):
  // se arriva prima, Meta conta due volte.
  var pixelPronto = false, copie = [];
  function prontoPixel() { if (pixelPronto) return; pixelPronto = true; copie.splice(0).forEach(spedisci); }
  function spedisci(c) {
    c.fbp = cookie('_fbp'); c.fbc = cookie('_fbc');
    try {
      fetch(SERVER, {method: 'POST', body: JSON.stringify(c), keepalive: true, mode: 'cors', credentials: 'omit',
        headers: {'Content-Type': 'text/plain'}}).catch(function () {});
    } catch (e) { /* la copia non deve mai rompere la pagina */ }
    if (locale) console.log('[copia al server]', c.nome, c.eventId);
  }
  function copia(nome, id, dati) {
    var c = {nome: nome, eventId: id, url: location.href, dati: dati || {}};
    if (pixelPronto) spedisci(c); else copie.push(c);
  }
  function traccia(nome, dati, id, server) {
    var tipo = nome === 'ClicIscriviti' ? 'trackCustom' : 'track';
    window.fbq(tipo, nome, dati || {}, {eventID: id});
    if (server) copia(nome, id, dati);
  }
  function accendi(c) {
    if (c.g && (GA || ADS) && !acceso.g) {
      acceso.g = true;
      window.dataLayer = window.dataLayer || [];
      window.gtag = function () { window.dataLayer.push(arguments); };
      window.gtag('js', new Date());
      if (GA) window.gtag('config', GA);
      if (ADS) window.gtag('config', ADS);
      carica('https://www.googletagmanager.com/gtag/js?id=' + (GA || ADS));
    }
    if (c.m && META && !acceso.m) {
      acceso.m = true;
      /* eslint-disable */
      !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[]}(window,document);
      /* eslint-enable */
      window.fbq('init', META);
      traccia('PageView', {}, nuovoId(), true);
      var px = carica('https://connect.facebook.net/it_IT/fbevents.js');
      px.onload = function () { setTimeout(prontoPixel, 300); };
      setTimeout(prontoPixel, 4000);
    }
    coda.splice(0).forEach(function (p) { manda(p[0], p[1]); });
  }

  var GOOGLE = {prova_finita: 'prova_finita', clic_iscriviti: 'clic_iscriviti', cassa_aperta: 'begin_checkout', pagamento: 'purchase'};
  var FACEBOOK = {prova_finita: 'Lead', clic_iscriviti: 'ClicIscriviti', cassa_aperta: 'InitiateCheckout', pagamento: 'Purchase'};
  function manda(nome, dati) {
    dati = dati || {};
    if (acceso.g && window.gtag) {
      var g = {};
      if (dati.valore) { g.value = dati.valore; g.currency = 'EUR'; }
      if (dati.ordine) g.transaction_id = dati.ordine;
      window.gtag('event', GOOGLE[nome] || nome, g);
      // Il numero d'ordine evita che Ads conti due volte lo stesso acquisto se la pagina si ricarica.
      if (ADS && ADS_CONV[nome]) {
        var a = {send_to: ADS + '/' + ADS_CONV[nome]};
        if (nome === 'pagamento') {
          if (dati.valore) { a.value = dati.valore; a.currency = 'EUR'; }
          if (dati.ordine) a.transaction_id = String(dati.ordine);
        }
        window.gtag('event', 'conversion', a);
      }
    }
    if (acceso.m && window.fbq) {
      var f = dati.valore ? {value: dati.valore, currency: 'EUR'} : {};
      // Il pagamento usa il numero d'ordine PayPal, lo stesso che manda la cassa: niente copia dal browser.
      if (nome === 'pagamento' && dati.ordine) traccia('Purchase', f, String(dati.ordine), false);
      else if (FACEBOOK[nome] && nome !== 'pagamento') traccia(FACEBOOK[nome], f, nuovoId(), true);
    }
    if (locale) console.log('[passo]', nome, dati);
  }
  window.adPasso = function (nome, dati) {
    if (!acceso.g && !acceso.m) { coda.push([nome, dati]); if (locale) console.log('[passo, in attesa del consenso]', nome, dati); return; }
    manda(nome, dati);
  };
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href*="local/cassa"]');
    if (a) window.adPasso('clic_iscriviti');
  });

  /* ---------- Il riquadro ---------- */
  var STILE = '.consenso{position:fixed;inset:0;z-index:1000;background:rgba(11,23,17,.72);display:grid;place-items:center;padding:16px}' +
    '.consenso__box{position:relative;max-width:520px;background:#FCFCF7;color:#16221C;border-radius:8px;padding:26px 22px 18px;display:grid;gap:14px;font:400 17px/1.45 "Atkinson Hyperlegible Next",system-ui,sans-serif;box-shadow:0 30px 60px -20px #000}' +
    '.consenso__t{font:800 26px/1.1 "Bricolage Grotesque",system-ui,sans-serif;margin:0 28px 0 0}.consenso p{margin:0}' +
    '.consenso__x{position:absolute;top:8px;right:8px;width:44px;height:44px;border:0;background:none;font-size:32px;line-height:1;color:#16221C;cursor:pointer}' +
    '.consenso__si,.consenso__salva{min-height:56px;border:0;border-radius:4px;background:#FFE14F;color:#12261D;font:800 22px/1 "Bricolage Grotesque",system-ui,sans-serif;cursor:pointer}' +
    '.consenso__salva{background:#12261D;color:#FFE14F;font-size:18px;min-height:48px}' +
    '.consenso__scegli{display:grid;gap:10px}.consenso__scegli label{display:flex;gap:10px;align-items:flex-start;font-size:16px}.consenso__scegli input{width:20px;height:20px;margin-top:2px}' +
    '.consenso__link{font-size:15px;text-align:center}.consenso__apri{border:0;background:none;padding:0;font:inherit;color:inherit;text-decoration:underline;cursor:pointer}';
  function riquadro() {
    if (!document.getElementById('consenso-stile')) {
      var st = document.createElement('style'); st.id = 'consenso-stile'; st.textContent = STILE; document.head.appendChild(st);
    }
    var r = document.createElement('div');
    r.className = 'consenso';
    r.setAttribute('role', 'dialog');
    r.setAttribute('aria-modal', 'true');
    r.setAttribute('aria-labelledby', 'consenso-t');
    r.innerHTML =
      '<div class="consenso__box">' +
      '<button type="button" class="consenso__x" aria-label="Chiudi senza accettare">×</button>' +
      '<p class="consenso__t" id="consenso-t">Questo sito utilizza i cookie</p>' +
      '<p>Utilizziamo cookie tecnici e, con il tuo consenso, cookie di terze parti per statistiche e pubblicità. Cliccando su «Accetta» acconsenti al loro uso. Chiudendo il banner con la X continui senza accettare. Se acquisti il corso, i dati dell\'acquisto (importo e, in forma cifrata, email e nome) vengono comunicati a Meta per misurare le inserzioni.</p>' +
      '<div class="consenso__scegli" hidden>' +
      '<label><input type="checkbox" name="g"> Google: visite e annunci (Analytics, Ads, YouTube)</label>' +
      '<label><input type="checkbox" name="m"> Meta: annunci su Facebook e Instagram</label>' +
      '<button type="button" class="consenso__salva">Salva</button>' +
      '</div>' +
      '<button type="button" class="consenso__si">Accetta</button>' +
      '<p class="consenso__link"><button type="button" class="consenso__apri">Personalizza</button> · <a href="' + INFORMATIVA + '">Cookie policy</a></p>' +
      '</div>';
    document.body.appendChild(r);
    var chiudi = function (v) { scrivi(v); r.remove(); accendi(scelta()); };
    r.querySelector('.consenso__si').addEventListener('click', function () { chiudi('gm'); });
    r.querySelector('.consenso__x').addEventListener('click', function () { chiudi('no'); });
    r.querySelector('.consenso__apri').addEventListener('click', function () { r.querySelector('.consenso__scegli').hidden = false; });
    r.querySelector('.consenso__salva').addEventListener('click', function () {
      var v = (r.querySelector('[name=g]').checked ? 'g' : '') + (r.querySelector('[name=m]').checked ? 'm' : '');
      chiudi(v || 'no');
    });
    r.querySelector('.consenso__si').focus();
  }

  window.adRivediCookie = function () { if (!nessuno || locale) riquadro(); };
  document.addEventListener('DOMContentLoaded', function () {
    Array.prototype.forEach.call(document.querySelectorAll('[data-rivedi-cookie]'), function (b) {
      b.addEventListener('click', function (e) { e.preventDefault(); window.adRivediCookie(); });
    });
    if (nessuno && !locale) return;   // senza contatori non si chiede niente
    var c = scelta();
    if (c === null) riquadro(); else accendi(c);
  });
})();
