// Screen-specific values from the selected Figma frame 2:3 / background 2:2.
// Provider colors are brand colors, not additional app accent colors.
export const colors = {
  background: '#FAF8FF',
  surface: '#FFFFFF',
  subtle: '#F9FAFB',
  muted: '#F3F4F6',
  border: '#E5E7EB',
  divider: '#F3F4F6',
  primary: '#15803D',
  primaryTint: 'rgba(21, 128, 61, 0.10)',
  primaryOutline: 'rgba(21, 128, 61, 0.20)',
  text: '#111827',
  body: '#4B5563',
  secondary: '#6B7280',
  quiet: '#9CA3AF',
  kakao: '#FEE500',
  kakaoText: '#191919',
  naver: '#03C75A',
  apple: '#000000',
} as const;

// Figma 05 로그인, 07 발견 지도, 08 발견/채집 기록 작성.
export const mapFlowColors = {
  background: '#101C16',
  loginBackground: '#0B130F',
  text: '#F3F7EE',
  textSecondary: '#BDCDC2',
  textPlaceholder: '#A7BBAD',
  primary: '#C5EE79',
  onPrimary: '#202E13',
  mapOverlay: 'rgba(11, 24, 18, 0.77)',
  locationPreviewOverlay: 'rgba(16, 32, 25, 0.67)',
  observationFill: 'rgba(147, 215, 83, 0.15)',
  observationOutline: '#B5E974',
  observationMarkerSurface: '#18271F',
  observationDetailSurface: '#192B20',
  locationPinHalo: 'rgba(197, 238, 121, 0.28)',
  mapPanel: '#131E18',
  mapPanelBorder: '#3B4D42',
  searchSurface: '#26342D',
  searchBorder: '#3D5145',
  activeTabSurface: '#2F4433',
  activeTabBorder: '#52694A',
  sheetHandle: '#8FA496',
  formField: '#1C2C23',
  formFieldBorder: '#3D5044',
  photoTile: '#26382C',
  photoTileBorder: '#526954',
  formFooter: '#152219',
} as const;

export const layout = {
  gutter: 16,
  cardGap: 12,
  radius: 32,
  buttonHeight: 48,
  maxWidth: 430,
} as const;
