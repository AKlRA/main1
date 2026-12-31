# Logo studies

Fifty logo ideas for Axoraa. Every one holds the letters A X O R A A and is a single colour. Nothing here is used by the site yet.

- `axoraa-logo-studies.pdf` shows them all, numbered, with a shortlist at the end.
- `svg/` has one vector file for each, numbered the same way.
- `source/` draws them. It needs Python with `shapely`, `numpy`, `fonttools` and `brotli`, Playwright, and the repo's `node_modules` for the typeface.

```sh
cd brand/logos/source
python3 book.py /tmp/book.html
node book.cjs /tmp/book.html ../axoraa-logo-studies.pdf
```

Logos 32, 33 and 34 use outlines of Special Gothic, the site's typeface (SIL Open Font License). The other letters were drawn for this set.
