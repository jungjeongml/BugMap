import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { useState } from 'react';
import { mapFlowColors as c } from '../../theme/tokens';
import type { BoardPost } from './boardApi';

export const statuses = { available: '분양 중', reserved: '예약 중', completed: '분양 완료' };
export const prices = { free: '무료', paid: '유료' };
const dateFormat = new Intl.DateTimeFormat('ko-KR', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' });
export const dateLabel = (date: string) => dateFormat.format(new Date(date));

export function Action({ label, onPress, primary = false }: { label: string; onPress: () => void; primary?: boolean }) {
  return <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [s.action, primary && s.primary, pressed && s.pressed]}>
    <Text style={[s.label, primary && { color: c.onPrimary }]}>{label}</Text>
  </Pressable>;
}

export function Photo({ uri, width, height, label }: { uri?: string; width: number; height: number; label: string }) {
  const [failed, setFailed] = useState<string>();
  const style = { width, height, borderRadius: 12 };
  return uri && uri !== failed
    ? <Image accessibilityLabel={label} source={{ uri }} style={style} onError={() => setFailed(uri)} />
    : <View style={[style, s.fallback]}><Text style={s.meta}>{uri ? '사진 오류' : '사진 없음'}</Text></View>;
}

export function Price({ post }: { post: BoardPost }) {
  return <View style={s.wrap}>
    <Text style={s.title}>{post.listingType === 'free' ? '무료' : (post.priceKrw ?? 0).toLocaleString('ko-KR') + '원'}</Text>
    <Text style={s.badge}>{statuses[post.status]}</Text>
  </View>;
}

export function Expired({ onLogin }: { onLogin: () => void }) {
  return <View style={s.message}>
    <Text accessibilityRole="alert" style={s.title}>로그인이 만료됐어요.</Text>
    <Text style={s.body}>계속하려면 다시 로그인해 주세요.</Text>
    <Action label="다시 로그인" primary onPress={onLogin} />
  </View>;
}

export const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: c.background },
  column: { flex: 1, width: '100%', maxWidth: 540, alignSelf: 'center' },
  content: { padding: 16, gap: 12, paddingBottom: 32 },
  wrap: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  spread: { justifyContent: 'space-between' },
  title: { color: c.text, fontWeight: '700', fontSize: 16, lineHeight: 23, flexShrink: 1 },
  heading: { fontSize: 23, lineHeight: 32, color: c.text, fontWeight: '700' },
  body: { color: c.text, fontSize: 15, lineHeight: 23, flexShrink: 1 },
  meta: { color: c.textSecondary, fontSize: 13, lineHeight: 19, flexShrink: 1 },
  label: { color: c.text, fontWeight: '600', fontSize: 14, textAlign: 'center', flexShrink: 1 },
  badge: { color: c.primary, backgroundColor: c.observationFill, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, fontSize: 13 },
  card: { padding: 14, gap: 6, backgroundColor: c.observationDetailSurface, borderRadius: 16, borderWidth: 1, borderColor: c.mapPanelBorder },
  fallback: { backgroundColor: c.searchSurface, alignItems: 'center', justifyContent: 'center' },
  message: { paddingVertical: 32, gap: 12, alignItems: 'center' },
  action: { minHeight: 44, minWidth: 44, paddingHorizontal: 14, paddingVertical: 10, alignItems: 'center', justifyContent: 'center',
    backgroundColor: c.observationDetailSurface, borderWidth: 1, borderColor: c.mapPanelBorder, borderRadius: 12 },
  primary: { backgroundColor: c.primary, borderColor: c.primary },
  pressed: { opacity: 0.72 },
  divider: { borderTopWidth: 1, borderColor: c.mapPanelBorder, paddingTop: 16, gap: 10 },
});
