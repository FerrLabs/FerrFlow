export const isLocalizedRoute = (path) => path.startsWith('/fr/');

const LOCALIZE_WARNING = /@analogjs\/router|\$localize|@angular\/localize|No translation found/;

export const isLocalizeWarning = (message) => LOCALIZE_WARNING.test(message);

export function watchHeading() {
  let seen = false;
  new MutationObserver(() => {
    const present = document.querySelector('h1') !== null;
    if (seen && !present) window.headingRemoved = true;
    seen ||= present;
  }).observe(document, { subtree: true, childList: true });
}

export function hydrationFailures({ prerendered, hydrated, errors, headingRemoved = false }) {
  const changed = ['title', 'h1']
    .filter((key) => JSON.stringify(prerendered[key]) !== JSON.stringify(hydrated[key]))
    .map(
      (key) =>
        `${key} changed from ${JSON.stringify(prerendered[key])} to ${JSON.stringify(hydrated[key])}`,
    );
  const removed = headingRemoved ? ['h1 was removed from the page during hydration'] : [];
  return [...removed, ...changed, ...errors];
}
