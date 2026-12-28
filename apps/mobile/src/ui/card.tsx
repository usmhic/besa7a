import { StyleSheet, View, type ViewProps } from 'react-native';
import { radius, space, useColors } from './theme';

export const Card = ({ style, ...props }: ViewProps) => {
  const colors = useColors();
  return (
    <View
      {...props}
      style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.line }, style]}
    />
  );
};

export const Row = ({ style, ...props }: ViewProps) => (
  <View {...props} style={[styles.row, style]} />
);

const styles = StyleSheet.create({
  card: { borderRadius: radius, borderWidth: 1, padding: space.l, gap: space.m },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.m },
});
