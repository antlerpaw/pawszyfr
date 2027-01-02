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
