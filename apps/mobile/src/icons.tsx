import Svg, { Circle, Path, Rect } from 'react-native-svg';

const PATHS = {
  check: 'M5 12.500l4.500 4.500L19 7.500',
  close: 'M6 6l12 12M18 6L6 18',
  moon: 'M19.500 14.500A8 8 0 1 1 9.500 4.500a6.500 6.500 0 0 0 10 10z',
  heart:
    'M12 20S4 15 4 9.500A4.300 4.300 0 0 1 12 7.300 4.300 4.300 0 0 1 20 9.500C20 15 12 20 12 20z',
  steps: 'M7 4v9M7 16.500V18M14 8v7M14 18.500V20M4.500 6.500h5M11.500 10.500h5',
  sun: 'M12 3v2M12 19v2M3 12h2M19 12h2M5.600 5.600L7 7M17 17l1.400 1.400M5.600 18.400L7 17M17 7l1.400-1.400M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z',
  play: 'M8 5.500v13l10.500-6.500z',
  timer: 'M12 7v6l3.500 2M9.500 2.500h5M12 21.500a8.500 8.500 0 1 0 0-17 8.500 8.500 0 0 0 0 17z',
  pause: 'M8.500 6v12M15.500 6v12',
  week: 'M5 19v-6M10 19V9M15 19v-8M20 19V5',
  me: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.500 20c1-3.500 4-5 7.500-5s6.500 1.500 7.500 5',
} as const;
export type IconName = keyof typeof PATHS;

/** Decorative: the text next to an icon, or its button's label, says what it means. */
export const Icon = ({
  name,
  color,
  size = 22,
}: {
  name: IconName;
  color: string;
  size?: number;
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d={PATHS[name]}
      stroke={color}
      strokeWidth={2.2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

/** The same drawing as brand/mark.svg. */
export const Mark = ({ size }: { size: number }) => (
  <Svg width={size} height={size} viewBox="0 0 100 100">
    <Circle cx={50} cy={50} r={50} fill="#d3f34b" />
    <Rect x={27.5} y={30.7} width={45} height={10.8} rx={1.8} fill="#3d1152" />
    <Rect x={21.2} y={23.5} width={8.1} height={25.2} rx={4} fill="#3d1152" />
    <Rect x={70.7} y={23.5} width={8.1} height={25.2} rx={4} fill="#3d1152" />
    <Rect x={14.5} y={28.9} width={5.4} height={14.4} rx={2.7} fill="#3d1152" />
    <Rect x={80.2} y={28.9} width={5.4} height={14.4} rx={2.7} fill="#3d1152" />
    <Path
      d="M57.200 37.900L70.700 37.900L52.300 79.300A5.900 5.900 0 0 1 41.500 74.800Z"
      fill="#3d1152"
    />
  </Svg>
);
