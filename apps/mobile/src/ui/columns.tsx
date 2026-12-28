import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { space } from './theme';
import { useLayout } from './use-layout';

interface ColumnsProps {
  /** Comes first on phones, and at the start of the line where there is room for two. */
  main: ReactNode;
  side: ReactNode;
}

/** One under the other on phones, side by side where there is room. For inside a `wide` screen. */
export function Columns({ main, side }: ColumnsProps) {
  const { wide } = useLayout();
  return (
    <View style={wide ? styles.beside : styles.column}>
      <View style={[styles.column, wide && styles.half]}>{main}</View>
      <View style={[styles.column, wide && styles.half]}>{side}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  beside: { flexDirection: 'row', alignItems: 'flex-start', gap: space.l },
  column: { gap: space.l },
  half: { flex: 1, minWidth: 0 },
});
