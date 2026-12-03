/** Episode builders: each makes its scenery and returns the hooks the engine calls. */
import ep1 from './ep1.js';
import ep2 from './ep2.js';
import ep3 from './ep3.js';
import ep4 from './ep4.js';
import ep5 from './ep5.js';

export const BUILDERS = { 1: ep1, 2: ep2, 3: ep3, 4: ep4, 5: ep5 };
