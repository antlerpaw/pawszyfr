'use strict';
const test = require('node:test');
const assert = require('node:assert');
const paw = require('../pawszyfr.js');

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

test('przykład ze słownika', () => {
  // a = pa, więc samo "a" koduje się jako "pa"
  assert.strictEqual(paw.koduj('a'), 'pa');
  assert.strictEqual(paw.dekoduj('pa'), 'a');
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
