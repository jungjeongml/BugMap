import { useEffect } from 'react';
import type { DiscoveryMapStatus } from './discoveryMapLoad';
import type { Position } from '../records/entry/recordDraft';
import type { MapRecord } from '../records/recordsApi';
import type { Bbox } from './recordViewport';

export type MapSelection = { kind: 'cluster'; clusterId: number; recordIds: string[]; position: Position } | { kind: 'record'; id: string };

export type DiscoveryMapSurfaceProps = {
  token: string;
  ornamentInset: number;
  onStatus: (status: DiscoveryMapStatus) => void;
  records?: MapRecord[];
  selectedCluster?: number;
  clusterPosition?: Position;
  selectedRecord?: string;
  onBounds?: (bbox: Bbox) => void;
  onSelect?: (selection: MapSelection) => void;
  onPickLocation?: (position: Position) => void;
  pin?: Position | null;
  showRecords?: boolean;
  cameraTarget?: Position | null;
};

export function DiscoveryMapSurface({ onStatus }: DiscoveryMapSurfaceProps) {
  useEffect(() => onStatus('failed'), [onStatus]);
  return null;
}
