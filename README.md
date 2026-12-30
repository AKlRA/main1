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
| `src/engrave/` | The engraving engine: loads a sculpture, animates it, hatches it in one ink and prints it through a grid of turning tiles |
| `src/scenes/` | The scroll scenes: particle globe, work globe and wheel, the four-stage lion |
| `src/components/sections/` | Page sections, one file each |
| `src/components/chrome/` | Page transition and the links that trigger it |
| `src/components/ui/` | Engraving wrapper, banknote rosette, logo mark, quote modal |
| `src/motion/` | GSAP setup, Lenis smooth scroll, easing tokens, `useScrollProgress` |
| `src/data/` | Content: projects, team, pricing, contact details |
| `public/models/` | Packed sculptures (positions, normals, baked occlusion) and the globe's land points |
| `public/figures/` | Still images shown when WebGL is unavailable |

## Conventions

- **Colour.** White paper and one blue ink. Every colour is a token in `src/index.css`; the default Tailwind palette is switched off.
- **Scroll scenes.** A tall section with a sticky child reports 0..1 progress. Scenes ease towards that value every frame, so they never snap.
- **Loading.** three.js and the models load only when a scene is near the screen. Rendering stops when it leaves.
- **Reduced motion.** Figures hold still, and the globe, particle and wheel scenes become ordinary sections.
- **Adding a project.** Add it to `src/data/index.ts`. The globe uses 25 covers in a 5x5 atlas, so raise `ATLAS` in `WorkWheel.ts` to go past that. The wheel shows the ids in `PICK_IDS` in `Work.tsx`.

## Credits

The horse, eagle, lion, crab and shell are scans from [Three D Scans](https://threedscans.com/). The octopus is generated in code. Land outlines come from Natural Earth.
