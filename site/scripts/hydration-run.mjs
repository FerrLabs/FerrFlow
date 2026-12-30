import { hydrationFailures, isLocalizeWarning, watchHeading } from './hydration.mjs';

export const NOT_FOUND_PAGE = '/fr/404/';
export const UNKNOWN_DOCS = new Set(['/fr/docs/nope-xyz/', '/fr/v4/docs/nope-xyz/']);
export const KNOWN_DOCS_PAGE = '/fr/docs/introduction/';

const snapshot = () => ({
  title: document.title,
  h1: [...document.querySelectorAll('h1')].map((heading) => heading.textContent.trim()),
});

function collectErrors(page) {
  const errors = [];
  page.on('pageerror', (error) => errors.push(`page error: ${error.message}`));
  page.on('console', (message) => {
    if (isLocalizeWarning(message.text())) errors.push(`console: ${message.text()}`);
  });
  return errors;
}

export async function runHydrationChecks({ browser, origin, routes, notFoundBody, workers }) {
  async function newContext(options) {
    const context = await browser.newContext(options);
    await context.route(
      (url) => url.origin !== origin,
      (route) => route.abort(),
    );
    await context.route(
      (url) => url.origin === origin && UNKNOWN_DOCS.has(url.pathname),
      (route) => route.fulfill({ status: 404, contentType: 'text/html', body: notFoundBody }),
    );
    return context;
  }

  async function openContexts() {
    return {
      staticContext: await newContext({ javaScriptEnabled: false }),
      liveContext: await newContext(),
    };
  }

  async function openHydrated(page, path) {
    await page.addInitScript(watchHeading);
    await page.goto(origin + path, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => !document.querySelector('[ngh]'));
  }

  async function withPages({ staticContext, liveContext }, check) {
    const staticPage = await staticContext.newPage();
    const livePage = await liveContext.newPage();
    const errors = collectErrors(livePage);
    try {
      return await check(staticPage, livePage, errors);
    } catch (error) {
      return [...errors, error.message];
    } finally {
      await Promise.all([staticPage.close(), livePage.close()]);
    }
  }

  const checkRoute = (path, contexts) =>
    withPages(contexts, async (staticPage, livePage, errors) => {
      await staticPage.goto(origin + path);
      const prerendered = await staticPage.evaluate(snapshot);
      await openHydrated(livePage, path);
      const hydrated = await livePage.evaluate(snapshot);
      const headingRemoved = await livePage.evaluate(() => window.headingRemoved === true);
      return hydrationFailures({ prerendered, hydrated, errors, headingRemoved });
    });

  const checkClientNavigation = (path, contexts) =>
    withPages(contexts, async (staticPage, livePage, errors) => {
      await staticPage.goto(origin + NOT_FOUND_PAGE);
      const prerendered = await staticPage.evaluate(snapshot);
      await openHydrated(livePage, KNOWN_DOCS_PAGE);
      const knownTitle = await livePage.title();
      await livePage.evaluate((target) => {
        history.pushState(null, '', target);
        dispatchEvent(new PopStateEvent('popstate'));
      }, path);
      await livePage.waitForFunction((title) => document.title !== title, knownTitle);
      await livePage.waitForLoadState('networkidle');
      const hydrated = await livePage.evaluate(snapshot);
      return hydrationFailures({ prerendered, hydrated, errors });
    });

  const queue = [...routes, ...UNKNOWN_DOCS];
  const failures = [];
  const record = (path, found) => {
    if (found.length) failures.push({ path, found });
  };

  async function worker() {
    const contexts = await openContexts();
    const drain = async () => {
      const path = queue.shift();
      if (!path) return;
      record(path, await checkRoute(path, contexts));
      await drain();
    };
    await drain();
  }

  await Promise.all(Array.from({ length: workers }, worker));
  const contexts = await openContexts();
  await Promise.all(
    [...UNKNOWN_DOCS].map(async (path) =>
      record(`${KNOWN_DOCS_PAGE} -> ${path}`, await checkClientNavigation(path, contexts)),
    ),
  );

  return {
    checks: routes.length + UNKNOWN_DOCS.size * 2,
    failures: failures.toSorted((a, b) => a.path.localeCompare(b.path)),
  };
}
