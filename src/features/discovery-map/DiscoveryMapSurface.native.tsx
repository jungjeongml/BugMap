import { isRunningInExpoGo } from 'expo';
import { useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet } from 'react-native';
import type { CircleLayerStyle } from '@rnmapbox/maps';
import { seoulForestCamera } from '../../config/mapbox.mjs';
import { mapFlowColors as colors } from '../../theme/tokens';
import { clusterBugImages } from './clusterBugImage';
import { createMapLoadTracker } from './discoveryMapLoad';
import { discoveryMapBasemap, discoveryMapStyle } from './discoveryMapStyle';
import type { DiscoveryMapSurfaceProps } from './DiscoveryMapSurface';
import { clusterLayer, clusterRadius, discoveryMaxZoom, locationPin, mapMarker, markerRadius, pinGeoJson, pinHaloLayer, pinLayer, pinOutlineLayer, pinSourceId, recordCountLabel, recordCountLayer, recordCountOffset, recordLabelLayer, recordMarkerLabel, recordsGeoJson, recordsLayer, recordsSourceId } from './recordLayers';
import { mapBounds } from './recordViewport';

type NativeMapbox = typeof import('@rnmapbox/maps');

const initialCamera: { centerCoordinate: GeoJSON.Position; zoomLevel: number } = {
  centerCoordinate: [seoulForestCamera.longitude, seoulForestCamera.latitude],
  zoomLevel: seoulForestCamera.zoom,
};

