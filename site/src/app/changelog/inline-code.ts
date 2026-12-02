export interface InlineSegment {
  readonly text: string;
  readonly code: boolean;
}

const CODE_SPAN = /`([^`]+)`/g;

export function splitInlineCode(text: string): InlineSegment[] {
  const segments: InlineSegment[] = [];
  let cursor = 0;
  for (const match of text.matchAll(CODE_SPAN)) {
    if (match.index > cursor) segments.push({ text: text.slice(cursor, match.index), code: false });
    segments.push({ text: match[1], code: true });
    cursor = match.index + match[0].length;
  }
  if (cursor < text.length) segments.push({ text: text.slice(cursor), code: false });
  return segments;
}

export function stripInlineCode(text: string): string {
  return text.replace(CODE_SPAN, '$1');
}
