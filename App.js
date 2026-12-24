import { useEffect, useMemo, useState } from 'react';
import {
  AppState,
  Keyboard,
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { NavigationBar } from 'expo-navigation-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import AlarmRingScreen from './src/AlarmRingScreen';
import AlarmScreen from './src/AlarmScreen';
import { getActiveChallenge } from './src/alarmStore';
import DecksScreen from './src/DecksScreen';
import StatsScreen from './src/StatsScreen';
import TodayScreen from './src/TodayScreen';
import { init, overallStats, useStore } from './src/store';
import { font, radius } from './src/theme';
import { initTheme, toggleThemeMode, useColors, useThemeMode } from './src/themeStore';

const TABS = [
  { key: 'today', text: '오늘', icon: 'today-outline' },
  { key: 'decks', text: '과목', icon: 'albums-outline' },
  { key: 'alarm', text: '알람', icon: 'alarm-outline' },
  { key: 'stats', text: '설정', icon: 'settings-outline' },
];

function Main() {
  const colors = useColors();
  const mode = useThemeMode();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [tab, setTab] = useState('today');
  const [ringing, setRinging] = useState(false);
  const state = useStore();

  useEffect(() => {
    init();
    initTheme();
  }, []);

  // 알람이 울리면 위젯과 같은 방식(memento://alarm 딥링크)으로 앱을 연다 —
  // 앱이 완전히 꺼져 있었어도 이 신호를 받아서 곧장 문제 화면으로 바꾼다.
  useEffect(() => {
    const handleUrl = (url) => {
      if (url && url.includes('alarm')) setRinging(true);
    };
    Linking.getInitialURL().then(handleUrl);
    const sub = Linking.addEventListener('url', ({ url }) => handleUrl(url));
    return () => sub.remove();
  }, []);

  // 알림이나 최근 앱 목록에서 지워져서 딥링크를 못 받고 그냥 앱 아이콘으로
  // 열었을 때도, 아직 안 푼 알람 문제가 남아 있으면 곧장 그 화면으로 보낸다 —
  // 안 그러면 알림/최근앱을 지운 순간 문제 화면으로 돌아갈 방법이 없어진다.
  useEffect(() => {
    const checkChallenge = () => {
      if (getActiveChallenge()) setRinging(true);
    };
    checkChallenge();
    const sub = AppState.addEventListener('change', (next) => {
      if (next === 'active') checkChallenge();
    });
    return () => sub.remove();
  }, []);

  // 입력하는 동안에는 아래 탭을 치워 자리를 넓힌다.
  const [typing, setTyping] = useState(false);
  // 외우는 동안에는 문제만 남긴다.
  const [studying, setStudying] = useState(false);
  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', () => setTyping(true));
    const hide = Keyboard.addListener('keyboardDidHide', () => setTyping(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  const overall = useMemo(() => overallStats(state), [state]);
  const statusBarStyle = mode === 'dark' ? 'light' : 'dark';

  if (ringing) {
    return (
      <SafeAreaView style={styles.safe}>
        <StatusBar style={statusBarStyle} />
      <NavigationBar style={statusBarStyle} />
        <AlarmRingScreen onSolved={() => setRinging(false)} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <LinearGradient colors={colors.sky} style={StyleSheet.absoluteFill} />
      <StatusBar style={statusBarStyle} />
      <NavigationBar style={statusBarStyle} />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        {/* 예전엔 화면 전체를 Pressable 로 감싸 키보드를 닫았는데, 그게 안쪽 스크롤
            제스처까지 먼저 가로채서 손가락 스크롤이 아예 안 먹었다. 순수 View 로 둔다. */}
        <View style={styles.screen}>
          <View style={[styles.header, studying && styles.gone]}>
            <Text style={styles.brand}>Memento</Text>
            {state.cards.length > 0 && (
              <Text style={styles.headerStat}>암기율 {Math.round(overall.mastery * 100)}%</Text>
            )}
            <Pressable onPress={toggleThemeMode} hitSlop={10} style={styles.themeToggle}>
              <Ionicons name={mode === 'dark' ? 'moon' : 'sunny'} size={18} color={colors.accent} />
            </Pressable>
          </View>

          <View style={styles.content}>
            {tab === 'today' && <TodayScreen onGoDecks={() => setTab('decks')} onStudying={setStudying} />}
            {tab === 'decks' && <DecksScreen />}
            {tab === 'alarm' && <AlarmScreen />}
            {tab === 'stats' && <StatsScreen />}
          </View>

          <View style={[styles.tabs, (typing || studying) && styles.gone]}>
            {TABS.map((item) => {
              const active = tab === item.key;
              return (
                <Pressable
                  key={item.key}
                  onPress={() => setTab(item.key)}
                  style={[styles.tab, active && styles.tabActive]}
                >
                  <Ionicons
                    name={active ? item.icon.replace('-outline', '') : item.icon}
                    size={22}
                    color={active ? colors.accent : colors.textFaint}
                  />
                  <Text style={[styles.tabText, active && styles.tabTextActive]}>
                    {item.text}
                  </Text>
                </Pressable>
              );
            })}
          </View>

        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

// 버튼식 네비게이션 바 높이를 화면과 팝업이 모두 알 수 있게 감싼다.
export default function App() {
  return (
    <SafeAreaProvider>
      <Main />
    </SafeAreaProvider>
  );
}

function createStyles(colors) {
  return StyleSheet.create({
    safe: {
      flex: 1,
      backgroundColor: colors.bg,
    },
    flex: { flex: 1 },
    screen: { flex: 1, paddingHorizontal: 20, paddingTop: 14, paddingBottom: 6 },

    header: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 16 },
    brand: { flex: 1, fontFamily: font.bold, color: colors.text, fontSize: 27, letterSpacing: -1 },
    headerStat: { fontFamily: font.semibold, color: colors.textDim, fontSize: 13 },
    themeToggle: {
      width: 38,
      height: 38,
      borderRadius: radius.pill,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.accentDim,
    },

    tabs: { flexDirection: 'row', marginTop: 10 },
    gone: { display: 'none' },
    tab: { flex: 1, alignItems: 'center', gap: 4, paddingVertical: 9 },
    tabActive: {},
    tabText: { fontFamily: font.semibold, color: colors.textFaint, fontSize: 11.5 },
    tabTextActive: { fontFamily: font.bold, color: colors.accent },

    content: { flex: 1 },
  });
}
