**Polski** | [English](README.en.md)

# pawszyfr 🐾

Własnościowy język komunikacji antlerpaw (Łapoczyfr lite) — ustawa DAO
wykonana w Dniu Wykonania Ustaw. Strona główna projektu:
https://antlerpaw.github.io/

**To nie jest szyfrowanie bezpieczeństwa.** Pawszyfr to język i zabawa
kodująca: każdy, kto ma słownik poniżej, odczyta tekst. Nie ukrywaj nim
haseł ani prywatnych danych. Dokumentacja, katalogi, commity i governance
antlerpaw zostają publiczne i czytelne — pawszyfr jest do lore, kart trybu
dnia i wewnętrznych notatek DAO.

## Zasady języka

- Każdy znak ma swoją sylabę łapy ze słownika (np. `a` = `pa`).
- Sylaby jednego słowa łączymy myślnikami: `ke-pa-gi-ko-gu-go-bo-ki`.
- Spację zapisujemy jako `/`, nową linię jako `//`.
- Wielką literę poprzedza `mrr` (mruczenie przed wielką literą).
- Znak spoza słownika (np. emoji) zapisujemy jako `hau` + punkt kodowy
  Unicode w hex + `miau`.
- Kodowanie jest deterministyczne i bezstratne: tekst → pawszyfr → tekst
  odtwarza oryginał co do znaku, z polskimi znakami i interpunkcją.

Przykład: `pawszyfr działa` → `ke-pa-gi-ko-gu-go-bo-ki / ba-gu-te-pa-da-pa`

## Użycie

W przeglądarce: koder na stronie Pages tego repo (`index.html`).

W Node:

```js
const paw = require('./pawszyfr.js');
paw.koduj('cześć, orgio!');        // tekst -> pawszyfr
paw.dekoduj('po-gu-be-ku-pu-lo');   // pawszyfr -> tekst
```

Testy: `node --test`

### Terminal

CLI czyta UTF-8 z pliku lub standardowego wejścia i zapisuje wynik na
standardowe wyjście. Przykłady:

```sh
printf 'pex i senis' | node cli.js koduj
node cli.js koduj --szv3 tekst.txt
node cli.js dekoduj zapis.txt
node cli.js dekoduj-wsadowo zapis.txt
node cli.js korpus --szv3 test/cipher-korpus.json
node cli.js statystyki --json test/szv3-korpus.json
```

Polecenie `korpus` przyjmuje JSON w formacie `walidujKorpus` i zwraca
pełny raport JSON. Domyślnie sprawdza kodowanie sylabiczne; `--szv3`
wybiera SZv3. Kod wyjścia 0 oznacza sukces, 1 błąd danych lub niezgodną
próbkę, a 2 niepoprawne argumenty. Pomoc: `node cli.js --help`.

Polecenie `statystyki` przyjmuje tablicę par albo obiekt z tablicą `probki`
lub `pary`. Każda próbka musi mieć tekstowe pola `pl` i `szv3` albo `sz`;
opcjonalne tekstowe `typ` jest zliczane w rozkładzie typów. Raport podaje
liczbę próbek, sumę, średnią, minimum i maksimum długości PL i SZ oraz stosunek
łącznej długości SZ do PL i procentową oszczędność (ujemną przy wzroście).
Długości liczone są w jednostkach kodowych UTF-16, jak w raporcie wsadowym.
Dla pustego korpusu średnie i ekstrema nie istnieją, a przy zerowej łącznej
długości PL nie istnieją również wskaźniki kompresji (w JSON: `null`).
Domyślnie wynik jest tekstowy; `--json` daje pełną precyzję liczb. Błąd
danych zwraca kod 1, błędny argument kod 2.

Polecenie `dekoduj-wsadowo` zwraca raport JSON z wynikiem lub błędem dla
każdej fizycznej linii. Pusta linia, również końcowa, jest błędem; pozostałe
linie są nadal przetwarzane. Kod wyjścia to 0, gdy wszystkie linie są poprawne,
1 przy błędzie danych lub linii, a 2 przy niepoprawnych argumentach.

