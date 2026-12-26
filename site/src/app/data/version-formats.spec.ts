import { strict as assert } from 'node:assert';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { VERSION_FILES, VERSION_FORMAT_COUNT, VERSION_FORMATS } from './version-formats.ts';

const read = (path: string): string => readFileSync(new URL(path, import.meta.url), 'utf8');

function schemaFormats(node: unknown): string[] | undefined {
  if (typeof node !== 'object' || node === null) return undefined;
  const record = node as Record<string, unknown>;
  const versionedFile = record['properties'] as Record<string, { enum?: string[] }> | undefined;
  if (versionedFile?.['path'] && versionedFile['format']?.enum) return versionedFile['format'].enum;
  for (const child of Object.values(record)) {
    const found = schemaFormats(child);
    if (found) return found;
  }
  return undefined;
}

describe('VERSION_FORMATS', () => {
  it('lists exactly the formats the CLI config schema accepts', () => {
    const accepted = schemaFormats(JSON.parse(read('../../../../core/schema/ferrflow.json')));
    assert.ok(accepted, 'versioned file format enum not found in schema/ferrflow.json');
    assert.deepEqual(VERSION_FORMATS.map((format) => format.id).sort(), [...accepted].sort());
  });

  it('names at least one file per format and no file twice in the displayed list', () => {
    for (const format of VERSION_FORMATS) assert.ok(format.files.length > 0, format.id);
    assert.equal(new Set(VERSION_FILES).size, VERSION_FILES.length);
  });
});

describe('static copy', () => {
  const stated = (text: string): number[] =>
    [...text.matchAll(/(\d+)\+? (?:version )?file formats/g)].map((match) => Number(match[1]));

  for (const path of ['../../../index.html', '../../../public/manifest.json']) {
    it(`${path} states the format count from the data`, () => {
      const counts = stated(read(path));
      assert.ok(counts.length > 0, 'no format count found');
      assert.deepEqual([...new Set(counts)], [VERSION_FORMAT_COUNT]);
    });
  }

  it('fr.json takes the count from a placeholder instead of a number', () => {
    const fr: Record<string, string> = JSON.parse(read('../../i18n/fr.json'));
    const hardcoded = Object.entries(fr)
      .filter(([, value]) => /\d+\+? formats/.test(value))
      .map(([key]) => key);
    assert.deepEqual(hardcoded, []);
  });
});
