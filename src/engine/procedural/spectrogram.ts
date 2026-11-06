export const glyphs: Record<string, string[]> = {
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  Y: ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
};
export const message = "REYES";
export function isLit(col: number, row: number) {
  const letter = message[Math.floor(col / 6)];
  return !!letter && col % 6 < 5 && glyphs[letter][row][col % 6] === "1";
}
let cached: Float32Array | null = null;
export function generateOutro() {
  if (cached) return cached;
  const sampleRate = 48000,
    data = new Float32Array(sampleRate * 40);
  const melody = [65, 69, 72, 76, 74, 72, 69, 67];
  for (let i = 0; i < data.length; i++) {
    const time = i / sampleRate;
    const note = 440 * 2 ** ((melody[Math.floor(time * 2) % 8] - 69) / 12);
    data[i] =
      Math.sin(2 * Math.PI * note * time) * 0.055 * Math.exp(-(time % 0.5) * 8);
  }
  for (let col = 0; col < 29; col++)
    for (let row = 0; row < 7; row++)
      if (isLit(col, row)) {
        const start = Math.floor((20 + col * 0.25) * sampleRate),
          n = sampleRate * 0.25,
          f = 17000 - row * 500;
        for (let j = 0; j < n; j++) {
          const envelope = Math.min(1, j / 120, (n - j) / 120);
          data[start + j] +=
            Math.sin((2 * Math.PI * f * j) / sampleRate) * 0.0316 * envelope;
        }
      }
  cached = data;
  return data;
}
export function fft(re: Float64Array, im: Float64Array) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      [re[i], re[j]] = [re[j], re[i]];
      [im[i], im[j]] = [im[j], im[i]];
    }
  }
  for (let len = 2; len <= n; len *= 2) {
    const angle = (-2 * Math.PI) / len;
    for (let i = 0; i < n; i += len)
      for (let j = 0; j < len / 2; j++) {
        const c = Math.cos(angle * j),
          s = Math.sin(angle * j),
          r = re[i + j + len / 2] * c - im[i + j + len / 2] * s,
          q = re[i + j + len / 2] * s + im[i + j + len / 2] * c;
        re[i + j + len / 2] = re[i + j] - r;
        im[i + j + len / 2] = im[i + j] - q;
        re[i + j] += r;
        im[i + j] += q;
      }
  }
}
export function stft(samples: Float32Array, from = 19, to = 29) {
  const size = 2048,
    hop = 512,
    frames: Float32Array[] = [];
  for (
    let offset = Math.floor(from * 48000);
    offset < Math.min(to * 48000, samples.length - size);
    offset += hop
  ) {
    const re = new Float64Array(size),
      im = new Float64Array(size);
    for (let j = 0; j < size; j++)
      re[j] =
        samples[offset + j] *
        (0.5 - 0.5 * Math.cos((2 * Math.PI * j) / (size - 1)));
    fft(re, im);
    const mags = new Float32Array(size / 2);
    for (let i = 0; i < mags.length; i++) mags[i] = Math.hypot(re[i], im[i]);
    frames.push(mags);
  }
  return frames;
}