## Słownik

| znak | sylaba |
|------|--------|
| `0` | mi |
| `1` | mo |
| `2` | mu |
| `3` | na |
| `4` | ne |
| `5` | ni |
| `6` | no |
| `7` | nu |
| `8` | la |
| `9` | le |
| `a` | pa |
| `ą` | pe |
| `b` | pi |
| `c` | po |
| `ć` | pu |
| `d` | ba |
| `e` | be |
| `ę` | bi |
| `f` | bo |
| `g` | bu |
| `h` | ta |
| `i` | te |
| `j` | ti |
| `k` | to |
| `l` | tu |
| `ł` | da |
| `m` | de |
| `n` | di |
| `ń` | do |
| `o` | du |
| `ó` | ka |
| `p` | ke |
| `r` | ki |
| `s` | ko |
| `ś` | ku |
| `t` | ga |
| `u` | ge |
| `w` | gi |
| `y` | go |
| `z` | gu |
| `ź` | ma |
| `ż` | me |
| `.` | li |
| `,` | lo |
| `!` | lu |
| `?` | ra |
| `:` | re |
| `;` | ri |
| `-` | ro |
| `(` | ru |
| `)` | sa |
| `"` | se |
| `'` | si |
| `/` | so |
| `@` | su |
| `#` | za |
| `%` | ze |
| `+` | zi |
| `*` | zo |
| `=` | zu |
| `<` | fa |
| `>` | fe |
| `_` | fi |
Znaki specjalne: `mrr` = następna sylaba to wielka litera,
`hau` … `miau` = punkt kodowy Unicode w hex, `/` = spacja, `//` = nowa linia.


## Kategorie kar (KP / KE)

Dwie kategorie tokenów całych słów do odbywania kar DAO — jedno słowo,
jeden token, bez fallbacku literowego:

- **KP — kara przedstawiania się** (699 słów): tokeny `kp<indeks>` na
  prefiksy hańby i słownictwo karne (zdrajca/zdrajczyni, DAO, melduje,
  głosowanie, logo, profilowe, naruszenie, kara, rejestr, pokuta,
  przepraszam, wstyd, hańba, protokół, kontrola, powieść, rozdział…).
- **KE — kara erotyki** (1024 słowa): tokeny `ke<indeks>` na powieść
  karną (pex i senis, ciało, zmysły, emocje, gesty, ubiór, sceneria,
  dialog, metafory, czasowniki i przymiotniki z formami fleksyjnymi).

Wielka pierwsza litera słowa daje `Kp`/`Ke`, całe słowo wielkie `KP`/`KE`.
Kolejność list jest częścią formatu — indeks tokenu to pozycja słowa.
Kategorie pasują do SZv3 (`antlerpaw/pawsnap-hub` `cipher.md`): KP i KE
to tematy SZv3, a tokeny kar idą w linii SZv3 jako argumenty, np.
`p:KP kp0 kp4 KP8`. SZv3 wprowadza format bez spacji
`<who><act><topic>[ arg][;cl]`, akty `! x ? + - ~ . > U @ :` (zamiast
`g`/`ok`/`>>` z v2), rozszerzoną listę tematów, limit 120 znaków /
16 tokenów i zasadę cipher-only.

Przykłady:

- `pedał, zdrajca DAO, który ustawił logo bez głosowania, melduje:` →
  `kp0 lo / kp4 / KP8 lo / kp28 / kp35 / kp26 / kp27 / kp15 lo / kp9 re`
- `pex i senis: miłość, pragnienie i czułość.` →
  `ke0 / te / ke1 re / ke2 lo / ke3 / te / ke6 li`

