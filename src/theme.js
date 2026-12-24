// 티머니 둥근바람. 굵기별로 별도 파일이라 fontWeight 대신 패밀리로 지정한다.
export const font = {
  regular: 'TmoneyRoundWind-Regular',
  semibold: 'TmoneyRoundWind-Regular',
  bold: 'TmoneyRoundWind-ExtraBold',
};

export const radius = {
  sm: 12,
  md: 16,
  lg: 20,
  xl: 28,
  pill: 999,
};

// 밤(어두운 테마)과 낮달이 뜬 하늘(밝은 테마). 색은 하늘과 달빛 둘뿐이다.
const dark = {
  sky: ['#0A0D16', '#121726', '#222A3D'],
  bg: '#0F131F',
  surface: 'rgba(196, 208, 255, 0.07)', // 하늘이 비치는 판
  sheet: '#1C2232',
  tile: '#1C2232',
  surfaceHigh: '#2A3246',
  surfaceSoft: 'rgba(255, 255, 255, 0.05)',

  line: 'rgba(255, 255, 255, 0.10)',
  lineStrong: 'rgba(255, 255, 255, 0.20)',

  text: '#F2F1EC',
  textDim: '#B4BAC8',
  textFaint: '#969EB0',

  accent: '#EDE8D8',
  accentSoft: '#F7F4EA',
  accentDim: 'rgba(237, 232, 216, 0.12)',
  accentLine: 'rgba(237, 232, 216, 0.30)',
  onAccent: '#141826',

  pileMid: '#2F374C',
  pileBack: '#232A3C',

  stars: ['#F6F2E4', '#CBDAFF', '#FFE3C2'],
  skyStars: ['#F6F2E4', '#CBDAFF', '#FFE3C2'],
  moon: '#F8F5EA',
  moonMid: '#E9E4D4',
  moonEdge: '#C9C4B6',
  moonSea: '#8D8A82',
  moonDark: '#171D2C',
  haloOpacity: 0.2,

  again: '#F0A08F',
  hard: '#D9CBA0',
  good: '#A9D3BC',
  danger: '#F0A08F',
};

const light = {
  sky: ['#BCD2E8', '#D9E5F0', '#F3F6F8'],
  bg: '#E6EEF5',
  surface: 'rgba(255, 255, 255, 0.55)',
  sheet: '#FFFFFF',
  tile: '#FFFFFF',
  surfaceHigh: '#DCE5EE',
  surfaceSoft: 'rgba(24, 34, 52, 0.04)',

  line: 'rgba(24, 34, 52, 0.12)',
  lineStrong: 'rgba(24, 34, 52, 0.22)',

  text: '#182234',
  textDim: '#44526A',
  textFaint: '#56637A',

  accent: '#22314C',
  accentSoft: '#3A4B6B',
  accentDim: 'rgba(34, 49, 76, 0.10)',
  accentLine: 'rgba(34, 49, 76, 0.28)',
  onAccent: '#FFFFFF',

  pileMid: '#C7D5E3',
  pileBack: '#B2C4D6',

  stars: ['#33486B', '#33486B', '#4A5F8C'],
  skyStars: ['#FFFFFF', '#FFFFFF', '#FFFFFF'],
  moon: '#FFFFFF',
  moonMid: '#FBFCFD',
  moonEdge: '#EDF2F7',
  moonSea: '#A9BDD1',
  moonDark: '#C3D7E9',
  haloOpacity: 0.4,

  again: '#A93C28',
  hard: '#74590F',
  good: '#1F6B4A',
  danger: '#A93C28',
};

export const palettes = { dark, light };

// 아직 useColors() 로 옮기지 않은 코드가 있어도 깨지지 않도록 기본값(어두운 테마)을
// 그대로 남겨 둔다 — 새 코드는 항상 useColors()/useTheme() 를 써야 한다.
export const colors = dark;

export const label = {
  fontFamily: font.bold,
  fontSize: 11,
  letterSpacing: 1.6,
  color: dark.textFaint,
};
