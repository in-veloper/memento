import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';

import { dueCards, gradeCard, nextDueLabel, schedule, useStore } from './store';
import { font, radius } from './theme';
import { useColors } from './themeStore';
import { Chip, EmptyState, MasteryMeter, PrimaryButton } from './ui';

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
      return { fontSize, lineHeight, textAlign: length > 90 ? 'left' : 'center' };
    }
  }

  return {
    fontSize: answer ? 14 : 16,
    lineHeight: answer ? 22 : 26,
    textAlign: 'left',
  };
}

export default function TodayScreen({ onGoDecks }) {
  const colors = useColors();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const GRADES = useMemo(
    () => [
      { key: 'again', label: '다시', color: colors.again },
      { key: 'hard', label: '애매', color: colors.hard },
      { key: 'good', label: '완벽', color: colors.good },
    ],
    [colors]
  );
  const state = useStore();
  const [deckId, setDeckId] = useState(null);
  const [session, setSession] = useState([]);
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [done, setDone] = useState(0);

  const reveal = useRef(new Animated.Value(0)).current;
  const enter = useRef(new Animated.Value(1)).current;

  const queue = useMemo(() => dueCards(state, deckId), [state, deckId]);

  const deckCounts = useMemo(() => {
    const now = Date.now();
    const counts = {};
    state.cards.forEach((c) => {
      if (c.due <= now) counts[c.deckId] = (counts[c.deckId] || 0) + 1;
    });
    return counts;
  }, [state.cards]);

  const startSession = useCallback(() => {
    setSession(queue.map((c) => c.id));
    setIndex(0);
    setDone(0);
    setRevealed(false);
    reveal.setValue(0);
  }, [queue, reveal]);

  useEffect(() => {
    setSession([]);
    setIndex(0);
    setDone(0);
    setRevealed(false);
    reveal.setValue(0);
  }, [deckId, reveal]);

  const card = state.cards.find((c) => c.id === session[index]) || null;
  const deck = card ? state.decks.find((d) => d.id === card.deckId) : null;
  const hasBack = Boolean(card && card.back);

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
        body={'덱 탭에서 과목을 만들고 카드를 추가하면\n오늘 외울 카드가 여기 모입니다.'}
      />
    );
  }

  if (!card) {
    const finished = session.length > 0;
    const waiting = queue.length > 0;

    const byDeck = state.decks
      .map((d) => ({ id: d.id, name: d.name, count: queue.filter((c) => c.deckId === d.id).length }))
      .filter((d) => d.count > 0 && (deckId === null || d.id === deckId))
      .sort((a, b) => b.count - a.count)
      .slice(0, 4);

    // 앱 아이콘처럼 부채꼴로 겹친 카드. 맨 앞 카드에 오늘 몫을 적는다.
    return (
      <View style={styles.root}>
        <View style={styles.fan}>
          <View style={[styles.sheet, styles.sheetBack]} />
          <View style={[styles.sheet, styles.sheetMid]} />
          <Pressable
            onPress={finished || waiting ? startSession : onGoDecks}
            style={({ pressed }) => [styles.sheet, styles.sheetFront, pressed && { opacity: 0.94 }]}
          >
            <Text style={styles.frontHead}>
              {finished ? '복습 완료' : waiting ? '오늘 외울 카드' : '오늘 몫 완료'}
            </Text>
            <View style={styles.paperRule} />
            <View style={styles.frontCenter}>
              <Text style={styles.frontNumber} adjustsFontSizeToFit numberOfLines={1}>
                {finished ? done : queue.length}
                <Text style={styles.frontUnit}>장</Text>
              </Text>
            </View>
            {finished || !waiting ? (
              <Text style={styles.frontNote}>다음 복습은 간격에 맞춰 다시 올라옵니다.</Text>
            ) : (
              byDeck.map((d) => (
                <View key={d.id} style={styles.frontRow}>
                  <Text style={styles.frontDeck} numberOfLines={1}>{d.name}</Text>
                  <Text style={styles.frontCount}>{d.count}</Text>
                </View>
              ))
            )}
          </Pressable>
        </View>

        <PrimaryButton
          icon={finished ? 'refresh' : waiting ? 'play' : 'albums'}
          text={finished ? '한 번 더 돌기' : waiting ? '시작하기' : '덱 관리로 가기'}
          onPress={finished || waiting ? startSession : onGoDecks}
        />
      </View>
    );
  }

  const progress = session.length ? done / session.length : 0;

  return (
    <View style={styles.root}>
      <View style={styles.topRow}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipRow}
        >
          <Chip text="전체" active={deckId === null} onPress={() => setDeckId(null)} />
          {state.decks.map((d) => (
            <Chip
              key={d.id}
              text={d.name}
              active={deckId === d.id}
              count={deckCounts[d.id] || 0}
              onPress={() => setDeckId(d.id)}
            />
          ))}
        </ScrollView>
      </View>

      <View style={styles.progressRow}>
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${progress * 100}%` }]} />
        </View>
        <Text style={styles.progressText}>
          {done} / {session.length}
        </Text>
      </View>

      {/* 아이콘처럼 카드가 겹쳐 쌓인 모습. 맨 앞 카드만 flex 로 공간을 채운다. */}
      <View style={styles.stack}>
        <View style={styles.ghostBack} />
        <View style={styles.ghostFront} />

        <Animated.View
          style={[
            styles.cardShadow,
            {
              opacity: enter,
              transform: [
                {
                  scale: enter.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.96, 1],
                  }),
                },
              ],
            },
          ]}
        >
          {/* 안드로이드는 elevation 이 있는 View 를 overflow 설정과 상관없이 자기 경계에서
              잘라버린다. 그림자 껍질과 내용을 분리해 둔다. */}
          <View style={styles.card}>
            <View style={styles.cardBody}>
              <View style={styles.cardHead}>
                <Text style={styles.deckTag}>{deck?.name || '미분류'}</Text>
                <MasteryMeter level={card.level} size="sm" onPaper />
              </View>
              <View style={styles.paperRule} />

              <ScrollView
                style={styles.cardScrollView}
                contentContainerStyle={styles.cardScroll}
                showsVerticalScrollIndicator={false}
              >
                {/* flexGrow:1 과 justifyContent:'center' 를 contentContainerStyle 에 같이
                    걸면 내용 높이를 잘못 재서 스크롤이 막힌다. 가운데 정렬은 한 겹 안쪽에서.
                    글자는 터치를 받을 이유가 없으니 아예 통과시킨다. */}
                <View style={styles.cardScrollInner} pointerEvents="none">
                  <Text style={[styles.question, typeScale(card.front)]}>{card.front}</Text>

                  {revealed && hasBack && (
                    <Animated.View
                      style={[
                        styles.answerBlock,
                        {
                          opacity: reveal,
                          transform: [
                            {
                              translateY: reveal.interpolate({
                                inputRange: [0, 1],
                                outputRange: [10, 0],
                              }),
                            },
                          ],
                        },
                      ]}
                    >
                      <View style={styles.rule} />
                      <Text style={[styles.answer, typeScale(card.back, { answer: true })]}>
                        {card.back}
                      </Text>
                    </Animated.View>
                  )}
                </View>
              </ScrollView>

              <Pressable
                onPress={showAnswer}
                disabled={revealed || !hasBack}
                hitSlop={10}
                style={({ pressed }) => [
                  styles.cardHintTap,
                  pressed && !revealed && hasBack && styles.pressed,
                ]}
              >
                <Text style={styles.cardHint}>
                  {revealed || !hasBack
                    ? card.reps > 0
                      ? `${card.reps}번째 복습`
                      : '첫 복습'
                    : '탭하면 답이 나옵니다'}
                </Text>
              </Pressable>
            </View>
          </View>
        </Animated.View>
      </View>

      {revealed || !hasBack ? (
        <View style={styles.gradeRow}>
          {GRADES.map((g) => {
            const preview = schedule(card, g.key);
            return (
              <Pressable
                key={g.key}
                onPress={() => grade(g.key)}
                style={({ pressed }) => [
                  styles.gradeButton,
                  pressed && { backgroundColor: colors.surfaceHigh },
                ]}
              >
                <View style={[styles.gradeDot, { backgroundColor: g.color }]} />
                <Text style={[styles.gradeLabel, { color: g.color }]}>{g.label}</Text>
                <Text style={styles.gradeHint}>{nextDueLabel({ due: preview.due })}</Text>
              </Pressable>
            );
          })}
        </View>
      ) : (
        <PrimaryButton icon="eye-outline" text="답 보기" onPress={showAnswer} />
      )}
    </View>
  );
}

function createStyles(colors) {
  return StyleSheet.create({
  root: { flex: 1, gap: 12 },

  topRow: { flexDirection: 'row', alignItems: 'center' },
  chipRow: { gap: 8, paddingRight: 4 },

  progressRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  progressTrack: {
    flex: 1,
    height: 3,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceHigh,
    overflow: 'hidden',
  },
  progressFill: { height: 3, borderRadius: radius.pill, backgroundColor: colors.accent },
  progressText: { fontFamily: font.semibold, color: colors.textFaint, fontSize: 12 },

  stack: { flex: 1, paddingBottom: 12 },
  ghostBack: {
    position: 'absolute',
    left: 22,
    right: 22,
    top: 14,
    bottom: 0,
    borderRadius: radius.xl,
    backgroundColor: colors.paperBack,
  },
  ghostFront: {
    position: 'absolute',
    left: 11,
    right: 11,
    top: 7,
    bottom: 6,
    borderRadius: radius.xl,
    backgroundColor: colors.paperMid,
  },

  // 그림자 전용 껍질. elevation 이 있으면 안드로이드가 이 View 경계에서 자식을 잘라버린다.
  cardShadow: {
    flex: 1,
    borderRadius: radius.xl,
    backgroundColor: colors.paper,
    elevation: 4,
    shadowColor: '#0B0D22',
    shadowOpacity: 0.22,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 6 },
  },
  card: {
    flex: 1,
    borderRadius: radius.xl,
    backgroundColor: colors.paper,
    overflow: 'hidden',
  },
  cardBody: { flex: 1, paddingHorizontal: 22, paddingTop: 18, paddingBottom: 16 },

  cardScrollView: { flex: 1 },
  cardScroll: { flexGrow: 1, paddingVertical: 20 },
  cardScrollInner: { flex: 1, justifyContent: 'center' },

  cardHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  deckTag: {
    fontFamily: font.bold,
    color: colors.paperAccent,
    fontSize: 14,
  },

  question: { fontFamily: font.semibold, color: colors.paperInk, letterSpacing: -0.4 },

  answerBlock: { marginTop: 22, alignItems: 'center' },
  rule: {
    width: 40,
    height: 1,
    backgroundColor: colors.paperLine,
    marginBottom: 18,
  },
  answer: { fontFamily: font.regular, color: colors.paperInk },

  cardHintTap: { paddingVertical: 4 },
  pressed: { opacity: 0.5 },
  cardHint: {
    fontFamily: font.regular,
    color: colors.paperDim,
    fontSize: 12,
    textAlign: 'center',
  },

  gradeRow: { flexDirection: 'row', gap: 9 },
  gradeButton: {
    flex: 1,
    alignItems: 'center',
    gap: 5,
    paddingVertical: 14,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
  },
  gradeDot: { width: 7, height: 7, borderRadius: radius.pill },
  gradeLabel: { fontFamily: font.bold, fontSize: 14 },
  gradeHint: { fontFamily: font.regular, color: colors.textFaint, fontSize: 10 },

  // 부채꼴 카드
  fan: { flex: 1, marginHorizontal: 14, marginTop: 22, marginBottom: 26 },
  sheet: { ...StyleSheet.absoluteFill, borderRadius: 26 },
  sheetBack: { backgroundColor: colors.paperBack, transform: [{ rotate: '5.5deg' }, { translateX: 6 }] },
  sheetMid: { backgroundColor: colors.paperMid, transform: [{ rotate: '-4deg' }, { translateX: -4 }] },
  sheetFront: { backgroundColor: colors.paper, paddingHorizontal: 24, paddingTop: 20, paddingBottom: 20 },
  frontHead: { fontFamily: font.bold, color: colors.paperAccent, fontSize: 16 },
  // 색인 카드의 머리줄
  paperRule: { height: 2, backgroundColor: colors.paperLine, marginTop: 12, borderRadius: 1 },
  frontCenter: { flex: 1, justifyContent: 'center' },
  frontNumber: { fontFamily: font.bold, color: colors.paperInk, fontSize: 128, letterSpacing: -7, textAlign: 'center' },
  frontUnit: { fontSize: 34, letterSpacing: 0 },
  frontNote: { fontFamily: font.regular, color: colors.paperDim, fontSize: 14, textAlign: 'center' },
  frontRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderTopWidth: 1, borderTopColor: colors.paperLine },
  frontDeck: { flex: 1, fontFamily: font.semibold, color: colors.paperInk, fontSize: 15 },
  frontCount: { fontFamily: font.bold, color: colors.paperAccent, fontSize: 16 },
  });
}
