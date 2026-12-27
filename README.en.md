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

Contact: pedalator@muse.ai
