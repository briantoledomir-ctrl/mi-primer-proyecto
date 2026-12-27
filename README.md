# Discurso

App sencilla para el teléfono: pega un enlace de YouTube o de la página de la Iglesia, mira el discurso arriba, sigue las palabras en azul mientras habla quien da el mensaje y lee debajo lo que se está diciendo en español.

## Uso

```bash
npm install
npm run dev
```

Abre la página. Aparecen los discursos recomendados y los de la última conferencia. En el discurso ves el video, el inglés y el español, con desplazamiento tipo teleprompter.

## Qué discursos aparecen

- La conferencia más reciente va completa, con todos los discursantes.
- Las anteriores, desde abril de 1971, muestran solo a la Primera Presidencia y a los apóstoles. La lista está en `lib/leaders.js`.
- Los recomendados están en `lib/recommended.js`.

Los videos anteriores a 2012, más o menos, no traen subtítulos oficiales. En esos el texto avanza con tiempos aproximados.

## Publicar

En [vercel.com](https://vercel.com) importa este repositorio y pulsa Deploy. No necesita claves ni otra configuración.