export function DiscoveryMapSurface({ token, ornamentInset, onStatus, records, selectedCluster, clusterPosition, selectedRecord, onBounds, onSelect, onPickLocation, pin, showRecords = true, cameraTarget }: DiscoveryMapSurfaceProps) {
  const [mapbox, setMapbox] = useState<NativeMapbox | null>(null);
  const hasLoadedViewport = useRef(false);
  const load = useMemo(() => createMapLoadTracker(onStatus), [onStatus]);
  const data = useMemo(() => recordsGeoJson(records ?? []), [records]);
  const location = useMemo(() => pinGeoJson(pin), [pin]);
  const source = useRef<InstanceType<NativeMapbox['ShapeSource']>>(null);
  const camera = useRef<import('@rnmapbox/maps').Camera>(null);
  const cameraDefaults = useRef(cameraTarget ? {
    centerCoordinate: [cameraTarget.longitude, cameraTarget.latitude], zoomLevel: 14,
  } : initialCamera);
  const appliedTarget = useRef(cameraTarget);
  const viewport = useRef(cameraDefaults.current);
  const cameraBeforeCluster = useRef<typeof initialCamera | null>(null);
  const selection = useRef(0);
  const latestRecords = useRef(records);
  latestRecords.current = records;

  useEffect(() => {
    if (clusterPosition) {
      cameraBeforeCluster.current ??= viewport.current;
      camera.current?.setCamera({ centerCoordinate: [clusterPosition.longitude, clusterPosition.latitude], padding: { paddingTop: 0, paddingBottom: ornamentInset, paddingLeft: 0, paddingRight: 0 }, animationDuration: 0 });
    } else if (cameraBeforeCluster.current) {
      camera.current?.setCamera({ ...cameraBeforeCluster.current, padding: { paddingTop: 0, paddingBottom: 0, paddingLeft: 0, paddingRight: 0 }, animationDuration: 0 });
      cameraBeforeCluster.current = null;
    }
  }, [clusterPosition, ornamentInset]);

  useEffect(() => {
    if (!camera.current || !cameraTarget || cameraTarget === appliedTarget.current) return;
    appliedTarget.current = cameraTarget;
    camera.current.setCamera({
      centerCoordinate: [cameraTarget.longitude, cameraTarget.latitude],
      zoomLevel: 14,
      animationMode: 'easeTo',
      animationDuration: 350,
    });
  }, [cameraTarget, mapbox]);

  useEffect(() => {
    if (isRunningInExpoGo()) {
      onStatus('failed');
      return;
    }

    let disposed = false;
    onStatus('loading');

    async function initialize() {
      try {
        // Bundle the SDK with the app while deferring evaluation until after the Expo Go guard.
        const sdk: NativeMapbox = require('@rnmapbox/maps');
        await sdk.setAccessToken(token);
        if (!disposed) setMapbox(sdk);
      } catch {
        if (!disposed) onStatus('failed');
      }
    }

    void initialize();
    return () => { disposed = true; };
  }, [token, onStatus]);

  if (!mapbox) return null;

  const { Camera, CircleLayer, Images, MapView, ShapeSource, StyleImport, SymbolLayer } = mapbox;
  const clusterActive = ['==', ['get', 'cluster_id'], selectedCluster ?? -1] as const;
  const recordActive = ['==', ['get', 'recordId'], selectedRecord ?? ''] as const;
  const recordPaint = (selected: typeof clusterActive | typeof recordActive): CircleLayerStyle => ({
    circleRadius: ['case', selected, markerRadius(mapMarker.selectedOutline), markerRadius(mapMarker.outline)],
    circleColor: ['case', selected, colors.primary, colors.observationMarkerSurface],
    circleStrokeColor: ['case', selected, colors.onPrimary, colors.observationOutline],
    circleStrokeWidth: ['case', selected, mapMarker.selectedOutline, mapMarker.outline],
    circleEmissiveStrength: 1,
  });
  return (
    <MapView
      style={StyleSheet.absoluteFill}
      styleURL={discoveryMapStyle}
      projection="mercator"
      compassEnabled={false}
      scaleBarEnabled={false}
      rotateEnabled={false}
      pitchEnabled={false}
      scrollEnabled={!clusterPosition}
      zoomEnabled={!clusterPosition}
      logoPosition={{ bottom: ornamentInset, left: 16 }}
      attributionPosition={{ bottom: ornamentInset, right: 16 }}
      onMapIdle={onBounds && (state => {
        viewport.current = { centerCoordinate: state.properties.center, zoomLevel: state.properties.zoom };
        if (clusterPosition) return;
        const { sw, ne } = state.properties.bounds;
        onBounds(mapBounds(sw[0], sw[1], ne[0], ne[1]));
      })}
      onPress={onPickLocation && (feature => {
        const [longitude, latitude] = feature.geometry.coordinates;
        onPickLocation({ longitude, latitude });
      })}
      onDidFinishLoadingStyle={() => load.recover('style')}
      onDidFinishLoadingMap={() => {
        hasLoadedViewport.current = true;
        load.recover('tiles');
        load.rendered();
      }}
      onMapLoadingError={error => {
        switch (error?.type) {
          case 'tile':
            // MapLoaded fires once per style. A missing tile while panning can coexist with a usable map.
            if (!hasLoadedViewport.current) load.fail('tiles');
            break;
          case 'sprite':
          case 'glyphs':
            break;
          case 'source':
            load.fail('source');
            break;
          default:
            load.fail('style');
        }
      }}
    >
      <Camera ref={camera} defaultSettings={cameraDefaults.current} maxZoomLevel={discoveryMaxZoom} />
      <StyleImport id="basemap" existing config={discoveryMapBasemap} />
      {showRecords && <Images images={clusterBugImages} />}
      <ShapeSource id={pinSourceId} shape={location}>
        <CircleLayer id={pinHaloLayer} slot="top" style={{ circleRadius: locationPin.haloRadius, circleColor: colors.locationPinHalo, circleEmissiveStrength: 1 }} />
        <CircleLayer id={pinOutlineLayer} slot="top" style={{ circleRadius: locationPin.outlineRadius, circleColor: colors.background, circleEmissiveStrength: 1 }} />
        <CircleLayer id={pinLayer} slot="top" style={{ circleRadius: locationPin.radius, circleColor: colors.primary, circleStrokeColor: '#FFFFFF', circleStrokeWidth: locationPin.strokeWidth, circleEmissiveStrength: 1 }} />
      </ShapeSource>
      {showRecords && <ShapeSource id={recordsSourceId} ref={source} shape={data} cluster clusterRadius={clusterRadius} clusterMaxZoomLevel={discoveryMaxZoom} onPress={async event => {
        const feature = event.features[0];
        if (!feature || !onSelect) return;
        const version = ++selection.current;
        const { recordId, cluster_id, point_count } = feature.properties ?? {};
        if (typeof recordId === 'string') onSelect({ kind: 'record', id: recordId });
        if (typeof cluster_id !== 'number' || typeof point_count !== 'number' || feature.geometry.type !== 'Point') return;
        const [longitude, latitude] = feature.geometry.coordinates;
        try {
          const leaves = await source.current?.getClusterLeaves(feature, point_count, 0);
          if (!leaves || version !== selection.current || records !== latestRecords.current || leaves.features.length !== point_count) return;
          onSelect({ kind: 'cluster', clusterId: cluster_id, recordIds: leaves.features.map((item: GeoJSON.Feature) => String(item.properties?.recordId)), position: { longitude, latitude } });
        } catch { /* The native source can change while the camera moves. */ }
      }}>
        <CircleLayer id={clusterLayer} filter={['has', 'point_count']} slot="top" style={recordPaint(clusterActive)} />
        <CircleLayer id={recordsLayer} filter={['!', ['has', 'point_count']]} slot="top" style={recordPaint(recordActive)} />
        <SymbolLayer id={recordLabelLayer} slot="top" style={{
          textField: recordMarkerLabel(selectedCluster, selectedRecord), textAnchor: 'center', textSize: 12, textAllowOverlap: true, textEmissiveStrength: 1,
        }} />
        <SymbolLayer id={recordCountLayer} filter={['has', 'point_count']} slot="top" style={{
          textField: recordCountLabel, textAnchor: 'center', textSize: 12, textAllowOverlap: true, textIgnorePlacement: true,
          textTranslate: recordCountOffset, textTranslateAnchor: 'viewport', textColor: ['case', clusterActive, colors.onPrimary, colors.text], textEmissiveStrength: 1,
        }} />
      </ShapeSource>}
    </MapView>
  );
}
