import { ChevronRight } from 'lucide-react-native';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { mapFlowColors as colors } from '../../../theme/tokens';
import { RecordFeedback, RecordScreen } from '../RecordScreen';
import type { MyCommunityPost, MyCommunityPostDetail, RecordsApi } from '../recordsApi';
import { myPageBold, myPageMedium } from './myPageTypography';

export const communityPostKey = ({ kind, id }: MyCommunityPost) => `${kind}:${id}`;
const postStatus = { available: '분양 중', reserved: '예약 중', completed: '분양 완료' } as const;
const postDate = new Intl.DateTimeFormat('ko-KR', { month: 'long', day: 'numeric' });
const won = new Intl.NumberFormat('ko-KR');

export function useMyCommunityPosts(api: RecordsApi) {
  const [items, setItems] = useState<MyCommunityPost[]>([]);
  const [total, setTotal] = useState<number>();
  const [cursor, setCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const request = useRef<AbortController | null>(null);

  const load = useCallback(async (next?: string) => {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setLoading(true);
    setFailed(false);
    try {
      const page = await api.myCommunityPosts(next, controller.signal);
      if (controller.signal.aborted) return;
      setItems(previous => {
        if (!next) return page.items;
        const seen = new Set(previous.map(communityPostKey));
        return [...previous, ...page.items.filter(item => !seen.has(communityPostKey(item)))];
      });
      setTotal(page.total);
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

  return { items, total, cursor, loading, failed, load };
}

function postMeta(post: MyCommunityPost) {
  const board = post.kind === 'adoption' ? '분양 게시판' : '자유게시판';
  return `${board} · ${postDate.format(new Date(post.createdAt))} 게시`;
}

function adoptionMeta(post: MyCommunityPost) {
  if (!post.listingType || !post.status) return null;
  return `${post.listingType === 'free' ? '무료' : '유료'} · ${postStatus[post.status]}`;
}

export function MyCommunityPostRow({ post, onOpen }: { post: MyCommunityPost; onOpen: () => void }) {
  const listing = adoptionMeta(post);
  return <Pressable accessibilityRole="button" style={styles.row} onPress={onOpen}>
    <View style={styles.summary}>
      <Text style={styles.title} numberOfLines={2}>{post.title}</Text>
      <Text style={styles.meta}>{postMeta(post)}</Text>
      {listing && <Text style={styles.listing}>{listing}</Text>}
    </View>
    <ChevronRight color={colors.textPlaceholder} size={16} />
  </Pressable>;
}

export function MyCommunityPostScreen({ api, post, onClose }: {
  api: RecordsApi; post: MyCommunityPost; onClose: () => void;
}) {
  const [detail, setDetail] = useState<MyCommunityPostDetail>();
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setFailed(false);
    void api.myCommunityPost(post, controller.signal).then(data => {
      if (!controller.signal.aborted) setDetail(data);
    }, () => {
      if (!controller.signal.aborted) setFailed(true);
    });
    return () => controller.abort();
  }, [api, post, attempt]);

  return <RecordScreen title={post.kind === 'adoption' ? '분양 글' : '자유게시글'} onBack={onClose}>
    {failed ? <RecordFeedback text="글을 불러오지 못했어요." retry={() => setAttempt(previous => previous + 1)} /> :
      !detail ? <ActivityIndicator accessibilityLabel="글을 불러오는 중이에요." color={colors.primary} /> :
        <ScrollView contentContainerStyle={styles.detail}>
          <Text accessibilityRole="header" style={styles.title}>{detail.title}</Text>
          <Text style={styles.meta}>{postMeta(detail)}</Text>
          {detail.kind === 'adoption' && <View style={styles.adoptionDetails}>
            <Text style={styles.listing}>{adoptionMeta(detail)}</Text>
            {detail.speciesLabel && <Text style={styles.meta}>{detail.speciesLabel}</Text>}
            {detail.regionLabel && <Text style={styles.meta}>{detail.regionLabel}</Text>}
            {detail.priceKrw !== null && <Text style={styles.meta}>{won.format(detail.priceKrw)}원</Text>}
          </View>}
          <Text style={styles.body}>{detail.body}</Text>
        </ScrollView>}
  </RecordScreen>;
}

const styles = StyleSheet.create({
  row: {
    minHeight: 88, borderRadius: 16, borderWidth: 1, borderColor: colors.mapPanelBorder,
    backgroundColor: colors.observationDetailSurface, paddingHorizontal: 14, paddingVertical: 10,
    flexDirection: 'row', alignItems: 'center', gap: 10,
  },
  summary: { flex: 1, minWidth: 0, alignSelf: 'flex-start', gap: 2 },
  title: { color: colors.text, ...myPageBold, fontSize: 16, lineHeight: 22 },
  meta: { color: colors.textSecondary, ...myPageMedium, fontSize: 13, lineHeight: 18 },
  listing: { color: colors.primary, ...myPageMedium, fontSize: 13, lineHeight: 18 },
  detail: { width: '100%', maxWidth: 480, alignSelf: 'center', padding: 20, gap: 12 },
  adoptionDetails: { gap: 4 },
  body: { color: colors.text, ...myPageMedium, fontSize: 15, lineHeight: 24 },
});
