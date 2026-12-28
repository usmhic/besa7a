import { StyleSheet, View } from 'react-native';
import { brand, Icon, useColors } from '@/ui';

export function Tick({ on, label }: { on: boolean; label?: string }) {
  const colors = useColors();
  return (
    <View
      accessibilityLabel={label}
      style={[
        styles.tick,
        on
          ? { borderColor: brand.lime, backgroundColor: brand.lime }
          : { borderColor: colors.muted, backgroundColor: colors.surface },
      ]}
    >
      {on ? <Icon name="check" color={brand.ink} size={18} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  tick: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
