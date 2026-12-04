import type { TextStyle } from 'react-native';

/**
 * A single type scale. Every screen picks from these instead of inventing
 * another size, so headings, body copy and micro labels stay in relation.
 */
export const TYPE = {
  display: {
    fontSize: 32,
    lineHeight: 37,
    fontWeight: '600',
    letterSpacing: -0.7,
  },
  title: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '600',
    letterSpacing: -0.35,
  },
  heading: {
    fontSize: 17,
    lineHeight: 23,
    fontWeight: '600',
    letterSpacing: -0.2,
  },
  subheading: {
    fontSize: 15,
    lineHeight: 21,
    fontWeight: '600',
    letterSpacing: -0.1,
  },
  body: {
    fontSize: 14,
    lineHeight: 22,
    fontWeight: '400',
  },
  small: {
    fontSize: 12.5,
    lineHeight: 18,
    fontWeight: '400',
  },
  label: {
    fontSize: 11.5,
    lineHeight: 16,
    fontWeight: '500',
  },
  micro: {
    fontSize: 10.5,
    lineHeight: 14,
    fontWeight: '500',
  },
} as const satisfies Record<string, TextStyle>;

/** Align figures so times, scores and room codes do not jitter. */
export const TABULAR: TextStyle = { fontVariant: ['tabular-nums'] };
