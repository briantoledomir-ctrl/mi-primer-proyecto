import "./globals.css";

export const metadata = {
  title: "Discurso",
  description: "Sigue un discurso, con las palabras en azul y el español debajo.",
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
