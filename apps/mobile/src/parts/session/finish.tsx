import { EFFORTS } from '@besa7a/core';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { finished } from '@/device/haptics';
import { leave } from '@/native/sheet';
import { useStore } from '@/state/store';
import { Button, Mark, Screen, space, Text } from '@/ui';

export function Finish({ onBack }: { onBack: () => void }) {
  const { t, update } = useStore();
  const [done, setDone] = useState(false);
  if (done) {
    return (
      <Screen bare footer={<Button label={t.common.close} onPress={() => leave()} />}>
        <View style={styles.center}>
          <Mark size={140} />
          <Text size="title" center accessibilityLiveRegion="polite">
            {t.move.wellDone}
          </Text>
        </View>
      </Screen>
    );
  }
  return (
    <Screen bare footer={<Button kind="plain" label={t.common.back} onPress={onBack} />}>
      <View style={styles.center}>
        <Text size="title" center>
          {t.move.howWasIt}
        </Text>
      </View>
      {EFFORTS.map((effort) => (
        <Button
          key={effort}
          label={t.efforts[effort]}
          onPress={async () => {
            await update({ workout: { kind: 'strength', effort } });
            finished();
            setDone(true);
          }}
        />
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', gap: space.l, paddingVertical: space.xl },
});
