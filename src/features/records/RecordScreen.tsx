import { ArrowLeft } from 'lucide-react-native';
import { useEffect, type ReactNode } from 'react';
import { BackHandler, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { mapFlowColors as colors } from '../../theme/tokens';

export function focusRecordHeader(node: unknown) {
  if (Platform.OS === 'web' && node instanceof HTMLElement) node.focus();
}

export function RecordScreen({ title, onBack, children, active = true, backDisabled = false }: {
  title: string; onBack: () => void; children: ReactNode; active?: boolean; backDisabled?: boolean;
}) {
  useEffect(() => {
    if (!active) return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => { if (!backDisabled) onBack(); return true; });
    return () => subscription.remove();
  }, [active, backDisabled, onBack]);
  return <SafeAreaView style={styles.screen}>
    <View style={styles.header}>
      <Pressable ref={focusRecordHeader} accessibilityRole="button" accessibilityLabel="뒤로" disabled={backDisabled} onPress={onBack} style={styles.back}><ArrowLeft size={22} color={colors.text} /></Pressable>
      <Text accessibilityRole="header" style={styles.title}>{title}</Text><View style={styles.back} />
    </View>
    {children}
  </SafeAreaView>;
}

export function RecordFeedback({ text, retry }: { text: string; retry?: () => void }) {
  return <View style={styles.feedback}>
    <Text accessibilityRole={retry ? 'alert' : undefined} accessibilityLiveRegion="polite" style={styles.message}>{text}</Text>
    {retry && <Pressable accessibilityRole="button" style={styles.retry} onPress={retry}><Text style={styles.retryText}>다시 시도</Text></Pressable>}
  </View>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background }, header: { minHeight: 56, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 6 },
  back: { width: 52, height: 48, alignItems: 'center', justifyContent: 'center' }, title: { color: colors.text, fontWeight: '700', fontSize: 20 },
  feedback: { alignItems: 'center', padding: 18, gap: 8 }, message: { color: colors.textSecondary, textAlign: 'center' },
  retry: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 20, backgroundColor: colors.formField, borderRadius: 22 }, retryText: { color: colors.primary, fontWeight: '700' },
});
