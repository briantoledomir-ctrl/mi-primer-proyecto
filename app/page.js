"use client";

import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { SPEAKER_GROUPS } from "../lib/leaders.js";
import { SOURCES } from "../lib/source-list.js";
import { TOPICS } from "../lib/recommended.js";
import {
  addVocabWord,
  exportStudioState,
  heartKey,
  importStudioState,
  loadStudioState,
  rememberDuration,
  toggleHeart,
  vocabTalksNewestFirst,
} from "../lib/storage.js";

const ICON_STROKE = "1.5";

function IconPeople() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="9" cy="8.5" r="3.5" stroke="currentColor" strokeWidth={ICON_STROKE} />
      <path
        d="M2.8 19.5c.5-3.4 3-5.3 6.2-5.3s5.7 1.9 6.2 5.3M15.5 5.4a3.3 3.3 0 0 1 0 6.2M17.5 14.6c2 .7 3.3 2.4 3.7 4.9"
        stroke="currentColor"
        strokeWidth={ICON_STROKE}
        strokeLinecap="round"
      />
    </svg>
  );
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

function IconPause() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path fill="currentColor" d="M7.5 6h3v12h-3zM13.5 6h3v12h-3z" />
    </svg>
  );
}

function IconFullscreen() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M4.5 9V4.5H9M15 4.5h4.5V9M19.5 15v4.5H15M9 19.5H4.5V15"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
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

function formatClock(seconds) {
  const value = Math.max(0, Math.floor(Number(seconds) || 0));
  return `${Math.floor(value / 60)}:${String(value % 60).padStart(2, "0")}`;
}

// En computador, y en tablet o teléfono acostados, el video ocupa toda la pantalla.
const CINEMA_QUERY = "(orientation: landscape) and (min-width: 560px)";
const LARGE_QUERY = "(orientation: landscape) and (min-width: 1024px)";

