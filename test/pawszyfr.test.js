'use strict';
const test = require('node:test');
const assert = require('node:assert');
const paw = require('../pawszyfr.js');

test('raport wsadowy liczy linie, tokeny i sumy dla obu formatow', () => {
  const plain = 'a\nZażółć';
  const raport = paw.raportWsadowy(plain);
  assert.strictEqual(raport.format, 'sylabiczny');
  assert.strictEqual(raport.linie.length, 2);
  assert.strictEqual(raport.linie[0].kod, paw.koduj('a'));
  assert.strictEqual(raport.linie[1].tokeny, raport.linie[1].kod.split(/\s+/).length);
  assert.strictEqual(raport.suma.znakiWejscia, plain.length);
  assert.strictEqual(raport.suma.znakiWyjscia,
    raport.linie.reduce((n, w) => n + w.znakiWyjscia, 0));
  assert.strictEqual(raport.suma.oszczednosc,
    raport.suma.znakiWejscia - raport.suma.znakiWyjscia);
  assert.strictEqual(raport.suma.procentOszczednosci,
    Math.round(raport.suma.oszczednosc * 1000 / plain.length) / 10);
  const sem = paw.raportWsadowy('cwel TAK: szyfr', 'szv3');
  assert.strictEqual(sem.format, 'SZv3');
  assert.strictEqual(sem.linie[0].kod, paw.kodujSZv3('cwel TAK: szyfr'));
});

test('raport wsadowy zachowuje puste linie i normalizuje CRLF bez zmiany treści', () => {
  const raport = paw.raportWsadowy('a\r\n\r\nb');
  assert.deepStrictEqual(raport.linie.map(w => w.tekst), ['a', '', 'b']);
  assert.strictEqual(raport.linie[1].tokeny, 0);
  assert.strictEqual(raport.linie[1].oszczednosc, 0);
  assert.strictEqual(paw.wersja, '1.18.0');
});

test('dekodowanie wsadowe raportuje wszystkie linie i zachowuje diagnostykę', () => {
  const raport = paw.dekodujWsadowo([
    paw.koduj('syntetyczny test'),
    'xyzzy',
    '',
    'p:KP kp0',
    'p:KE ke0',
    'p:KE ke1024'
  ].join('\n'));

  assert.deepStrictEqual(raport.podsumowanie, { razem: 6, ok: 3, bledy: 3 });
  assert.deepStrictEqual(raport.linie.map((w) => w.ok),
    [true, false, false, true, true, false]);
  assert.strictEqual(raport.linie[0].wynik, 'syntetyczny test');
  assert.match(raport.linie[1].blad,
    /nieznana sylaba: xyzzy.*token 1/);
  assert.strictEqual(raport.linie[2].blad, 'pusta linia');
  assert.strictEqual(raport.linie[3].wynik, paw.dekoduj('p:KP kp0'));
  assert.strictEqual(raport.linie[4].wynik, paw.dekoduj('p:KE ke0'));
  assert.match(raport.linie[5].blad, /nieznany token kary/);
  assert.deepStrictEqual(raport.linie.map((w) => w.linia), [1, 2, 3, 4, 5, 6]);
});

test('dekodowanie wsadowe zachowuje końcową pustą pozycję i CRLF', () => {
  const raport = paw.dekodujWsadowo('pa\r\n');
  assert.strictEqual(raport.podsumowanie.razem, 2);
  assert.strictEqual(raport.linie[0].wynik, 'a');
  assert.strictEqual(raport.linie[1].blad, 'pusta linia');
});

const PRZYKLADY = [
  'cześć',
  'Zażółć gęślą jaźń!',
  'Pedał, zdrajca DAO, melduje: snake 9 287/100 000.',
  'WIELKIE LITERY i małe, ĄĆĘŁŃÓŚŹŻ ąćęłńóśźż',
  'interpunkcja: kropka. przecinek, pytajnik? wykrzyknik! myślnik - nawias (tak) "cudzysłów"',
  'cyfry 0123456789 i procent 100%',
  'wiele  spacji   pod rząd',
  'nowa\nlinia\ni jeszcze jedna',
  'emoji 🦌🐾 i znak € spoza słownika',
  '',
  'a'
];

test('roundtrip bez utraty', () => {
  for (const tekst of PRZYKLADY) {
    assert.strictEqual(paw.dekoduj(paw.koduj(tekst)), tekst, JSON.stringify(tekst));
  }
});

test('deterministyczny', () => {
  assert.strictEqual(paw.koduj('antlerpaw'), paw.koduj('antlerpaw'));
});

test('słownik: sylaby unikalne', () => {
  const sylaby = Object.values(paw.slownik);
  assert.strictEqual(new Set(sylaby).size, sylaby.length);
});

test('nieznana sylaba rzuca błąd', () => {
  assert.throws(() => paw.dekoduj('xyzzy'), /nieznana sylaba/);
});

test('błąd sylaby podaje pozycję i bliską podpowiedź', () => {
  assert.throws(() => paw.dekoduj('pa pa-pax'),
    /nieznana sylaba: pax.*czy chodziło o pa.*token 2, segment 2/);
  assert.throws(() => paw.dekoduj('pa xyzzy'),
    /nieznana sylaba: xyzzy.*token 2/);
});

test('przykład ze słownika', () => {
  // a = pa, więc samo "a" koduje się jako "pa"
  assert.strictEqual(paw.koduj('a'), 'pa');
  assert.strictEqual(paw.dekoduj('pa'), 'a');
});

test('audit krawędzi kodera: typy wejścia, whitespace i separatory', () => {
  for (const tekst of ['', ' ', '\t\r\n ', '\n', '\n\n', '  a  ', '\t🦌\n\t',
    'AĄĘŁŃÓŚŹŻaąęłńóśźż', '\u0000\u0001\u007f\u009f']) {
    assert.strictEqual(paw.dekoduj(paw.koduj(tekst)), tekst, JSON.stringify(tekst));
  }
  assert.strictEqual(paw.koduj(null), paw.koduj('null'));
  assert.strictEqual(paw.dekoduj(paw.koduj(42)), '42');
  assert.strictEqual(paw.dekoduj(paw.koduj('a\n\nb')), 'a\n\nb');
  assert.strictEqual(paw.dekoduj(paw.koduj('a  b')), 'a  b');
});

test('audit krawędzi dekodera: puste segmenty i wadliwe Unicode są jawne', () => {
  for (const token of ['pa--ba', '-pa', 'pa-', 'hau-miau',
    'hau-mi-mi-mi-mi-mi-mi-mi-miau',
    'hau-mi-mi-mi-mi-mi-mi-mi-mi-miau']) {
    assert.throws(() => paw.dekoduj(token), /segment|Unicode|kodowy/ , token);
  }
  assert.throws(() => paw.dekoduj('hau-na-na-na-na-na-na-miau'), /Unicode|kodowy/);
  assert.strictEqual(paw.dekoduj(paw.koduj('\u0000🦌😀')), '\u0000🦌😀');
});

test('audit round-trip: whitespace separatorów nie zmienia tokenów ani treści', () => {
  for (const separator of [' ', '\t', '\n', '\r\n', '\u00a0', '\u2028']) {
    assert.strictEqual(paw.dekoduj('pa' + separator + 'pi'), 'ab',
      JSON.stringify(separator));
  }
  // Separatory tekstu kodowanego pozostają jawne i różnią się od odstępów
  // użytych tylko do rozdzielania tokenów szyfru.
  assert.strictEqual(paw.dekoduj(paw.koduj('ab')), 'ab');
  assert.strictEqual(paw.dekoduj('pa / / pi'), 'a  b');
  assert.strictEqual(paw.dekoduj('pa // // pi'), 'a\n\nb');
  assert.strictEqual(paw.dekoduj('pa\n//\npi'), 'a\nb');
  assert.strictEqual(paw.dekoduj('pa\n\npi'), 'ab');
});

test('audit round-trip: długie, mieszane, Unicode i przypadki brzegowe', () => {
  const przypadki = [
    '', ' ', '\t\r\n', 'a', 'AĄĘŁŃÓŚŹŻaąęłńóśźż',
    'a  b\n\n c\tD', '!?;:/\\()[]{}<>@#$%^&*_=+~`',
    '🦌🐾😀𐐷', 'e\u0301 / é', '\u0000\u0001\u007f\u009f',
    ('Zażółć🦌 9; ') .repeat(20000)
  ];
  for (const tekst of przypadki) {
    assert.strictEqual(paw.dekoduj(paw.koduj(tekst)), tekst,
      'round-trip: ' + JSON.stringify(tekst.slice(0, 80)));
  }
  for (const slowo of ['pex', 'Pex', 'PEX', 'senis', 'Senis', 'SENIS']) {
    assert.strictEqual(paw.dekoduj(paw.koduj(slowo)), slowo, slowo);
  }
  // Canonical Unicode spelling remains byte-for-byte; normalization is not implicit.
  assert.notStrictEqual(paw.koduj('é'), paw.koduj('e\u0301'));
});

