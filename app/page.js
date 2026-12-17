"use client";

import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import {
  addVocabWord,
  loadStudioState,
  rememberDuration,
  toggleHeart,
  vocabTalksNewestFirst,
} from "../lib/storage.js";

const ICON_STROKE = "1.5";

function IconTemple() {
  return <img className="brand-mark" src="/icons/brand-mark.png" alt="" width={28} height={28} />;
}

function IconCalendar() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="3.5" y="5" width="17" height="15" rx="2.5" stroke="currentColor" strokeWidth={ICON_STROKE} />
      <path d="M8 3.5v3M16 3.5v3M3.5 9.5h17" stroke="currentColor" strokeWidth={ICON_STROKE} strokeLinecap="round" />
    </svg>
  );
}

function IconBook() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M5 5.5A2.5 2.5 0 0 1 7.5 3H20v15.5H7.5A2.5 2.5 0 0 0 5 21V5.5Z"
        stroke="currentColor"
        strokeWidth={ICON_STROKE}
        strokeLinejoin="round"
      />
      <path d="M5 18.5h12.5" stroke="currentColor" strokeWidth={ICON_STROKE} strokeLinecap="round" />
    </svg>
  );
}

function IconClock() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="8" stroke="currentColor" strokeWidth={ICON_STROKE} />
      <path d="M12 8v4.5l2.5 1.5" stroke="currentColor" strokeWidth={ICON_STROKE} strokeLinecap="round" />
    </svg>
  );
}

function IconHeart({ filled = false }) {
  // SF Symbols–style heart, square viewBox, optically centered.
  const d =
    "M12 21.35 10.55 20.03C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35Z";
  return filled ? (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
      <path fill="currentColor" d={d} />
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" aria-hidden="true">
      <path d={d} stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}

function IconCheck() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M5 12.5 10 17.5 19 7.5"
        stroke="currentColor"
        strokeWidth={ICON_STROKE}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function IconPlay() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M9.2 6.8c-.7-.4-1.7.1-1.7.9v8.6c0 .8 1 1.3 1.7.9l7.2-4.3c.7-.4.7-1.4 0-1.8L9.2 6.8Z"
      />
    </svg>
  );
}

function IconSpeaker() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M4 10v4h3l5 4V6l-5 4H4Z" fill="currentColor" />
      <path d="M16 9.5a3.5 3.5 0 0 1 0 5" stroke="currentColor" strokeWidth={ICON_STROKE} strokeLinecap="round" />
      <path d="M18.2 7a6 6 0 0 1 0 10" stroke="currentColor" strokeWidth={ICON_STROKE} strokeLinecap="round" />
    </svg>
  );
}

function IconBack() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M15 5 8 12l7 7"
        stroke="currentColor"
        strokeWidth={ICON_STROKE}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function IconSearch() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="11" cy="11" r="6.5" stroke="currentColor" strokeWidth={ICON_STROKE} />
      <path d="M16.2 16.2 20 20" stroke="currentColor" strokeWidth={ICON_STROKE} strokeLinecap="round" />
    </svg>
  );
}

function IconChevron() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M7 10l5 5 5-5"
        stroke="currentColor"
        strokeWidth={ICON_STROKE}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function formatMinutes(seconds) {
  const value = Number(seconds) || 0;
  if (value <= 0) return "";
  return `${Math.max(1, Math.round(value / 60))} min`;
}

function fold(value) {
  return String(value || "")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase();
}

function oneLineCalling(calling, maxChars = 44) {
  const text = String(calling || "").trim();
  if (!text) return "";
  if (text.length <= maxChars) return text;
  const cut = text.slice(0, maxChars);
  const at = cut.lastIndexOf(" ");
  const base = (at > 18 ? cut.slice(0, at) : cut).trim();
  return `${base}…`;
}

function isMeaningPending(meaning) {
  return String(meaning || "").trim() === "…";
}

function hasUsableMeaning(meaning) {
  const text = String(meaning || "").trim();
  if (!text || text === "…" || text === "Sin significado" || text === "guardada") return false;
  return true;
}

function highlightWordInPhrase(phrase, word) {
  const source = String(phrase || "");
  const target = String(word || "").trim();
  if (!source || !target) return source;
  const foldedTarget = fold(target);
  const parts = source.split(/(\s+)/);
  return parts.map((part, index) => {
    if (!part.trim()) return part;
    const cleaned = part.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "");
    if (fold(cleaned) === foldedTarget) {
      return (
        <mark className="vocab-glow" key={`glow-${index}`}>
          {part}
        </mark>
      );
    }
    return <Fragment key={`part-${index}`}>{part}</Fragment>;
  });
}

function splitWords(text) {
  return String(text || "")
    .split(/\s+/)
    .filter(Boolean);
}

function cleanWord(word) {
  return String(word || "")
    .replace(/^[^A-Za-zÁÉÍÓÚÜÑáéíóúüñ0-9]+|[^A-Za-zÁÉÍÓÚÜÑáéíóúüñ0-9]+$/g, "")
    .trim();
}

function activeCueIndex(cues, time) {
  if (!cues.length) return -1;
  let found = -1;
  for (let i = 0; i < cues.length; i += 1) {
    if (time + 0.05 >= cues[i].start) found = i;
    if (time < cues[i].end) return i;
  }
  return found;
}

function activeWordIndex(cue, time) {
  const words = splitWords(cue.text);
  if (!words.length) return 0;
  const span = Math.max(0.2, cue.end - cue.start);
  const progress = Math.min(0.999, Math.max(0, (time - cue.start) / span));
  const weights = words.map((word) => Math.max(1, word.replace(/[^\p{L}\p{N}]/gu, "").length));
  const total = weights.reduce((sum, value) => sum + value, 0);
  let seen = 0;
  for (let i = 0; i < weights.length; i += 1) {
    seen += weights[i] / total;
    if (progress < seen) return i;
  }
  return words.length - 1;
}

