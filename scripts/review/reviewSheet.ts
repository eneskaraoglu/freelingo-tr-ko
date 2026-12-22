import type { CourseFiles, Exercise } from '../../src/core/content/schema';

// A unit as a reviewer reads it (docs/content-review-checklist.md): its new
// words with every accepted translation, every sentence a learner sees with
// the answers the app accepts, and the guidebook. Multiple-choice and
// matching drafts are left out: they only repeat the word list.
export function reviewSheet(files: CourseFiles, unitFile: string): string {
  const unit = files.units[unitFile];
  if (!unit) throw new Error(`${unitFile} not found`);
  const items = new Map(files.items.items.map((i) => [i.id, i]));
  const cell = (s: string) => s.replace(/\|/g, '\\|');
  // The sheet's own words are English; the columns name the course's languages.
  const languageName = (code: string) => new Intl.DisplayNames(['en'], { type: 'language' }).of(code) ?? code;
  const target = languageName(files.course.targetLang);
  const source = languageName(files.course.sourceLang);
  const lines: string[] = [
    `# Review: ${unit.title} (${unit.id})`,
    '',
    `Can do: ${unit.canDo}`,
    '',
    'Reviewer: ______________________   Date: __________   Result: OK / changes listed below',
    '',
    'Mark each line ✓ or write the correction next to it. Checklist: docs/content-review-checklist.md',
    '',
    '## Words',
    '',
    `| ${target} | ${source} (all accepted) | Note |`,
    '|---|---|---|',
  ];
  for (const lesson of unit.lessons) {
    for (const id of lesson.newItemIds) {
      const item = items.get(id);
      if (!item) continue;
      const text = [item.text, ...(item.variants ?? [])].join(' / ');
      lines.push(`| ${cell(text)} | ${cell(item.translations.join(', '))} | ${cell(item.note ?? '')} |`);
    }
  }

  lines.push('', '## Sentences', '');
  for (const lesson of unit.lessons) {
    const sentences = lesson.exercises.map(sentenceLine).filter((s): s is string => s !== null);
    if (sentences.length === 0) continue;
    lines.push(`### ${{ learn: `Lesson ${lesson.order}`, unitReview: 'Unit review', sectionReview: 'Section review' }[lesson.kind]}`, '', ...sentences.map((s) => `- [ ] ${s}`), '');
  }

  lines.push('## Rehber', '', unit.guidebook, '');
  return `${lines.join('\n')}\n`;
}

function sentenceLine(e: Exercise): string | null {
  const note = e.note ? ` _(not: ${e.note})_` : '';
  switch (e.type) {
    case 'wordBank':
      return `${e.prompt} → ${e.answer}${note}`;
    case 'listenTap':
      return `🔊 ${e.answer}${note}`;
    case 'typeAnswer':
      return `${e.prompt} → ${e.answers.join('  |  ')}${note}`;
    case 'fillBlank':
      return `${e.sentence}${e.translation ? ` (${e.translation})` : ''} → ${e.answers.join('  |  ')}${e.choices ? `  [choices: ${e.choices.join(', ')}]` : ''}${note}`;
    case 'dialogue':
      return `${e.lines.map((l) => `${l.speaker.toUpperCase()}: ${l.text}${l.translation ? ` (${l.translation})` : ''}`).join(' / ')} → ${e.choices[e.answerIndex]}  [choices: ${e.choices.join(', ')}]`;
    case 'reading':
      return [
        `📖 ${e.title}: ${e.paragraphs.map((p) => `${p.text}${p.translation ? ` (${p.translation})` : ''}`).join(' ')}`,
        ...e.questions.map((q) => `   ${q.prompt} → ${q.choices[q.answerIndex]}  [choices: ${q.choices.join(', ')}]`),
      ].join('\n');
    case 'speak':
      return `🗣 ${e.text}${e.translation ? ` = ${e.translation}` : ''}`;
    default:
      return null;
  }
}
