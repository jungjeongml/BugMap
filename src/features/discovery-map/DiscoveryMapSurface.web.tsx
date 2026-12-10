import { type CSSProperties, useEffect, useRef } from 'react';
import type { GeoJSONSource, LngLat, Map as MapboxMap, PaddingOptions } from 'mapbox-gl';
import type { Feature } from 'geojson';
import 'mapbox-gl/dist/mapbox-gl.css';
import './discoveryMapSurface.css';
import { seoulForestCamera } from '../../config/mapbox.mjs';
import { mapFlowColors as colors } from '../../theme/tokens';
import { clusterBugImages } from './clusterBugImage';
import { createMapLoadTracker } from './discoveryMapLoad';
import { discoveryMapBasemap, discoveryMapStyle } from './discoveryMapStyle';
import type { DiscoveryMapSurfaceProps } from './DiscoveryMapSurface';
import { clusterLayer, clusterRadius, discoveryMaxZoom, locationPin, mapMarker, markerRadius, pinGeoJson, pinHaloLayer, pinLayer, pinOutlineLayer, pinSourceId, recordCountLabel, recordCountLayer, recordCountOffset, recordLabelLayer, recordMarkerLabel, recordsGeoJson, recordsLayer, recordsSourceId } from './recordLayers';
import { mapBounds } from './recordViewport';

type MapResourceError = {
  error: { message: string; url?: string };
  source?: { type: string };
  sourceId?: string;
  tile?: unknown;
};

