import { Check, Map, MessageCircle, Search, SlidersHorizontal, UserRound, UsersRound, X } from 'lucide-react-native';
import { type ComponentRef, type ReactNode, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { BackHandler, Keyboard, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { mapFlowColors as c } from '../../theme/tokens';
import { RecordFeedback } from '../records/RecordScreen';
import type { BoardApi, BoardPost, Filters, Target } from './boardApi';
import { BoardDetail } from './BoardDetail';
import { FiltersSheet } from './FiltersSheet';
import { Action, dateLabel, Expired, Photo, Price, prices, s, statuses } from './shared';
import { usePages } from './usePages';

const boards = { 'free-post': '자유게시판', adoption: '분양 게시판' };
type Kind = Target['kind'];

// Preserve each native scroll view and its loaded pages for this visit only.
function Layer({ active, children }: { active: boolean; children: ReactNode }) {
  const ref = useRef<ComponentRef<typeof View>>(null);
  useLayoutEffect(() => {
    if (Platform.OS === 'web' && ref.current instanceof HTMLElement) ref.current.inert = !active;
  }, [active]);
  return <View ref={ref} aria-hidden={!active} accessibilityElementsHidden={!active}
    importantForAccessibility={active ? 'auto' : 'no-hide-descendants'} pointerEvents={active ? 'auto' : 'none'}
    style={[StyleSheet.absoluteFill, !active && { opacity: 0 }]}>{children}</View>;
}

function Card({ post, open }: { post: BoardPost; open: () => void }) {
  const adoption = post.kind === 'adoption';
  return <Pressable accessibilityRole="button" accessibilityLabel={post.title} onPress={open}
    style={({ pressed }) => [s.card, s.row, pressed && s.pressed]}>
    {adoption && <Photo uri={post.photoUrls[0]} label={post.title} width={76} height={76} />}
    <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
      <Text numberOfLines={2} style={s.title}>{post.title}</Text>
      {adoption ? <>
        <Text style={s.meta}>{[post.speciesLabel, post.regionLabel].filter(Boolean).join(' · ')}</Text>
        <Price post={post} />
      </> : <>
        <Text numberOfLines={2} style={s.body}>{post.body}</Text>
        <View style={[s.wrap, s.spread]}>
          <Text style={s.meta}>{post.authorName} · {dateLabel(post.createdAt)}</Text>
          <View style={s.row}><MessageCircle size={15} color={c.textSecondary} /><Text style={s.meta}>댓글 {post.commentCount}</Text></View>
        </View>
      </>}
    </View>
  </Pressable>;
}

function Feed({ kind, api, open, onLogin }: {
  kind: Kind; api: BoardApi; open: (post: Target) => void; onLogin: () => void;
}) {
  const adoption = kind === 'adoption';
  const placeholder = adoption ? '곤충 이름이나 제목 검색' : '제목이나 본문 검색';
  const [draft, setDraft] = useState('');
  const [focused, setFocused] = useState(false);
  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState<Filters>({});
  const [sheet, setSheet] = useState(false);
  const list = useRef<ComponentRef<typeof ScrollView>>(null);
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  const fetchPage = useCallback((cursor: string | undefined, signal: AbortSignal) =>
    api.page(kind, query, filters, cursor, signal), [api, kind, query, filters]);
  const page = usePages(fetchPage);
  const tags = [filters.listingType && prices[filters.listingType], filters.status && statuses[filters.status], filters.region].filter(Boolean);
  const filtered = !!query || tags.length > 0;
  function search(value: string, next: Filters) {
    Keyboard.dismiss();
    input.current?.blur();
    setFocused(false);
    setDraft(value.trim());
    setQuery(value.trim());
    setFilters(next);
    setSheet(false);
    list.current?.scrollTo({ y: 0, animated: false });
  }
  if (page.failure === 401) return <Expired onLogin={onLogin} />;
  return <>
    <ScrollView ref={list} testID={kind + '-feed'} keyboardShouldPersistTaps="handled" style={s.screen}
      contentContainerStyle={[s.content, { paddingTop: 8 }]}>
      <View style={s.row}>
        <View style={[s.row, styles.search, focused && { borderColor: c.primary }]}>
          <Pressable accessibilityLabel="검색 실행" accessibilityRole="button" style={styles.icon}
            onPress={() => search(draft, filters)}><Search size={19} color={c.textSecondary} /></Pressable>
          <TextInput ref={input} accessibilityLabel={placeholder} value={draft} onChangeText={setDraft}
            returnKeyType="search" onSubmitEditing={() => search(draft, filters)} onFocus={() => setFocused(true)}
            maxLength={100} style={[s.body, { flex: 1, minWidth: 0, minHeight: 46 }]}
            placeholder={placeholder} placeholderTextColor={c.textPlaceholder} />
          {!!draft && <Pressable accessibilityLabel="검색어 지우기" accessibilityRole="button" style={styles.icon}
            onPress={() => search('', filters)}><X size={17} color={c.text} /></Pressable>}
        </View>
        {adoption && !focused && <Pressable accessibilityLabel="분양 필터" accessibilityRole="button" onPress={() => setSheet(true)}
          style={[s.action, s.row, { paddingHorizontal: 10 }, !!tags.length && { borderColor: c.primary }]}>
          <SlidersHorizontal color={c.primary} size={17} /><Text style={s.label}>{tags.length ? '필터 ' + tags.length : '필터'}</Text>
        </Pressable>}
      </View>
      {focused && <View style={s.wrap}>
        <Action label="취소" onPress={() => { input.current?.blur(); setFocused(false); setDraft(query); }} />
        <View style={{ flex: 1 }}><Action primary label="검색" onPress={() => search(draft, filters)} /></View>
      </View>}
      {!focused && <>
      <View style={[s.wrap, s.spread]}>
        <Text style={s.meta}>{filtered ? [query && '“' + query + '” 검색 결과', ...tags].filter(Boolean).join(' · ') : '최신순'}</Text>
        {filtered && <Action label="조건 지우기" onPress={() => search('', {})} />}
      </View>
      {page.items.map(post => <Card key={post.id} post={post} open={() => open({ id: post.id, kind })} />)}
      {page.loading ? <>
        {!page.items.length && [0, 1, 2].map(i => <View key={i} style={[s.card, { height: 92 }]} />)}
        <RecordFeedback text={page.items.length ? '게시글을 더 불러오는 중이에요.' : '게시글을 불러오는 중이에요.'} />
      </> : page.failure ? <RecordFeedback retry={page.more} text={page.items.length ? '더 불러오지 못했어요.' :
        filtered ? '검색 결과를 불러오지 못했어요.' : '게시글을 불러오지 못했어요.'} /> :
        !page.items.length ? <View style={s.message}>
          <Text style={s.title}>{filtered ? '조건에 맞는 글이 없어요.' : '아직 게시글이 없어요.'}</Text>
          {filtered && <Action label="조건 바꾸기" onPress={() => adoption ? setSheet(true) : input.current?.focus()} />}
        </View> : page.nextCursor && <Action label="더 보기" onPress={page.more} />}
      </>}
    </ScrollView>
    {sheet && <FiltersSheet initial={filters} close={() => setSheet(false)} apply={next => search(query, next)} />}
  </>;
}

export function CommunityScreen({ api, onMap, onMine, onLogin }: {
  api: BoardApi; onMap: () => void; onMine: () => void; onLogin: () => void;
}) {
  const [kind, setKind] = useState<Kind>('free-post');
  const [visited, setVisited] = useState(false);
  const [post, setPost] = useState<Target>();
  useEffect(() => {
    if (post) return;
    const back = BackHandler.addEventListener('hardwareBackPress', () => { onMap(); return true; });
    return () => back.remove();
  }, [post, onMap]);
  return <View style={StyleSheet.absoluteFill}>
    <Layer active={!post}>
      <SafeAreaView style={s.screen}>
        <View style={s.column}>
          <View style={{ paddingHorizontal: 16, paddingTop: 10, gap: 12 }}>
            <Text accessibilityRole="header" style={s.heading}>커뮤니티</Text>
            <View accessibilityRole="tablist" style={styles.tabs}>
              {(Object.keys(boards) as Kind[]).map(key => <Pressable key={key} accessibilityRole="tab" accessibilityState={{ selected: key === kind }}
                aria-selected={key === kind} onPress={() => { Keyboard.dismiss(); setKind(key); if (key === 'adoption') setVisited(true); }}
                style={[styles.tab, key === kind && styles.selected]}>
                {key === kind && <Check size={16} color={c.primary} />}
                <Text style={[s.label, key === kind && { color: c.primary }]}>{boards[key]}</Text>
              </Pressable>)}
            </View>
          </View>
          <View style={{ flex: 1 }}>
            <Layer active={kind === 'free-post'}><Feed kind="free-post" api={api} open={setPost} onLogin={onLogin} /></Layer>
            {visited && <Layer active={kind === 'adoption'}><Feed kind="adoption" api={api} open={setPost} onLogin={onLogin} /></Layer>}
          </View>
          <View accessibilityRole="tablist" style={styles.footer}>
            {([{ label: '지도', Icon: Map, onPress: onMap }, { label: '커뮤니티', Icon: UsersRound },
              { label: '채팅', Icon: MessageCircle }, { label: '마이', Icon: UserRound, onPress: onMine }]).map(({ label, Icon, onPress }) => {
              const selected = label === '커뮤니티';
              const color = selected ? c.primary : c.textSecondary;
              return <Pressable key={label} accessibilityRole="tab" accessibilityState={{ selected, disabled: label === '채팅' }}
                disabled={label === '채팅'} onPress={onPress} style={[styles.nav, selected && styles.selected]}>
                <Icon size={21} color={color} /><Text style={{ color, fontSize: 12, textAlign: 'center' }}>{label}</Text>
              </Pressable>;
            })}
          </View>
        </View>
      </SafeAreaView>
    </Layer>
    {post && <View style={StyleSheet.absoluteFill}><BoardDetail api={api} target={post} onClose={() => setPost(undefined)} onLogin={onLogin} /></View>}
  </View>;
}

const styles = StyleSheet.create({
  search: { flex: 1, minHeight: 48, gap: 0, backgroundColor: c.searchSurface, borderWidth: 1, borderColor: c.searchBorder, borderRadius: 16 },
  icon: { width: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  tabs: { flexDirection: 'row', backgroundColor: c.observationDetailSurface, borderRadius: 16, padding: 4 },
  tab: { flex: 1, flexDirection: 'row', minHeight: 44, gap: 5, alignItems: 'center', justifyContent: 'center', padding: 6 },
  selected: { backgroundColor: c.observationFill, borderRadius: 13 },
  footer: { borderTopWidth: 1, borderColor: c.mapPanelBorder, flexDirection: 'row', padding: 8, gap: 4 },
  nav: { flex: 1, minHeight: 54, paddingVertical: 5, alignItems: 'center', justifyContent: 'center', gap: 4 },
});
