import { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  BackHandler,
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import {
  MAX_LEVEL,
  addCard,
  addCardsFromText,
  addDeck,
  deckStats,
  deleteCard,
  deleteDeck,
  nextDueLabel,
  renameDeck,
  updateCard,
  useStore,
} from './store';
import { font, radius } from './theme';
import { useColors } from './themeStore';
import {
  Chip,
  EmptyState,
  GhostButton,
  IconButton,
  Label,
  MasteryMeter,
  PrimaryButton,
  Sheet,
} from './ui';

export default function DecksScreen() {
  const colors = useColors();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const state = useStore();
  const [openId, setOpenId] = useState(null);

  const [deckSheet, setDeckSheet] = useState(false);
  const [deckName, setDeckName] = useState('');
  const [renaming, setRenaming] = useState(null);

  const [cardSheet, setCardSheet] = useState(false);
  const [editing, setEditing] = useState(null);
  const [front, setFront] = useState('');
  const [back, setBack] = useState('');
  const [level, setLevel] = useState(0);

  const [bulkSheet, setBulkSheet] = useState(false);
  const [bulkText, setBulkText] = useState('');

  const [query, setQuery] = useState('');

  const deck = state.decks.find((d) => d.id === openId) || null;
  const cards = useMemo(
    () => state.cards.filter((c) => c.deckId === openId),
    [state.cards, openId]
  );
  // 앞면·뒷면 어디에 있든 찾는다. 띄어쓰기·대소문자는 무시해서 "부작위"와 "부 작위"도 같이 걸린다.
  const shownCards = useMemo(() => {
    const q = query.replace(/\s+/g, '').toLowerCase();
    if (!q) return cards;
    return cards.filter((c) =>
      `${c.front}${c.back || ''}`.replace(/\s+/g, '').toLowerCase().includes(q)
    );
  }, [cards, query]);

  const openDeck = (id) => {
    setQuery('');
    setOpenId(id);
  };

  // 과목 안에서 뒤로 가면 앱이 닫히지 않고 과목 목록으로 돌아간다.
  useEffect(() => {
    if (!openId) return undefined;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      setQuery('');
      setOpenId(null);
      return true;
    });
    return () => sub.remove();
  }, [openId]);

  const openCardSheet = (card) => {
    setEditing(card);
    setFront(card ? card.front : '');
    setBack(card ? card.back : '');
    setLevel(card ? card.level : 0);
    setCardSheet(true);
  };

  const saveCard = () => {
    if (!front.trim()) return;

    if (editing) {
      updateCard(editing.id, { front: front.trim(), back: back.trim(), level });
    } else {
      addCard(openId, front, back);
    }

    setCardSheet(false);
    setEditing(null);
    setFront('');
    setBack('');
    setLevel(0);
  };

  const confirmDeleteDeck = (target) => {
    const count = state.cards.filter((c) => c.deckId === target.id).length;
    Alert.alert(
      `'${target.name}' 삭제`,
      count ? `카드 ${count}장이 함께 삭제됩니다.` : '빈 과목을 삭제합니다.',
      [
        { text: '취소', style: 'cancel' },
        {
          text: '삭제',
          style: 'destructive',
          onPress: () => {
            deleteDeck(target.id);
            if (openId === target.id) setOpenId(null);
          },
        },
      ]
    );
  };

  /* ---------- 덱 목록 ---------- */

  if (!deck) {
    return (
      <View style={styles.root}>
        {state.decks.length === 0 ? (
          <EmptyState
            icon="folder-open-outline"
            title="과목을 만들어 보세요"
            body={'과목별로 카드를 나누면\n오늘 외울 카드도 과목별로 볼 수 있습니다.'}
          />
        ) : (
          <FlatList
            data={state.decks}
            keyExtractor={(d) => d.id}
            contentContainerStyle={styles.list}
            renderItem={({ item }) => {
              const stats = deckStats(state, item.id);
              // 카드가 많을수록 아래에 깔린 장수가 늘어난다
              const under = stats.total === 0 ? 0 : stats.total <= 20 ? 1 : 2;
              return (
                <View style={{ paddingBottom: under * PEEK }}>
                  {under > 1 && <View style={[styles.pileCard, styles.pileBack]} />}
                  {under > 0 && <View style={[styles.pileCard, styles.pileMid, { bottom: (under - 1) * PEEK }]} />}
                  <Pressable
                    onPress={() => openDeck(item.id)}
                    style={({ pressed }) => [styles.deckTile, pressed && styles.tilePressed]}
                  >
                    <View style={styles.deckTop}>
                      <Text style={styles.deckName} numberOfLines={1}>
                        {item.name}
                      </Text>
                      <Pressable
                        onPress={() => {
                          setRenaming(item);
                          setDeckName(item.name);
                          setDeckSheet(true);
                        }}
                        hitSlop={12}
                        accessibilityLabel="과목 수정"
                      >
                        <Ionicons name="ellipsis-horizontal" size={18} color={colors.textFaint} />
                      </Pressable>
                    </View>

                    <View style={styles.deckFoot}>
                      <Text style={styles.deckMeta}>
                        {stats.total === 0
                          ? '아직 카드가 없어요'
                          : stats.due > 0
                            ? `카드 ${stats.total}장, 지금 볼 카드 ${stats.due}장`
                            : `카드 ${stats.total}장`}
                      </Text>
                      <Text style={styles.deckPercent}>{Math.round(stats.mastery * 100)}%</Text>
                    </View>
                  </Pressable>
                </View>
              );
            }}
            ItemSeparatorComponent={() => <View style={{ height: 18 }} />}
          />
        )}

        <GhostButton
          icon="add"
          text="새 과목"
          onPress={() => {
            setRenaming(null);
            setDeckName('');
            setDeckSheet(true);
          }}
        />

        <Sheet
          visible={deckSheet}
          title={renaming ? '과목 이름' : '새 과목'}
          onClose={() => setDeckSheet(false)}
        >
          <TextInput
            style={styles.input}
            value={deckName}
            onChangeText={setDeckName}
            placeholder="예: 노동법"
            placeholderTextColor={colors.textFaint}
            autoFocus
          />
          <PrimaryButton
            text="저장"
            style={styles.sheetButton}
            onPress={() => {
              if (renaming) renameDeck(renaming.id, deckName);
              else addDeck(deckName);
              setDeckSheet(false);
              setDeckName('');
            }}
          />
          {renaming && (
            <Pressable
              onPress={() => {
                setDeckSheet(false);
                confirmDeleteDeck(renaming);
              }}
              style={styles.deleteLink}
            >
              <Ionicons name="trash-outline" size={16} color={colors.danger} />
              <Text style={styles.deleteLinkText}>과목 삭제</Text>
            </Pressable>
          )}
        </Sheet>
      </View>
    );
  }

  /* ---------- 덱 상세 ---------- */

  const stats = deckStats(state, deck.id);

  return (
    <View style={styles.root}>
      <View style={styles.detailHead}>
        <IconButton icon="chevron-back" onPress={() => openDeck(null)} size={38} />
        <View style={styles.detailTitleWrap}>
          <Text style={styles.detailTitle} numberOfLines={1}>
            {deck.name}
          </Text>
          <Text style={styles.detailMeta}>
            {stats.due > 0 ? `카드 ${stats.total}장, 지금 볼 카드 ${stats.due}장` : `카드 ${stats.total}장`}
          </Text>
        </View>
      </View>

      {cards.length === 0 ? (
        <EmptyState
          icon="add-circle-outline"
          title="카드를 추가해 보세요"
          body={'앞면에 질문이나 키워드를 넣습니다.\n뒷면은 선택이라 비워둬도 됩니다.'}
        />
      ) : (
        <>
        <View style={styles.searchBar}>
          <Ionicons name="search" size={17} color={colors.textFaint} />
          <TextInput
            style={styles.searchInput}
            value={query}
            onChangeText={setQuery}
            placeholder="카드 검색"
            placeholderTextColor={colors.textFaint}
            returnKeyType="search"
            autoCorrect={false}
          />
          {query ? (
            <>
              <Text style={styles.searchCount}>{shownCards.length}장</Text>
              <Pressable onPress={() => setQuery('')} hitSlop={10}>
                <Ionicons name="close-circle" size={18} color={colors.textFaint} />
              </Pressable>
            </>
          ) : null}
        </View>

        {shownCards.length === 0 ? (
          <View style={styles.noResult}>
            <Ionicons name="search-outline" size={28} color={colors.textFaint} />
            <Text style={styles.noResultText}>'{query.trim()}'이(가) 들어간 카드가 없습니다</Text>
          </View>
        ) : (
        <FlatList
          data={shownCards}
          keyExtractor={(c) => c.id}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          contentContainerStyle={styles.list}
          renderItem={({ item }) => (
            <Pressable
              onPress={() => openCardSheet(item)}
              style={({ pressed }) => [styles.cardRow, pressed && styles.pressed]}
            >
              <View style={styles.cardBody}>
                <Text style={styles.cardFront} numberOfLines={2}>
                  {item.front}
                </Text>
                {item.back ? (
                  <Text style={styles.cardBack} numberOfLines={1}>
                    {item.back}
                  </Text>
                ) : null}
                <View style={styles.cardMetaRow}>
                  <MasteryMeter level={item.level} size="sm" />
                  <Text style={styles.cardMeta}>{nextDueLabel(item)}</Text>
                </View>
              </View>
            </Pressable>
          )}
        />
        )}
        </>
      )}

      <View style={styles.detailActions}>
        <PrimaryButton
          icon="add"
          text="카드 추가"
          onPress={() => openCardSheet(null)}
          style={styles.grow}
        />
        <GhostButton
          icon="documents-outline"
          text="여러 장"
          onPress={() => {
            setBulkText('');
            setBulkSheet(true);
          }}
          style={styles.bulkButton}
        />
      </View>

      <Sheet
        visible={cardSheet}
        title={editing ? '카드 수정' : '새 카드'}
        onClose={() => setCardSheet(false)}
      >
        <ScrollView showsVerticalScrollIndicator={false}>
          <Label>앞면</Label>
          <TextInput
            style={[styles.input, styles.inputTall]}
            value={front}
            onChangeText={setFront}
            placeholder="질문 또는 키워드"
            placeholderTextColor={colors.textFaint}
            multiline
          />

          <Label style={styles.sectionLabel}>뒷면 (선택)</Label>
          <TextInput
            style={[styles.input, styles.inputTall]}
            value={back}
            onChangeText={setBack}
            placeholder="비워두면 한 면짜리 카드가 됩니다"
            placeholderTextColor={colors.textFaint}
            multiline
          />

          {editing && (
            <>
              <Label style={styles.sectionLabel}>암기도</Label>
              <View style={styles.levelRow}>
                {Array.from({ length: MAX_LEVEL + 1 }, (_, i) => (
                  <Chip
                    key={i}
                    text={i === 0 ? '처음' : `${i}단계`}
                    active={level === i}
                    onPress={() => setLevel(i)}
                  />
                ))}
              </View>
            </>
          )}

          <PrimaryButton
            text="저장"
            onPress={saveCard}
            disabled={!front.trim()}
            style={styles.sheetButton}
          />

          {editing && (
            <Pressable
              onPress={() => {
                deleteCard(editing.id);
                setCardSheet(false);
              }}
              style={styles.deleteLink}
            >
              <Ionicons name="trash-outline" size={16} color={colors.danger} />
              <Text style={styles.deleteLinkText}>카드 삭제</Text>
            </Pressable>
          )}
        </ScrollView>
      </Sheet>

      <Sheet visible={bulkSheet} title="여러 장 한 번에" onClose={() => setBulkSheet(false)}>
        <Text style={styles.bulkHint}>
          한 줄에 한 장씩. 앞면과 뒷면은 탭이나 " - "로 나눕니다. 구분자가 없으면 앞면만
          있는 카드가 됩니다.
        </Text>

        <View style={styles.example}>
          <Text style={styles.exampleText}>거부처분 - 신청을 명시적으로 거절하는 행위</Text>
          <Text style={styles.exampleText}>부작위 - 아무런 처분을 하지 않는 것</Text>
        </View>

        <TextInput
          style={[styles.input, styles.bulkInput]}
          value={bulkText}
          onChangeText={setBulkText}
          placeholder="여기에 붙여넣기"
          placeholderTextColor={colors.textFaint}
          multiline
          textAlignVertical="top"
        />

        <PrimaryButton
          text="추가하기"
          style={styles.sheetButton}
          onPress={() => {
            const made = addCardsFromText(openId, bulkText);
            setBulkSheet(false);
            setBulkText('');
            if (made === 0) {
              Alert.alert('추가된 카드가 없습니다', '빈 줄만 있었는지 확인해 주세요.');
            }
          }}
        />
      </Sheet>
    </View>
  );
}

