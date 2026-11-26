import * as Location from 'expo-location';
import { ArrowLeft, Camera, ImagePlus, LocateFixed, MapPin, X } from 'lucide-react-native';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { BackHandler, Image, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getPublicMapboxToken } from '../../../config/mapbox.mjs';
import { mapFlowColors as colors } from '../../../theme/tokens';
import { DiscoveryMapSurface } from '../../discovery-map/DiscoveryMapSurface';
import type { DiscoveryMapStatus } from '../../discovery-map/discoveryMapLoad';
import type { RecordsApi } from '../recordsApi';
import { focusRecordHeader } from '../RecordScreen';
import type { RecordAttempt } from './submitRecord';
import { DateTimeInput } from './DateTimeInput';
import { appendPhotos, buildRecord, createDraft, occurrence, type Position, type RecordDraft } from './recordDraft';
import { pickRecordPhotos } from './recordPhotos';

type EntryProps = { api: RecordsApi; onClose: () => void; onSaved: (id: string) => void };
const token = getPublicMapboxToken(process.env.EXPO_PUBLIC_BUGMAP_MAPBOX_TOKEN);

function Header({ title, onBack }: { title: string; onBack: () => void }) {
  return <View style={styles.header}>
    <Pressable ref={focusRecordHeader} accessibilityRole="button" accessibilityLabel="뒤로" style={styles.back} onPress={onBack}><ArrowLeft color={colors.text} size={22} /></Pressable>
    <Text accessibilityRole="header" style={styles.title}>{title}</Text>
    <View style={styles.back} />
  </View>;
}

function Label({ children, note }: { children: ReactNode; note?: string }) {
  return <Text style={styles.label}>{children}{note && <Text style={styles.muted}> · {note}</Text>}</Text>;
}

function Action({ onPress, label, disabled }: { onPress: () => void; label: string; disabled?: boolean }) {
  return <Pressable accessibilityRole="button" accessibilityState={{ disabled: !!disabled }} disabled={disabled} onPress={onPress} style={[styles.action, disabled && styles.disabled]}>
    <Text style={[styles.actionText, disabled && styles.disabledText]}>{label}</Text>
  </Pressable>;
}