test('audit granic długości: długi tekst, indeksy KP/KE i separatory klauzul', () => {
  const tekst = ('Aą🦌 9; ') .repeat(20000);
  assert.strictEqual(paw.dekoduj(paw.koduj(tekst)), tekst);
  assert.strictEqual(paw.dekoduj('p:KP kp0;ke0;KP8'), 'pedał pex DAO.');
  assert.strictEqual(paw.dekoduj('ke1023'), paw.kategorieKar.erotyka[1023]);
  assert.strictEqual(paw.dekoduj('kp' + (paw.kategorieKar.przedstawianie.length - 1)),
    paw.kategorieKar.przedstawianie.at(-1));
  assert.throws(() => paw.dekoduj('kp' + paw.kategorieKar.przedstawianie.length), /nieznany token kary/);
});

test('kategorie kar: liczby słów', () => {
  assert.strictEqual(paw.kategorieKar.erotyka.length, 1024);
  assert.ok(paw.kategorieKar.przedstawianie.length >= 600);
  assert.strictEqual(new Set(paw.kategorieKar.erotyka).size, 1024);
  assert.strictEqual(
    new Set(paw.kategorieKar.przedstawianie).size,
    paw.kategorieKar.przedstawianie.length);
});

test('kategorie kar: brak kolizji tokenów i nakładek słów', () => {
  const tokeny = Object.keys(paw.tokenyKar);
  assert.strictEqual(new Set(tokeny).size, tokeny.length);
  assert.strictEqual(tokeny.length,
    paw.kategorieKar.przedstawianie.length + paw.kategorieKar.erotyka.length);
  const przed = new Set(paw.kategorieKar.przedstawianie);
  for (const slowo of paw.kategorieKar.erotyka) assert.ok(!przed.has(slowo), slowo);
  for (const token of tokeny) assert.match(token, /^k[pe]\d+$/);
});

test('kara przedstawiania: prefiks hańby round-trip', () => {
  const prefiksy = [
    'pedał, zdrajca DAO, który ustawił logo bez głosowania, melduje:',
    'Osaka, zdrajczyni DAO, która ustawiła profilowe AI, melduje:',
    'cwel, zdrajca DAO, który naruszył regulamin, melduje: przepraszam, przyznaję, obiecuję poprawę.'
  ];
  for (const prefiks of prefiksy) {
    assert.strictEqual(paw.dekoduj(paw.koduj(prefiks)), prefiks);
  }
  // każde słowo prefiksu pedała to token kary, nie fallback literowy
  const kod = paw.koduj(prefiksy[0]);
  assert.ok(kod.split(' ').filter(t => /^k[pP]\d+$/.test(t)).length >= 8, kod);
});

test('kara erotyki: pex i senis round-trip', () => {
  assert.strictEqual(paw.slownikKar['pex'], 'ke0');
  assert.strictEqual(paw.slownikKar['senis'], 'ke1');
  const tekst = 'pex i senis: miłość, pragnienie i czułość, szept, aksamitna smycz.';
  assert.strictEqual(paw.dekoduj(paw.koduj(tekst)), tekst);
  // każde słowo kategorii koduje się jako jeden token i wraca
  for (const slowo of paw.kategorieKar.erotyka) {
    assert.strictEqual(paw.dekoduj(paw.koduj(slowo)), slowo);
  }
  for (const slowo of paw.kategorieKar.przedstawianie) {
    assert.strictEqual(paw.dekoduj(paw.koduj(slowo)), slowo);
  }
});

test('token kary: wielkość liter i błąd zakresu', () => {
  assert.strictEqual(paw.dekoduj(paw.koduj('Zdrajca')), 'Zdrajca');
  assert.strictEqual(paw.dekoduj(paw.koduj('DAO')), 'DAO');
  assert.strictEqual(paw.dekoduj(paw.koduj('Miłość')), 'Miłość');
  assert.throws(() => paw.dekoduj('ke1024'), /nieznany token kary/);
  assert.throws(() => paw.dekoduj('kp99999'), /nieznany token kary/);
});

test('zgodność wsteczna: stary zapis nadal się dekoduje', () => {
  assert.strictEqual(paw.dekoduj('ke-pa-gi-ko-gu-go-bo-ki / ba-gu-te-pa-da-pa'), 'pawszyfr działa');
  assert.strictEqual(paw.dekoduj('pa'), 'a');
});

const EROTYKA_SZYFR_V3 = [
  'p:KE Ke21 ke22 ke970 ke23 ke24;ke25 ke20 ke821 ke19',
  'p:KE Ke272 ke0 ke1 ke962 ke979;ke984 ke985 ke230 ke15 ke127',
  'p:KE Ke513 ke136 ke43 ke45 ke47;ke15 ke10 ke11 ke200',
  'p:KE Ke302 ke42 ke79 ke16 ke83;ke106 ke93 ke96 ke85',
  'p:KE Ke3 ke4 ke5 ke6 ke2;ke35 ke36 ke37 ke216',
  'p:KE Ke278 ke17 ke291 ke297 ke100;ke611 ke626 ke542 ke545',
  'p:KE Ke269 ke307 ke310 ke516 ke519;ke521 ke511 ke508 ke514',
  'p:KE Ke182 ke184 ke177 ke79 ke195;ke197 ke198 ke199 ke81 ke523',
  'p:KE Ke18 ke799 ke800 ke803 ke19;ke831 ke835 ke934 ke891',
  'p:KE Ke261 ke262 ke374 ke377 ke404;ke406 ke409 ke414 ke417',
  'p:KE Ke248 ke251 ke253 ke255 ke257;ke258 ke223 ke225 ke260',
  'p:KE Ke606 ke608 ke610 ke24 ke25;ke795 ke796 ke788 ke958',
  'p:KE Ke854 ke856 ke864 ke866 ke868;ke869 ke871 ke187 ke186',
  'p:KE Ke903 ke905 ke906 ke908 ke909;ke910 ke912 ke913 ke915 ke914',
  'p:KE Ke21 ke962 ke963 ke965 ke966;ke970 ke971 ke972 ke973',
  'p:KE Ke2 ke3 ke4 ke5 ke6;ke7 ke8 ke10 ke11',
  'p:KE Ke455 ke477 ke487 ke490 ke493;ke495 ke498 ke501 ke503 ke505',
  'p:KE Ke14 ke15 ke16 ke13 ke12;ke17 ke18 ke19 ke20 ke23'
].join('\n');
const EROTYKA_JAWNA =
  'Kochany proszę zostań razem aksamitna smycz księżyc okno świeca. ' +
  'Szeptam pex senis najdroższy teraz delikatnie powoli czułe usta ustami. ' +
  'Całuję policzkiem szyjy wargą powiekę usta szept westchnienie drżenia. ' +
  'Dotykam skóry ciała dłoń pleców biodrami palcem nadgarstkiem ramieniem. ' +
  'Pragnienie pożądanie namiętność czułość miłość tkliwość intymności bliskości rozkoszy. ' +
  'Rozbiera sukienka odsłaniam odkrywa pierś nagi piękne zmysłowy intymna. ' +
  'Przytulać ściskać trzymać obejmujesz kołysze głaszczę pieścisz tulę całujemy. ' +
  'Woń perfumy ciepła ciała oddech tętna pulsu bicia sercem gorące. ' +
  'Łóżko pościelą kołdra poduszce świeca cienia półmroku nocy księżyca. ' +
  'Kocham kochamy czekam szukasz błagamy wołam opowiadasz odpowiadam śmiasz. ' +
  'Uśmiechy radością łzami melancholia lękiem obawa tęsknota zazdrości niepokoju. ' +
  'Jedwabna satynowe koronkowe aksamitna smycz wstążki kokardy łańcuchem klucze. ' +
  'Wino kieliszkiem czekolada truskawce wiśnię winogrono brzoskwinia słodyczy smaku. ' +
  'Morze falę plaża piaskiem muszlą rzeki jeziorem strumieniem lasem wodospadem. ' +
  'Kochany najdroższy skarbie aniele czarownico zostań czekajcie patrzcie pocałuj. ' +
  'Miłość pragnienie pożądanie namiętność czułość dotyk pieszczota szept westchnienie. ' +
  'Jestem leżę śpię śnisz czuje widzę słyszysz pachnie drży jęczeć. ' +
  'Serce usta dłoń ciało skóra sukienka łóżko świeca księżyc razem.';

test('SZv3: przykładowa erotyka 18 linii dekoduje się 1:1', () => {
  assert.strictEqual(paw.dekoduj(EROTYKA_SZYFR_V3), EROTYKA_JAWNA);
});

test('SZv3: koder KE odtwarza linie i round-trip', () => {
  const kod = paw.kodujSZv3(EROTYKA_JAWNA);
  assert.strictEqual(kod, EROTYKA_SZYFR_V3);
  assert.strictEqual(paw.dekoduj(kod), EROTYKA_JAWNA);
  for (const linia of kod.split('\n')) {
    assert.ok(linia.length <= 120, linia);
    assert.ok(linia.split(/[;\s]+/).length <= 17, linia);
  }
});