function wordStartTime(cue, wordAt) {
  const words = splitWords(cue.text);
  if (!words.length) return cue.start;
  const weights = words.map((word) => Math.max(1, word.replace(/[^\p{L}\p{N}]/gu, "").length));
  const total = weights.reduce((sum, value) => sum + value, 0);
  const before = weights.slice(0, wordAt).reduce((sum, value) => sum + value, 0);
  const span = Math.max(0.2, cue.end - cue.start);
  return cue.start + (before / total) * span;
}

function cueProgress(cues, time) {
  if (!cues.length) return 0;
  if (time <= cues[0].start) return 0;
  for (let i = 0; i < cues.length; i += 1) {
    const cue = cues[i];
    if (time < cue.end || i === cues.length - 1) {
      const span = Math.max(0.2, cue.end - cue.start);
      const local = Math.min(1, Math.max(0, (time - cue.start) / span));
      return i + local;
    }
  }
  return cues.length - 1;
}

function masterWordTimes(cues) {
  const words = [];
  for (const cue of cues) {
    const parts = splitWords(cue.text);
    parts.forEach((_, wordAt) => {
      const start = wordStartTime(cue, wordAt);
      const end = wordAt + 1 < parts.length ? wordStartTime(cue, wordAt + 1) : cue.end;
      words.push({ start, end: Math.max(end, start + 0.05) });
    });
  }
  return words;
}

function allWords(cues) {
  const words = [];
  cues.forEach((cue, cueIndex) => {
    splitWords(cue.text).forEach((word, wordIndex) => {
      words.push({ cueIndex, wordIndex, word: cleanWord(word) || word });
    });
  });
  return words;
}

// Map another language onto the spoken video by matching word progress,
// so English and Spanish stay on the same part of the talk.
function remapCuesByWordProgress(slaveCues, masterCues) {
  if (!slaveCues.length) return [];
  if (!masterCues.length) return slaveCues.map((cue) => ({ ...cue }));

  const masterWords = masterWordTimes(masterCues);
  const slaveWords = allWords(slaveCues);
  if (!masterWords.length || !slaveWords.length) {
    return slaveCues.map((cue) => ({ ...cue }));
  }

  const timed = slaveCues.map((cue) => ({
    ...cue,
    start: Number.POSITIVE_INFINITY,
    end: 0,
  }));

  slaveWords.forEach((slave, index) => {
    const ratio = slaveWords.length === 1 ? 0 : index / (slaveWords.length - 1);
    const masterIndex = Math.min(
      masterWords.length - 1,
      Math.round(ratio * (masterWords.length - 1)),
    );
    const master = masterWords[masterIndex];
    const cue = timed[slave.cueIndex];
    cue.start = Math.min(cue.start, master.start);
    cue.end = Math.max(cue.end, master.end);
  });

  return timed.map((cue, index) => {
    const start = Number.isFinite(cue.start) ? cue.start : masterCues[0].start;
    const end = cue.end > start ? cue.end : start + 0.25;
    return {
      ...slaveCues[index],
      start,
      end: index === timed.length - 1 ? Math.max(end, masterCues[masterCues.length - 1].end) : end,
    };
  });
}

const spokenAudioCache = new Map();
let currentSpokenAudio = null;

function pickBrowserVoice(lang) {
  if (typeof window === "undefined" || !window.speechSynthesis) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;

  const prefixes = lang === "es" ? ["es-us", "es-mx", "es-es", "es"] : ["en-us", "en-gb", "en"];
  const scored = voices
    .map((voice) => {
      const voiceLang = String(voice.lang || "").toLowerCase();
      const name = String(voice.name || "").toLowerCase();
      const langScore = prefixes.findIndex((prefix) => voiceLang.startsWith(prefix));
      if (langScore < 0) return null;
      let quality = 0;
      if (name.includes("google")) quality += 6;
      if (name.includes("neural") || name.includes("natural") || name.includes("premium")) quality += 4;
      if (name.includes("enhanced") || name.includes("samantha") || name.includes("aria")) quality += 2;
      if (!voice.localService) quality += 1;
      return { voice, score: quality * 10 - langScore };
    })
    .filter(Boolean)
    .sort((a, b) => b.score - a.score);

  return scored[0]?.voice || null;
}

function speakWithBrowser(word, lang) {
  if (typeof window === "undefined" || !window.speechSynthesis) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(word);
  utterance.lang = lang === "es" ? "es-US" : "en-US";
  utterance.rate = 0.9;
  utterance.pitch = 1;
  const voice = pickBrowserVoice(lang);
  if (voice) utterance.voice = voice;
  window.speechSynthesis.speak(utterance);
}

async function speakWord(word, lang) {
  if (typeof window === "undefined") return;

  if (currentSpokenAudio) {
    currentSpokenAudio.pause();
    currentSpokenAudio = null;
  }
  window.speechSynthesis?.cancel();

  const cacheKey = `${lang}:${fold(word)}`;
  try {
    let objectUrl = spokenAudioCache.get(cacheKey);
    if (!objectUrl) {
      const response = await fetch("/api/speak", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: word, lang }),
      });
      if (!response.ok) throw new Error("speak failed");
      const blob = await response.blob();
      if (!blob.size) throw new Error("empty audio");
      objectUrl = URL.createObjectURL(blob);
      spokenAudioCache.set(cacheKey, objectUrl);
      if (spokenAudioCache.size > 80) {
        const oldest = spokenAudioCache.keys().next().value;
        URL.revokeObjectURL(spokenAudioCache.get(oldest));
        spokenAudioCache.delete(oldest);
      }
    }

    const audio = new Audio(objectUrl);
    currentSpokenAudio = audio;
    await audio.play();
  } catch {
    speakWithBrowser(word, lang);
  }
}

function cueStructureKey(cues) {
  if (!cues?.length) return "empty";
  return `${cues.length}:${Number(cues[0].start).toFixed(2)}:${Number(cues[cues.length - 1].end).toFixed(2)}`;
}

