import { encodeSample } from './voiceCodec.js';

// The browser chooses the device rate. Average input samples into mono frames
// and carry the fractional step across render blocks (including 44.1 kHz).
class Capture extends AudioWorkletProcessor {
  constructor({ processorOptions: { rate, samples } }) {
    super();
    this.rate = rate;
    this.frame = new Uint8Array(samples);
    this.phase = this.sum = this.count = this.index = this.power = this.tail = 0;
  }
  process(inputs) {
    const mono = inputs[0]?.[0];
    if (!mono) return true;
    for (const sample of mono) {
      this.sum += sample;
      this.count++;
      this.phase += this.rate;
      if (this.phase < sampleRate) continue;
      this.phase -= sampleRate;
      const v = this.sum / this.count;
      this.sum = this.count = 0;
      this.power += v * v;
      this.frame[this.index++] = encodeSample(v);
      if (this.index === this.frame.length) {
        // Keep soft syllables just after speech. Silence costs no packets.
        if (this.power / this.index > .000006) this.tail = 9;
        if (this.tail > 0) {
          this.tail--;
          this.port.postMessage({ frame: this.frame, at: currentTime });
        }
        this.power = this.index = 0;
      }
    }
    return true;
  }
}

registerProcessor('party-capture', Capture);
