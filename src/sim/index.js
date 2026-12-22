// Öffentliche Schnittstelle der Simulation.
export { FP, TICK_HZ } from './fixed.js';
export { createRun, defaultLoadout, hpMaxOf, SLOTS, ACTIVE } from './state.js';
export { step } from './step.js';
export { weaponShare, bindTarget, bindBlocked, bindTime, gradeFor, BIND_T, BIND_RANGE } from './player.js';
export { hashState } from './hash.js';
