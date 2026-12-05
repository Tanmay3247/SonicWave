/**
 * Generates deterministic, musical stereo WAV Blob URLs for built-in SonicWave catalog
 * tracks and podcast episodes so real HTML5 <audio> playback works seamlessly offline
 * and in sandboxed environments without external CDN failures.
 */

const blobUrlCache = new Map<string, string>();
const blobCache = new Map<string, Blob>();

function writeString(view: DataView, offset: number, str: string) {
  for (let i = 0; i < str.length; i++) {
    view.setUint8(offset + i, str.charCodeAt(i));
  }
}

export function generateSynthWavBlob(
  trackId: string,
  durationSec = 36,
  seed = 1,
  bpm = 108,
  isPodcast = false,
): Blob {
  const existing = blobCache.get(trackId);
  if (existing) return existing;

  const sampleRate = 22050;
  const numChannels = 2;
  const clampedDuration = Math.max(18, Math.min(48, durationSec));
  const numSamples = Math.floor(sampleRate * clampedDuration);
  const dataSize = numSamples * numChannels * 2;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  // RIFF header
  writeString(view, 0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeString(view, 8, 'WAVE');
  writeString(view, 12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * numChannels * 2, true);
  view.setUint16(32, numChannels * 2, true);
  view.setUint16(34, 16, true);
  writeString(view, 36, 'data');
  view.setUint32(40, dataSize, true);

  // Musical scales & chord progressions based on seed
  const baseFreqs = [130.81, 146.83, 164.81, 174.61, 196.0, 220.0, 246.94];
  const root = baseFreqs[seed % baseFreqs.length];
  const minorIntervals = [1, 1.1892, 1.3348, 1.4983, 1.5874, 1.7818, 2.0];
  const chordRoots = [0, 5, 3, 4]; // i - VI - iv - v feel
  const beatSec = 60 / Math.max(72, Math.min(138, bpm));
  const barSec = beatSec * 4;

  let offset = 44;
  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    const fadeIn = Math.min(1, t / 0.8);
    const fadeOut = Math.min(1, (clampedDuration - t) / 1.5);
    const masterEnv = fadeIn * fadeOut;

    const barIndex = Math.floor(t / barSec) % chordRoots.length;
    const chordDegree = chordRoots[(barIndex + seed) % chordRoots.length];
    const chordBase = root * minorIntervals[chordDegree % minorIntervals.length];

    let left = 0;
    let right = 0;

    if (isPodcast) {
      // Warm ambient studio bed with gentle rhythmic chimes
      const pad =
        Math.sin(2 * Math.PI * chordBase * t) * 0.14 +
        Math.sin(2 * Math.PI * chordBase * 1.5 * t) * 0.08;
      const pulsePhase = (t % (beatSec * 2)) / (beatSec * 2);
      const chimeEnv = Math.exp(-pulsePhase * 6);
      const chimeFreq = chordBase * 2 * minorIntervals[(barIndex + 2) % minorIntervals.length];
      const chime = Math.sin(2 * Math.PI * chimeFreq * t) * chimeEnv * 0.12;
      left = (pad + chime * 0.9) * masterEnv;
      right = (pad + chime * 1.1) * masterEnv;
    } else {
      // Warm analog pad triad
      const fifth = chordBase * 1.4983;
      const minorThird = chordBase * 1.1892;
      const seventh = chordBase * 1.7818;
      const padLfo = 0.75 + 0.25 * Math.sin(2 * Math.PI * 0.22 * t);
      const padL =
        (Math.sin(2 * Math.PI * chordBase * t) * 0.2 +
          Math.sin(2 * Math.PI * minorThird * t + 0.4) * 0.14 +
          Math.sin(2 * Math.PI * fifth * t) * 0.12) *
        padLfo;
      const padR =
        (Math.sin(2 * Math.PI * chordBase * t + 0.25) * 0.2 +
          Math.sin(2 * Math.PI * fifth * t + 0.7) * 0.13 +
          Math.sin(2 * Math.PI * seventh * t) * 0.1) *
        padLfo;

      // Sub bass on beat
      const beatPhase = (t % beatSec) / beatSec;
      const kickEnv = Math.exp(-beatPhase * 12);
      const kickFreq = 48 + 75 * Math.exp(-beatPhase * 28);
      const kick = Math.sin(2 * Math.PI * kickFreq * t) * kickEnv * 0.26;
      const subBass = Math.sin(2 * Math.PI * (chordBase * 0.5) * t) * 0.18;

      // Melodic arpeggio
      const stepSec = beatSec / 2;
      const stepIdx = Math.floor(t / stepSec);
      const stepPhase = (t % stepSec) / stepSec;
      const arpNotes = [1, 1.1892, 1.4983, 1.7818, 2, 1.4983];
      const arpMult = arpNotes[(stepIdx + seed * 3) % arpNotes.length];
      const arpFreq = chordBase * 2 * arpMult;
      const arpEnv = Math.exp(-stepPhase * 5.2);
      const arp =
        (Math.sin(2 * Math.PI * arpFreq * t) * 0.7 +
          Math.sin(2 * Math.PI * arpFreq * 2 * t) * 0.18) *
        arpEnv *
        0.16;

      // Stereo pan for arp
      const pan = 0.5 + 0.35 * Math.sin(stepIdx * 0.9);
      left = (padL + kick + subBass + arp * (1 - pan * 0.5)) * masterEnv;
      right = (padR + kick + subBass + arp * (0.5 + pan * 0.5)) * masterEnv;
    }

    const sL = Math.max(-1, Math.min(1, left));
    const sR = Math.max(-1, Math.min(1, right));
    view.setInt16(offset, Math.round(sL * 32767), true);
    view.setInt16(offset + 2, Math.round(sR * 32767), true);
    offset += 4;
  }

  const blob = new Blob([buffer], { type: 'audio/wav' });
  blobCache.set(trackId, blob);
  return blob;
}

export function getSynthAudioUrl(
  trackId: string,
  durationSec = 36,
  seed = 1,
  bpm = 108,
  isPodcast = false,
): string {
  const existing = blobUrlCache.get(trackId);
  if (existing) return existing;
  const blob = generateSynthWavBlob(trackId, durationSec, seed, bpm, isPodcast);
  const url = URL.createObjectURL(blob);
  blobUrlCache.set(trackId, url);
  return url;
}
