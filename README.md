# Quīnque

A five-letter Latin word game, in the manner of *Wordle*, whose answer is always a word **your
class knows**: by default, a form the class has actually met in its own reading. Six tries; green,
gold and gray tiles; a word of the day for the whole class, or as many practice words as anyone
wants. The game speaks Latin, and underlines any word of its own that your class does not know
yet, with the meaning on hover or tap.

It is plain HTML and JavaScript: no server, no accounts, no build step, nothing stored except a
student's own streak, in their own browser.

## Students

Open the link your teacher gave you. The **?** button explains the rules.

## Any Latin teacher, with any word list

Open **[make.html](make.html)** and paste your vocabulary list: one word per line, the Latin, a
tab, the English. A Quizlet export works as it is, and so does a list of dictionary entries
(`amō, amāre, amāvī, amātum`) or of the exact forms your class learned (`puellam`).

The page shows what your list makes, then gives you a link. **The link carries the list itself**,
so there is nothing to host and nothing stored: share it, and every student with it plays the same
word of the day.

- **Answers** are always words from your list: the five-letter forms written on it, and, if you
  choose, every other five-letter form of those words.
- **Guesses** can be any Latin word. A word from your list counts at once; any other Latin word
  counts on a second Enter, and the game says what it means. Letters that are not Latin are
  refused, and the row turns red.
- **The game's own Latin** underlines every word that is not on your list, so the longer your
  list, the fewer underlines.
- **Spelling** follows your list: if it writes `virgō`, V and U are different letters; if it
  writes `uirgo`, they are one.

## The classes in this repository

The word lists in `data/` belong to one teacher's courses, built from the classes' own records
and refreshed as the year goes on (a new list after each vocabulary quiz). A teacher following
the same curriculum can play them as they are:

| link | course |
|---|---|
| `index.html?class=latin-i` | Latin I |
| `index.html?class=latin-ii` | Latin II |
| `index.html?class=latin-iii` | Latin III |
| `index.html?class=ece-mythology` | ECE Latin: a mythology reader of Ovid and Vergil |

What a class "knows" is its own record: the vocabulary assumed from the year before, plus every
word a quiz has added since. Settings choose how wide the answers go: forms met in what the class
has read so far, forms anywhere in the year's texts, or new forms of known words with endings the
class has met.

## How it knows what is Latin

`data/latin5.js` is every five-letter Latin form that **two independent analyses agree on**:
Morpheus, the Perseus Project's analyser, was asked about every possible five-letter string, and
each form it recognized had to be produced again, independently, from the same word's stems in
William Whitaker's dictionary WORDS. A form a classical text prints is accepted on that evidence
alone. Archaic spellings, compounds Morpheus assembled itself, words with an enclitic attached,
proper names and vulgar words are left out. Each form carries a short meaning from WORDS.

The list is generous but not complete: a rare real form can be missing, so the game says a word
is "not in our full Latin dictionary", never that it is not Latin.

## Host your own copy

Fork this repository and turn on GitHub Pages; the game is at your Pages address. To make a word
list part of your copy instead of a link, use **Download as a class file** on make.html, put the
file in `data/`, and add a line for it beside the others at the end of `index.html`:

```html
<script src="data/your-class.js" onerror="this.remove()"></script>
```

### The class file

For anyone who makes word lists with their own tools: a class file sets
`window.QUINQUE[<id>]` to one object.

| field | what it holds |
|---|---|
| `id`, `title` | the class's id (used in `?class=`) and the name students see |
| `answers` | every possible answer: `w` the form without macrons, u for v, i for j (`uirgo`); `m` the form as your texts print it (`virgō`), which is how it is scored; `t` its pool (`read`, `text` or `analogy`); `hw` the dictionary entry; `g` the meaning; optionally `c` a citation, `l` the line (`**word**` marked), `here` the meaning in that line, `lab` the English of the form |
| `guesses` | the class's own words, space-separated, in the same spelling as `w`: these count on the first Enter |
| `known` | the class's known dictionary words, as keys (first principal part, no macrons, u for v): the game's Latin underlines every word not here |
| `tiers` | which pools exist |
| `uOnly` | `true` if the class's texts write `uirgo`, so V and U are one letter |

## Credits and licences

Code AGPL-3.0, content CC BY-NC-SA 4.0; the details, and every file's terms, are in
[COPYRIGHT.md](COPYRIGHT.md). Forms from Morpheus (Perseus Project), meanings from William
Whitaker's WORDS. Inspired by Josh Wardle's *Wordle*.
