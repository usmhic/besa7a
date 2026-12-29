import type { ComponentType } from 'react';
import { Activity } from './pages/activity';
import { Dishes } from './pages/dishes';
import { Messages } from './pages/messages';
import { Overview } from './pages/overview';
import { People } from './pages/people';
import { SignIn } from './pages/sign-in';
import { Shell } from './parts/shell';
import { LanguageProvider } from './state/language';
import { useRoute, type Section } from './state/route';
import { SessionProvider, useToken } from './state/session';

const PAGES: Record<Section, ComponentType> = {
  overview: Overview,
  people: People,
  messages: Messages,
  dishes: Dishes,
  activity: Activity,
};

function Panel() {
  const token = useToken();
  const section = useRoute();
  if (!token) return <SignIn />;
  const Page = PAGES[section];
  return (
    <Shell section={section}>
      <Page />
    </Shell>
  );
}

export const App = () => (
  <LanguageProvider>
    <SessionProvider>
      <Panel />
    </SessionProvider>
  </LanguageProvider>
);
