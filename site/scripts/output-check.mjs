import { readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { prerenderedPaths, SITE } from './sitemap.mjs';

const IGNORED_BLOCKS = /<!--[\s\S]*?-->|<(script|style)\b[\s\S]*?<\/\1>/g;
const ATTRIBUTE_NAME = /[^\s"'=<>/]+/.source;
const ATTRIBUTE_VALUE = /"[^"]*"|'[^']*'|[^\s"'>]+/.source;
const ASSIGNMENT = String.raw`\s*=\s*`;
const TAG = new RegExp(
  String.raw`<([a-zA-Z][\w-]*)((?:\s+${ATTRIBUTE_NAME}(?:${ASSIGNMENT}(?:${ATTRIBUTE_VALUE}))?)*)\s*\/?>`,
  'g',
);
const ATTRIBUTE = new RegExp(`(${ATTRIBUTE_NAME})(?:${ASSIGNMENT}(${ATTRIBUTE_VALUE}))?`, 'g');
const QUOTED = /^(["'])(.*)\1$/s;
const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'" };

const decodeEntities = (value) =>
  value.replace(/&(amp|lt|gt|quot|#39);/g, (_, name) => ENTITIES[name]);

export function readPage(html) {
  const links = [];
  const anchors = new Set();
  let hasOgTitle = false;
  const landmarks = { h1: 0, main: 0 };
  for (const [, tag, rawAttributes] of html.replace(IGNORED_BLOCKS, '').matchAll(TAG)) {
    const attributes = new Map(
      [...rawAttributes.matchAll(ATTRIBUTE)].map(([, name, value = '']) => [
        name.toLowerCase(),
        decodeEntities(value.replace(QUOTED, '$2')),
      ]),
    );
    const name = tag.toLowerCase();
    if (Object.hasOwn(landmarks, name)) landmarks[name] += 1;
    if (attributes.has('id')) anchors.add(attributes.get('id'));
    if (name === 'a' && attributes.has('name')) anchors.add(attributes.get('name'));
    if (name === 'a' && attributes.has('href')) {
      links.push({ href: attributes.get('href'), hreflang: attributes.get('hreflang') });
    }
    if (name === 'meta' && attributes.get('property') === 'og:title') {
      hasOgTitle = Boolean(attributes.get('content'));
    }
  }
  return { links, anchors, hasOgTitle, landmarks };
}

const isFile = (path) => statSync(path, { throwIfNoEntry: false })?.isFile() ?? false;

const NOT_FOUND_PAGE = /^\/(fr\/)?404\/$/;

function decode(value) {
  try {
    return decodeURIComponent(value);
  } catch {
    return undefined;
  }
}

const asDirectory = (path) => (path.endsWith('/') ? path : `${path}/`);

export function checkOutput(outDir) {
  const paths = prerenderedPaths(outDir);
  const pages = new Map(
    paths.map((path) => [path, readPage(readFileSync(join(outDir, path, 'index.html'), 'utf8'))]),
  );

  function linkProblem(from, { href, hreflang }) {
    const url = new URL(href, `${SITE}${from}`);
    if (url.origin !== SITE) return undefined;
    const pathname = decode(url.pathname);
    const anchor = decode(url.hash.slice(1));
    if (pathname === undefined || anchor === undefined) return `malformed link ${href}`;
    const target = pages.get(asDirectory(pathname));
    if (!target) {
      return isFile(join(outDir, pathname)) ? undefined : `broken link ${href}`;
    }
    if (anchor && !target.anchors.has(anchor)) return `broken anchor ${href}`;
    const french = `/fr${asDirectory(pathname)}`;
    if (from.startsWith('/fr/') && !hreflang && !pathname.startsWith('/fr/') && pages.has(french)) {
      return `link ${href} ignores the French page ${french}`;
    }
    return undefined;
  }

  return paths.sort().flatMap((path) => {
    const { links, hasOgTitle, landmarks } = pages.get(path);
    const problems = [
      ...(path.startsWith('/en/') ? ['the default locale must not be prerendered under /en/'] : []),
      ...(hasOgTitle || NOT_FOUND_PAGE.test(path) ? [] : ['missing og:title']),
      ...Object.entries(landmarks)
        .filter(([, count]) => count !== 1)
        .map(([tag, count]) => `${count} <${tag}> elements instead of 1`),
      ...new Set(links.map((link) => linkProblem(path, link)).filter(Boolean)),
    ];
    return problems.map((problem) => ({ path, problem }));
  });
}