export function RecordEntryScreen({ api, onClose, onSaved }: EntryProps) {
  const [draft, setDraft] = useState(createDraft);
  const [dirty, setDirty] = useState(false);
  const [confirmClose, setConfirmClose] = useState(false);
  const [selectingLocation, setSelectingLocation] = useState(false);
  const [saving, setSaving] = useState(false);
  const [picking, setPicking] = useState(false);
  const [pendingSave, setPendingSave] = useState(false);
  const [notice, setNotice] = useState<string>();
  const savingRef = useRef(false);
  const pickingRef = useRef(false);
  const attempt = useRef<RecordAttempt>({ photos: new Map() });
  const editDisabled = saving || pendingSave;

  function update<K extends keyof RecordDraft>(key: K, value: RecordDraft[K]) {
    setDirty(true);
    setDraft(previous => ({ ...previous, [key]: value }));
  }

  const goBack = useCallback(() => {
    if (savingRef.current || pickingRef.current) return;
    if (selectingLocation) setSelectingLocation(false);
    else if (dirty) setConfirmClose(true);
    else onClose();
  }, [dirty, onClose, selectingLocation]);

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => { goBack(); return true; });
    return () => subscription.remove();
  }, [goBack]);

  async function addPhotos(camera: boolean) {
    if (pickingRef.current || savingRef.current || pendingSave) return;
    pickingRef.current = true;
    setPicking(true);
    setNotice(undefined);
    try {
      const photos = await pickRecordPhotos(camera, 3 - draft.photos.length);
      if (photos.length) update('photos', appendPhotos(draft.photos, photos));
    } catch (error) {
      setNotice(error instanceof Error ? error.message : '사진을 열지 못했어요. 다시 시도해 주세요.');
    } finally {
      pickingRef.current = false;
      setPicking(false);
    }
  }

  async function save() {
    if (savingRef.current || pickingRef.current || !buildRecord(draft)) return;
    savingRef.current = true;
    setSaving(true);
    setNotice(undefined);
    try {
      const id = await api.submit(draft, attempt.current);
      onSaved(id);
    } catch {
      const unresolved = !!attempt.current.submission;
      setPendingSave(unresolved);
      setNotice(unresolved ? '저장 여부를 확인하지 못했어요. 다시 시도해 같은 기록의 저장 결과를 확인해 주세요.' : '기록을 저장하지 못했어요. 연결을 확인한 뒤 다시 시도해 주세요.');
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  if (selectingLocation) return <LocationSelection initial={draft.location} onBack={goBack} onSelect={position => { update('location', position); setSelectingLocation(false); }} />;

  return (
    <SafeAreaView style={styles.surface}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Header title="발견·채집 기록" onBack={goBack} />
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.form}>
          <View style={styles.group}>
            <View style={[styles.row, styles.between]}><Label note="필수">사진</Label><Text style={styles.muted}>{draft.photos.length}/3장</Text></View>
            <View style={styles.row}>
              <PhotoButton camera label="촬영하기" disabled={picking || editDisabled || draft.photos.length === 3} onPress={() => void addPhotos(true)} />
              <PhotoButton label="사진 첨부" disabled={picking || editDisabled || draft.photos.length === 3} onPress={() => void addPhotos(false)} />
            </View>
            {draft.photos.length ? <View style={styles.row}>
              {draft.photos.map((photo, index) => <View key={photo.id} style={styles.photo}>
                <Image accessibilityLabel={`첨부 사진 ${index + 1}`} source={{ uri: photo.uri }} style={styles.photoImage} />
                <Pressable accessibilityRole="button" accessibilityLabel={`사진 ${index + 1} 삭제`} disabled={editDisabled || picking} onPress={() => update('photos', draft.photos.filter(item => item.id !== photo.id))} style={styles.remove}>
                  <View style={styles.removeIcon}><X size={17} color={colors.text} /></View>
                </Pressable>
              </View>)}
            </View> : <Text style={styles.muted}>사진을 1장 이상 추가해 주세요</Text>}
          </View>

          <View style={styles.group}>
            <Label>곤충 이름</Label>
            <View style={styles.row}>
              <TextInput accessibilityLabel="곤충 이름" editable={!draft.unknownName && !editDisabled} value={draft.speciesLabel} onChangeText={value => update('speciesLabel', value)} maxLength={100} placeholder="곤충 이름 입력" placeholderTextColor={colors.textPlaceholder} style={[styles.field, styles.flex]} />
              <Pressable accessibilityRole="checkbox" accessibilityLabel="이름 모름" aria-checked={draft.unknownName} accessibilityState={{ checked: draft.unknownName }} disabled={editDisabled} style={[styles.field, styles.choice, draft.unknownName && styles.selected]} onPress={() => {
                setDirty(true);
                setDraft(previous => ({ ...previous, unknownName: !previous.unknownName, speciesLabel: previous.unknownName ? previous.speciesLabel : '' }));
              }}><Text style={styles.body}>{draft.unknownName ? '☑' : '□'} 이름 모름</Text></Pressable>
            </View>
          </View>

          <View style={styles.group}>
            <Label>기록 유형</Label>
            <View style={styles.row} accessibilityRole="radiogroup">
              {(['observed', 'collected'] as const).map(kind => {
                const label = kind === 'observed' ? '관찰' : '채집';
                const checked = draft.kind === kind;
                return <Pressable key={kind} accessibilityRole="radio" accessibilityLabel={label} aria-checked={checked} accessibilityState={{ checked }} disabled={editDisabled} style={[styles.field, styles.choice, styles.flex, checked && styles.selected]} onPress={() => update('kind', kind)}><Text style={styles.body}>{checked ? '◉' : '○'} {label}</Text></Pressable>;
              })}
            </View>
          </View>

          <View style={styles.group}>
            <Label note="선택">발견 위치</Label>
            {draft.location && <Text style={styles.muted}>{coordinateLabel(draft.location)}</Text>}
            <Pressable accessibilityRole="button" disabled={editDisabled} style={[styles.field, styles.locationField]} onPress={() => setSelectingLocation(true)}>
              <MapPin color={colors.textSecondary} size={18} /><Text style={styles.body}>{draft.location ? '지도에서 변경' : '지도에서 발견 위치 선택'}</Text>
            </Pressable>
            {draft.location && <Pressable accessibilityRole="button" disabled={editDisabled} style={styles.removeLocation} onPress={() => update('location', null)}><Text style={styles.muted}>선택한 위치 삭제</Text></Pressable>}
          </View>

          <View style={styles.group}>
            <Label>발견 날짜·시간</Label>
            <View style={styles.row}>
              <DateTimeInput mode="date" value={draft.date} onChange={value => update('date', value)} disabled={editDisabled} />
              <DateTimeInput mode="time" value={draft.time} onChange={value => update('time', value)} disabled={editDisabled} />
            </View>
            {!!draft.date && !!draft.time && !occurrence(draft.date, draft.time) && <Text accessibilityRole="alert" style={styles.muted}>현재 시각 이전의 올바른 날짜와 시간을 선택해 주세요.</Text>}
          </View>

          <View style={styles.group}>
            <Label note="선택">메모</Label>
            <TextInput accessibilityLabel="메모" multiline editable={!editDisabled} maxLength={2000} value={draft.description} onChangeText={value => update('description', value)} placeholder="주변 환경이나 곤충 행동을 적어 주세요" placeholderTextColor={colors.textPlaceholder} style={[styles.field, styles.memo]} />
          </View>
        </ScrollView>

        <View style={styles.footer}>
          {notice ? <Text accessibilityRole="alert" style={styles.notice}>{notice}</Text> : !buildRecord(draft) && <Text style={styles.muted}>필수 항목을 입력하면 작성할 수 있어요</Text>}
          <Action label={saving ? '저장 중…' : notice && buildRecord(draft) ? '다시 시도' : '작성완료'} disabled={saving || picking || !buildRecord(draft)} onPress={() => void save()} />
        </View>
      </KeyboardAvoidingView>
      <Modal visible={confirmClose} transparent animationType="fade" onRequestClose={() => setConfirmClose(false)}>
        <View style={styles.scrim}><View accessibilityViewIsModal style={styles.dialog}>
          <Text accessibilityRole="header" style={styles.title}>기록 작성을 그만할까요?</Text>
          <Text style={styles.body}>{pendingSave ? '저장됐을 수 있어요. 내 기록에서 확인할 수 있어요.' : '작성 중인 내용은 저장되지 않아요.'}</Text>
          <Action label="계속 작성" onPress={() => setConfirmClose(false)} />
          <Pressable accessibilityRole="button" style={styles.leave} onPress={onClose}><Text style={styles.muted}>나가기</Text></Pressable>
        </View></View>
      </Modal>
    </SafeAreaView>
  );
}

