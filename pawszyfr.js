// pawszyfr — własnościowy język komunikacji antlerpaw (Łapoczyfr lite).
// To NIE jest szyfrowanie bezpieczeństwa: to język/zabawa kodująca, każdy
// ze słownikiem odczyta tekst. Kodowanie jest deterministyczne i bezstratne:
// tekst -> pawszyfr -> tekst odtwarza oryginał co do znaku (polskie znaki,
// wielkie litery, interpunkcja, cyfry, a znaki spoza słownika przez zapis
// punktu kodowego Unicode).
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Pawszyfr = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // Słownik podstawowy: znak -> sylaba łapy. Kolejność jest częścią języka
  // i nie wolno jej zmieniać bez nowej wersji formatu.
  var ZNAKI =
    'aąbcćdeęfghijklłmnńoóprsśtuwyzźż' + // polskie litery małe
    '0123456789' +
    '.,!?:;-()"\'' + '/@#%+*=<>_';
  var SPOLGLoski = ['p', 'b', 't', 'd', 'k', 'g', 'm', 'n', 'l', 'r',
    's', 'z', 'f', 'w', 'h', 'cz', 'sz', 'dz', 'rz', 'ch'];
  var SAMOGLOSKI = ['a', 'e', 'i', 'o', 'u'];

  var SYLABY = [];
  for (var i = 0; i < SPOLGLoski.length; i++) {
    for (var j = 0; j < SAMOGLOSKI.length; j++) {
      SYLABY.push(SPOLGLoski[i] + SAMOGLOSKI[j]);
    }
  }

  var ZNAK_NA_SYLABE = {};
  var SYLABA_NA_ZNAK = {};
  for (var k = 0; k < ZNAKI.length; k++) {
    ZNAK_NA_SYLABE[ZNAKI[k]] = SYLABY[k];
    SYLABA_NA_ZNAK[SYLABY[k]] = ZNAKI[k];
  }

  // Znaki specjalne języka.
  var WIELKA = 'mrr';   // następna sylaba to wielka litera
  var UNIKOD = 'hau';   // następne sylaby to punkt kodowy Unicode (hex)
  var KONIEC_UNIKODU = 'miau';
  var HEX = '0123456789abcdef';

  function koduj(tekst) {
    var slowa = [];
    var biezace = [];
    function zamknijSlowo() {
      if (biezace.length) { slowa.push(biezace.join('-')); biezace = []; }
    }
    for (var idx = 0; idx < tekst.length; idx++) {
      var ch = tekst[idx];
      if (ch === ' ') { zamknijSlowo(); slowa.push('/'); continue; }
      if (ch === '\n') { zamknijSlowo(); slowa.push('//'); continue; }
      if (ZNAK_NA_SYLABE[ch]) { biezace.push(ZNAK_NA_SYLABE[ch]); continue; }
      var mala = ch.toLowerCase();
      if (mala !== ch && ZNAK_NA_SYLABE[mala]) {
        biezace.push(WIELKA, ZNAK_NA_SYLABE[mala]);
        continue;
      }
      // Znak spoza słownika: punkt kodowy w hex, cyfra po cyfrze.
      var punkt = tekst.codePointAt(idx);
      if (punkt > 0xffff) idx++; // para zastępcza
      biezace.push(UNIKOD);
      var hex = punkt.toString(16);
      for (var h = 0; h < hex.length; h++) {
        biezace.push(ZNAK_NA_SYLABE[hex[h]]);
      }
      biezace.push(KONIEC_UNIKODU);
    }
    zamknijSlowo();
    return slowa.join(' ');
  }

  function dekoduj(szyfr) {
    var wynik = '';
    var tokeny = szyfr.split(/\s+/).filter(Boolean);
    for (var t = 0; t < tokeny.length; t++) {
      var token = tokeny[t];
      if (token === '/') { wynik += ' '; continue; }
      if (token === '//') { wynik += '\n'; continue; }
      var sylaby = token.split('-').filter(Boolean);
      for (var s = 0; s < sylaby.length; s++) {
        var sylaba = sylaby[s].toLowerCase();
        if (sylaba === WIELKA) {
          s++;
          var znak = SYLABA_NA_ZNAK[sylaby[s]];
          if (znak === undefined) throw new Error('pawszyfr: nieznana sylaba po mrr: ' + sylaby[s]);
          wynik += znak.toUpperCase();
          continue;
        }
        if (sylaba === UNIKOD) {
          var hex = '';
          s++;
          while (s < sylaby.length && sylaby[s] !== KONIEC_UNIKODU) {
            var cyfra = SYLABA_NA_ZNAK[sylaby[s]];
            if (cyfra === undefined || HEX.indexOf(cyfra) === -1) {
              throw new Error('pawszyfr: zła cyfra hex w zapisie unikodu: ' + sylaby[s]);
            }
            hex += cyfra;
            s++;
          }
          if (s >= sylaby.length) throw new Error('pawszyfr: brak miau na końcu zapisu unikodu');
          wynik += String.fromCodePoint(parseInt(hex, 16));
          continue;
        }
        var z = SYLABA_NA_ZNAK[sylaba];
        if (z === undefined) throw new Error('pawszyfr: nieznana sylaba: ' + sylaba);
        wynik += z;
      }
    }
    return wynik;
  }

  return {
    koduj: koduj,
    dekoduj: dekoduj,
    slownik: ZNAK_NA_SYLABE,
    znakiSpecjalne: { wielkaLitera: WIELKA, unikod: UNIKOD, koniecUnikodu: KONIEC_UNIKODU },
    wersja: '1.0.0'
  };
});
