import { TabStack } from '../../../src/native/tab-stack';
import { useLanguage } from '../../../src/store';

export default function MeLayout() {
  return <TabStack title={useLanguage().t.me.title} />;
}
