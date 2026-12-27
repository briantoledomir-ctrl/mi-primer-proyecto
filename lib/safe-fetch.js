const ALLOWED_HOSTS = new Set([
  "www.churchofjesuschrist.org",
  "churchofjesuschrist.org",
  "binary-lookup.churchofjesuschrist.org",
  "speeches.byu.edu",
  "assets.churchofjesuschrist.org",
  "www.youtube.com",
  "youtube.com",
  "m.youtube.com",
  "youtu.be",
  "www.youtube-nocookie.com",
  "api.mymemory.translated.net",
  "translate.googleapis.com",
]);

const MAX_REDIRECTS = 4;

export function assertAllowedUrl(raw) {
  let url;
  try {
    url = new URL(raw);
  } catch {
    throw new Error("El enlace no es válido.");
  }
  if (url.protocol !== "https:") {
    throw new Error("Usa un enlace que empiece con https.");
  }
  if (!ALLOWED_HOSTS.has(url.hostname)) {
    throw new Error("Ese dominio no está permitido.");
  }
  if (url.username || url.password) {
    throw new Error("El enlace no es válido.");
  }
  return url;
}

export async function safeFetch(raw, { headers = {}, maxBytes = 2_000_000, timeoutMs = 15000 } = {}) {
  let current = assertAllowedUrl(raw).toString();

  for (let hop = 0; hop <= MAX_REDIRECTS; hop += 1) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    let response;
    try {
      response = await fetch(current, {
        method: "GET",
        redirect: "manual",
        signal: controller.signal,
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Mobile Safari/537.36",
          "Accept-Language": "en-US,en;q=0.9,es;q=0.8",
          ...headers,
        },
      });
    } catch (error) {
      clearTimeout(timer);
      if (error?.name === "AbortError") {
        throw new Error("La página tardó demasiado en responder.");
      }
      throw new Error("No se pudo abrir el enlace.");
    }
    clearTimeout(timer);

    if ([301, 302, 303, 307, 308].includes(response.status)) {
      const location = response.headers.get("location");
      if (!location) throw new Error("El enlace redirigió sin destino.");
      const next = new URL(location, current);
      assertAllowedUrl(next.toString());
      current = next.toString();
      continue;
    }

    if (!response.ok) {
      throw new Error("No se pudo leer esa página.");
    }

    const length = Number(response.headers.get("content-length") || "0");
    if (length > maxBytes) {
      throw new Error("El contenido es demasiado grande.");
    }

    const buffer = Buffer.from(await response.arrayBuffer());
    if (buffer.length > maxBytes) {
      throw new Error("El contenido es demasiado grande.");
    }
    return { url: current, text: buffer.toString("utf8"), headers: response.headers };
  }

  throw new Error("El enlace hizo demasiadas redirecciones.");
}

export async function safeFetchJson(raw, options) {
  const result = await safeFetch(raw, options);
  try {
    return { ...result, json: JSON.parse(result.text) };
  } catch {
    throw new Error("La respuesta no se pudo leer.");
  }
}
