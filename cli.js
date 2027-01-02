#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const paw = require('./pawszyfr.js');

const help = `Użycie: node cli.js <koduj|dekoduj|dekoduj-wsadowo|korpus|statystyki> [--szv3|--json] [plik]
Wejście jest czytane z pliku albo stdin; wynik trafia na stdout.
--szv3 wybiera format SZv3 dla kodowania i walidacji korpusu.
Korpus to JSON: tablica próbek {pl, sz} albo obiekt z polem pary.
dekoduj-wsadowo zwraca raport JSON dla każdej linii, także pustej.
statystyki opisują pary PL i SZ; --json wybiera wynik JSON.
Kod wyjścia: 0 = sukces, 1 = błąd danych lub niezgodny korpus, 2 = błędne argumenty.
`;

function statystyki(korpus) {
  const pary = Array.isArray(korpus) ? korpus : korpus && (korpus.probki || korpus.pary);
  if (!Array.isArray(pary)) throw new Error('korpus musi być tablicą próbek lub obiektem z polem probki albo pary');
  const pl = [], sz = [], typy = Object.create(null);
  pary.forEach((para, i) => {
    const kod = para && (para.szv3 === undefined ? para.sz : para.szv3);
    if (!para || typeof para.pl !== 'string' || typeof kod !== 'string') {
      throw new Error('Próbka ' + (i + 1) + ': wymagane pola pl i sz albo szv3 typu tekstowego');
    }
    if (para.typ !== undefined && typeof para.typ !== 'string') {
      throw new Error('Próbka ' + (i + 1) + ': pole typ musi być tekstem');
    }
    pl.push(para.pl.length);
    sz.push(kod.length);
    if (para.typ !== undefined) typy[para.typ] = (typy[para.typ] || 0) + 1;
  });
  const podsumuj = wartosci => {
    const suma = wartosci.reduce((a, b) => a + b, 0);
    return { suma, srednia: wartosci.length ? suma / wartosci.length : null,
      min: wartosci.length ? wartosci.reduce((a, b) => Math.min(a, b)) : null,
      max: wartosci.length ? wartosci.reduce((a, b) => Math.max(a, b)) : null };
  };
  const dlugoscPL = podsumuj(pl), dlugoscSZ = podsumuj(sz);
  return { liczbaProbek: pary.length, dlugoscPL, dlugoscSZ,
    kompresja: { stosunekSZdoPL: dlugoscPL.suma ? dlugoscSZ.suma / dlugoscPL.suma : null,
      oszczednoscProcent: dlugoscPL.suma ? (1 - dlugoscSZ.suma / dlugoscPL.suma) * 100 : null },
    typy };
}

function tekstStatystyk(raport) {
  const liczba = n => n === null ? 'brak danych' : Number(n.toFixed(2)).toString();
  const dlugosc = (nazwa, d) => `${nazwa}: suma ${d.suma}, średnia ${liczba(d.srednia)}, min ${liczba(d.min)}, max ${liczba(d.max)}`;
  const typy = Object.entries(raport.typy);
  return [`Liczba próbek: ${raport.liczbaProbek}`, dlugosc('PL', raport.dlugoscPL),
    dlugosc('SZ', raport.dlugoscSZ), `Stosunek SZ/PL: ${liczba(raport.kompresja.stosunekSZdoPL)}`,
    `Oszczędność: ${liczba(raport.kompresja.oszczednoscProcent)}${raport.kompresja.oszczednoscProcent === null ? '' : '%'}`,
    'Typy: ' + (typy.length ? typy.map(([typ, n]) => `${typ}: ${n}`).join(', ') : 'brak danych')].join('\n') + '\n';
}

function main(args) {
  if (args.length === 1 && (args[0] === '--help' || args[0] === '-h')) {
    process.stdout.write(help);
    return 0;
  }
  const command = args.shift();
  if (!['koduj', 'dekoduj', 'dekoduj-wsadowo', 'korpus', 'statystyki'].includes(command)) throw new Error('Nieznane polecenie.\n' + help);
  let szv3 = false;
  let json = false;
  let file;
  for (const arg of args) {
    if (arg === '--szv3' && !szv3 && (command === 'koduj' || command === 'korpus')) szv3 = true;
    else if (arg === '--json' && !json && command === 'statystyki') json = true;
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
    else if (command === 'statystyki') {
      let korpus;
      try { korpus = JSON.parse(input); }
      catch (_) { throw new Error('Nieprawidłowy JSON korpusu'); }
      const report = statystyki(korpus);
      process.stdout.write(json ? JSON.stringify(report, null, 2) + '\n' : tekstStatystyk(report));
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
