// G.711 µ-law companding for 16 kHz mono.
export function encodeSample(sample) {
  const value = 132 + Math.min(32635, Math.round(Math.abs(sample) * 32768));
  const exponent = 24 - Math.clz32(value);
  const mantissa = (value >> (exponent + 3)) & 15;
  const sign = sample < 0 ? 128 : 0;
  return ~(sign | (exponent << 4) | mantissa) & 255;
}

export function decodeSample(byte) {
  const v = ~byte;
  const magnitude = ((132 + (v & 15) * 8) << ((v >> 4) & 7)) - 132;
  return (v & 128 ? -magnitude : magnitude) / 32768;
}
