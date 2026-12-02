import { COLORS } from './colors';

/** Non-color design tokens (shape and elevation). Colors live in `colors.ts`. */
export const RADIUS = {
  sm: 10,
  md: 14,
  lg: 20,
  xl: 28,
} as const;

export const SHADOW = {
  shadowColor: COLORS.earthDarkest,
  shadowOpacity: 0.06,
  shadowRadius: 10,
  shadowOffset: { width: 0, height: 3 },
  elevation: 2,
} as const;
