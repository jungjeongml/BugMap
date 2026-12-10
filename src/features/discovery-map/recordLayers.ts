import type { FeatureCollection, Point } from 'geojson';
import type { ExpressionSpecification } from 'mapbox-gl';
import type { SymbolLayerStyle } from '@rnmapbox/maps';
import type { Position } from '../records/entry/recordDraft';
import type { MapRecord } from '../records/recordsApi';

export const recordsSourceId = 'bugmap-records';
export const recordsLayer = 'bugmap-record-points';
export const clusterLayer = 'bugmap-record-clusters';
export const recordLabelLayer = 'bugmap-record-labels';
export const recordCountLayer = 'bugmap-record-counts';
export const recordCountSpacer = 'bugmap-record-count-spacer';
export const recordCountOffset: [number, number] = [0, -2];
export const clusterIcon = 'bugmap-cluster-bug';
export const selectedClusterIcon = 'bugmap-cluster-bug-selected';
export const pinSourceId = 'bugmap-location-pin';
export const pinLayer = 'bugmap-location-pin-marker';
export const mapMarker = { diameter: 48, outline: 1, selectedOutline: 3, locateIconSize: 24 } as const;
// Mapbox adds the stroke outside the circle radius.
export const markerRadius = (outline: number) => mapMarker.diameter / 2 - outline;

export const pinHaloLayer = 'bugmap-location-pin-halo';
export const pinOutlineLayer = 'bugmap-location-pin-outline';
export const locationPin = { radius: 10, strokeWidth: 4, outlineRadius: 17, haloRadius: 23 };
export const clusterRadius = 52;
export const discoveryMaxZoom = 20;

type MarkerLabelExpression = ExpressionSpecification & NonNullable<SymbolLayerStyle['textField']>;
const countText = ['concat', ' ', ['to-string', ['get', 'point_count_abbreviated']]] satisfies MarkerLabelExpression;
const countFont = { 'text-font': ['literal', ['Open Sans Semibold', 'Arial Unicode MS Bold']] };

// Both labels reserve the same space so the count can move vertically without changing the row's horizontal alignment.
export const recordCountLabel = ['format', ['image', recordCountSpacer], {}, countText, countFont] satisfies MarkerLabelExpression;

export function recordMarkerLabel(selectedCluster?: number, selectedRecord?: string) {
  return ['format',
    ['image', ['case',
      ['any',
        ['==', ['get', 'cluster_id'], selectedCluster ?? -1],
        ['==', ['get', 'recordId'], selectedRecord ?? ''],
      ],
      selectedClusterIcon, clusterIcon,
    ]], {},
    ['case', ['has', 'point_count'], countText, ''], { ...countFont, 'text-color': 'transparent' },
  ] satisfies MarkerLabelExpression;
}

export function recordsGeoJson(records: MapRecord[]): FeatureCollection<Point, { recordId: string; kind: string }> {
  return { type: 'FeatureCollection', features: records.flatMap(record => record.publicLocation ? [{
    type: 'Feature', id: record.id, properties: { recordId: record.id, kind: record.kind },
    geometry: { type: 'Point', coordinates: [record.publicLocation.longitude, record.publicLocation.latitude] },
  }] : []) };
}

export function pinGeoJson(pin?: Position | null): FeatureCollection<Point> {
  return { type: 'FeatureCollection', features: pin ? [{ type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: [pin.longitude, pin.latitude] } }] : [] };
}
