/** The drawings' colours. The page's own colours are in src/index.css; keep INK, SHEET and SPARK the same in both. The pictures in public/art have the ink baked in. */
type RGB = [number, number, number];
const INK_RGB: RGB = [0, 112, 66], SHEET_RGB: RGB = [244, 245, 241];

/** Ink thinned with white: 0 is bare paper, 1 is solid. */
export const tint = (t: number) => INK_RGB.map((v) => Math.round(255 + (v - 255) * t)) as RGB;
const css = (c: RGB) => `rgb(${c.join(',')})`;
/** For shaders. */
export const glsl = (c: RGB) => `vec3(${c.map((v) => (v / 255).toFixed(3)).join(',')})`;

export const ink = (alpha: number) => `rgba(${INK_RGB.join(',')},${alpha})`;
export const sheet = (alpha: number) => `rgba(${SHEET_RGB.join(',')},${alpha})`;
export const INK = '#007042', PAPER = '#ffffff', PALE = css(tint(0.13)), WASH = css(tint(0.28)), MID = css(tint(0.5)), NIGHT = '#0c0d0c';
/** The one warm colour. Only for faults and for whatever is picked right now. */
export const SPARK = '#ff5a3c';
export const GL = { ink: glsl(INK_RGB), sheet: glsl(SHEET_RGB), pale: glsl(tint(0.13)), wash: glsl(tint(0.28)) };
