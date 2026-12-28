import { type ReactNode, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from './text';
import { space, useColors } from './theme';
import { useLayout } from './use-layout';
import { useLanguage } from '@/state/store';

interface PageProps {
  children: ReactNode;
  /** Stays in place under the content. */
  footer?: ReactNode;
  /** Set by screens without a native header, which already keeps clear of the notch. */
  bare?: boolean;
}

/** A page that does not scroll by itself: for forms, which do. */
export function Page({ children, footer, bare = Platform.OS === 'web' }: PageProps) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { rtl } = useLanguage();
  const { one } = useLayout();
  return (
    <KeyboardAvoidingView
      enabled={footer != null ? Platform.OS !== 'web' : bare && Platform.OS === 'android'}
      behavior="padding"
      style={[
        styles.fill,
        {
          backgroundColor: colors.background,
          direction: rtl ? 'rtl' : 'ltr',
          paddingTop: bare ? insets.top + space.m : 0,
        },
      ]}
    >
      {children}
      {footer ? (
        <View style={[styles.footer, one, { paddingBottom: Math.max(insets.bottom, space.m) }]}>
          {footer}
        </View>
      ) : null}
    </KeyboardAvoidingView>
  );
}

interface ScreenProps extends PageProps {
  onRefresh?: () => Promise<void>;
  /** Uses the room of two columns where there is some. See `Columns`. */
  wide?: boolean;
}

export function Screen(props: ScreenProps) {
  const { children, onRefresh, wide = false, ...page } = props;
  const colors = useColors();
  const layout = useLayout();
  const [refreshing, setRefreshing] = useState(false);
  const refresh = () => {
    setRefreshing(true);
    void onRefresh!()
      .catch(() => undefined)
      .finally(() => setRefreshing(false));
  };
  return (
    <Page {...page}>
      <ScrollView
        style={styles.fill}
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        // Under a footer the page already ends above the keyboard.
        automaticallyAdjustKeyboardInsets={page.footer == null}
        refreshControl={
          onRefresh && Platform.OS !== 'web' ? (
            <RefreshControl
              refreshing={refreshing}
              onRefresh={refresh}
              tintColor={colors.primary}
              colors={[colors.primary]}
              progressBackgroundColor={colors.surface}
            />
          ) : undefined
        }
        contentContainerStyle={[styles.content, wide ? layout.two : layout.one]}
      >
        {children}
      </ScrollView>
    </Page>
  );
}

/** The name of a page. On phones the native header says it. */
export const PageTitle = ({ children }: { children: string }) =>
  Platform.OS === 'web' ? <Text size="title">{children}</Text> : null;

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: {
    width: '100%',
    alignSelf: 'center',
    paddingTop: space.s,
    paddingBottom: space.xl,
    gap: space.l,
  },
  footer: {
    width: '100%',
    alignSelf: 'center',
    paddingTop: space.s,
    gap: space.s,
  },
});
