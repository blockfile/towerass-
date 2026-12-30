import { VOICE_RATE, VOICE_SAMPLES, VOICE_SENDER_BYTES } from '@ascension/shared';
import { isMuted } from '../town/store.js';
import { net } from './socket.js';
import { decodeSample } from './voiceCodec.js';
import captureUrl from './voiceCapture.js?worker&url';

const hex = Array.from({ length: 256 }, (_, i) => i.toString(16).padStart(2, '0'));
const stop = stream => stream?.getTracks().forEach(t => t.stop());

// One live session per tab. Playback and capture share the browser's audio
// clock. The server receives voice only after the player enables the mic.
export function partyVoice(code, heroId, onMode, onTalk, onError) {
  const speakers = new Map();
  let context, stream, source, node, worklet, closed = false, attempt = 0;
  const send = mode => net.inParty(code) && net.send({ t: 'party.voice', code, mode });

  function receive(data) {
    if (closed || context?.state !== 'running' || data.byteLength !== VOICE_SENDER_BYTES + VOICE_SAMPLES) return;
    const bytes = new Uint8Array(data);
    let id = '';
    for (let i = 0; i < VOICE_SENDER_BYTES; i++) id += hex[bytes[i]];
    if (isMuted(id)) return;
    let bus = speakers.get(id);
    if (!bus) {
      const gain = context.createGain();
      gain.gain.value = .82;
      gain.connect(context.destination);
      speakers.set(id, bus = { gain, until: 0 });
    }
    const now = context.currentTime;
    // Absorb normal network jitter. Discard an old burst after tab suspension.
    if (bus.until > now + .24) return;
    const buffer = context.createBuffer(1, VOICE_SAMPLES, VOICE_RATE);
    const pcm = buffer.getChannelData(0);
    for (let i = 0; i < pcm.length; i++) pcm[i] = decodeSample(bytes[VOICE_SENDER_BYTES + i]);
    const audio = context.createBufferSource();
    audio.buffer = buffer;
    audio.connect(bus.gain);
    audio.onended = () => audio.disconnect();
    const start = bus.until > now ? bus.until : now + .065;
    audio.start(start);
    bus.until = start + buffer.duration;
    onTalk(id);
  }

  function stopCapture() {
    attempt++;
    if (node) {
      node.port.onmessage = null;
      node.onprocessorerror = null;
      node.disconnect();
    }
    source?.disconnect();
    stop(stream);
    node = source = stream = null;
  }

  function mute() {
    stopCapture();
    if (!closed) {
      send('listen');
      onMode('listen');
    }
  }

  function leave(notify = true) {
    if (closed) return;
    closed = true;
    stopCapture();
    unsubscribe();
    speakers.clear();
    if (context) context.close().catch(() => {});
    if (notify) send('off');
    onMode('off');
  }

  const unsubscribe = net.on('voice', receive);
  return {
    async join() {
      onMode('joining');
      try {
        context = new AudioContext({ latencyHint: 'interactive' });
        await context.resume();
        if (closed) return;
        if (!send('listen')) throw new Error();
        onMode('listen');
      } catch {
        if (closed) return;
        leave(false);
        onError('Voice could not start. Check your audio output and connection.');
      }
    },
    async unmute() {
      if (closed || !context || stream) return;
      if (!context.audioWorklet || !navigator.mediaDevices?.getUserMedia) {
        onError('Microphone access needs HTTPS or localhost and a browser with audio support.');
        return;
      }
      const ticket = ++attempt;
      onMode('asking');
      try {
        const mic = await navigator.mediaDevices.getUserMedia({ audio: {
          channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true,
        }, video: false });
        if (closed || ticket !== attempt) return stop(mic);
        stream = mic;
        const lost = () => {
          if (ticket !== attempt) return;
          mute();
          onError('Microphone stopped. Check your input device and try again.');
        };
        mic.getAudioTracks()[0].onended = lost;
        worklet ??= context.audioWorklet.addModule(captureUrl);
        await Promise.all([worklet, context.resume()]);
        if (closed || ticket !== attempt) return;
        node = new AudioWorkletNode(context, 'party-capture', {
          numberOfInputs: 1, numberOfOutputs: 1, channelCount: 1, channelCountMode: 'explicit',
          processorOptions: { rate: VOICE_RATE, samples: VOICE_SAMPLES },
        });
        node.onprocessorerror = lost;
        node.port.onmessage = ({ data }) => {
          if (closed || ticket !== attempt || context.currentTime - data.at > .18) return;
          net.sendVoice(data.frame);
          onTalk(heroId);
        };
        source = context.createMediaStreamSource(stream);
        // The processor emits packets and leaves its output silent. No mic monitoring.
        source.connect(node).connect(context.destination);
        if (!send('mic')) throw new Error();
        onMode('mic');
      } catch (error) {
        if (closed || ticket !== attempt) return;
        worklet = null;
        mute();
        onError(error.name === 'NotAllowedError'
          ? 'Microphone access was denied. You can still listen. Allow the mic in site settings to speak.'
          : 'Microphone unavailable. Check your input device and try again.');
      }
    },
    mute, leave,
    keep(members) {
      for (const [id, bus] of speakers) {
        if (!members.some(m => m.characterId === id && m.voice === 'mic') || isMuted(id)) {
          bus.gain.disconnect();
          speakers.delete(id);
        }
      }
    },
  };
}
