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
| `src/art/` | The moving drawings. `Crawler.ts` walks jointed cut-outs (crab, beetle), `rigs.ts` holds their joints, `Bender.ts` bends a drawing (Apollo's arm, the elephant's trunk), `animals.ts` holds the walking tortoise and crane, `dial.ts` prints the project wheel |
| `src/scenes/` | The scroll scenes: the paper globe that turns over into a headline, and the project globe that opens into a wheel |
| `src/components/sections/` | Page sections, one file each |
| `src/components/chrome/` | Page transition and the links that trigger it |
| `src/components/ui/` | Loose tiles, picture mosaic, wrappers for the drawings, logo mark, quote modal |
| `src/motion/` | GSAP setup, Lenis smooth scroll, easing tokens, `useScrollProgress` |
| `src/data/` | Content: projects, team, pricing, contact details |
| `public/art/` | The drawings, the 18 pattern tiles and the globe's coastlines |

## Conventions

- **Colour.** Pale paper, one blue ink and a near-black for the menu and footer. Every colour is a token in `src/index.css`; the default Tailwind palette is switched off.
- **Tiles.** Everything sits on squares of `--u`: 20 across the page, 8 on a phone. Loose tiles are lists of `[column, row, face]` at the top of each section; a number as the face picks one of the 18 patterns.
- **Scroll scenes.** A tall section with a sticky child reports 0..1 progress. Scenes ease towards that value every frame, so they never snap.
- **Loading.** three.js and the drawings load only when a scene is near the screen. Rendering stops when it leaves.
- **Reduced motion.** Figures hold still, and the globe and wheel scenes become ordinary sections.
- **Adding a project.** Add it to `src/data/index.ts`. The globe uses 25 covers in a 5x5 atlas, so raise `ATLAS` in `WorkWheel.ts` to go past that. The wheel shows the ids in `PICK_IDS` in `Work.tsx`.

## Credits

The artwork is recoloured and cut up from old prints and textiles that are free to reuse.

- Apollo Belvedere, Hendrick Goltzius, about 1592: Cleveland Museum of Art, CC0.
- Coconut crab (V0022033), Indian elephant (V0023127), Hercules beetle by W. H. Lizars (V0020757), African land tortoise (work ga8ha9vc), demoiselle crane (work yw5zkyn8) and a Bengali woodcut of a woman with a peacock (V0046360): Wellcome Collection, public domain.
- Pattern tiles: textiles from the Art Institute of Chicago and the Cleveland Museum of Art, CC0, and the woodcut above.
- Land outlines: Natural Earth.
