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

export function cuesFromPlainText(text, durationSeconds) {
  const sentences = String(text || "")
    .replace(/\s+/g, " ")
    .split(/(?<=[.!?…])\s+/)
    .map((part) => part.trim())
    .filter((part) => part.length > 1);
  if (!sentences.length) return [];
  const duration = Math.max(Number(durationSeconds) || 0, sentences.length * 3);
  const weights = sentences.map((sentence) => Math.max(12, sentence.length));
  const total = weights.reduce((sum, value) => sum + value, 0);
  let cursor = 0;
  return sentences.map((sentence, index) => {
    const span = (weights[index] / total) * duration;
    const start = cursor;
    cursor += span;
    return { start, end: index === sentences.length - 1 ? duration : cursor, text: sentence };
  });
}

export function activeCueIndex(cues, time) {
  if (!cues.length) return -1;
  let found = -1;
  for (let i = 0; i < cues.length; i += 1) {
    if (time + 0.05 >= cues[i].start) found = i;
    if (time < cues[i].end) return i;
  }
  return found;
}
