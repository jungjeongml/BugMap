import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';
import { mapFlowColors as colors } from '../../../theme/tokens';
import { RecordRow } from '../RecordRow';
import { RecordFeedback, RecordScreen } from '../RecordScreen';
import type { MyRecord, RecordsApi } from '../recordsApi';

export function MyRecordsScreen({ api, onClose, onOpenRecord, active }: { api: RecordsApi; onClose: () => void; onOpenRecord: (id: string) => void; active: boolean }) {
  const [items, setItems] = useState<MyRecord[]>([]);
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
      const page = await api.mine(next, controller.signal);
      if (controller.signal.aborted) return;
      setItems(previous => next ? [...previous, ...page.items.filter(item => !previous.some(existing => existing.id === item.id))] : page.items);
      setCursor(page.nextCursor);
    } catch {
      if (!controller.signal.aborted) setFailed(true);
    } finally { if (!controller.signal.aborted) setLoading(false); }
  }, [api]);

  useEffect(() => {
    void load();
    return () => { request.current?.abort(); };
  }, [load]);

  return <RecordScreen title="내 기록" onBack={onClose} active={active}>
    <ScrollView contentContainerStyle={styles.list}>
      {items.map(record => <RecordRow key={record.id} record={record} loadThumbnail={api.thumbnail} onPress={() => onOpenRecord(record.id)} showKind />)}
      {loading && <RecordFeedback text="내 기록을 불러오고 있어요." />}
      {!loading && failed && <RecordFeedback text="내 기록을 불러오지 못했어요." retry={() => void load(cursor ?? undefined)} />}
      {!loading && !failed && !items.length && <RecordFeedback text="아직 작성한 기록이 없어요." />}
      {!loading && !failed && cursor && <Pressable accessibilityRole="button" style={styles.more} onPress={() => void load(cursor)}><Text style={styles.moreText}>더 보기</Text></Pressable>}
    </ScrollView>
  </RecordScreen>;
}

const styles = StyleSheet.create({ list: { padding: 16, gap: 8 }, more: { minHeight: 44, justifyContent: 'center', alignItems: 'center' }, moreText: { color: colors.primary, fontWeight: '700' } });
