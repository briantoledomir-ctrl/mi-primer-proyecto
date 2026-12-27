"""Reconoce la voz de cada discurso y la alinea con el texto oficial.

Uso: python voz.py <carpeta de paginas.mjs> <carpeta del modelo> <data/timings> [parte total]

Necesita ffmpeg, curl, numpy y sherpa-onnx, y el modelo
sherpa-onnx-nemo-ctc-en-conformer-small de las publicaciones de sherpa-onnx.
El audio se borra al terminar cada discurso.
"""
import difflib, glob, json, os, re, subprocess, sys, tempfile
import numpy as np
import sherpa_onnx

RATE = 16000


def load_audio(url):
    with tempfile.NamedTemporaryFile(suffix=".mp3") as mp3:
        subprocess.run(["curl", "-fsSL", "--retry", "3", "--max-time", "120", "-o", mp3.name, url], check=True)
        raw = subprocess.run(
            ["ffmpeg", "-v", "error", "-i", mp3.name, "-ac", "1", "-ar", str(RATE), "-f", "s16le", "-"],
            check=True, capture_output=True).stdout
    return np.frombuffer(raw, np.int16).astype(np.float32) / 32768


def pieces(audio):
    """Corta en trozos de 12 a 22 segundos, en el punto más silencioso."""
    step = RATE // 50
    count = len(audio) // step
    level = np.convolve(np.abs(audio[: count * step]).reshape(count, step).mean(1), np.ones(10) / 10, "same")
    start = 0
    while count - start > 1100:
        cut = start + 600 + int(np.argmin(level[start + 600 : start + 1100]))
        yield start * step, cut * step
        start = cut
    yield start * step, len(audio)


def heard_words(recognizer, audio):
    spans = list(pieces(audio))
    streams = []
    for begin, end in spans:
        stream = recognizer.create_stream()
        stream.accept_waveform(RATE, audio[begin:end])
        streams.append(stream)
    for i in range(0, len(streams), 4):
        recognizer.decode_streams(streams[i : i + 4])
    words = []
    for (begin, _), stream in zip(spans, streams):
        first = True
        for token, at in zip(stream.result.tokens, stream.result.timestamps):
            if first or token[:1] in " ▁":
                words.append([token.strip(" ▁"), begin / RATE + at])
            else:
                words[-1][0] += token
            first = False
    return words


def plain(word):
    return re.sub(r"[^a-z0-9]", "", word.lower())


def align(lines, heard, duration):
    """Devuelve (inicio, fin) por línea, o None si esa línea no se dijo."""
    words = [word for line in lines for word in line.split()]
    a, b = [plain(w) for w in words], [plain(w[0]) for w in heard]
    times = [None] * len(words)
    for i, j, size in difflib.SequenceMatcher(None, a, b, autojunk=False).get_matching_blocks():
        if size >= 2 or (size == 1 and len(a[i]) > 5):
            for k in range(size):
                times[i + k] = heard[j + k][1]
    known = [i for i, t in enumerate(times) if t is not None]
    matched = len(known)
    if matched < 20:
        return None, {"matched": 0}
    spoken = [True] * len(words)
    size_of = np.array([max(1, len(w)) for w in a], float)
    edges = [(-1, 0.0)] + [(i, times[i]) for i in known] + [(len(words), duration)]
    longest = 0.0
    for (i, ti), (j, tj) in zip(edges, edges[1:]):
        gap = j - i - 1
        if gap <= 0:
            continue
        # Una introducción o un final sin texto no cuenta como falla.
        if i < 0:
            ti = max(0.0, tj - gap * 0.4)
        if j == len(words):
            tj = min(duration, ti + (gap + 1) * 0.4)
        # Pocas palabras en un hueco largo: hubo un video, música o silencio.
        if tj - ti > 12 and gap / (tj - ti) < 1:
            tj = ti + gap * 0.45
        longest = max(longest, tj - ti)
        if gap >= 8 and gap / max(tj - ti, 0.01) > 6:
            for k in range(i + 1, j):
                spoken[k], times[k] = False, ti
            continue
        weights = np.concatenate([[size_of[i] if i >= 0 else 0], size_of[i + 1 : j]])
        at = ti + (tj - ti) * np.cumsum(weights) / max(weights.sum() + 1, 1)
        for k in range(gap):
            times[i + 1 + k] = float(at[k])
    out, pos = [], 0
    for line in lines:
        n = len(line.split())
        idx = [k for k in range(pos, pos + n) if spoken[k]]
        pos += n
        if len(idx) * 2 < n:
            out.append(None)
        else:
            last = idx[-1]
            out.append([times[idx[0]], times[last] + min(0.9, 0.2 + 0.06 * len(a[last]))])
    said = [line for line in out if line]
    for one, two in zip(said, said[1:]):
        two[0] = max(two[0], one[0])
        one[1] = max(one[0] + 0.1, min(one[1], two[0]))
    return out, {"matched": round(matched / max(1, sum(spoken)), 2), "skipped": len(words) - sum(spoken), "longest": round(longest, 1)}


def encode(lines):
    flat, previous = [], 0
    for line in lines:
        if not line:
            flat += [-1, 0]
            continue
        # El reconocedor marca cada palabra unas dos décimas tarde.
        start = max(previous, round(line[0] * 10) - 2)
        flat += [start - previous, max(1, round(line[1] * 10) - 2 - start)]
        previous = start
    return flat


def main():
    source, model, target = sys.argv[1:4]
    part, total = (int(sys.argv[4]), int(sys.argv[5])) if len(sys.argv) > 5 else (0, 1)
    recognizer = sherpa_onnx.OfflineRecognizer.from_nemo_ctc(
        model=f"{model}/model.int8.onnx", tokens=f"{model}/tokens.txt", num_threads=1)
    os.makedirs(target, exist_ok=True)
    files = sorted(glob.glob(f"{source}/*__*.json"), reverse=True)
    for path in files[part::total]:
        done = path[:-5] + ".tiempos"
        if os.path.exists(done):
            continue
        job = json.load(open(path))
        try:
            audio = load_audio(job["audio"])
            lines, info = align(job["lines"], heard_words(recognizer, audio), len(audio) / RATE)
        except Exception as error:
            print(job["key"], job["slug"], "ERROR", str(error)[:120], flush=True)
            continue
        # Con poca coincidencia es mejor dejar el avance aproximado.
        good = lines is not None and info["matched"] >= 0.55 and info["longest"] < 45
        json.dump({"key": job["key"], "slug": job["slug"], "good": good, "info": info,
                   "lines": encode(lines) if good else None}, open(done, "w"))
        print(job["key"], job["slug"], "ok" if good else "DUDOSO", info, flush=True)


def collect(source, target):
    groups = {}
    for path in sorted(glob.glob(f"{source}/*.tiempos")):
        item = json.load(open(path))
        if item["good"]:
            groups.setdefault(item["key"], {})[item["slug"]] = item["lines"]
    os.makedirs(target, exist_ok=True)
    for key, talks in groups.items():
        with open(f"{target}/{key}.json", "w") as out:
            json.dump(talks, out, separators=(",", ":"))
            out.write("\n")
    print(sum(map(len, groups.values())), "discursos en", len(groups), "conferencias")


if __name__ == "__main__":
    collect(sys.argv[2], sys.argv[3]) if sys.argv[1] == "--reunir" else main()
