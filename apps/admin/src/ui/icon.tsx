const PATHS = {
  overview: 'M5 19v-6M10 19V9M15 19v-8M20 19V5',
  people:
    'M9 11.500a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7zM2.500 19.500c.8-3.200 3.300-4.700 6.500-4.700s5.700 1.500 6.500 4.700M16 5a3.300 3.300 0 0 1 0 6.200M18.300 15.200c1.700.8 2.800 2.200 3.200 4.300',
  messages: 'M4 5.500h16v11h-8.500L7 20v-3.500H4z',
  dishes:
    'M3 11h18a9 9 0 0 1-6 8.500H9A9 9 0 0 1 3 11zM8.500 7.500c-1-1 1-2 0-3.500M13 7.500c-1-1 1-2 0-3.500',
  activity: 'M12 7.500V12l3 2M4 12a8 8 0 1 0 2.700-6M4 4.500V8h3.500',
  leave: 'M10 4.500H5v15h5M14.500 8l4 4-4 4M18 12H9.500',
  plus: 'M12 5v14M5 12h14',
} as const;
export type IconName = keyof typeof PATHS;

/** Decorative: the text next to it says what it means. */
export const Icon = ({ name }: { name: IconName }) => (
  <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
    <path d={PATHS[name]} />
  </svg>
);
