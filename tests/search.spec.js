import { test, expect } from '@playwright/test';
import { createServer } from 'vite';
import react from '@vitejs/plugin-react-swc';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { Buffer } from 'node:buffer';
import { tmpdir } from 'node:os';
import { setTimeout as delay } from 'node:timers/promises';
import { join } from 'node:path';

let server;
let baseURL;
let cacheDir;

test.beforeAll(async () => {
  cacheDir = await mkdtemp(join(tmpdir(), 'cineradar-vite-'));
  server = await createServer({ configFile: false, envFile: false, cacheDir, plugins: [react()], server: { host: '127.0.0.1', port: 0 } });
  await server.listen();
  baseURL = `http://127.0.0.1:${server.httpServer.address().port}`;
});

test.afterAll(async () => {
  await server?.close();
  if (cacheDir) await rm(cacheDir, { recursive: true, force: true });
});

test.beforeEach(async ({ page }) => {
  await page.route('https://api.themoviedb.org/**', async (route) => {
    const url = new URL(route.request().url());
    const title = url.pathname === '/3/search/movie' ? url.searchParams.get('query') : 'Inicio';
    await route.fulfill({ json: { results: [{ id: 1, title, poster_path: '/poster.jpg', vote_average: 8, release_date: '2024-01-01' }] } });
  });
  await page.route('https://image.tmdb.org/**', (route) => route.abort());
  await page.clock.install();
  const featuredLoaded = page.waitForResponse((res) =>
    res.url().includes('/3/movie/1?')
  );
  await page.goto(baseURL);
  await expect(page.getByRole('heading', { name: 'Tendencias de la Semana' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Inicio', exact: true }).first()).toBeVisible();
  await featuredLoaded;
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 60000));
});

test('espera 300 ms desde el último cambio y busca solo el título final', async ({ page }) => {
  const queries = [];
  page.on('request', (request) => {
    const url = new URL(request.url());
    if (url.pathname === '/3/search/movie') queries.push(url.searchParams.get('query'));
  });
  const input = page.getByPlaceholder('Escribí una película');
  await input.fill('Ali');
  await page.clock.runFor(299);
  expect(queries).toEqual([]);
  await input.fill('Alien');
  await page.clock.runFor(299);
  expect(queries).toEqual([]);
  await page.clock.runFor(1);
  await expect.poll(() => queries).toEqual(['Alien']);
  await expect(page.getByRole('heading', { name: 'Alien', exact: true })).toBeVisible();
});

test('una respuesta tardía de Bat no reemplaza los resultados de Batman', async ({ page }) => {
  const input = page.getByPlaceholder('Escribí una película');
  const query = (request) => new URL(request.url()).searchParams.get('query');
  const isBat = (request) => query(request) === 'Bat';
  await page.route('**/3/search/movie?*', async (route) => {
    await delay(isBat(route.request()) ? 3000 : 200);
    await route.fallback();
  });

  const started = page.waitForRequest(isBat);
  const settled = new Promise((resolve) => {
    const onEnd = (request) => { if (isBat(request)) resolve(); };
    page.on('requestfinished', onEnd);
    page.on('requestfailed', onEnd);
  });
  await input.fill('Bat');
  await page.clock.runFor(300);
  await started;
  await input.fill('Batman');
  await page.clock.runFor(300);
  const result = page.getByRole('heading', { name: 'Batman', exact: true });
  await expect(result).toBeVisible();

  // Esperar a que la primera consulta termine o se cancele antes de revisar la pantalla.
  await settled;
  await page.clock.runFor(32);
  await expect(input).toHaveValue('Batman');
  await expect(result).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Bat', exact: true })).toHaveCount(0);
});

for (const outcome of ['éxito', 'error']) {
  for (const action of ['editar', 'borrar']) {
    test(`ignora ${outcome} anterior al ${action} durante la pausa`, async ({ page }) => {
      let releaseOld;
      let releaseNext;
      const oldGate = new Promise((resolve) => { releaseOld = resolve; });
      const nextGate = new Promise((resolve) => { releaseNext = resolve; });
      await page.route('**/3/search/movie?*', async (route) => {
        const query = new URL(route.request().url()).searchParams.get('query');
        if (query === 'Bat') {
          await oldGate;
          if (outcome === 'error') await route.abort();
          else await route.fallback();
        } else {
          await nextGate;
          await route.fallback();
        }
      });
      const input = page.getByPlaceholder('Escribí una película');
      const started = page.waitForRequest((request) => new URL(request.url()).searchParams.get('query') === 'Bat');
      await input.fill('Bat');
      await input.press('Enter');
      await started;
      await input.fill(action === 'editar' ? 'Batman' : '');
      if (action === 'borrar') {
        await expect(page.getByRole('heading', { name: 'Tendencias de la Semana' })).toBeVisible();
        await input.fill('Nueva');
        const next = page.waitForRequest((request) => new URL(request.url()).searchParams.get('query') === 'Nueva');
        await input.press('Enter');
        await next;
      }
      const settled = new Promise((resolve) => {
        const onEnd = (request) => {
          if (new URL(request.url()).searchParams.get('query') === 'Bat') resolve();
        };
        page.on('requestfinished', onEnd);
        page.on('requestfailed', onEnd);
      });
      releaseOld();
      await settled;
      await delay(100);
      await page.clock.runFor(32);
      await expect(page.getByRole('heading', { name: 'Bat', exact: true })).toHaveCount(0);
      await expect(page.getByRole('alert')).toHaveCount(0);
      if (action === 'editar') {
        await page.clock.runFor(268);
        releaseNext();
        await expect(page.getByRole('heading', { name: 'Batman', exact: true })).toBeVisible();
      } else {
        releaseNext();
        await expect(page.getByRole('heading', { name: 'Nueva', exact: true })).toBeVisible();
      }
    });
  }
}

for (const submit of ['Enter', 'Buscar']) {
  test(`${submit} busca inmediatamente y cancela la búsqueda pendiente`, async ({ page }) => {
    const queries = [];
    page.on('request', (request) => {
      const url = new URL(request.url());
      if (url.pathname === '/3/search/movie') queries.push(url.searchParams.get('query'));
    });
    const input = page.getByPlaceholder('Escribí una película');
    await input.fill('Matrix');
    if (submit === 'Enter') await input.press('Enter');
    else await page.getByRole('button', { name: 'Buscar', exact: true }).click();
    await expect.poll(() => queries).toEqual(['Matrix']);
    await expect(page.getByRole('heading', { name: 'Matrix', exact: true })).toBeVisible();
    await page.clock.runFor(300);
    expect(queries).toEqual(['Matrix']);
  });
}

test('al borrar el título sin filtros vuelve al inicio sin otra consulta', async ({ page }) => {
  const requests = [];
  page.on('request', (request) => {
    if (new URL(request.url()).hostname === 'api.themoviedb.org') requests.push(new URL(request.url()).pathname);
  });
  const input = page.getByPlaceholder('Escribí una película');
  await input.fill('Alien');
  await input.press('Enter');
  await expect(page.getByRole('heading', { name: 'Alien', exact: true })).toBeVisible();
  expect(requests).toHaveLength(1);
  await input.fill('   ');
  await page.clock.runFor(300);
  await expect(page.getByRole('heading', { name: 'Tendencias de la Semana' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Inicio', exact: true }).first()).toBeVisible();
  expect(requests).toHaveLength(1);
});

test('enviar explícitamente sin título conserva la consulta de descubrimiento', async ({ page }) => {
  const paths = [];
  page.on('request', (request) => {
    const url = new URL(request.url());
    if (url.hostname === 'api.themoviedb.org') paths.push(url.pathname);
  });
  await page.getByPlaceholder('Escribí una película').press('Enter');
  await expect.poll(() => paths).toEqual(['/3/discover/movie']);
  await expect(page.getByRole('button', { name: 'Volver al Inicio' })).toBeVisible();
});

test('limpiar filtros no vuelve a buscar el título anterior después de editarlo', async ({ page }) => {
  const queries = [];
  page.on('request', (request) => {
    const url = new URL(request.url());
    if (url.pathname === '/3/search/movie') queries.push(url.searchParams.get('query'));
  });
  const input = page.getByPlaceholder('Escribí una película');
  await input.fill('Bat');
  await input.press('Enter');
  await expect(page.getByRole('heading', { name: 'Bat', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Mostrar Filtros' }).click();
  await page.getByRole('button', { name: 'Limpiar Filtros' }).click();
  await input.fill('Batman');
  await page.clock.runFor(299);
  expect(queries).toEqual(['Bat']);
  await page.clock.runFor(1);
  await expect.poll(() => queries).toEqual(['Bat', 'Batman']);
  await expect(page.getByRole('heading', { name: 'Batman', exact: true })).toBeVisible();
});

const filter = (page, name) => page.locator('.filter-group').filter({ hasText: name }).locator('select');

test('desde la portada el género activa resultados y quitarlo recupera la portada', async ({ page }) => {
  const genres = [];
  await page.route('**/3/discover/movie?*', async (route) => {
    genres.push(new URL(route.request().url()).searchParams.get('with_genres'));
    await route.fulfill({ json: { results: [{ id: 2, title: 'Dune', poster_path: '/d.jpg', vote_average: 8 }] } });
  });
  await page.getByRole('button', { name: 'Mostrar Filtros' }).click();
  const genre = filter(page, 'Género:');
  await genre.selectOption('878');
  await expect(page.getByRole('heading', { name: 'Dune' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Aplicar Filtros' })).toHaveCount(0);
  await genre.selectOption('');
  await expect(page.getByRole('heading', { name: /Tendencias/ })).toBeVisible();
  expect(genres).toEqual(['878']);
});

test('año, calificación y orden combinan el título pendiente sin duplicar la búsqueda', async ({ page }) => {
  const titles = [];
  await page.route('**/3/search/movie?*', async (route) => {
    titles.push(new URL(route.request().url()).searchParams.get('query'));
    const results = ['Zeta', 'Alfa', 'Beta', 'Gamma'].map((title, id) => ({
      id: id + 1, title, poster_path: '/p.jpg', vote_average: id === 2 ? 6 : 9,
      release_date: id === 3 ? '2023-01-01' : '2024-01-01',
    }));
    await route.fulfill({ json: { results } });
  });
  await page.getByRole('button', { name: 'Mostrar Filtros' }).click();
  const input = page.getByRole('textbox');
  const cards = page.getByRole('heading', { name: /^(Zeta|Alfa|Beta|Gamma)$/ });
  await input.fill('Saga');
  await filter(page, 'Año:').selectOption('2024');
  await expect(cards).toHaveText(['Zeta', 'Alfa', 'Beta']);
  await page.clock.runFor(300);
  await filter(page, 'Calificación mínima:').selectOption('8');
  await expect(cards).toHaveText(['Zeta', 'Alfa']);
  await filter(page, 'Ordenar por:').selectOption('title.asc');
  await expect(cards).toHaveText(['Alfa', 'Zeta']);
  await page.getByRole('button', { name: 'Limpiar Filtros' }).click();
  await expect(input).toHaveValue('Saga');
  await expect(cards).toHaveText(['Zeta', 'Alfa', 'Beta', 'Gamma']);
  expect(titles).toEqual(['Saga', 'Saga', 'Saga', 'Saga']);
});

test('borrar el título mantiene el año y limpiar sin título vuelve al inicio', async ({ page }) => {
  const years = [];
  await page.route('**/3/discover/movie?*', async (route) => {
    years.push(new URL(route.request().url()).searchParams.get('primary_release_year'));
    await route.fallback();
  });
  await page.getByRole('button', { name: 'Mostrar Filtros' }).click();
  const input = page.getByRole('textbox');
  await input.fill('Alien');
  await filter(page, 'Año:').selectOption('2024');
  await expect(page.getByRole('heading', { name: 'Alien', exact: true })).toBeVisible();
  await input.fill('');
  await expect(page.getByRole('heading', { name: 'Inicio', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Limpiar Filtros' }).click();
  await expect(page.getByRole('heading', { name: /Tendencias/ })).toBeVisible();
  expect(years).toEqual(['2024']);
});

test('la búsqueda por título respeta el filtro de año existente', async ({ page }) => {
  await page.getByRole('button', { name: 'Mostrar Filtros' }).click();
  const year = page.locator('.filter-group').filter({ hasText: 'Año:' }).locator('select');
  await year.selectOption('2024');
  const input = page.getByPlaceholder('Escribí una película');
  await input.fill('Alien');
  await input.press('Enter');
  await expect(page.getByRole('heading', { name: 'Alien', exact: true })).toBeVisible();
  await year.selectOption('2023');
  await input.press('Enter');
  await expect(page.getByRole('heading', { name: 'Alien', exact: true })).toHaveCount(0);
});

test('la barra Función destacada muestra la #1 de Tendencias y abre su vista rápida', async ({ page }) => {
  await page.route('https://api.themoviedb.org/3/movie/1?*', (route) =>
    route.fulfill({
      json: {
        id: 1,
        runtime: 134,
        genres: [{ id: 878, name: 'Ciencia ficción' }, { id: 12, name: 'Aventura' }],
      },
    })
  );
  await page.route('https://api.themoviedb.org/3/movie/1/credits?*', (route) =>
    route.fulfill({ json: { cast: [] } })
  );
  await page.route('https://api.themoviedb.org/3/movie/1/videos?*', (route) =>
    route.fulfill({ json: { results: [] } })
  );
  await page.route('https://api.themoviedb.org/3/movie/1/external_ids?*', (route) =>
    route.fulfill({ json: {} })
  );

  await page.reload();
  const bar = page.getByRole('complementary', { name: 'Función destacada' });
  await expect(bar).toBeVisible();
  await expect(bar.getByText('2 h 14 min')).toBeVisible();
  await expect(bar.getByText('Ciencia ficción · Aventura')).toBeVisible();

  await bar.getByRole('button', { name: 'Ver vista rápida' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
});

test('abre la vista rápida desde una tarjeta con metadatos y cierra con Esc o botón', async ({ page }) => {
  await page.route('https://api.themoviedb.org/3/movie/1?*', (route) =>
    route.fulfill({
      json: {
        id: 1,
        runtime: 134,
        tagline: 'En el espacio nadie oye tu grito',
        genres: [{ id: 878, name: 'Ciencia ficción' }],
      },
    })
  );
  await page.route('https://api.themoviedb.org/3/movie/1/credits?*', (route) =>
    route.fulfill({ json: { cast: [{ id: 10, name: 'Sigourney Weaver' }] } })
  );
  await page.route('https://api.themoviedb.org/3/movie/1/videos?*', (route) =>
    route.fulfill({
      json: { results: [{ type: 'Trailer', site: 'YouTube', key: 'abc123' }] },
    })
  );
  await page.route('https://api.themoviedb.org/3/movie/1/external_ids?*', (route) =>
    route.fulfill({ json: { imdb_id: 'tt0078748' } })
  );

  await page.getByRole('button', { name: 'Ver detalles de Inicio' }).first().click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await expect(dialog.getByText('2 h 14 min')).toBeVisible();
  await expect(dialog.getByText('Ciencia ficción')).toBeVisible();
  await expect(dialog.getByText('Sigourney Weaver')).toBeVisible();
  await expect(dialog.getByRole('link', { name: 'Ver ficha completa' })).toHaveAttribute(
    'href',
    '/pelicula/1'
  );
  await expect(dialog.getByRole('link', { name: 'Tráiler original' })).toHaveAttribute(
    'href',
    'https://www.youtube.com/watch?v=abc123'
  );
  await expect(dialog.getByRole('link', { name: 'Ver en IMDb' })).toHaveAttribute(
    'href',
    'https://www.imdb.com/title/tt0078748'
  );

  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(page.getByRole('heading', { name: 'Tendencias de la Semana' })).toBeVisible();

  await page.getByRole('button', { name: 'Ver detalles de Inicio' }).first().click();
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: 'Cerrar vista rápida' }).click();
  await expect(dialog).toBeHidden();
});

test('aborta o descarta detalles obsoletos si la película anterior responde tarde sin mostrar error', async ({ page }) => {
  await page.route('https://api.themoviedb.org/3/search/movie?*', (route) =>
    route.fulfill({
      json: {
        results: [
          { id: 101, title: 'Primera', poster_path: '/p1.jpg', vote_average: 7.5, release_date: '2022-01-01' },
          { id: 102, title: 'Segunda', poster_path: '/p2.jpg', vote_average: 8.5, release_date: '2024-01-01' },
        ],
      },
    })
  );

  let releaseFirst;
  const firstGate = new Promise((resolve) => { releaseFirst = resolve; });
  await page.route('https://api.themoviedb.org/3/movie/101?*', async (route) => {
    await firstGate;
    await route.fulfill({ json: { id: 101, runtime: 90, genres: [{ id: 18, name: 'Drama viejo' }] } });
  });
  await page.route('https://api.themoviedb.org/3/movie/101/credits?*', async (route) => {
    await firstGate;
    await route.fulfill({ json: { cast: [{ id: 1, name: 'Elenco viejo' }] } });
  });
  await page.route('https://api.themoviedb.org/3/movie/101/videos?*', (route) =>
    route.fulfill({ json: { results: [] } })
  );
  await page.route('https://api.themoviedb.org/3/movie/101/external_ids?*', (route) =>
    route.fulfill({ json: {} })
  );

  await page.route('https://api.themoviedb.org/3/movie/102?*', (route) =>
    route.fulfill({ json: { id: 102, runtime: 120, genres: [{ id: 28, name: 'Acción actual' }] } })
  );
  await page.route('https://api.themoviedb.org/3/movie/102/credits?*', (route) =>
    route.fulfill({ json: { cast: [{ id: 2, name: 'Elenco actual' }] } })
  );
  await page.route('https://api.themoviedb.org/3/movie/102/videos?*', (route) =>
    route.fulfill({ json: { results: [] } })
  );
  await page.route('https://api.themoviedb.org/3/movie/102/external_ids?*', (route) =>
    route.fulfill({ json: {} })
  );

  const input = page.getByPlaceholder('Escribí una película');
  await input.fill('Doble');
  await input.press('Enter');

  await page.getByRole('button', { name: 'Ver detalles de Primera' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();

  await page.getByRole('button', { name: 'Ver detalles de Segunda' }).click();
  await expect(dialog.getByText('Acción actual')).toBeVisible();
  await expect(dialog.getByText('Elenco actual')).toBeVisible();

  releaseFirst();
  await delay(100);
  await expect(dialog.getByText('Acción actual')).toBeVisible();
  await expect(dialog.getByText('Drama viejo')).toHaveCount(0);
  await expect(dialog.getByText('Elenco viejo')).toHaveCount(0);
  await expect(dialog.locator('.quick-view-error')).toHaveCount(0);
});

test('navega entre Explorar y Mi colección y sincroniza la favorita desde la vista rápida', async ({ page }) => {
  await page.route('https://api.themoviedb.org/3/movie/1?*', (route) =>
    route.fulfill({ json: { id: 1, runtime: 120, genres: [] } })
  );
  await page.route('https://api.themoviedb.org/3/movie/1/credits?*', (route) =>
    route.fulfill({ json: { cast: [] } })
  );
  await page.route('https://api.themoviedb.org/3/movie/1/videos?*', (route) =>
    route.fulfill({ json: { results: [] } })
  );
  await page.route('https://api.themoviedb.org/3/movie/1/external_ids?*', (route) =>
    route.fulfill({ json: {} })
  );

  await page.getByRole('button', { name: 'Ver detalles de Inicio' }).first().click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: 'Agregar a favoritos' }).click();
  await expect(dialog.getByRole('button', { name: 'En favoritos' })).toBeVisible();

  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();

  const colNav = page.getByRole('navigation', { name: 'Navegación principal' }).getByRole('link', { name: /Mi colección/ });
  await expect(colNav).toContainText('1');

  await colNav.click();
  await expect(page).toHaveURL(/\/coleccion$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Mi colección' })).toBeVisible();
  await expect(page.getByRole('tab', { name: /Favoritas/ })).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByRole('heading', { name: 'Inicio', exact: true })).toHaveCount(1);

  await page.getByRole('button', { name: 'Quitar de favoritos' }).first().click();
  await expect(page.getByText('Todavía no guardaste favoritas')).toBeVisible();
  await expect(colNav).not.toContainText('1');

  await page.getByRole('navigation', { name: 'Navegación principal' }).getByRole('link', { name: 'Explorar' }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('heading', { name: 'Tendencias de la Semana' })).toBeVisible();
});

test('separa tráiler en idioma original y español latino sin usar español de España ni duplicar', async ({ page }) => {
  await page.route('https://api.themoviedb.org/3/search/movie?*', (route) =>
    route.fulfill({
      json: {
        results: [
          {
            id: 301,
            title: 'Película Inglesa',
            original_language: 'en',
            poster_path: '/en.jpg',
            vote_average: 8.1,
            release_date: '2024-03-01',
          },
          {
            id: 302,
            title: 'Película Argentina',
            original_language: 'es',
            poster_path: '/es.jpg',
            vote_average: 7.9,
            release_date: '2023-09-10',
          },
        ],
      },
    })
  );

  await page.route('https://api.themoviedb.org/3/movie/301?*', (route) =>
    route.fulfill({
      json: { id: 301, title: 'Película Inglesa', original_language: 'en', runtime: 130, genres: [] },
    })
  );
  let requestedVideoLanguages = '';
  await page.route('https://api.themoviedb.org/3/movie/301/videos?*', (route) => {
    requestedVideoLanguages = new URL(route.request().url()).searchParams.get('include_video_language') || '';
    return route.fulfill({
      json: {
        results: [
          { site: 'YouTube', type: 'Trailer', name: 'Tráiler ES', key: 'spain-key', iso_639_1: 'es', iso_3166_1: 'ES', official: true, published_at: '2024-05-01T00:00:00Z' },
          { site: 'YouTube', type: 'Trailer', name: 'Tráiler Oficial [Subtitulado]', key: 'latam-sub-key', iso_639_1: 'es', iso_3166_1: 'MX', official: true, published_at: '2024-06-01T00:00:00Z' },
          { site: 'YouTube', type: 'Trailer', name: 'Tráiler Oficial [Doblado]', key: 'latam-key', iso_639_1: 'es', iso_3166_1: 'MX', official: true, published_at: '2024-04-01T00:00:00Z' },
          { site: 'YouTube', type: 'Trailer', name: 'Official Trailer', key: 'orig-key', iso_639_1: 'en', iso_3166_1: 'US', official: true, published_at: '2024-04-01T00:00:00Z' },
        ],
      },
    });
  });
  await page.route('https://api.themoviedb.org/3/movie/301/credits?*', (route) =>
    route.fulfill({ json: { cast: [], crew: [] } })
  );
  await page.route('https://api.themoviedb.org/3/movie/301/external_ids?*', (route) =>
    route.fulfill({ json: {} })
  );

  await page.route('https://api.themoviedb.org/3/movie/302?*', (route) =>
    route.fulfill({
      json: { id: 302, title: 'Película Argentina', original_language: 'es', runtime: 112, genres: [] },
    })
  );
  await page.route('https://api.themoviedb.org/3/movie/302/videos?*', (route) =>
    route.fulfill({
      json: {
        results: [
          { site: 'YouTube', type: 'Trailer', key: 'ar-key', iso_639_1: 'es', iso_3166_1: 'AR', official: true },
        ],
      },
    })
  );
  await page.route('https://api.themoviedb.org/3/movie/302/credits?*', (route) =>
    route.fulfill({ json: { cast: [], crew: [] } })
  );
  await page.route('https://api.themoviedb.org/3/movie/302/external_ids?*', (route) =>
    route.fulfill({ json: {} })
  );

  const input = page.getByPlaceholder('Escribí una película');
  await input.fill('DobleIdioma');
  await input.press('Enter');

  await page.getByRole('button', { name: /Ver detalles de Película Inglesa/ }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('link', { name: 'Tráiler original' })).toHaveAttribute(
    'href',
    'https://www.youtube.com/watch?v=orig-key'
  );
  await expect(dialog.getByRole('link', { name: 'Tráiler español latino' })).toHaveAttribute(
    'href',
    'https://www.youtube.com/watch?v=latam-key'
  );
  expect(requestedVideoLanguages.split(',')).toContain('es-MX');
  await page.keyboard.press('Escape');

  await page.getByRole('button', { name: /Ver detalles de Película Argentina/ }).click();
  await expect(dialog.getByRole('link', { name: 'Tráiler original' })).toHaveAttribute(
    'href',
    'https://www.youtube.com/watch?v=ar-key'
  );
  await expect(dialog.getByRole('link', { name: 'Tráiler español latino' })).toHaveCount(0);
});

test('navega desde vista rápida a la ficha completa /pelicula/:id con Mesa de Tres Zonas y proveedores', async ({ page }) => {
  await page.route('https://api.themoviedb.org/3/movie/1?*', (route) =>
    route.fulfill({
      json: {
        id: 1,
        title: 'Duna: Parte Dos',
        original_language: 'en',
        tagline: 'Larga vida a los guerreros.',
        overview: 'Paul Atreides se une a Chani y a los Fremen.',
        vote_average: 8.2,
        vote_count: 5420,
        release_date: '2024-03-01',
        runtime: 166,
        poster_path: '/dune.jpg',
        genres: [{ id: 878, name: 'Ciencia ficción' }],
      },
    })
  );
  await page.route('https://api.themoviedb.org/3/movie/1/credits?*', (route) =>
    route.fulfill({
      json: {
        crew: [
          { name: 'Denis Villeneuve', job: 'Director' },
          { name: 'Jon Spaihts', job: 'Screenplay' },
        ],
        cast: [{ id: 11, name: 'Timothée Chalamet', character: 'Paul Atreides' }],
      },
    })
  );
  await page.route('https://api.themoviedb.org/3/movie/1/videos?*', (route) =>
    route.fulfill({
      json: {
        results: [
          { site: 'YouTube', type: 'Trailer', key: 'dune-en', iso_639_1: 'en', iso_3166_1: 'US', official: true },
          { site: 'YouTube', type: 'Trailer', key: 'dune-lat', iso_639_1: 'es', iso_3166_1: 'MX', official: true },
        ],
      },
    })
  );
  await page.route('https://api.themoviedb.org/3/movie/1/external_ids?*', (route) =>
    route.fulfill({ json: { imdb_id: 'tt15239678' } })
  );
  await page.route('https://api.themoviedb.org/3/movie/1/watch/providers?*', (route) =>
    route.fulfill({
      json: {
        results: {
          AR: {
            link: 'https://www.themoviedb.org/movie/1/watch?locale=AR',
            flatrate: [{ provider_id: 1899, provider_name: 'Max', logo_path: '/max.png' }],
            rent: [{ provider_id: 2, provider_name: 'Apple TV', logo_path: '/atv.png' }],
          },
          MX: {
            flatrate: [{ provider_id: 8, provider_name: 'Netflix', logo_path: '/nf.png' }],
          },
        },
      },
    })
  );
  await page.route('https://api.themoviedb.org/3/movie/1/recommendations?*', (route) =>
    route.fulfill({
      json: {
        results: [
          { id: 202, title: 'Arrival', poster_path: '/arr.jpg', vote_average: 7.9, release_date: '2016-11-11' },
        ],
      },
    })
  );

  await page.getByRole('button', { name: /Ver detalles de Inicio/ }).first().click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('link', { name: 'Ver ficha completa' }).click();

  await expect(page).toHaveURL(/\/pelicula\/1$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Duna: Parte Dos' })).toBeVisible();
  await expect(page.getByText('5.420')).toBeVisible();
  await expect(page.getByText('2 h 46 min')).toBeVisible();
  await expect(page.getByText('Denis Villeneuve')).toBeVisible();
  await expect(page.getByText('Timothée Chalamet')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Tráiler original' })).toHaveAttribute(
    'href',
    'https://www.youtube.com/watch?v=dune-en'
  );
  await expect(page.getByRole('link', { name: 'Tráiler español latino' })).toHaveAttribute(
    'href',
    'https://www.youtube.com/watch?v=dune-lat'
  );

  const watchPanel = page.getByRole('complementary', { name: 'Dónde verla' });
  await expect(watchPanel.getByText('Max')).toBeVisible();
  await expect(watchPanel.getByText('Apple TV')).toBeVisible();
  await expect(watchPanel.getByText('Datos de disponibilidad provistos por JustWatch vía TMDB.')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Recomendadas' })).toBeVisible();

  const regionSelect = watchPanel.getByLabel('País para disponibilidad');
  await regionSelect.selectOption('MX');
  await expect(watchPanel.getByText('Netflix')).toBeVisible();
  await expect(watchPanel.getByText('Max')).toHaveCount(0);
  expect(await page.evaluate(() => localStorage.getItem('cineRadarWatchRegion'))).toBe('MX');

  await regionSelect.selectOption('UY');
  await expect(watchPanel.getByText(/No encontramos opciones de streaming/)).toBeVisible();
});

test('Volver al catálogo conserva la búsqueda previa y los enlaces directos cargan solos', async ({ page }) => {
  await page.route('https://api.themoviedb.org/3/movie/1?*', (route) =>
    route.fulfill({
      json: {
        id: 1,
        title: 'Alien',
        original_language: 'en',
        overview: 'En el espacio nadie oye tu grito.',
        vote_average: 8.5,
        vote_count: 14000,
        release_date: '1979-05-25',
        runtime: 117,
        poster_path: '/alien.jpg',
        genres: [],
      },
    })
  );
  await page.route('https://api.themoviedb.org/3/movie/1/credits?*', (route) =>
    route.fulfill({ json: { cast: [], crew: [] } })
  );
  await page.route('https://api.themoviedb.org/3/movie/1/videos?*', (route) =>
    route.fulfill({ json: { results: [] } })
  );
  await page.route('https://api.themoviedb.org/3/movie/1/external_ids?*', (route) =>
    route.fulfill({ json: {} })
  );
  await page.route('https://api.themoviedb.org/3/movie/1/watch/providers?*', (route) =>
    route.fulfill({ json: { results: {} } })
  );
  await page.route('https://api.themoviedb.org/3/movie/1/recommendations?*', (route) =>
    route.fulfill({ json: { results: [] } })
  );

  const input = page.getByPlaceholder('Escribí una película');
  await input.fill('Alien');
  await input.press('Enter');
  await expect(page.getByRole('heading', { name: 'Resultados para "Alien"' })).toBeVisible();

  await page.getByRole('button', { name: /Ver detalles de Alien/ }).first().click();
  await page.getByRole('dialog').getByRole('link', { name: 'Ver ficha completa' }).click();
  await expect(page).toHaveURL(/\/pelicula\/1$/);

  await page.getByRole('button', { name: 'Volver al catálogo' }).click();
  await expect(page).toHaveURL(/\/\?q=Alien$/);
  await expect(page.getByRole('heading', { name: 'Resultados para "Alien"' })).toBeVisible();

  // Direct deep link load without prior in-app history.
  await page.goto(`${baseURL}/pelicula/1`);
  await expect(page.getByRole('heading', { level: 1, name: 'Alien' })).toBeVisible();
  await page.getByRole('button', { name: 'Volver al catálogo' }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('heading', { name: 'Tendencias de la Semana' })).toBeVisible();
});

test('navegar a una película recomendada y volver cancela la petición lenta sin mostrar error', async ({ page }) => {
  let releaseSlowSecond;
  const slowSecondGate = new Promise((resolve) => { releaseSlowSecond = resolve; });

  await page.route('https://api.themoviedb.org/3/movie/1?*', (route) =>
    route.fulfill({
      json: { id: 1, title: 'Primera Ficha', poster_path: '/p1.jpg', genres: [], runtime: 118 },
    })
  );
  await page.route('https://api.themoviedb.org/3/movie/1/credits?*', (route) =>
    route.fulfill({ json: { cast: [{ id: 1, name: 'Actor Primera' }], crew: [] } })
  );
  await page.route('https://api.themoviedb.org/3/movie/1/videos?*', (route) =>
    route.fulfill({ json: { results: [] } })
  );
  await page.route('https://api.themoviedb.org/3/movie/1/external_ids?*', (route) =>
    route.fulfill({ json: {} })
  );
  await page.route('https://api.themoviedb.org/3/movie/1/watch/providers?*', (route) =>
    route.fulfill({ json: { results: {} } })
  );
  await page.route('https://api.themoviedb.org/3/movie/1/recommendations?*', (route) =>
    route.fulfill({
      json: {
        results: [{ id: 202, title: 'Segunda Ficha', poster_path: '/p2.jpg', vote_average: 8.4 }],
      },
    })
  );

  await page.route('https://api.themoviedb.org/3/movie/202?*', async (route) => {
    await slowSecondGate;
    await route.fulfill({
      json: { id: 202, title: 'Segunda Ficha', poster_path: '/p2.jpg', genres: [] },
    });
  });
  await page.route('https://api.themoviedb.org/3/movie/202/credits?*', async (route) => {
    await slowSecondGate;
    await route.fulfill({ json: { cast: [{ id: 2, name: 'Actor Segunda' }], crew: [] } });
  });
  await page.route('https://api.themoviedb.org/3/movie/202/videos?*', (route) =>
    route.fulfill({ json: { results: [] } })
  );
  await page.route('https://api.themoviedb.org/3/movie/202/external_ids?*', (route) =>
    route.fulfill({ json: {} })
  );
  await page.route('https://api.themoviedb.org/3/movie/202/watch/providers?*', (route) =>
    route.fulfill({ json: { results: {} } })
  );
  await page.route('https://api.themoviedb.org/3/movie/202/recommendations?*', (route) =>
    route.fulfill({ json: { results: [] } })
  );

  await page.goto(`${baseURL}/pelicula/1`);
  await expect(page.getByRole('heading', { level: 1, name: 'Primera Ficha' })).toBeVisible();
  await page.getByRole('button', { name: /Ver detalles de Segunda Ficha/ }).click();
  await expect(page).toHaveURL(/\/pelicula\/202$/);

  await page.getByRole('button', { name: 'Volver al catálogo' }).click();
  await expect(page).toHaveURL(/\/pelicula\/1$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Primera Ficha' })).toBeVisible();
  await expect(page.getByText('Actor Primera')).toBeVisible();

  releaseSlowSecond();
  await delay(100);
  await expect(page.getByRole('heading', { level: 1, name: 'Primera Ficha' })).toBeVisible();
  await expect(page.getByText('Actor Segunda')).toHaveCount(0);
  await expect(page.locator('.detail-error-card')).toHaveCount(0);
});

test('migra favoritos heredados de cineRadarFavorites al esquema normalizado cineRadarCollection', async ({ page }) => {
  await page.evaluate(() => {
    localStorage.removeItem('cineRadarCollection');
    localStorage.setItem(
      'cineRadarFavorites',
      JSON.stringify([
        { id: 77, title: 'Película Migrada', poster_path: '/mig.jpg', vote_average: 8.3, release_date: '2021-05-01' },
      ])
    );
  });

  await page.reload();
  await expect(page.getByRole('heading', { name: 'Tendencias de la Semana' })).toBeVisible();

  await page.getByRole('navigation', { name: 'Navegación principal' }).getByRole('link', { name: /Mi colección/ }).click();
  await expect(page).toHaveURL(/\/coleccion$/);
  await expect(page.getByRole('tab', { name: /Favoritas/ })).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByRole('heading', { name: 'Película Migrada', exact: true })).toBeVisible();

  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('cineRadarCollection')));
  expect(stored.version).toBe(1);
  expect(stored.moviesById['77'].title).toBe('Película Migrada');
  expect(stored.entriesById['77'].favorite).toBe(true);
});

test('puntuar de 1 a 10 marca la película como Vista, la quita de Quiero ver y persiste al recargar', async ({ page }) => {
  await page.route('https://api.themoviedb.org/3/movie/1?*', (route) =>
    route.fulfill({ json: { id: 1, title: 'Inicio', runtime: 110, genres: [] } })
  );
  await page.route('https://api.themoviedb.org/3/movie/1/credits?*', (route) =>
    route.fulfill({ json: { cast: [], crew: [] } })
  );
  await page.route('https://api.themoviedb.org/3/movie/1/videos?*', (route) =>
    route.fulfill({ json: { results: [] } })
  );
  await page.route('https://api.themoviedb.org/3/movie/1/external_ids?*', (route) =>
    route.fulfill({ json: {} })
  );

  await page.getByRole('button', { name: /Ver detalles de Inicio/ }).first().click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: 'Quiero ver' }).click();
  await expect(dialog.getByRole('button', { name: 'Quiero ver' })).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('Escape');

  await page.getByRole('navigation', { name: 'Navegación principal' }).getByRole('link', { name: /Mi colección/ }).click();
  await expect(page).toHaveURL(/\/coleccion$/);
  await expect(page.getByRole('tab', { name: /Quiero ver/ })).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByRole('heading', { name: 'Inicio', exact: true })).toBeVisible();

  await page.getByRole('button', { name: /Ver detalles de Inicio/ }).first().click();
  const slider = dialog.getByLabel('Mi puntuación');
  await slider.fill('9');
  await expect(dialog.getByRole('button', { name: 'Quiero ver' })).toHaveAttribute('aria-pressed', 'false');
  await expect(dialog.getByRole('button', { name: 'Vista', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(dialog.getByText('9 / 10')).toBeVisible();
  await page.keyboard.press('Escape');

  await expect(page.getByText('Todavía no agregaste películas para ver')).toBeVisible();
  await page.getByRole('tab', { name: /Vistas/ }).click();
  await expect(page.getByText('Mi nota 9/10')).toBeVisible();
  await expect(page.getByText(/Promedio personal:/)).toBeVisible();

  await page.reload();
  await expect(page).toHaveURL(/\/coleccion$/);
  await expect(page.getByRole('tab', { name: /Vistas/ })).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByText('Mi nota 9/10')).toBeVisible();

  // Moving back to Quiero ver clears the personal rating.
  await page.getByRole('button', { name: /Ver detalles de Inicio/ }).first().click();
  await dialog.getByRole('button', { name: 'Quiero ver' }).click();
  await expect(dialog.getByText('Sin nota')).toBeVisible();
});

test('crea listas personalizadas, valida duplicados, asigna películas desde la ficha y permite eliminarlas', async ({ page }) => {
  await page.route('https://api.themoviedb.org/3/movie/1?*', (route) =>
    route.fulfill({ json: { id: 1, title: 'Duna', runtime: 155, genres: [], vote_average: 8.1, vote_count: 3000, release_date: '2021-10-22', poster_path: '/duna.jpg' } })
  );
  await page.route('https://api.themoviedb.org/3/movie/1/credits?*', (route) =>
    route.fulfill({ json: { cast: [], crew: [] } })
  );
  await page.route('https://api.themoviedb.org/3/movie/1/videos?*', (route) =>
    route.fulfill({ json: { results: [] } })
  );
  await page.route('https://api.themoviedb.org/3/movie/1/external_ids?*', (route) =>
    route.fulfill({ json: {} })
  );
  await page.route('https://api.themoviedb.org/3/movie/1/watch/providers?*', (route) =>
    route.fulfill({ json: { results: {} } })
  );
  await page.route('https://api.themoviedb.org/3/movie/1/recommendations?*', (route) =>
    route.fulfill({ json: { results: [] } })
  );

  await page.getByRole('navigation', { name: 'Navegación principal' }).getByRole('link', { name: /Mi colección/ }).click();
  const rail = page.getByRole('complementary', { name: 'Mis listas' });
  const input = rail.getByLabel('Nombre de la nueva lista');
  await input.fill('Para rever');
  await rail.getByRole('button', { name: 'Crear' }).click();
  await expect(page.getByRole('heading', { level: 2, name: 'Para rever', exact: true })).toBeVisible();

  await input.fill('para rever');
  await rail.getByRole('button', { name: 'Crear' }).click();
  await expect(rail.getByRole('alert')).toHaveText('Ya existe una lista con ese nombre.');

  await page.goto(`${baseURL}/pelicula/1`);
  await expect(page.getByRole('heading', { level: 1, name: 'Duna' })).toBeVisible();
  await page.getByRole('button', { name: 'Para rever' }).click();
  await expect(page.getByRole('button', { name: 'Para rever' })).toHaveAttribute('aria-pressed', 'true');

  await page.getByRole('navigation', { name: 'Navegación principal' }).getByRole('link', { name: /Mi colección/ }).click();
  await page.getByRole('complementary', { name: 'Mis listas' }).locator('.collection-list-btn').filter({ hasText: 'Para rever' }).click();
  await expect(page.getByRole('heading', { name: 'Duna', exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'Eliminar lista Para rever' }).click();
  await expect(page.getByText('Todavía no creaste listas personalizadas.')).toBeVisible();
});

test('las pestañas de Mi colección responden a flechas del teclado y Home/End', async ({ page }) => {
  await page.getByRole('navigation', { name: 'Navegación principal' }).getByRole('link', { name: /Mi colección/ }).click();
  const favTab = page.getByRole('tab', { name: /Favoritas/ });
  const watchTab = page.getByRole('tab', { name: /Quiero ver/ });
  const watchedTab = page.getByRole('tab', { name: /Vistas/ });

  await watchTab.click();
  await expect(watchTab).toHaveAttribute('aria-selected', 'true');
  await watchTab.press('ArrowRight');
  await expect(watchedTab).toHaveAttribute('aria-selected', 'true');
  await expect(watchedTab).toBeFocused();
  await watchedTab.press('ArrowRight');
  await expect(favTab).toHaveAttribute('aria-selected', 'true');
  await favTab.press('Home');
  await expect(watchTab).toHaveAttribute('aria-selected', 'true');
  await watchTab.press('End');
  await expect(favTab).toHaveAttribute('aria-selected', 'true');
});

test('el enlace directo a /coleccion carga directo, resiste recarga y soporta Atrás/Adelante', async ({ page }) => {
  await page.goto(`${baseURL}/coleccion`);
  await expect(page).toHaveURL(/\/coleccion$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Mi colección' })).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Navegación principal' }).getByRole('link', { name: /Mi colección/ })).toHaveAttribute('aria-current', 'page');

  await page.reload();
  await expect(page).toHaveURL(/\/coleccion$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Mi colección' })).toBeVisible();

  await page.getByRole('navigation', { name: 'Navegación principal' }).getByRole('link', { name: 'Explorar' }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('heading', { name: 'Tendencias de la Semana' })).toBeVisible();

  await page.goBack();
  await expect(page).toHaveURL(/\/coleccion$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Mi colección' })).toBeVisible();

  await page.goForward();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('heading', { name: 'Tendencias de la Semana' })).toBeVisible();
});

test('los query params de búsqueda y filtros restauran resultados al entrar por enlace directo', async ({ page }) => {
  await page.route('**/3/search/movie?*', (route) =>
    route.fulfill({
      json: {
        results: [
          { id: 10, title: 'Zeta Alien', poster_path: '/z.jpg', vote_average: 8.1, release_date: '2024-03-01' },
          { id: 11, title: 'Alfa Alien', poster_path: '/a.jpg', vote_average: 7.5, release_date: '2024-05-01' },
          { id: 12, title: 'Vieja Alien', poster_path: '/v.jpg', vote_average: 9.0, release_date: '2021-01-01' },
        ],
      },
    })
  );
  await page.route('**/3/discover/movie?*', (route) => {
    const genre = new URL(route.request().url()).searchParams.get('with_genres');
    return route.fulfill({
      json: {
        results: genre === '878'
          ? [{ id: 20, title: 'Dune DeepLink', poster_path: '/d.jpg', vote_average: 8.4, release_date: '2024-03-01' }]
          : [{ id: 1, title: 'Inicio', poster_path: '/poster.jpg', vote_average: 8, release_date: '2024-01-01' }],
      },
    });
  });

  await page.goto(`${baseURL}/?q=Alien&year=2024&sort=title.asc`);
  await expect(page.getByPlaceholder('Escribí una película')).toHaveValue('Alien');
  await expect(page.getByRole('heading', { name: 'Resultados para "Alien"' })).toBeVisible();
  await expect(page.getByRole('heading', { name: /^(Zeta|Alfa|Vieja) Alien$/ })).toHaveText(['Alfa Alien', 'Zeta Alien']);

  await page.getByRole('button', { name: 'Mostrar Filtros' }).click();
  await expect(filter(page, 'Año:')).toHaveValue('2024');
  await expect(filter(page, 'Ordenar por:')).toHaveValue('title.asc');

  await page.goto(`${baseURL}/?genre=878`);
  await expect(page.getByRole('heading', { name: 'Catálogo filtrado' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Dune DeepLink', exact: true })).toBeVisible();
});

test('las rutas de película inválidas y rutas desconocidas redirigen a la portada', async ({ page }) => {
  await page.goto(`${baseURL}/pelicula/abc`);
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('heading', { name: 'Tendencias de la Semana' })).toBeVisible();

  await page.goto(`${baseURL}/no-existe`);
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('heading', { name: 'Tendencias de la Semana' })).toBeVisible();
});

test('auto-guarda notas personales tras pausar 400 ms sin perder cambios al recargar', async ({ page }) => {
  await page.route('https://api.themoviedb.org/3/movie/1?*', (route) =>
    route.fulfill({ json: { id: 1, title: 'Inicio', runtime: 110, genres: [] } })
  );
  await page.route('https://api.themoviedb.org/3/movie/1/credits?*', (route) =>
    route.fulfill({ json: { cast: [], crew: [] } })
  );
  await page.route('https://api.themoviedb.org/3/movie/1/videos?*', (route) =>
    route.fulfill({ json: { results: [] } })
  );
  await page.route('https://api.themoviedb.org/3/movie/1/external_ids?*', (route) =>
    route.fulfill({ json: {} })
  );

  await page.getByRole('button', { name: /Ver detalles de Inicio/ }).first().click();
  const dialog = page.getByRole('dialog');
  await dialog.locator('summary').filter({ hasText: 'Nota personal' }).click();
  const noteInput = dialog.getByLabel('Mi nota');

  await noteInput.fill('Borrador inicial');
  await page.clock.runFor(399);
  let stored = await page.evaluate(() => JSON.parse(localStorage.getItem('cineRadarCollection')));
  expect(stored?.entriesById?.['1']?.note || '').toBe('');

  await noteInput.fill('Fotografía increíble para rever');
  await page.clock.runFor(399);
  stored = await page.evaluate(() => JSON.parse(localStorage.getItem('cineRadarCollection')));
  expect(stored?.entriesById?.['1']?.note || '').toBe('');

  await page.clock.runFor(1);
  stored = await page.evaluate(() => JSON.parse(localStorage.getItem('cineRadarCollection')));
  expect(stored.entriesById['1'].note).toBe('Fotografía increíble para rever');
  await expect(dialog.getByRole('status')).toHaveText('Guardada');

  await page.reload();
  await page.getByRole('button', { name: /Ver detalles de Inicio/ }).first().click();
  await expect(dialog.locator('summary').filter({ hasText: 'Nota personal · Guardada' })).toBeVisible();
  await dialog.locator('summary').filter({ hasText: 'Nota personal' }).click();
  await expect(dialog.getByLabel('Mi nota')).toHaveValue('Fotografía increíble para rever');
});

test('exporta respaldo JSON e importa en modo Fusionar (sin duplicar listas ni borrar notas) y Reemplazar', async ({ page }) => {
  await page.evaluate(() => {
    localStorage.setItem(
      'cineRadarCollection',
      JSON.stringify({
        version: 1,
        moviesById: {
          '1': { id: 1, title: 'Duna', poster_path: '/d1.jpg', vote_average: 8.4, release_date: '2021-10-22' },
        },
        entriesById: {
          '1': { favorite: true, status: 'watched', rating: 9, note: 'Obra maestra', updatedAt: 2000 },
        },
        lists: {
          'para-rever-1': { id: 'para-rever-1', name: 'Para rever', movieIds: [1], createdAt: 100 },
        },
      })
    );
  });

  await page.goto(`${baseURL}/coleccion`);
  const rail = page.getByRole('complementary', { name: 'Mis listas' });

  const downloadPromise = page.waitForEvent('download');
  await rail.getByRole('button', { name: 'Exportar JSON' }).click();
  const download = await downloadPromise;
  const exported = JSON.parse(await readFile(await download.path(), 'utf8'));
  expect(exported.app).toBe('CineRadar');
  expect(exported.collection.version).toBe(1);
  expect(exported.collection.entriesById['1'].note).toBe('Obra maestra');
  expect(exported.collection.entriesById['1'].rating).toBe(9);
  expect(Object.values(exported.collection.lists)[0].name).toBe('Para rever');

  const mergePayload = {
    app: 'CineRadar',
    collection: {
      version: 1,
      moviesById: {
        '1': { id: 1, title: 'Duna', poster_path: '/d1.jpg', vote_average: 8.4, release_date: '2021-10-22' },
        '88': { id: 88, title: 'Arrival', poster_path: '/arr.jpg', vote_average: 8.0, release_date: '2016-11-11' },
      },
      entriesById: {
        '1': { favorite: false, status: 'watched', rating: 7, note: '', updatedAt: 1000 },
        '88': { favorite: true, status: 'watchlist', rating: null, note: 'Pendiente', updatedAt: 3000 },
      },
      lists: {
        'dup-list': { id: 'dup-list', name: 'para rever', movieIds: [88], createdAt: 200 },
      },
    },
  };

  const fileInput = rail.getByLabel('Importar archivo de respaldo JSON');
  await fileInput.setInputFiles({
    name: 'merge.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(mergePayload), 'utf8'),
  });

  await expect(rail.getByRole('status')).toHaveText('Respaldo fusionado: 2 películas y 1 lista.');
  let stored = await page.evaluate(() => JSON.parse(localStorage.getItem('cineRadarCollection')));
  expect(stored.entriesById['1'].note).toBe('Obra maestra');
  expect(stored.entriesById['1'].rating).toBe(9);
  expect(stored.entriesById['88'].note).toBe('Pendiente');
  expect(Object.keys(stored.lists)).toHaveLength(1);
  expect(Object.values(stored.lists)[0].movieIds).toEqual([1, 88]);

  await rail.getByLabel('Modo de importación').selectOption('replace');
  await expect(rail.getByText('Reemplazar sobrescribe tu colección actual en este navegador.')).toBeVisible();

  const replacePayload = {
    version: 1,
    moviesById: {
      '99': { id: 99, title: 'Solaris', poster_path: '/sol.jpg', vote_average: 8.1, release_date: '1972-03-20' },
    },
    entriesById: {
      '99': { favorite: true, status: 'watched', rating: 10, note: 'Clásico', updatedAt: 4000 },
    },
    lists: {},
  };

  await fileInput.setInputFiles({
    name: 'replace.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(replacePayload), 'utf8'),
  });

  await expect(rail.getByRole('status')).toHaveText('Respaldo restaurado: 1 película y 0 listas.');
  stored = await page.evaluate(() => JSON.parse(localStorage.getItem('cineRadarCollection')));
  expect(Object.keys(stored.moviesById)).toEqual(['99']);
  expect(stored.entriesById['99'].note).toBe('Clásico');
});

test('importar JSON corrupto o con versión inválida muestra error y conserva la colección', async ({ page }) => {
  await page.evaluate(() => {
    localStorage.setItem(
      'cineRadarCollection',
      JSON.stringify({
        version: 1,
        moviesById: {
          '1': { id: 1, title: 'Intacta', poster_path: '/i.jpg', vote_average: 8.0, release_date: '2024-01-01' },
        },
        entriesById: {
          '1': { favorite: true, status: null, rating: null, note: 'No borrar', updatedAt: 100 },
        },
        lists: {},
      })
    );
  });

  await page.goto(`${baseURL}/coleccion`);
  const rail = page.getByRole('complementary', { name: 'Mis listas' });
  const fileInput = rail.getByLabel('Importar archivo de respaldo JSON');

  await fileInput.setInputFiles({
    name: 'bad.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{ roto', 'utf8'),
  });
  await expect(rail.getByRole('alert')).toHaveText('El archivo no contiene un JSON válido.');

  await fileInput.setInputFiles({
    name: 'wrong-version.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify({ version: 99, moviesById: {} }), 'utf8'),
  });
  await expect(rail.getByRole('alert')).toHaveText(
    'El archivo no tiene un formato de respaldo de CineRadar válido.'
  );

  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('cineRadarCollection')));
  expect(stored.entriesById['1'].note).toBe('No borrar');
});
