import type { Pose } from './Plate';

export const FIGURES = {
  horse: { model: 'horse', rot: [0.06, 0.42, 0], scale: 1.12, offset: [0, 0], density: 62 },
  shell: { model: 'shell', rot: [0.1, 0, 0.12], scale: 1, density: 54, sway: 0.6 },
  crab: { model: 'crab', rot: [-0.62, 0, 0], scale: 1.12, offset: [0, 0.05], density: 58 },
  octopus: { model: 'octopus', rot: [0.18, 0.35, 0], scale: 1.02, offset: [-0.06, -0.12], density: 46 },
  eagle: { model: 'eagle', rot: [0.03, -0.35, 0], scale: 0.92, offset: [0, 0.08], density: 58 },
  /** Seen from low down, on its legs, for walking along an edge. */
  crabWalk: { model: 'crab', rot: [-1.2, 0, Math.PI], scale: 1.12, density: 40 },
} satisfies Record<string, Pose>;
