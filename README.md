# Axoraa

Marketing site and portfolio for Axoraa. React 19, Vite 7, Tailwind CSS v4, TypeScript.

```bash
npm install
npm run dev       # http://localhost:5173
npm run build     # type-check + production build
npm run lint
```

Optional: set `VITE_QUOTE_ENDPOINT` (for example a Google Apps Script web-app URL) to store quote
requests. Without it, the quote form hands the request to WhatsApp with the details filled in.

## Structure

| Path | What lives there |
| --- | --- |
| `src/art/` | The moving drawings. `Bender.ts` bends a drawing on a fine net (Apollo and his cloak, the reaching arm in the work section, the iron arm above the footer). `Crawler.ts` walks jointed cut-outs, `rigs.ts` holds their joints, `glitch.ts` corrupts and breaks them up. `blueprint.ts` draws the four folding line drawings in the process section |
| `src/scenes/` | `PaperGlobe.ts` is the globe that comes apart and turns over into a headline. `draft.ts` is the drafting board: freehand in, geometry out |
| `src/components/sections/` | Page sections, one file each |
| `src/components/chrome/` | Page transition and the links that trigger it |
| `src/components/ui/` | Loose tiles, picture mosaic, wrappers for the drawings, logo mark, quote modal |
| `src/motion/` | GSAP setup, Lenis smooth scroll, easing tokens, `useScrollProgress` |
| `src/data/` | Content: projects, team, questions, contact details |
| `public/art/` | The drawings, the 18 patterns and the globe's coastlines |

## Conventions

- **Colour.** Pale paper, one banknote-green ink, black for the menu, the numbers, the work and the footer, and a coral spark kept for faults and for whatever is picked. The page's colours are tokens in `src/index.css` (the default Tailwind palette is switched off); the drawings' are in `src/art/palette.ts`. The pictures in `public/art` are printed in the ink, so they need recolouring if it changes.
- **Shape.** Everything sits on a grid of `--u` that you can see (`.grid-lines`): 20 squares across the page, 12 on a tablet, 6 on a phone. `src/lib/grid.ts` has the same numbers for scripts. Every tile, button and card is a plain square-cornered box. Loose tiles are lists of `[column, row, face]` at the top of each section; a number as the face picks one of the 18 patterns. A black section carries `data-surface="night"`, which also turns its grid and focus rings white.
- **Type.** Special Gothic in its normal width and weight. Headings are in lower case (names keep their capitals: `NAMES` in `Drafted.tsx`, or the `.keep` class).
- **Headings that draw themselves.** `src/components/ui/Drafted.tsx` measures a heading, then runs a pen along each line. With `cells` every line gets a paper cell that ends on the grid, as in the hero.
- **Arriving on a page.** `PageTransition.tsx` covers the first load and every route change with the grid, then opens it square by square. Anything that animates on arrival waits for `arrived()` from `src/motion/arrival.ts`; a drawing can hold the cover for up to 1.4 seconds with `holdCover()`.
- **Quotation.** No prices are published. `/quote` holds the request form, which the quote dialog shares (`QuoteForm.tsx`); `/pricing` leads there.
- **Drawing board.** `src/scenes/geometry.ts` turns a freehand line into clean geometry, `src/scenes/draft.ts` draws the board.
- **Scroll scenes.** A tall section with a sticky child reports 0..1 progress. Scenes ease towards that value every frame, so they never snap.
- **Loading.** The drawings load only when a scene is near the screen. Rendering stops when it leaves.
- **Reduced motion.** Figures hold still, and the globe and work scenes become ordinary sections.
- **Adding a project.** Add it to `src/data/index.ts`. The work section shows the ids in `PICK_IDS` in `Work.tsx`. Each process stage links to one project through `seen` in `processSteps`.

## Credits

The artwork is recoloured and cut up from old prints and textiles that are free to reuse.

- Apollo Belvedere, Hendrick Goltzius, about 1592: Cleveland Museum of Art, CC0.
- Ground beetle, *Tefflus megerlei*, W. H. Lizars (work nu95ktay), Hercules beetle, W. H. Lizars (V0020757), woman pointing to the sky, after T. Stothard (work w2azf8a8), a sixteenth-century iron arm (work rbakmq5q) and a Bengali woodcut of a woman with a peacock (V0046360): Wellcome Collection, public domain.
- Pattern tiles: textiles from the Art Institute of Chicago and the Cleveland Museum of Art, CC0, and the woodcut above.
- Land outlines: Natural Earth.