function useCinema() {
  const [matches, setMatches] = useState(false);
  useEffect(() => {
    const media = window.matchMedia(CINEMA_QUERY);
    const update = () => setMatches(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  return matches;
}

// Los botones del video aparecen al mover el cursor sobre el video o abajo, y
// se van solos. Con el video en pausa se quedan.
function useAutoHide(active, playing) {
  const [awake, setAwake] = useState(true);
  const timerRef = useRef(0);
  const wake = useCallback(() => {
    setAwake(true);
    window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setAwake(false), 2200);
  }, []);
  useEffect(() => {
    if (!active) return undefined;
    wake();
    const onMove = (event) => {
      if (event.clientX < window.innerWidth * 0.5 || event.clientY > window.innerHeight * 0.84) wake();
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("keydown", wake);
    return () => {
      window.clearTimeout(timerRef.current);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("keydown", wake);
    };
  }, [active, playing, wake]);
  return active && playing && !awake;
}

function CinemaControls({ videoRef, time, duration, playing }) {
  const [muted, setMuted] = useState(false);
  return (
    <div className="cinema-controls">
      <button
        type="button"
        aria-label={playing ? "Pausar" : "Reproducir"}
        onClick={() => {
          const video = videoRef.current;
          if (!video) return;
          if (video.paused) video.play().catch(() => {});
          else video.pause();
        }}
      >
        {playing ? <IconPause /> : <IconPlay />}
      </button>
      <span className="cinema-clock">{formatClock(time)}</span>
      <input
        type="range"
        min="0"
        max={Math.max(1, Math.floor(duration || 0))}
        step="1"
        value={Math.floor(time)}
        aria-label="Avance del video"
        aria-valuetext={`${formatClock(time)} de ${formatClock(duration)}`}
        style={{ "--played": `${duration ? Math.min(100, (time / duration) * 100) : 0}%` }}
        onChange={(event) => {
          if (videoRef.current) videoRef.current.currentTime = Number(event.target.value);
        }}
      />
      <span className="cinema-clock">{formatClock(duration)}</span>
      <button
        type="button"
        className={muted ? "is-off" : ""}
        aria-label={muted ? "Activar sonido" : "Silenciar"}
        onClick={() => {
          const video = videoRef.current;
          if (!video) return;
          video.muted = !video.muted;
          setMuted(video.muted);
        }}
      >
        <IconSpeaker />
      </button>
      {/* Safari en iPhone no permite poner una página en pantalla completa. */}
      {typeof document !== "undefined" && document.fullscreenEnabled ? (
      <button
        type="button"
        aria-label="Pantalla completa"
        onClick={() => {
          if (document.fullscreenElement) document.exitFullscreen();
          else document.documentElement.requestFullscreen?.().catch(() => {});
        }}
      >
        <IconFullscreen />
      </button>
      ) : null}
    </div>
  );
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
    // En una pausa se queda en lo último que se dijo.
    else if (found >= 0) return found;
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

const LINES_BELOW = 2.3;

function wordSeconds(cue, wordAt, count) {
  const end = wordAt + 1 < count ? wordStartTime(cue, wordAt + 1) : cue.end;
  return Math.max(0.12, end - wordStartTime(cue, wordAt));
}

// Tiempo que el texto espera quieto, después de moverlo a mano, antes de volver
// a seguir la voz.
const BROWSE_MS = 4000;

function Teleprompter({ cues, time, playing, browseRef, language, emptyText, onWordTap, selectedKey, savedWordKey }) {
  const viewportRef = useRef(null);
  const trackRef = useRef(null);
  const lineRefs = useRef([]);
  const offsetRef = useRef(0);
  const rafRef = useRef(0);
  const lineHeightRef = useRef(0);
  const snapRef = useRef(false);
  const timeRef = useRef(time);
  const cuesRef = useRef(cues);
  const cueHoldRef = useRef(-1);
  const wordHoldRef = useRef({ cue: -1, word: -1, time: 0 });
  const [highlight, setHighlight] = useState({ cueIndex: -1, wordIndex: -1 });

  const playingRef = useRef(playing);

  timeRef.current = time;
  cuesRef.current = cues;
  playingRef.current = playing;
  const structureKey = cueStructureKey(cues);

  useEffect(() => {
    lineRefs.current = lineRefs.current.slice(0, cues.length);
    offsetRef.current = 0;
    lineHeightRef.current = 0;
    cueHoldRef.current = -1;
    wordHoldRef.current = { cue: -1, word: -1, time: 0 };
    setHighlight({ cueIndex: -1, wordIndex: -1 });
    if (trackRef.current) trackRef.current.style.transform = "translate3d(0, 0, 0)";
  }, [structureKey, language, cues.length]);

  useEffect(() => {
    // Altura del recuadro donde va la línea que se está diciendo.
    const anchor = () => viewportRef.current.clientHeight - lineHeightRef.current * LINES_BELOW;
    const clampOffset = (value) =>
      Math.min(Math.max(0, trackRef.current.scrollHeight - viewportRef.current.clientHeight), Math.max(0, value));

    const moveBy = (pixels) => {
      if (!viewportRef.current || !trackRef.current) return;
      offsetRef.current = clampOffset(offsetRef.current + pixels);
      const at = offsetRef.current + anchor();
      const index = Math.max(
        0,
        lineRefs.current.findLastIndex((node) => node && node.offsetTop <= at),
      );
      const node = lineRefs.current[index];
      const cue = cuesRef.current[index];
      if (!node || !cue) return;
      const local = Math.min(1, Math.max(0, (at - node.offsetTop) / node.offsetHeight));
      const browse = browseRef.current;
      browse.active = true;
      browse.source = language;
      browse.time = cue.start + (cue.end - cue.start) * local;
      browse.until = performance.now() + BROWSE_MS;
    };

    const onWheel = (event) => {
      if (event.ctrlKey || Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;
      event.preventDefault();
      browseRef.current.speed = 0;
      moveBy(event.deltaMode === 1 ? event.deltaY * lineHeightRef.current : event.deltaY);
    };
    let touch = null;
    const onTouchStart = (event) => {
      touch = { y: event.touches[0].clientY, at: event.timeStamp, moved: false };
      browseRef.current.speed = 0;
    };
    const onTouchMove = (event) => {
      if (!touch) return;
      const pixels = touch.y - event.touches[0].clientY;
      if (!touch.moved && Math.abs(pixels) < 8) return;
      event.preventDefault();
      const elapsed = Math.max(1, event.timeStamp - touch.at);
      touch = { y: event.touches[0].clientY, at: event.timeStamp, moved: true, speed: (pixels / elapsed) * 16 };
      moveBy(pixels);
    };
    const onTouchEnd = (event) => {
      // El impulso del dedo sigue un poco, como en cualquier lista.
      if (touch?.moved && event.timeStamp - touch.at < 80) browseRef.current.speed = touch.speed;
      touch = null;
    };
    const surface = viewportRef.current;
    surface?.addEventListener("wheel", onWheel, { passive: false });
    surface?.addEventListener("touchstart", onTouchStart, { passive: true });
    surface?.addEventListener("touchmove", onTouchMove, { passive: false });
    surface?.addEventListener("touchend", onTouchEnd);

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

      if (!lineHeightRef.current) {
        const line = lineRefs.current[0];
        lineHeightRef.current = (line && parseFloat(getComputedStyle(line).lineHeight)) || 32;
      }

      // Mientras se mueve el texto a mano, los dos idiomas muestran esa parte y
      // el video sigue. En pausa se quedan ahí.
      const browse = browseRef.current;
      if (browse.active && playingRef.current && performance.now() > browse.until) browse.active = false;
      viewport.classList.toggle("is-browsing", browse.active);

      if (browse.active && browse.source === language) {
        if (Math.abs(browse.speed) > 0.3) {
          moveBy(browse.speed);
          browse.speed *= 0.95;
        }
        track.style.transform = `translate3d(0, ${-offsetRef.current}px, 0)`;
        rafRef.current = requestAnimationFrame(tick);
        return;
      }

      const shownTime = browse.active ? browse.time : currentTime;
      const progress = shownTime < (liveCues[0]?.start ?? 0) ? 0 : cueProgress(liveCues, shownTime);
      const index = Math.min(liveCues.length - 1, Math.max(0, Math.floor(progress)));
      const currentNode = lineRefs.current[index];

      if (currentNode) {
        // Lo que se dice va en la segunda o tercera línea contando desde abajo:
        // así lo ya dicho queda más tiempo a la vista para buscar una palabra.
        const spokenAt = currentNode.offsetTop + currentNode.offsetHeight * Math.min(1, progress - index);
        const delta = clampOffset(spokenAt - anchor()) - offsetRef.current;
        // Soft follow; resist tiny backward jitter while playing.
        if (snapRef.current) {
          offsetRef.current += delta;
          snapRef.current = false;
        } else if (browse.active) {
          offsetRef.current += delta * 0.2;
        } else if (delta >= 0) {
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

    // Al girar el teléfono o cambiar la ventana se vuelve a medir la letra y el
    // texto salta a donde va la voz.
    const observer = new ResizeObserver(() => {
      lineHeightRef.current = 0;
      snapRef.current = true;
    });
    if (surface) observer.observe(surface);
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      observer.disconnect();
      surface?.removeEventListener("wheel", onWheel);
      surface?.removeEventListener("touchstart", onTouchStart);
      surface?.removeEventListener("touchmove", onTouchMove);
      surface?.removeEventListener("touchend", onTouchEnd);
      cancelAnimationFrame(rafRef.current);
    };
  }, [structureKey, language, browseRef]);

  if (!cues.length) {
    return <p className="panel-empty">{emptyText}</p>;
  }

  const { cueIndex, wordIndex } = highlight;

  return (
    <div className="teleprompter" ref={viewportRef}>
      <div className="teleprompter-track" ref={trackRef}>
        {cues.map((item, index) => {
          const words = splitWords(item.text);
          const place = index === cueIndex ? " is-active" : index < cueIndex ? " is-past" : "";
          return (
            <p
              className={`cue${place}`}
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
                else if (index === cueIndex && wordAt < wordIndex) classNameWord += " is-said";
                if (selectedKey === key) classNameWord += " tapped";
                if (savedWordKey === key) classNameWord += " saved-burst";
                return (
                  <Fragment key={key}>
                    <button
                      type="button"
                      className={classNameWord}
                      style={isNow ? { "--word-time": `${wordSeconds(item, wordAt, words.length).toFixed(2)}s` } : undefined}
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

const OTHER_SOURCES = SOURCES.filter((item) => item.id !== "conferencias");
const EMPTY_STUDIO = { hearts: {}, vocab: {}, durations: {} };

function SpeakerPhoto({ photo, speaker }) {
  const [broken, setBroken] = useState(false);
  if (!photo || broken) {
    const initials = String(speaker || "?")
      .split(/\s+/)
      .filter((part) => !part.endsWith("."))
      .map((part) => part[0])
      .join("")
      .slice(0, 2);
    return <div className="talk-row-fallback">{initials}</div>;
  }
  return (
    <img src={photo} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setBroken(true)} />
  );
}

function InstallButton() {
  const [prompt, setPrompt] = useState(null);
  const [installed, setInstalled] = useState(true);
  const [helpOpen, setHelpOpen] = useState(false);

  useEffect(() => {
    setInstalled(window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true);
    const onPrompt = (event) => {
      event.preventDefault();
      setPrompt(event);
    };
    const onInstalled = () => setInstalled(true);
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (installed) return null;
  return (
    <div className="install">
      <button
        className="install-btn"
        type="button"
        aria-expanded={helpOpen}
        onClick={() => {
          if (!prompt) {
            setHelpOpen((value) => !value);
            return;
          }
          prompt.prompt();
          setPrompt(null);
        }}
      >
        Instalar en este dispositivo
      </button>
      {helpOpen ? (
        <ul className="install-help">
          <li>
            <strong>iPhone o iPad:</strong> en Safari toca Compartir y luego “Agregar a inicio”.
          </li>
          <li>
            <strong>Mac:</strong> en Safari abre Archivo y elige “Agregar al Dock”.
          </li>
          <li>
            <strong>Android o Windows:</strong> en Chrome abre el menú y elige “Instalar”.
          </li>
        </ul>
      ) : null}
    </div>
  );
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
  const [studio, setStudio] = useState(EMPTY_STUDIO);
  // Vista de la portada: "conference", "source", "speakers", "speaker" o "favorites".
  const [view, setView] = useState("conference");
  const [speakerName, setSpeakerName] = useState("");
  const [sourceId, setSourceId] = useState("");
  const [sourcesOpen, setSourcesOpen] = useState(false);
  const [sourceTalks, setSourceTalks] = useState({});
  const [featured, setFeatured] = useState(null);
  const [topic, setTopic] = useState(TOPICS[0].name);
  const [catalog, setCatalog] = useState({});
  const [backupNote, setBackupNote] = useState("");
  const catalogWanted = useRef(new Set());
  const sourcesWanted = useRef(new Set());
  const [selectedKey, setSelectedKey] = useState("");
  const [savedWordKey, setSavedWordKey] = useState("");
  const [peekWord, setPeekWord] = useState(null);
  const [meaningCache, setMeaningCache] = useState({});
  const [heartBurstId, setHeartBurstId] = useState("");
  const [videoStarted, setVideoStarted] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [videoDuration, setVideoDuration] = useState(0);
  const wideScreen = useCinema();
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

  const searching = fold(query.trim()).length >= 3;
  const needsCatalog = searching || view === "speaker";
  const decades = useMemo(
    () => [...new Set((sessionList?.years || []).map((item) => `${item.year.slice(0, 3)}0`))],
    [sessionList],
  );
  const pendingDecades = decades.filter((decade) => !catalog[decade]);
  const failedDecades = decades.filter((decade) => catalog[decade]?.error);

  const failedSources = Object.values(sourceTalks).some((entry) => entry.error);

  // El catálogo completo se pide por décadas y solo cuando hace falta.
  useEffect(() => {
    if (!needsCatalog) return;
    for (const decade of decades) {
      if (catalogWanted.current.has(decade)) continue;
      catalogWanted.current.add(decade);
      fetch(`/api/conference?decade=${decade}`)
        .then((response) => response.json().then((data) => ({ ok: response.ok, data })))
        .then(({ ok, data }) => ({ talks: ok ? data.talks : [], error: !ok || data.failed > 0 }))
        .catch(() => ({ talks: [], error: true }))
        .then((entry) => setCatalog((current) => ({ ...current, [decade]: entry })));
    }
  }, [needsCatalog, decades, catalog]);

  // Las otras fuentes se piden al abrirlas, al buscar y al ver a un discursante.
  useEffect(() => {
    const wanted = needsCatalog ? OTHER_SOURCES.map((item) => item.id) : view === "source" ? [sourceId] : [];
    for (const id of wanted) {
      if (sourcesWanted.current.has(id)) continue;
      sourcesWanted.current.add(id);
      fetch(`/api/conference?source=${id}`)
        .then((response) => (response.ok ? response.json() : Promise.reject(new Error("Sin respuesta"))))
        .then((data) => setSourceTalks((current) => ({ ...current, [id]: { talks: data.talks, error: false } })))
        .catch(() => setSourceTalks((current) => ({ ...current, [id]: { talks: [], error: true } })));
    }
  }, [needsCatalog, view, sourceId, sourceTalks]);

  function retrySources() {
    for (const [id, entry] of Object.entries(sourceTalks)) if (entry.error) sourcesWanted.current.delete(id);
    setSourceTalks((current) => Object.fromEntries(Object.entries(current).filter(([, entry]) => !entry.error)));
  }

  function retryCatalog() {
    retrySources();
    for (const decade of failedDecades) catalogWanted.current.delete(decade);
    setCatalog((current) => Object.fromEntries(Object.entries(current).filter(([, entry]) => !entry.error)));
  }

  const allTalks = useMemo(
    () => [
      ...decades.flatMap((decade) => catalog[decade]?.talks || []),
      ...Object.values(sourceTalks).flatMap((entry) => entry.talks),
    ],
    [decades, catalog, sourceTalks],
  );

  const visibleTalks = useMemo(() => {
    const q = fold(query.trim());
    let talks = conference?.talks || [];
    if (view === "favorites") {
      talks = Object.values(studio.hearts).sort((a, b) => (b.at || 0) - (a.at || 0));
    } else if (view === "source") {
      talks = sourceTalks[sourceId]?.talks || [];
    } else if (view === "speaker") {
      talks = allTalks.filter((item) => item.speaker === speakerName);
    } else if (searching) {
      const loaded = new Set(allTalks.map((item) => item.id));
      talks = [...talks.filter((item) => !loaded.has(item.id)), ...allTalks];
    }
    if (q) {
      const words = q.split(/\s+/);
      talks = talks.filter((item) => {
        const hay = fold(
          `${item.speaker || ""} ${item.title || ""} ${item.titleEnglish || ""} ${item.calling || ""} ${item.conferenceLabel || ""}`,
        );
        return words.every((word) => hay.includes(word));
      });
    }
    if (view === "conference" && !searching) return talks;
    if (view === "favorites") return talks;
    return [...talks].sort((a, b) => `${b.year}${b.month}`.localeCompare(`${a.year}${a.month}`));
  }, [conference, query, view, studio.hearts, allTalks, speakerName, searching, sourceTalks, sourceId]);

  // Una búsqueda en todos los años puede dar cientos de resultados.
  const shownTalks = visibleTalks.slice(0, 200);

  const vocabGroups = useMemo(() => {
    const groups = vocabTalksNewestFirst(studio);
    if (!vocabFocusTalk) return groups;
    return groups.filter((group) => group.talkUrl === vocabFocusTalk);
  }, [studio, vocabFocusTalk]);

  const conferenceHeading = conference?.label || "Conferencia General";
  const heading = {
    conference: searching ? "Resultados" : conferenceHeading,
    source: SOURCES.find((item) => item.id === sourceId)?.name || "",
    speakers: "Discursantes",
    speaker: speakerName,
    favorites: "Favoritos",
  }[view];
  const eyebrow = {
    conference: searching ? "Todos los años" : "Conferencia General",
    source: "Primera Presidencia y los Doce",
    speakers: "Primera Presidencia y los Doce",
    speaker: "Todos sus discursos",
    favorites: "Guardados en este dispositivo",
  }[view];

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

  // Cada día se destaca uno de los recomendados.
  useEffect(() => {
    const talks = TOPICS.flatMap((item) => item.talks);
    const today = new Date();
    const day = Math.floor(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()) / 86400000);
    setFeatured(talks[(day * 7) % talks.length]);
  }, []);

  useEffect(() => {
    if (process.env.NODE_ENV === "production") navigator.serviceWorker?.register("/sw.js").catch(() => {});
  }, []);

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
        if (listResult.ok) setSessionList(listResult.data);
        if (!conferenceResult.ok) {
          throw new Error(conferenceResult.data.error || "No se pudieron cargar los discursos.");
        }
        setConference(conferenceResult.data);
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
  const browseRef = useRef({ active: false, source: "", time: 0, until: 0, speed: 0 });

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
    // Primero en grupos de 15 líneas. Si fallan dos seguidos, de dos en dos.
    let groupSize = 15;
    let groupFailures = 0;

    const translateOne = async ({ cue, index }) => {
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
      }
    };

    const translateGroup = async (rows) => {
      try {
        const response = await fetch("/api/translate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ mode: "lines", lines: rows.map(({ cue }) => cue.text) }),
        });
        if (response.status === 429) {
          translateCooldownRef.current = Date.now() + 3000;
          return [];
        }
        const data = await response.json();
        if (data.lines?.length !== rows.length) throw new Error("Grupo incompleto.");
        groupFailures = 0;
        return rows.map(({ index }, at) => ({ index, spanish: data.lines[at] }));
      } catch {
        groupFailures += 1;
        if (groupFailures > 1) groupSize = 2;
        else translateCooldownRef.current = Date.now() + 1500;
        return [];
      }
    };

    const fillSpanish = () => {
      if (cancelled || inFlight) return;
      if (Date.now() < translateCooldownRef.current) {
        timer = window.setTimeout(fillSpanish, Math.max(500, translateCooldownRef.current - Date.now()));
        return;
      }

      const current = translationsRef.current;
      const focus = Math.max(
        0,
        activeCueIndex(source, browseRef.current.active ? browseRef.current.time : playbackTimeRef.current),
      );
      const pending = source
        .map((cue, index) => ({ cue, index }))
        .filter(({ index }) => !current[index] && !translatingRef.current.has(index))
        .sort((a, b) => Math.abs(a.index - focus) - Math.abs(b.index - focus))
        .slice(0, groupSize)
        .sort((a, b) => a.index - b.index);
      if (!pending.length) return;

      inFlight = true;
      for (const row of pending) translatingRef.current.add(row.index);

      const work = groupSize > 2 ? translateGroup(pending) : Promise.all(pending.map(translateOne));
      work.then((rows) => {
        for (const row of pending) translatingRef.current.delete(row.index);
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
        const delay = translateCooldownRef.current > Date.now() ? 3200 : groupSize > 2 ? 250 : 900;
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
        talkSlug: meta.id || meta.slug || talk?.title || "talk",
        talkOldSlug: meta.slug,
        talkTitle: meta.title || talk?.title || "Discurso",
        talkSpeaker: meta.speaker || talk?.speaker || "",
        talkUrl: meta.url || url,
        conferenceLabel: meta.conferenceLabel || "",
        en,
        es,
        phraseEn,
        phraseEs,
      }),
    );
  }

  function resumeVideo() {
    window.clearTimeout(peekTimer.current);
    setPeekWord(null);
    setSelectedKey("");
    if (videoRef.current) videoRef.current.play().catch(() => {});
    else playerRef.current?.playVideo?.();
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

    browseRef.current.active = false;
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
    setView("conference");
    setQuery("");
    setLoading(true);
    setConferenceError("");
    try {
      const response = await fetch(`/api/conference?year=${year}&month=${month}`);
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "No se pudo cargar esa sesión.");
      setConference(data);
      window.scrollTo({ top: document.getElementById("discursos")?.offsetTop || 0 });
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

  function handleTalkCardTap(event, item) {
    event.stopPropagation();
    const now = Date.now();
    const key = item.url;
    const doubleTap = cardTapRef.current.slug === key && now - cardTapRef.current.at < 340;
    if (doubleTap) {
      window.clearTimeout(cardTapRef.current.timer);
      cardTapRef.current = { slug: "", at: 0, timer: 0 };
      flashHeartBurst(item.url);
      setStudio((current) => {
        if (heartKey(current, item)) return current;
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
      // La calidad se elige una sola vez, para no reiniciar el video si cambia la ventana.
      if (data.video?.srcHigh && window.matchMedia(LARGE_QUERY).matches) data.video.src = data.video.srcHigh;
      setPlaying(false);
      setVideoDuration(data.duration || 0);
      setTalk(data);
      if (meta) setTalkMeta(meta);
      if (data?.duration && meta?.url) {
        rememberTalkDuration(meta.url, data.duration);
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

  function showView(next, name = "") {
    setView(next);
    setSpeakerName(name);
    setQuery("");
    setError("");
    setVocabOpen(false);
    setSessionsOpen(false);
    setSourcesOpen(false);
  }

  function openSource(id) {
    if (id === "conferencias") {
      showView("conference");
      return;
    }
    setSourceId(id);
    showView("source");
  }

  function downloadBackup() {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([exportStudioState(studio)], { type: "application/json" }));
    link.download = "discurso-copia.json";
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(link.href), 10000);
  }

  async function restoreBackup(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    try {
      setStudio(importStudioState(studio, await file.text()));
      setBackupNote("Listo. Se agregaron tus palabras y favoritos.");
    } catch (restoreError) {
      setBackupNote(restoreError.message);
    }
  }

  const controlsHidden = useAutoHide(Boolean(talk) && wideScreen && videoStarted && talk?.video?.type === "mp4", playing);

  if (talk) {
    const speaker = talkMeta?.speaker || talk.speaker || talk.title;
    const calling = talkMeta?.calling || talk.calling || "";
    const poster = talkMeta?.photo || talk.photo || "";
    const cinema = wideScreen && talk.video?.type === "mp4";
    const cover = cinema ? poster.replace("/full/!400,/", "/full/!1200,/") : poster;
    return (
      <main className={`app-stage${cinema ? " is-cinema" : ""}${cinema && controlsHidden ? " is-quiet" : ""}`}>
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
                poster={cover || undefined}
                // Con solo audio, la fotografía queda a la vista todo el tiempo.
                style={talk.video.audioOnly && cover ? { backgroundImage: `url(${cover})` } : undefined}
                controls={videoStarted && !cinema}
                playsInline
                preload="metadata"
                onPlay={() => {
                  setVideoStarted(true);
                  setPlaying(true);
                }}
                onPause={() => setPlaying(false)}
                onClick={
                  cinema
                    ? (event) => {
                        const video = event.currentTarget;
                        if (video.paused) video.play().catch(() => {});
                        else video.pause();
                      }
                    : undefined
                }
                onTimeUpdate={(event) => setTime(event.currentTarget.currentTime)}
                onLoadedMetadata={(event) => {
                  setVideoDuration(event.currentTarget.duration || 0);
                  if (talkMeta?.url) rememberTalkDuration(talkMeta.url, event.currentTarget.duration);
                }}
              />
              {!videoStarted ? (
                <button
                  className="video-play-overlay"
                  type="button"
                  aria-label="Reproducir"
                  style={cover ? { backgroundImage: `url(${cover})` } : undefined}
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

        {cinema && videoStarted ? (
          <CinemaControls videoRef={videoRef} time={time} duration={videoDuration} playing={playing} />
        ) : null}

        <div className="stage-sheet">
          {talk.approximateTiming && talk.video ? (
            <p className="stage-note">
              Este discurso no trae subtítulos oficiales, así que el texto avanza con tiempos aproximados.
            </p>
          ) : null}
          {talk.sourceUrl ? (
            <p className="stage-note">
              Audio y texto de{" "}
              <a href={talk.sourceUrl} target="_blank" rel="noreferrer">
                {talk.sourceLabel}
              </a>
            </p>
          ) : null}
          <section className="lang-block lang-en" aria-label="Inglés">
            <Teleprompter
              cues={englishCues}
              time={time}
              playing={playing || talk.video?.type === "youtube"}
              browseRef={browseRef}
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
              playing={playing || talk.video?.type === "youtube"}
              browseRef={browseRef}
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
                {videoStarted ? (
                  <button className="vocab-peek-resume" type="button" onClick={resumeVideo}>
                    Seguir viendo
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={() => {
                    bumpPeekTimer();
                    openVocab(talkMeta?.url || "");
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

  function renderCard(item, conferenceLabel) {
    const liked = Boolean(heartKey(studio, item));
    const durationLabel = formatMinutes(studio.durations?.[item.url]) || formatMinutes(item.duration);
    return (
      <article className="talk-card" key={item.url}>
        <button
          className="talk-card-open"
          type="button"
          disabled={loading}
          onClick={(event) => handleTalkCardTap(event, item)}
        >
          <span className="talk-card-photo">
            <SpeakerPhoto photo={item.photo} speaker={item.speaker} />
          </span>
          <span className="talk-card-text">
            <strong>{item.title}</strong>
            <span className="talk-card-speaker">{item.speaker}</span>
            {item.calling ? <small>{oneLineCalling(item.calling)}</small> : null}
            {conferenceLabel || durationLabel ? (
              <span className="talk-card-meta">
                {conferenceLabel ? (
                  <span>
                    {item.source && view !== "source"
                      ? `${SOURCES.find((entry) => entry.id === item.source)?.kind} · ${conferenceLabel}`
                      : conferenceLabel}
                  </span>
                ) : null}
                {durationLabel ? (
                  <span>
                    <IconClock />
                    {durationLabel}
                  </span>
                ) : null}
              </span>
            ) : null}
          </span>
          {heartBurstId === item.url ? (
            <span className="heart-burst" aria-hidden="true">
              <IconHeart filled />
            </span>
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
  }

  return (
    <main className="app-home">
      <header className="home-bar">
      <div className="home-brand">
        <img src="/logo.webp" alt="" width={36} height={36} />
        <h1>Discurso</h1>
      </div>

      <nav className="home-toolbar" aria-label="Secciones">
        <button
          className={`tool-btn${!vocabOpen && (view === "conference" || view === "source") ? " active" : ""}`}
          type="button"
          aria-haspopup="dialog"
          onClick={() => setSourcesOpen(true)}
        >
          <IconCalendar />
          Fuentes
          <IconChevron />
        </button>
        <button
          className={`tool-btn${!vocabOpen && (view === "speakers" || view === "speaker") ? " active" : ""}`}
          type="button"
          onClick={() => showView("speakers")}
        >
          <IconPeople />
          Discursantes
        </button>
        <button
          className={`tool-btn${!vocabOpen && view === "favorites" ? " active" : ""}`}
          type="button"
          onClick={() => showView("favorites")}
        >
          <IconHeart />
          Favoritos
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
      </nav>
      </header>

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
          <div className="backup">
            <p>Tus palabras y favoritos viven solo en este dispositivo. Guarda una copia para pasarlos a otro.</p>
            <div className="backup-actions">
              <button className="tool-btn" type="button" onClick={downloadBackup}>
                Guardar copia
              </button>
              <label className="tool-btn">
                Cargar copia
                <input type="file" accept="application/json,.json" onChange={restoreBackup} />
              </label>
            </div>
            {backupNote ? <p role="status">{backupNote}</p> : null}
          </div>
        </section>
      ) : (
        <>
          {view === "conference" && !query.trim() ? (
            <section className="recommended" aria-labelledby="recomendados">
              {featured ? (
                <button
                  className="featured"
                  type="button"
                  disabled={loading}
                  onClick={() => loadTalk(featured.url, featured)}
                >
                  <img
                    src={featured.photo.replace("/full/!400,/", "/full/!1200,/")}
                    alt=""
                    referrerPolicy="no-referrer"
                    onError={(event) => {
                      event.currentTarget.style.visibility = "hidden";
                    }}
                  />
                  <span className="featured-text">
                    <small>Discurso del día</small>
                    <strong>{featured.title}</strong>
                    <span>
                      {featured.speaker} · {featured.conferenceLabel}
                    </span>
                    <span className="featured-play">
                      <IconPlay />
                      Ver discurso
                    </span>
                  </span>
                </button>
              ) : null}
              <h2 className="section-heading" id="recomendados">
                Recomendados
              </h2>
              <div className="topics">
                {TOPICS.map((item) => (
                  <button
                    key={item.name}
                    className={`topic${item.name === topic ? " active" : ""}`}
                    type="button"
                    aria-pressed={item.name === topic}
                    onClick={() => setTopic(item.name)}
                  >
                    {item.name}
                  </button>
                ))}
              </div>
              <div className="shelf">
                {TOPICS.find((item) => item.name === topic).talks.map((item) => renderCard(item, item.conferenceLabel))}
              </div>
            </section>
          ) : null}
        <section className="conference" id="discursos">
          {view === "speaker" ? (
            <button className="link-btn" type="button" onClick={() => showView("speakers")}>
              ‹ Todos los discursantes
            </button>
          ) : null}
          <p className="eyebrow conference-eyebrow">{eyebrow}</p>
          <h2 className="conference-heading" key={heading}>
            {view === "conference" && !searching ? (
              <button
                type="button"
                aria-haspopup="dialog"
                aria-label={`${heading}. Elegir otra conferencia`}
                onClick={() => {
                  setSessionsOpen(true);
                  setOpenYear(conference?.year || "");
                }}
              >
                {heading}
                <IconChevron />
              </button>
            ) : (
              heading
            )}
          </h2>

          {view === "speakers" ? (
            SPEAKER_GROUPS.map((group) => (
              <section className="speaker-group" key={group.name}>
                <h3>{group.name}</h3>
                <div className="speaker-grid">
                  {group.people.map((person) => (
                    <article className="talk-card speaker-card" key={person.name}>
                      <button className="talk-card-open" type="button" onClick={() => showView("speaker", person.name)}>
                        <span className="talk-card-photo">
                          <SpeakerPhoto photo={person.photo} speaker={person.name} />
                        </span>
                        <span className="talk-card-text">
                          <strong>{person.name}</strong>
                          <small>{person.calling}</small>
                        </span>
                      </button>
                    </article>
                  ))}
                </div>
              </section>
            ))
          ) : (
            <>
          <div className="search-wrap">
            <IconSearch />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={view === "conference" ? "Buscar en todos los años…" : "Buscar un discurso…"}
              aria-label="Buscar un discurso"
            />
          </div>

          {loading ? (
            <p className="hint" role="status">
              Cargando…
            </p>
          ) : null}
          {error ? (
            <p className="error" role="alert">
              {error}
            </p>
          ) : null}
          {conferenceError && view === "conference" ? (
            <p className="error" role="alert">
              {conferenceError}
            </p>
          ) : null}
          {view === "source" && !sourceTalks[sourceId] ? (
            <p className="hint" role="status">
              Cargando…
            </p>
          ) : null}
          {view === "source" && sourceTalks[sourceId]?.error ? (
            <p className="hint">
              No se pudo cargar esta fuente.{" "}
              <button className="link-btn" type="button" onClick={retrySources}>
                Volver a intentar
              </button>
            </p>
          ) : null}
          {needsCatalog && pendingDecades.length ? (
            <p className="hint" role="status">
              Reuniendo los discursos de todos los años… La primera vez puede tardar un poco.
            </p>
          ) : null}
          {needsCatalog && (failedDecades.length || failedSources) ? (
            <p className="hint">
              Faltan algunos años.{" "}
              <button className="link-btn" type="button" onClick={retryCatalog}>
                Volver a intentar
              </button>
            </p>
          ) : null}

          <div className="talk-list">
            {shownTalks.map((item) =>
              renderCard(item, view !== "conference" || searching ? item.conferenceLabel : ""),
            )}
          </div>
          {visibleTalks.length > shownTalks.length ? (
            <p className="hint">
              Se muestran {shownTalks.length} de {visibleTalks.length}. Escribe algo más para acortar la lista.
            </p>
          ) : null}
          {!loading && !visibleTalks.length && !(view === "source" && (!sourceTalks[sourceId] || sourceTalks[sourceId].error)) && !(needsCatalog && pendingDecades.length) && (conference || view !== "conference") ? (
            <p className="hint">
              {view === "favorites" && !query.trim()
                ? "Toca el corazón de un discurso para guardarlo aquí."
                : "No hay discursos que coincidan con la búsqueda."}
            </p>
          ) : null}
            </>
          )}
        </section>
        </>
      )}

      <footer className="home-foot">
        <InstallButton />
      </footer>

      {sourcesOpen ? (
        <div className="session-sheet-backdrop" role="presentation" onClick={() => setSourcesOpen(false)}>
          <section
            className="session-sheet source-sheet"
            role="dialog"
            aria-label="Elegir una fuente"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="session-sheet-handle" aria-hidden="true" />
            <h2>Fuentes</h2>
            {SOURCES.map((item) => {
              const current = item.id === (view === "source" ? sourceId : view === "conference" ? "conferencias" : "");
              return (
                <button className="source-item" type="button" key={item.id} onClick={() => openSource(item.id)}>
                  <span>
                    <strong>{item.name}</strong>
                    <small>{item.detail}</small>
                  </span>
                  {current ? <IconCheck /> : null}
                </button>
              );
            })}
          </section>
        </div>
      ) : null}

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
