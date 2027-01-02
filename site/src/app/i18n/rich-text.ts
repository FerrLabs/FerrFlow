const TAGS = ['strong', 'code', 'em', 'a'] as const;

export type RichTag = (typeof TAGS)[number];

export interface RichSegment {
  readonly text: string;
  readonly tag?: RichTag;
}

export const STRONG = '<strong>';
export const END_STRONG = '</strong>';
export const CODE = '<code>';
export const END_CODE = '</code>';
export const EM = '<em>';
export const END_EM = '</em>';
export const LINK = '<a>';
export const END_LINK = '</a>';

const TAGGED = new RegExp(`<(${TAGS.join('|')})>(.*?)</\\1>`, 'gs');

export function richText(message: string): RichSegment[] {
  const segments: RichSegment[] = [];
  let cursor = 0;
  for (const match of message.matchAll(TAGGED)) {
    if (match.index > cursor) segments.push({ text: message.slice(cursor, match.index) });
    segments.push({ text: match[2], tag: match[1] as RichTag });
    cursor = match.index + match[0].length;
  }
  if (cursor < message.length) segments.push({ text: message.slice(cursor) });
  return segments;
}