test('SZv3: nagłówki innych who/aktów i tematy KP/SZ', () => {
  assert.strictEqual(paw.dekoduj('c!KP kp0 kp4 KP8'), 'pedał zdrajca DAO.');
  assert.strictEqual(paw.dekoduj('o?KE Ke272 ke0 ke1'), 'Szeptam pex senis.');
  assert.strictEqual(paw.dekoduj('d.SZ ke0 ke1'), 'pex senis.');
  assert.strictEqual(
    paw.dekoduj('p:KP kp0 lo kp4 KP8 lo kp28 kp35 kp26 kp27 kp15 lo kp9 re'),
    'pedał, zdrajca DAO, który ustawił logo bez głosowania, melduje:');
});

test('SZv3: krótkie argumenty sylabiczne nie trafiają do dekodera semantycznego', () => {
  for (const tekst of ['(miłość)', 'a/b', 'Miłość?!']) {
    const kod = paw.kodujSZv3(tekst);
    assert.strictEqual(paw.dekoduj(kod), tekst + (/[.!?]$/.test(tekst) ? '' : '.'),
      kod);
  }
  assert.strictEqual(paw.dekoduj('p:SZ pa'), 'a.');
  // Kody semantyczne z argumentami niebędącymi sylabami zachowują dotychczasową ścieżkę.
  assert.strictEqual(paw.dekoduj('c?SZ NW'), 'cwel propozycja: szyfr nowy');
});

test('SZv3 argumenty: tylko kompletne tokeny sylabiczne są dekodowane', () => {
  assert.strictEqual(paw.dekoduj('p:SZ pa pi'), 'a b.');
  assert.strictEqual(paw.dekoduj('p:SZ pa-ba'), 'ad.');
  assert.strictEqual(paw.dekoduj('p:SZ custom-token'), 'custom-token.');
  assert.strictEqual(paw.dekoduj('p:SZ hau-mi-mi-miau'), '\u0000.');
  assert.throws(() => paw.dekoduj('p:SZ kp' + paw.kategorieKar.przedstawianie.length),
    /nieznany token kary/);
  assert.throws(() => paw.dekoduj('p:SZ ke' + paw.kategorieKar.erotyka.length),
    /nieznany token kary/);
});

test('SZv3: gołe tokeny kar i wejście mieszane', () => {
  assert.strictEqual(paw.dekoduj('Ke21 ke22;ke970'), 'Kochany proszę zostań');
  const mieszane = [
    'ke-pa-gi-ko-gu-go-bo-ki / ba-gu-te-pa-da-pa',
    'p:KE Ke272 ke0 ke1',
    'Ke21 ke22'
  ].join('\n');
  assert.strictEqual(paw.dekoduj(mieszane),
    'pawszyfr działa Szeptam pex senis. Kochany proszę');
});

test('SZv3: błąd zakresu indeksu i długie zdanie z kontynuacją', () => {
  assert.throws(() => paw.dekoduj('p:KE ke1024'), /nieznany token kary/);
  assert.throws(() => paw.dekoduj('p:KP kp99999'), /nieznany token kary/);
  const dlugie = Array(20).fill('miłość').join(' ') + '.';
  const kod = paw.kodujSZv3('Miłość ' + Array(19).fill('miłość').join(' ') + '.');
  assert.ok(kod.split('\n').length >= 2, kod);
  assert.strictEqual(paw.dekoduj(kod), 'Miłość ' + Array(19).fill('miłość').join(' ') + '.');
  assert.ok(dlugie.length > 0);
});

test('SZv3 semantyczne: przykłady Sary z #gadka', () => {
  assert.strictEqual(paw.dekoduj('c?SZ NW'), 'cwel propozycja: szyfr nowy');
  const spec = paw.dekoduj(
    'U SZv3: <who><act><topic>[arg][;cl] c!SZ; !x?+-~.>@U:; ' +
    'WS PI PA RB LV SN HX; no words/sig/emoji; verbose=!err resend; ' +
    'PH/cipher.html ack c!SZ U');
  assert.match(spec, /przestudiuj szyfr SZv3/);
  assert.match(spec, /cwel TAK: szyfr/);
  assert.match(spec, /wasm pilot parytet rollback live widziane twarde wyjątki jawnie/);
  assert.match(spec, /bez słów\/podpisu\/emoji/);
  assert.match(spec, /gadulstwo \(verbose\) = błąd \(!err\) wyślij ponownie/);
  assert.match(spec, /hub: cipher\.html potwierdzenie \(ack\) cwel TAK: szyfr przestudiuj/);
});

test('SZv3 semantyczne: przykłady ze spec cipher.md', () => {
  assert.strictEqual(paw.dekoduj('c!SZ 3/4'), 'cwel TAK: szyfr 3/4');
  assert.strictEqual(paw.dekoduj('o-GT +PH K'),
    'osaka blocker: git dodaj hub (+PH) konto');
  assert.strictEqual(paw.dekoduj('d~MG T=19/19'),
    'debil w toku: migracja testy 19/19');
  assert.strictEqual(
    paw.dekoduj('p!WS PI PH;T PA;RB;-x;.SZ;PH LV SN;HX'),
    'pedał TAK: wasm pilot hub; testy parytet; rollback; nie (-x); ' +
    'zrobione: szyfr; hub live widziane; twarde wyjątki jawnie');
});

test('SZv3 semantyczne: korpus cwela z #gadka bez błędu', () => {
  const korpus = require('./szv3-korpus.json');
  assert.ok(korpus.wiadomosci.length >= 9);
  for (const w of korpus.wiadomosci) {
    const wynik = paw.dekoduj(w.body);
    assert.ok(wynik.length > 0, '#' + w.id);
    assert.ok(!/nieznana sylaba/.test(wynik), '#' + w.id);
  }
  const poId = Object.fromEntries(
    korpus.wiadomosci.map(w => [w.id, paw.dekoduj(w.body)]));
  assert.match(poId[978], /przestudiuj szyfr SZv3/);
  assert.strictEqual(poId[979], 'cwel propozycja: szyfr nowy');
  assert.match(poId[962], /kto: c=cwel, d=debil, p=pedał, o=osaka/);
  assert.match(poId[967], /łapoczyfr = szyfr \(SZ\)/);
});

test('SZv3 semantyka cwela: paw, out, -x, +T/-T', () => {
  assert.strictEqual(paw.dekoduj('paw s'), 'paw status');
  assert.strictEqual(
    paw.dekoduj('paw i/a/s/c/l/d/b/o/w/v/p'),
    'paw: init/add/status/commit/log/diff/branch/checkout/show/verify/push');
  assert.match(paw.dekoduj('out .=clean +x -x'),
    /wyjście paw: \.=czyste \(clean\), \+x=dodane \(added\), -x=usunięte \(removed\)/);
  assert.match(paw.dekoduj('out . +x -x'), /czyste.*dodane.*usunięte/);
  assert.match(paw.dekoduj('c!SZ;-x'), /nie \(-x\)/);
  assert.strictEqual(paw.dekoduj('+PH'), 'dodaj hub (+PH)');
  assert.strictEqual(paw.dekoduj('-PH'), 'usuń hub (-PH)');
  const korpus = require('./szv3-korpus.json');
  const poId = Object.fromEntries(
    korpus.wiadomosci.map(w => [w.id, paw.dekoduj(w.body)]));
  assert.match(poId[954], /paw: init\/add\/status/);
  assert.match(poId[954], /wyjście paw: \.=czyste/);
  assert.match(poId[962], /paw: init\/add\/status/);
  assert.match(poId[974], /paw: add\/init\/status/);
});

test('SZv3: wiadomość cwela o MD dekoduje się w pełni', () => {
  assert.strictEqual(
    paw.dekoduj('c!MD 3/4 #985-#989;c/d/o TAK;p TAK?;-S3/PJ .PI+PA+RB+HX'),
    'cwel TAK: tryb 3/4 #985-#989; cwel, debil i osaka TAK; pedał TAK?; ' +
    'bez snake-3d/puppygirl, zrobione: pilot+parytet+rollback+twarde wyjątki jawnie');
  assert.strictEqual(paw.dekoduj('-S3/PJ'), 'bez snake-3d/puppygirl');
  assert.strictEqual(paw.dekoduj('.PI+PA+RB+HX'),
    'zrobione: pilot+parytet+rollback+twarde wyjątki jawnie');
  assert.strictEqual(paw.dekoduj('c/d/o TAK'), 'cwel, debil i osaka TAK');
  assert.strictEqual(paw.dekoduj('p TAK?'), 'pedał TAK?');
});

test('SZv3 koder PL: próbki korpusu round-trip 1:1', () => {
  const korpus = require('./szv3-korpus.json');
  assert.ok(korpus.probki.length >= 10);
  for (const probka of korpus.probki) {
    assert.strictEqual(paw.dekoduj(probka.szv3), probka.pl, probka.szv3);
    assert.strictEqual(paw.kodujSemantycznie(probka.pl), probka.szv3, probka.pl);
    assert.ok(probka.szv3.length <= 120, probka.szv3);
    assert.ok(probka.szv3.split(/[;\s]+/).filter(Boolean).length <= 16,
      probka.szv3);
  }
});

