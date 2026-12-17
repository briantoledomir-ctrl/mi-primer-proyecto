"use client";

import { useEffect, useMemo, useRef, useState } from "react";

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

function spanishAt(talk, time, cueIndex) {
  if (talk.spokenLanguage === "es" && cueIndex >= 0) return talk.cues[cueIndex]?.text || "";
  if (talk.spanishCues?.length) {
    const index = activeCueIndex(talk.spanishCues, time);
    if (index >= 0) return talk.spanishCues[index].text;
  }
  return "";
}

export default function HomePage() {
  const [url, setUrl] = useState("");
  const [talk, setTalk] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [time, setTime] = useState(0);
  const [translations, setTranslations] = useState({});
  const [conference, setConference] = useState(null);
  const [conferenceError, setConferenceError] = useState("");
  const [query, setQuery] = useState("");
  const videoRef = useRef(null);
  const playerRef = useRef(null);
  const cueRefs = useRef([]);
  const stickyRef = useRef(null);

  const visibleTalks = useMemo(() => {
    const talks = conference?.talks || [];
    const needle = fold(query.trim());
    if (!needle) return talks;
    return talks.filter((item) =>
      [item.title, item.titleEnglish, item.speaker, item.speakerEnglish].some((value) => fold(value).includes(needle)),
    );
  }, [conference, query]);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/conference")
      .then((response) => response.json().then((data) => ({ ok: response.ok, data })))
      .then(({ ok, data }) => {
        if (cancelled) return;
        if (!ok) throw new Error(data.error || "No se pudieron cargar los discursos.");
        setConference(data);
      })
      .catch((loadError) => {
        if (!cancelled) setConferenceError(loadError.message || "No se pudieron cargar los discursos.");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const started = time >= (talk?.cues?.[0]?.start ?? 0);
  const cueIndex = talk && started ? activeCueIndex(talk.cues, time) : -1;
  const cue = cueIndex >= 0 ? talk.cues[cueIndex] : null;
  const wordIndex = cue ? activeWordIndex(cue, time) : -1;

  const spanish = useMemo(() => {
    if (!talk || cueIndex < 0) return "";
    const official = spanishAt(talk, time, cueIndex);
    if (official) return official;
    return translations[cueIndex] || "";
  }, [talk, time, cueIndex, translations]);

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
    const node = stickyRef.current;
    if (!node) return undefined;
    const update = () => {
      document.documentElement.style.setProperty("--sticky-offset", `${Math.ceil(node.getBoundingClientRect().height) + 12}px`);
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(node);
    return () => observer.disconnect();
  }, [talk, spanish]);

  useEffect(() => {
    if (cueIndex < 0) return;
    cueRefs.current[cueIndex]?.scrollIntoView({ block: "start", behavior: "smooth" });
  }, [cueIndex]);

  useEffect(() => {
    if (!talk?.needsTranslation || cueIndex < 0 || translations[cueIndex]) return undefined;
    const text = talk.cues[cueIndex]?.text;
    if (!text) return undefined;
    let cancelled = false;
    fetch("/api/translate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
    })
      .then((response) => response.json())
      .then((data) => {
        if (!cancelled && data.spanish) {
          setTranslations((current) => ({ ...current, [cueIndex]: data.spanish }));
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [talk, cueIndex, translations]);

  async function loadTalk(nextUrl) {
    const value = (nextUrl || url).trim();
    if (!value) {
      setError("Pega un enlace de YouTube o de la página de la Iglesia.");
      return;
    }
    setLoading(true);
    setError("");
    setTalk(null);
    setTime(0);
    setTranslations({});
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
    } catch (loadError) {
      setError(loadError.message || "No se pudo cargar el discurso.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="app">
      {talk ? null : (
        <header className="top">
          <h1>Discurso</h1>
          <p>Elige un discurso de la última conferencia, o pega un enlace. Arriba verás el discurso. Las palabras se marcan en azul y debajo aparece el español.</p>
        </header>
      )}

      {talk ? (
        <button className="change-link" type="button" onClick={() => setTalk(null)}>
          Volver a los discursos
        </button>
      ) : (
        <>
          <section className="conference">
            <label htmlFor="search">Buscar por título o discursante</label>
            <input
              id="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Ejemplo: Kearon o elevar"
              autoCapitalize="none"
              autoCorrect="off"
            />
            <p className="conference-label">
              {conference
                ? `Última conferencia: ${conference.label}`
                : conferenceError || "Cargando los discursos de la última conferencia…"}
            </p>
            <div className="talk-list">
              {visibleTalks.map((item) => (
                <button key={item.slug} type="button" onClick={() => loadTalk(item.url)} disabled={loading}>
                  <strong>{item.title}</strong>
                  <span>{item.speaker}</span>
                  {item.titleEnglish && item.titleEnglish !== item.title ? <em>{item.titleEnglish}</em> : null}
                </button>
              ))}
            </div>
            {loading ? <p className="hint">Cargando el discurso…</p> : null}
            {conference && visibleTalks.length === 0 ? <p className="hint">No hay un discurso con esa búsqueda.</p> : null}
          </section>

          <form
            className="loader"
            onSubmit={(event) => {
              event.preventDefault();
              loadTalk();
            }}
          >
            <label htmlFor="link">O pega un enlace de YouTube o de la Iglesia</label>
            <input
              id="link"
              value={url}
              onChange={(event) => setUrl(event.target.value)}
              placeholder="https://"
              inputMode="url"
              autoCapitalize="none"
              autoCorrect="off"
            />
            <div className="actions">
              <button type="submit" disabled={loading}>
                {loading ? "Cargando…" : "Cargar discurso"}
              </button>
            </div>
            {error ? <p className="error">{error}</p> : null}
          </form>
        </>
      )}

      {talk ? (
        <section className="stage">
          <div className="video-wrap" ref={stickyRef}>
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
              <p className="hint">Este discurso no trae video. Puedes leer las palabras y el español.</p>
            )}
            <div className="meta">
              <h2>{talk.title}</h2>
              <p>
                {[talk.speaker, talk.sourceLabel].filter(Boolean).join(" · ")}
              </p>
            </div>
            <aside className="spanish">
              <strong>En español</strong>
              <p>
                {spanish ||
                  (started
                    ? talk.needsTranslation
                      ? "Traduciendo lo que se está diciendo…"
                      : "Cuando empiece el discurso, aquí verás el español."
                    : "Pulsa reproducir. Aquí irá el español de lo que se diga.")}
              </p>
            </aside>
          </div>

          <div className="words">
            {talk.cues.map((item, index) => {
              const words = splitWords(item.text);
              const active = index === cueIndex;
              return (
                <p
                  className="cue"
                  key={`${item.start}-${index}`}
                  ref={(node) => {
                    cueRefs.current[index] = node;
                  }}
                >
                  {words.map((word, wordAt) => {
                    let className = "word";
                    if (active && wordAt < wordIndex) className += " said";
                    if (active && wordAt === wordIndex) className += " now";
                    if (index < cueIndex) className += " said";
                    return (
                      <span className={className} key={`${word}-${wordAt}`}>
                        {word}{" "}
                      </span>
                    );
                  })}
                  {active && spanish ? <span className="spanish-inline">{spanish}</span> : null}
                </p>
              );
            })}
          </div>

          {talk.needsTranslation ? (
            <p className="hint">El español de este video se traduce mientras habla quien da el discurso.</p>
          ) : (
            <p className="hint">El español sigue lo que se está diciendo en este momento.</p>
          )}
        </section>
      ) : null}
    </main>
  );
}
