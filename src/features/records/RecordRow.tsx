import { ChevronRight, ImageOff } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { mapFlowColors as colors } from '../../theme/tokens';
import { myPageBold, myPageMedium } from './mine/myPageTypography';

export type RecordSummary = { id: string; speciesLabel: string | null; kind: 'observed' | 'collected'; occurredAt: string; thumbnailUrl: string | null };
export type LoadRecordThumbnail = (id: string, signal: AbortSignal) => Promise<string | null>;

const monthAndDay = new Intl.DateTimeFormat('ko-KR', { month: 'long', day: 'numeric' });
const hourAndMinute = new Intl.DateTimeFormat('ko-KR', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });

export function formatRecordDate(value: string, includeTime = false) {
  return new Intl.DateTimeFormat('ko-KR', { dateStyle: 'medium', ...(includeTime ? { timeStyle: 'short' } : {}) }).format(new Date(value));
}

export function RecordRow({ record, onPress, showKind, loadThumbnail, appearance }: {
  record: RecordSummary;
  onPress: () => void;
  showKind?: boolean;
  loadThumbnail?: LoadRecordThumbnail;
  appearance?: 'my-records';
}) {
  const name = record.speciesLabel ?? '이름 모름';
  const date = formatRecordDate(record.occurredAt);
  const kind = record.kind === 'observed' ? '관찰' : '채집';
  const myRecords = appearance === 'my-records';
  const occurredAt = new Date(record.occurredAt);
  const discovered = myRecords ? `${monthAndDay.format(occurredAt)} ${hourAndMinute.format(occurredAt)} 발견` : date;
  const [thumbnail, setThumbnail] = useState(record.thumbnailUrl);
  const request = useRef<AbortController | null>(null);
  useEffect(() => {
    setThumbnail(record.thumbnailUrl);
    request.current = null;
    return () => request.current?.abort();
  }, [record.id, record.thumbnailUrl]);

  function refreshThumbnail() {
    if (!loadThumbnail || request.current) {
      setThumbnail(null);
      return;
    }
    const controller = new AbortController();
    request.current = controller;
    setThumbnail(null);
    void loadThumbnail(record.id, controller.signal).then(url => {
      if (!controller.signal.aborted) setThumbnail(url);
    }, () => {});
  }

  return <Pressable accessibilityRole="button" accessibilityLabel={`${name}, ${discovered}${showKind ? `, ${kind}` : ''}`} style={[styles.row, myRecords && styles.myRow]} onPress={onPress}>
    <View style={[styles.imageBox, myRecords && styles.myImageBox]}>{thumbnail ? <Image accessibilityIgnoresInvertColors source={{ uri: thumbnail }} style={styles.image} onError={refreshThumbnail} /> : <ImageOff size={22} color={colors.textSecondary} />}</View>
    <View style={[styles.summary, myRecords && styles.mySummary]}>
      <Text style={[styles.title, myRecords && styles.myTitle]}>{name}</Text>
      {myRecords && showKind && <Text style={[styles.myMeta, record.kind === 'collected' && styles.collected]}>{kind}</Text>}
      <Text style={myRecords ? styles.myMeta : styles.meta}>{discovered}{!myRecords && showKind ? ` · ${kind}` : ''}</Text>
    </View>
    <ChevronRight color={myRecords ? colors.textPlaceholder : colors.textSecondary} size={myRecords ? 16 : 20} />
  </Pressable>;
}

const styles = StyleSheet.create({
  row: { minHeight: 104, borderRadius: 16, padding: 12, backgroundColor: colors.observationDetailSurface, flexDirection: 'row', alignItems: 'center', gap: 14 },
  imageBox: { width: 80, height: 80, borderRadius: 12, overflow: 'hidden', backgroundColor: colors.formField, alignItems: 'center', justifyContent: 'center' },
  image: { width: '100%', height: '100%' }, summary: { flex: 1, gap: 5 },
  title: { color: colors.text, fontSize: 18, fontWeight: '700' }, meta: { color: colors.textSecondary, fontSize: 14, fontWeight: '500' },
  myRow: { minHeight: 88, borderWidth: 1, borderColor: colors.mapPanelBorder, padding: 9, paddingRight: 14, gap: 12 },
  myImageBox: { width: 68, height: 68 },
  mySummary: { gap: 2 },
  myTitle: { ...myPageBold, fontSize: 16, lineHeight: 20 },
  myMeta: { color: colors.textSecondary, ...myPageMedium, fontSize: 13, lineHeight: 19 },
  collected: { color: colors.primary },
});