function PhotoButton({ camera, label, disabled, onPress }: { camera?: boolean; label: string; disabled: boolean; onPress: () => void }) {
  const Icon = camera ? Camera : ImagePlus;
  return <Pressable accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled} style={[styles.photoButton, disabled && styles.disabled]} onPress={onPress}>
    <Icon size={21} color={colors.primary} /><Text style={styles.body}>{label}</Text>
  </Pressable>;
}

function coordinateLabel(position: Position) {
  return `${position.latitude.toFixed(5)}, ${position.longitude.toFixed(5)}`;
}

function LocationSelection({ initial, onBack, onSelect }: { initial: Position | null; onBack: () => void; onSelect: (position: Position) => void }) {
  const [position, setPosition] = useState(initial);
  const [camera, setCamera] = useState(initial);
  const [status, setStatus] = useState<DiscoveryMapStatus>('loading');
  const [notice, setNotice] = useState<string>();
  const [locating, setLocating] = useState(false);
  const selection = useRef(0);
  async function locate() {
    if (locating) return;
    const target = ++selection.current;
    setLocating(true);
    setNotice(undefined);
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (!permission.granted) throw new Error('위치 권한을 허용하거나 지도에서 직접 선택해 주세요.');
      const { coords } = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const next = { longitude: coords.longitude, latitude: coords.latitude };
      if (selection.current === target) { setPosition(next); setCamera(next); }
    } catch (error) {
      if (selection.current === target) setNotice(error instanceof Error && error.message.startsWith('위치 권한') ? error.message : '현재 위치를 확인하지 못했어요. 지도에서 직접 선택해 주세요.');
    } finally { setLocating(false); }
  }
  return <SafeAreaView style={styles.surface}>
    <Header title="발견 위치 선택" onBack={onBack} />
    <View style={styles.flex}>
      {token && <DiscoveryMapSurface token={token} ornamentInset={16} onStatus={setStatus} pin={position} cameraTarget={camera} onPickLocation={point => { selection.current += 1; setPosition(point); }} />}
      {(!token || status === 'failed') && <Text accessibilityRole="alert" style={styles.mapNotice}>지도를 불러오지 못했어요. 뒤로 돌아가 위치 없이 저장할 수 있어요.</Text>}
      {token && <Pressable accessibilityRole="button" accessibilityLabel="현재 위치 사용" disabled={locating} style={styles.locate} onPress={() => void locate()}><LocateFixed color={colors.location} size={22} /></Pressable>}
    </View>
    <View style={styles.footer}>
      {notice && <Text accessibilityRole="alert" style={styles.notice}>{notice}</Text>}
      <Text style={styles.muted}>{position ? coordinateLabel(position) : '지도에서 발견 지점을 선택해 주세요'}</Text>
      <Action label="이 위치로 설정" disabled={!position} onPress={() => { if (position) onSelect(position); }} />
    </View>
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  surface: { flex: 1, backgroundColor: colors.background }, flex: { flex: 1 },
  header: { minHeight: 56, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 6 },
  back: { width: 52, height: 48, alignItems: 'center', justifyContent: 'center' }, title: { color: colors.text, fontSize: 20, fontWeight: '700' },
  form: { paddingHorizontal: 16, paddingTop: 10, paddingBottom: 16, gap: 22 }, group: { gap: 9 },
  label: { color: colors.text, fontSize: 16, fontWeight: '700' }, muted: { color: colors.textSecondary, fontSize: 13 }, body: { color: colors.text, fontSize: 15 },
  row: { flexDirection: 'row', gap: 10, alignItems: 'center' }, between: { justifyContent: 'space-between' },
  photoButton: { flex: 1, minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderWidth: 1, borderColor: colors.photoTileBorder, borderRadius: 16, backgroundColor: colors.photoTile, paddingHorizontal: 4 },
  photo: { flex: 1, maxWidth: 135, aspectRatio: 1, borderRadius: 12, overflow: 'hidden', backgroundColor: colors.formField }, photoImage: { width: '100%', height: '100%' },
  remove: { position: 'absolute', top: 0, right: 0, width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }, removeIcon: { padding: 4, borderRadius: 999, backgroundColor: colors.loginBackground },
  field: { minHeight: 48, borderRadius: 16, borderWidth: 1, borderColor: colors.formFieldBorder, backgroundColor: colors.formField, paddingHorizontal: 14, color: colors.text, fontSize: 15 },
  choice: { justifyContent: 'center' }, selected: { borderColor: colors.primary, backgroundColor: colors.activeTabSurface },
  locationField: { flexDirection: 'row', alignItems: 'center', gap: 8 }, removeLocation: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  memo: { minHeight: 112, textAlignVertical: 'top', paddingTop: 12, paddingBottom: 12 },
  footer: { backgroundColor: colors.formFooter, borderTopWidth: 1, borderColor: colors.formFieldBorder, padding: 16, alignItems: 'center', gap: 8 },
  action: { minHeight: 48, width: '100%', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12, borderRadius: 30, backgroundColor: colors.primary },
  actionText: { color: colors.onPrimary, fontSize: 16, fontWeight: '700' }, disabled: { backgroundColor: colors.formField, opacity: 0.8 }, disabledText: { color: colors.textPlaceholder }, notice: { color: colors.text, textAlign: 'center', fontSize: 14 },
  scrim: { flex: 1, justifyContent: 'center', paddingHorizontal: 24, backgroundColor: '#0009' }, dialog: { backgroundColor: colors.mapPanel, padding: 20, borderRadius: 24, gap: 12 }, leave: { alignItems: 'center', justifyContent: 'center', minHeight: 44 },
  locate: { position: 'absolute', right: 16, top: 16, width: 48, height: 48, borderRadius: 24, backgroundColor: colors.mapPanel, alignItems: 'center', justifyContent: 'center' }, mapNotice: { margin: 16, alignSelf: 'flex-start', padding: 12, borderRadius: 12, backgroundColor: colors.mapPanel, color: colors.text },
});
