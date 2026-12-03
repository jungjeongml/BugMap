import { File } from 'expo-file-system';
import { fetch } from 'expo/fetch';
import type { PickedPhoto } from './recordDraft';

export async function uploadPhoto(url: string, photo: PickedPhoto): Promise<void> {
  const result = await fetch(url, { method: 'PUT', body: new File(photo.uri), headers: { 'Content-Type': photo.mimeType } });
  if (!result.ok) throw new Error('사진을 올리지 못했어요. 다시 시도해 주세요.');
}