function Teleprompter({ cues, time, language, emptyText, onWordTap, selectedKey, savedWordKey }) {
  const viewportRef = useRef(null);
  const trackRef = useRef(null);
  const lineRefs = useRef([]);
  const offsetRef = useRef(0);
  const rafRef = useRef(0);
  const timeRef = useRef(time);
  const cuesRef = useRef(cues);
  const cueHoldRef = useRef(-1);
  const wordHoldRef = useRef({ cue: -1, word: -1, time: 0 });
  const [highlight, setHighlight] = useState({ cueIndex: -1, wordIndex: -1 });

  timeRef.current = time;
  cuesRef.current = cues;
  const structureKey = cueStructureKey(cues);

  useEffect(() => {
    lineRefs.current = lineRefs.current.slice(0, cues.length);
    offsetRef.current = 0;
    cueHoldRef.current = -1;
    wordHoldRef.current = { cue: -1, word: -1, time: 0 };
    setHighlight({ cueIndex: -1, wordIndex: -1 });
    if (trackRef.current) trackRef.current.style.transform = "translate3d(0, 0, 0)";
  }, [structureKey, language, cues.length]);

  useEffect(() => {
    const tick = () => {
      const viewport = viewportRef.current;
      const track = trackRef.current;
      const currentTime = timeRef.current;
      const liveCues = cuesRef.current;

      if (!viewport || !track || !liveCues.length) {
        rafRef.current = requestAnimationFrame(tick);
        return;
      }

      let cueIndex = activeCueIndex(liveCues, currentTime);
      // Stick with the current cue a moment so boundary flicker does not jump.
      const held = cueHoldRef.current;
      if (held >= 0 && held < liveCues.length) {
        const heldCue = liveCues[held];
        if (currentTime >= heldCue.start - 0.04 && currentTime < heldCue.end + 0.12) {
          cueIndex = held;
        }
      }

      const cue = cueIndex >= 0 ? liveCues[cueIndex] : null;
      const placeholder = !cue || cue.text.trim() === "…";
      let wordIndex = placeholder || !cue ? -1 : activeWordIndex(cue, currentTime);
      if (cue && wordIndex >= 0) {
        const maxWord = Math.max(0, splitWords(cue.text).length - 1);
        wordIndex = Math.min(wordIndex, maxWord);
      }

      // Monotonic word index while time advances; only rewind on a real seek back.
      const hold = wordHoldRef.current;
      const seekBack = currentTime + 0.28 < hold.time;
      if (seekBack) {
        wordHoldRef.current = { cue: cueIndex, word: wordIndex, time: currentTime };
      } else if (cueIndex > hold.cue || (cueIndex === hold.cue && wordIndex >= hold.word)) {
        wordHoldRef.current = { cue: cueIndex, word: wordIndex, time: currentTime };
      } else if (cueIndex === hold.cue) {
        wordIndex = hold.word;
      } else if (cueIndex < hold.cue) {
        cueIndex = hold.cue;
        wordIndex = hold.word;
      } else {
        wordHoldRef.current = { cue: cueIndex, word: wordIndex, time: currentTime };
      }

      if (cueIndex >= 0) cueHoldRef.current = cueIndex;

      setHighlight((prev) =>
        prev.cueIndex === cueIndex && prev.wordIndex === wordIndex ? prev : { cueIndex, wordIndex },
      );

      const progress = currentTime < (liveCues[0]?.start ?? 0) ? 0 : cueProgress(liveCues, currentTime);
      const index = Math.min(liveCues.length - 1, Math.max(0, Math.floor(progress)));
      const nextIndex = Math.min(liveCues.length - 1, index + 1);
      const local = progress - index;
      const currentNode = lineRefs.current[index];
      const nextNode = lineRefs.current[nextIndex];

      if (currentNode) {
        const currentCenter = currentNode.offsetTop + currentNode.offsetHeight / 2;
        const nextCenter = nextNode
          ? nextNode.offsetTop + nextNode.offsetHeight / 2
          : currentCenter;
        const targetCenter = currentCenter + (nextCenter - currentCenter) * local;
        const target = targetCenter - viewport.clientHeight / 2;
        const max = Math.max(0, track.scrollHeight - viewport.clientHeight);
        const clamped = Math.min(max, Math.max(0, target));
        const delta = clamped - offsetRef.current;
        // Soft follow; resist tiny backward jitter while playing.
        if (delta >= 0) {
          offsetRef.current += delta * 0.055;
        } else if (delta < -48) {
          offsetRef.current += delta * 0.1;
        } else {
          offsetRef.current += delta * 0.015;
        }
        track.style.transform = `translate3d(0, ${-offsetRef.current}px, 0)`;
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [structureKey, language]);

  if (!cues.length) {
    return <p className="panel-empty">{emptyText}</p>;
  }

  const { cueIndex, wordIndex } = highlight;

  return (
    <div className="teleprompter" ref={viewportRef}>
      <div className="teleprompter-track" ref={trackRef}>
        {cues.map((item, index) => {
          const words = splitWords(item.text);
          return (
            <p
              className="cue"
              key={`${language}-${index}-${Number(item.start).toFixed(2)}`}
              ref={(node) => {
                lineRefs.current[index] = node;
              }}
            >
              {words.map((word, wordAt) => {
                const key = `${language}-${index}-${wordAt}`;
                const isNow = index === cueIndex && wordAt === wordIndex;
                let classNameWord = "word";
                if (isNow) classNameWord += " is-now";
                if (selectedKey === key) classNameWord += " tapped";
                if (savedWordKey === key) classNameWord += " saved-burst";
                return (
                  <Fragment key={key}>
                    <button
                      type="button"
                      className={classNameWord}
                      onClick={(event) => {
                        event.stopPropagation();
                        onWordTap?.({
                          key,
                          word,
                          language,
                          cueIndex: index,
                          wordIndex: wordAt,
                          start: wordStartTime(item, wordAt),
                        });
                      }}
                    >
                      {word}
                    </button>
                    {wordAt < words.length - 1 ? " " : null}
                  </Fragment>
                );
              })}
            </p>
          );
        })}
      </div>
    </div>
  );
}

function phraseAround(words, wordIndex, maxWords = 4) {
  if (!words.length) return "";
  const start = Math.max(0, wordIndex - 1);
  const end = Math.min(words.length, start + maxWords);
  return words
    .slice(start, end)
    .map((word) => cleanWord(word) || word)
    .filter(Boolean)
    .slice(0, maxWords)
    .join(" ");
}

export default function HomePage() {
  const [url, setUrl] = useState("");
  const [talk, setTalk] = useState(null);
  const [talkMeta, setTalkMeta] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [time, setTime] = useState(0);
  const [translations, setTranslations] = useState({});
  const [conference, setConference] = useState(null);
  const [conferenceError, setConferenceError] = useState("");
  const [sessionList, setSessionList] = useState(null);
  const [sessionsOpen, setSessionsOpen] = useState(false);
  const [openYear, setOpenYear] = useState("");
  const [vocabOpen, setVocabOpen] = useState(false);
  const [vocabFocusTalk, setVocabFocusTalk] = useState("");
  const [query, setQuery] = useState("");
  const [studio, setStudio] = useState({ hearts: {}, vocab: {}, durations: {} });
  const [selectedKey, setSelectedKey] = useState("");
  const [savedWordKey, setSavedWordKey] = useState("");
  const [peekWord, setPeekWord] = useState(null);
  const [meaningCache, setMeaningCache] = useState({});
  const [heartBurstId, setHeartBurstId] = useState("");
  const [videoStarted, setVideoStarted] = useState(false);
  const videoRef = useRef(null);
  const sessionSheetRef = useRef(null);
  const sessionTouchRef = useRef({ startY: 0 });
  const playerRef = useRef(null);
  const playbackTimeRef = useRef(0);
  const wordTapRef = useRef({ key: "", at: 0 });
  const cardTapRef = useRef({ slug: "", at: 0, timer: 0 });
  const heartBurstTimer = useRef(0);
  const savedWordTimer = useRef(0);
  const peekTimer = useRef(0);
  const translatingRef = useRef(new Set());
  const translateCooldownRef = useRef(0);

  const visibleTalks = useMemo(() => {
    const talks = conference?.talks || [];
    const q = fold(query.trim());
    if (!q) return talks;
    return talks.filter((item) => {
      const hay = fold(`${item.speaker || ""} ${item.title || ""} ${item.calling || ""}`);
      return hay.includes(q);
    });
  }, [conference, query]);

  const vocabGroups = useMemo(() => {
    const groups = vocabTalksNewestFirst(studio);
    if (!vocabFocusTalk) return groups;
    return groups.filter((group) => (group.talkSlug || group.talkUrl) === vocabFocusTalk);
  }, [studio, vocabFocusTalk]);

  const conferenceHeading = conference?.label || "Conferencia General";

  const englishCues = useMemo(() => {
    if (!talk) return [];
    const native = talk.englishCues?.length
      ? talk.englishCues
      : talk.spokenLanguage === "en"
        ? talk.cues
        : [];
    if (!native.length) return [];
    if (talk.spokenLanguage === "en") return native;
    const timeline = talk.cues?.length ? talk.cues : talk.spanishCues || [];
    return remapCuesByWordProgress(native, timeline);
  }, [talk]);

  const spanishCues = useMemo(() => {
    if (!talk) return [];
    if (talk.spokenLanguage === "es") {
      return talk.spanishCues?.length ? talk.spanishCues : talk.cues || [];
    }

    // Spanish panel = Google Translate of English cues, same timestamps.
    // Never use Church Spanish captions (they paraphrase and fall out of sync).
    const source = talk.englishCues?.length ? talk.englishCues : talk.cues || [];
    if (!source.length) return [];
    return source.map((cue, index) => ({
      ...cue,
      text: translations[index] || "…",
    }));
  }, [talk, translations]);

  const useGoogleSpanish = Boolean(talk && talk.spokenLanguage !== "es");

  useEffect(() => {
    setStudio(loadStudioState());
    return () => {
      window.clearTimeout(heartBurstTimer.current);
      window.clearTimeout(savedWordTimer.current);
      window.clearTimeout(peekTimer.current);
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      fetch("/api/conference").then((response) => response.json().then((data) => ({ ok: response.ok, data }))),
      fetch("/api/conference?list=1").then((response) => response.json().then((data) => ({ ok: response.ok, data }))),
    ])
      .then(([conferenceResult, listResult]) => {
        if (cancelled) return;
        if (!conferenceResult.ok) {
          throw new Error(conferenceResult.data.error || "No se pudieron cargar los discursos.");
        }
        setConference(conferenceResult.data);
        if (listResult.ok) setSessionList(listResult.data);
      })
      .catch((loadError) => {
        if (!cancelled) setConferenceError(loadError.message || "No se pudieron cargar los discursos.");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!talk || talk.video?.type !== "youtube" || !talk.video.youtubeId) return undefined;

    let cancelled = false;
    let timer = 0;

    function startPlayer() {
      if (cancelled || !window.YT?.Player) return;
      playerRef.current = new window.YT.Player("youtube-player", {
        videoId: talk.video.youtubeId,
        playerVars: { playsinline: 1, rel: 0, modestbranding: 1 },
        events: {
          onReady: () => {
            timer = window.setInterval(() => {
              const current = playerRef.current?.getCurrentTime?.();
              if (typeof current === "number") setTime(current);
            }, 120);
          },
          onStateChange: (event) => {
            if (event?.data === 1) setVideoStarted(true);
          },
        },
      });
    }

    if (window.YT?.Player) {
      startPlayer();
    } else {
      const previous = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        previous?.();
        startPlayer();
      };
      if (!document.getElementById("youtube-api")) {
        const script = document.createElement("script");
        script.id = "youtube-api";
        script.src = "https://www.youtube.com/iframe_api";
        document.body.appendChild(script);
      }
    }

    return () => {
      cancelled = true;
      window.clearInterval(timer);
      playerRef.current?.destroy?.();
      playerRef.current = null;
    };
  }, [talk]);

  const translationsRef = useRef(translations);

  useEffect(() => {
    playbackTimeRef.current = time;
  }, [time]);

  useEffect(() => {
    translationsRef.current = translations;
  }, [translations]);

  useEffect(() => {
    translatingRef.current = new Set();
    translateCooldownRef.current = 0;
  }, [talk?.title, useGoogleSpanish]);

  useEffect(() => {
    if (!useGoogleSpanish || !talk) return undefined;
    const source = talk.englishCues?.length ? talk.englishCues : talk.cues || [];
    if (!source.length) return undefined;

    let cancelled = false;
    let timer = 0;
    let inFlight = false;

    const fillSpanish = () => {
      if (cancelled || inFlight) return;
      if (Date.now() < translateCooldownRef.current) {
        timer = window.setTimeout(fillSpanish, Math.max(500, translateCooldownRef.current - Date.now()));
        return;
      }

      const current = translationsRef.current;
      const focus = Math.max(0, activeCueIndex(source, playbackTimeRef.current));
      const pending = source
        .map((cue, index) => ({ cue, index }))
        .filter(({ index }) => !current[index] && !translatingRef.current.has(index))
        .sort((a, b) => Math.abs(a.index - focus) - Math.abs(b.index - focus))
        .slice(0, 2);
      if (!pending.length) return;

      inFlight = true;
      for (const row of pending) translatingRef.current.add(row.index);

      Promise.all(
        pending.map(async ({ cue, index }) => {
          try {
            const response = await fetch("/api/translate", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ text: cue.text, mode: "sentence", langpair: "en|es" }),
            });
            if (response.status === 429) {
              translateCooldownRef.current = Date.now() + 3000;
              return { index, spanish: "" };
            }
            const data = await response.json();
            return { index, spanish: data.spanish || data.meaning || "" };
          } catch {
            return { index, spanish: "" };
          } finally {
            translatingRef.current.delete(index);
          }
        }),
      ).then((rows) => {
        inFlight = false;
        if (cancelled) return;
        setTranslations((prev) => {
          const next = { ...prev };
          let added = false;
          for (const row of rows) {
            if (row.spanish) {
              next[row.index] = row.spanish;
              added = true;
            }
          }
          return added ? next : prev;
        });
        const delay = translateCooldownRef.current > Date.now() ? 3200 : 900;
        timer = window.setTimeout(fillSpanish, delay);
      });
    };

    timer = window.setTimeout(fillSpanish, 250);
    const nudge = window.setInterval(() => {
      if (!cancelled) fillSpanish();
    }, 4000);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      window.clearInterval(nudge);
    };
  }, [talk, useGoogleSpanish]);

  function bumpPeekTimer() {
    window.clearTimeout(peekTimer.current);
    peekTimer.current = window.setTimeout(() => {
      setPeekWord(null);
      setSelectedKey("");
    }, 5000);
  }

  function showPeek(next) {
    setPeekWord(next);
    bumpPeekTimer();
  }

  function pauseAt(seconds) {
    setTime(seconds);
    const video = videoRef.current;
    if (video) {
      video.pause();
      video.currentTime = seconds;
      return;
    }
    const player = playerRef.current;
    if (player?.seekTo) {
      player.pauseVideo?.();
      player.seekTo(seconds, true);
    }
  }

  async function resolveMeaning(cleaned, language) {
    const cacheKey = `lookup:${language}:${fold(cleaned)}`;
    if (meaningCache[cacheKey]) return meaningCache[cacheKey];

    const response = await fetch("/api/translate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        text: cleaned,
        mode: "lookup",
        langpair: language === "es" ? "es|en" : "en|es",
      }),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "No se pudo buscar la palabra.");
    const literal = data.literal || data.meaning || data.spanish || data.english || "";
    const senses = Array.isArray(data.senses)
      ? data.senses.map((sense) => String(sense || "").trim()).filter(Boolean).slice(0, 3)
      : literal
        ? [literal]
        : [];
    const payload = { literal, senses, meaning: literal || senses[0] || "" };
    setMeaningCache((current) => ({ ...current, [cacheKey]: payload }));
    return payload;
  }

  async function saveWordToVocab({ cleaned, language, cueIndex, wordIndex, meaning }) {
    const gloss =
      typeof meaning === "object" && meaning
        ? meaning.literal || meaning.meaning || meaning.senses?.[0] || cleaned
        : meaning;
    const sourceCues = language === "en" ? englishCues : spanishCues;
    const words = splitWords(sourceCues[cueIndex]?.text || cleaned);
    const phraseSource = phraseAround(words, wordIndex, 4) || cleaned;
    let phraseEn = language === "en" ? phraseSource : "";
    let phraseEs = language === "es" ? phraseSource : "";
    let en = language === "en" ? cleaned : gloss;
    let es = language === "es" ? cleaned : gloss;

    if (language === "en") {
      try {
        const response = await fetch("/api/translate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: phraseEn, mode: "sentence", langpair: "en|es" }),
        });
        const data = await response.json();
        phraseEs = data.spanish || data.meaning || phraseEs;
      } catch {
        phraseEs = gloss;
      }
    } else {
      try {
        const response = await fetch("/api/translate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: phraseEs, mode: "sentence", langpair: "es|en" }),
        });
        const data = await response.json();
        phraseEn = data.english || data.meaning || phraseEn;
      } catch {
        phraseEn = gloss;
      }
    }

    const meta = talkMeta || {};
    setStudio((current) =>
      addVocabWord(current, {
        talkSlug: meta.slug || talk?.title || "talk",
        talkTitle: meta.title || talk?.title || "Discurso",
        talkSpeaker: meta.speaker || talk?.speaker || "",
        talkUrl: meta.url || url,
        conferenceLabel: conference?.label || conferenceHeading || "",
        en,
        es,
        phraseEn,
        phraseEs,
      }),
    );
  }

  function flashSavedWord(key) {
    setSavedWordKey(key);
    window.clearTimeout(savedWordTimer.current);
    savedWordTimer.current = window.setTimeout(() => setSavedWordKey(""), 700);
  }

  function flashHeartBurst(slug) {
    setHeartBurstId(slug);
    window.clearTimeout(heartBurstTimer.current);
    heartBurstTimer.current = window.setTimeout(() => setHeartBurstId(""), 700);
  }

  function rememberTalkDuration(slug, seconds) {
    if (!slug || !seconds || !Number.isFinite(seconds)) return;
    setStudio((current) => rememberDuration(current, slug, seconds));
  }

  async function handleWordTap({ key, word, language, start, cueIndex, wordIndex }) {
    const cleaned = cleanWord(word);
    if (!cleaned) return;

    const now = Date.now();
    const doubleTap = wordTapRef.current.key === key && now - wordTapRef.current.at < 340;
    wordTapRef.current = { key, at: now };

    pauseAt(start);
    speakWord(cleaned, language);

    setSelectedKey(key);
    showPeek({ word: cleaned, meaning: "…", literal: "…", senses: [], language, cueIndex, wordIndex, key });

    try {
      const lookup = await resolveMeaning(cleaned, language);
      showPeek({
        word: cleaned,
        meaning: lookup.meaning,
        literal: lookup.literal,
        senses: lookup.senses,
        language,
        cueIndex,
        wordIndex,
        key,
      });
      if (doubleTap) {
        flashSavedWord(key);
        await saveWordToVocab({ cleaned, language, cueIndex, wordIndex, meaning: lookup });
        showPeek({
          word: cleaned,
          meaning: hasUsableMeaning(lookup.meaning) ? `${lookup.meaning} · guardada` : "guardada",
          literal: lookup.literal,
          senses: lookup.senses,
          language,
          cueIndex,
          wordIndex,
          key,
        });
      }
    } catch {
      showPeek({ word: cleaned, meaning: "", literal: "", senses: [], language, cueIndex, wordIndex, key });
    }
  }

  async function savePeekWord() {
    if (!peekWord?.word || peekWord.cueIndex == null || peekWord.wordIndex == null) return;
    bumpPeekTimer();
    const meaning = hasUsableMeaning(peekWord.literal || peekWord.meaning)
      ? { literal: peekWord.literal, senses: peekWord.senses, meaning: peekWord.literal || peekWord.meaning }
      : peekWord.word;
    flashSavedWord(peekWord.key || "");
    await saveWordToVocab({
      cleaned: peekWord.word,
      language: peekWord.language || "en",
      cueIndex: peekWord.cueIndex,
      wordIndex: peekWord.wordIndex,
      meaning,
    });
    showPeek({
      ...peekWord,
      meaning: hasUsableMeaning(peekWord.literal || peekWord.meaning)
        ? `${peekWord.literal || peekWord.meaning} · guardada`
        : "guardada",
    });
  }

  async function selectConference(year, month) {
    setSessionsOpen(false);
    setLoading(true);
    setConferenceError("");
    try {
      const response = await fetch(`/api/conference?year=${year}&month=${month}`);
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "No se pudo cargar esa sesión.");
      setConference(data);
    } catch (loadError) {
      setConferenceError(loadError.message || "No se pudo cargar esa sesión.");
    } finally {
      setLoading(false);
    }
  }

  function openTalkSoon(item) {
    window.clearTimeout(cardTapRef.current.timer);
    const timer = window.setTimeout(() => {
      loadTalk(item.url, item);
    }, 280);
    cardTapRef.current = { ...cardTapRef.current, timer };
  }

  function handleTalkRowTap(item) {
    const now = Date.now();
    const doubleTap = cardTapRef.current.slug === item.slug && now - cardTapRef.current.at < 340;
    if (doubleTap) {
      window.clearTimeout(cardTapRef.current.timer);
      cardTapRef.current = { slug: "", at: 0, timer: 0 };
      return;
    }
    cardTapRef.current = { slug: item.slug, at: now, timer: 0 };
    openTalkSoon(item);
  }

  function handleTalkPhotoTap(event, item) {
    event.stopPropagation();
    const now = Date.now();
    const key = `photo:${item.slug}`;
    const doubleTap = cardTapRef.current.slug === key && now - cardTapRef.current.at < 340;
    if (doubleTap) {
      window.clearTimeout(cardTapRef.current.timer);
      cardTapRef.current = { slug: "", at: 0, timer: 0 };
      flashHeartBurst(item.slug);
      setStudio((current) => {
        const already = Boolean(current.hearts[item.slug] || current.hearts[item.url]);
        if (already) return current;
        return toggleHeart(current, item);
      });
      return;
    }
    cardTapRef.current = { slug: key, at: now, timer: 0 };
    openTalkSoon(item);
  }

  function toggleFavorite(event, item) {
    event.stopPropagation();
    window.clearTimeout(cardTapRef.current.timer);
    cardTapRef.current = { slug: "", at: 0, timer: 0 };
    setStudio((current) => toggleHeart(current, item));
  }

  async function loadTalk(nextUrl, meta = null) {
    const value = (nextUrl || "").trim();
    if (!value) {
      setError("No se pudo abrir ese discurso.");
      return;
    }
    setLoading(true);
    setError("");
    setTalk(null);
    setTalkMeta(meta);
    setTime(0);
    setVideoStarted(false);
    setTranslations({});
    setSelectedKey("");
    setSavedWordKey("");
    setPeekWord(null);
    setVocabOpen(false);
    setVocabFocusTalk("");
    setSessionsOpen(false);
    try {
      const response = await fetch("/api/talk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: value }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "No se pudo cargar el discurso.");
      setUrl(value);
      setTalk(data);
      if (meta) setTalkMeta(meta);
      if (data?.duration && meta?.slug) {
        rememberTalkDuration(meta.slug, data.duration);
      }
    } catch (loadError) {
      setError(loadError.message || "No se pudo cargar el discurso.");
    } finally {
      setLoading(false);
    }
  }

  function openVocab(focusTalk = "") {
    setTalk(null);
    setTalkMeta(null);
    setSessionsOpen(false);
    setVocabFocusTalk(focusTalk);
    setVocabOpen(true);
  }

  if (talk) {
    const speaker = talkMeta?.speaker || talk.speaker || talk.title;
    const calling = talkMeta?.calling || talk.calling || "";
    const poster = talkMeta?.photo || talk.photo || "";
    return (
      <main className="app-stage">
        <header className="stage-header">
          <button
            className="back-btn"
            type="button"
            aria-label="Volver"
            onClick={() => {
              setTalk(null);
              setTalkMeta(null);
              setVideoStarted(false);
            }}
          >
            <IconBack />
          </button>
          <div className="stage-heading">
            <strong>{speaker}</strong>
            {calling ? <span>{calling}</span> : null}
          </div>
          <span aria-hidden="true" />
        </header>

        <section className={`stage-video${videoStarted ? " is-playing" : ""}`}>
          {talk.video?.type === "mp4" ? (
            <>
              <video
                ref={videoRef}
                src={talk.video.src}
                poster={poster || undefined}
                controls={videoStarted}
                playsInline
                preload="metadata"
                onPlay={() => setVideoStarted(true)}
                onTimeUpdate={(event) => setTime(event.currentTarget.currentTime)}
                onLoadedMetadata={(event) => {
                  const slug = talkMeta?.slug;
                  if (slug) rememberTalkDuration(slug, event.currentTarget.duration);
                }}
              />
              {!videoStarted ? (
                <button
                  className="video-play-overlay"
                  type="button"
                  aria-label="Reproducir"
                  style={poster ? { backgroundImage: `url(${poster})` } : undefined}
                  onClick={() => {
                    const video = videoRef.current;
                    setVideoStarted(true);
                    if (video) {
                      video.play?.().catch(() => {});
                    }
                  }}
                >
                  <span className="video-play-btn">
                    <IconPlay />
                  </span>
                </button>
              ) : null}
            </>
          ) : talk.video?.type === "youtube" ? (
            <div className="youtube-box" style={poster && !videoStarted ? { backgroundImage: `url(${poster})` } : undefined}>
              <div id="youtube-player" />
              {!videoStarted ? (
                <button
                  className="video-play-overlay is-youtube"
                  type="button"
                  aria-label="Reproducir"
                  onClick={() => {
                    setVideoStarted(true);
                    playerRef.current?.playVideo?.();
                  }}
                >
                  <span className="video-play-btn">
                    <IconPlay />
                  </span>
                </button>
              ) : null}
            </div>
          ) : (
            <p className="panel-empty">Este discurso no trae video.</p>
          )}
        </section>

        <div className="stage-sheet">
          <section className="lang-block lang-en" aria-label="Inglés">
            <Teleprompter
              cues={englishCues}
              time={time}
              language="en"
              emptyText="No hay texto en inglés para este discurso."
              onWordTap={handleWordTap}
              selectedKey={selectedKey}
              savedWordKey={savedWordKey}
            />
          </section>

          <section className="lang-block lang-es" aria-label="Español">
            <Teleprompter
              cues={spanishCues}
              time={time}
              language="es"
              emptyText={
                useGoogleSpanish || talk.needsTranslation
                  ? "Traduciendo el español…"
                  : "No hay texto en español para este discurso."
              }
              onWordTap={handleWordTap}
              selectedKey={selectedKey}
              savedWordKey={savedWordKey}
            />
          </section>

          {peekWord ? (
            <section
              className="vocab-peek"
              aria-live="polite"
              onPointerDown={(event) => {
                event.stopPropagation();
                bumpPeekTimer();
              }}
              onTouchStart={(event) => {
                event.stopPropagation();
                bumpPeekTimer();
              }}
            >
              <div className="vocab-peek-bar">
                <strong>
                  <IconBook /> Vocabulario
                </strong>
                <button
                  type="button"
                  onClick={() => {
                    bumpPeekTimer();
                    openVocab(talkMeta?.slug || "");
                  }}
                >
                  Ver todo ›
                </button>
              </div>
              <div className="vocab-peek-row">
                <span className="vocab-peek-word">{peekWord.word}</span>
                {isMeaningPending(peekWord.meaning) ? (
                  <span className="vocab-peek-meaning">
                    <small>Literal</small>
                    …
                  </span>
                ) : hasUsableMeaning(peekWord.literal || peekWord.meaning) ? (
                  <span className="vocab-peek-meaning">
                    <small>Literal</small>
                    {String(peekWord.literal || peekWord.meaning).replace(/\s·\sguardada$/, "")}
                    {Array.isArray(peekWord.senses) && peekWord.senses.length ? (
                      <>
                        <small className="vocab-peek-senses-label">Acepciones</small>
                        <span className="vocab-peek-senses">
                          {peekWord.senses.slice(0, 3).join(" · ")}
                        </span>
                      </>
                    ) : null}
                  </span>
                ) : peekWord.meaning === "guardada" ? (
                  <span className="vocab-peek-meaning">
                    <small>Vocabulario</small>
                    Guardada
                  </span>
                ) : (
                  <button className="vocab-peek-save" type="button" onClick={savePeekWord}>
                    Guardar
                  </button>
                )}
                <button
                  className="audio-btn"
                  type="button"
                  aria-label="Escuchar pronunciación"
                  onClick={() => {
                    bumpPeekTimer();
                    speakWord(peekWord.word, peekWord.language || "en");
                  }}
                >
                  <IconSpeaker />
                </button>
              </div>
            </section>
          ) : null}
        </div>
      </main>
    );
  }

  return (
    <main className="app-home">
      <header className="home-brand">
        <IconTemple />
        <h1>Discurso</h1>
      </header>

      <div className="home-toolbar">
        <button
          className={`tool-btn${sessionsOpen ? " active" : ""}`}
          type="button"
          onClick={() => {
            setSessionsOpen((value) => !value);
            setVocabOpen(false);
            setVocabFocusTalk("");
          }}
        >
          <IconCalendar />
          Conferencia General
          <IconChevron />
        </button>
        <button
          className={`tool-btn${vocabOpen ? " active" : ""}`}
          type="button"
          onClick={() => {
            setVocabOpen((value) => !value);
            setVocabFocusTalk("");
            setSessionsOpen(false);
          }}
        >
          <IconBook />
          Vocabulario
        </button>
      </div>

      {vocabOpen ? (
        <section className="sheet vocab-sheet">
          <p className="sheet-title">{vocabFocusTalk ? "Vocabulario del discurso" : "Vocabulario"}</p>
          {vocabFocusTalk ? (
            <button
              className="tool-btn"
              type="button"
              style={{ marginBottom: 12, width: "100%" }}
              onClick={() => setVocabFocusTalk("")}
            >
              Ver todo el vocabulario
            </button>
          ) : null}
          {vocabGroups.length === 0 ? (
            <div className="vocab-empty">
              <IconBook />
              <p>Da dos toques a una palabra del discurso para guardarla aquí.</p>
            </div>
          ) : (
            vocabGroups.map((group) => (
              <article className="vocab-group" key={group.talkSlug || group.talkUrl}>
                <header>
                  <strong>{group.talkTitle}</strong>
                  <span>{group.talkSpeaker}</span>
                  {group.conferenceLabel ? <small>{group.conferenceLabel}</small> : null}
                </header>
                <ul>
                  {group.words.map((item) => (
                    <li className="vocab-item" key={`${group.talkSlug}-${item.en}-${item.at}`}>
                      <div>
                        <p className="vocab-en">{item.en}</p>
                        <p className="vocab-es">{item.es}</p>
                        {item.phraseEn ? (
                          <p className="vocab-phrase-en">{highlightWordInPhrase(item.phraseEn, item.en)}</p>
                        ) : null}
                        {item.phraseEs ? <p className="vocab-phrase-es">{item.phraseEs}</p> : null}
                      </div>
                      <button
                        className="audio-btn"
                        type="button"
                        aria-label={`Escuchar ${item.en}`}
                        onClick={() => speakWord(item.en, "en")}
                      >
                        <IconSpeaker />
                      </button>
                    </li>
                  ))}
                </ul>
              </article>
            ))
          )}
        </section>
      ) : (
        <section className="conference">
          <p className="eyebrow conference-eyebrow">Conferencia General</p>
          <h2 className="conference-heading" key={conferenceHeading}>
            {conferenceHeading}
          </h2>

          <div className="search-wrap">
            <IconSearch />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Buscar un discurso…"
              aria-label="Buscar un discurso"
            />
          </div>

          {conferenceError && !conference ? <p className="error">{conferenceError}</p> : null}

          <div className="talk-list">
            {visibleTalks.map((item) => {
              const liked = Boolean(studio.hearts[item.slug] || studio.hearts[item.url]);
              const durationLabel =
                formatMinutes(studio.durations?.[item.slug]) ||
                formatMinutes(item.duration) ||
                "";
              return (
                <article className={`talk-row${item.calling ? " has-calling" : ""}`} key={item.slug}>
                  <button
                    className="talk-row-photo"
                    type="button"
                    disabled={loading}
                    aria-label={`Foto de ${item.speaker}`}
                    onClick={(event) => handleTalkPhotoTap(event, item)}
                  >
                    {item.photo ? (
                      <img src={item.photo} alt="" loading="lazy" />
                    ) : (
                      <div className="talk-row-fallback">{(item.speaker || "?").slice(0, 1)}</div>
                    )}
                    {heartBurstId === item.slug ? (
                      <span className="heart-burst" aria-hidden="true">
                        <IconHeart filled />
                      </span>
                    ) : null}
                  </button>
                  <button
                    className="talk-row-body"
                    type="button"
                    disabled={loading}
                    onClick={() => handleTalkRowTap(item)}
                  >
                    {item.calling ? <span className="calling-pill">{oneLineCalling(item.calling)}</span> : null}
                    <p className="talk-row-speaker">{item.speaker}</p>
                    <p className="talk-row-title">{item.title}</p>
                    {durationLabel ? (
                      <p className="talk-row-meta">
                        <IconClock />
                        {durationLabel}
                      </p>
                    ) : null}
                  </button>
                  <button
                    className={`heart-btn${liked ? " liked" : ""}`}
                    type="button"
                    aria-label={liked ? "Quitar de favoritos" : "Guardar en favoritos"}
                    onClick={(event) => toggleFavorite(event, item)}
                  >
                    <IconHeart filled={liked} />
                  </button>
                </article>
              );
            })}
          </div>
          {loading ? <p className="hint">Cargando…</p> : null}
          {error ? <p className="error">{error}</p> : null}
          {!loading && conference && !visibleTalks.length ? (
            <p className="hint">No hay discursos que coincidan con la búsqueda.</p>
          ) : null}
        </section>
      )}

      {sessionsOpen ? (
        <div
          className="session-sheet-backdrop"
          role="presentation"
          onClick={() => setSessionsOpen(false)}
        >
          <section
            className="session-sheet"
            role="dialog"
            aria-label="Elegir sesión de Conferencia General"
            ref={sessionSheetRef}
            onClick={(event) => event.stopPropagation()}
            onTouchStart={(event) => {
              sessionTouchRef.current.startY = event.touches[0]?.clientY || 0;
            }}
            onTouchEnd={(event) => {
              const endY = event.changedTouches[0]?.clientY || 0;
              if (endY - sessionTouchRef.current.startY > 72) setSessionsOpen(false);
            }}
          >
            <div className="session-sheet-handle" aria-hidden="true" />
            <p className="session-sheet-help">
              Una sesión es una Conferencia General (abril u octubre). Elige una para ver sus discursos.
            </p>
            <div className="session-sheet-list">
              {(sessionList?.years || []).map((yearBlock) => (
                <div className="year-block" key={yearBlock.year}>
                  <button
                    className="year-toggle"
                    type="button"
                    onClick={() => setOpenYear((current) => (current === yearBlock.year ? "" : yearBlock.year))}
                  >
                    {yearBlock.year}
                  </button>
                  {openYear === yearBlock.year ? (
                    <div className="session-list">
                      {yearBlock.sessions.map((session) => {
                        const current =
                          conference?.year === session.year && conference?.month === session.month;
                        return (
                          <button
                            key={`${session.year}-${session.month}`}
                            className={`session-item${current ? " current" : ""}`}
                            type="button"
                            disabled={loading}
                            onClick={() => selectConference(session.year, session.month)}
                          >
                            <span>{session.season}</span>
                            {current ? (
                              <span className="session-check" aria-hidden="true">
                                <IconCheck />
                              </span>
                            ) : null}
                          </button>
                        );
                      })}
                    </div>
                  ) : null}
                </div>
              ))}
              {!sessionList?.years?.length ? <p className="hint">Cargando el historial…</p> : null}
            </div>
          </section>
        </div>
      ) : null}
    </main>
  );
}
