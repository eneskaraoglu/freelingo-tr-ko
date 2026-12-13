import { parseSimpleMarkdown } from '../markdown';

// The guidebook uses a small Markdown subset (SPEC §9.2 `guidebook`).
describe('parseSimpleMarkdown', () => {
  it('reads headings, bullets and paragraphs', () => {
    expect(parseSimpleMarkdown('## Selamlaşma\n\n- hello = merhaba\n- yes = evet\n\nKısa bir not.')).toEqual([
      { type: 'heading', spans: [{ text: 'Selamlaşma', bold: false, italic: false }] },
      { type: 'bullet', spans: [{ text: 'hello = merhaba', bold: false, italic: false }] },
      { type: 'bullet', spans: [{ text: 'yes = evet', bold: false, italic: false }] },
      { type: 'paragraph', spans: [{ text: 'Kısa bir not.', bold: false, italic: false }] },
    ]);
  });

  it('reads **bold** and *italic* inside a line', () => {
    expect(parseSimpleMarkdown('- **I am** fine, *really*')).toEqual([
      {
        type: 'bullet',
        spans: [
          { text: 'I am', bold: true, italic: false },
          { text: ' fine, ', bold: false, italic: false },
          { text: 'really', bold: false, italic: true },
        ],
      },
    ]);
  });

  it('joins consecutive text lines into one paragraph', () => {
    expect(parseSimpleMarkdown('Bir\niki')).toEqual([
      { type: 'paragraph', spans: [{ text: 'Bir iki', bold: false, italic: false }] },
    ]);
  });

  it('returns nothing for an empty guidebook', () => {
    expect(parseSimpleMarkdown('')).toEqual([]);
  });
});
