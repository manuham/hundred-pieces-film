// Small helpers without a browser, so schedule.js can use them in Node too.
export const clamp = (x) => Math.max(0, Math.min(1, x));
export const mix = (a, b, k) => a + (b - a) * k;
export const smooth = (k) => k * k * k * (k * (k * 6 - 15) + 10);
export const out = (k) => 1 - Math.pow(1 - k, 3);
export const during = (t, a, b) => clamp((t - a) / (b - a));
export const spread = (n, a, b) => Array.from({ length: n }, (_, i) => a + ((b - a) * i) / Math.max(1, n - 1)); // n times from a to b
export function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
