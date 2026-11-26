export type Position = { longitude: number; latitude: number };
export type RecordKind = 'observed' | 'collected';
export type PickedPhoto = { id: string; uri: string; mimeType: 'image/jpeg' | 'image/png' | 'image/webp'; byteSize: number };

export type RecordDraft = {
  photos: PickedPhoto[];
  speciesLabel: string;
  unknownName: boolean;
  kind: RecordKind | null;
  location: Position | null;
  date: string;
  time: string;
  description: string;
};

export const maxPhotoBytes = 10 * 1024 * 1024;

export function createDraft(): RecordDraft {
  return { photos: [], speciesLabel: '', unknownName: false, kind: null, location: null, date: '', time: '', description: '' };
}
export function appendPhotos(current: PickedPhoto[], picks: PickedPhoto[]): PickedPhoto[] {
  return current.length + picks.length > 3 ? current : [...current, ...picks];
}

export function occurrence(date: string, time: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time)) return null;
  const [year, month, day] = date.split('-').map(Number);
  const [hours, minutes] = time.split(':').map(Number);
  const value = new Date(year, month - 1, day, hours, minutes);
  if (value.getFullYear() !== year || value.getMonth() !== month - 1 || value.getDate() !== day
    || value.getHours() !== hours || value.getMinutes() !== minutes || value.getTime() > Date.now()) return null;
  return value.toISOString();
}

export function buildRecord(draft: RecordDraft) {
  const speciesLabel = draft.unknownName ? null : draft.speciesLabel.trim();
  const occurredAt = occurrence(draft.date, draft.time);
  if (draft.photos.length < 1 || draft.photos.length > 3 || speciesLabel === '' || !draft.kind || !occurredAt) return null;
  return { speciesLabel, occurredAt, kind: draft.kind, location: draft.location ?? undefined, description: draft.description };
}
