import { Platform, Share } from 'react-native';

/** A file in the browser; on phones, the share sheet, which can save it or send it. */
export async function shareData(data: object): Promise<void> {
  const text = JSON.stringify(data, null, 2);
  if (Platform.OS !== 'web') {
    await Share.share({ message: text });
    return;
  }
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'besa7a.json';
  link.click();
  URL.revokeObjectURL(url);
}
