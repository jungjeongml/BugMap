import { useEffect, useState } from 'react';
import { Image, ScrollView, StyleSheet, Text, View } from 'react-native';
import { mapFlowColors as colors } from '../../../theme/tokens';
import { formatRecordDate } from '../RecordRow';
import { RecordFeedback, RecordScreen } from '../RecordScreen';
import type { RecordDetail, RecordsApi } from '../recordsApi';

export function RecordDetailScreen({ id, api, onClose }: { id: string; api: RecordsApi; onClose: () => void }) {
  const [record, setRecord] = useState<RecordDetail>();
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    const request = new AbortController();
    setFailed(false);
    setRecord(undefined);
    void api.detail(id, request.signal).then(result => { if (!request.signal.aborted) setRecord(result); }, () => { if (!request.signal.aborted) setFailed(true); });
    return () => request.abort();
  }, [api, id, retry]);

  const location = record?.exactLocation ?? record?.publicLocation;
  return <RecordScreen title="기록 상세" onBack={onClose}>
    {record ? <ScrollView contentContainerStyle={styles.detail}>
      <Text accessibilityRole="header" style={styles.title}>{record.speciesLabel ?? '이름 모름'}</Text>
      <Text style={styles.text}>{record.kind === 'observed' ? '관찰' : '채집'}{record.author.displayName ? ` · ${record.author.displayName}` : ''}</Text>
      <View style={styles.info}>
        <Text style={styles.text}>발견 {formatRecordDate(record.occurredAt, true)}</Text>
        <Text style={styles.text}>게시 {formatRecordDate(record.createdAt, true)}</Text>
        {location && <Text style={styles.text}>{record.exactLocation ? '발견 위치' : '공개 위치'} {location.latitude.toFixed(5)}, {location.longitude.toFixed(5)}</Text>}
      </View>
      {record.photos.map((photo, index) => <Image key={photo.id} accessibilityLabel={`기록 사진 ${index + 1}`} source={{ uri: photo.url }} style={styles.photo} resizeMode="contain" />)}
      {record.description ? <Text style={styles.memo}>{record.description}</Text> : null}
    </ScrollView> : <RecordFeedback text={failed ? '기록을 불러오지 못했어요.' : '기록을 불러오고 있어요.'} retry={failed ? () => setRetry(value => value + 1) : undefined} />}
  </RecordScreen>;
}

const styles = StyleSheet.create({
  detail: { padding: 16, gap: 12 }, title: { color: colors.text, fontSize: 24, fontWeight: '700' }, text: { color: colors.textSecondary, fontSize: 14 },
  info: { gap: 5 }, photo: { width: '100%', aspectRatio: 1, borderRadius: 16, backgroundColor: colors.formField }, memo: { color: colors.text, fontSize: 16, lineHeight: 25 },
});
