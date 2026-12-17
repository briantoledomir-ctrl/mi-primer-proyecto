const STORAGE_KEY = "discurso-studio-v1";

function emptyState() {
  return { hearts: {}, vocab: {}, durations: {} };
}

export function loadStudioState() {
  if (typeof window === "undefined") return emptyState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyState();
    const parsed = JSON.parse(raw);
    return {
      hearts: parsed?.hearts && typeof parsed.hearts === "object" ? parsed.hearts : {},
      vocab: parsed?.vocab && typeof parsed.vocab === "object" ? parsed.vocab : {},
      durations: parsed?.durations && typeof parsed.durations === "object" ? parsed.durations : {},
    };
  } catch {
    return emptyState();
  }
}

export function saveStudioState(state) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* ignore quota */
  }
}

export function toggleHeart(state, talk) {
  const key = talk.slug || talk.url;
  const next = { ...state, hearts: { ...state.hearts }, durations: { ...state.durations } };
  if (next.hearts[key]) {
    delete next.hearts[key];
  } else {
    next.hearts[key] = {
      slug: talk.slug,
      title: talk.title,
      speaker: talk.speaker,
      photo: talk.photo || null,
      url: talk.url,
      calling: talk.calling || "",
      at: Date.now(),
    };
  }
  saveStudioState(next);
  return next;
}

export function rememberDuration(state, slug, seconds) {
  if (!slug || !seconds) return state;
  const next = { ...state, durations: { ...state.durations, [slug]: Math.round(seconds) } };
  saveStudioState(next);
  return next;
}

export function addVocabWord(state, entry) {
  const talkKey = entry.talkSlug || entry.talkUrl;
  const next = { ...state, vocab: { ...state.vocab } };
  const current = next.vocab[talkKey] || {
    talkSlug: entry.talkSlug,
    talkTitle: entry.talkTitle,
    talkSpeaker: entry.talkSpeaker,
    talkUrl: entry.talkUrl,
    conferenceLabel: entry.conferenceLabel || "",
    at: Date.now(),
    words: [],
  };
  const wordKey = `${entry.en}`.toLowerCase();
  const existing = current.words.find((item) => item.en.toLowerCase() === wordKey);
  if (existing) {
    const refreshed = current.words.map((item) =>
      item.en.toLowerCase() === wordKey
        ? {
            ...item,
            es: entry.es || item.es,
            phraseEn: entry.phraseEn || item.phraseEn,
            phraseEs: entry.phraseEs || item.phraseEs,
            at: Date.now(),
          }
        : item,
    );
    next.vocab[talkKey] = { ...current, at: Date.now(), words: refreshed };
    saveStudioState(next);
    return next;
  }
  const words = [
    {
      en: entry.en,
      es: entry.es,
      phraseEn: entry.phraseEn,
      phraseEs: entry.phraseEs,
      at: Date.now(),
    },
    ...current.words,
  ];
  next.vocab[talkKey] = {
    ...current,
    conferenceLabel: entry.conferenceLabel || current.conferenceLabel || "",
    at: Date.now(),
    words: words.slice(0, 200),
  };
  saveStudioState(next);
  return next;
}

export function vocabTalksNewestFirst(state) {
  return Object.values(state.vocab || {}).sort((a, b) => (b.at || 0) - (a.at || 0));
}

export function latestWordForTalk(state, talkSlug) {
  const group = state.vocab?.[talkSlug];
  return group?.words?.[0] || null;
}
