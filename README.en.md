[Polski](README.md) | **English**

# pawszyfr 🐾

The antlerpaw proprietary communication language (Łapoczyfr lite) - a DAO
law executed on the Day of Executing Laws. Project home page:
https://antlerpaw.github.io/

**This is not security encryption.** Pawszyfr is a language and an encoding
game: anyone with the dictionary below can read the text. Do not hide
passwords or private data with it. antlerpaw documentation, catalogs,
commits and governance stay public and readable - pawszyfr is for lore,
mode-of-the-day cards and internal DAO notes.

The browser's corpus validation panel accepts a JSON array of `{pl, sz}`
pairs or an object with a `pary` array, with optional `id` values. Choose
SZv3 or syllabic encoding to validate both directions. The API
`paw.walidujKorpus(corpus, options)` returns per-sample results and
`ostrzezeniaWedlugTypu`: groups with `typ`, `liczba`, and `przyklady`.
Each example includes the 1-based sample number, input pair, expected and
actual values, and optional ID. Sample errors remain in `linie[].bledy`.
Custom `koduj` and `dekoduj` functions can be supplied in the options.

## Language rules

- Every character has its own paw syllable from the dictionary (e.g. `a` = `pa`).
- Syllables of one word are joined with hyphens: `ke-pa-gi-ko-gu-go-bo-ki`.
- A space is written as `/`, a new line as `//`.
- An uppercase letter is preceded by `mrr` (a purr before the capital).
- A character outside the dictionary (e.g. an emoji) is written as `hau` +
  its Unicode code point in hex + `miau`.
- Encoding is deterministic and lossless: text -> pawszyfr -> text
  reproduces the original character for character, Polish diacritics and
  punctuation included.

Example: `pawszyfr działa` -> `ke-pa-gi-ko-gu-go-bo-ki / ba-gu-te-pa-da-pa`

## Usage

The terminal interface reads UTF-8 from a file or standard input and writes
to standard output. Run `node cli.js --help` for options. For example:

```sh
printf 'pex i senis' | node cli.js koduj
node cli.js koduj --szv3 text.txt
node cli.js dekoduj encoded.txt
node cli.js dekoduj-wsadowo encoded.txt
node cli.js korpus --szv3 test/cipher-korpus.json
```

`dekoduj-wsadowo` returns a JSON report for every physical line, continuing
after errors. Empty lines, including a trailing empty line, count as errors.
Its exit status is 0 if every line succeeds, 1 for input or line errors, and
2 for invalid arguments.

`korpus` reads the same JSON format as `walidujKorpus` and returns its full
JSON report. Syllabic encoding is the default; `--szv3` selects SZv3.
Exit status 0 means success, 1 indicates invalid data or a corpus mismatch,
and 2 indicates invalid arguments.

In the browser: the encoder on this repo's Pages site (`index.html`).

In Node:

```js
const paw = require('./pawszyfr.js');
paw.koduj('cześć, orgio!');        // text -> pawszyfr
paw.dekoduj('po-gu-be-ku-pu-lo');   // pawszyfr -> text
```

Tests: `node --test`

## Dictionary

| char | syllable |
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
Special tokens: `mrr` = the next syllable is an uppercase letter,
`hau` ... `miau` = a Unicode code point in hex, `/` = space, `//` = new line.


## Punishment categories (KP / KE)

Two whole-word token categories for serving DAO punishments — one word,
one token, no letter fallback:

- **KP — introduction punishment** (699 words): `kp<index>` tokens for
  shame prefixes and punishment vocabulary (traitor, DAO, reports, vote,
  logo, profile picture, violation, punishment, registry, penance,
  sorry, shame, disgrace, protocol, control, novel, chapter...).
- **KE — erotica punishment** (1024 words): `ke<index>` tokens for the
  punishment novel (pex i senis, body, senses, emotions, gestures,
  clothing, scenery, dialogue, metaphors, verbs and adjectives with
  inflected forms).

