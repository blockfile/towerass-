// Mono speech, 40 ms per frame. One byte per sample (µ-law).
export const VOICE_RATE = 16000;
export const VOICE_SAMPLES = VOICE_RATE / 25;
// Relayed packets carry a server-supplied Mongo character ID.
export const VOICE_SENDER_BYTES = 12;
