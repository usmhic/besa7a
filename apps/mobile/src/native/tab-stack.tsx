import { Stack } from 'expo-router';
import { useHeader } from './header';

/** Every tab is its own stack, which is what gives it a native header. */
export function TabStack({ title, large }: { title: string; large?: boolean }) {
  return (
    <Stack screenOptions={useHeader()}>
      <Stack.Screen name="index" options={{ title, headerLargeTitle: large }} />
    </Stack>
  );
}
