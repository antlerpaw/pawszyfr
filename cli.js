#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const paw = require('./pawszyfr.js');

const help = `Użycie: node cli.js <koduj|dekoduj|dekoduj-wsadowo|korpus> [--szv3] [plik]
Wejście jest czytane z pliku albo stdin; wynik trafia na stdout.
--szv3 wybiera format SZv3 dla kodowania i walidacji korpusu.
Korpus to JSON: tablica próbek {pl, sz} albo obiekt z polem pary.
dekoduj-wsadowo zwraca raport JSON dla każdej linii, także pustej.
Kod wyjścia: 0 = sukces, 1 = błąd danych lub niezgodny korpus, 2 = błędne argumenty.
`;

function main(args) {
  if (args.length === 1 && (args[0] === '--help' || args[0] === '-h')) {
    process.stdout.write(help);
    return 0;
  }
  const command = args.shift();
  if (!['koduj', 'dekoduj', 'dekoduj-wsadowo', 'korpus'].includes(command)) throw new Error('Nieznane polecenie.\n' + help);
  let szv3 = false;
  let file;
  for (const arg of args) {
    if (arg === '--szv3' && !szv3 && (command === 'koduj' || command === 'korpus')) szv3 = true;
    else if (!arg.startsWith('-') && file === undefined) file = arg;
    else throw new Error('Nieprawidłowy argument: ' + arg + '\n' + help);
  }
  let input;
  try {
    input = fs.readFileSync(file === undefined ? 0 : file, 'utf8');
    if (command === 'koduj') process.stdout.write(szv3 ? paw.kodujSZv3(input) : paw.koduj(input));
    else if (command === 'dekoduj') process.stdout.write(paw.dekoduj(input));
    else if (command === 'dekoduj-wsadowo') {
      const report = paw.dekodujWsadowo(input);
      process.stdout.write(JSON.stringify(report, null, 2) + '\n');
      return report.podsumowanie.bledy ? 1 : 0;
    }
    else {
      const report = paw.walidujKorpus(JSON.parse(input), { koduj: szv3 ? paw.kodujSZv3 : paw.koduj });
      process.stdout.write(JSON.stringify(report, null, 2) + '\n');
      return report.podsumowanie.bledy ? 1 : 0;
    }
    return 0;
  } catch (error) {
    process.stderr.write('Błąd: ' + error.message + '\n');
    return 1;
  }
}

try { process.exitCode = main(process.argv.slice(2)); }
catch (error) { process.stderr.write(error.message + '\n'); process.exitCode = 2; }