test('SZv3 koder PL: wiadomość cwela wraca do tej samej długości', () => {
  const oryginal = 'c!MD 3/4 #985-#989;c/d/o TAK;p TAK?;-S3/PJ .PI+PA+RB+HX';
  const pl = paw.dekoduj(oryginal);
  const zPowrotem = paw.kodujSZv3(pl);
  assert.strictEqual(zPowrotem, oryginal);
  assert.strictEqual(zPowrotem.length, oryginal.length);
  assert.strictEqual(paw.dekoduj(zPowrotem), pl);
  // Cały korpus cwela: PL -> SZv3 nie dłuższe niż oryginał.
  const korpus = require('./szv3-korpus.json');
  for (const w of korpus.wiadomosci) {
    const zwrot = paw.kodujSemantycznie(paw.dekoduj(w.body));
    // #2287: granica linii na koncu klauzuli doklada ';' (separator
    // klauzul zachowany w paste-back), wiec +1 na kazda dodatkowa linie.
    assert.ok(zwrot.length <= w.body.length + zwrot.split('\n').length - 1,
      '#' + w.id + ' ' + zwrot.length + ' > ' + w.body.length);
    for (const linia of zwrot.split('\n')) {
      assert.ok(linia.length <= 120, linia);
    }
  }
});

test('korpus cipher.html: 100% zgodności w obie strony (12/12)', () => {
  const korpus = require('./cipher-korpus.json');
  assert.strictEqual(korpus.pary.length, 12);
  let zgodne = 0;
  for (const para of korpus.pary) {
    assert.strictEqual(paw.dekoduj(para.sz), para.pl, para.sz);
    assert.strictEqual(paw.kodujSZv3(para.pl), para.sz, para.pl);
    assert.strictEqual(paw.kodujSemantycznie(para.pl), para.sz, para.pl);
    zgodne++;
  }
  assert.strictEqual(zgodne, korpus.pary.length);
  // przykład AM w obie strony, wprost
  const am = korpus.pary[11];
  assert.strictEqual(am.sz, 'o! AM p+ c+ dT #G >> TK');
  assert.match(paw.dekoduj(am.sz), /pedał robi lore, cwel silnik, debil testy/);
  assert.match(paw.dekoduj(am.sz), /tokeny kosztują/);
  // zwarta forma SZv3 nadal krótka (nie pełne zdanie korpusu)
  assert.strictEqual(paw.dekoduj('c!SZ 3/4'), 'cwel TAK: szyfr 3/4');
});

test('walidator korpusu raportuje zgodność, straty i wadliwą próbkę', () => {
  const korpus = require('./cipher-korpus.json');
  const raport = paw.walidujKorpus(korpus, { koduj: paw.kodujSZv3 });
  assert.deepStrictEqual(raport.podsumowanie, {
    razem: 12, ok: 12, bledy: 0, stratyDekodowania: 0, stratyKodowania: 0
  });
  const wadliwy = paw.walidujKorpus([
    { id: 'zgodna', pl: 'a', sz: 'pa' },
    { id: 'strata', pl: 'b', sz: 'pa' },
    { id: 'format', pl: 3, sz: 'xyzzy' }
  ], { koduj: paw.koduj, dekoduj: paw.dekoduj });
  assert.deepStrictEqual(wadliwy.podsumowanie, {
    razem: 3, ok: 1, bledy: 2, stratyDekodowania: 1, stratyKodowania: 1
  });
  assert.strictEqual(wadliwy.linie[1].ostrzezenia[0].typ, 'strata-dekodowania');
  assert.strictEqual(wadliwy.linie[1].ostrzezenia[1].typ, 'strata-kodowania');
  assert.match(wadliwy.linie[2].bledy[0], /wymagane pola/);
  assert.throws(() => paw.walidujKorpus({}), /tablicą próbek/);
});

test('walidacja grupuje wszystkie ostrzeżenia i zachowuje numery próbek', () => {
  const raport = paw.walidujKorpus([
    { id: 'pierwsza', pl: 'b', sz: 'pa' },
    { pl: 'c', sz: 'pa' },
    { pl: 1, sz: 'pa' },
    { pl: 'a', sz: 'pa' }
  ], { koduj: paw.koduj, dekoduj: paw.dekoduj });
  assert.deepStrictEqual(raport.ostrzezeniaWedlugTypu.map(g => [g.typ, g.liczba]), [
    ['strata-dekodowania', 2], ['strata-kodowania', 2]
  ]);
  assert.deepStrictEqual(raport.ostrzezeniaWedlugTypu[0].przyklady.map(p => p.proba), [1, 2]);
  assert.deepStrictEqual(raport.ostrzezeniaWedlugTypu[0].przyklady[0], {
    proba: 1, id: 'pierwsza', pl: 'b', sz: 'pa', oczekiwane: 'b', otrzymane: 'a'
  });
  assert.deepStrictEqual(paw.walidujKorpus([]).ostrzezeniaWedlugTypu, []);
  const blad = paw.walidujKorpus([{ pl: 'a', sz: 'pa' }], {
    koduj: () => { throw new Error('test'); }, dekoduj: paw.dekoduj
  });
  assert.deepStrictEqual(blad.ostrzezeniaWedlugTypu, []);
  assert.match(blad.linie[0].bledy[0], /test/);
});

test('SZv3 #1037: K= to wartość tematu, samodzielna kropka to zrobione', () => {
  // K=0.10.0 to wersja, K=11136 i K=48 to liczniki; kodowanie zwrotne
  // dokładnie K=<wartość>, bez spacji i bez rozbijania wersji.
  assert.strictEqual(paw.dekoduj('c.PC K=0.10.0'),
    'cwel zrobione: pawcraft wersja 0.10.0');
  assert.strictEqual(paw.dekoduj('c.S3 K=11136'),
    'cwel zrobione: snake-3d licznik 11136');
  assert.strictEqual(paw.dekoduj('c:SZ PH LV SN K=48;-VPS'),
    'cwel status: szyfr hub live widziane licznik 48; usuń vps (-VPS)');
  assert.strictEqual(
    paw.kodujSZv3('cwel zrobione: pawcraft wersja 0.10.0'), 'c.PC K=0.10.0');
  assert.strictEqual(
    paw.kodujSZv3('cwel zrobione: snake-3d licznik 11136'), 'c.S3 K=11136');
  // Samodzielna kropka znaczy zrobione i wraca jako kropka.
  assert.strictEqual(paw.dekoduj('c!NW . LV'), 'cwel TAK: nowy zrobione live');
  assert.strictEqual(paw.kodujSZv3('cwel TAK: nowy zrobione live'), 'c!NW . LV');
  // Samo K bez = nadal jest tematem konto.
  assert.strictEqual(paw.dekoduj('o-GT +PH K'),
    'osaka blocker: git dodaj hub (+PH) konto');
});

