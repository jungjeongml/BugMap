import { Check, X } from 'lucide-react-native';
import { type ComponentRef, useRef, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { mapFlowColors as c } from '../../theme/tokens';
import type { Filters } from './boardApi';
import { Action, prices, s, statuses } from './shared';

function Choices<K extends string>({ label, values, value, change }: {
  label: string; values: Record<K, string>; value?: K; change: (value?: K) => void;
}) {
  return <>
    <Text style={s.meta}>{label}</Text>
    <View style={s.wrap}>
      {(Object.keys(values) as K[]).map(key => <Pressable key={key} accessibilityRole="button"
        accessibilityState={{ selected: key === value }} onPress={() => change(value === key ? undefined : key)}
        style={[s.action, s.row, { flexGrow: 1 }, key === value && { borderColor: c.primary, backgroundColor: c.observationFill }]}>
        {key === value && <Check size={16} color={c.primary} />}
        <Text style={[s.label, key === value && { color: c.primary }]}>{values[key]}</Text>
      </Pressable>)}
    </View>
  </>;
}

export function FiltersSheet({ initial, close, apply }: { initial: Filters; close: () => void; apply: (value: Filters) => void }) {
  const [draft, set] = useState(initial);
  const insets = useSafeAreaInsets();
  const closeButton = useRef<ComponentRef<typeof View>>(null);
  function focusClose() {
    if (Platform.OS === 'web' && closeButton.current instanceof HTMLElement) closeButton.current.focus();
  }
  return <Modal onShow={focusClose} transparent animationType="slide" onRequestClose={close}>
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={{ flex: 1, backgroundColor: '#0009', justifyContent: 'flex-end', paddingTop: insets.top + 12 }}>
      <View accessible={false} onStartShouldSetResponder={() => true} onResponderRelease={close} style={{ flex: 1 }} />
      <ScrollView keyboardShouldPersistTaps="handled" style={{ flexGrow: 0, maxHeight: '95%', backgroundColor: c.mapPanel,
        borderTopLeftRadius: 24, borderTopRightRadius: 24 }} contentContainerStyle={[s.content, { paddingBottom: insets.bottom + 16 }]}>
        <View style={[s.row, s.spread]}>
          <Text accessibilityRole="header" style={s.heading}>분양 필터</Text>
          <Pressable ref={closeButton} accessibilityRole="button" accessibilityLabel="필터 닫기" onPress={close} style={s.action}><X color={c.text} size={20} /></Pressable>
        </View>
        <Choices label="가격 유형" values={prices} value={draft.listingType} change={listingType => set({ ...draft, listingType })} />
        <Choices label="진행 상태" values={statuses} value={draft.status} change={status => set({ ...draft, status })} />
        <Text style={s.meta}>지역</Text>
        <TextInput accessibilityLabel="지역" value={draft.region ?? ''} placeholder="시·군·구 입력" maxLength={100}
          placeholderTextColor={c.textPlaceholder} style={[s.card, s.body, { minHeight: 48 }]} onChangeText={region => set({ ...draft, region })} />
        <View style={s.wrap}>
          <Action label="초기화" onPress={() => set({})} />
          <View style={{ flexGrow: 1 }}><Action primary label="조건 적용" onPress={() => apply({ ...draft, region: draft.region?.trim() || undefined })} /></View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  </Modal>;
}
