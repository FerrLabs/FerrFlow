import { readFile } from 'node:fs/promises';
import { relative } from 'node:path';
import { walk } from './i18n-ids.mjs';

const OPENING_TAG = /<[A-Za-z][^<>]*/g;
const I18N_ATTRIBUTE = /\s(i18n(?:-[\w.-]+)?)(?=[\s=/]|$)/g;

export function templateI18nAttributes(text) {
  return [...text.matchAll(OPENING_TAG)].flatMap((tag) =>
    [...tag[0].matchAll(I18N_ATTRIBUTE)].map((match) => ({
      attribute: match[1],
      line: text.slice(0, tag.index + match.index + match[0].length).split('\n').length,
    })),
  );
}

export async function findTemplateI18nAttributes(srcDir) {
  const found = [];
  for (const file of await walk(srcDir)) {
    for (const { attribute, line } of templateI18nAttributes(await readFile(file, 'utf8'))) {
      found.push(`${relative(srcDir, file)}:${line} ${attribute}`);
    }
  }
  return found.sort((a, b) => a.localeCompare(b));
}
