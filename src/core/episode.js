/** Which episode is running. Each episode is a fresh page load (?ep=N), so this is fixed for the session. */
import { clamp } from './util.js';
import ep1 from '../episodes/data/ep1.js';
import ep2 from '../episodes/data/ep2.js';
import ep3 from '../episodes/data/ep3.js';
import ep4 from '../episodes/data/ep4.js';
import ep5 from '../episodes/data/ep5.js';

export const EPISODES = { 1: ep1, 2: ep2, 3: ep3, 4: ep4, 5: ep5 };
export const EP_COUNT = Object.keys(EPISODES).length;
export const EP = clamp(parseInt(new URLSearchParams(globalThis.location?.search).get('ep')) || 1, 1, EP_COUNT);
export const LV = EPISODES[EP];
