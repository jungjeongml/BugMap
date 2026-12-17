import { Check, Map, MessageCircle, Pencil, UserRound, UsersRound } from 'lucide-react-native';
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ComponentRef } from 'react';
import {
  AccessibilityInfo, ActivityIndicator, BackHandler, Platform, Pressable, ScrollView, StyleSheet,
  Text, View, useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { mapFlowColors as colors } from '../../../theme/tokens';
import { RecordRow } from '../RecordRow';
import type { MyCommunityPost, MyRecord, RecordsApi } from '../recordsApi';
import { BoardDetail } from '../../community/BoardDetail';
import { EditNicknameScreen } from './EditNicknameScreen';
import { communityPostKey, MyCommunityPostRow, MyCommunityPostScreen, useMyCommunityPosts } from './MyCommunityPosts';
import { myPageBold, myPageMedium, useMyPageFonts } from './myPageTypography';

type Counts = { observation: number; collection: number };
type Props = {
  api: RecordsApi;
  displayName: string;
  onSaveNickname: (displayName: string) => Promise<void>;
  onClose: () => void;
  onCommunity?: () => void;
  onLogin: () => void;
  onOpenRecord: (id: string) => void;
  active: boolean;
};

const menu = [
  { label: '지도', Icon: Map },
  { label: '커뮤니티', Icon: UsersRound },
  { label: '채팅', Icon: MessageCircle },
  { label: '마이', Icon: UserRound },
] as const;

type ListTab = 'records' | 'posts';

const savedMessage = '닉네임을 수정했어요.';

export function MyRecordsScreen({ api, displayName, onSaveNickname, onClose, onCommunity, onLogin, onOpenRecord, active }: Props) {
  const fontsReady = useMyPageFonts();
  const { width, fontScale } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [items, setItems] = useState<MyRecord[]>([]);
  const [counts, setCounts] = useState<Counts>();
  const [cursor, setCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const posts = useMyCommunityPosts(api);
  const [tab, setTab] = useState<ListTab>('records');
  const [selectedPost, setSelectedPost] = useState<MyCommunityPost>();
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const offsets = useRef<Record<ListTab, number>>({ records: 0, posts: 0 });
  const pendingOffset = useRef<number | null>(null);
  const [editing, setEditing] = useState(false);
  const [saved, setSaved] = useState(false);
  const request = useRef<AbortController | null>(null);
  const listLayer = useRef<ComponentRef<typeof View>>(null);
  const editButton = useRef<ComponentRef<typeof Pressable>>(null);
  const compact = width < 360 || fontScale > 1.2;

  const load = useCallback(async (next?: string) => {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setLoading(true);
    setFailed(false);
    try {
      const page = await api.mine(next, controller.signal);
      if (controller.signal.aborted) return;
      setItems(previous => next ? [...previous, ...page.items.filter(item => !previous.some(existing => existing.id === item.id))] : page.items);
      setCounts(page.counts);
      setCursor(page.nextCursor);
    } catch {
      if (!controller.signal.aborted) setFailed(true);
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    void load();
    return () => request.current?.abort();
  }, [load]);

  useEffect(() => {
    if (!active || editing || selectedPost || Platform.OS === 'web') return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      onClose();
      return true;
    });
    return () => subscription.remove();
  }, [active, editing, selectedPost, onClose]);

  useLayoutEffect(() => {
    if (Platform.OS === 'web' && listLayer.current instanceof HTMLElement) {
      listLayer.current.inert = editing || !!selectedPost || !active;
    }
  }, [editing, selectedPost, active, fontsReady]);

  useLayoutEffect(() => {
    if (pendingOffset.current === null) return;
    const frame = requestAnimationFrame(() => {
      const y = pendingOffset.current;
      if (y !== null) scroll.current?.scrollTo({ y, animated: false });
      pendingOffset.current = null;
    });
    return () => cancelAnimationFrame(frame);
  }, [tab]);

  function switchList(next: ListTab) {
    if (next === tab) return;
    pendingOffset.current = offsets.current[next];
    setTab(next);
  }

  const closePost = useCallback(() => setSelectedPost(undefined), []);

  useEffect(() => {
    if (!saved) return;
    const timeout = setTimeout(() => setSaved(false), 4000);
    return () => clearTimeout(timeout);
  }, [saved]);

  const closeEditor = useCallback(() => {
    setEditing(false);
    requestAnimationFrame(() => {
      const node = editButton.current;
      if (!node) return;
      if (Platform.OS === 'web') {
        if (node instanceof HTMLElement) node.focus();
      } else {
        AccessibilityInfo.sendAccessibilityEvent(node, 'focus');
      }
    });
  }, []);

  function savedNickname() {
    closeEditor();
    setSaved(true);
    if (Platform.OS !== 'web') AccessibilityInfo.announceForAccessibility(savedMessage);
  }

  if (!fontsReady) return <View style={styles.screen}><ActivityIndicator color={colors.primary} /></View>;

  const showSuccess = saved && active && !editing;
  const profile = <View style={[styles.profile, { paddingTop: Math.max(insets.top, 40) }]}>
    <Text accessibilityRole="header" style={styles.heading}>마이</Text>
    <View style={styles.avatar} accessible accessibilityRole="image" accessibilityLabel="기본 프로필 이미지">
      <UserRound size={38} color={colors.primary} />
    </View>
    <Pressable ref={editButton} accessibilityRole="button" accessibilityLabel="닉네임 수정"
      onPress={() => { setSaved(false); setEditing(true); }} style={styles.edit}>
      <Text style={styles.nickname}>{displayName}</Text>
      <Pencil size={16} color={colors.primary} />
    </Pressable>
    <View style={styles.counts}>
      <Text style={styles.count}>관찰 {counts ? `${counts.observation}건` : '—'}</Text>
      <View style={styles.separator} />
      <Text style={styles.count}>채집 {counts ? `${counts.collection}건` : '—'}</Text>
    </View>
    <View accessibilityRole="tablist" accessibilityLabel="마이 목록" style={styles.tabFrame}>
      {([
        ['records', counts ? `내 기록 ${counts.observation + counts.collection}건` : '내 기록'],
        ['posts', posts.total === undefined ? '내 커뮤니티 글' : `내 커뮤니티 글 ${posts.total}건`],
      ] as const).map(([key, label]) => <Pressable key={key} accessibilityRole="tab"
        accessibilityState={{ selected: tab === key }} aria-selected={tab === key} style={[styles.listTab, tab === key && styles.listTabSelected]}
        onPress={() => switchList(key)}>
        <Text style={[styles.tabLabel, tab === key && styles.tabLabelSelected]}>{label}</Text>
      </Pressable>)}
    </View>
  </View>;

  const recordsSelected = tab === 'records';
  const listLoading = recordsSelected ? loading : posts.loading;
  const listFailed = recordsSelected ? failed : posts.failed;
  const listCursor = recordsSelected ? cursor : posts.cursor;
  const listLength = recordsSelected ? items.length : posts.items.length;
  const loadList = recordsSelected ? load : posts.load;
  const loadingLabel = recordsSelected ? '기록을 불러오는 중이에요.' : '글을 불러오는 중이에요.';
  const obscured = editing || !!selectedPost || !active;

  return <View style={styles.screen}>
    <View ref={listLayer} style={styles.screen} aria-hidden={obscured}
      pointerEvents={obscured ? 'none' : 'auto'}
      accessibilityElementsHidden={obscured} importantForAccessibility={obscured ? 'no-hide-descendants' : 'auto'}>
      {!compact && profile}
      <ScrollView testID="mine-feed" ref={scroll} style={styles.scroll} contentContainerStyle={styles.scrollContent}
        scrollEventThrottle={16} onScroll={event => {
          if (pendingOffset.current === null) offsets.current[tab] = Math.max(0, event.nativeEvent.contentOffset.y);
        }}>
        {compact && profile}
        <View style={styles.list}>
          {recordsSelected ? items.map(record => <RecordRow key={record.id} record={record} loadThumbnail={api.thumbnail}
            onPress={() => onOpenRecord(record.id)} showKind appearance="my-records" />) :
            posts.items.map(post => <MyCommunityPostRow key={communityPostKey(post)} post={post} onOpen={() => setSelectedPost(post)} />)}
          {listLoading && !listLength && <View style={styles.loadingPreview}>
            <Text accessibilityLiveRegion="polite" style={styles.message}>{loadingLabel}</Text>
            <View style={styles.skeletonRows} aria-hidden accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
              <View style={styles.skeletonRow}><View style={styles.skeletonLine} /></View>
              <View style={styles.skeletonRow}><View style={styles.skeletonLine} /></View>
            </View>
          </View>}
          {listLoading && listLength > 0 && <View style={styles.loadingMore}>
            <ActivityIndicator size="small" color={colors.primary} />
            <Text accessibilityLiveRegion="polite" style={styles.message}>{loadingLabel}</Text>
          </View>}
          {!listLoading && listFailed && <View style={styles.feedback}>
            <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={styles.message}>
              {recordsSelected ? '기록을 불러오지 못했어요.' : '글을 불러오지 못했어요.'}
            </Text>
            <Pressable accessibilityRole="button" onPress={() => void loadList(listCursor ?? undefined)} style={styles.secondaryButton}>
              <Text style={styles.secondaryLabel}>다시 시도</Text>
            </Pressable>
          </View>}
          {!listLoading && !listFailed && !listLength && <View style={styles.feedback}>
            <Text accessibilityLiveRegion="polite" style={styles.message}>{recordsSelected ? '아직 발견·채집 기록이 없어요.' : '아직 작성한 글이 없어요.'}</Text>
          </View>}
          {!listLoading && !listFailed && listCursor && <Pressable accessibilityRole="button" style={styles.secondaryButton} onPress={() => void loadList(listCursor)}>
            <Text style={styles.secondaryLabel}>더 보기</Text>
          </Pressable>}
        </View>
      </ScrollView>
      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 34) }]}>
        <View accessibilityRole="tablist" style={styles.menu}>
          {menu.map(({ label, Icon }) => {
            const selected = label === '마이';
            const disabled = (label === '커뮤니티' && !onCommunity) || label === '채팅';
            const color = selected ? colors.primary : colors.textSecondary;
            return <Pressable key={label} accessibilityRole="tab" accessibilityState={{ selected, disabled }}
              disabled={disabled} onPress={label === '지도' ? onClose : label === '커뮤니티' ? onCommunity : undefined}
              style={[styles.menuTab, selected && styles.menuSelected]}>
              <Icon color={color} size={20} />
              <Text style={[styles.menuLabel, { color }]}>{label}</Text>
            </Pressable>;
          })}
        </View>
      </View>
    </View>
    <View pointerEvents="none" style={[styles.successOverlay, { top: Math.max(insets.top, 40) + 5 }]}>
      <View style={styles.successRail}>
        <View style={showSuccess && styles.successVisible}>
          {showSuccess && <Check size={14} color={colors.primary} />}
          <Text accessibilityLiveRegion="polite" style={styles.successLabel}>{showSuccess ? savedMessage : ''}</Text>
        </View>
      </View>
    </View>
    {selectedPost && <View style={StyleSheet.absoluteFill}>
      {onCommunity ? <BoardDetail api={api.board} target={selectedPost} onClose={closePost} onLogin={onLogin} />
        : <MyCommunityPostScreen api={api} post={selectedPost} onClose={closePost} />}
    </View>}
    {editing && <View style={StyleSheet.absoluteFill}>
      <EditNicknameScreen displayName={displayName} onCancel={closeEditor} onSave={onSaveNickname} onSuccess={savedNickname} />
    </View>}
  </View>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  profile: { width: '100%', maxWidth: 480, alignSelf: 'center', alignItems: 'center', paddingHorizontal: 20 },
  heading: { alignSelf: 'stretch', color: colors.text, ...myPageBold, fontSize: 24, lineHeight: 32 },
  avatar: {
    marginTop: 12, width: 80, height: 80, borderRadius: 40, alignItems: 'center', justifyContent: 'center',
    backgroundColor: colors.activeTabSurface, borderColor: colors.activeTabBorder, borderWidth: 1,
  },
  edit: {
    marginTop: 4, minHeight: 44, maxWidth: '100%', flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 10,
  },
  nickname: { color: colors.text, ...myPageBold, textAlign: 'center', fontSize: 21, lineHeight: 26, flexShrink: 1 },
  counts: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap', gap: 20, marginTop: 10 },
  count: { color: colors.textSecondary, ...myPageMedium, fontSize: 14, lineHeight: 20 },
  separator: { height: 15, width: 1, backgroundColor: colors.mapPanelBorder },
  tabFrame: {
    alignSelf: 'stretch', flexDirection: 'row', marginTop: 22, padding: 1,
    borderColor: colors.mapPanelBorder, borderWidth: 1, borderRadius: 14, backgroundColor: colors.observationMarkerSurface,
  },
  listTab: {
    flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center',
    borderColor: 'transparent', borderWidth: 1, borderRadius: 12, paddingHorizontal: 6, paddingVertical: 6,
  },
  listTabSelected: { borderColor: colors.activeTabBorder, backgroundColor: colors.activeTabSurface },
  tabLabel: { color: colors.textSecondary, ...myPageMedium, fontSize: 14, lineHeight: 20, textAlign: 'center' },
  tabLabelSelected: { color: colors.primary, ...myPageBold },
  scroll: { flex: 1 },
  scrollContent: { paddingBottom: 20 },
  list: { alignSelf: 'center', width: '100%', maxWidth: 480, paddingHorizontal: 20, paddingTop: 28, gap: 6 },
  loadingPreview: { gap: 20 },
  skeletonRows: { gap: 12 },
  skeletonRow: {
    height: 68, borderWidth: 1, borderRadius: 16, borderColor: colors.mapPanelBorder,
    backgroundColor: colors.observationDetailSurface, paddingHorizontal: 13, paddingTop: 23,
  },
  skeletonLine: { width: 142, maxWidth: '100%', height: 10, borderRadius: 5, backgroundColor: colors.photoTile },
  loadingMore: { minHeight: 80, flexDirection: 'row', alignItems: 'center', gap: 10 },
  feedback: { paddingTop: 26, alignItems: 'flex-start', gap: 20 },
  message: { color: colors.textSecondary, ...myPageMedium, fontSize: 15, lineHeight: 24, flexShrink: 1 },
  secondaryButton: {
    minHeight: 48, minWidth: 125, alignSelf: 'flex-start', paddingHorizontal: 14, paddingVertical: 8,
    borderRadius: 14, borderWidth: 1, borderColor: colors.activeTabBorder, backgroundColor: colors.activeTabSurface,
    alignItems: 'center', justifyContent: 'center',
  },
  secondaryLabel: { color: colors.primary, ...myPageBold, fontSize: 15, lineHeight: 21 },
  successOverlay: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  successRail: { width: '100%', maxWidth: 480, paddingHorizontal: 20, alignItems: 'flex-end' },
  successVisible: {
    width: 212, maxWidth: '75%', minHeight: 35, flexDirection: 'row', alignItems: 'center', gap: 8,
    paddingHorizontal: 13, paddingVertical: 6, borderRadius: 12, borderWidth: 1,
    borderColor: colors.activeTabBorder, backgroundColor: colors.activeTabSurface,
  },
  successLabel: { color: colors.primary, ...myPageMedium, fontSize: 13, lineHeight: 18, flexShrink: 1 },
  footer: { borderTopWidth: 1, borderColor: colors.mapPanelBorder, backgroundColor: colors.mapPanel },
  menu: {
    flexDirection: 'row', width: '100%', maxWidth: 480, alignSelf: 'center', alignItems: 'stretch',
    minHeight: 65, paddingHorizontal: 16, paddingTop: 7, paddingBottom: 8, gap: 6,
  },
  menuTab: { flex: 1, minHeight: 50, borderWidth: 1, borderColor: 'transparent', borderRadius: 16, justifyContent: 'center', alignItems: 'center', gap: 3 },
  menuSelected: { borderColor: colors.activeTabBorder, backgroundColor: colors.activeTabSurface },
  menuLabel: { ...myPageMedium, fontSize: 11, lineHeight: 15, textAlign: 'center' },
});