export function DiscoveryMapSurface(props: DiscoveryMapSurfaceProps) {
  const { token, ornamentInset, onStatus, records, selectedCluster, clusterPosition, selectedRecord, pin, cameraTarget, showRecords = true } = props;
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapboxMap | null>(null);
  const current = useRef(props);
  const cameraBeforeCluster = useRef<{ center: LngLat; zoom: number; padding: PaddingOptions } | null>(null);
  current.current = props;

  useEffect(() => { (mapRef.current?.getSource(recordsSourceId) as GeoJSONSource | undefined)?.setData(recordsGeoJson(records ?? [])); }, [records]);
  useEffect(() => { (mapRef.current?.getSource(pinSourceId) as GeoJSONSource | undefined)?.setData(pinGeoJson(pin)); }, [pin]);
  useEffect(() => { if (mapRef.current?.getLayer(recordsLayer)) highlight(mapRef.current, selectedCluster, selectedRecord); }, [selectedCluster, selectedRecord]);
  const clusterOpen = !!clusterPosition;
  useEffect(() => {
    const map = mapRef.current;
    if (!clusterOpen || !map) return;
    const handlers = [map.dragPan, map.scrollZoom, map.doubleClickZoom, map.touchZoomRotate, map.touchPitch, map.boxZoom, map.keyboard].filter(handler => handler.isEnabled());
    for (const handler of handlers) handler.disable();
    return () => {
      for (const handler of handlers) handler.enable();
      map.touchZoomRotate.disableRotation();
    };
  }, [clusterOpen]);
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (!clusterPosition) {
      const previous = cameraBeforeCluster.current;
      if (previous) {
        cameraBeforeCluster.current = null;
        map.jumpTo(previous);
      }
      return;
    }
    const center = [clusterPosition.longitude, clusterPosition.latitude] as [number, number];
    const container = map.getContainer();
    const bottom = Math.max(0, Math.min(ornamentInset, container.clientHeight - 80));
    const marker = map.project(center);
    cameraBeforeCluster.current ??= { center: map.getCenter(), zoom: map.getZoom(), padding: map.getPadding() };
    if (marker.y > container.clientHeight - bottom - 30 || marker.y < 40) {
      map.jumpTo({ center, padding: { top: 0, bottom, left: 0, right: 0 } });
    }
  }, [clusterPosition, ornamentInset]);
  useEffect(() => {
    if (cameraTarget) mapRef.current?.easeTo({ center: [cameraTarget.longitude, cameraTarget.latitude], zoom: 14 });
  }, [cameraTarget]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let disposed = false;
    let map: MapboxMap | undefined;
    let observer: ResizeObserver | undefined;
    let selectionVersion = 0;
    onStatus('loading');

    async function initialize(element: HTMLDivElement) {
      try {
        const { default: mapbox } = await import('mapbox-gl');
        if (disposed) return;

        const instance = new mapbox.Map({
          container: element,
          accessToken: token,
          style: discoveryMapStyle,
          config: { basemap: discoveryMapBasemap },
          center: [seoulForestCamera.longitude, seoulForestCamera.latitude],
          zoom: seoulForestCamera.zoom,
          maxZoom: discoveryMaxZoom,
          projection: 'mercator',
          language: 'ko',
          pitchWithRotate: false,
          dragRotate: false,
          logoPosition: 'bottom-left',
          locale: { 'AttributionControl.ToggleAttribution': '지도 출처', 'Map.Title': '발견 지도' },
        });
        map = instance;
        mapRef.current = instance;
        instance.touchZoomRotate.disableRotation();

        const load = createMapLoadTracker(onStatus);
        let loadedStyle = false;
        let loadedTile = false;
        let failedTile = false;

        instance.on('style.import.load', () => load.recover('style'));
        instance.on('style.load', () => { loadedStyle = true; });
        const reportBounds = () => {
          if (current.current.clusterPosition) return;
          const bounds = instance.getBounds();
          if (bounds) current.current.onBounds?.(mapBounds(bounds.getWest(), bounds.getSouth(), bounds.getEast(), bounds.getNorth()));
        };
        instance.on('load', () => {
          addLocationPinLayers(instance, current.current.pin);
          if (showRecords) {
            addRecordLayers(instance, current.current);
            for (const [id, { uri, scale }] of Object.entries(clusterBugImages)) {
              instance.loadImage(uri, (error, icon) => {
                if (!disposed && !error && icon) instance.addImage(id, icon, { pixelRatio: scale });
              });
            }
          }
          reportBounds();
          const target = current.current.cameraTarget;
          if (target) instance.jumpTo({ center: [target.longitude, target.latitude], zoom: 14 });
        });
        instance.on('moveend', reportBounds);
        instance.on('click', async event => {
          const handlers = current.current;
          if (handlers.onPickLocation) {
            const coordinate = event.lngLat.wrap();
            handlers.onPickLocation({ longitude: coordinate.lng, latitude: coordinate.lat });
            return;
          }
          const feature = instance.getLayer(recordsLayer) && instance.queryRenderedFeatures(event.point, { layers: [clusterLayer, recordsLayer] })[0];
          if (!feature || !handlers.onSelect) return;
          const version = ++selectionVersion;
          const { cluster_id, point_count, recordId } = feature.properties ?? {};
          if (typeof recordId === 'string') handlers.onSelect({ kind: 'record', id: recordId });
          if (typeof cluster_id !== 'number' || typeof point_count !== 'number' || feature.geometry.type !== 'Point') return;
          const [longitude, latitude] = feature.geometry.coordinates;
          try {
            const source = instance.getSource(recordsSourceId) as GeoJSONSource;
            const leaves = await new Promise<Feature[]>((resolve, reject) => {
              source.getClusterLeaves(cluster_id, point_count, 0, (error, features) => {
                if (error) reject(error);
                else resolve(features ?? []);
              });
            });
            if (!disposed && version === selectionVersion && handlers.records === current.current.records && leaves.length === point_count) {
              handlers.onSelect({ kind: 'cluster', clusterId: cluster_id, recordIds: leaves.map(leaf => String(leaf.properties?.recordId)), position: { longitude, latitude } });
            }
          } catch { /* A moved or refreshed viewport can invalidate a cluster ID. */ }
        });
        instance.on('sourcedata', event => {
          if (event.source?.type !== 'vector') return;
          if (event.sourceId && event.sourceDataType === 'metadata') {
            load.recover(`source:${event.sourceId}`);
          }
          if (event.tile) {
            if (event.sourceDataType === 'error') {
              failedTile = true;
            } else {
              loadedTile = true;
            }
          }
        });
        instance.on('error', (event: MapResourceError) => {
          const { error, source, sourceId, tile } = event;
          if (/glyph|font|sprite/i.test(error.message) || /\/fonts\/|\/sprite[.@]/i.test(error.url ?? '')) return;

          if (sourceId && source?.type === 'vector') {
            if (tile) {
              failedTile = true;
            } else {
              load.fail(`source:${sourceId}`);
            }
          } else if (!source && (!loadedStyle || error.url?.includes('/styles/'))) {
            load.fail('style');
          }
        });
        instance.on('idle', () => {
          if (loadedTile) {
            load.recover('tiles');
          } else if (failedTile) {
            load.fail('tiles');
          }
          loadedTile = false;
          failedTile = false;
          load.rendered();
        });
        instance.on('webglcontextlost', () => load.fail('context'));
        instance.on('webglcontextrestored', () => {
          load.resetViewport();
          load.recover('context');
        });

        if (typeof ResizeObserver !== 'undefined') {
          observer = new ResizeObserver(() => {
            if (!disposed) instance.resize();
          });
          observer.observe(element);
        }
      } catch {
        if (!disposed) onStatus('failed');
      }
    }

    void initialize(container);
    return () => {
      disposed = true;
      observer?.disconnect();
      map?.remove();
      mapRef.current = null;
      cameraBeforeCluster.current = null;
    };
  }, [token, onStatus, showRecords]);

  return (
    <div
      ref={containerRef}
      className="bugmap-discovery-map"
      style={{ '--bugmap-ornament-inset': `${ornamentInset}px` } as CSSProperties}
    />
  );
}

