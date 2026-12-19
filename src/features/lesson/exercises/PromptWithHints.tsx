import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useApp } from '../../../app/AppContext';
import { promptSide, type Direction } from '../../../core/content/direction';
import { hintFor, promptWords } from '../../../core/grading/hints';
import { t } from '../../../i18n';
import { AudioButton } from '../../audio/AudioButton';
import { space, useThemedStyles, type Palette } from '../../ui/theme';

const stripPunctuation = (w: string) => w.replace(/^[^\p{L}\p{N}']+|[^\p{L}\p{N}']+$/gu, '');

// A prompt whose words can be tapped for a free translation (SPEC §6.6).
// `onHint` fires the first time a hint is shown. A target-language prompt
// has a play button (SPEC §8.4).
export function PromptWithHints({
  prompt,
  direction,
  itemIds,
  locked,
  onHint,
}: {
  prompt: string;
  direction: Direction;
  itemIds: string[];
  locked: boolean;
  onHint: () => void;
}) {
  const styles = useThemedStyles(makeStyles);
  const { course } = useApp();
  const [hint, setHint] = useState<string | null>(null);
  const items = itemIds.map((id) => course.items.get(id)).filter((i) => i !== undefined);

  const show = (word: string) => {
    const translation = hintFor(word, direction, items, course.languages);
    if (!translation) return;
    setHint(`${stripPunctuation(word)} = ${translation}`);
    onHint();
  };

  return (
    <View style={styles.container}>
      <View style={styles.prompt}>
        {promptWords(prompt).map((word, i) => (
          <Pressable
            key={i}
            accessibilityRole="button"
            accessibilityLabel={`${word} ${t.lesson.hint}`}
            disabled={locked}
            onPress={() => show(word)}
          >
            <Text style={styles.word}>{word}</Text>
          </Pressable>
        ))}
        {promptSide(direction) === 'target' && <AudioButton text={prompt} label={t.guidebook.play(prompt)} />}
      </View>
      {hint && <Text style={styles.hint}>{hint}</Text>}
    </View>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
  container: { gap: space.sm },
  prompt: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.sm },
  word: {
    fontSize: 24,
    fontWeight: '600',
    color: colors.text,
    textDecorationLine: 'underline',
    textDecorationStyle: 'dotted',
  },
  hint: { fontSize: 16, color: colors.primary },
});
