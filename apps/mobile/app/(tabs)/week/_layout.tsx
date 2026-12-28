import { TabStack } from '@/native/tab-stack';
import { useLanguage } from '@/state/store';

export default function WeekLayout() {
  return <TabStack title={useLanguage().t.tabs.week} />;
}