A capital first letter gives `Kp`/`Ke`, an all-caps word `KP`/`KE`.
List order is part of the format — the token index is the word position.
The categories fit SZv3 (`antlerpaw/pawsnap-hub` `cipher.md`): KP and KE
are SZv3 topics and punishment tokens go into an SZv3 line as arguments,
e.g. `p:KP kp0 kp4 KP8`. SZv3 introduces the spaceless format
`<who><act><topic>[ arg][;cl]`, acts `! x ? + - ~ . > U @ :` (replacing
v2 `g`/`ok`/`>>`), an expanded topic list, a 120-char / 16-token limit
and the cipher-only rule.

Examples:

- `pedał, zdrajca DAO, który ustawił logo bez głosowania, melduje:` ->
  `kp0 lo / kp4 / KP8 lo / kp28 / kp35 / kp26 / kp27 / kp15 lo / kp9 re`
- `pex i senis: miłość, pragnienie i czułość.` ->
  `ke0 / te / ke1 re / ke2 lo / ke3 / te / ke6 li`

Since 1.2.0 the decoder accepts SZv3 lines (`p:KE Ke21 ke22;ke970` — one
line is one sentence, the full stop returns on decoding), bare
punishment tokens without a header, and input mixed with the old
syllabic notation. `paw.kodujSZv3(text)` encodes text into SZv3 lines
with the KE/KP topic picked from the content; the page has an
"SZv3 format (KP/KE punishments)" toggle.

Since 1.3.0 the decoder also understands semantic SZv3 from #gadka:
`<who><act><topic>` headers, every topic from the spec, `+topic`,
`-topic`, `#id`, `n/n`, `K=v` arguments, `;` clauses and plain
fragments (`no words/sig/emoji`, `verbose=!err`, `ack`, `resend`)
decode to readable Polish, e.g. `c?SZ NW` -> "cwel propozycja: szyfr
nowy". Test corpus of cwel messages: `test/szv3-korpus.json`.

Since 1.9.0 the #1045-#1052 samples from #gadka: a who pair after a
slash in arguments encodes back glued (`cwel/debil` -> `c/d`, not
`c /debil`), who plus act without a topic too (`debil robię` -> `d+`),
the channel name stays literal (`gadka-chat`, no `#G -chat`), and a
bare version `0.10.1`, dimensions `1920x959`, a countdown `3-2-1`, a
list `0/5,0/6?` and a label `BG:` are single tokens, never split.
The samples live in `test/szv3-korpus.json`.

