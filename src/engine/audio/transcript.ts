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

/**
 * Where each speaker label ("NAME:") starts in a line, with the label's
 * name. A label is a run of capital words at the start of the line or
 * after a space, a closing bracket or sentence punctuation, followed by a
 * colon and a space. Timecodes ("4:11") are not labels.
 */
export function speakerLabels(line: string): { at: number; name: string }[] {
  const out: { at: number; name: string }[] = [];
  const label = /(^|[\s\]])([A-Z][A-Z.'-]+(?: [A-Z][A-Z.'-]+){0,2}):(?=\s)/g;
  let m: RegExpExecArray | null;
  while ((m = label.exec(line)))
    out.push({ at: m.index + m[1].length, name: m[2] });
  return out;
}

/**
 * Stage directions ("[long pause]") as [start, end) character ranges. No
 * voice speaks inside them; only the recording's bed plays.
 */
export function stageDirections(line: string): [number, number][] {
  const out: [number, number][] = [];
  let open = -1;
  for (let i = 0; i < line.length; i++) {
    if (line[i] === "[" && open < 0) open = i;
    else if (line[i] === "]" && open >= 0) {
      out.push([open, i + 1]);
      open = -1;
    }
  }
  if (open >= 0) out.push([open, line.length]);
  return out;
}

/**
 * Caption units for a video: one per transcript line, with long paragraphs
 * broken at sentence ends so a caption fits the screen.
 */
export function videoCaptions(body: string, longest = 160) {
  return transcriptLines(body).flatMap((line) =>
    line.length <= longest
      ? [line]
      : (line.match(/[^.!?]+(?:[.!?]+["”’)\]]*|$)\s*/g) ?? [line])
          .map((s) => s.trim())
          .filter(Boolean),
  );
}
