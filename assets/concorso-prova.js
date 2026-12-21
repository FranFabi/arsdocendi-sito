// La prova gratuita del concorso docenti: 10 domande, 20 minuti, nessuna correzione
// durante, il risultato area per area alla fine. Le domande si leggono da
// assets/concorso-2027/prova.json, che scrive scripts/concorso-docenti-prova.py del
// repository arsdocendi. Niente viene mandato a nessuno: tutto resta nel browser.
(function () {
  'use strict';
  var MINUTI = 20;
  var $ = function (id) { return document.getElementById(id); };
  var dati = null, scelte = [], ora = 0, fine = 0, orologio = null, finita = false;

  $('senza-js').hidden = true;

  fetch(new URL('../../assets/concorso-2027/prova.json', location.href))
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(function (d) { dati = d; scelte = d.domande.map(function () { return null; }); $('comincia').hidden = false; })
    .catch(function () { $('senza-js').textContent = 'La prova non si è caricata. Ricarica la pagina tra qualche secondo.'; $('senza-js').hidden = false; });

  function mostra(id) {
    ['inizio', 'domande', 'risultato'].forEach(function (s) { $(s).hidden = s !== id; });
    window.scrollTo(0, 0);
  }

  /* ---------- Le domande ---------- */
  $('comincia').addEventListener('click', function () {
    fine = Date.now() + MINUTI * 60000;
    orologio = setInterval(batti, 500);
    batti();
    mostra('domande');
    disegna();
    if (window.adMisura) window.adMisura('prova_inizio');
  });

  function disegna() {
    var q = dati.domande[ora], n = dati.domande.length;
    $('quale').textContent = 'Domanda ' + (ora + 1) + ' di ' + n + ' · ' + q.area_nome;
    if (window.adMisura) window.adMisura('domanda_' + (ora + 1));
    $('avanzamento').style.width = ((ora + 1) / n * 100) + '%';
    $('testo').textContent = q.testo.replace(/^Choose the correct option to complete the following sentence\n/, 'Choose the correct option to complete the sentence:\n');
    var box = $('risposte');
    box.innerHTML = '';
    q.risposte.forEach(function (r, i) {
      var l = document.createElement('label');
      l.className = 'prova__risposta';
      var c = document.createElement('input');
      c.type = 'radio'; c.name = 'r'; c.value = i; c.checked = scelte[ora] === i;
      c.addEventListener('change', function () { scelte[ora] = i; if (window.adMisura) window.adMisura('risposta_' + (ora + 1)); });
      var t = document.createElement('span');
      t.textContent = r;
      l.appendChild(c); l.appendChild(t);
      box.appendChild(l);
    });
    $('indietro').hidden = ora === 0;
    $('avanti').textContent = ora === n - 1 ? 'Consegna' : 'Avanti';
  }

  $('indietro').addEventListener('click', function () { if (ora > 0) { ora--; disegna(); } });
  $('avanti').addEventListener('click', function () {
    if (ora < dati.domande.length - 1) { ora++; disegna(); window.scrollTo(0, 0); return; }
    var vuote = scelte.filter(function (s) { return s === null; }).length;
    if (vuote && window.adMisura) window.adMisura('consegna_con_vuote', vuote);
    if (vuote && !confirm('Hai lasciato ' + vuote + (vuote === 1 ? ' domanda' : ' domande') + ' senza risposta. Consegni lo stesso?')) return;
    consegna(false);
  });

  function batti() {
    var resta = Math.max(0, Math.round((fine - Date.now()) / 1000));
    $('tempo').textContent = Math.floor(resta / 60) + ':' + ('0' + resta % 60).slice(-2);
    if (resta <= 60) $('tempo').parentNode.classList.add('prova__tempo--poco');
    if (resta === 0) consegna(true);
  }

  window.addEventListener('beforeunload', function (e) {
    if (orologio && !finita) { e.preventDefault(); e.returnValue = ''; }
  });

  /* ---------- Il risultato ---------- */
  function consegna(scaduto) {
    finita = true;
    clearInterval(orologio);
    var qs = dati.domande, giuste = 0, aree = [], perArea = {};
    qs.forEach(function (q, i) {
      if (!perArea[q.area]) { perArea[q.area] = { nome: q.area_nome, su: 0, ok: 0 }; aree.push(q.area); }
      perArea[q.area].su++;
      if (scelte[i] === q.giusta) { giuste++; perArea[q.area].ok++; }
    });
    $('voto').textContent = giuste + ' su ' + qs.length;
    $('punti').textContent = 'Alla prova vera, con queste proporzioni, sarebbero ' + giuste * 10 + ' punti su 100.';
    $('frase').textContent = giuste <= 4
      ? "Sei all'inizio, ed è il momento giusto per saperlo. Qui sotto trovi ogni errore con la sua spiegazione."
      : giuste <= 6 ? 'Ci sei vicino, ma sotto la soglia dei 70. Guarda in quale area hai perso punti: è da lì che si riparte.'
      : giuste <= 8 ? "Sopra la soglia. Ma all'orale non basta: passa al massimo il triplo dei posti. Ogni punto in più conta."
      : 'Ottimo inizio. Dieci domande però sono poche: prova una simulazione intera da 50, come quelle del corso.';
    $('scaduto').hidden = !scaduto;

    var ul = $('aree');
    ul.innerHTML = '';
    aree.forEach(function (a) {
      var x = perArea[a], li = document.createElement('li');
      li.innerHTML = '<span class="prova__area"></span><span class="prova__barra"><span></span></span><b></b>';
      li.children[0].textContent = x.nome;
      li.children[1].firstChild.style.width = (x.ok / x.su * 100) + '%';
      li.children[2].textContent = x.ok + ' su ' + x.su;
      ul.appendChild(li);
    });

    var ol = $('errori');
    ol.innerHTML = '';
    qs.forEach(function (q, i) {
      var ok = scelte[i] === q.giusta, li = document.createElement('li');
      li.className = ok ? 'prova__giusta' : 'prova__sbagliata';
      var parti = [['prova__q', q.testo]];
      if (ok) parti.push(['prova__esito', 'Giusta: ' + q.risposte[q.giusta]]);
      else {
        parti.push(['prova__esito', 'La tua risposta: ' + (scelte[i] === null ? 'nessuna' : q.risposte[scelte[i]])]);
        parti.push(['prova__esito prova__esito--ok', 'La risposta giusta: ' + q.risposte[q.giusta]]);
      }
      parti.push(['', q.spiegazione]);
      if (q.norma) parti.push(['piccolo', 'Fonte: ' + q.norma]);
      parti.forEach(function (p) { var e = document.createElement('p'); e.className = p[0]; e.textContent = p[1]; li.appendChild(e); });
      // Ogni risposta ha il suo pulsante al minuto della lezione: aperto se il pezzo è libero su YouTube,
      // chiuso con il lucchetto, e non cliccabile, se sta solo nel corso.
      var yt = q.spezzone && dati.spezzoni && dati.spezzoni[q.spezzone];
      var via = document.createElement(yt ? 'a' : 'div');
      via.className = 'prova__minuto' + (yt ? '' : ' prova__minuto--chiuso');
      if (yt) {
        via.href = 'https://youtu.be/' + yt;
        via.target = '_blank'; via.rel = 'noopener';
      }
      var t = document.createElement('span');
      t.textContent = 'Rivedi la lezione ' + q.lezione + ' dal minuto ' + q.minuto;
      var n = document.createElement('small');
      n.textContent = yt ? 'Questo pezzo è gratis: guardalo subito' : 'Nel corso: si apre quando ti iscrivi';
      t.appendChild(n);
      via.appendChild(t);
      li.appendChild(via);
      ol.appendChild(li);
    });
    $('dopo').hidden = false;
    mostra('risultato');
    if (window.adPasso) window.adPasso('prova_finita', {giuste: giuste});
    if (window.adMisura) window.adMisura(scaduto ? 'consegna_scaduto' : 'consegna', giuste);
  }
})();
