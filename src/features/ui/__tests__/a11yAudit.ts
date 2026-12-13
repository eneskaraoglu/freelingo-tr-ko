import { screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

// Finds tappable elements a screen reader cannot describe (SPEC §8.9):
// every element with a press handler must have a role and a label (an
// accessibilityLabel or visible text inside it).
export type A11yProblem = { problem: string; text: string };
// The test renderer's node shape (react-test-renderer ships no types).
type ReactTestInstance = {
  type: unknown;
  props: Record<string, any>;
  children: (ReactTestInstance | string)[];
};

const textOf = (node: ReactTestInstance): string =>
  node.children.map((c) => (typeof c === 'string' ? c : textOf(c))).join('');

function isTappable(node: ReactTestInstance): boolean {
  return typeof node.type === 'string' && (typeof node.props.onClick === 'function' || typeof node.props.onResponderRelease === 'function');
}

export function auditScreen(): A11yProblem[] {
  const problems: A11yProblem[] = [];
  const visit = (node: ReactTestInstance) => {
    if (isTappable(node)) {
      const label = node.props.accessibilityLabel ?? node.props['aria-label'];
      const text = textOf(node).trim();
      if (!node.props.accessibilityRole && !node.props.role) problems.push({ problem: 'no role', text: label ?? text });
      if (!label && !text) problems.push({ problem: 'no label', text: '(empty)' });
    }
    node.children.forEach((c) => typeof c !== 'string' && visit(c));
  };
  visit(screen.root as unknown as ReactTestInstance);
  return problems;
}

// Finds text and inputs without a colour of their own (SPEC §8.10): it would fall back to
// the platform default (black) and vanish on the dark background. Nested
// Text inherits from its parent, so only outermost Text is checked.
export function uncoloredText(): string[] {
  const found: string[] = [];
  const visit = (node: ReactTestInstance, insideText: boolean) => {
    const isText = node.type === 'Text';
    if (isText && !insideText) {
      const style = StyleSheet.flatten(node.props.style) ?? {};
      if (style.color === undefined) found.push(textOf(node).trim() || '(empty)');
    }
    if (node.type === 'TextInput') {
      const style = StyleSheet.flatten(node.props.style) ?? {};
      const name = node.props.accessibilityLabel ?? 'input';
      if (style.color === undefined) found.push(`${name} (text)`);
      if (node.props.placeholder && node.props.placeholderTextColor === undefined) found.push(`${name} (placeholder)`);
    }
    node.children.forEach((c) => typeof c !== 'string' && visit(c, insideText || isText));
  };
  visit(screen.root as unknown as ReactTestInstance, false);
  return found;
}
