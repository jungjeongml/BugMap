import { X } from 'lucide-react-native';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View, type LayoutChangeEvent } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { mapFlowColors as colors } from '../../theme/tokens';
import { RecordRow, type RecordSummary } from '../records/RecordRow';

export function RecordClusterPanel({ records, onClose, onOpenRecord, onLayout }: { records: RecordSummary[]; onClose: () => void; onOpenRecord: (id: string) => void; onLayout: (event: LayoutChangeEvent) => void }) {
  const insets = useSafeAreaInsets();
  const { height, fontScale } = useWindowDimensions();
  const minimumBottom = Math.max(34, insets.bottom);
  const base = records.length >= 4 ? 468 : 448;
  const panelHeight = Math.min(base + Math.max(0, minimumBottom - 34) + Math.max(0, fontScale - 1) * 48, height - insets.top - 72);
  return <View style={[styles.panel, { height: panelHeight, paddingBottom: minimumBottom }]} onLayout={onLayout}>
    <View style={styles.heading}>
      <Text accessibilityRole="header" style={styles.title}>이 주변 관찰 기록 {records.length}건</Text>
      <Pressable accessibilityRole="button" accessibilityLabel="묶음 닫기" onPress={onClose} style={styles.close}><X color={colors.text} size={22} /></Pressable>
    </View>
    <ScrollView style={styles.list} contentContainerStyle={styles.listContent}>
      {records.map(record => <RecordRow key={record.id} record={record} onPress={() => onOpenRecord(record.id)} />)}
    </ScrollView>
  </View>;
}

const styles = StyleSheet.create({
  panel: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: colors.mapPanel, borderTopLeftRadius: 32, borderTopRightRadius: 32, paddingHorizontal: 16 },
  heading: { minHeight: 72, flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 8 },
  title: { flex: 1, color: colors.text, fontSize: 24, fontWeight: '700' },
  close: { width: 48, height: 48, backgroundColor: colors.searchSurface, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  list: { flex: 1 }, listContent: { gap: 8, paddingBottom: 8 },
});