const PEEK = 9; // 아래 카드가 내다보이는 만큼

function createStyles(colors) {
  return StyleSheet.create({
  root: { flex: 1, gap: 12 },
  grow: { flex: 1 },
  pressed: { opacity: 0.85 },
  list: { paddingBottom: 4 },

  // 카드가 쌓인 더미. 아래 카드일수록 좁고 어둡다.
  pileCard: { position: 'absolute', height: 60, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.line },
  pileMid: { left: 12, right: 12, backgroundColor: colors.pileMid },
  pileBack: { left: 24, right: 24, bottom: 0, backgroundColor: colors.pileBack },
  deckTile: {
    height: 132,
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 18,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.tile,
  },
  tilePressed: { transform: [{ translateY: 3 }] },
  deckTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  deckName: { flex: 1, fontFamily: font.bold, color: colors.text, fontSize: 21, letterSpacing: -0.4 },
  deckFoot: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  deckMeta: { flex: 1, fontFamily: font.regular, color: colors.textDim, fontSize: 14 },
  deckPercent: { fontFamily: font.semibold, color: colors.text, fontSize: 15 },

  detailHead: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  detailTitleWrap: { flex: 1 },
  detailTitle: {
    fontFamily: font.bold,
    color: colors.text,
    fontSize: 23,
    lineHeight: 32,
  },
  detailMeta: { fontFamily: font.regular, color: colors.textDim, fontSize: 14, marginTop: 2 },

  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 44,
    paddingHorizontal: 14,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 0,
    color: colors.text,
    fontFamily: font.regular,
    fontSize: 14,
  },
  searchCount: { fontFamily: font.semibold, color: colors.accent, fontSize: 12 },
  noResult: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10, paddingBottom: 40 },
  noResultText: { fontFamily: font.regular, color: colors.textDim, fontSize: 13 },

  cardRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 14,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  cardBody: { flex: 1, gap: 5 },
  cardFront: { fontFamily: font.semibold, color: colors.text, fontSize: 16, lineHeight: 25 },
  cardBack: { fontFamily: font.regular, color: colors.textDim, fontSize: 14 },
  cardMetaRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 2 },
  cardMeta: { fontFamily: font.regular, color: colors.textFaint, fontSize: 13 },

  detailActions: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  bulkButton: { paddingHorizontal: 18 },

  input: {
    backgroundColor: colors.surfaceHigh,
    borderRadius: radius.md,
    paddingHorizontal: 15,
    paddingVertical: 14,
    color: colors.text,
    fontFamily: font.regular,
    fontSize: 15,
    marginTop: 8,
  },
  inputTall: { minHeight: 78, textAlignVertical: 'top' },
  sectionLabel: { marginTop: 20 },
  sheetButton: { marginTop: 22 },

  levelRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },

  deleteLink: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 16,
  },
  deleteLinkText: { fontFamily: font.semibold, color: colors.danger, fontSize: 14 },

  bulkHint: { fontFamily: font.regular, color: colors.textDim, fontSize: 13, lineHeight: 20 },
  example: {
    marginTop: 12,
    gap: 5,
    padding: 14,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceHigh,
  },
  exampleText: { fontFamily: font.regular, color: colors.textFaint, fontSize: 12 },
  bulkInput: { minHeight: 150, marginTop: 12 },
  });
}
