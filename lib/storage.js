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

// Dos conferencias pueden tener discursos con el mismo slug, así que la clave
// incluye año y mes. Los favoritos antiguos usaban solo el slug: se reconocen
// por el enlace.
export function heartKey(state, talk) {
  if (state.hearts[talk.id]) return talk.id;
  const old = state.hearts[talk.slug];
  if (old && old.url === talk.url) return talk.slug;
  return "";
}

export function toggleHeart(state, talk) {
  const key = heartKey(state, talk) || talk.id || talk.url;
  const next = { ...state, hearts: { ...state.hearts }, durations: { ...state.durations } };
  if (next.hearts[key]) {
    delete next.hearts[key];
  } else {
    next.hearts[key] = {
      id: talk.id,
      slug: talk.slug,
      conferenceLabel: talk.conferenceLabel || "",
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
  const old = state.vocab[entry.talkOldSlug];
  const talkKey = old && old.talkUrl === entry.talkUrl ? entry.talkOldSlug : entry.talkSlug || entry.talkUrl;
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

export function exportStudioState(state) {
  return JSON.stringify({ app: "discurso", version: 1, ...state });
}

// Suma una copia guardada a lo que ya hay, sin borrar nada.
export function importStudioState(state, raw) {
  let data;
  try {
    data = JSON.parse(raw);
  } catch {
    throw new Error("Ese archivo no es una copia de Discurso.");
  }
  if (data?.app !== "discurso") throw new Error("Ese archivo no es una copia de Discurso.");
  const plain = (value) => (value && typeof value === "object" && !Array.isArray(value) ? value : {});
  const vocab = { ...state.vocab };
  for (const [key, group] of Object.entries(plain(data.vocab))) {
    if (!Array.isArray(group?.words)) continue;
    const words = group.words.filter((item) => typeof item?.en === "string");
    const mine = vocab[key]?.words || [];
    const known = new Set(mine.map((item) => item.en.toLowerCase()));
    vocab[key] = {
      ...group,
      ...vocab[key],
      words: [...mine, ...words.filter((item) => !known.has(item.en.toLowerCase()))],
    };
  }
  const hearts = { ...state.hearts };
  for (const [key, item] of Object.entries(plain(data.hearts))) {
    if (!hearts[key] && typeof item?.url === "string" && typeof item?.title === "string") hearts[key] = item;
  }
  const next = { hearts, vocab, durations: { ...plain(data.durations), ...state.durations } };
  saveStudioState(next);
  return next;
}
