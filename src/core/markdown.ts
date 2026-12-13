// A deliberately small Markdown subset for unit guidebooks: "## " headings,
// "- " bullets, paragraphs, **bold** and *italic*. Anything else is text.

export type Span = { text: string; bold: boolean; italic: boolean };
export type Block = { type: 'heading' | 'bullet' | 'paragraph'; spans: Span[] };

function parseSpans(line: string): Span[] {
  const spans: Span[] = [];
  const pattern = /\*\*(.+?)\*\*|\*(.+?)\*/g;
  let last = 0;
  for (const match of line.matchAll(pattern)) {
    const at = match.index ?? 0;
    if (at > last) spans.push({ text: line.slice(last, at), bold: false, italic: false });
    if (match[1] !== undefined) spans.push({ text: match[1], bold: true, italic: false });
    else spans.push({ text: match[2]!, bold: false, italic: true });
    last = at + match[0].length;
  }
  if (last < line.length) spans.push({ text: line.slice(last), bold: false, italic: false });
  return spans;
}

export function parseSimpleMarkdown(source: string): Block[] {
  const blocks: Block[] = [];
  let paragraph: string[] = [];
  const flush = () => {
    if (paragraph.length) blocks.push({ type: 'paragraph', spans: parseSpans(paragraph.join(' ')) });
    paragraph = [];
  };

  for (const raw of source.split('\n')) {
    const line = raw.trim();
    if (!line) flush();
    else if (line.startsWith('#')) {
      flush();
      blocks.push({ type: 'heading', spans: parseSpans(line.replace(/^#+\s*/, '')) });
    } else if (line.startsWith('- ')) {
      flush();
      blocks.push({ type: 'bullet', spans: parseSpans(line.slice(2)) });
    } else paragraph.push(line);
  }
  flush();
  return blocks;
}
