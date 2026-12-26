import { TabStack } from '../../../src/native/tab-stack';
import { useLanguage } from '../../../src/store';

export default function WeekLayout() {
  return <TabStack large title={useLanguage().t.tabs.week} />;
}
