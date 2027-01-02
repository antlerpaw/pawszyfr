'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const path = require('node:path');
const paw = require('../pawszyfr.js');
const cli = path.join(__dirname, '..', 'cli.js');
const run = (args, input) => spawnSync(process.execPath, [cli, ...args], { input, encoding: 'utf8' });

test('CLI koduje i dekoduje stdin bez zmiany białych znaków', () => {
  const input = 'pex i senis 🐾\n\n';
  const encoded = run(['koduj'], input);
  assert.equal(encoded.status, 0);
  assert.equal(encoded.stdout, paw.koduj(input));
  const decoded = run(['dekoduj'], encoded.stdout);
  assert.equal(decoded.status, 0);
  assert.equal(decoded.stdout, input);
  assert.equal(run(['koduj', '--szv3'], 'pex i senis').stdout, paw.kodujSZv3('pex i senis'));
});

test('CLI waliduje korpus z pliku i raportuje niezgodności', () => {
  const report = run(['korpus', '--szv3', path.join(__dirname, 'cipher-korpus.json')]);
  assert.equal(report.status, 0, report.stderr);
  assert.equal(JSON.parse(report.stdout).podsumowanie.bledy, 0);
  const mismatch = run(['korpus'], JSON.stringify([{ pl: 'a', sz: 'pi' }]));
  assert.equal(mismatch.status, 1);
  assert.equal(JSON.parse(mismatch.stdout).podsumowanie.bledy, 1);
});

test('CLI dekoduje wsadowo wszystkie linie i raportuje błędy', () => {
  const input = 'pa\r\nxyzzy\r\np:KE ke0\r\n';
  const result = run(['dekoduj-wsadowo'], input);
  assert.equal(result.status, 1, result.stderr);
  assert.deepEqual(JSON.parse(result.stdout), paw.dekodujWsadowo(input));
  const success = run(['dekoduj-wsadowo'], 'pa\np:KE ke0');
  assert.equal(success.status, 0, success.stderr);
  assert.equal(JSON.parse(success.stdout).podsumowanie.ok, 2);
  assert.equal(run(['dekoduj-wsadowo', '--szv3'], '').status, 2);
  assert.equal(run(['dekoduj-wsadowo', 'brak-pliku'], '').status, 1);
});

test('CLI zgłasza błędy danych i argumentów', () => {
  assert.equal(run(['--help']).status, 0);
  assert.equal(run(['korpus'], '{').status, 1);
  assert.equal(run(['dekoduj'], 'xyzzy').status, 1);
  assert.equal(run(['koduj', '--bad'], '').status, 2);
  assert.equal(run(['dekoduj', '--szv3'], '').status, 2);
  assert.equal(run(['korpus', 'brak-pliku'], '').status, 1);
});

test('CLI oblicza statystyki par i rozkład typów', () => {
  const input = JSON.stringify([{ pl: 'abcd', sz: 'ab', typ: 'A' },
    { pl: '🐾', szv3: 'abc', typ: 'A' }, { pl: '', sz: '', typ: 'B' }]);
  const result = run(['statystyki', '--json'], input);
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(JSON.parse(result.stdout), {
    liczbaProbek: 3,
    dlugoscPL: { suma: 6, srednia: 2, min: 0, max: 4 },
    dlugoscSZ: { suma: 5, srednia: 5 / 3, min: 0, max: 3 },
    kompresja: { stosunekSZdoPL: 5 / 6, oszczednoscProcent: (1 - 5 / 6) * 100 },
    typy: { A: 2, B: 1 }
  });
  const text = run(['statystyki'], input);
  assert.equal(text.status, 0);
  assert.match(text.stdout, /Liczba próbek: 3/);
  assert.match(text.stdout, /Typy: A: 2, B: 1/);
});

test('CLI obsługuje istniejące korpusy, puste dane i błędy statystyk', () => {
  for (const [plik, liczba] of [['szv3-korpus.json', 55], ['cipher-korpus.json', 12]]) {
    const result = run(['statystyki', '--json', path.join(__dirname, plik)]);
    assert.equal(result.status, 0, result.stderr);
    assert.equal(JSON.parse(result.stdout).liczbaProbek, liczba);
  }
  const empty = JSON.parse(run(['statystyki', '--json'], '[]').stdout);
  assert.deepEqual(empty.dlugoscPL, { suma: 0, srednia: null, min: null, max: null });
  assert.equal(empty.kompresja.stosunekSZdoPL, null);
  assert.equal(JSON.parse(run(['statystyki', '--json'], '[{"pl":"","sz":"a"}]').stdout).kompresja.oszczednoscProcent, null);
  for (const input of ['{', '{}', '[{"pl":1,"sz":"a"}]', '[{"pl":"a","sz":"b","typ":1}]']) {
    const result = run(['statystyki', '--json'], input);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /Błąd:/);
    assert.equal(result.stdout, '');
  }
  assert.equal(run(['statystyki', '--json', '--json'], '[]').status, 2);
  assert.equal(run(['korpus', '--json'], '[]').status, 2);
  assert.equal(run(['statystyki', 'brak-pliku']).status, 1);
});