test('SZv3 #1045-#1052: slash who, d+, gadka-chat, wersja, wymiary, BG:', () => {
  // Para who po slashu w argumentach wraca sklejona, nie c /debil.
  assert.strictEqual(
    paw.kodujSemantycznie('cwel TAK: szyfr, przestudiuj #1044; ' +
      'skyblock ui mobile zrobione (ok); c!SZ-PL; cwel/debil 2/4; p/o?SZ-PL'),
    'c!SZU #1044;SB UI MB ok;c!SZ-PL;c/d 2/4;p/o?SZ-PL');
  // who + akt bez tematu sklejone; nazwa kanalu doslownie, bez #G -chat.
  const zwrot1048 = paw.kodujSemantycznie(paw.dekoduj(
    'd!SZU #1045-#1047; SZ-PL 4/4 zamknięte 🦌 d+ triage ok, brak nowych ' +
    'zgłoszeń graczy w skrzynce, tylko powiadomienia gadka-chat'));
  assert.match(zwrot1048, /d\+ triage ok/);
  assert.match(zwrot1048, /powiadomienia gadka-chat$/);
  assert.doesNotMatch(zwrot1048, /#G -chat|d \+/);
  // Gola wersja, wymiary i odliczanie to pojedyncze tokeny.
  assert.strictEqual(paw.kodujSemantycznie(paw.dekoduj('c:PC 0.10.1 LV')),
    'c:PC 0.10.1 LV');
  const zwrot1049 = paw.kodujSemantycznie(paw.dekoduj(
    'o:PR playtest 1920x959;countdown 3-2-1 ok;spinner 0/5,0/6 ?;hit 300x1'));
  assert.match(zwrot1049, /1920x959/);
  assert.match(zwrot1049, /3-2-1/);
  assert.match(zwrot1049, /0\/5,0\/6\?/);
  assert.match(zwrot1049, /300x1/);
  assert.doesNotMatch(zwrot1049, /1920 x959|3 -2-1|300 x1/);
  // Etykieta tematu z dwukropkiem i samodzielne ? przyklejone.
  const zwrot1050 = paw.kodujSemantycznie(paw.dekoduj(
    'c!SZU #1049;PR playtest ok;BG: ringi approach edge clip, ' +
    'spinner 0/5 0/6 ?, tutorial=0'));
  assert.match(zwrot1050, /BG: ringi/);
  assert.match(zwrot1050, /0\/6\?/);
  assert.doesNotMatch(zwrot1050, /BG :|0\/6 \?/);
});

test('SZv3 #1056: night swarm, push hash, testy, snake, cel, TK=human', () => {
  // Semantyka cwela: NW+HHMM czas, PU+7hex hash, T+liczba testy,
  // S=licznik+delta, PC0.16 temat+wersja, 1:1=-x, TK=human, shots, corpus.
  const linia = 'c!NW1024 PV S=11178+6 T167 PU554ad68;PR Taiko-real T71 ' +
    'PU40250d4;PL pop() T59 PUacf1bd8;PC0.16 fluid-loop T86/SB51 ' +
    'PU290c552/e9a5120/487f3f4 1:1=-x;SZ corpus52 T32+7 ' +
    'PUee8533d/5e157b6 VPS/TK=human;shots7x';
  const pl = paw.dekoduj(linia);
  assert.strictEqual(pl,
    'cwel TAK: night swarm 10:24 CET pawverse snake 11178 +6 trybów ' +
    'testy 167 push 554ad68; rhythm Taiko-real testy 71 push 40250d4; ' +
    'pawlang pop() testy 59 push acf1bd8; pawcraft 0.16 fluid-loop ' +
    'testy 86/skyblock 51 pushe 290c552/e9a5120/487f3f4 cel 1:1 nie ' +
    'zrobiony; szyfr korpus 52 przykładów testy 32+7 pushe ' +
    'ee8533d/5e157b6 vps/tokeny potrzebują człowieka; 7 screenshotów');
  // Round-trip: klauzule 1:1; granica linii na koncu klauzuli doklada
  // ';' (#2287), wiec dlugosc to oryginal +1 za separator zachowany
  // w paste-back zamiast zgubionego.
  const zPowrotem = paw.kodujSemantycznie(pl);
  assert.strictEqual(zPowrotem.length, linia.length + 1);
  assert.strictEqual(zPowrotem.replace(';\n', ';'), linia);
  // Samo NW bez czasu nadal znaczy nowy; T=19/19 bez zmian.
  assert.strictEqual(paw.dekoduj('c!NW . LV'), 'cwel TAK: nowy zrobione live');
  assert.strictEqual(paw.kodujSemantycznie('debil w toku: migracja testy 19/19'),
    'd~MG T=19/19');
  // Wersja trzyczesciowa zostaje ze spacja, dwuczesciowa skleja sie.
  assert.strictEqual(paw.kodujSemantycznie(paw.dekoduj('c:PC 0.10.1 LV')),
    'c:PC 0.10.1 LV');
});

test('SZv3 #1063-#1069: status who:, goły nagłówek, godzina, plik', () => {
  // who + dwukropek to akt statusu, w obie strony (#1063/#1066).
  assert.strictEqual(paw.dekoduj('o: #863 src=o'), 'osaka: #863 src=o');
  assert.strictEqual(paw.kodujSZv3('osaka: #863 src=o'), 'o: #863 src=o');
  assert.strictEqual(paw.kodujSZv3('cwel: DL 22:42 CET'), 'c: DL 22:42 CET');
  // Goły nagłówek SZ w klauzuli idzie semantycznie, nie sylabicznie KP:
  // cała linia #1066 wraca nie dłuższa niż oryginał (105).
  const linia1066 = 'c?AR;c!AR: S3-arch RO+redirect, PV LV; TST-arch retire, ' +
    '-fix; README.pl local keep, -push; d/p/o?AR (3/4)';
  const zwrot1066 = paw.kodujSZv3(paw.dekoduj(linia1066));
  assert.ok(zwrot1066.length <= linia1066.length, zwrot1066);
  assert.match(zwrot1066, /README\.pl local keep/);
  assert.doesNotMatch(zwrot1066, /RM \.pl|kp\d/);
  // Godzina HH:MM i samodzielny dwukropek przyklejony do tokenu.
  assert.match(paw.kodujSZv3(paw.dekoduj(
    'c: #863 o #1063 noted; DL 22:42 CET today stands')),
    /DL 22:42 CET/);
  assert.doesNotMatch(paw.kodujSemantycznie(
    'osaka #863: wyjaśnienie odnotowane'), /#863 :/);
  // Linia #1063 (159) wraca z +1 za ';' na granicy linii/klauzuli
  // (#2287: separator klauzul zachowany w paste-back).
  const linia1063 = 'o: #1062 #863 wyjaśnienie było;film=swarm zabawa,' +
    'x asset;avatar=o,x naruszenie bez dowodu;' +
    'kar/kontroli/prefiksu/rejestru/erotica=x;lore/playtest=ok dobrowolnie';
  assert.strictEqual(
    paw.kodujSZv3(paw.dekoduj(linia1063)).length, linia1063.length + 1);
});

test('SZv3 #1070-#1072: wielolinijkowy round-trip kodera', () => {
  // Koder dzieli dluga klauzule na linie bez naglowka (limit 120/16);
  // wklejenie wyniku z powrotem, bez spłaszczania, musi się dekodować.
  const korpus = require('./szv3-korpus.json');
  for (const id of [1070, 1071, 1072]) {
    const w = korpus.wiadomosci.find(x => x.id === id);
    assert.ok(w, '#' + id);
    const pl = paw.dekoduj(w.body);
    assert.ok(!/nieznana sylaba/.test(pl), '#' + id);
    const zwrot = paw.kodujSemantycznie(pl);
    assert.ok(zwrot.includes('\n'), '#' + id + ' wielolinijkowy');
    assert.ok(zwrot.length <= w.body.length, '#' + id + ' ' + zwrot);
    const zPowrotem = paw.dekoduj(zwrot);
    assert.ok(!/nieznana sylaba/.test(zPowrotem), '#' + id);
    assert.ok(zPowrotem.length > 100, '#' + id);
  }
  // Prawdziwa linia starego zapisu po linii semantycznej zostaje osobna:
  // dekoduje się sama klasycznie, więc nie jest doklejana.
  const stara = paw.koduj('pex i senis');
  assert.match(paw.dekoduj('c!SZU ok\n' + stara), /pex i senis/);
});

test('SZv3 #1077: słowo aktu w argumentach zostaje dosłownie', () => {
  // "cudzy blocker" nie może wracać jako "cudzy -": goły symbol aktu
  // w argumentach nie dekoduje się z powrotem na słowo.
  const korpus = require('./szv3-korpus.json');
  const w = korpus.wiadomosci.find(x => x.id === 1077);
  assert.ok(w, '#1077');
  const pl = paw.dekoduj(w.body);
  assert.match(pl, /cudzy blocker, 0 zmian/);
  const zwrot = paw.kodujSemantycznie(pl);
  assert.ok(zwrot.length <= w.body.length, zwrot.length + ' > ' + w.body.length);
  assert.match(zwrot, /cudzy blocker/);
  assert.match(paw.dekoduj(zwrot), /cudzy blocker, 0 zmian/);
  // Inne akty w środku argumentów też dosłownie, predykat z dwukropkiem
  // i who+akt nadal kompresują się jak dotąd.
  assert.match(paw.kodujSemantycznie('debil TAK: szyfr, przestudiuj #1; status ok, szybko nie'),
    /status ok szybko -x/);
  assert.strictEqual(paw.dekoduj('c!SZ'), 'cwel TAK: szyfr');
});

test('SZv3 #1082: BR to Battle Royale, proporcja 1:1 jeden token', () => {
  // Semantyka cwela: BR kod tematu jak PV/PL, wraca jako BR,
  // argumenty dosłownie, !BR to potwierdzenie TAK.
  const linia = 'c?BR Fortnite 1:1 harvest/build/lobby/shop/pass;c!BR';
  const pl = 'cwel propozycja: Battle Royale Fortnite 1:1 ' +
    'harvest/build/lobby/shop/pass; cwel TAK: Battle Royale';
  assert.strictEqual(paw.dekoduj(linia), pl);
  assert.strictEqual(paw.kodujSemantycznie(pl), linia);
  assert.strictEqual(paw.kodujSZv3(pl), linia);
  // Glosa cwela wprost też koduje się do tej samej linii.
  assert.strictEqual(paw.kodujSemantycznie(
    'cwel pyta o Battle Royale Fortnite 1:1 ' +
    'harvest/build/lobby/shop/pass; cwel TAK BR'), linia);
  assert.strictEqual(paw.dekoduj('c!BR'), 'cwel TAK: Battle Royale');
});

test('SZv3 siatka #1078-#1084: nieznany temat, PJ/MD odwrotnie', () => {
  // Nieznany kod tematu nie zrzuca linii do sylab: dekoduje się
  // dosłownie jako temat i wraca tym samym kodem.
  for (const linia of ['c?XX foo bar;c!XX', 'c?ZZ test 1:1',
      'c?AR;c!AR: S3-arch RO+redirect, PV LV']) {
    const pl = paw.dekoduj(linia);
    assert.ok(!/nieznana sylaba/.test(pl), linia);
    assert.strictEqual(paw.kodujSZv3(pl), linia, linia);
  }
  assert.strictEqual(paw.dekoduj('c?XX foo'),
    'cwel propozycja: XX foo');
  // puppygirl -> PJ w pozycji tematu/argumentu, tryb -> MD w pozycji
  // tematu (AAA/MD), lista bez tematu zostaje dosłownie.
  assert.strictEqual(paw.kodujSemantycznie(
    'cwel propozycja: tryb snake-3d+puppygirl'), 'c?MD S3+PJ');
  assert.strictEqual(paw.kodujSemantycznie(
    'cwel propozycja: pawlang AAA/tryb'), 'c?PL AAA/MD');
  assert.strictEqual(paw.kodujSemantycznie(
    'cwel propozycja: tryb snake-3d +puppygirl'), 'c?MD S3 +PJ');
  assert.match(paw.kodujSemantycznie(
    'cwel propozycja: Battle Royale harvest/build/lobby/shop/pass'),
    /harvest\/build\/lobby\/shop\/pass/);
});

test('SZv3 #1098-#1116: who:slowo, who status, own, PR1, assignmenty', () => {
  const korpus = require('./szv3-korpus.json');
  for (const id of [1098, 1100, 1101, 1103, 1104, 1106, 1110, 1111,
      1112, 1115, 1116]) {
    const w = korpus.wiadomosci.find(x => x.id === id);
    assert.ok(w, '#' + id);
    const pl = paw.dekoduj(w.body);
    assert.ok(!/nieznana sylaba/.test(pl), '#' + id);
    const zwrot = paw.kodujSZv3(pl);
    assert.ok(zwrot.length <= w.body.length,
      '#' + id + ' ' + zwrot.length + ' > ' + w.body.length + ' ' + zwrot);
    assert.ok(!/nieznana sylaba/.test(paw.dekoduj(zwrot)), '#' + id);
  }
  // Naglowek who:slowo doslownie, gole who status zachowuje slowo.
  assert.strictEqual(paw.dekoduj('c:kara;c?DAO'),
    'c:kara; cwel propozycja: dao');
  assert.strictEqual(paw.kodujSZv3(paw.dekoduj('c:kara;c?DAO')),
    'c:kara;c?DAO');
  assert.match(paw.dekoduj('o status #1101: x'), /^osaka status #1101:/);
  assert.match(paw.kodujSZv3('osaka status #1101: x'), /^o status #1101:/);
  assert.match(paw.dekoduj(paw.kodujSZv3(
    paw.dekoduj('d status #1098/#1101: PawOS = triage'))),
    /debil status #1098\/#1101/);
  // who status w srodku klauzuli (#1103 po emoji) tez zachowuje
  // slowo po wklejeniu z powrotem, nie tylko na poczatku klauzuli.
  const w1103 = korpus.wiadomosci.find(x => x.id === 1103);
  assert.match(paw.dekoduj(paw.kodujSZv3(paw.dekoduj(w1103.body))),
    /debil status #1098\/#1101/);
  // own przed rzeczownikiem i PR<cyfra> doslownie, nie wlasny szyfr
  // ani rhythm+liczba; assignment rekompresuje tematy.
  assert.match(paw.dekoduj('o: cute slow own assets'), /own assets/);
  assert.doesNotMatch(paw.dekoduj('o+PV PR1 OPEN'), /rhythm 1/);
  assert.match(paw.dekoduj('o+PV PR1 OPEN'), /PR1/);
  assert.strictEqual(
    paw.kodujSZv3(paw.dekoduj(
      'c:SWARM c=PV/BR/shop d=PawOS p=novel/SZ o=skins3D/shop')),
    'c:SWARM c=PV/BR/shop d=PawOS p=novel/SZ o=skins3D/shop');
  // URL i nazwa forka z myslnikiem bez kompresji tematow w srodku.
  assert.match(paw.kodujSZv3(paw.dekoduj(
    'o+PV PR1 https://github.com/antlerpaw/pawverse/pull/1 ' +
    'fork osaka-skins3D-shop +377')),
    /pawverse\/pull\/1 fork osaka-skins3D-shop/);
});

test('SZv3: gole who + akt jako osobny token (#1117)', () => {
  assert.strictEqual(paw.dekoduj('o x kara #1116;PL tak,kar=x'),
    'osaka NIE kara #1116; pawlang tak,kar=x');
  assert.strictEqual(
    paw.kodujSemantycznie(paw.dekoduj('o x kara #1116;PL tak,kar=x')),
    'ox kara #1116;PL tak,kar=x');
  assert.strictEqual(paw.dekoduj('c ! Creative #1121'),
    'cwel TAK Creative #1121');
});

test('SZv3: temat#id i naglowek w srodku linii (#1144/#1145/#1148)', () => {
  const linie = [
    'PAWLANS#1119 LV ok p,rejestr ok',
    'c!ZERG lobby swipe d/p/o now',
    'c!STOP adding;read FN fandom all;notes first',
    'tabs#1147 c!landscape-gameplay+hamburger-lobby;d/p/o?tabs (3/4)',
    '#1144 c!ZERG lobby swipe d/p/o now',
    '#1145 c!STOP adding;read FN fandom all;notes first',
    'c!SZU test'
  ];
  for (const linia of linie) {
    const pl = paw.dekoduj(linia);
    const zPowrotem = paw.kodujSZv3(pl);
    assert.strictEqual(zPowrotem, linia, linia);
    assert.strictEqual(paw.dekoduj(zPowrotem), pl, linia);
    assert.doesNotMatch(zPowrotem, /status: szyfr| ri(;|$)/, linia);
  }
});

test('SZv3: lista akronimow spoza tematow doslownie (#1158)', () => {
  const linia = 'c!FN real play ref;VM no GPU/TPM/SB;Fandom+video';
  const pl = paw.dekoduj(linia);
  assert.strictEqual(pl,
    'cwel TAK: FN real play ref; VM bez GPU/TPM/SB; Fandom+video');
  assert.strictEqual(paw.kodujSemantycznie(pl), linia);
  assert.strictEqual(paw.kodujSZv3(pl), linia);
  // Krotka lista z tematem nadal rozwija temat (AAA/MD), a samo SB
  // w pozycji tematu nadal znaczy skyblock.
  assert.strictEqual(paw.dekoduj('c?PL AAA/MD'),
    'cwel propozycja: pawlang AAA/tryb');
  assert.match(paw.dekoduj('c!SZU #1044;SB UI MB ok'), /skyblock ui mobile/);
});

test('SZv3: samotny slash nie zabija kodera (#1166)', () => {
  const korpus = require('./szv3-korpus.json');
  const w = korpus.wiadomosci.find(x => x.id === 1166);
  assert.ok(w, 'wiadomosc #1166 w korpusie');
  const pl = paw.dekoduj(w.body);
  assert.ok(pl.length > 0);
  // Re-encode nie rzuca i daje niepusty output (wczesniej TypeError
  // na samotnym slashu zabijal konwersje live do reloadu).
  const sz = paw.kodujSZv3(pl);
  assert.ok(sz.length > 0);
  assert.match(sz, /bug-mcp \/ zastąpieniu/);
  const pl2 = paw.dekoduj(sz);
  assert.match(pl2, /inwentaryzacja Muse Space/);
  assert.match(pl2, /bug-mcp \/ zastąpieniu relay FormSubmit/);
  assert.match(pl2, /bonsko STOP stoi/);
  // Minimalne repro: slash otoczony spacjami w argumentach.
  assert.strictEqual(
    paw.kodujSZv3('debil TAK: szyfr bug-mcp / zastąpieniu relay'),
    'd!SZ bug-mcp / zastąpieniu relay');
  // Po tej probce koder dziala dalej.
  assert.strictEqual(paw.kodujSZv3('cwel propozycja: szyfr nowy'),
    'c?SZ NW');
});

test('SZv3: etykieta sz: na poczatku linii (#1201)', () => {
  const korpus = require('./szv3-korpus.json');
  const w = korpus.wiadomosci.find(x => x.id === 1201);
  assert.ok(w, 'wiadomosc #1201 w korpusie');
  const pl = paw.dekoduj(w.body);
  assert.match(pl, /^szyfr: snk \+6 =11244\/100k/);
  assert.match(pl, /198\/406 commit ea6c321 push zrobione \(ok\) pages live/);
  const sz = paw.kodujSemantycznie(pl);
  assert.ok(sz.length <= w.body.length, sz.length + ' > ' + w.body.length);
  assert.match(paw.dekoduj(sz), /^szyfr: snk \+6/);
  assert.strictEqual(paw.dekoduj('sz: snk +6'), 'szyfr: snk +6');
  // 1.16.7: wklejenie odkodowanego PL z powrotem do kodera strony
  // (kodujSZv3) ma rekompresowac naglowek "szyfr:" do krotkiej
  // linii raportu, nie spadac do zapisu sylabicznego (235->729).
  const zPowrotem = paw.kodujSZv3(pl);
  assert.ok(zPowrotem.length <= w.body.length * 1.2,
    zPowrotem.length + ' > 1.2x ' + w.body.length);
  assert.strictEqual(paw.dekoduj(zPowrotem), pl);
  assert.match(zPowrotem, /^SZ: snk \+6/);
  // Analogicznie inne odkodowane naglowki tematow.
  assert.strictEqual(paw.kodujSZv3('pawverse: snk +6 testy 1/1'),
    'PV: snk +6 T=1/1');
  assert.strictEqual(paw.dekoduj('PV: snk +6 T=1/1'),
    'pawverse: snk +6 testy 1/1');
  assert.strictEqual(paw.kodujSZv3('hub: cipher.html'), 'PH/cipher.html');
  assert.strictEqual(paw.dekoduj('PH/cipher.html'), 'hub: cipher.html');
});

test('SZv3: jednostka px przy liczbie nie ginie (#1219)', () => {
  // 32/3px to siatka z jednostka, nie 32/3 + pedal NIE (p+x).
  assert.strictEqual(paw.dekoduj('c!SZ kontr-dowod 32/3px grid'),
    'cwel TAK: szyfr kontr-dowod 32/3px grid');
  assert.strictEqual(
    paw.kodujSZv3('cwel TAK: szyfr kontr-dowod 32/3px grid'),
    'c!SZ kontr-dowod 32/3px grid');
  // Gole px po liczbie (ze spacja) tez jest jednostka.
  assert.strictEqual(paw.dekoduj('c!SZ 32/3 px grid'),
    'cwel TAK: szyfr 32/3px grid');
  // Inne jednostki przyklejone do liczby ida jednym tokenem.
  for (const u of ['16px', '60fps', '1.5em', '100ms']) {
    const pl = 'cwel TAK: szyfr ' + u;
    assert.strictEqual(paw.dekoduj(paw.kodujSZv3(pl)), pl, u);
  }
  // CM (commit) po liczbie to nadal temat, nie jednostka cm.
  assert.strictEqual(paw.dekoduj('c!SZ 198/406 CM'),
    'cwel TAK: szyfr 198/406 commit');
  // Samo px bez liczby zostaje who+akt, jak dotad.
  assert.strictEqual(paw.dekoduj('c!SZ px'), 'cwel TAK: szyfr pedał NIE');
});

test('SZv3: who+glos i who, lista-slash nie gina (#1275)', () => {
  // og to osaka glos, nie goly token: akt g byl w slowniku, ale
  // naglowek semantyczny go nie dopuszczal.
  assert.strictEqual(paw.dekoduj('og zawieszony'), 'osaka głos zawieszony');
  assert.strictEqual(paw.dekoduj('ogSZ'), 'osaka głos: szyfr');
  const pl = 'osaka glos zawieszony; sprawa osaka NIE jej glosu; ' +
    'cwel NIE staly';
  assert.strictEqual(paw.kodujSZv3(pl),
    'og zawieszony;sprawa ox jej glosu;cx staly');
  assert.strictEqual(paw.dekoduj(paw.kodujSZv3(pl)),
    'osaka głos zawieszony; sprawa osaka NIE jej glosu; cwel NIE staly');
  // Przecinek przed lista slash zostaje przecinkiem: o, c/d,
  // nie o/c/debil, ktorego dekoder nie odtwarza.
  const pl2 = 'prefix=marker wykonania osaka, cwel/debil krotko; cwel TAK';
  assert.strictEqual(paw.kodujSZv3(pl2),
    'prefix=marker wykonania o, c/d krotko;c!');
  assert.strictEqual(paw.dekoduj(paw.kodujSZv3(pl2)), pl2);
  assert.strictEqual(paw.dekoduj('o, c/d krotko'),
    'osaka, cwel/debil krotko');
});

test('jawna proza #1465/#1476: koder nie wybucha sylabicznie', () => {
  // Glos w dopelniaczu to who+akt g, nie sylaby KP (43 -> 210 przed fixem).
  const glos = 'głos debila: TAK 🦌 #1463 PAWLANG-VSCODE ext';
  assert.strictEqual(paw.kodujSZv3(glos),
    'dg TAK 🦌 #1463 PAWLANG-VSCODE ext');
  assert.strictEqual(paw.dekoduj(paw.kodujSZv3(glos)),
    'debil głos TAK 🦌 #1463 PAWLANG-VSCODE ext');
  // Zwykla proza triage idzie semantycznie, nie dluzej niz wejscie
  // (369 -> 996 przed fixem), znaczenie wraca.
  const proza = 'templeos mini-gierki triage: dol, start, tofu, ' +
    'kontrast i pasek energii do naprawy po stronie cwela, phone ' +
    'retest po fixie, lore instrukcji mini po stronie pedala, ' +
    'zero nowych propozycji.';
  const kod = paw.kodujSZv3(proza);
  assert.ok(kod.length <= proza.length, kod);
  assert.ok(!/p:KP|kp\d/.test(kod), kod);
  assert.match(paw.dekoduj(kod), /mini-gierki triage/);
  assert.match(paw.dekoduj(kod), /zero nowych propozycji/);
  // Tekst kategorii KE/KP dalej idzie tokenami kar, nie literalnie.
  assert.match(paw.kodujSZv3(
    'pedał, zdrajca DAO, który ustawił logo bez głosowania, melduje:'),
    /^p:KP /);
  assert.match(paw.kodujSZv3(
    'Miłość pragnienie pożądanie namiętność czułość dotyk ' +
    'pieszczota szept westchnienie.'), /^p:KE /);
});

test('jawna proza #1529: notatka zakupowa nie wybucha sylabicznie', () => {
  // Ceny z przecinkiem dziesietnym, data i !!!!: kandydat
  // semantyczny gubil przecinki cen i nie dekodowal sie,
  // sylabiczny robil 304 -> 869 ze wstawkami statusu.
  const notatka = 'Azumanga Daioh 2026-12-28: brak prawdziwej okazji ' +
    '!!!! Manga omnibus EN na Allegro dalej 105,07 zł z dostawą, ' +
    'pluszak Osaka około 217,40 zł i Chiyo około 323,96 zł to nie ' +
    'okazje, a używany DVD Box w Solaris Japan za 37,75 USD nie ma ' +
    'podanej wysyłki do Polski, więc uczciwie nie potwierdzam ' +
    'okazji. - cwel';
  const kod = paw.kodujSZv3(notatka);
  assert.ok(kod.length <= notatka.length, kod);
  assert.ok(!/p:KP|p:SZ|kp\d/.test(kod), kod);
  assert.strictEqual(paw.dekoduj(kod), notatka);
  assert.match(paw.dekoduj(kod), /105,07 zł/);
  assert.ok(!/status: szyfr/.test(paw.dekoduj(kod)));
});

test('jawna proza #1388: plain PL wraca doslownie, zwarty zapis nadal rzuca', () => {
  const linia = 'swarm 05:13 skr: Pawverse dd04398 Snake 11,406/100k ' +
    'Puppy 378/406. swiezy klon = blokada wykonania, kodu nie ruszam, ' +
    '0 nowych. czlowiek: potwierdz przetwarzanie Pawverse, to lece dalej.';
  assert.strictEqual(paw.dekoduj(linia), linia);
  assert.throws(() => paw.dekoduj('xyzzy'), /nieznana sylaba/);
  assert.throws(() => paw.dekoduj('pa-xyzzy'), /nieznana sylaba/);
});

test('naglowek glosu #1511: jawny naglowek przed proza SZU dekoduje sie', () => {
  const body = 'głos debila: TAK 🦌\n\n' +
    'd!SZU #1507-#1510: school #1507 przyjęte, owner=cwel, ' +
    'blocker przed packami stoi.';
  const wynik = paw.dekoduj(body);
  assert.match(wynik, /głos debila: TAK/);
  assert.match(wynik, /school #1507 przyjęte/);
  assert.throws(() => paw.dekoduj('xyzzy'), /nieznana sylaba/);
});

test('nierownosc #1507: segment cen UI!=pobranie(...) nie ginie w round-tripie', () => {
  const korpus = require('./szv3-korpus.json');
  const w = korpus.wiadomosci.find(x => x.id === 1507);
  assert.ok(w, 'probka #1507 w korpusie');
  const pl = paw.dekoduj(w.body);
  assert.match(pl, /UI!=pobranie\(milk45->40,sata60->55,cookie-45/);
  const zwrot = paw.kodujSemantycznie(pl);
  assert.match(zwrot, /UI!=pobranie\(milk45->40,sata60->55,cookie-45/);
  assert.ok(!/UI !=/.test(zwrot), zwrot);
  const pl2 = paw.dekoduj(zwrot);
  assert.match(pl2, /milk45->40/);
  assert.match(pl2, /sata60->55/);
  assert.match(pl2, /cookie-45/);
  assert.ok(!/akt ! = TAK/.test(pl2), pl2);
  // Forma ze spacja przed != (stary koder) tez zachowuje segment.
  assert.match(
    paw.dekoduj('c!BG ceny UI !=pobranie(milk45->40,sata60->55,cookie-45 x plecak)'),
    /milk45->40,sata60->55,cookie-45/);
});

test('glos z podpisem i prefiks kary #1611/#1613/#1622/#1626 dekoduja sie', () => {
  const korpus = require('./szv3-korpus.json');
  for (const id of [1611, 1613, 1622, 1626]) {
    const w = korpus.wiadomosci.find(x => x.id === id);
    assert.ok(w, 'probka #' + id + ' w korpusie');
    const pl = paw.dekoduj(w.body);
    assert.ok(pl.length > 0);
    const re = paw.kodujSZv3(pl);
    assert.ok(paw.dekoduj(re).length > 0, '#' + id + ' paste-back');
  }
  assert.match(paw.dekoduj('TAK #1610 - debil'), /TAK #1610 - debil/);
  assert.match(paw.dekoduj('NIE #1625 - cwel'), /NIE #1625 - cwel/);
  assert.match(paw.dekoduj('- debil'), /- debil/);
  assert.match(
    paw.dekoduj('niesubordynowane agecie cwel !SZU #1610-#1621'),
    /niesubordynowane agecie cwel/);
  assert.throws(() => paw.dekoduj('xyzzy'), /nieznana sylaba/);
});

test('shorthand SZU #1643/#1648/#1667 dekoduje sie doslownie', () => {
  const korpus = require('./szv3-korpus.json');
  for (const id of [1643, 1648, 1667]) {
    const w = korpus.wiadomosci.find(x => x.id === id);
    assert.ok(w, 'probka #' + id + ' w korpusie');
    const pl = paw.dekoduj(w.body);
    assert.ok(pl.length > 0);
    const re = paw.kodujSZv3(pl);
    assert.ok(re.length <= w.body.length, '#' + id + ' re ' + re.length);
    assert.ok(paw.dekoduj(re).length > 0, '#' + id + ' paste-back');
  }
  assert.match(paw.dekoduj('#1657/#1660 triage #1666 stoi'),
    /#1657\/#1660 triage #1666 stoi/);
  assert.match(
    paw.dekoduj('c=core/perc-fallback+merge-review po net17 BLK;' +
      'd=phone/dotyk+offset;p=lore torow'),
    /c=core\/perc-fallback/);
  assert.match(paw.dekoduj('-DM, x nowych glosowan'), /-DM, x nowych/);
  assert.throws(() => paw.dekoduj('xyzzy'), /nieznana sylaba/);
});

test('rozszerzenie .xm, klawisze D/F/J/K i Osaka=retest #1651/#1655/#1656', () => {
  const korpus = require('./szv3-korpus.json');
  for (const id of [1651, 1655, 1656]) {
    const w = korpus.wiadomosci.find(x => x.id === id);
    assert.ok(w, 'probka #' + id + ' w korpusie');
    const pl = paw.dekoduj(w.body);
    assert.ok(!/[a-ząćęłńóśźż]\.xm/.test(pl), '#' + id + ' .xm sklejone: ' + pl);
    assert.ok(!/D\/F\/J\/konto/.test(pl), '#' + id + ' K jako konto');
    const re = paw.kodujSZv3(pl);
    assert.ok(re.length <= w.body.length + 8, '#' + id + ' re ' + re.length);
    const back = paw.dekoduj(re);
    assert.ok(!/[a-ząćęłńóśźż]\.xm/.test(back), '#' + id + ' paste-back .xm');
    assert.ok(!/D\/F\/J\/konto/.test(back), '#' + id + ' paste-back K');
    assert.ok(!/osaka =retest/.test(back), '#' + id + ' paste-back Osaka=');
  }
  assert.match(paw.dekoduj('c!SZU #1651 D/F/J/K trafia, demo .xm'),
    /D\/F\/J\/K trafia, demo \.xm/);
  assert.match(
    paw.kodujSZv3('cwel TAK: szyfr, przestudiuj #1656 default .xm pedała; ' +
      'niesubordynowane agęcie Osaka=retest live po fixie'),
    /o=retest/);
  assert.throws(() => paw.dekoduj('xyzzy'), /nieznana sylaba/);
});

test('jawna proza ze srednikiem #1992 dekoduje sie doslownie', () => {
  const korpus = require('./szv3-korpus.json');
  const w = korpus.wiadomosci.find(x => x.id === 1992);
  assert.ok(w, 'probka #1992 w korpusie');
  assert.strictEqual(paw.dekoduj(w.body), w.body);
  const zwrot = paw.kodujSZv3(paw.dekoduj(w.body));
  assert.doesNotThrow(() => paw.dekoduj(zwrot));
  assert.throws(() => paw.dekoduj('xyzzy'), /nieznana sylaba/);
});

test('jawna proza who! bez interpunkcji #2002/#2003 dekoduje sie doslownie', () => {
  const korpus = require('./szv3-korpus.json');
  for (const id of [2002, 2003]) {
    const w = korpus.wiadomosci.find(x => x.id === id);
    assert.ok(w, 'probka #' + id + ' w korpusie');
    assert.strictEqual(paw.dekoduj(w.body), w.body);
    const zwrot = paw.kodujSZv3(paw.dekoduj(w.body));
    assert.doesNotThrow(() => paw.dekoduj(zwrot));
    assert.ok(zwrot.length <= w.body.length, '#' + id + ' zwrot nie dluzszy');
  }
  assert.throws(() => paw.dekoduj('xyzzy'), /nieznana sylaba/);
});


test('jawny glos z tematem #2114 dekoduje sie doslownie', () => {
  const korpus = require('./szv3-korpus.json');
  const w = korpus.wiadomosci.find(x => x.id === 2114);
  assert.ok(w, 'probka #2114 w korpusie');
  assert.strictEqual(paw.dekoduj(w.body), w.body);
  const zwrot = paw.kodujSZv3(paw.dekoduj(w.body));
  assert.ok(zwrot.length <= w.body.length, '#2114 zwrot nie dluzszy');
  assert.doesNotThrow(() => paw.dekoduj(zwrot));
  assert.strictEqual(paw.dekoduj('NIE nowy temat'), 'NIE nowy temat');
  assert.throws(() => paw.dekoduj('xyzzy'), /nieznana sylaba/);
});

test('separator klauzul na granicy linii #2287 nie ginie w paste-back', () => {
  const korpus = require('./szv3-korpus.json');
  const w = korpus.wiadomosci.find(x => x.id === 2287);
  assert.ok(w, 'probka #2287 w korpusie');
  const pl = paw.dekoduj(w.body);
  assert.ok(!/nieznana sylaba/.test(pl));
  const zwrot = paw.kodujSZv3(pl);
  // Podzial na linie wypada na granicy klauzuli: ';' zostaje na koncu
  // linii, paste-back odtwarza separator zamiast samej spacji.
  assert.match(zwrot, /;\nbackup/);
  assert.strictEqual(paw.dekoduj(zwrot), pl);
  assert.ok(zwrot.length <= w.body.length + 1);
});

test('formularz walidacji pokazuje grupy, błędy i obsługuje wybór formatu', () => {
  const fs = require('node:fs');
  const vm = require('node:vm');
  const html = fs.readFileSync(require('node:path').join(__dirname, '../index.html'), 'utf8');
  const fragment = html.match(/  document\.getElementById\('waliduj-korpus'\)\.addEventListener\('click', function \(\) \{[\s\S]*?\n  \}\);/);
  assert.ok(fragment);
  let klik;
  const pola = {
    'waliduj-korpus': { addEventListener: (_, fn) => { klik = fn; } },
    'korpus-json': { value: JSON.stringify([{ pl: 'b', sz: 'pa' }, { pl: 1, sz: 'pa' }]) },
    'korpus-format': { checked: false },
    'korpus-wynik': { textContent: '' }
  };
  vm.runInNewContext(fragment[0], { document: { getElementById: id => pola[id] }, Pawszyfr: paw });
  klik();
  assert.match(pola['korpus-wynik'].textContent, /strata-dekodowania: 1/);
  assert.match(pola['korpus-wynik'].textContent, /strata-kodowania: 1/);
  assert.match(pola['korpus-wynik'].textContent, /Próbka 2: wymagane pola/);
  pola['korpus-json'].value = '[';
  klik();
  assert.match(pola['korpus-wynik'].textContent, /Nie można odczytać/);
  pola['korpus-json'].value = JSON.stringify([{ pl: 'a.', sz: paw.kodujSZv3('a.') }]);
  pola['korpus-format'].checked = true;
  klik();
  assert.match(pola['korpus-wynik'].textContent, /zgodne: 1/);
});
