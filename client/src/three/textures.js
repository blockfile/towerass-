import * as THREE from 'three';

const cache = new Map();
function paint(key, size, draw) {
  if (cache.has(key)) return cache.get(key);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  draw(canvas.getContext('2d'), size);
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  cache.set(key, t);
  return t;
}
function radial(key, stops) {
  return paint(key, 128, (g, n) => {
    const r = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
    for (const [at, a] of stops) r.addColorStop(at, `rgba(255,255,255,${a})`);
    g.fillStyle = r;
    g.fillRect(0, 0, n, n);
  });
}
/** Soft round falloffs, painted at run time. Shared: do not dispose. */
export const circleShadow = () => radial('shadow', [[0, 1], [0.35, 0.8], [1, 0]]);
export const softDot = () => radial('dot', [[0, 1], [0.25, 0.7], [0.6, 0.15], [1, 0]]);