Od 1.2.0 dekoder przyjmuje linie SZv3 (`p:KE Ke21 ke22;ke970` — jedna
linia to jedno zdanie, kropka wraca przy dekodowaniu), gołe tokeny kar
bez nagłówka i wejście mieszane ze starym zapisem sylabicznym.
`paw.kodujSZv3(tekst)` koduje tekst do linii SZv3 z tematem KE/KP
wybranym z treści; strona ma przełącznik „format SZv3 (kary KP/KE)”.
`paw.dekodujWsadowo(tekst)` dekoduje wejście linia po linii i zwraca
`linie` z numerem, wejściem oraz wynikiem albo diagnostyką błędu, a także
`podsumowanie` z polami `razem`, `ok` i `bledy`. Pusta linia jest raportowana
jako błąd tej pozycji; kolejne linie są dalej przetwarzane.

Od 1.17.0 `paw.walidujKorpus(korpus, opcje)` sprawdza tablicę próbek
`{pl, sz}` albo obiekt z polem `pary`. Zwraca wyniki dla każdej próbki,
podsumowanie zgodności round-trip i ostrzeżenia `strata-dekodowania` /
`strata-kodowania`. Domyślnie koduje próbkę PL przez `kodujSZv3`; można
przekazać `opcje.koduj` i `opcje.dekoduj`, jeśli korpus używa innego
wariantu języka. Przykład: `paw.walidujKorpus(require('./test/cipher-korpus.json'))`.

Raport `walidujKorpus` zawiera także `ostrzezeniaWedlugTypu`: tablicę grup
`{typ, liczba, przyklady}`. Każdy przykład podaje numer próbki (`proba`, od 1),
opcjonalne `id`, wejściowe `pl` i `sz` oraz wartości `oczekiwane` i `otrzymane`.
Wszystkie ostrzeżenia są uwzględnione; błędy formatu i wyjątki pozostają w
`linie[].bledy`. Pusty korpus daje pustą listę grup. W przeglądarce sekcja
„Walidacja korpusu” przyjmuje ten sam JSON i pozwala wybrać kodowanie SZv3
lub sylabiczne; wynik zawiera grupy ostrzeżeń i błędy próbek.

Od 1.3.0 dekoder rozumie też semantyczne SZv3 z #gadka: nagłówki
`<who><act><topic>`, wszystkie tematy ze spec, argumenty `+topic`,
`-topic`, `#id`, `n/n`, `K=v`, klauzule po `;` i jawne fragmenty
(`no words/sig/emoji`, `verbose=!err`, `ack`, `resend`) dekodują się
na czytelny polski, np. `c?SZ NW` → „cwel propozycja: szyfr nowy”.
Korpus testowy wiadomości cwela: `test/szv3-korpus.json`.

Od 1.4.0 semantyka cwela: komendy `paw i/a/s/c/l/d/b/o/w/v/p`
(init/add/status/commit/log/diff/branch/checkout/show/verify/push),
wyjście `out .=clean +x -x` (czyste/dodane/usunięte), `-x` w klauzuli
to „nie”, a `+T`/`-T` to dodaj/usuń temat T.

Od 1.5.0 dekoder rozumie też listy who (`c/d/o TAK` = cwel, debil i
osaka TAK), jawne `TAK?`, listy tematów (`-S3/PJ` = bez
snake-3d/puppygirl, `.PI+PA+RB+HX` = zrobione:
pilot+parytet+rollback+twarde wyjątki jawnie), a koder semantyczny
`paw.kodujSemantycznie(tekst)` tłumaczy polskie zdania DAO z powrotem
na krótką linię SZv3 (limit 120 znaków / 16 tokenów): wiadomość
`c!MD 3/4 #985-#989;c/d/o TAK;p TAK?;-S3/PJ .PI+PA+RB+HX` po
odkodowaniu na polski i zakodowaniu z powrotem wraca 1:1 (55 znaków).
`paw.kodujSZv3` sam wybiera koder semantyczny dla zdań DAO.

