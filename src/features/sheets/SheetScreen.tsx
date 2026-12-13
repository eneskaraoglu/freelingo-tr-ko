import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { useApp } from '../../app/AppContext';
import type { CourseSheet } from '../../core/content/buildCourse';
import { canDrill } from '../../core/sheets/sheetDrills';
import { AudioButton } from '../audio/AudioButton';
import { t } from '../../i18n';
import { Button } from '../ui/Button';
import { Markdown } from '../ui/Markdown';
import { Screen } from '../ui/Screen';
import { space, useThemedStyles, type Palette } from '../ui/theme';

// One reference sheet (SPEC §8.12): intro, groups of rows as cards (not a
// table, so they fit a phone at large font sizes), related units. Read-only
// and offline. `onPractice` is given once the sheet has a drill (K4).
export function SheetScreen({
  sheetId,
  onOpenGuidebook,
  onPractice,
  onExit,
}: {
  sheetId: string;
  onOpenGuidebook: (unitId: string) => void;
  onPractice?: (sheetId: string) => void;
  onExit: () => void;
}) {
  const styles = useThemedStyles(makeStyles);
  const { course } = useApp();
  const sheet = course.sheets.find((s) => s.id === sheetId);
  if (!sheet) return null;
  const related = (sheet.relatedUnitIds ?? []).map((id) => course.units.find((u) => u.id === id)).filter((u) => u !== undefined);

  return (
    <Screen testID="sheet-screen">
      <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
        <Text accessibilityRole="header" style={styles.title}>
          {sheet.title}
        </Text>
        <Markdown source={sheet.intro} />
        {onPractice && canDrill(sheet, course.languages) && <Button label={t.sheets.practice} a11yLabel={t.sheets.practiceA11y(sheet.title)} onPress={() => onPractice(sheet.id)} />}

        {sheet.groups.map((group, gi) => (
          <View key={gi} style={styles.group}>
            <Text accessibilityRole="header" style={styles.groupTitle}>
              {group.title}
            </Text>
            {group.note ? <Markdown source={group.note} /> : null}
            {group.rows.map((row, ri) => (
              <RowCard key={ri} sheet={sheet} cells={row.cells} example={row.example} />
            ))}
          </View>
        ))}

        {related.length > 0 && (
          <View style={styles.group}>
            <Text accessibilityRole="header" style={styles.groupTitle}>
              {t.sheets.relatedUnits}
            </Text>
            {related.map((unit) => (
              <Pressable
                key={unit.id}
                accessibilityRole="button"
                accessibilityLabel={t.guidebook.openA11y(unit.title)}
                onPress={() => onOpenGuidebook(unit.id)}
                hitSlop={8}
              >
                <Text style={styles.link}>{`${t.guidebook.open}: ${unit.title}`}</Text>
              </Pressable>
            ))}
          </View>
        )}
        <Button label={t.lesson.back} onPress={onExit} variant="secondary" />
      </ScrollView>
    </Screen>
  );
}

// The columns a blank drill joins into one line ("{2} {3} {4}"), so the
// page shows the sentence whole instead of three labelled parts.
function patternOf(sheet: CourseSheet): { pattern: string; columns: Set<number> } | null {
  const blank = sheet.drill?.kinds.find((k) => k.type === 'blank');
  if (!blank || blank.type !== 'blank') return null;
  const columns = new Set([...blank.pattern.matchAll(/\{(\d+)\}/g)].map((m) => Number(m[1])));
  return columns.has(0) && columns.size === 1 ? null : { pattern: blank.pattern, columns };
}

// First cell bold with audio; a joined line for the drill pattern, if any;
// the other cells with their column label.
function RowCard({ sheet, cells, example }: { sheet: CourseSheet; cells: string[]; example?: { target: string; source: string } }) {
  const styles = useThemedStyles(makeStyles);
  const head = cells[0] ?? '';
  const joined = patternOf(sheet);
  const line = joined
    ? joined.pattern
        .replace(/\{(\d+)\}/g, (_, i) => cells[Number(i)] ?? '')
        .replace(/\s+/g, ' ')
        .trim()
    : null;
  return (
    <View style={styles.row}>
      <View style={styles.rowHead}>
        <AudioButton text={head} label={t.guidebook.play(head)} />
        <Text style={styles.cellHead}>{head}</Text>
      </View>
      {line && line !== head ? <Text style={styles.exampleTarget}>{line}</Text> : null}
      {sheet.columns.slice(1).map((column, i) =>
        joined?.columns.has(i + 1) ? null : (
          <Text key={column} style={styles.cell}>
            {t.sheets.cell(column, cells[i + 1] ?? '')}
          </Text>
        ),
      )}
      {example && (
        <View style={styles.example}>
          <Text style={styles.exampleTarget}>{example.target}</Text>
          <Text style={styles.muted}>{example.source}</Text>
        </View>
      )}
    </View>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: space.lg, gap: space.md },
  title: { fontSize: 28, fontWeight: '700', color: colors.text },
  group: { gap: space.sm, marginTop: space.sm },
  groupTitle: { fontSize: 20, fontWeight: '700', color: colors.text },
  muted: { fontSize: 15, color: colors.muted },
  row: { gap: space.xs, padding: space.md, borderRadius: 12, borderWidth: 1, borderColor: colors.border },
  rowHead: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  cellHead: { fontSize: 19, fontWeight: '700', color: colors.text, flexShrink: 1 },
  cell: { fontSize: 16, color: colors.text },
  example: { marginTop: space.xs, gap: 2 },
  exampleTarget: { fontSize: 16, fontStyle: 'italic', color: colors.text },
  link: { fontSize: 17, fontWeight: '600', color: colors.primary, paddingVertical: space.xs },
});
