import { StyleSheet, Text, View } from 'react-native';

import { parseSimpleMarkdown, type Block } from '../../core/markdown';
import { space, useThemedStyles, type Palette } from './theme';

// The limited Markdown of guidebooks and sheet intros (SPEC §9.4 rule 10):
// "## " headings, "- " bullets, paragraphs, bold and italic.
export function Markdown({ source }: { source: string }) {
  return (
    <>
      {parseSimpleMarkdown(source).map((block, i) => (
        <MarkdownBlock key={i} block={block} />
      ))}
    </>
  );
}

function MarkdownBlock({ block }: { block: Block }) {
  const styles = useThemedStyles(makeStyles);
  const spans = block.spans.map((s, i) => (
    <Text key={i} style={[s.bold && styles.bold, s.italic && styles.italic]}>
      {s.text}
    </Text>
  ));
  if (block.type === 'heading') {
    return (
      <Text accessibilityRole="header" style={styles.heading}>
        {spans}
      </Text>
    );
  }
  if (block.type === 'bullet') {
    return (
      <View style={styles.bulletRow}>
        <Text style={styles.body}>•</Text>
        <Text style={[styles.body, styles.bulletText]}>{spans}</Text>
      </View>
    );
  }
  return <Text style={styles.body}>{spans}</Text>;
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
  heading: { fontSize: 20, fontWeight: '700', color: colors.text, marginTop: space.sm },
  body: { fontSize: 17, lineHeight: 25, color: colors.text },
  bold: { fontWeight: '700' },
  italic: { fontStyle: 'italic' },
  bulletRow: { flexDirection: 'row', gap: space.sm },
  bulletText: { flex: 1 },
});
