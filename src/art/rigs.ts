/** Where a cut-out sits: [atlas x, y, w, h, drawing x, y, w, h]. */
export type Part = [number, number, number, number, number, number, number, number];
type Pt = [number, number];

export interface Limb {
  /** Joints from the body outwards, ending at the tip. */
  joints: Pt[];
  /** One cut-out per bone. */
  bones: string[];
  /** Legs carry the body and step in two alternating groups; arms reach. */
  kind: 'arm' | 0 | 1;
}

export interface Rig {
  src: string;
  /** Centre of the body in the drawing, and the way it faces (radians). */
  centre: Pt;
  facing: number;
  /** Drawing units from the centre to the furthest tip. */
  span: number;
  /** How close, in drawing units, it wants to get to what it is chasing. */
  reach: number;
  parts: Record<string, Part>;
  limbs: Limb[];
  /** Cut-outs that sway on a hinge, drawn before (under) or after the body. */
  hinges: { part: string; at: Pt; amount: number; under?: boolean; /** The part it hangs from. */ bone?: string; /** Jaws: 1 closes clockwise, -1 the other way. */ bite?: number }[];
  feelers: Pt[][];
}

/** Ground beetle (Tefflus megerlei), after an engraving by W. H. Lizars (Wellcome Collection, public domain). The front legs reach, the others walk. */
export const BUG: Rig = {
  src: '/art/bug.webp',
  centre: [592, 720],
  facing: -Math.PI / 2,
  span: 1060,
  reach: 760,
  parts: {
    body: [842, 0, 410, 454, 451.3, 308.7, 273.3, 302.7],
    mand_l: [1091, 1751, 106, 209, 493.3, 106.0, 70.7, 139.3],
    mand_r: [1201, 1751, 86, 207, 619.3, 107.3, 57.3, 138.0],
    head: [849, 1397, 496, 301, 368.7, 160.7, 330.7, 200.7],
    tail: [0, 0, 652, 973, 380.0, 605.3, 434.7, 648.7],
    fla: [566, 2056, 195, 157, 345.3, 445.3, 130.0, 104.7],
    flb: [683, 1397, 162, 338, 255.3, 242.0, 108.0, 225.3],
    flc: [743, 1751, 344, 219, 72.0, 136.7, 229.3, 146.0],
    fra: [765, 2056, 196, 145, 707.3, 430.0, 130.7, 96.7],
    frb: [944, 977, 188, 363, 802.0, 229.3, 125.3, 242.0],
    frc: [0, 1751, 331, 301, 875.3, 70.0, 220.7, 200.7],
    mla: [277, 2056, 285, 163, 305.3, 636.0, 190.0, 108.7],
    mlb: [0, 977, 210, 416, 198.0, 723.3, 140.0, 277.3],
    mlc: [0, 1397, 335, 350, 24.7, 924.0, 223.3, 233.3],
    mra: [0, 2056, 273, 168, 693.3, 633.3, 182.0, 112.0],
    mrb: [471, 977, 228, 392, 843.3, 712.7, 152.0, 261.3],
    mrc: [339, 1397, 340, 339, 942.7, 917.3, 226.7, 226.0],
    hla: [335, 1751, 209, 287, 278.0, 944.0, 139.3, 191.3],
    hlb: [748, 0, 90, 488, 262.7, 1104.0, 60.0, 325.3],
    hlc: [214, 977, 253, 404, 144.7, 1379.3, 168.7, 269.3],
    hra: [548, 1751, 191, 259, 781.3, 954.0, 127.3, 172.7],
    hrb: [656, 0, 88, 506, 864.7, 1091.3, 58.7, 337.3],
    hrc: [703, 977, 237, 384, 883.3, 1368.7, 158.0, 256.0],
  },
  limbs: [
    { kind: 0, joints: [[400, 965], [290, 1112], [288, 1388], [170, 1625]], bones: ['hla', 'hlb', 'hlc'] },
    { kind: 1, joints: [[798, 968], [894, 1108], [904, 1385], [1030, 1600]], bones: ['hra', 'hrb', 'hrc'] },
    { kind: 1, joints: [[486, 662], [325, 732], [235, 955], [42, 1130]], bones: ['mla', 'mlb', 'mlc'] },
    { kind: 0, joints: [[706, 660], [856, 730], [958, 930], [1158, 1100]], bones: ['mra', 'mrb', 'mrc'] },
    { kind: 'arm', joints: [[468, 520], [352, 462], [285, 260], [90, 155]], bones: ['fla', 'flb', 'flc'] },
    { kind: 'arm', joints: [[714, 502], [824, 450], [886, 246], [1085, 90]], bones: ['fra', 'frb', 'frc'] },
  ],
  hinges: [
    { part: 'tail', at: [590, 612], amount: 0.05, under: true },
    { part: 'head', at: [590, 352], amount: 0.09, under: true },
    { part: 'mand_l', at: [522, 238], amount: 0.24, bone: 'head', bite: 1 },
    { part: 'mand_r', at: [650, 238], amount: 0.24, bone: 'head', bite: -1 },
  ],
  feelers: [
    [[532, 246], [470, 235], [405, 203], [352, 156], [302, 104], [252, 76], [200, 62], [138, 57]],
    [[645, 252], [700, 238], [760, 200], [820, 150], [880, 106], [940, 76], [1000, 56], [1048, 45]],
  ],
};

