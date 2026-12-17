import { useCallback, useEffect, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { RecordFeedback, RecordScreen } from '../records/RecordScreen';
import { type BoardApi, type BoardPost, type Target } from './boardApi';
import { Action, dateLabel, Expired, Photo, Price, s } from './shared';
import { errorStatus, usePages } from './usePages';

function Comments({ api, post, onLogin }: { api: BoardApi; post: BoardPost; onLogin: () => void }) {
  const fetchComments = useCallback((cursor: string | undefined, signal: AbortSignal) =>
    api.comments(post.id, cursor, signal), [api, post.id]);
  const page = usePages(fetchComments);
  if (page.failure === 401) return <Expired onLogin={onLogin} />;
  return <View style={s.divider}>
    <Text accessibilityRole="header" style={s.title}>댓글 {post.commentCount}</Text>
    {page.items.map(comment => <View key={comment.id} style={{ gap: 4, paddingVertical: 6 }}>
      <Text style={s.meta}>{comment.authorName} · {dateLabel(comment.createdAt)}</Text>
      <Text style={s.body}>{comment.body}</Text>
    </View>)}
    {page.loading ? <RecordFeedback text="댓글을 불러오는 중이에요." /> :
      page.failure === 404 ? <RecordFeedback text="이 글을 열 수 없어요." /> :
      page.failure ? <Action label="댓글 다시 불러오기" onPress={page.more} /> :
      page.nextCursor ? <Action label="댓글 더 보기" onPress={page.more} /> :
      !page.items.length && <Text style={s.meta}>아직 댓글이 없어요.</Text>}
  </View>;
}

function Gallery({ post }: { post: BoardPost }) {
  const [width, setWidth] = useState(0);
  const [index, setIndex] = useState(0);
  return <View onLayout={e => setWidth(e.nativeEvent.layout.width)} style={{ minHeight: 180 }}>
    {width > 0 && <ScrollView key={width} contentOffset={{ x: index * width, y: 0 }} horizontal pagingEnabled showsHorizontalScrollIndicator={false}
      onScroll={e => setIndex(Math.max(0, Math.min(post.photoUrls.length - 1, Math.round(e.nativeEvent.contentOffset.x / width))))}
      scrollEventThrottle={32}>
      {(post.photoUrls.length ? post.photoUrls : [undefined]).map((uri, i) =>
        <Photo key={i} uri={uri} label={post.title + ' 사진 ' + (i + 1)} width={width} height={Math.round(width * 0.56)} />)}
    </ScrollView>}
    {post.photoUrls.length > 0 && <Text pointerEvents="none" style={[s.label, { position: 'absolute', bottom: 10, right: 10,
      backgroundColor: '#101C16DD', borderRadius: 14, paddingHorizontal: 10, paddingVertical: 4 }]}>{index + 1} / {post.photoUrls.length}</Text>}
  </View>;
}

export function BoardDetail({ api, target, onClose, onLogin }: {
  api: BoardApi; target: Target; onClose: () => void; onLogin: () => void;
}) {
  const [post, setPost] = useState<BoardPost>();
  const [failure, setFailure] = useState<number>();
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const request = new AbortController();
    setFailure(undefined);
    setPost(undefined);
    void api.detail(target, request.signal).then(result => {
      if (!request.signal.aborted) setPost(result);
    }, error => {
      if (!request.signal.aborted) setFailure(errorStatus(error));
    });
    return () => request.abort();
  }, [api, target, attempt]);
  const adoption = target.kind === 'adoption';
  return <RecordScreen title={adoption ? '분양글' : '자유글'} onBack={onClose}>
    <ScrollView style={s.column} contentContainerStyle={s.content}>
      {failure === 401 ? <Expired onLogin={onLogin} /> : failure ? <>
        <RecordFeedback text={failure === 404 ? '이 글을 열 수 없어요. 삭제됐거나 접근할 수 없는 글이에요.' : '글을 불러오지 못했어요.'}
          retry={failure === 404 ? undefined : () => setAttempt(v => v + 1)} />
        <Action label="이전으로" onPress={onClose} />
      </> : !post ? <RecordFeedback text="글을 불러오는 중이에요." /> : <>
        {adoption && <Gallery post={post} />}
        <Text accessibilityRole="header" style={s.heading}>{post.title}</Text>
        {adoption && <>
          <Text style={s.meta}>{[post.speciesLabel, post.regionLabel].filter(Boolean).join(' · ')}</Text>
          <Price post={post} />
        </>}
        <Text style={s.meta}>{post.authorName} · {dateLabel(post.createdAt)}</Text>
        <View style={s.divider}><Text selectable style={s.body}>{post.body}</Text></View>
        {!adoption && <Comments api={api} post={post} onLogin={onLogin} />}
      </>}
    </ScrollView>
  </RecordScreen>;
}
