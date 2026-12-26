import { TabStack } from '../../../src/native/tab-stack';
import { useLanguage } from '../../../src/store';

export default function TodayLayout() {
  return <TabStack large title={useLanguage().t.greeting} />;
}
