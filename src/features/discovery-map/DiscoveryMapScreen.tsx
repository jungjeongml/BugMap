import { Map, MessageCircle, Plus, Search, UserRound, UsersRound, X } from 'lucide-react-native';
import { type ComponentRef, type ReactNode, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { BackHandler, Platform, Pressable, StatusBar, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getPublicMapboxToken } from '../../config/mapbox.mjs';
import { layout, mapFlowColors as colors } from '../../theme/tokens';
import { useCurrentLocation } from '../current-location/useCurrentLocation';
import { RecordRow } from '../records/RecordRow';
import { RecordDetailScreen } from '../records/detail/RecordDetailScreen';
import { RecordEntryScreen } from '../records/entry/RecordEntryScreen';
import { CommunityScreen } from '../community/CommunityScreen';
import { communityEnabled } from '../community/boardApi';
import { MyRecordsScreen } from '../records/mine/MyRecordsScreen';
import type { MapRecord, RecordsApi } from '../records/recordsApi';
import type { Position } from '../records/entry/recordDraft';
import { DiscoveryMapSurface, type MapSelection } from './DiscoveryMapSurface';
import { MapLocateButton } from './MapLocateButton';
import { RecordClusterPanel } from './RecordClusterPanel';
import type { DiscoveryMapStatus } from './discoveryMapLoad';
import { collectViewport, type Bbox } from './recordViewport';

const token = getPublicMapboxToken(process.env.EXPO_PUBLIC_BUGMAP_MAPBOX_TOKEN);
const panelBottomPadding = 36;
const panelHeight = 188;
const actionGap = 8;

const tabs = [
  { label: '지도', Icon: Map, selected: true },
  { label: '커뮤니티', Icon: UsersRound, selected: false },
  { label: '채팅', Icon: MessageCircle, selected: false },
  { label: '마이', Icon: UserRound, selected: false },
];

const statusMessages = {
  missing: '지도를 표시하려면 Mapbox 공개 토큰이 필요해요.',
  loading: '지도를 불러오고 있어요.',
  failed: '지도를 불러오지 못했어요.',
};

type RecordView = 'map' | 'entry' | 'mine' | 'community';
const emptyRecords: MapRecord[] = [];

function webFocus() {
  if (Platform.OS === 'web' && document.activeElement instanceof HTMLElement) return document.activeElement;
}

function restoreWebFocus(previous?: HTMLElement) {
  if (previous) requestAnimationFrame(() => { if (previous.isConnected) previous.focus(); });
}

type MyProfile = { onLogin: () => void; displayName: string; onSaveNickname: (displayName: string) => Promise<void> };

export function DiscoveryMapScreen({ sessionControls, recordsApi, myProfile }: {
  sessionControls?: ReactNode; recordsApi?: RecordsApi; myProfile?: MyProfile;
}) {
  const insets = useSafeAreaInsets();
  const [footerHeight, setFooterHeight] = useState(0);
  const [mapStatus, setMapStatus] = useState<DiscoveryMapStatus>('loading');
  const [view, setView] = useState<RecordView>('map');
  const [detailId, setDetailId] = useState<string>();
  const [records, setRecords] = useState<MapRecord[]>(emptyRecords);
  const [bounds, setBounds] = useState<Bbox>();
  const [selection, setSelection] = useState<MapSelection>();
  const [query, setQuery] = useState<'loading' | 'ready' | 'failed' | 'limit'>('loading');
  const [refresh, setRefresh] = useState(0);
  const [saved, setSaved] = useState(false);
  const [userPosition, setUserPosition] = useState<Position>();
  const [locationNotice, setLocationNotice] = useState<string>();
  const { locate, locating } = useCurrentLocation();
  const showMap = view === 'map' && !detailId;
  const mapLayer = useRef<ComponentRef<typeof View>>(null);
  const mineLayer = useRef<ComponentRef<typeof View>>(null);
  const screenFocus = useRef<HTMLElement | undefined>(undefined);
  const detailFocus = useRef<HTMLElement | undefined>(undefined);
  const closeScreen = useCallback(() => { setView('map'); restoreWebFocus(screenFocus.current); }, []);
  const closeDetail = useCallback(() => { setDetailId(undefined); restoreWebFocus(detailFocus.current); }, []);
  const closeSelection = useCallback(() => setSelection(undefined), []);

  function openScreen(screen: 'entry' | 'mine' | 'community') {
    screenFocus.current = webFocus();
    setView(screen);
  }

  function openDetail(id: string) {
    detailFocus.current = webFocus();
    setDetailId(id);
  }

  async function locateOnMap() {
    setLocationNotice(undefined);
    const position = await locate();
    if (!position) return;
    if (position === 'denied' || position === 'unavailable') {
      setLocationNotice(position === 'denied' ? '현재 위치를 보려면 위치 권한을 허용해 주세요.' : '현재 위치를 확인하지 못했어요. 다시 시도해 주세요.');
      return;
    }
    closeSelection();
    setUserPosition(position);
  }

  useLayoutEffect(() => {
    if (Platform.OS !== 'web') return;
    if (mapLayer.current instanceof HTMLElement) mapLayer.current.inert = !showMap;
    if (mineLayer.current instanceof HTMLElement) mineLayer.current.inert = !!detailId;
  }, [showMap, view, detailId]);
  const updateBounds = useCallback((next: Bbox) => {
    setBounds(previous => previous?.every((value, index) => Math.abs(value - next[index]) < 0.000001) ? previous : next);
  }, []);

  useEffect(() => {
    if (!bounds || !recordsApi) return;
    const controller = new AbortController();
    setQuery('loading');
    setSelection(undefined);
    setRecords(emptyRecords);
    void collectViewport(cursor => recordsApi.map(bounds, cursor, controller.signal), controller.signal).then(result => {
      if (controller.signal.aborted) return;
      if (result.kind === 'ready') setRecords(result.items);
      setQuery(result.kind);
    }, () => { if (!controller.signal.aborted) setQuery('failed'); });
    return () => controller.abort();
  }, [bounds, recordsApi, refresh]);

  useEffect(() => {
    if (!showMap || !selection) return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => { closeSelection(); return true; });
    return () => subscription.remove();
  }, [showMap, selection, closeSelection]);

  useEffect(() => {
    if (!saved) return;
    const timeout = setTimeout(() => setSaved(false), 5000);
    return () => clearTimeout(timeout);
  }, [saved]);

  const cluster = selection?.kind === 'cluster' ? selection : undefined;
  const clusterRecords = cluster ? records.filter(record => cluster.recordIds.includes(record.id)) : [];
  const selected = selection?.kind === 'record' ? records.find(record => record.id === selection.id) : undefined;

  const bottomPadding = Math.max(panelBottomPadding, insets.bottom);
  const ornamentInset = (footerHeight || panelHeight + bottomPadding - panelBottomPadding
    + layout.buttonHeight + actionGap) + 12;
  const status = token ? mapStatus : 'missing';

  return (
    <View style={styles.screen}>
      <StatusBar barStyle="light-content" />
      <View ref={mapLayer} style={StyleSheet.absoluteFill} aria-hidden={!showMap} accessibilityElementsHidden={!showMap} importantForAccessibility={showMap ? 'auto' : 'no-hide-descendants'} pointerEvents={showMap ? 'auto' : 'none'}>
      {token && (
        <DiscoveryMapSurface
          token={token}
          ornamentInset={ornamentInset}
          onStatus={setMapStatus}
          records={records}
          onBounds={recordsApi ? updateBounds : undefined}
          onSelect={recordsApi ? setSelection : undefined}
          selectedCluster={cluster?.clusterId}
          clusterPosition={cluster?.position}
          selectedRecord={selected?.id}
          pin={userPosition}
          cameraTarget={userPosition}
        />
      )}

      {recordsApi && !cluster && (saved || (status === 'ready' && bounds && (query === 'failed' || query === 'limit'))) && (
        <View style={[styles.mapFeedback, { top: insets.top + 64 }]}>
          <Text accessibilityLiveRegion="polite" style={styles.mapFeedbackText}>
            {saved ? '기록을 저장했어요.' : query === 'failed' ? '기록을 불러오지 못했어요.' : '기록을 보려면 지도를 확대해 주세요.'}
          </Text>
          {query === 'failed' && <Pressable accessibilityRole="button" style={styles.feedbackAction} onPress={() => setRefresh(value => value + 1)}><Text style={styles.feedbackLink}>다시 시도</Text></Pressable>}
          {saved && <Pressable accessibilityRole="button" style={styles.feedbackAction} onPress={() => openScreen('mine')}><Text style={styles.feedbackLink}>내 기록</Text></Pressable>}
        </View>
      )}

      {status !== 'ready' && (
        <View pointerEvents="none" style={styles.status}>
          <Text
            accessibilityRole={status === 'loading' ? undefined : 'alert'}
            accessibilityLiveRegion="polite"
            style={styles.statusText}
          >
            {statusMessages[status]}
          </Text>
        </View>
      )}

      {sessionControls && (
        <View pointerEvents="box-none" style={[styles.sessionControls, { top: insets.top + 8 }]}>
          {sessionControls}
        </View>
      )}

      {cluster && clusterRecords.length > 0 ? <RecordClusterPanel key={cluster.clusterId} records={clusterRecords} loadThumbnail={recordsApi?.thumbnail} onClose={closeSelection} onOpenRecord={openDetail} onLayout={event => setFooterHeight(event.nativeEvent.layout.height)} /> : <View
        pointerEvents="box-none"
        onLayout={event => setFooterHeight(event.nativeEvent.layout.height)}
        style={styles.footer}
      >
        {selected && <View style={styles.selectedCard}>
          <Pressable accessibilityRole="button" accessibilityLabel="선택한 기록 닫기" style={styles.closeCard} onPress={closeSelection}><X size={20} color={colors.text} /></Pressable>
          <RecordRow record={selected} loadThumbnail={recordsApi?.thumbnail} showKind onPress={() => openDetail(selected.id)} />
        </View>}
        <View pointerEvents="box-none" style={styles.actions}>
          <MapLocateButton
            label="내 위치로 이동"
            disabled={status !== 'ready' || locating}
            locating={locating}
            onPress={() => void locateOnMap()}
            style={status !== 'ready' && styles.locateDisabled}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: !recordsApi }}
            disabled={!recordsApi}
            onPress={() => openScreen('entry')}
            style={styles.record}
          >
            <Plus color={colors.onPrimary} size={24} />
            <Text style={styles.recordLabel}>발견/채집 기록하기</Text>
          </Pressable>
        </View>

        <View style={[styles.panel, { paddingBottom: bottomPadding }]}>
          {(locating || locationNotice) && <Text accessibilityLiveRegion="polite" style={styles.locationNotice}>{locating ? '현재 위치를 찾고 있어요.' : locationNotice}</Text>}
          <View style={styles.handleArea} accessible={false}>
            <View style={styles.handle} />
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: true }}
            disabled
            style={styles.search}
          >
            <Search color={colors.textPlaceholder} size={24} />
            <Text style={styles.searchLabel}>곤충 이름 또는 지역 검색</Text>
          </Pressable>
          <View accessibilityRole="tablist" style={styles.tabs}>
            {tabs.map(({ label, Icon, selected }) => {
              const color = selected ? colors.primary : colors.textSecondary;
              const enabled = (label === '마이' || (label === '커뮤니티' && communityEnabled)) && !!recordsApi && !!myProfile;
              return (
                <Pressable
                  key={label}
                  accessibilityRole="tab"
                  accessibilityState={{ disabled: !enabled, selected }}
                  disabled={!enabled}
                  onPress={enabled ? () => openScreen(label === '커뮤니티' ? 'community' : 'mine') : undefined}
                  style={[styles.tab, selected && styles.selectedTab]}
                >
                  <Icon color={color} size={24} />
                  <Text style={[styles.tabLabel, { color }]}>{label}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      </View>
      }
      </View>
      {recordsApi && view === 'entry' && <RecordEntryScreen api={recordsApi} onClose={closeScreen} onSaved={() => {
        closeScreen();
        setSaved(true);
        setRefresh(value => value + 1);
      }} />}
      {recordsApi && myProfile && view === 'community' && <CommunityScreen api={recordsApi.board}
        onMap={closeScreen} onMine={() => setView('mine')} onLogin={myProfile.onLogin} />}
      {recordsApi && myProfile && view === 'mine' && <View ref={mineLayer} style={StyleSheet.absoluteFill} aria-hidden={!!detailId} pointerEvents={detailId ? 'none' : 'auto'} accessibilityElementsHidden={!!detailId} importantForAccessibility={detailId ? 'no-hide-descendants' : 'auto'}>
        <MyRecordsScreen onCommunity={communityEnabled ? () => setView('community') : undefined} api={recordsApi} {...myProfile} onClose={closeScreen} onOpenRecord={openDetail} active={!detailId} />
      </View>}
      {recordsApi && detailId && <View style={StyleSheet.absoluteFill}><RecordDetailScreen key={detailId} id={detailId} api={recordsApi} onClose={closeDetail}
        onLocationSaved={() => setRefresh(value => value + 1)} /></View>}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  status: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', padding: layout.gutter },
  statusText: {
    overflow: 'hidden',
    color: colors.text,
    backgroundColor: colors.mapPanel,
    borderRadius: 16,
    paddingHorizontal: layout.gutter,
    paddingVertical: 12,
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
  },
  sessionControls: { position: 'absolute', left: layout.gutter, right: layout.gutter, alignItems: 'flex-end' },
  footer: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  selectedCard: { paddingHorizontal: layout.gutter, paddingBottom: 8 },
  closeCard: { alignSelf: 'flex-end', width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 24, marginBottom: 4, backgroundColor: colors.mapPanel },
  mapFeedback: { position: 'absolute', left: 16, right: 16, borderRadius: 16, backgroundColor: colors.mapPanel, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44 },
  mapFeedbackText: { color: colors.text, flex: 1 }, feedbackAction: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 4 }, feedbackLink: { color: colors.primary, fontWeight: '700' },
  actions: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 8,
    paddingHorizontal: layout.gutter,
    paddingBottom: actionGap,
  },
  locateDisabled: { opacity: 0.5 },
  locationNotice: { color: colors.text, paddingTop: 12, fontSize: 13 },
  record: {
    minHeight: layout.buttonHeight,
    minWidth: 184,
    maxWidth: '80%',
    borderRadius: 24,
    backgroundColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    gap: 8,
  },
  recordLabel: { flexShrink: 1, color: colors.onPrimary, fontSize: 14, lineHeight: 20, fontWeight: '700' },
  panel: {
    borderWidth: 1,
    borderColor: colors.mapPanelBorder,
    borderBottomWidth: 0,
    borderTopLeftRadius: layout.radius,
    borderTopRightRadius: layout.radius,
    backgroundColor: colors.mapPanel,
    paddingHorizontal: layout.gutter - 1,
  },
  handleArea: { alignItems: 'center', height: 43, paddingTop: 16 },
  handle: { width: 36, height: 4, borderRadius: 2, backgroundColor: colors.sheetHandle },
  search: {
    minHeight: layout.buttonHeight,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 10,
    borderWidth: 1,
    borderColor: colors.searchBorder,
    borderRadius: 24,
    backgroundColor: colors.searchSurface,
  },
  searchLabel: { flexShrink: 1, color: colors.textPlaceholder, fontSize: 14, lineHeight: 20, fontWeight: '500' },
  tabs: { flexDirection: 'row', marginTop: 8, gap: 4 },
  tab: {
    flex: 1,
    minHeight: 52,
    paddingVertical: 4,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    borderWidth: 1,
    borderColor: 'transparent',
    borderRadius: 18,
  },
  selectedTab: { backgroundColor: colors.activeTabSurface, borderColor: colors.activeTabBorder },
  tabLabel: { fontSize: 11, lineHeight: 14, fontWeight: '500', textAlign: 'center' },
});
