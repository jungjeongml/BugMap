import { useEffect, useRef, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { mapFlowColors as colors } from '../../../theme/tokens';
import { formatRecordDate } from '../RecordRow';
import { RecordFeedback, RecordScreen } from '../RecordScreen';
import { LocationSelection } from '../LocationSelection';
import type { Position } from '../entry/recordDraft';
import type { RecordDetail, RecordsApi } from '../recordsApi';

export function RecordDetailScreen({ id, api, onClose, onLocationSaved }: {
  id: string; api: RecordsApi; onClose: () => void; onLocationSaved: () => void;
}) {
  const [record, setRecord] = useState<RecordDetail>();
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0);
  const [selecting, setSelecting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [locationError, setLocationError] = useState<string>();
  const savingLock = useRef(false);
  useEffect(() => {
    const request = new AbortController();
    setFailed(false);
    setRecord(undefined);
    void api.detail(id, request.signal).then(result => { if (!request.signal.aborted) setRecord(result); }, () => { if (!request.signal.aborted) setFailed(true); });
    return () => request.abort();
  }, [api, id, retry]);

  const location = record?.exactLocation ?? record?.publicLocation;
  const canAddLocation = record?.exactLocation === null && !record.publicLocation;

  async function saveLocation(position: Position) {
    if (savingLock.current) return;
    savingLock.current = true;
    setSaving(true);
    setLocationError(undefined);
    try {
      await api.setLocation(id, position);
      setSelecting(false);
      setRetry(value => value + 1);
      onLocationSaved();
    } catch {
      setLocationError('위치를 저장하지 못했어요. 다시 시도해 주세요.');
    } finally {
      savingLock.current = false;
      setSaving(false);
    }
  }

  if (selecting) return <LocationSelection initial={null} onBack={() => {
    if (!savingLock.current) { setSelecting(false); setLocationError(undefined); }
  }} onSelect={position => void saveLocation(position)} saving={saving} error={locationError} />;

  return <RecordScreen title="기록 상세" onBack={onClose}>
    {record ? <ScrollView contentContainerStyle={styles.detail}>
      <Text accessibilityRole="header" style={styles.title}>{record.speciesLabel ?? '이름 모름'}</Text>
      <Text style={styles.text}>{record.kind === 'observed' ? '관찰' : '채집'}{record.author.displayName ? ` · ${record.author.displayName}` : ''}</Text>
      <View style={styles.info}>
        <Text style={styles.text}>발견 {formatRecordDate(record.occurredAt, true)}</Text>
        <Text style={styles.text}>게시 {formatRecordDate(record.createdAt, true)}</Text>
        {location && <Text style={styles.text}>{record.exactLocation ? '발견 위치' : '공개 위치'} {location.latitude.toFixed(5)}, {location.longitude.toFixed(5)}</Text>}
        {canAddLocation && <Pressable accessibilityRole="button" style={styles.addLocation} onPress={() => setSelecting(true)}>
          <Text style={styles.addLocationText}>발견 위치 추가</Text>
        </Pressable>}
      </View>
      {record.photos.map((photo, index) => <Image key={photo.id} accessibilityLabel={`기록 사진 ${index + 1}`} source={{ uri: photo.url }} style={styles.photo} resizeMode="contain" />)}
      {record.description ? <Text style={styles.memo}>{record.description}</Text> : null}
    </ScrollView> : <RecordFeedback text={failed ? '기록을 불러오지 못했어요.' : '기록을 불러오고 있어요.'} retry={failed ? () => setRetry(value => value + 1) : undefined} />}
  </RecordScreen>;
}

const styles = StyleSheet.create({
  detail: { padding: 16, gap: 12 }, title: { color: colors.text, fontSize: 24, fontWeight: '700' }, text: { color: colors.textSecondary, fontSize: 14 },
  info: { gap: 5 }, photo: { width: '100%', aspectRatio: 1, borderRadius: 16, backgroundColor: colors.formField }, memo: { color: colors.text, fontSize: 16, lineHeight: 25 },
  addLocation: { alignSelf: 'flex-start', justifyContent: 'center', minHeight: 44, paddingHorizontal: 14, borderRadius: 16, backgroundColor: colors.formField },
  addLocationText: { color: colors.primary, fontWeight: '700' },
});
