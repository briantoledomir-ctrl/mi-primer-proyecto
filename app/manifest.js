export default function manifest() {
  return {
    name: "Discurso",
    short_name: "Discurso",
    description: "Estudia los discursos de la Conferencia General y aprende inglés.",
    start_url: "/",
    display: "standalone",
    orientation: "any",
    background_color: "#F4F6FA",
    theme_color: "#F4F6FA",
    lang: "es",
    id: "/",
    icons: [
      {
        src: "/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
      {
        src: "/apple-touch-icon.png",
        sizes: "180x180",
        type: "image/png",
        purpose: "any",
      },
    ],
  };
}