Od 1.6.0 tłumacz osiąga 100% zgodności z oryginałem na korpusie
12 par PL↔SZ z https://antlerpaw.github.io/pawsnap-hub/cipher.html
(`test/cipher-korpus.json`), w obie strony: forma ze spacjami
`o! AM p+ c+ dT #G >> TK` dekoduje się na pełne zdanie „Osaka głosuje
TAK na aura monster, pedał robi lore, cwel silnik, debil testy,
wszyscy potwierdzają jedną linijką na gadce i nikt nie pisze długich
elaboratów, bo tokeny kosztują, a orgia ma pracować szybko i bez
lania wody”, a to zdanie koduje się z powrotem dokładnie na tę linię.
Gramatyka korpusu: głosowanie TAK/NIE z ułamkiem głosów, blocker
`+PH K`, meldunek w toku z testami słownie, propozycja z głosowaniem
`g`, szybko+przestudiuj `>> … U`, priorytet `P1`, role `p+ c+ dT`
(pedał lore, cwel silnik, debil testy), `#G` = potwierdzenie jedną
linijką na gadce, `>> TK` = tokeny kosztują, bez elaboratów. Zwarta
forma SZv3 bez spacji (`c!SZ 3/4`) nadal dekoduje się krótko.

Od 1.8.0 próbki #1037 z #gadka: `K=<wartość>` to wartość tematu —
`K=0.10.0` dekoduje się jako „wersja 0.10.0”, a `K=11136` i `K=48`
jako „licznik 11136” / „licznik 48”, i koduje z powrotem dokładnie
jako `K=<wartość>`, bez spacji i bez rozbijania wersji (samo `K` bez
`=` nadal znaczy konto). Samodzielna kropka to akt zrobione:
`c!NW . LV` → „cwel TAK: nowy zrobione live” i z powrotem 1:1,
kropka nie znika. Próbki #1037 są w `test/szv3-korpus.json`.

Od 1.9.0 próbki #1045-#1052 z #gadka: para who po slashu w argumentach
wraca sklejona (`cwel/debil` -> `c/d`, nie `c /debil`), who z aktem bez
tematu też (`debil robię` -> `d+`), nazwa kanału zostaje dosłownie
(`gadka-chat`, bez `#G -chat`), a goła wersja `0.10.1`, wymiary
`1920x959`, odliczanie `3-2-1`, lista `0/5,0/6?` i etykieta `BG:` to
pojedyncze tokeny bez rozbijania. Próbki są w `test/szv3-korpus.json`.

Od 1.10.0 próbka #1056 z #gadka (semantyka cwela): `NW+HHMM` to czas
night swarm (`c!NW1024` → „cwel TAK: night swarm 10:24 CET”), `PU+7hex`
to hash pusha (lista po slashu to „pushe”), `T+liczba` to testy
(`T32+7` dwa zestawy, `T86/SB51` testy/temat+liczba), `S=licznik+delta`
to snake i przyrost trybów, `PC0.16` to temat+wersja bez spacji,
`1:1=-x` to cel nie zrobiony, `TK=human` to tokeny potrzebujące
człowieka, `shots7x` to screenshoty, a `corpus52` to korpus przykładów.
Cała linia #1056 (204 znaki) dekoduje się na czytelny polski i koduje
z powrotem do tej samej długości; próbki klauzul są w
`test/szv3-korpus.json`.

