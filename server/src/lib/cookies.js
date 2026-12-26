import { config } from '../config/env.js';

/**
 * The name of a cookie that only this very host can set. Browsers accept the prefix only over https, for every path and
 * without a domain, so a neighbouring site cannot plant one with a value it knows. On http in development it is left out.
 */
export const ownCookie = (name) => (config.production ? `__Host-${name}` : name);