/** Hercules beetle, after an engraving by W. H. Lizars (Wellcome Collection, public domain). */
export const BEETLE: Rig = {
  src: '/art/beetle.webp',
  centre: [600, 262],
  facing: Math.PI,
  span: 560,
  reach: 540,
  parts: {
    body: [368, 0, 700, 282, 84.0, 159.3, 542.7, 218.7],
    tail: [0, 0, 364, 293, 607.3, 146.0, 282.0, 227.3],
    l1a: [0, 458, 213, 72, 408.0, 155.3, 165.3, 56.0],
    l1b: [217, 458, 175, 60, 293.3, 150.7, 136.0, 46.7],
    r1a: [0, 297, 211, 157, 425.3, 353.3, 163.3, 122.0],
    r1b: [1072, 0, 101, 169, 371.3, 442.0, 78.0, 130.7],
    l2a: [1176, 297, 181, 78, 618.0, 112.0, 140.0, 60.7],
    l2b: [1021, 297, 151, 83, 740.7, 71.3, 117.3, 64.0],
    r2a: [1177, 0, 141, 169, 597.3, 335.3, 109.3, 130.7],
    r2b: [622, 297, 204, 120, 684.0, 432.0, 158.0, 93.3],
    l3a: [443, 297, 175, 123, 769.3, 165.3, 136.0, 95.3],
    l3b: [396, 458, 187, 53, 881.3, 221.3, 145.3, 41.3],
    r3a: [215, 297, 224, 131, 717.3, 359.3, 173.3, 101.3],
    r3b: [830, 297, 187, 92, 870.0, 427.3, 144.7, 71.3],
  },
  limbs: [
    { kind: 0, joints: [[562, 165], [424, 190], [297, 165]], bones: ['l1a', 'l1b'] },
    { kind: 1, joints: [[575, 365], [440, 455], [385, 572]], bones: ['r1a', 'r1b'] },
    { kind: 1, joints: [[633, 157], [750, 128], [855, 80]], bones: ['l2a', 'l2b'] },
    { kind: 0, joints: [[612, 345], [690, 455], [830, 515]], bones: ['r2a', 'r2b'] },
    { kind: 0, joints: [[778, 172], [890, 246], [1025, 240]], bones: ['l3a', 'l3b'] },
    { kind: 1, joints: [[742, 365], [876, 440], [1008, 485]], bones: ['r3a', 'r3b'] },
  ],
  hinges: [{ part: 'tail', at: [618, 255], amount: 0.035, under: true }],
  feelers: [],
};
