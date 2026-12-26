import { Alert, Platform } from 'react-native';

interface Question {
  title: string;
  text: string;
  yes: string;
  no: string;
}

/** The phone's own alert, for what cannot be undone. */
export function ask({ title, text, yes, no }: Question): Promise<boolean> {
  if (Platform.OS === 'web') return Promise.resolve(window.confirm(text));
  return new Promise((resolve) => {
    Alert.alert(
      title,
      text,
      [
        { text: no, style: 'cancel', onPress: () => resolve(false) },
        { text: yes, style: 'destructive', onPress: () => resolve(true) },
      ],
      { cancelable: true, onDismiss: () => resolve(false) },
    );
  });
}

export function tell(text: string): void {
  if (Platform.OS === 'web') window.alert(text);
  else Alert.alert(text);
}
