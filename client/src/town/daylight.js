// All visitors see the same part of a 24-minute day, including after a reload.
export function daylightAt(now) {
  const hour = (now / 60000) % 24;
  const sun = Math.sin((hour - 6) * Math.PI / 12);
  const phase = hour < 5 || hour >= 20 ? 'Night' : hour < 8 ? 'Dawn' : hour < 17 ? 'Day' : 'Dusk';
  return { phase, day: Math.max(0, sun), night: Math.max(0, -sun) };
}
