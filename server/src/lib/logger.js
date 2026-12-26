import { config } from '../config/env.js';

const on = config.logLevel !== 'silent';
const line = (level, args) => on && console[level](new Date().toISOString().slice(11, 19), ...args);
export const log = { info: (...a) => line('log', a), warn: (...a) => line('warn', a), error: (...a) => line('error', a) };
