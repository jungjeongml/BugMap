import { LocateFixed } from 'lucide-react-native';
import { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { getPublicMapboxToken } from '../../config/mapbox.mjs';
import { mapFlowColors as colors } from '../../theme/tokens';
import { useCurrentLocation } from '../current-location/useCurrentLocation';
import { DiscoveryMapSurface } from '../discovery-map/DiscoveryMapSurface';
import type { DiscoveryMapStatus } from '../discovery-map/discoveryMapLoad';
import type { Position } from './entry/recordDraft';
import { RecordScreen } from './RecordScreen';

const token = getPublicMapboxToken(process.env.EXPO_PUBLIC_BUGMAP_MAPBOX_TOKEN);

export function LocationSelection({ initial, onBack, onSelect, saving = false, error }: {
  initial: Position | null;
  onBack: () => void;
  onSelect: (position: Position) => void;
  saving?: boolean;
  error?: string;
}) {
  const [position, setPosition] = useState(initial);
  const [camera, setCamera] = useState(initial);
  const [status, setStatus] = useState<DiscoveryMapStatus>('loading');
  const [notice, setNotice] = useState<string>();
  const { locate, locating } = useCurrentLocation();
  const selection = useRef(0);

  async function locateOnMap() {
    const target = ++selection.current;
    setNotice(undefined);
    const next = await locate();
    if (!next || selection.current !== target) return;
    if (next === 'denied' || next === 'unavailable') {
      setNotice(next === 'denied' ? '위치 권한을 허용하거나 지도에서 직접 선택해 주세요.' : '현재 위치를 확인하지 못했어요. 지도에서 직접 선택해 주세요.');
      return;
    }
    setPosition(next);
    setCamera(next);
  }

  const disabled = !position || saving;
  return <RecordScreen title="발견 위치 선택" onBack={onBack} backDisabled={saving}>
    <View style={styles.map}>
      {token && <DiscoveryMapSurface token={token} ornamentInset={16} onStatus={setStatus} pin={position} cameraTarget={camera}
        onPickLocation={saving ? undefined : point => { selection.current += 1; setPosition(point); }} />}
      {(!token || status === 'failed') && <Text accessibilityRole="alert" style={styles.mapNotice}>지도를 불러오지 못했어요.</Text>}
      {token && <Pressable accessibilityRole="button" accessibilityLabel="현재 위치 사용" accessibilityState={{ disabled: saving || locating, busy: locating }} disabled={saving || locating}
        style={styles.locate} onPress={() => void locateOnMap()}><LocateFixed color={colors.location} size={22} /></Pressable>}
    </View>
    <View style={styles.footer}>
      {(error || notice) && <Text accessibilityRole="alert" style={styles.notice}>{error || notice}</Text>}
      <Text style={styles.muted}>{position ? `${position.latitude.toFixed(5)}, ${position.longitude.toFixed(5)}` : '지도에서 발견 지점을 선택해 주세요'}</Text>
      <Pressable accessibilityRole="button" accessibilityState={{ disabled, busy: saving }} disabled={disabled} style={[styles.action, disabled && styles.disabled]}
        onPress={() => { if (position) { selection.current += 1; onSelect(position); } }}>
        <Text style={[styles.actionText, disabled && styles.disabledText]}>{saving ? '저장 중…' : error ? '다시 시도' : '이 위치로 설정'}</Text>
      </Pressable>
    </View>
  </RecordScreen>;
}

const styles = StyleSheet.create({
  map: { flex: 1 },
  locate: { position: 'absolute', right: 16, top: 16, width: 48, height: 48, borderRadius: 24, backgroundColor: colors.mapPanel, alignItems: 'center', justifyContent: 'center' },
  mapNotice: { margin: 16, alignSelf: 'flex-start', padding: 12, borderRadius: 12, backgroundColor: colors.mapPanel, color: colors.text },
  footer: { backgroundColor: colors.formFooter, borderTopWidth: 1, borderColor: colors.formFieldBorder, padding: 16, alignItems: 'center', gap: 8 },
  action: { minHeight: 48, width: '100%', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12, borderRadius: 30, backgroundColor: colors.primary },
  actionText: { color: colors.onPrimary, fontSize: 16, fontWeight: '700' },
  disabled: { backgroundColor: colors.formField, opacity: 0.8 },
  disabledText: { color: colors.textPlaceholder },
  notice: { color: colors.text, textAlign: 'center', fontSize: 14 },
  muted: { color: colors.textSecondary, fontSize: 13 },
});
