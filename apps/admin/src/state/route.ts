import { useSyncExternalStore } from 'react';

export const SECTIONS = ['overview', 'people', 'messages', 'dishes', 'activity'] as const;
export type Section = (typeof SECTIONS)[number];

const BASE = '/admin';
const listeners = new Set<() => void>();

export const pathOf = (section: Section): string =>
  section === 'overview' ? BASE : `${BASE}/${section}`;

const sectionOf = (path: string): Section =>
  SECTIONS.find((section) => path.startsWith(`${BASE}/${section}`)) ?? 'overview';

export function goTo(section: Section): void {
  history.pushState(null, '', pathOf(section));
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  addEventListener('popstate', listener);
  return () => {
    listeners.delete(listener);
    removeEventListener('popstate', listener);
  };
}

export const useRoute = (): Section =>
  useSyncExternalStore(subscribe, () => sectionOf(location.pathname));