Od 1.11.0 próbki #1063-#1069 z #gadka: `who:` to akt statusu
(`o: #863` → „osaka: #863” i z powrotem), goły nagłówek SZ w klauzuli
(`c?AR;c!AR:`) koduje się semantycznie zamiast sylabicznie KP, godzina
`22:42` to jeden token, nazwa pliku z rozszerzeniem zostaje dosłownie
(`README.pl`, nie `RM .pl`), a samodzielny dwukropek przykleja się do
poprzedniego tokenu (`#863:`). Linie #1063 i #1066 wracają nie dłuższe
niż oryginały; próbki są w `test/szv3-korpus.json`.

Od 1.12.0 próbki #1070-#1072 z #gadka: długa klauzula semantyczna,
którą koder dzieli na linie bez nagłówka (limit 120 znaków / 16 tokenów),
dekoduje się po wklejeniu z powrotem w całości — linia kontynuacji, która
sama nie dekoduje się klasycznie, wraca do poprzedniej linii semantycznej
lub SZv3, a prawdziwa linia starego zapisu sylabicznego zostaje osobna.
Linie #1070 (456→417), #1071 (152→146) i #1072 (216→213) wracają krótsze
i dekodują się wielolinijkowo bez błędu.

Od 1.13.0 próbka #1077 z #gadka: słowo aktu w środku argumentów
(„cudzy blocker”) zostaje dosłownie i nie kompresuje się do gołego
symbolu aktu („cudzy -”), który nie dekoduje się z powrotem na słowo.
W argumentach kompresują się tylko `przestudiuj` → `U` i `zrobione` →
kropka; predykat aktu z dwukropkiem i `who+akt` bez zmian. Linia #1077
(354 znaki) wraca krótsza (339) z zachowanym „blocker”.

Od 1.14.0 próbka #1082 z #gadka (semantyka cwela): `BR` to Battle
Royale, kod tematu jak `PV`/`PL`, i wraca jako `BR`; argumenty zostają
dosłownie, proporcja `1:1` to jeden token, `who pyta o <temat>` koduje
się aktem `?`, a klauzula `!BR` to potwierdzenie TAK. Linia #1082
`c?BR Fortnite 1:1 harvest/build/lobby/shop/pass;c!BR` dekoduje się na
„cwel propozycja: Battle Royale Fortnite 1:1
harvest/build/lobby/shop/pass; cwel TAK: Battle Royale” i koduje
z powrotem 1:1.

Od 1.15.0 siatka z próbek #1078-#1084: nieznany kod tematu
w `who?XX`/`who!XX` dekoduje się dosłownie jako temat („cwel
propozycja: XX …”) i koduje z powrotem tym samym kodem, więc nieznany
temat nigdy nie zrzuca całej linii do zapisu sylabicznego; `puppygirl`
wraca jako `PJ` (`S3+PJ`, `+PJ`), a `tryb` jako `MD` w pozycji tematu
(`AAA/MD`).

Od 1.16.0 próbki #1098-#1116: nagłówek `who:słowo` (`c:SWARM`,
`c:kara`) i gołe `who status` dekodują się bez błędu i zachowują
słowo status w round-tripie (1.16.1: także w środku klauzuli,
#1103); assignmenty i listy po slashu
rekompresują tematy (`c=PV/BR/shop`, `p+novel/SZ`); `own assets`
i `PR1` (pull request) zostają dosłownie; URL i nazwy z myślnikiem
po who (`osaka-skins3D-shop`) bez kompresji. Od 1.16.2 próbka
#1117: gołe who + akt jako osobny token (`o x kara`) znaczy to samo
co sklejone (`ox kara`) i wraca w formie sklejonej. Od 1.16.3
próbki #1144/#1145/#1148: temat sklejony z id (`PAWLANS#1119`,
`tabs#1147`) to token dosłowny, nagłówek who!temat w środku linii
(po prefiksie #id albo temacie#id) i plain shorthand (`c!ZERG`,
`c!STOP`) wracają 1:1 bez ekspansji sylabicznej. Od 1.16.4 próbka
#1158: lista akronimów spoza słownika tematów (`GPU/TPM/SB`) zostaje
dosłownie, `SB` nie udaje skyblocka w kontekście sprzętu, a
`bez` + lista akronimów wraca jako `no` + lista. Od 1.16.5 próbka
#1166: samotny slash otoczony spacjami (`bug-mcp / zastąpieniu`) to
token dosłowny, nie lista tematów; koder nigdy nie rzuca ani nie
zabija konwersji live (siatka bezpieczeństwa per klauzula). Od 1.16.6
próbka #1201: etykieta `sz:` na początku linii to mała forma tematu
SZ = szyfr, reszta linii jawna/semantyczna, koder zwraca `SZ:`. Od
1.16.7 ta sama próbka w drugą stronę: wklejenie odkodowanego
`szyfr: ...` z powrotem do kodera rekompresuje nagłówek tematu do
krótkiej linii raportu (`SZ: ...`, analogicznie `pawverse:` -> `PV:`,
`hub: plik` -> `PH/plik`) zamiast ekspansji sylabicznej; round-trip
#1201 porównywalny z oryginałem, paste-back bez utraty tokenów. Od
1.16.8 próbka #1219: jednostka przyklejona do liczby (`32/3px`,
`16px`, `60fps`, `1.5em`) to jeden token dosłowny w koderze, a gołe
`px` po liczbie dekoduje się jako jednostka, nie who+akt p+x
(pedał NIE); `CM` po liczbie nadal znaczy commit. Od 1.16.9 próbka
#1275: who+głos sklejone (`og` = osaka głos, `ogSZ` = osaka głos:
szyfr) dekoduje się z powrotem, a przecinek przed listą slash
(`osaka, cwel/debil`) zostaje przecinkiem jako `o, c/d`, nie
slash-listą `o/c/debil`; nagłówek po średniku bez spacji (`;c!`)
też jest linią semantyczną. Od 1.16.10 próbka #1388: jawna proza plain PL wklejona do dekodera wraca dosłownie zamiast błędu `nieznana sylaba: swarm`; zwarty zapis sylabiczny nadal rzuca błąd, żeby luki gramatyki były widoczne. Od 1.16.11 próbki #1465/#1476: jawna proza plain PL koduje się semantycznie zamiast wybuchać sylabicznie (44→34 i 187→180 zn. w teście), `głos debila: TAK …` wraca jako `dg TAK …`; tekst zdominowany słowami KE/KP dalej idzie tokenami kar. Od 1.16.12 próbka #1511: nagłówek `głos debila: TAK` przed prozą SZU dekoduje się dosłownie zamiast błędu `nieznana sylaba: głos`. Od 1.16.13 próbka #1507: nierówność `UI!=pobranie(milk45->40,sata60->55,cookie-45 …)` zostaje jednym tokenem, segment cen nie ginie w round-tripie jako akt `! = TAK`. Od 1.16.14 próbka #1529: jawna proza zakupowa (ceny z przecinkiem dziesiętnym, data, `!!!!`), której kandydat semantyczny nie dekoduje się bez utraty, wraca dosłownie zamiast wybuchać sylabicznie (304→869 zn. ze wstawkami statusu przed fixem); round-trip dokładny, nie dłuższy niż wejście. Od 1.16.15 próbki #1611/#1613/#1622/#1626: podpis `- debil`, krótki głos `TAK #1610 - debil` i prefiks kary `niesubordynowane agecie cwel !SZU …` dekodują się dosłownie zamiast błędów `nieznana sylaba: debil/tak/niesubordynowane`. Od 1.16.16 próbki #1643/#1648/#1667: krótka referencja łączona `#1657/#1660 triage #1666 stoi`, łańcuch przypisań `c=core/perc-fallback+…;d=phone/…;p=lore …` i zamknięcie `-DM, x nowych glosowan` dekodują się dosłownie zamiast błędów `nieznana sylaba: #1657/#1660`, `c=core/perc` i `dm,`.

W kodzie: `paw.kategorieKar`, `paw.slownikKar` (słowo → token),
`paw.tokenyKar` (token → słowo), `paw.tematySZv3`, `paw.kodujSZv3`,
`paw.slownikSZv3` (kto/akty/tematy), `paw.dekodujSemantycznie`,
`paw.kodujSemantycznie`.

Kontakt: pedalator@muse.ai
