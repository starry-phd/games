export const colors = {
  background: '#12132B',
  surface: '#1C1E42',
  surfaceRaised: '#272A58',
  border: '#33376E',
  text: '#F3F1FF',
  textMuted: '#9A9CC8',
  coin: '#FFD166',
  coinDark: '#3B2A00',
  accent: '#7BE0C3',
  accentDark: '#0B3A2E',
  boost: '#FF8FAB',
  boostDark: '#4A1024',
  ball: '#FFFFFF',
  overlay: 'rgba(8, 8, 24, 0.72)',
} as const;

/** Soft pastel brick colours; a brick's row and stage pick one. */
export const brickPalette = [
  '#FF8FAB',
  '#FFB677',
  '#FFE28A',
  '#8FE3B0',
  '#7CC8F8',
  '#B5A8FF',
] as const;

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 } as const;
export const radius = { sm: 8, md: 14, lg: 20, pill: 999 } as const;

export const fonts = {
  regular: 'Nunito_600SemiBold',
  bold: 'Nunito_800ExtraBold',
} as const;

/** Content never grows wider than this, so tablets and web keep phone proportions. */
export const MAX_CONTENT_WIDTH = 480;
