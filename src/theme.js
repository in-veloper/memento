// Pretendard. 굵기별로 별도 파일이라 fontWeight 대신 패밀리로 지정한다.
export const font = {
  regular: 'Pretendard-Regular',
  semibold: 'Pretendard-SemiBold',
  bold: 'Pretendard-Bold',
};

export const radius = {
  sm: 12,
  md: 16,
  lg: 20,
  xl: 28,
  pill: 999,
};

export const gradient = ['#7F8CFF', '#4B57D6'];

// 앱 아이콘에서 가져온 색: 흰 종이 카드와 남보라. 카드(paper)는 어두운 테마에서도 흰 종이로 둔다.
const dark = {
  bg: '#12142B',
  surface: '#1D2040',
  surfaceHigh: '#292D55',
  surfaceSoft: 'rgba(255, 255, 255, 0.05)',

  line: 'rgba(255, 255, 255, 0.09)',
  lineStrong: 'rgba(255, 255, 255, 0.18)',

  text: '#F3F4FC',
  textDim: '#B1B7D8',
  textFaint: '#8E95BD',

  accent: '#9FAAFF',
  accentSoft: '#C6CCFF',
  accentDim: 'rgba(159, 170, 255, 0.16)',
  accentLine: 'rgba(159, 170, 255, 0.36)',
  onAccent: '#12142B',

  pileMid: '#3B417C',
  pileBack: '#292E5E',
  paper: '#FCFCF9',
  paperBack: '#C9CFF6',
  paperMid: '#E4E7FB',
  paperInk: '#1B1D38',
  paperDim: '#555A7C',
  paperLine: '#C4CAF0',
  paperAccent: '#4B57D6',

  again: '#FF8A7A',
  hard: '#8FC1FF',
  good: '#5FD3A6',
  danger: '#FF8A7A',
};

const light = {
  bg: '#ECEEFB',
  surface: '#FFFFFF',
  surfaceHigh: '#E1E4F6',
  surfaceSoft: 'rgba(27, 29, 56, 0.04)',

  line: 'rgba(27, 29, 56, 0.09)',
  lineStrong: 'rgba(27, 29, 56, 0.18)',

  text: '#1B1D38',
  textDim: '#555A7C',
  textFaint: '#6E7497',

  accent: '#4B57D6',
  accentSoft: '#7C88EE',
  accentDim: 'rgba(75, 87, 214, 0.12)',
  accentLine: 'rgba(75, 87, 214, 0.30)',
  onAccent: '#FFFFFF',

  pileMid: '#CBD1F8',
  pileBack: '#A9B2F2',
  paper: '#FFFFFF',
  paperBack: '#A9B2F2',
  paperMid: '#D3D8F9',
  paperInk: '#1B1D38',
  paperDim: '#555A7C',
  paperLine: '#C4CAF0',
  paperAccent: '#4B57D6',

  again: '#D24B38',
  hard: '#2F6FC4',
  good: '#17805C',
  danger: '#D24B38',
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
