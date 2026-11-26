import { ChevronRight, ImageOff } from 'lucide-react-native';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { mapFlowColors as colors } from '../../theme/tokens';

export type RecordSummary = { id: string; speciesLabel: string | null; kind: 'observed' | 'collected'; occurredAt: string; thumbnailUrl: string | null };

export function formatRecordDate(value: string, includeTime = false) {
  return new Intl.DateTimeFormat('ko-KR', { dateStyle: 'medium', ...(includeTime ? { timeStyle: 'short' } : {}) }).format(new Date(value));
}

export function RecordRow({ record, onPress, showKind }: { record: RecordSummary; onPress: () => void; showKind?: boolean }) {
  const name = record.speciesLabel ?? '이름 모름';
  const date = formatRecordDate(record.occurredAt);
  const kind = record.kind === 'observed' ? '관찰' : '채집';
  return <Pressable accessibilityRole="button" accessibilityLabel={`${name}, ${date}${showKind ? `, ${kind}` : ''}`} style={styles.row} onPress={onPress}>
    <View style={styles.imageBox}>{record.thumbnailUrl ? <Image accessibilityIgnoresInvertColors source={{ uri: record.thumbnailUrl }} style={styles.image} /> : <ImageOff size={22} color={colors.textSecondary} />}</View>
    <View style={styles.summary}><Text style={styles.title}>{name}</Text><Text style={styles.meta}>{date}{showKind ? ` · ${kind}` : ''}</Text></View>
    <ChevronRight color={colors.textSecondary} size={20} />
  </Pressable>;
}

const styles = StyleSheet.create({
  row: { minHeight: 104, borderRadius: 16, padding: 12, backgroundColor: colors.observationDetailSurface, flexDirection: 'row', alignItems: 'center', gap: 14 },
  imageBox: { width: 80, height: 80, borderRadius: 12, overflow: 'hidden', backgroundColor: colors.formField, alignItems: 'center', justifyContent: 'center' },
  image: { width: '100%', height: '100%' }, summary: { flex: 1, gap: 5 },
  title: { color: colors.text, fontSize: 18, fontWeight: '700' }, meta: { color: colors.textSecondary, fontSize: 14, fontWeight: '500' },
});
