/** Transcript lines for synced playback: one spoken line per entry. */
export const transcriptLines = (body: string) =>
  body.split(/\n+/).filter((l) => l.trim());

/** Seconds from a leading "mm:ss" timecode, or null. */
export function lineTimecode(line: string): number | null {
  const m = line.match(/^(\d{1,2}):(\d\d)\b/);
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
}

/**
 * The line being spoken `time` seconds into a recording of `duration`.
 * Timecoded transcripts follow their timecodes; otherwise lines take time
 * in proportion to their length.
 */
export function lineAt(lines: string[], time: number, duration: number) {
  if (!lines.length || duration <= 0) return 0;
  const codes = lines.map(lineTimecode);
  if (codes.every((c) => c !== null)) {
    let current = 0;
    codes.forEach((c, i) => {
      if (time >= c!) current = i;
    });
    return current;
  }
  const total = lines.reduce((n, l) => n + l.length, 0);
  const target = (Math.max(0, Math.min(time, duration)) / duration) * total;
  let seen = 0;
  for (let i = 0; i < lines.length; i++) {
    seen += lines[i].length;
    if (target < seen) return i;
  }
  return lines.length - 1;
}
