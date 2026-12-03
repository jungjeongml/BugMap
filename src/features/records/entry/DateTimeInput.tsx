import { StyleSheet, Text, TextInput, View } from 'react-native';
import { mapFlowColors as colors } from '../../../theme/tokens';

export type DateTimeInputProps = { mode: 'date' | 'time'; value: string; onChange: (value: string) => void; disabled?: boolean };

export function DateTimeInput({ mode, value, onChange, disabled }: DateTimeInputProps) {
  const label = mode === 'date' ? '날짜 선택' : '시간 선택';
  return (
    <View style={styles.wrapper}>
      <Text style={styles.label}>{label}</Text>
      <TextInput accessibilityLabel={label} style={styles.input} value={value} onChangeText={onChange} editable={!disabled}
        placeholder={mode === 'date' ? 'YYYY-MM-DD' : 'HH:MM'} placeholderTextColor={colors.textPlaceholder} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { flex: 1 }, label: { color: colors.text, marginBottom: 4 },
  input: { color: colors.text, minHeight: 48, borderRadius: 14, borderWidth: 1, borderColor: colors.formFieldBorder, backgroundColor: colors.formField, paddingHorizontal: 12 },
});
