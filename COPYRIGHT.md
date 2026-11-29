# Copyright and licensing

This repository combines material under separate terms, and every file is under exactly one of
them. The lists below are generated from the export manifest, so they name every file.

## 1. The Latin: public domain

The Latin of Ovid, Vergil and the other ancient authors quoted in the word lists is in the public
domain, and so are facts about it: a word's meaning, its forms, the length of its vowels.

## 2. Written content: CC BY-NC-SA 4.0

Licensed under Creative Commons Attribution-NonCommercial-ShareAlike 4.0 (see
[`LICENSE-CONTENT`](LICENSE-CONTENT)): the documentation, the game's Latin interface, and the
word lists.

- `README.md`
- `ui_la.js`
- `data/latin5.js`
- `data/ece-mythology.js`
- `data/latin-i.js`
- `data/latin-ii.js`
- `data/latin-iii.js`

`data/latin5.js`, the dictionary every guess is checked against, is built from two sources, and
both permit this use:

- **Its forms** come from **Morpheus**, the morphological analyser of the Perseus Project
  (<https://github.com/perseids-tools/morpheus>, Mozilla Public License 2.0). Only Morpheus's
  output is used here, filtered by this project; none of its code is included.
- **Its meanings** come from **WORDS**, the Latin dictionary of William Whitaker (1936–2010)
  (<https://github.com/mk270/whitakers-words>), whose terms read: "Permission is hereby freely
  given for any and all use of program and data."

In plain terms: others may share and adapt this material, but must credit it, may not use it
commercially, and must release adaptations under the same terms.

## 3. Code: AGPL-3.0

Licensed under the GNU Affero General Public License, version 3 (see
[`LICENSE-CODE`](LICENSE-CODE)):

- `index.html`
- `quinque.js`
- `list.js`
- `make.html`

In plain terms: anyone may use and modify the code, including for their own classes and word
lists, but must keep it open. The Affero clause adds that anyone who runs a modified version as a
website must offer its users the corresponding source.

## 4. Third-party code

- (none)

The game loads the typefaces Cinzel and Inter from Google Fonts (SIL Open Font License); they are
not copied into this repository.

## Why this split

Making the code non-commercial as well would block legitimate educational reuse (teachers at
tuition-charging schools, nonprofits, open educational-resource libraries), while the AGPL
already prevents what matters: closed, proprietary versions of the code. The content stays
non-commercial; the code stays open. CC BY-NC-SA 4.0 and AGPL-3.0 are not compatible within one
file, and here they never share one. If you extract material, keep that boundary.

The game was inspired by Josh Wardle's *Wordle* (now published by The New York Times); it shares
no code or assets with it.
