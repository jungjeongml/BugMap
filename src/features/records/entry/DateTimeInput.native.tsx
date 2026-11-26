import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { Calendar, Clock3 } from 'lucide-react-native';
import { useState } from 'react';
import { Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { mapFlowColors as colors } from '../../../theme/tokens';
import type { DateTimeInputProps } from './DateTimeInput';

function valueFor(mode: DateTimeInputProps['mode'], date: Date) {
  const pair = (part: number) => String(part).padStart(2, '0');
  return mode === 'date' ? `${date.getFullYear()}-${pair(date.getMonth() + 1)}-${pair(date.getDate())}` : `${pair(date.getHours())}:${pair(date.getMinutes())}`;
}

export function DateTimeInput({ mode, value, onChange, disabled }: DateTimeInputProps) {
  const [pending, setPending] = useState<Date>();
  const label = mode === 'date' ? '날짜 선택' : '시간 선택';
  const Icon = mode === 'date' ? Calendar : Clock3;
  function open() {
    const now = new Date();
    const date = mode === 'date' && value ? new Date(`${value}T12:00:00`) : now;
    if (mode === 'time' && value) date.setHours(...value.split(':').map(Number) as [number, number]);
    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({ mode, value: date, maximumDate: mode === 'date' ? now : undefined,
        onChange: (event, next) => { if (event.type === 'set' && next) onChange(valueFor(mode, next)); } });
    } else setPending(date);
  }
  return (
    <View style={styles.wrapper}>
      <Pressable accessibilityRole="button" accessibilityLabel={`${label}${value ? ` ${value}` : ''}`} style={styles.input} onPress={open} disabled={disabled}>
        <Icon size={18} color={colors.textSecondary} /><Text style={styles.label}>{value || label}</Text>
      </Pressable>
      {pending && <Modal visible transparent animationType="fade" onRequestClose={() => setPending(undefined)}>
        <View style={styles.scrim}><View accessibilityViewIsModal style={styles.dialog}>
          <DateTimePicker mode={mode} value={pending} maximumDate={mode === 'date' ? new Date() : undefined} display="spinner" themeVariant="dark" onChange={(_, date) => { if (date) setPending(date); }} />
          <View style={styles.actions}>
            <Pressable accessibilityRole="button" style={styles.action} onPress={() => setPending(undefined)}><Text style={styles.label}>취소</Text></Pressable>
            <Pressable accessibilityRole="button" style={styles.action} onPress={() => { onChange(valueFor(mode, pending)); setPending(undefined); }}><Text style={styles.confirm}>확인</Text></Pressable>
          </View>
        </View></View>
      </Modal>}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { flex: 1 }, input: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 14, borderWidth: 1, borderColor: colors.formFieldBorder, backgroundColor: colors.formField, paddingHorizontal: 12 },
  label: { color: colors.text }, scrim: { flex: 1, justifyContent: 'center', padding: 24, backgroundColor: '#0009' }, dialog: { backgroundColor: colors.mapPanel, borderRadius: 20 },
  actions: { flexDirection: 'row', justifyContent: 'flex-end' }, action: { minHeight: 48, minWidth: 64, justifyContent: 'center', alignItems: 'center' }, confirm: { color: colors.primary, fontWeight: '700' },
});
