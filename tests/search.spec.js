import { test, expect } from '@playwright/test';
import { createServer } from 'vite';
import react from '@vitejs/plugin-react-swc';
import { mkdtemp, rm } from 'node:fs/promises';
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
  await page.goto(baseURL);
  await expect(page.getByRole('heading', { name: '🔥 Tendencias de la Semana' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Inicio', exact: true }).first()).toBeVisible();
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 60000));
});

test('espera 300 ms desde el último cambio y busca solo el título final', async ({ page }) => {
  const queries = [];
  page.on('request', (request) => {
    const url = new URL(request.url());
    if (url.pathname === '/3/search/movie') queries.push(url.searchParams.get('query'));
  });
  const input = page.getByPlaceholder('Escribí una pelicula');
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
  const input = page.getByPlaceholder('Escribí una pelicula');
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
      const input = page.getByPlaceholder('Escribí una pelicula');
      const started = page.waitForRequest((request) => new URL(request.url()).searchParams.get('query') === 'Bat');
      await input.fill('Bat');
      await input.press('Enter');
      await started;
      await input.fill(action === 'editar' ? 'Batman' : '');
      if (action === 'borrar') {
        await expect(page.getByRole('heading', { name: '🔥 Tendencias de la Semana' })).toBeVisible();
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
    const input = page.getByPlaceholder('Escribí una pelicula');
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
  const input = page.getByPlaceholder('Escribí una pelicula');
  await input.fill('Alien');
  await input.press('Enter');
  await expect(page.getByRole('heading', { name: 'Alien', exact: true })).toBeVisible();
  expect(requests).toHaveLength(1);
  await input.fill('   ');
  await page.clock.runFor(300);
  await expect(page.getByRole('heading', { name: '🔥 Tendencias de la Semana' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Inicio', exact: true }).first()).toBeVisible();
  expect(requests).toHaveLength(1);
});

test('enviar explícitamente sin título conserva la consulta de descubrimiento', async ({ page }) => {
  const paths = [];
  page.on('request', (request) => {
    const url = new URL(request.url());
    if (url.hostname === 'api.themoviedb.org') paths.push(url.pathname);
  });
  await page.getByPlaceholder('Escribí una pelicula').press('Enter');
  await expect.poll(() => paths).toEqual(['/3/discover/movie']);
  await expect(page.getByRole('button', { name: '🏠 Volver al Inicio' })).toBeVisible();
});

test('limpiar filtros no vuelve a buscar el título anterior después de editarlo', async ({ page }) => {
  const queries = [];
  page.on('request', (request) => {
    const url = new URL(request.url());
    if (url.pathname === '/3/search/movie') queries.push(url.searchParams.get('query'));
  });
  const input = page.getByPlaceholder('Escribí una pelicula');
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
  const input = page.getByPlaceholder('Escribí una pelicula');
  await input.fill('Alien');
  await input.press('Enter');
  await expect(page.getByRole('heading', { name: 'Alien', exact: true })).toBeVisible();
  await year.selectOption('2023');
  await input.press('Enter');
  await expect(page.getByRole('heading', { name: 'Alien', exact: true })).toHaveCount(0);
});
