import { TabStack } from '@/native/tab-stack';
import { useLanguage } from '@/state/store';

export default function TodayLayout() {
  return <TabStack title={useLanguage().t.greeting} />;
}