function highlight(map: MapboxMap, cluster?: number, record?: string) {
  const clusterSelected = ['==', ['get', 'cluster_id'], cluster ?? -1];
  const recordSelected = ['==', ['get', 'recordId'], record ?? ''];
  for (const [layer, selected] of [[clusterLayer, clusterSelected], [recordsLayer, recordSelected]] as const) {
    map.setPaintProperty(layer, 'circle-radius', ['case', selected, markerRadius(mapMarker.selectedOutline), markerRadius(mapMarker.outline)]);
    map.setPaintProperty(layer, 'circle-color', ['case', selected, colors.primary, colors.observationMarkerSurface]);
    map.setPaintProperty(layer, 'circle-stroke-color', ['case', selected, colors.onPrimary, colors.observationOutline]);
    map.setPaintProperty(layer, 'circle-stroke-width', ['case', selected, mapMarker.selectedOutline, mapMarker.outline]);
  }
  map.setPaintProperty(recordCountLayer, 'text-color', ['case', clusterSelected, colors.onPrimary, colors.text]);
  map.setLayoutProperty(recordLabelLayer, 'text-field', recordMarkerLabel(cluster, record));
}

function addLocationPinLayers(map: MapboxMap, pin: DiscoveryMapSurfaceProps['pin']) {
  map.addSource(pinSourceId, { type: 'geojson', data: pinGeoJson(pin) });
  map.addLayer({ id: pinHaloLayer, type: 'circle', source: pinSourceId, slot: 'top', paint: { 'circle-radius': locationPin.haloRadius, 'circle-color': colors.locationPinHalo, 'circle-emissive-strength': 1 } });
  map.addLayer({ id: pinOutlineLayer, type: 'circle', source: pinSourceId, slot: 'top', paint: { 'circle-radius': locationPin.outlineRadius, 'circle-color': colors.background, 'circle-emissive-strength': 1 } });
  map.addLayer({ id: pinLayer, type: 'circle', source: pinSourceId, slot: 'top', paint: { 'circle-radius': locationPin.radius, 'circle-color': colors.primary, 'circle-stroke-color': '#FFFFFF', 'circle-stroke-width': locationPin.strokeWidth, 'circle-emissive-strength': 1 } });
}

function addRecordLayers(map: MapboxMap, props: DiscoveryMapSurfaceProps) {
  map.addSource(recordsSourceId, { type: 'geojson', data: recordsGeoJson(props.records ?? []), cluster: true, clusterRadius, clusterMaxZoom: discoveryMaxZoom });
  map.addLayer({ id: clusterLayer, type: 'circle', source: recordsSourceId, filter: ['has', 'point_count'], slot: 'top', paint: { 'circle-emissive-strength': 1 } });
  map.addLayer({ id: recordsLayer, type: 'circle', source: recordsSourceId, filter: ['!', ['has', 'point_count']], slot: 'top', paint: { 'circle-emissive-strength': 1 } });
  map.addLayer({ id: recordLabelLayer, type: 'symbol', source: recordsSourceId, slot: 'top', layout: {
    'text-anchor': 'center', 'text-size': 12, 'text-allow-overlap': true,
  }, paint: { 'text-emissive-strength': 1 } });
  map.addLayer({ id: recordCountLayer, type: 'symbol', source: recordsSourceId, filter: ['has', 'point_count'], slot: 'top', layout: {
    'text-field': recordCountLabel, 'text-anchor': 'center', 'text-size': 12, 'text-allow-overlap': true, 'text-ignore-placement': true,
  }, paint: { 'text-translate': recordCountOffset, 'text-translate-anchor': 'viewport', 'text-emissive-strength': 1 } });
  highlight(map, props.selectedCluster, props.selectedRecord);
}
