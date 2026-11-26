import type { FeatureCollection, Point } from 'geojson';
import type { Position } from '../records/entry/recordDraft';
import type { MapRecord } from '../records/recordsApi';

export const recordsSourceId = 'bugmap-records';
export const recordsLayer = 'bugmap-record-points';
export const clusterLayer = 'bugmap-record-clusters';
export const clusterLabelLayer = 'bugmap-record-cluster-labels';
export const pinSourceId = 'bugmap-location-pin';
export const pinLayer = 'bugmap-location-pin-marker';
export const clusterRadius = 52;
export const discoveryMaxZoom = 20;

export function recordsGeoJson(records: MapRecord[]): FeatureCollection<Point, { recordId: string; kind: string }> {
  return { type: 'FeatureCollection', features: records.flatMap(record => record.publicLocation ? [{
    type: 'Feature', id: record.id, properties: { recordId: record.id, kind: record.kind },
    geometry: { type: 'Point', coordinates: [record.publicLocation.longitude, record.publicLocation.latitude] },
  }] : []) };
}

export function pinGeoJson(pin?: Position | null): FeatureCollection<Point> {
  return { type: 'FeatureCollection', features: pin ? [{ type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: [pin.longitude, pin.latitude] } }] : [] };
}
