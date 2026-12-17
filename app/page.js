"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  addVocabWord,
  loadStudioState,
  toggleHeart,
  vocabTalksNewestFirst,
} from "../lib/storage.js";

function fold(value) {
  return String(value || "")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase();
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

function wordProgressInCues(cues, time) {
  const words = masterWordTimes(cues);
  if (!words.length) return 0;
  if (time <= words[0].start) return 0;
  for (let i = 0; i < words.length; i += 1) {
    if (time < words[i].end || i === words.length - 1) {
      const span = Math.max(0.05, words[i].end - words[i].start);
      const local = Math.min(0.999, Math.max(0, (time - words[i].start) / span));
      return i + local;
    }
  }
  return words.length - 1;
}

function positionFromWordProgress(cues, wordProgress) {
  const words = allWords(cues);
  if (!words.length) return { cueIndex: -1, wordIndex: -1, progress: 0 };
  const index = Math.min(words.length - 1, Math.max(0, wordProgress));
  const current = words[Math.floor(index)];
  const local = index - Math.floor(index);
  return {
    cueIndex: current.cueIndex,
    wordIndex: current.wordIndex,
    progress: current.cueIndex + local,
  };
}

function Teleprompter({ cues, time, language, emptyText, onWordTap, selectedKey, bubble, syncWith }) {
  const viewportRef = useRef(null);
  const trackRef = useRef(null);
  const lineRefs = useRef([]);
  const offsetRef = useRef(0);
  const rafRef = useRef(0);
  const lastProgressRef = useRef(0);
  const glowRef = useRef(new Map());
  const [, setGlowTick] = useState(0);

  const master = syncWith?.length ? syncWith : cues;
  const started = time >= (master[0]?.start ?? Number.POSITIVE_INFINITY);
  const masterWordProgress = started ? wordProgressInCues(master, time) : 0;
  const masterWordCount = Math.max(1, allWords(master).length);
  const slaveWordCount = Math.max(1, allWords(cues).length);
  const mappedProgress = syncWith?.length
    ? (masterWordProgress / masterWordCount) * slaveWordCount
    : null;

  const synced = mappedProgress == null ? null : positionFromWordProgress(cues, mappedProgress);
  const cueIndex =
    synced?.cueIndex ?? (started ? activeCueIndex(cues, time) : -1);
  const cue = cueIndex >= 0 ? cues[cueIndex] : null;
  const wordIndex =
    synced?.wordIndex ?? (cue ? activeWordIndex(cue, time) : -1);
  const progress =
    synced?.progress ?? (started ? cueProgress(cues, time) : 0);

  useEffect(() => {
    lineRefs.current = lineRefs.current.slice(0, cues.length);
    offsetRef.current = 0;
    lastProgressRef.current = 0;
    glowRef.current = new Map();
  }, [cues]);

  useEffect(() => {
    if (cueIndex < 0 || wordIndex < 0) return undefined;
    const key = `${language}-${cueIndex}-${wordIndex}`;
    const until = Date.now() + 1100;
    glowRef.current.set(key, until);
    setGlowTick((value) => value + 1);
    const timer = window.setTimeout(() => {
      glowRef.current.delete(key);
      setGlowTick((value) => value + 1);
    }, 1150);
    return () => window.clearTimeout(timer);
  }, [cueIndex, wordIndex, language]);

  useEffect(() => {
    const tick = () => {
      const viewport = viewportRef.current;
      const track = trackRef.current;
      if (!viewport || !track || !cues.length) {
        rafRef.current = requestAnimationFrame(tick);
        return;
      }

      const index = Math.min(cues.length - 1, Math.max(0, Math.floor(progress)));
      const nextIndex = Math.min(cues.length - 1, index + 1);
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
        const movingForward = progress + 0.002 >= lastProgressRef.current;
        lastProgressRef.current = progress;
        const easing = movingForward ? 0.045 : 0.08;
        if (movingForward && clamped < offsetRef.current) {
          // Keep the track from jumping backward while the talk advances.
          offsetRef.current += (clamped - offsetRef.current) * 0.012;
        } else {
          offsetRef.current += (clamped - offsetRef.current) * easing;
        }
        track.style.transform = `translate3d(0, ${-offsetRef.current}px, 0)`;
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [cues, progress]);

  if (!cues.length) {
    return <p className="panel-empty">{emptyText}</p>;
  }

  const now = Date.now();

  return (
    <div className="teleprompter" ref={viewportRef}>
      <div className="teleprompter-track" ref={trackRef}>
        {cues.map((item, index) => {
          const words = splitWords(item.text);
          return (
            <p
              className="cue"
              key={`${language}-${item.start}-${index}`}
              ref={(node) => {
                lineRefs.current[index] = node;
              }}
            >
              {words.map((word, wordAt) => {
                const key = `${language}-${index}-${wordAt}`;
                const glowing = (glowRef.current.get(key) || 0) > now;
                let classNameWord = "word";
                if (glowing) classNameWord += " glow";
                if (selectedKey === key) classNameWord += " tapped";
                return (
                  <button
                    type="button"
                    className={classNameWord}
                    key={key}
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
                    {word}{" "}
                    {selectedKey === key && bubble ? (
                      <span className="word-bubble">
                        <strong>{bubble.word}</strong>
                        <span>{bubble.meaning || "…"}</span>
                      </span>
                    ) : null}
                  </button>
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
  const [studio, setStudio] = useState({ hearts: {}, vocab: {} });
  const [selectedKey, setSelectedKey] = useState("");
  const [bubble, setBubble] = useState(null);
  const [meaningCache, setMeaningCache] = useState({});
  const videoRef = useRef(null);
  const playerRef = useRef(null);
  const wordTapRef = useRef({ key: "", at: 0 });
  const cardTapRef = useRef({ slug: "", at: 0, timer: 0 });

  const visibleTalks = conference?.talks || [];
  const vocabGroups = useMemo(() => vocabTalksNewestFirst(studio), [studio]);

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

  useEffect(() => {
    if (!useGoogleSpanish) return undefined;
    const source = talk.englishCues?.length ? talk.englishCues : talk.cues || [];
    if (!source.length) return undefined;

    const focus = Math.max(0, activeCueIndex(source, time));
    const pending = source
      .map((cue, index) => ({ cue, index }))
      .filter(({ index }) => !translations[index])
      .sort((a, b) => Math.abs(a.index - focus) - Math.abs(b.index - focus))
      .slice(0, 6);
    if (!pending.length) return undefined;

    let cancelled = false;
    Promise.all(
      pending.map(async ({ cue, index }) => {
        const response = await fetch("/api/translate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: cue.text, mode: "sentence", langpair: "en|es" }),
        });
        const data = await response.json();
        return { index, spanish: data.spanish || data.meaning || "" };
      }),
    )
      .then((rows) => {
        if (cancelled) return;
        setTranslations((current) => {
          const next = { ...current };
          for (const row of rows) {
            if (row.spanish) next[row.index] = row.spanish;
          }
          return next;
        });
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [talk, translations, time, useGoogleSpanish]);

  useEffect(() => {
    if (!selectedKey) return undefined;
    const timer = window.setTimeout(() => {
      setSelectedKey("");
      setBubble(null);
    }, 5000);
    return () => window.clearTimeout(timer);
  }, [selectedKey, bubble?.meaning]);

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

  async function resolveMeaning(cleaned, language, cueIndex, wordIndex) {
    const cacheKey = `${language}:${fold(cleaned)}:${cueIndex}:${wordIndex}`;
    if (meaningCache[cacheKey]) return meaningCache[cacheKey];

    const sourceCues = language === "en" ? englishCues : spanishCues;
    const parallelCues = language === "en" ? spanishCues : englishCues;
    const context = sourceCues[cueIndex]?.text || cleaned;
    const parallel = parallelCues[cueIndex]?.text || "";

    const response = await fetch("/api/translate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        text: cleaned,
        context,
        parallel: parallel && parallel !== "…" ? parallel : "",
        wordIndex,
        langpair: language === "es" ? "es|en" : "en|es",
      }),
    });
    const data = await response.json();
    const meaning = data.meaning || data.spanish || data.english || "Sin significado";
    setMeaningCache((current) => ({ ...current, [cacheKey]: meaning }));
    return meaning;
  }

  async function saveWordToVocab({ cleaned, language, cueIndex, wordIndex, meaning }) {
    const sourceCues = language === "en" ? englishCues : spanishCues;
    const words = splitWords(sourceCues[cueIndex]?.text || cleaned);
    const phraseSource = phraseAround(words, wordIndex, 4) || cleaned;
    let phraseEn = language === "en" ? phraseSource : "";
    let phraseEs = language === "es" ? phraseSource : "";
    let en = language === "en" ? cleaned : meaning;
    let es = language === "es" ? cleaned : meaning;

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
        phraseEs = meaning;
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
        phraseEn = meaning;
      }
    }

    const meta = talkMeta || {};
    setStudio((current) =>
      addVocabWord(current, {
        talkSlug: meta.slug || talk?.title || "talk",
        talkTitle: meta.title || talk?.title || "Discurso",
        talkSpeaker: meta.speaker || talk?.speaker || "",
        talkUrl: meta.url || url,
        en,
        es,
        phraseEn,
        phraseEs,
      }),
    );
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
    setBubble({ word: cleaned, meaning: "…" });

    try {
      const meaning = await resolveMeaning(cleaned, language, cueIndex, wordIndex);
      setBubble((current) => (current?.word === cleaned ? { word: cleaned, meaning } : current));
      if (doubleTap) {
        await saveWordToVocab({ cleaned, language, cueIndex, wordIndex, meaning });
        setBubble((current) =>
          current?.word === cleaned ? { word: cleaned, meaning: `${meaning} · guardada` } : current,
        );
      }
    } catch {
      setBubble((current) => (current?.word === cleaned ? { word: cleaned, meaning: "Sin significado" } : current));
    }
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

  function handleTalkCardTap(item) {
    const now = Date.now();
    const doubleTap = cardTapRef.current.slug === item.slug && now - cardTapRef.current.at < 340;
    if (doubleTap) {
      window.clearTimeout(cardTapRef.current.timer);
      cardTapRef.current = { slug: item.slug, at: 0, timer: 0 };
      setStudio((current) => toggleHeart(current, item));
      return;
    }
    window.clearTimeout(cardTapRef.current.timer);
    const timer = window.setTimeout(() => {
      loadTalk(item.url, item);
    }, 330);
    cardTapRef.current = { slug: item.slug, at: now, timer };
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
    setTranslations({});
    setSelectedKey("");
    setBubble(null);
    setVocabOpen(false);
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
    } catch (loadError) {
      setError(loadError.message || "No se pudo cargar el discurso.");
    } finally {
      setLoading(false);
    }
  }

  if (talk) {
    return (
      <main className="app-stage">
        <div className="stage-bar">
          <button
            className="change-link"
            type="button"
            onClick={() => {
              setTalk(null);
              setTalkMeta(null);
            }}
          >
            Volver
          </button>
          <p className="stage-title">{talk.title}</p>
        </div>

        <div className="stage-panels">
          <section className="panel panel-video">
            {talk.video?.type === "mp4" ? (
              <video
                ref={videoRef}
                src={talk.video.src}
                controls
                playsInline
                preload="metadata"
                onTimeUpdate={(event) => setTime(event.currentTarget.currentTime)}
              />
            ) : talk.video?.type === "youtube" ? (
              <div className="youtube-box">
                <div id="youtube-player" />
              </div>
            ) : (
              <p className="panel-empty">Este discurso no trae video.</p>
            )}
          </section>

          <section className="panel panel-english">
            <div className="panel-label">Inglés</div>
            <Teleprompter
              cues={englishCues}
              time={time}
              language="en"
              syncWith={talk.spokenLanguage === "es" ? spanishCues : null}
              emptyText="No hay texto en inglés para este discurso."
              onWordTap={handleWordTap}
              selectedKey={selectedKey}
              bubble={bubble}
            />
          </section>

          <section className="panel panel-spanish">
            <div className="panel-label">Español</div>
            <Teleprompter
              cues={spanishCues}
              time={time}
              language="es"
              // Same cue times as English when Google-translated — no word-progress remap.
              syncWith={useGoogleSpanish ? null : talk.spokenLanguage === "en" ? englishCues : null}
              emptyText={
                useGoogleSpanish || talk.needsTranslation
                  ? "Traduciendo el español…"
                  : "No hay texto en español para este discurso."
              }
              onWordTap={handleWordTap}
              selectedKey={selectedKey}
              bubble={bubble}
            />
          </section>
        </div>
      </main>
    );
  }

  return (
    <main className="app-home">
      <header className="top">
        <h1>Discurso</h1>
        <div className="home-actions">
          <button
            className={`home-chip${sessionsOpen ? " active" : ""}`}
            type="button"
            onClick={() => {
              setSessionsOpen((value) => !value);
              setVocabOpen(false);
            }}
          >
            Sesiones
          </button>
          <button
            className={`home-chip${vocabOpen ? " active" : ""}`}
            type="button"
            onClick={() => {
              setVocabOpen((value) => !value);
              setSessionsOpen(false);
            }}
          >
            Vocabulario
          </button>
        </div>
      </header>

      {sessionsOpen ? (
        <section className="sheet">
          <p className="sheet-title">Conferencias generales</p>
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
                  {yearBlock.sessions.map((session) => (
                    <button
                      key={`${session.year}-${session.month}`}
                      className={`session-item${
                        conference?.year === session.year && conference?.month === session.month ? " current" : ""
                      }`}
                      type="button"
                      disabled={loading}
                      onClick={() => selectConference(session.year, session.month)}
                    >
                      {session.season}
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
          ))}
          {!sessionList?.years?.length ? <p className="hint">Cargando el historial…</p> : null}
        </section>
      ) : null}

      {vocabOpen ? (
        <section className="sheet vocab-sheet">
          <p className="sheet-title">Vocabulario</p>
          {vocabGroups.length === 0 ? (
            <p className="hint">Da dos toques a una palabra del discurso para guardarla aquí.</p>
          ) : (
            vocabGroups.map((group) => (
              <article className="vocab-group" key={group.talkSlug || group.talkUrl}>
                <header>
                  <strong>{group.talkTitle}</strong>
                  <span>{group.talkSpeaker}</span>
                </header>
                <ul>
                  {group.words.map((item) => (
                    <li key={`${group.talkSlug}-${item.en}-${item.at}`}>
                      <p className="vocab-en">{item.en}</p>
                      <p className="vocab-es">{item.es}</p>
                      <p className="vocab-phrase-en">{item.phraseEn}</p>
                      <p className="vocab-phrase-es">{item.phraseEs}</p>
                    </li>
                  ))}
                </ul>
              </article>
            ))
          )}
        </section>
      ) : null}

      {!sessionsOpen && !vocabOpen ? (
        <section className="conference">
          <p className="conference-label">
            {conference
              ? conference.label
              : conferenceError || "Cargando los discursos de la última conferencia…"}
          </p>
          <div className="talk-grid">
            {visibleTalks.map((item) => {
              const liked = Boolean(studio.hearts[item.slug] || studio.hearts[item.url]);
              return (
                <button
                  className={`talk-card${liked ? " liked" : ""}`}
                  key={item.slug}
                  type="button"
                  onClick={() => handleTalkCardTap(item)}
                  disabled={loading}
                >
                  <div className="talk-photo">
                    {item.photo ? (
                      <img src={item.photo} alt={item.speaker} loading="lazy" />
                    ) : (
                      <div className="talk-photo-fallback">{(item.speaker || "?").slice(0, 1)}</div>
                    )}
                    {liked ? <span className="talk-heart" aria-hidden="true" /> : null}
                  </div>
                  <strong>{item.title}</strong>
                  <span>{item.speaker}</span>
                  {item.calling ? <em className="talk-calling">{item.calling}</em> : null}
                </button>
              );
            })}
          </div>
          {loading ? <p className="hint">Cargando…</p> : null}
          {error ? <p className="error">{error}</p> : null}
        </section>
      ) : null}
    </main>
  );
}
