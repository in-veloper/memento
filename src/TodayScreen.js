import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  BackHandler,
  Easing,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';

import { dueCards, gradeCard, nextDueLabel, schedule, useStore } from './store';
import { font, radius } from './theme';
import { useColors } from './themeStore';
import Constellation, { FRAME } from './Constellation';
import Moon from './Moon';
import Sky from './Sky';
import { EmptyState, PrimaryButton } from './ui';

// 글이 길수록 글자를 줄여 한 화면에 최대한 담는다.
function typeScale(text, { answer = false } = {}) {
  const length = (text || '').length;
  const steps = answer
    ? [
        [30, 22, 33],
        [80, 19, 30],
        [200, 17, 27],
        [420, 15, 24],
      ]
    : [
        [24, 33, 46],
        [60, 28, 41],
        [140, 22, 34],
        [320, 18, 29],
      ];

  for (const [limit, fontSize, lineHeight] of steps) {
    if (length <= limit) {
      return { fontSize, lineHeight, textAlign: 'left' };
    }
  }

  return {
    fontSize: answer ? 14 : 16,
    lineHeight: answer ? 22 : 26,
    textAlign: 'left',
  };
}

export default function TodayScreen({ onGoDecks, onStudying }) {
  const colors = useColors();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const GRADES = useMemo(
    () => [
      { key: 'again', label: 'Again', color: colors.again },
      { key: 'hard', label: 'Hard', color: colors.hard },
      { key: 'good', label: 'Good', color: colors.good },
    ],
    [colors]
  );
  const state = useStore();
  const [session, setSession] = useState([]);
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [done, setDone] = useState(0);
  const [page, setPage] = useState(null);
  const { width } = useWindowDimensions();
  const [skyH, setSkyH] = useState(260);

  const reveal = useRef(new Animated.Value(0)).current;
  const enter = useRef(new Animated.Value(1)).current;


  // 오늘 본 카드 가운데 외운 것(learned)과 Again 을 눌러 곧 다시 볼 것(retry). 달은 외운 것으로만 찬다.
  const { learned, retry } = useMemo(() => {
    const midnight = new Date().setHours(0, 0, 0, 0);
    const now = Date.now();
    const again = state.settings.againMinutes * 60000;
    const seen = state.cards.filter((c) => c.lastReviewedAt >= midnight && c.due > now);
    const back = seen.filter((c) => c.due - c.lastReviewedAt === again).length;
    return { learned: seen.length - back, retry: back };
  }, [state.cards, state.settings.againMinutes]);
  // 오늘 몫에서 이미 외운 만큼을 뺀 나머지. 몫을 다 채운 뒤에는 원하면 더 외울 수 있다.
  const due = useMemo(() => dueCards(state, null), [state]);
  const queue = useMemo(
    () => due.slice(0, Math.max(0, state.settings.dailyLimit - learned - retry)),
    [due, learned, retry, state.settings.dailyLimit]
  );
  const moonRatio = learned + retry + queue.length > 0 ? learned / (learned + retry + queue.length) : 1;

  const startSession = useCallback(
    (deckId = null) => {
      const cards = deckId ? queue.filter((c) => c.deckId === deckId) : queue.length ? queue : due;
      setSession(cards.map((c) => c.id));
      setIndex(0);
      setDone(0);
      setRevealed(false);
      reveal.setValue(0);
    },
    [queue, due, reveal]
  );

  const endSession = useCallback(() => {
    setSession([]);
    setIndex(0);
    setDone(0);
    setRevealed(false);
    reveal.setValue(0);
  }, [reveal]);

  const card = state.cards.find((c) => c.id === session[index]) || null;
  const deck = card ? state.decks.find((d) => d.id === card.deckId) : null;
  const hasBack = Boolean(card && card.back);
  const studying = Boolean(card);

  useEffect(() => {
    onStudying?.(studying);
    if (!studying) return undefined;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      endSession();
      return true;
    });
    return () => sub.remove();
  }, [studying, onStudying, endSession]);

  useEffect(() => () => onStudying?.(false), [onStudying]);

  const showAnswer = useCallback(() => {
    if (revealed) return;
    setRevealed(true);
    Haptics.selectionAsync().catch(() => {});

    Animated.timing(reveal, {
      toValue: 1,
      duration: 300,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [revealed, reveal]);

  const grade = useCallback(
    (key) => {
      if (!card) return;

      Haptics.impactAsync(
        key === 'good'
          ? Haptics.ImpactFeedbackStyle.Light
          : Haptics.ImpactFeedbackStyle.Medium
      ).catch(() => {});

      gradeCard(card.id, key);
      setSession((prev) => (key === 'again' ? [...prev, card.id] : prev));
      setDone((prev) => prev + 1);

      Animated.sequence([
        Animated.timing(enter, {
          toValue: 0,
          duration: 110,
          easing: Easing.in(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(enter, {
          toValue: 1,
          duration: 240,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]).start();

      setTimeout(() => {
        setRevealed(false);
        reveal.setValue(0);
        setIndex((prev) => prev + 1);
      }, 110);
    },
    [card, enter, reveal]
  );

  if (state.cards.length === 0) {
    return (
      <EmptyState
        icon="albums-outline"
        title="아직 카드가 없습니다"
        body={'과목 탭에서 과목을 만들고 카드를 추가하면\n오늘 외울 카드가 여기 모입니다.'}
      />
    );
  }

  if (!card) {
    const waiting = queue.length > 0;
    const moonSize = Math.min(400, skyH * 1.25);
    const byDeck = state.decks
      .map((d) => ({ id: d.id, name: d.name, count: queue.filter((c) => c.deckId === d.id).length }))
      .filter((d) => d.count > 0)
      .sort((a, b) => b.count - a.count);

    return (
      <View style={styles.root}>
        <View style={styles.sky} onLayout={(e) => setSkyH(e.nativeEvent.layout.height)}>
          {/* 별밭은 화면 폭 끝까지, 위로는 테마 버튼 줄까지 펼친다 */}
          <Sky width={width} height={skyH + SKY_UP} cx={width / 2} cy={SKY_UP + skyH / 2} moon={moonSize / 3} style={styles.stars} />
          <Moon size={moonSize} ratio={moonRatio} glow />
        </View>

        <Text style={styles.headline}>{waiting ? `${queue.length}장 남았어요` : retry ? `${retry}장은 조금 뒤에\n다시 나와요` : '오늘은 다 외웠어요'}</Text>

        {waiting && (
          <ScrollView style={styles.deckList} showsVerticalScrollIndicator={false}>
            {byDeck.map((d) => (
              <Pressable
                key={d.id}
                onPress={() => startSession(d.id)}
                style={({ pressed }) => [styles.deckRow, pressed && styles.pressed]}
              >
                <Text style={styles.deckName} numberOfLines={1}>{d.name}</Text>
                <Text style={styles.deckCount}>{d.count}</Text>
                <Ionicons name="chevron-forward" size={17} color={colors.textFaint} />
              </Pressable>
            ))}
          </ScrollView>
        )}

        <PrimaryButton text={waiting ? '시작하기' : due.length ? '더 외우기' : '과목 보기'} onPress={due.length ? () => startSession() : onGoDecks} />
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <View style={styles.topRow}>
        <Pressable onPress={endSession} hitSlop={12} accessibilityLabel="그만하기" style={styles.close}>
          <Ionicons name="close" size={26} color={colors.text} />
        </Pressable>
        <Text style={styles.deckTag} numberOfLines={1}>{deck?.name || '미분류'}</Text>
        <Text style={styles.progressText}>{Math.min(done + 1, session.length)} / {session.length}</Text>
        <Moon size={30} ratio={moonRatio} />
      </View>

      <Animated.View style={[styles.page, { opacity: enter }]} onLayout={(e) => setPage(e.nativeEvent.layout)}>
        {page && (
          <Constellation width={page.width} height={page.height} seed={index + 1} ratio={done / session.length} />
        )}
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollBody}
          showsVerticalScrollIndicator={false}
        >
          {/* 글자는 터치를 받을 이유가 없으니 통과시킨다 — 그래야 긴 글도 손가락으로 잘 밀린다. */}
          <View pointerEvents="none">
            <Text style={[styles.question, typeScale(card.front)]}>{card.front}</Text>

            {revealed && hasBack && (
              <Animated.View
                style={{
                  opacity: reveal,
                  transform: [
                    { translateY: reveal.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) },
                  ],
                }}
              >
                <View style={styles.rule} />
                <Text style={[styles.answer, typeScale(card.back, { answer: true })]}>{card.back}</Text>
              </Animated.View>
            )}
          </View>
        </ScrollView>
      </Animated.View>

      {revealed || !hasBack ? (
        <View style={styles.gradeRow}>
          {GRADES.map((g) => {
            const preview = schedule(card, g.key);
            return (
              <Pressable
                key={g.key}
                onPress={() => grade(g.key)}
                style={({ pressed }) => [styles.gradeButton, pressed && { backgroundColor: colors.surfaceHigh }]}
              >
                <Text style={[styles.gradeLabel, { color: g.color }]}>{g.label}</Text>
                <Text style={styles.gradeHint}>{nextDueLabel({ due: preview.due })}</Text>
              </Pressable>
            );
          })}
        </View>
      ) : (
        <PrimaryButton text="답 보기" onPress={showAnswer} />
      )}
    </View>
  );
}

const SKY_UP = 64;

function createStyles(colors) {
  return StyleSheet.create({
  root: { flex: 1, paddingBottom: 6 },
  pressed: { opacity: 0.6 },

  sky: { flex: 1, minHeight: 160, alignItems: 'center', justifyContent: 'center', overflow: 'visible' },
  stars: { left: -20, top: -SKY_UP },
  headline: { fontFamily: font.bold, color: colors.text, fontSize: 32, lineHeight: 44, letterSpacing: -0.6, marginBottom: 14 },

  deckList: { flexGrow: 0, maxHeight: 224, marginBottom: 20 },
  deckRow: { flexDirection: 'row', alignItems: 'center', gap: 8, height: 56, borderTopWidth: 1, borderTopColor: colors.line },
  deckName: { flex: 1, fontFamily: font.semibold, color: colors.text, fontSize: 17 },
  deckCount: { fontFamily: font.semibold, color: colors.textDim, fontSize: 17 },

  topRow: { flexDirection: 'row', alignItems: 'center', gap: 12, height: 44 },
  close: { marginLeft: -4 },
  deckTag: { flex: 1, fontFamily: font.bold, color: colors.text, fontSize: 16 },
  progressText: { fontFamily: font.semibold, color: colors.textDim, fontSize: 14 },

  // 테두리는 화면 여백 쪽으로 조금 나가서 글 자리를 덜 뺏는다
  page: { flex: 1, marginHorizontal: -20, marginTop: 4, marginBottom: 6, paddingVertical: FRAME },
  scroll: { flex: 1 },
  scrollBody: { paddingTop: 14, paddingBottom: 20, paddingHorizontal: FRAME + 7 },
  question: { fontFamily: font.bold, color: colors.text, letterSpacing: -0.2 },
  rule: { height: 1, backgroundColor: colors.lineStrong, marginVertical: 26 },
  answer: { fontFamily: font.regular, color: colors.text },

  gradeRow: { flexDirection: 'row', gap: 8 },
  gradeButton: { flex: 1, alignItems: 'center', gap: 4, paddingVertical: 15, borderRadius: radius.md, backgroundColor: colors.surface },
  gradeLabel: { fontFamily: font.bold, fontSize: 17 },
  gradeHint: { fontFamily: font.regular, color: colors.textDim, fontSize: 12 },
  });
}
