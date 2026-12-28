import { TabStack } from '@/native/tab-stack';
import { useLanguage } from '@/state/store';

export default function MeLayout() {
  return <TabStack title={useLanguage().t.me.title} />;
}
