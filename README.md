# CineRadar

Aplicación web para descubrir, evaluar y organizar películas con datos reales de la API de TMDB, sin necesidad de cuentas ni backend propio. Está diseñada alrededor de cuatro preguntas concretas: **qué ver**, **si vale la pena**, **dónde verla** y **qué viste o querés ver**.

Demo online: [https://peliradar.netlify.app/](https://peliradar.netlify.app/)

## Capturas

### Exploración y Función destacada
![Portada de CineRadar con filas de descubrimiento y barra Función destacada](./screenshots/home.png)

### Vista rápida sobre el catálogo
![Diálogo nativo de vista rápida con tráilers bilingües, controles de colección y notas personales](./screenshots/quickview.png)

### Ficha completa (`/pelicula/:id`)
![Ficha completa con diseño Mesa de Tres Zonas, reparto, disponibilidad en Argentina y películas recomendadas](./screenshots/detalle.png)

### Mi colección
![Vista Mi colección con pestañas Quiero ver, Vistas y Favoritas, puntuación personal de 1 a 10, riel de listas personalizadas y respaldo JSON](./screenshots/coleccion.png)

### Vista móvil
![Ficha completa adaptada a pantalla móvil de 390px](./screenshots/mobile.png)

## Capacidades principales

- **Descubrimiento y búsqueda:** filas de tendencias, mejor calificadas, próximas a estrenar y populares; búsqueda por título con espera de 300 ms, envío inmediato con `Enter` o `Buscar`, invalidación de respuestas obsoletas y sincronización en query params (`q`, `genre`, `year`, `rating`, `sort`, `discover=1`).
- **Filtros automáticos y combinables:** género, año o década, calificación mínima y orden; al limpiar filtros se conserva el título buscado.
- **Vista rápida unificada (`<dialog>` nativo):** permite comparar películas sin perder el scroll del catálogo, gestionar estado, puntuación y notas personales, abrir ambos tráilers, consultar IMDb o pasar a la ficha completa.
- **Ficha completa (`/pelicula/:id`):** diseño de tres zonas con sinopsis, votos, fecha de estreno, duración, dirección, guion, reparto con fotos, recomendaciones navegables y disponibilidad por país (**Dónde verla**, Argentina por defecto con selector recordado en `localStorage`).
- **Tráilers en idioma original y español latino:** selección independiente que evita español de España (`es-ES`) en el botón latino, prioriza versiones dobladas sobre subtituladas y evita enlaces duplicados.
- **Mi colección personal:** modelo normalizado en `localStorage` (`cineRadarCollection`) con migración automática de favoritos previos (`cineRadarFavorites`). Incluye *Quiero ver*, *Vistas*, *Favoritas*, *Mi puntuación* (escala 1–10), **notas personales** con auto-guardado tras `400 ms` (hasta 500 caracteres, con volcado al perder foco o cambiar de película), listas personalizadas (como *Para rever*) y **respaldo JSON** (exportar e importar en modo *Fusionar* por defecto o *Reemplazar*). *Quiero ver* queda reservado exclusivamente para películas nunca vistas; puntuar una película la marca como *Vista* y la retira de *Quiero ver*.

## Decisiones técnicas y arquitectura

| Área | Implementación |
|------|----------------|
| Stack | React `19.3.1`, React Router `8.5.4`, Vite `6.4.6`, CSS plano, ESLint `9.39.5`, Playwright `1.66.0` (`npm audit` en 0 vulnerabilidades) |
| Arquitectura | Organización modular por dominio (`src/app/`, `src/services/tmdb.js`, `src/shared/`, `src/features/{catalog,movie-detail,collection}/`) con CSS dividido por feature |
| Búsqueda y concurrencia | Debounce de `300 ms`, contador de generación en búsqueda y `AbortController` en metadatos de Quick View y ficha completa |
| Routing | React Router v8 (`/`, `/coleccion`, `/pelicula/:id` + sincronización de búsqueda y filtros en query params) con fallback SPA en `public/_redirects` para Netlify y restauración de scroll |
| Tráilers TMDB | `include_video_language` explícito con `es-MX,es-AR` (`src/services/tmdb.js`, `src/features/movie-detail/utils/trailers.js`), ya que `es` a secas en TMDB v3 solo devuelve `es-ES` |
| Persistencia local | Store normalizado v1 (`moviesById`, `entriesById`, `lists`) en `src/features/collection/utils/collectionStore.js` con persistencia síncrona en cada mutación desde `src/features/collection/hooks/useCollection.js` (seguro frente a efectos pasivos en React 19), notas personales y respaldo JSON (*Fusionar* / *Reemplazar*) |
| Sistema visual | **Cinema Program Slate** (`DESIGN.md`): escala oscura cálida oxblood-plum, acento único Marquee Gold (`#e8a849`), `Source Sans 3`, cifras tabulares e íconos SVG inline uniformes (`1.75px`) |
| Pruebas automatizadas | 33 pruebas Playwright en `tests/search.spec.js` cubriendo búsqueda, race conditions, filtros, vista rápida, tráilers bilingües, sincronización de URL y deep links en React Router v8, proveedores, colección personal, notas personales y respaldo JSON |

## Inicio rápido

1. Clona el repositorio e instala las dependencias:
   ```bash
   git clone https://github.com/GinoL221/Buscador_Peliculas.git
   cd Buscador_Peliculas
   npm install
   ```
2. Crea `.env.local` tomando `.env.example` como plantilla y agrega tu clave de TMDB v3:
   ```bash
   cp .env.example .env.local
   ```
   ```env
   VITE_TMDB_API_KEY=tu_api_key_de_tmdb
   ```
3. Levanta el servidor de desarrollo:
   ```bash
   npm run dev
   ```
   La aplicación queda disponible en `http://127.0.0.1:5173`.

### Comandos verificados

| Comando | Propósito |
|---------|-----------|
| `npm run dev` | Inicia el servidor de desarrollo con Vite |
| `npm run lint` | Ejecuta ESLint sobre el repositorio |
| `npm run build` | Genera el bundle de producción en `dist/` (incluye `_redirects`) |
| `npx playwright test` | Ejecuta las 33 pruebas de comportamiento con rutas de TMDB simuladas |

## Documentación del proyecto

- [PRODUCT.md](./PRODUCT.md) — propósito, preguntas de producto, alcance actual y principios.
- [DESIGN.md](./DESIGN.md) — tokens, tipografía, layout, elevación y componentes de **Cinema Program Slate**.
- [AGENTS.md](./AGENTS.md) — reglas operativas, comandos verificados e invariantes para desarrollo asistido.

## Créditos

- Catálogo, créditos, tráilers, recomendaciones y metadatos: [TMDB API](https://www.themoviedb.org/documentation/api).
- Datos de disponibilidad en streaming, alquiler y compra: JustWatch vía TMDB.
- Tipografía: [Source Sans 3](https://fonts.google.com/specimen/Source+Sans+3) (Google Fonts).
- Iconografía: SVGs inline propios en `src/shared/components/Icons.jsx`.