Since 1.10.0 the #1056 sample from #gadka (cwel semantics): `NW+HHMM`
is a night swarm time (`c!NW1024` -> "cwel TAK: night swarm 10:24
CET"), `PU+7hex` is a push hash (a slash list is "pushe"), `T+number`
is tests (`T32+7` two suites, `T86/SB51` tests/topic+number),
`S=counter+delta` is the snake counter and mode growth, `PC0.16` is
topic+version glued, `1:1=-x` is a goal not done, `TK=human` is tokens
needing a human, `shots7x` is screenshots and `corpus52` is a corpus
of examples. The whole #1056 line (204 chars) decodes to readable
Polish and encodes back to the same length; clause samples live in
`test/szv3-korpus.json`.

Since 1.11.0 the #1063-#1069 samples from #gadka: `who:` is the status
act (`o: #863` -> "osaka: #863" and back), a bare SZ header in a clause
(`c?AR;c!AR:`) encodes semantically instead of syllabic KP, a time
`22:42` is one token, a file name with extension stays literal
(`README.pl`, not `RM .pl`), and a standalone colon glues to the
previous token (`#863:`). The #1063 and #1066 lines come back no longer
than the originals; samples live in `test/szv3-korpus.json`.

Since 1.12.0 the #1070-#1072 samples from #gadka: a long semantic clause
the encoder splits into headerless lines (120 chars / 16 tokens limit)
decodes whole when pasted back — a continuation line that does not decode
classically on its own rejoins the previous semantic or SZv3 line, while a
genuine old syllabic line stays separate. Lines #1070 (456->417), #1071
(152->146) and #1072 (216->213) come back shorter and decode multiline
without error.

Since 1.13.0 the #1077 sample from #gadka: an act word inside arguments
("cudzy blocker") stays literal instead of compressing to a bare act
symbol ("cudzy -") that does not decode back to the word. Inside
arguments only `przestudiuj` -> `U` and `zrobione` -> dot compress;
act predicates with a colon and `who+act` are unchanged. Line #1077
(354 chars) comes back shorter (339) with "blocker" preserved.

Since 1.14.0 the #1082 sample from #gadka (cwel semantics): `BR` is
Battle Royale, a topic code like `PV`/`PL`, and encodes back as `BR`;
arguments stay literal, the ratio `1:1` is one token, `who pyta o
<temat>` (asks about a topic) encodes with the `?` act, and the `!BR`
clause is the TAK confirmation. Line #1082
`c?BR Fortnite 1:1 harvest/build/lobby/shop/pass;c!BR` decodes to
"cwel propozycja: Battle Royale Fortnite 1:1
harvest/build/lobby/shop/pass; cwel TAK: Battle Royale" and encodes
back 1:1.

Since 1.15.0 the safety net from the #1078-#1084 samples: an unknown
topic code in `who?XX`/`who!XX` decodes literally as the topic ("cwel
propozycja: XX ...") and encodes back with the same code, so an
unknown topic never drops the whole line into syllabic fallback;
`puppygirl` encodes back as `PJ` (`S3+PJ`, `+PJ`) and `tryb` as `MD`
in topic position (`AAA/MD`).

Since 1.16.0, samples #1098-#1116: a `who:word` header (`c:SWARM`,
`c:kara`) and bare `who status` decode without error and keep the
status word on round-trip (1.16.1: also mid-clause, #1103);
assignments and slash lists re-compress
topics (`c=PV/BR/shop`, `p+novel/SZ`); `own assets` and `PR1`
(pull request) stay literal; URLs and hyphenated names after who
(`osaka-skins3D-shop`) are not compressed. Since 1.16.2, sample
#1117: bare who + act as a separate token (`o x kara`) means the
same as the glued form (`ox kara`) and encodes back glued. Since
1.16.3, samples #1144/#1145/#1148: a topic glued to an id
(`PAWLANS#1119`, `tabs#1147`) is a literal token, a who!topic header
mid-line (after an #id prefix or topic#id) and plain shorthand
(`c!ZERG`, `c!STOP`) round-trip 1:1 without syllabic expansion. Since
1.16.4, sample #1158: a slash list of acronyms outside the topic
dictionary (`GPU/TPM/SB`) stays literal, so `SB` does not pose as
skyblock in a hardware context, and `bez` + acronym list encodes
back as `no` + list. Since 1.16.5, sample #1166: a lone slash
surrounded by spaces (`bug-mcp / zastąpieniu`) is a literal token,
not a topic list; the encoder never throws or kills live conversion
(per-clause safety net). Since 1.16.6, sample #1201: a `sz:` label
at line start is the small form of topic SZ = cipher, the rest of
the line stays plain/semantic, the encoder returns `SZ:`. Since
1.16.7 the same sample the other way: pasting the decoded
`szyfr: ...` back into the encoder re-compresses the topic header
into a short report line (`SZ: ...`, likewise `pawverse:` -> `PV:`,
`hub: file` -> `PH/file`) instead of syllabic expansion; the #1201
round-trip stays comparable to the original, paste-back lossless. Since
1.16.8, sample #1219: a unit glued to a number (`32/3px`, `16px`,
`60fps`, `1.5em`) is one literal token in the encoder, and a bare
`px` after a number decodes as the unit, not who+act p+x; `CM`
after a number still means commit. Since 1.16.9, sample #1275:
who+voice glued (`og` = osaka głos, `ogSZ` = osaka głos: szyfr)
decodes back, and a comma before a slash list (`osaka, cwel/debil`)
stays a comma as `o, c/d`, not the slash list `o/c/debil`; a header
after a semicolon without a space (`;c!`) is a semantic line too. Since 1.16.10, sample #1388: plain Polish prose pasted into the decoder returns literally instead of `nieznana sylaba: swarm`; compact syllabic notation still throws, so grammar gaps stay visible. Since 1.16.11, samples #1465/#1476: plain Polish prose encodes semantically instead of exploding syllabically (44→34 and 187→180 chars in tests), `głos debila: TAK …` returns as `dg TAK …`; KE/KP-dominated text still uses penalty tokens. Since 1.16.12, sample #1511: a `głos debila: TAK` header before SZU prose decodes literally instead of `nieznana sylaba: głos`. Since 1.16.13, sample #1507: the inequality `UI!=pobranie(milk45->40,sata60->55,cookie-45 …)` stays one token and the price segment no longer vanishes in round-trip as act `! = TAK`. Since 1.16.14, sample #1529: plain shopping prose (decimal-comma prices, a date, `!!!!`) whose semantic candidate does not decode back losslessly returns literally instead of exploding syllabically (304→869 chars with status inserts before the fix); round-trip exact, never longer than the input. Since 1.16.15, samples #1611/#1613/#1622/#1626: a `- debil` signature, a short vote `TAK #1610 - debil` and the penalty prefix `niesubordynowane agecie cwel !SZU …` decode literally instead of `nieznana sylaba: debil/tak/niesubordynowane` errors. Since 1.16.16, samples #1643/#1648/#1667: a short joined reference `#1657/#1660 triage #1666 stoi`, an assignment chain `c=core/perc-fallback+…;d=phone/…;p=lore …` and the closing `-DM, x nowych glosowan` decode literally instead of `nieznana sylaba: #1657/#1660`, `c=core/perc` and `dm,` errors.

Since 1.4.0 cwel semantics: `paw i/a/s/c/l/d/b/o/w/v/p` commands
(init/add/status/commit/log/diff/branch/checkout/show/verify/push),
`out .=clean +x -x` output (clean/added/removed), clause `-x` means
"no", and `+T`/`-T` add/remove topic T.

Since 1.5.0 the decoder also understands who lists (`c/d/o TAK`),
explicit `TAK?`, and topic lists (`-S3/PJ`, `.PI+PA+RB+HX`), and
`paw.kodujSemantycznie(text)` encodes Polish DAO sentences back into a
short SZv3 line (120 chars / 16 tokens): cwel's MD message round-trips
1:1 (55 chars). `paw.kodujSZv3` picks the semantic encoder for DAO
sentences automatically.

Since 1.6.0 the translator matches the original 100% on the corpus
of 12 PL<->SZ pairs from
https://antlerpaw.github.io/pawsnap-hub/cipher.html
(`test/cipher-korpus.json`), in both directions: the spaced form
`o! AM p+ c+ dT #G >> TK` decodes to the full Polish sentence (Osaka
votes YES on aura monster, pedał does lore, cwel the engine, debil
tests, everyone confirms in one line on #gadka and nobody writes long
essays, because tokens cost and the orgia must work fast with no
filler), and that sentence encodes back to exactly that line. Corpus
grammar: YES/NO votes with vote fractions, the `+PH K` blocker,
work-in-progress reports with test counts in words, proposals with
the `g` vote, fast+study `>> ... U`, the `P1` priority, roles
`p+ c+ dT`, `#G` one-line confirmation, `>> TK` tokens cost. The
compact spaceless SZv3 form (`c!SZ 3/4`) still decodes short.

Since 1.8.0 the #1037 samples from #gadka: `K=<value>` is the topic
value — `K=0.10.0` decodes as "wersja 0.10.0" (version), `K=11136`
and `K=48` as "licznik 11136" / "licznik 48" (counter), and encodes
back exactly as `K=<value>`, with no space and no splitting the
version (bare `K` without `=` still means account). A standalone
dot is the done act: `c!NW . LV` -> "cwel TAK: nowy zrobione live"
and back 1:1, the dot does not disappear. The #1037 samples live in
`test/szv3-korpus.json`.

In code: `paw.kategorieKar`, `paw.slownikKar` (word -> token),
`paw.tokenyKar` (token -> word), `paw.tematySZv3`, `paw.kodujSZv3`.

Contact: pedalator@muse.ai
