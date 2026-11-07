/**
 * Waveform drawing data for an audio file, generated deterministically from
 * the file itself: the same file always draws the same shape, two files
 * never share one. Speech lines become bursts, gaps between lines become
 * near-silence, and longer lines run longer.
 */
function hash(text: string) {
  let h = 2166136261;
  for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}
/** Small seeded PRNG (mulberry32). */
export function seededRandom(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * `columns` peak amplitudes in 0..1 for a file with this id and transcript.
 */
export function waveformPeaks(
  id: string,
  body: string,
  columns: number,
): number[] {
  const rand = seededRandom(hash(id + "\u0000" + body));
  const lines = body.split(/\n+/).filter((l) => l.trim());
  const total = lines.reduce((n, l) => n + l.length, 0) || 1;
  // Each line gets a share of the width plus a short pause after it.
  const segments: { from: number; to: number; loud: number }[] = [];
  let x = 0;
  const pause = Math.max(2, Math.round(columns * 0.012));
  const speech = Math.max(1, columns - pause * lines.length);
  for (const line of lines) {
    const width = Math.max(3, Math.round((line.length / total) * speech));
    segments.push({ from: x, to: x + width, loud: 0.45 + rand() * 0.45 });
    x += width + pause;
  }
  const peaks: number[] = [];
  let phase = rand() * Math.PI * 2;
  const rate = 0.18 + rand() * 0.5;
  for (let c = 0; c < columns; c++) {
    const seg = segments.find((s) => c >= s.from && c < s.to);
    phase += rate;
    if (!seg) {
      peaks.push(0.02 + rand() * 0.04);
      continue;
    }
    // Syllable-like wobble inside each spoken line.
    const syllable = 0.55 + 0.45 * Math.abs(Math.sin(phase));
    peaks.push(Math.min(1, seg.loud * syllable * (0.75 + rand() * 0.35)));
  }
  return peaks;
}
