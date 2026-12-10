import { useCallback, useEffect, useRef, useState, type ComponentRef } from 'react';
import {
  BackHandler, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { mapFlowColors as colors } from '../../../theme/tokens';
import { AuthError } from '../../auth/session/authClient';
import { nicknameEditState } from './nicknameEdit';
import { myPageBold, myPageMedium } from './myPageTypography';
import { useNicknameEditorHistory } from './useNicknameEditorHistory';

type Props = {
  displayName: string;
  onCancel: () => void;
  onSuccess: () => void;
  onSave: (value: string) => Promise<void>;
};

export function EditNicknameScreen({ displayName, onCancel, onSuccess, onSave }: Props) {
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  const composing = useRef(false);
  const requestRunning = useRef(false);
  const [value, setValue] = useState(displayName);
  const [focused, setFocused] = useState(false);
  const [isComposing, setIsComposing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [failure, setFailure] = useState<{ kind: 'duplicate' | 'request'; value: string }>();
  const validation = nicknameEditState(value, displayName);
  const serverError = failure?.value === validation.value ? failure.kind : undefined;
  const inputPending = isComposing || (Platform.OS !== 'web' && focused);
  const error = isComposing ? undefined : serverError === 'duplicate'
    ? '이미 사용 중인 닉네임이에요.' : serverError === 'request'
      ? '저장하지 못했어요. 다시 시도해 주세요.' : inputPending ? undefined : validation.error;
  const invalid = Boolean(error && serverError !== 'request');
  const disabled = saving || inputPending || !validation.canSave || serverError === 'duplicate';

  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const element = input.current as unknown as HTMLInputElement | null;
    if (!element?.addEventListener) return;
    function start() {
      composing.current = true;
      setIsComposing(true);
    }
    function end(event: Event) {
      composing.current = false;
      setIsComposing(false);
      setValue((event.currentTarget as HTMLInputElement).value);
    }
    element.addEventListener('compositionstart', start);
    element.addEventListener('compositionend', end);
    return () => {
      element.removeEventListener('compositionstart', start);
      element.removeEventListener('compositionend', end);
    };
  }, []);

  const cancel = useCallback(() => {
    if (!requestRunning.current) onCancel();
  }, [onCancel]);
  const leaveHistory = useNicknameEditorHistory(cancel, requestRunning);
  const close = useCallback(() => {
    if (requestRunning.current) return;
    leaveHistory();
    cancel();
  }, [cancel, leaveHistory]);

  useEffect(() => {
    if (Platform.OS === 'web') {
      function escape(event: KeyboardEvent) {
        if (event.key !== 'Escape' || event.isComposing || composing.current) return;
        event.preventDefault();
        close();
      }
      window.addEventListener('keydown', escape, true);
      return () => window.removeEventListener('keydown', escape, true);
    }
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      cancel();
      return true;
    });
    return () => subscription.remove();
  }, [cancel, close]);

  async function save(candidate: string) {
    const next = nicknameEditState(candidate, displayName);
    if (!next.canSave || composing.current || requestRunning.current) return;
    if (failure?.kind === 'duplicate' && failure.value === next.value) return;
    requestRunning.current = true;
    setSaving(true);
    setFailure(undefined);
    try {
      await onSave(next.value);
      leaveHistory();
      onSuccess();
    } catch (error) {
      const kind = error instanceof AuthError && error.kind === 'nickname-taken' ? 'duplicate' : 'request';
      setFailure({ kind, value: next.value });
    } finally {
      requestRunning.current = false;
      setSaving(false);
    }
  }

  return <SafeAreaView style={styles.screen}>
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.keyboardArea}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.scroll}>
        <View style={styles.content}>
          <Text accessibilityRole="header" style={styles.heading}>닉네임 수정</Text>
          <Text nativeID="edit-nickname-label" style={styles.label}>닉네임</Text>
          <TextInput
            ref={input}
            accessibilityLabel={Platform.OS === 'web' ? undefined : '닉네임'}
            aria-labelledby="edit-nickname-label"
            aria-describedby="edit-nickname-help"
            aria-invalid={invalid}
            accessibilityHint="닉네임은 2~12자로 입력해 주세요."
            value={value}
            onChangeText={setValue}
            onFocus={() => setFocused(true)}
            onBlur={() => { if (Platform.OS === 'web') setFocused(false); }}
            onEndEditing={event => {
              if (Platform.OS === 'web') return;
              // Native TextInput provides the final IME text when editing ends.
              setValue(event.nativeEvent.text);
              setFocused(false);
            }}
            onSubmitEditing={() => { if (Platform.OS === 'web') void save(value); }}
            submitBehavior={Platform.OS === 'web' ? 'submit' : 'blurAndSubmit'}
            returnKeyType="done"
            autoFocus
            autoCapitalize="none"
            autoCorrect={false}
            editable={!saving}
            selectionColor={colors.primary}
            style={[
              styles.input, ((focused && !saving) || serverError === 'request') && styles.focus, invalid && styles.invalid,
              Platform.OS === 'web' && focused && invalid && styles.invalidFocus,
              Platform.OS === 'web' && focused && serverError === 'request' && styles.retryFocus,
            ]}
          />
          <Text nativeID="edit-nickname-help" accessibilityLiveRegion="polite" style={[styles.hint, error && styles.error]}>
            {error ?? '닉네임은 2~12자로 입력해 주세요.'}
          </Text>
          <View style={styles.actions}>
            <Pressable accessibilityRole="button" accessibilityState={{ disabled: saving }} disabled={saving}
              onPress={close} style={[styles.button, styles.cancel, saving && styles.cancelSaving]}>
              <Text style={[styles.cancelLabel, saving && styles.disabledLabel]}>취소</Text>
            </Pressable>
            <Pressable accessibilityRole="button" accessibilityState={{ disabled, busy: saving }} disabled={disabled}
              onPress={() => void save(value)} style={[styles.button, styles.save, disabled && styles.disabled]}>
              <Text style={[styles.saveLabel, disabled && styles.disabledLabel]}>
                {saving ? '저장 중…' : serverError === 'request' ? '다시 시도' : '저장'}
              </Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  keyboardArea: { flex: 1 },
  scroll: { alignItems: 'center' },
  content: { width: '100%', maxWidth: 480, paddingHorizontal: 20, paddingTop: Platform.OS === 'web' ? 60 : 16, paddingBottom: 20 },
  heading: { color: colors.text, ...myPageBold, fontSize: 24, lineHeight: 32, marginBottom: 34 },
  label: { color: colors.text, ...myPageMedium, fontSize: 15, lineHeight: 20, marginBottom: 4 },
  input: {
    minHeight: 54, paddingHorizontal: 15, paddingVertical: 10, borderRadius: 14, borderWidth: 1,
    borderColor: '#698172', backgroundColor: colors.formField, color: colors.text, ...myPageMedium, fontSize: 16, lineHeight: 22,
    ...(Platform.OS === 'web' ? { outlineStyle: 'solid' as const, outlineWidth: 0 } : {}),
  },
  focus: { borderColor: colors.primary },
  invalid: { borderColor: '#FBA69C' },
  invalidFocus: { outlineColor: '#FBA69C', outlineWidth: 2, outlineOffset: 2 },
  retryFocus: { outlineColor: colors.primary, outlineWidth: 2, outlineOffset: 2 },
  hint: { color: colors.textSecondary, ...myPageMedium, fontSize: 13, lineHeight: 20, marginTop: 10 },
  error: { color: '#FBA69C' },
  actions: { flexDirection: 'row', gap: 10, marginTop: 40 },
  button: { flex: 1, minHeight: 48, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  cancel: { flex: 0.95, backgroundColor: colors.activeTabSurface, borderColor: colors.activeTabBorder, borderWidth: 1 },
  cancelSaving: { backgroundColor: colors.observationDetailSurface },
  save: { backgroundColor: colors.primary },
  disabled: { backgroundColor: colors.photoTile, borderColor: colors.photoTile },
  cancelLabel: { color: colors.text, ...myPageBold, fontSize: 15 },
  saveLabel: { color: colors.onPrimary, ...myPageBold, fontSize: 15 },
  disabledLabel: { color: colors.textPlaceholder },
});
