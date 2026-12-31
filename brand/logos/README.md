# Logo studies

Logo ideas for Axoraa. Nothing here is used by the site yet.

**1 to 50, monograms.** Every one holds the letters A X O R A A and is a single colour.

- `axoraa-logo-studies.pdf` shows them all, numbered, with a shortlist at the end.
- `svg/` has one vector file for each, numbered the same way.

**51 to 150, symbols.** Initials, abstract shapes, tools and creatures, each in its own colours.

- `axoraa-symbol-studies.pdf` shows them all, with a shortlist at the end.
- `symbols/` has them on their background colour, `symbols/transparent/` without it.

`source/` draws both sets. It needs Python with `shapely`, `numpy`, `fonttools` and `brotli`, Playwright, and the repo's `node_modules` for the typeface.

```sh
cd brand/logos/source
python3 book.py /tmp/book.html
node book.cjs /tmp/book.html ../axoraa-logo-studies.pdf
python3 book2.py /tmp/book2.html
node book.cjs /tmp/book2.html ../axoraa-symbol-studies.pdf
```

Logos 32, 33 and 34 use outlines of Special Gothic, the site's typeface (SIL Open Font License). The other letters were drawn for this set.
