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
