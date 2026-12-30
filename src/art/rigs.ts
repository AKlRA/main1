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
  hinges: { part: string; at: Pt; amount: number; under?: boolean; bone?: string }[];
  feelers: Pt[][];
}

/** Coconut crab, after a stipple engraving by J. L. D. Coutant (Wellcome Collection, public domain). */
export const CRAB: Rig = {
  src: '/art/crab.webp',
  centre: [552, 880],
  facing: -Math.PI / 2,
  span: 900,
  reach: 640,
  parts: {
    body: [0, 0, 400, 538, 398.7, 589.3, 310.0, 416.7],
    claw_l_finger: [221, 1191, 175, 77, 187.3, 427.3, 136.0, 60.0],
    claw_l: [1060, 542, 303, 236, 170.7, 437.3, 234.7, 182.7],
    arm_l: [701, 825, 180, 185, 333.3, 479.3, 139.3, 143.3],
    thigh_l: [1090, 0, 183, 298, 363.3, 592.0, 142.0, 231.3],
    l1a: [544, 542, 192, 256, 303.3, 640.7, 148.7, 198.7],
    l1b: [128, 1059, 206, 121, 223.3, 634.7, 160.0, 94.0],
    l1c: [0, 1191, 217, 96, 107.3, 670.7, 168.0, 74.7],
    l1d: [803, 542, 126, 242, 30.0, 698.7, 98.0, 187.3],
    l2a: [333, 825, 181, 193, 285.3, 773.3, 140.0, 149.3],
    l2b: [1076, 825, 158, 147, 200.7, 773.3, 122.7, 114.0],
    l2c: [338, 1059, 193, 116, 116.0, 846.7, 149.3, 90.0],
    l2d: [0, 825, 64, 230, 96.0, 897.3, 49.3, 178.0],
    l3a: [0, 1059, 124, 128, 329.3, 891.3, 96.0, 99.3],
    l3b: [950, 0, 136, 301, 241.3, 904.0, 105.3, 233.3],
    claw_r: [68, 825, 261, 201, 705.3, 448.7, 202.0, 156.0],
    arm_r: [885, 825, 187, 151, 626.7, 496.0, 144.7, 117.3],
    thigh_r: [762, 0, 184, 306, 595.3, 593.3, 142.7, 237.3],
    r1a: [0, 542, 183, 279, 655.3, 634.0, 142.0, 216.0],
    r1b: [868, 1059, 188, 108, 737.3, 636.7, 146.0, 84.0],
    r1c: [1060, 1059, 217, 103, 828.7, 666.0, 168.0, 80.0],
    r1d: [933, 542, 123, 241, 978.7, 693.3, 95.3, 186.7],
    r2a: [518, 825, 179, 186, 680.7, 771.3, 138.7, 144.0],
    r2b: [1238, 825, 134, 143, 793.3, 774.0, 104.0, 110.7],
    r2c: [535, 1059, 199, 110, 838.0, 841.3, 154.0, 85.3],
    r2d: [740, 542, 59, 243, 959.3, 886.7, 46.0, 188.0],
    r3a: [738, 1059, 126, 110, 685.3, 892.7, 98.0, 85.3],
    r3b: [632, 0, 126, 309, 763.3, 904.0, 97.3, 239.3],
    tail: [187, 542, 353, 269, 413.3, 980.7, 274.0, 208.7],
    feel_l: [517, 0, 111, 329, 468.7, 390.0, 86.0, 255.3],
    feel_r: [404, 0, 109, 339, 548.7, 382.7, 84.7, 262.7],
  },
  limbs: [
    { kind: 0, joints: [[405, 942], [335, 935], [270, 1130]], bones: ['l3a', 'l3b'] },
    { kind: 1, joints: [[712, 940], [772, 935], [835, 1140]], bones: ['r3a', 'r3b'] },
    { kind: 1, joints: [[408, 870], [300, 800], [245, 872], [122, 915], [145, 1075]], bones: ['l2a', 'l2b', 'l2c', 'l2d'] },
    { kind: 0, joints: [[702, 870], [812, 800], [855, 872], [978, 915], [958, 1078]], bones: ['r2a', 'r2b', 'r2c', 'r2d'] },
    { kind: 0, joints: [[432, 812], [330, 655], [255, 702], [115, 722], [45, 885]], bones: ['l1a', 'l1b', 'l1c', 'l1d'] },
    { kind: 1, joints: [[675, 815], [780, 660], [850, 705], [990, 722], [1058, 880]], bones: ['r1a', 'r1b', 'r1c', 'r1d'] },
    { kind: 'arm', joints: [[462, 805], [420, 608], [362, 560], [190, 462]], bones: ['thigh_l', 'arm_l', 'claw_l'] },
    { kind: 'arm', joints: [[648, 808], [690, 606], [752, 560], [905, 475]], bones: ['thigh_r', 'arm_r', 'claw_r'] },
  ],
  hinges: [
    { part: 'tail', at: [552, 985], amount: 0.07, under: true },
    { part: 'feel_l', at: [542, 625], amount: 0.1, under: true },
    { part: 'feel_r', at: [558, 625], amount: 0.1, under: true },
    { part: 'claw_l_finger', at: [306, 463], amount: 0.2, bone: 'claw_l' },
  ],
  feelers: [
    [[504, 596], [487, 540], [468, 480], [440, 420], [400, 360], [350, 300], [310, 245], [285, 190], [268, 140], [235, 90], [180, 55]],
    [[598, 596], [612, 540], [640, 450], [675, 380], [720, 320], [765, 275], [797, 235], [820, 170], [845, 115], [880, 70], [930, 47]],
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
