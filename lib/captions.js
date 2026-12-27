export function parseTimestamp(value) {
  const clean = String(value || "")
    .trim()
    .replace(",", ".");
  const parts = clean.split(":");
  if (parts.length === 3) {
    return Number(parts[0]) * 3600 + Number(parts[1]) * 60 + Number(parts[2]);
  }
  if (parts.length === 2) {
    return Number(parts[0]) * 60 + Number(parts[1]);
  }
  return Number(clean) || 0;
}

export function parseVtt(text) {
  const cues = [];
  const blocks = String(text || "")
    .replace(/^\uFEFF/, "")
    .replace(/\r/g, "")
    .split(/\n{2,}/);

  for (const block of blocks) {
    const lines = block
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);
    const timeIndex = lines.findIndex((line) => line.includes("-->"));
    if (timeIndex < 0) continue;
    const [startRaw, endRaw] = lines[timeIndex].split("-->");
    const start = parseTimestamp(startRaw);
    const end = parseTimestamp((endRaw || "").trim().split(/\s+/)[0]);
    const spoken = lines
      .slice(timeIndex + 1)
      .join(" ")
      .replace(/<[^>]+>/g, "")
      .replace(/\s+/g, " ")
      .trim();
    if (!spoken || !(end > start)) continue;
    cues.push({ start, end, text: spoken });
  }
  return cues;
}

export function parseYoutubeJson3(payload) {
  const events = Array.isArray(payload?.events) ? payload.events : [];
  const cues = [];
  for (const event of events) {
    if (!event || !Array.isArray(event.segs)) continue;
    const text = event.segs
      .map((seg) => seg.utf8 || "")
      .join("")
      .replace(/\n/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    if (!text) continue;
    const start = Number(event.tStartMs || 0) / 1000;
    const duration = Number(event.dDurationMs || 0) / 1000;
    const end = start + Math.max(duration, 0.4);
    cues.push({ start, end, text });
  }
  return cues;
}

function splitWords(text) {
  return String(text || "")
    .split(/\s+/)
    .filter(Boolean);
}

function wordEndsClause(word) {
  // Break after commas, periods, and similar clause marks (keep trailing quotes/brackets).
  return /[,.;:!?…—–]["'”’)\]]*$/u.test(String(word || ""));
}

function timedWordsFromCues(cues) {
  const words = [];
  for (const cue of cues || []) {
    const parts = splitWords(cue.text);
    if (!parts.length) continue;
    const span = Math.max(0.2, Number(cue.end) - Number(cue.start));
    const weights = parts.map((word) => Math.max(1, word.replace(/[^\p{L}\p{N}]/gu, "").length || 1));
    const total = weights.reduce((sum, value) => sum + value, 0) || 1;
    let seen = 0;
    parts.forEach((word, index) => {
      const startRatio = seen / total;
      seen += weights[index] / total;
      const endRatio = index === parts.length - 1 ? 1 : seen;
      const start = Number(cue.start) + startRatio * span;
      const end = Number(cue.start) + endRatio * span;
      words.push({ word, start, end: Math.max(end, start + 0.05) });
    });
  }
  return words;
}

/**
 * Rebuild teleprompter lines so each line starts at the beginning or right after
 * a comma/period (and similar clause marks). Long runs without punctuation still
 * split after maxWords so a line never stays endless.
 */
export function resegmentCuesByPunctuation(cues, { maxWords = 22 } = {}) {
  const timedWords = timedWordsFromCues(cues);
  if (!timedWords.length) return [];

  const segments = [];
  let bucket = [];

  for (const item of timedWords) {
    bucket.push(item);
    const shouldBreak = wordEndsClause(item.word) || bucket.length >= maxWords;
    if (!shouldBreak) continue;
    segments.push(bucket);
    bucket = [];
  }
  if (bucket.length) segments.push(bucket);

  return segments.map((segment, index) => {
    const start = segment[0].start;
    const end = segment[segment.length - 1].end;
    return {
      start,
      end: index === segments.length - 1 ? Math.max(end, start + 0.2) : end,
      text: segment.map((item) => item.word).join(" "),
    };
  });
}

export function cuesFromPlainText(text, durationSeconds) {
  const sentences = String(text || "")
    .replace(/\s+/g, " ")
    .split(/(?<=[,.;:!?…])\s+/)
    .map((part) => part.trim())
    .filter((part) => part.length > 1);
  if (!sentences.length) return [];
  // Con la duración real del video el texto termina junto con él.
  const duration = Number(durationSeconds) > 0 ? Number(durationSeconds) : sentences.length * 3;
  const weights = sentences.map((sentence) => Math.max(12, sentence.length));
  const total = weights.reduce((sum, value) => sum + value, 0);
  let cursor = 0;
  const cues = sentences.map((sentence, index) => {
    const span = (weights[index] / total) * duration;
    const start = cursor;
    cursor += span;
    return { start, end: index === sentences.length - 1 ? duration : cursor, text: sentence };
  });
  return resegmentCuesByPunctuation(cues);
}

export function activeCueIndex(cues, time) {
  if (!cues.length) return -1;
  let found = -1;
  for (let i = 0; i < cues.length; i += 1) {
    if (time + 0.05 >= cues[i].start) found = i;
    // En una pausa se queda en lo último que se dijo.
    else if (found >= 0) return found;
    if (time < cues[i].end) return i;
  }
  return found;
}
